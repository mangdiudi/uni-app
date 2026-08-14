const express = require('express');
const multer = require('multer');
const crypto = require('crypto');
const Recipe = require('../models/Recipe');
const UserProfile = require('../models/UserProfile');
const UserTasteProfile = require('../models/UserTasteProfile');
const ApiCallLog = require('../models/ApiCallLog');
const User = require('../models/User');
const { auth, optionalAuth, asyncHandler } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { trackEvent, getDishScores, buildTasteSummary } = require('../utils/behavior');
const {
  computeIngredientsHash,
  jaccardSimilarity,
  checkAllergens,
  generateRecipe,
  generateFallbackRecipe,
  normalizeRecipeResult,
  recognizeIngredients,
  getModeConfig,
  GENERATE_MODES,
  parseIntent,
  listDishNames,
  generateSelectedRecipes,
  normalizeAliases
} = require('../utils/ai');
const { calcDishNutrition, calcMultiDishNutrition } = require('../utils/nutritionCalc');

// ========== Multer 配置（内存存储，用于图片识别） ==========
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 jpg/png/webp 格式'));
    }
  }
});

const router = express.Router();

/**
 * 生成菜谱（核心接口）
 * POST /api/recipe/generate
 * body: { ingredients, preferences?, servings?, difficulty?, mode?, forceRefresh? }
 * mode（v4 新增，旧版不传默认 smart 行为不变）：smart | quick | soup | meat | light
 */
// 限流：单 IP 每小时 30 次（缓存命中也计数，防刷）
const generateLimiter = rateLimit({ max: 30, windowMs: 3600 * 1000, message: '生成请求过于频繁，请稍后再试' });

router.post('/generate', generateLimiter, auth, asyncHandler(async (req, res) => {
  const { ingredients, preferences, servings, difficulty, forceRefresh, mode, intent } = req.body;
  const normalizedMode = GENERATE_MODES[mode] ? mode : 'smart'; // 旧版不传 mode → smart，行为不变
  const modeCfg = getModeConfig(normalizedMode);
  const intentText = String(intent || '').trim();

  // intent 模式允许空食材（按意图自由设计）
  if ((!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) && !intentText) {
    return res.status(400).json({ success: false, errMsg: '请提供食材列表或意图' });
  }

  const normalizedIngredients = [...new Set(ingredients
    .filter(item => typeof item === 'string')
    .map(item => item.trim())
    .filter(Boolean))].slice(0, 12);
  if (normalizedIngredients.length === 0) {
    return res.status(400).json({ success: false, errMsg: '请提供有效的食材名称' });
  }
  const normalizedServings = [1, 2, 3, 4].includes(Number(servings)) ? Number(servings) : 2;
  const normalizedDifficulty = ['简单', '中等', '复杂'].includes(difficulty) ? difficulty : '';

  const user = req.user;

  // 检查免费次数
  if (user.vipLevel === 0 && user.freeCount <= 0) {
    return res.status(403).json({
      success: false,
      errMsg: '免费次数已用完，请签到获取或开通会员',
      code: 'NO_FREE_COUNT'
    });
  }

  // 获取用户健康档案（过敏原）
  let allergies = [];
  let healthConditions = [];
  let dietaryRestrictions = [];
  const profile = await UserProfile.findOne({ userId: req.userId });
  if (profile) {
    allergies = profile.allergies || [];
    healthConditions = profile.healthConditions || [];
    dietaryRestrictions = profile.dietaryRestrictions || [];
  }

  // P1-4：注入长期口味画像（不影响缓存键，仅进 prompt）
  let tasteSummary = '';
  const tasteProfile = await UserTasteProfile.findOne({ userId: req.userId });
  if (tasteProfile) tasteSummary = buildTasteSummary(tasteProfile);

  const conflictingIngredients = normalizedIngredients.filter(ingredient =>
    allergies.some(allergen => ingredient.includes(allergen) || allergen.includes(ingredient))
  );
  if (conflictingIngredients.length > 0) {
    return res.status(400).json({
      success: false,
      errMsg: `食材中包含已登记的过敏原：${conflictingIngredients.join('、')}，请移除后再生成`
    });
  }

  // 计算食材 hash
  const ingredientsHash = await computeIngredientsHash(normalizedIngredients);
  // Cache must include every input that can change a recipe, especially
  // health constraints. Reusing an ingredient-only cache here is unsafe.
  // v4：mode 也会改变产出（道数/菜式），必须纳入缓存键
  const generationKey = crypto.createHash('sha256').update(JSON.stringify({
    ingredientsHash,
    preferences: String(preferences || '').trim(),
    servings: normalizedServings,
    difficulty: normalizedDifficulty,
    mode: normalizedMode,
    intent: intentText,
    allergies: [...allergies].sort(),
    healthConditions: [...healthConditions].sort(),
    dietaryRestrictions: [...dietaryRestrictions].sort()
  })).digest('hex');

  // 缓存查找（forceRefresh 时跳过缓存）
  let recipe = null;
  let cacheHit = false;

  if (!forceRefresh) {
    // 第 1 级缓存：精确匹配
    recipe = await Recipe.findOne({ generationKey, deletedAt: null });

    if (recipe) {
      cacheHit = true;
      recipe.viewCount += 1;
      await recipe.save();
    }
  }

  if (!recipe) {
    // 未命中缓存，调用 AI 生成
    let aiResult = await generateRecipe({
      ingredients: normalizedIngredients,
      preferences,
      allergies,
      healthConditions,
      dietaryRestrictions,
      servings: normalizedServings,
      difficulty: normalizedDifficulty,
      mode: normalizedMode,
      tasteSummary,
      intent: intentText
    });

    aiResult.result = normalizeRecipeResult(aiResult.result, { maxDishes: modeCfg.dishCount });

    // 质量自检：主料/步骤缺失（AI 偶发砍主料）自动重试一次
    const qualityBad = (r) => (r.dishes || []).some(d => (d.ingredients || []).length < 3 || (d.steps || []).length < 4);
    if (qualityBad(aiResult.result) && aiResult.model !== 'fallback') {
      console.warn('[Recipe] 质量自检不达标，AI 重试一次');
      const retry = await generateRecipe({
        ingredients: normalizedIngredients, preferences, allergies, healthConditions, dietaryRestrictions,
        servings: normalizedServings, difficulty: normalizedDifficulty, mode: normalizedMode, tasteSummary, intent: intentText
      });
      const rn = normalizeRecipeResult(retry.result, { maxDishes: modeCfg.dishCount });
      if (!qualityBad(rn)) aiResult = retry;
      aiResult.result = rn;
    }

    // 兜底校验：若 AI 返回菜数不足本模式要求，从兜底数据补足（避免 AI 偶发返回不足）
    if (!aiResult.result.dishes || aiResult.result.dishes.length < modeCfg.dishCount) {
      console.warn(`[Recipe] AI 返回 ${aiResult.result.dishes?.length || 0} 道菜，不足 ${modeCfg.dishCount} 道，启用兜底补足`);
      const fallback = generateFallbackRecipe({ ingredients: normalizedIngredients });
      const existingDishes = aiResult.result.dishes || [];
      // 保留 AI 已返回的菜，从兜底数据中挑不重名的补足
      const existingNames = new Set(existingDishes.map(d => d.name));
      for (const d of fallback.result.dishes) {
        if (existingDishes.length >= modeCfg.dishCount) break;
        if (!existingNames.has(d.name)) {
          existingDishes.push(d);
        }
      }
      aiResult.result.dishes = existingDishes.slice(0, modeCfg.dishCount);
    }

    // 过敏原二次校验
    const allergenCheck = checkAllergens(aiResult.result.dishes, allergies);
    if (!allergenCheck.safe) {
      console.warn('[Allergy] AI 生成的菜谱含有过敏原:', allergenCheck.warnings);
      return res.status(422).json({ success: false, errMsg: '生成结果未通过过敏原安全校验，请调整食材后重试' });
    }

    // 保存前：用食材库计算每道菜的营养值，覆盖 AI 估算值
    for (const dish of aiResult.result.dishes) {
      try {
        const nutritionResult = await calcDishNutrition(dish.ingredients || []);
        if (nutritionResult.nutrition && nutritionResult.nutrition.calories > 0) {
          dish.nutrition = nutritionResult.nutrition;
        }
      } catch (e) {
        console.warn(`[Recipe] 计算 ${dish.name} 营养值失败:`, e.message);
      }
    }

    // 保存到数据库（forceRefresh 时更新已有记录，避免重复）
    if (forceRefresh) {
      const existingRecipe = await Recipe.findOne({ generationKey, deletedAt: null });
      if (existingRecipe) {
        existingRecipe.content = aiResult.result;
        existingRecipe.ingredients = normalizedIngredients;
        existingRecipe.generationMeta = { servings: normalizedServings, preferences: String(preferences || '').trim(), difficulty: normalizedDifficulty, mode: normalizedMode, intent: intentText };
        existingRecipe.userId = req.userId; // v3：归属生成者，供 my-history 查询
        await existingRecipe.save();
        recipe = existingRecipe;
      } else {
        recipe = await Recipe.create({
          userId: req.userId,
          ingredientsHash,
          generationKey,
          ingredients: normalizedIngredients,
          generationMeta: { servings: normalizedServings, preferences: String(preferences || '').trim(), difficulty: normalizedDifficulty, mode: normalizedMode, intent: intentText },
          content: aiResult.result,
          source: 0
        });
      }
    } else {
      recipe = await Recipe.create({
        userId: req.userId,
        ingredientsHash,
        generationKey,
        ingredients: normalizedIngredients,
        generationMeta: { servings: normalizedServings, preferences: String(preferences || '').trim(), difficulty: normalizedDifficulty, mode: normalizedMode, intent: intentText },
        content: aiResult.result,
        source: 0
      });
    }

    // 记录 API 调用日志
    await ApiCallLog.create({
      userId: req.userId,
      callType: 'recipe_generate',
      modelName: aiResult.model,
      configName: aiResult.configName || '',
      inputTokens: aiResult.usage.inputTokens,
      outputTokens: aiResult.usage.outputTokens,
      cost: 0,
      cacheHit: false,
      request: `食材:${normalizedIngredients.join('、') || '-'}|模式:${normalizedMode}|偏好:${preferences || '-'}${intentText ? '|意图:' + intentText : ''}`,
      response: JSON.stringify(aiResult.result || {}).slice(0, 300)
    });

    recipe.viewCount += 1;
    await recipe.save();
  } else {
    // 记录缓存命中
    await ApiCallLog.create({
      userId: req.userId,
      callType: 'recipe_generate',
      modelName: 'cache',
      inputTokens: 0,
      outputTokens: 0,
      cost: 0,
      cacheHit: true,
      request: `食材:${normalizedIngredients.join('、')}|模式:${normalizedMode}`,
      response: ''
    });
  }

  // 扣减免费次数
  if (user.vipLevel === 0 && !cacheHit) {
    user.freeCount -= 1;
    await user.save();
  }

  // v4：生成行为埋点（权重最高的正向信号，缓存命中也记，供热度/画像使用）
  trackEvent({
    userId: req.userId,
    recipeId: recipe._id,
    dishIndex: -1,
    eventType: 'generate',
    source: 'camera',
    meta: { cacheHit, mode: normalizedMode }
  });

  // 返回结果 + 过敏原警告
  res.json({
    success: true,
    data: {
      recipe,
      cacheHit,
      freeCount: user.freeCount,
      allergenWarning: cacheHit ? null : checkAllergens(recipe.content.dishes, allergies)
    }
  });
}));

/**
 * 食材图片识别（AI 视觉）
 * POST /api/recipe/recognize
 * multipart/form-data: file=图片文件
 * 限流：单 IP 每 10 分钟 20 次（识别免费不扣次，需防刷）
 */
const recognizeLimiter = rateLimit({ max: 20, windowMs: 10 * 60 * 1000, message: '识别请求过于频繁，请稍后再试' });

router.post('/recognize', recognizeLimiter, auth, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, errMsg: '请上传图片' });
  }

  const imageBase64 = req.file.buffer.toString('base64');
  const mimeType = req.file.mimetype;

  try {
    const result = await recognizeIngredients(imageBase64, mimeType);

    // 记录 API 调用日志
    await ApiCallLog.create({
      userId: req.userId,
      callType: 'image_recognize',
      modelName: result.model,
      configName: result.configName || '',
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      cost: 0,
      cacheHit: false,
      request: '图片识别',
      response: (result.ingredients || []).join('、')
    });

    res.json({
      success: true,
      data: {
        ingredients: result.ingredients
      }
    });
  } catch (err) {
    console.error('[Recipe] 食材识别失败:', err.message);
    res.json({
      success: true,
      data: {
        ingredients: [],
        error: '识别失败，请手动输入食材'
      }
    });
  }
}));

/**
 * 我的生成历史（v3 新增，纯增量接口，旧版小程序不调用）
 * GET /api/recipe/my-history?page=1&pageSize=20
 * 按 userId 过滤当前用户生成过的菜谱，按生成时间倒序
 * 注意：本路由必须注册在 /:id 之前，否则会被参数路由吞掉
 */
router.get('/my-history', auth, asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(pageSize);

  const query = { userId: req.userId, deletedAt: null };
  const recipes = await Recipe.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(pageSize));
  const total = await Recipe.countDocuments(query);

  res.json({
    success: true,
    data: { list: recipes, total, page: Number(page), pageSize: Number(pageSize) }
  });
}));

/**
 * 个性化推荐（v4 新增纯增量接口，旧版小程序不调用）
 * GET /api/recipe/recommend?limit=12
 * 四级瀑布：①口味画像匹配 → ②个人历史复推 → ③全局热门 → ④随机探索位
 * 未登录/无画像时自动退化为 ③+④，与 hot/list 体验相当但带探索位
 * 注意：本路由必须注册在 /:id 之前，否则会被参数路由吞掉
 */
function tasteScore(recipe, profile) {
  let score = 0;
  const cuisines = profile.cuisines || {};
  const flavors = profile.flavors || {};
  const dishTypes = profile.dishTypes || {};
  const ingredients = profile.ingredients || {};
  (recipe.content?.dishes || []).forEach(dish => {
    if (dish.cuisine && cuisines[dish.cuisine]) score += cuisines[dish.cuisine];
    if (dish.flavor && flavors[dish.flavor]) score += flavors[dish.flavor];
    if (dish.dishType && dishTypes[dish.dishType]) score += dishTypes[dish.dishType];
    // 主料重合（取前 3 个食材，权重减半避免食材维度压制口味维度）
    (dish.ingredients || []).slice(0, 3).forEach(ing => {
      if (ing && ing.name && ingredients[ing.name]) score += ingredients[ing.name] * 0.5;
    });
  });
  return score;
}

router.get('/recommend', optionalAuth, asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 12, 4), 30);

  const all = await Recipe.find({ deletedAt: null, 'content.dishes.0': { $exists: true } });
  const valid = all.filter(r => Array.isArray(r.content?.dishes) && r.content.dishes.length > 0);
  if (valid.length === 0) {
    return res.json({ success: true, data: [] });
  }

  const dishScores = await getDishScores();
  // 菜谱级热度 = 其名下所有菜品热度之和（兼顺保留 viewCount 弱信号兼容冷启动）
  const popScore = (r) => r.content.dishes.reduce(
    (sum, d, i) => sum + (dishScores.get(`${r._id}:${i}`) || 0), 0
  ) + (r.viewCount || 0) * 0.05;

  const usedIds = new Set();
  const result = [];
  const pushRecipes = (items) => {
    for (const r of items) {
      if (result.length >= limit) break;
      if (!r || usedIds.has(r._id)) continue;
      usedIds.add(r._id);
      result.push(r);
    }
  };

  // ① 口味画像匹配（登录且有行为积累的用户）
  let profile = null;
  if (req.userId) {
    profile = await UserTasteProfile.findOne({ userId: req.userId });
  }
  if (profile && (profile.eventCount || 0) > 0) {
    const scored = valid
      .map(r => ({ r, s: tasteScore(r, profile) }))
      .filter(x => x.s > 0)
      .sort((a, b) => b.s - a.s);
    pushRecipes(scored.slice(0, Math.ceil(limit * 0.5)).map(x => x.r));
  }

  // ② 个人历史复推（自己生成过的菜，最近优先）
  if (req.userId) {
    const mine = valid
      .filter(r => String(r.userId) === String(req.userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    pushRecipes(mine.slice(0, 4));
  }

  // ③ 全局热门（精选优先，其余按热度分）
  const rest = valid
    .filter(r => !usedIds.has(r._id))
    .sort((a, b) => {
      if (!!b.isFeatured !== !!a.isFeatured) return b.isFeatured ? 1 : -1;
      return popScore(b) - popScore(a);
    });
  pushRecipes(rest);

  // ④ 随机探索位：尾部 1~2 个位置换成低曝光随机菜，防推荐茧房
  const candidates = valid.filter(r => !usedIds.has(r._id));
  if (candidates.length > 0 && result.length >= 4) {
    const exploreCount = Math.min(result.length >= 8 ? 2 : 1, candidates.length);
    for (let i = 0; i < exploreCount; i++) {
      const idx = Math.floor(Math.random() * candidates.length);
      result[result.length - 1 - i] = candidates[idx];
      usedIds.add(candidates[idx]._id);
      candidates.splice(idx, 1);
    }
  }

  res.json({ success: true, data: result });
}));

/**
 * 意图解析（P1：纯规则，零 AI 成本）
 * 把自由文本 + 显式 chips 归一为标签过滤器
 */
function parseIntentTags(text, extra = {}) {
  const t = String(text || '');
  const tags = {
    flavor: new Set(extra.flavor || []),
    dishType: new Set(extra.dishType || []),
    cuisine: new Set(extra.cuisine || []),
    quick: !!extra.quick,
    light: !!extra.light
  };
  const add = (dim, ...vals) => vals.forEach(v => tags[dim].add(v));

  // 口味
  if (/辣|麻/.test(t)) add('flavor', '香辣');
  if (/清淡|淡口|少油少盐/.test(t)) add('flavor', '清淡');
  if (/酸甜|糖醋/.test(t)) add('flavor', '酸甜');
  if (/咸鲜|鲜/.test(t)) add('flavor', '咸鲜');
  if (/浓郁|重口|下饭/.test(t)) add('flavor', '浓郁');
  // 菜式
  if (/汤|羹|炖/.test(t)) add('dishType', '汤羹');
  if (/硬菜|肉|荤|请客/.test(t)) add('dishType', '荤菜');
  if (/素|菜|蔬/.test(t)) add('dishType', '素菜');
  if (/主食|面|饭|粉|饺/.test(t)) add('dishType', '主食');
  if (/凉|拌/.test(t)) add('dishType', '凉菜');
  // 场景
  if (/快|省时|简单|赶时间|分钟/.test(t)) tags.quick = true;
  if (/减脂|低卡|轻食|瘦|健身/.test(t)) tags.light = true;
  // 菜系
  ['川', '粤', '湘', '鲁', '苏', '浙', '闽', '徽', '日式', '西式'].forEach(c => { if (t.includes(c)) tags.cuisine.add(c); });

  return {
    flavor: [...tags.flavor],
    dishType: [...tags.dishType],
    cuisine: [...tags.cuisine],
    quick: tags.quick,
    light: tags.light
  };
}

/** 单道菜是否满足意图标签（维度间 AND，维度内 OR） */
function matchIntent(entry, tags) {
  const d = entry.dish || {};
  if (tags.flavor.length && !tags.flavor.includes(d.flavor)) return false;
  if (tags.dishType.length && !tags.dishType.includes(d.dishType)) return false;
  if (tags.cuisine.length && !tags.cuisine.includes(d.cuisine)) return false;
  if ((tags.cookMethod || []).length && !(tags.cookMethod || []).includes(d.cookMethod)) return false;
  if (tags.quick && (d.cookTime || 99) > 20) return false;
  if (tags.light && !(d.suitableFor || []).includes('减脂期')) return false;
  if ((tags.suitableFor || []).length && !tags.suitableFor.some(s => (d.suitableFor || []).includes(s))) return false;
  return true;
}

/**
 * 意图灵感（P1：池优先，零 AI 成本）
 * POST /api/recipe/intent
 * body: { text?, flavor?, dishType?, cuisine?, quick?, light?, exclude?: string[], limit? }
 * 逻辑：标签过滤菜谱池 → 口味/热度排序 → exclude 去重（换一批）→ 不足时放宽补足
 */
router.post('/intent', optionalAuth, asyncHandler(async (req, res) => {
  const { text, exclude = [], limit = 6 } = req.body || {};
  const extra = req.body || {};
  const hasText = !!String(text || '').trim();
  const want = Math.min(Math.max(Number(limit) || 6, 1), 20);
  const excluded = new Set(exclude);

  const all = await Recipe.find({ deletedAt: null, 'content.dishes.0': { $exists: true } });
  const entries = [];
  for (const r of all) {
    (r.content?.dishes || []).forEach((dish, dishIndex) => {
      const name = String(dish.name || '').trim();
      if (!name) return;
      entries.push({
        _recipeId: r._id, _dishIndex: dishIndex, dish, name,
        ingredients: (dish.ingredients || []).map(i => i.name || ''),
        cuisine: dish.cuisine || '', dishType: dish.dishType || '', flavor: dish.flavor || '',
        cookMethod: dish.cookMethod || '',
        cookTime: dish.cookTime || 15, calories: dish.nutrition?.calories || 0,
        suitableFor: dish.suitableFor || [], coverImage: r.coverImage || ''
      });
    });
  }

  // 从池的真实标签构建 vocab，让 LLM 在真实词汇内映射，避免写死枚举的局限
  const vocab = {
    flavor: [...new Set(entries.map(e => e.flavor).filter(Boolean))],
    dishType: [...new Set(entries.map(e => e.dishType).filter(Boolean))],
    cuisine: [...new Set(entries.map(e => e.cuisine).filter(Boolean))],
    cookMethod: [...new Set(entries.map(e => e.cookMethod).filter(Boolean))],
    suitableFor: [...new Set(entries.flatMap(e => e.suitableFor).filter(Boolean))]
  };
  // 有文本用 LLM 解析（区分具体名词 vs 抽象意图），再合并 chips；无文本仅用 chips
  const parsed = hasText ? await parseIntent(text, vocab) : { keywords: [], flavor: [], dishType: [], cuisine: [], cookMethod: [], suitableFor: [], quick: false, light: false };
  // 记录意图解析 AI 调用日志（后台 API 日志可见）
  if (hasText && parsed._meta) {
    await ApiCallLog.create({
      userId: req.userId || null,
      callType: 'intent_parse',
      modelName: parsed._meta.model,
      configName: parsed._meta.configName || '',
      inputTokens: parsed._meta.usage?.inputTokens || 0,
      outputTokens: parsed._meta.usage?.outputTokens || 0,
      cost: 0,
      cacheHit: false,
      request: String(text).trim().slice(0, 100),
      response: JSON.stringify({ keywords: parsed.keywords, flavor: parsed.flavor, dishType: parsed.dishType, cuisine: parsed.cuisine, cookMethod: parsed.cookMethod, suitableFor: parsed.suitableFor }).slice(0, 300)
    });
  }
  // 别名归一：西红柿→番茄，保证关键词能命中库里规范名
  const keywords = [...new Set(await normalizeAliases(parsed.keywords || []))];
  const tags = {
    flavor: [...new Set([...(parsed.flavor || []), ...(extra.flavor || [])])],
    dishType: [...new Set([...(parsed.dishType || []), ...(extra.dishType || [])])],
    cuisine: [...new Set([...(parsed.cuisine || []), ...(extra.cuisine || [])])],
    cookMethod: [...new Set([...(parsed.cookMethod || []), ...(extra.cookMethod || [])])],
    suitableFor: [...new Set([...(parsed.suitableFor || []), ...(extra.suitableFor || [])])],
    quick: !!(parsed.quick || extra.quick),
    light: !!(parsed.light || extra.light)
  };
  if (tags.light) tags.suitableFor = [...new Set([...tags.suitableFor, '减脂期'])];
  const hasIntent = tags.flavor.length || tags.dishType.length || tags.cuisine.length || tags.cookMethod.length || tags.suitableFor.length || tags.quick || tags.light;

  // 个性化打分（登录且有画像时），否则纯热度
  const dishScores = await getDishScores();
  let profile = null;
  if (req.userId) profile = await UserTasteProfile.findOne({ userId: req.userId });
  const score = (e) => {
    let s = (dishScores.get(`${e._recipeId}:${e._dishIndex}`) || 0);
    if (profile && (profile.eventCount || 0) > 0) {
      if (e.flavor && profile.flavors?.[e.flavor]) s += profile.flavors[e.flavor];
      if (e.cuisine && profile.cuisines?.[e.cuisine]) s += profile.cuisines[e.cuisine];
      if (e.dishType && profile.dishTypes?.[e.dishType]) s += profile.dishTypes[e.dishType];
    }
    return s;
  };

  // 关键词匹配：菜名或任一食材与关键词双向包含
  const kwMatch = (e) => keywords.some(k => {
    const kk = String(k).trim();
    if (!kk) return false;
    return e.name.includes(kk) || kk.includes(e.name) ||
      e.ingredients.some(ing => ing && (ing.includes(kk) || kk.includes(ing)));
  });

  const available = entries.filter(e => !excluded.has(e.name));
  // 强相关：只展示匹配的菜，不拿无关菜补足（不足 want 也如实返回）
  let matched = [];
  if (hasText) {
    const kw = available.filter(kwMatch);
    if (kw.length) matched = kw;
    else if (hasIntent) matched = available.filter(e => matchIntent(e, tags));
  } else if (hasIntent) {
    matched = available.filter(e => matchIntent(e, tags));
  } else {
    matched = available; // 完全无意图：浏览模式
  }
  matched.sort((a, b) => score(b) - score(a));
  const list = matched.slice(0, want);
  const needAI = hasText && matched.length === 0; // 库里确实没有，诚实返回，交给 AI 现做
  const exhausted = matched.length <= list.length;
  res.json({
    success: true,
    data: {
      list: list.map(e => ({
        _recipeId: e._recipeId, _dishIndex: e._dishIndex, name: e.name,
        cuisine: e.cuisine, dishType: e.dishType, flavor: e.flavor,
        cookTime: e.cookTime, calories: e.calories, coverImage: e.coverImage
      })),
      exhausted,
      needAI
    }
  });
}));

/**
 * 两段式 Stage1：列候选菜名（池匹配免费 + AI 列名 light）
 * POST /api/recipe/suggest-dishes
 * body: { ingredients, mode?, preferences? }
 * 返回 { candidates:[{name,reason,dishType,flavor,source,poolRef}], recommended:[names], count }
 */
router.post('/suggest-dishes', auth, asyncHandler(async (req, res) => {
  const { ingredients, mode, preferences, intent } = req.body || {};
  const intentText = String(intent || '').trim();
  const normalizedMode = GENERATE_MODES[mode] ? mode : 'smart';
  const modeCfg = getModeConfig(normalizedMode);
  const count = modeCfg.dishCount;
  const ings = [...new Set((ingredients || []).filter(s => typeof s === 'string').map(s => s.trim()).filter(Boolean))].slice(0, 12);
  if (!ings.length && !intentText) return res.status(400).json({ success: false, errMsg: '请提供食材列表或意图' });
  // 别名归一，保证池匹配 Jaccard 用规范名
  const normIngs = ings.length ? [...new Set(await normalizeAliases(ings))] : [];

  let tasteSummary = '';
  const tasteProfile = await UserTasteProfile.findOne({ userId: req.userId });
  if (tasteProfile) tasteSummary = buildTasteSummary(tasteProfile);

  // 池匹配（免费，仅有食材时跑）
  const poolCands = [];
  if (normIngs.length) {
    const all = await Recipe.find({ deletedAt: null, 'content.dishes.0': { $exists: true } });
    for (const r of all) {
      (r.content?.dishes || []).forEach((dish, dishIndex) => {
        const dIngs = (dish.ingredients || []).map(i => i.name || '');
        const sim = jaccardSimilarity(dIngs, normIngs);
        if (sim >= 0.3) {
          poolCands.push({
            name: dish.name,
            reason: dish.reason || '家里食材就能做',
            dishType: dish.dishType || '',
            flavor: dish.flavor || '',
            source: 'pool',
            poolRef: { recipeId: String(r._id), dishIndex },
            sim
          });
        }
      });
    }
    poolCands.sort((a, b) => b.sim - a.sim);
  }

  // AI 列名（light，便宜）
  const aiRes = await listDishNames({ ingredients: normIngs, mode: normalizedMode, preferences, tasteSummary, count, intent: intentText });
  const aiCands = aiRes.dishes
    .map(n => ({ ...n, reason: n.reason || '按你的口味现做', source: 'ai', sim: 0 }));
  // 记录列菜名 AI 调用日志（后台 API 日志可见）
  await ApiCallLog.create({
    userId: req.userId,
    callType: 'suggest_dishes',
    modelName: aiRes._meta?.model || '',
    configName: aiRes._meta?.configName || '',
    inputTokens: aiRes._meta?.usage?.inputTokens || 0,
    outputTokens: aiRes._meta?.usage?.outputTokens || 0,
    cost: 0,
    cacheHit: false,
    request: `食材:${normIngs.join('、') || '-'}|模式:${normalizedMode}${intentText ? '|意图:' + intentText : ''}`,
    response: aiCands.map(c => c.name).join('、').slice(0, 300)
  });

  // 合并去重（池在前，免费优先）
  const seen = new Set();
  const candidates = [];
  for (const c of [...poolCands, ...aiCands]) {
    if (seen.has(c.name)) continue;
    seen.add(c.name);
    candidates.push(c);
  }
  const limited = candidates.slice(0, Math.max(count * 2, 6));
  const recommended = limited.slice(0, count).map(c => c.name);

  res.json({ success: true, data: { candidates: limited, recommended, mode: normalizedMode, count } });
}));

/**
 * 两段式 Stage2：按选定菜名生成完整菜谱
 * POST /api/recipe/generate-selected
 * body: { ingredients, selected:[{name,source,poolRef}], preferences?, servings?, difficulty?, mode? }
 * 池菜直接拷贝（免费），AI 菜才调用大模型
 */
router.post('/generate-selected', auth, asyncHandler(async (req, res) => {
  const { ingredients, selected, preferences, servings, difficulty, mode, intent } = req.body || {};
  const intentText = String(intent || '').trim();
  const ings = [...new Set((ingredients || []).filter(s => typeof s === 'string').map(s => s.trim()).filter(Boolean))].slice(0, 12);
  const sel = Array.isArray(selected) ? selected.filter(s => s && s.name) : [];
  if (!sel.length || (!ings.length && !intentText)) return res.status(400).json({ success: false, errMsg: '参数不完整' });

  const user = req.user;
  if (user.vipLevel === 0 && user.freeCount <= 0) {
    return res.status(403).json({ success: false, errMsg: '免费次数已用完，请签到获取或开通会员', code: 'NO_FREE_COUNT' });
  }

  let allergies = [];
  let healthConditions = [];
  const hp = await UserProfile.findOne({ userId: req.userId });
  if (hp) { allergies = hp.allergies || []; healthConditions = hp.healthConditions || []; }
  let tasteSummary = '';
  const tp = await UserTasteProfile.findOne({ userId: req.userId });
  if (tp) tasteSummary = buildTasteSummary(tp);

  const aiWanted = sel.filter(s => s.source !== 'pool');
  const dishes = [];
  for (const s of sel) {
    if (s.source === 'pool' && s.poolRef) {
      const r = await Recipe.findOne({ _id: s.poolRef.recipeId, deletedAt: null });
      const d = r?.content?.dishes?.[s.poolRef.dishIndex];
      if (d) { dishes.push({ ...d, source: 'pool', sourceRecipeId: String(r._id) }); continue; }
    }
    dishes.push({ __aiName: s.name });
  }

  if (aiWanted.length) {
    const aiResult = await generateSelectedRecipes({ ingredients: ings, names: aiWanted.map(s => s.name), preferences, allergies, healthConditions, servings, difficulty, tasteSummary, intent: intentText });
    const normalized = normalizeRecipeResult(aiResult.result, { maxDishes: aiWanted.length });
    let aiIdx = 0;
    for (let i = 0; i < dishes.length; i++) {
      if (dishes[i].__aiName) {
        const d = (normalized.dishes || [])[aiIdx] || { name: dishes[i].__aiName, ingredients: [], steps: [] };
        dishes[i] = { ...d, source: 'ai' };
        aiIdx++;
      }
    }
    // AI 菜营养计算
    for (const d of dishes) {
      if (d.source === 'ai') {
        try { const nr = await calcDishNutrition(d.ingredients || []); if (nr.nutrition && nr.nutrition.calories > 0) d.nutrition = nr.nutrition; } catch (e) { /* ignore */ }
      }
    }
    // 过敏原校验
    const ac = checkAllergens(dishes, allergies);
    if (!ac.safe) return res.status(422).json({ success: false, errMsg: '生成结果含过敏原，请调整选择后重试' });
    await ApiCallLog.create({ userId: req.userId, callType: 'recipe_generate_selected', modelName: aiResult.model || '', configName: aiResult.configName || '', inputTokens: aiResult.usage?.inputTokens || 0, outputTokens: aiResult.usage?.outputTokens || 0, cost: 0, cacheHit: false, request: `选定:${sel.map(s => s.name).join('、')}|食材:${ings.join('、')}`, response: JSON.stringify(aiResult.result || {}).slice(0, 300) });
  }

  const content = { dishes, menuSummary: `按你的选择生成 ${dishes.length} 道菜` };
  const ingredientsHash = await computeIngredientsHash(ings);
  const generationKey = crypto.createHash('sha256').update(JSON.stringify({ ingredientsHash, selected: sel.map(s => s.name).sort(), servings, mode })).digest('hex');
  const recipe = await Recipe.create({
    userId: req.userId,
    ingredientsHash,
    generationKey,
    ingredients: ings,
    generationMeta: { servings, preferences: String(preferences || '').trim(), difficulty, mode, selectedNames: sel.map(s => s.name), intent: intentText },
    content,
    source: 0
  });

  if (aiWanted.length && user.vipLevel === 0) { user.freeCount = Math.max(0, user.freeCount - 1); await user.save(); }
  trackEvent({ userId: req.userId, recipeId: String(recipe._id), eventType: 'dish_pick', source: 'two-stage' });

  res.json({ success: true, data: { recipe, cacheHit: false, freeCount: user.freeCount, allergenWarning: null } });
}));

/**
 * 获取菜谱详情
 * GET /api/recipe/:id
 */
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
  const recipe = await Recipe.findOne({ _id: req.params.id, deletedAt: null });
  if (!recipe) {
    return res.status(404).json({ success: false, errMsg: '菜谱不存在' });
  }

  recipe.viewCount += 1;
  await recipe.save();

  // v4：浏览行为埋点（同用户同菜谱 24h 内去重，防 viewCount 式污染）
  if (req.userId) {
    trackEvent({ userId: req.userId, recipeId: recipe._id, eventType: 'view', source: 'detail' });
  }

  res.json({ success: true, data: recipe });
}));

/**
 * 搜索菜谱
 * GET /api/recipe/search?keyword=xxx&categoryId=xxx
 */
router.get('/search/list', asyncHandler(async (req, res) => {
  const { keyword, categoryId, page = 1, pageSize = 20 } = req.query;
  const skip = (Number(page) - 1) * Number(pageSize);

  let query = { deletedAt: null };
  if (keyword) {
    // 别名扩展：西红柿 也能搜到 番茄
    const canonical = (await normalizeAliases([keyword]))[0];
    const terms = canonical && canonical !== keyword ? [keyword, canonical] : [keyword];
    query.$or = terms.flatMap(t => [
      { 'content.dishes.name': { $regex: t, $options: 'i' } },
      { 'content.dishes.ingredients.name': { $regex: t, $options: 'i' } }
    ]);
  }
  if (categoryId) {
    query.categoryId = categoryId;
  }

  const recipes = await Recipe.find(query)
    .sort({ viewCount: -1, createdAt: -1 })
    .skip(skip)
    .limit(Number(pageSize));

  const total = await Recipe.countDocuments(query);

  res.json({
    success: true,
    data: { list: recipes, total, page: Number(page), pageSize: Number(pageSize) }
  });
}));

/**
 * 热门菜谱
 * GET /api/recipe/hot/list
 * 优先返回精选菜谱（isFeatured=true），不足再按浏览量补足
 */
router.get('/hot/list', asyncHandler(async (req, res) => {
  const { limit = 10 } = req.query;
  const max = Number(limit);

  // 1. 优先取精选菜谱（按 sort 字段稳定排序，无 sort 时按创建时间）
  const featured = await Recipe.find({
    deletedAt: null,
    isFeatured: true,
    'content.dishes.0': { $exists: true }
  }).sort({ sort: 1, createdAt: -1 });

  // 2. 不足 limit 时，用有封面图且浏览量高的菜谱补足
  let result = featured.slice(0, max);
  if (result.length < max) {
    const excludeIds = result.map(r => r._id);
    const fillers = await Recipe.find({
      deletedAt: null,
      _id: { $nin: excludeIds },
      coverImage: { $ne: '' },
      'content.dishes.0': { $exists: true }
    }).sort({ viewCount: -1 }).limit(max - result.length);
    result = result.concat(fillers);
  }

  // 3. 仍不足时（无封面图也补），用浏览量高的补足
  if (result.length < max) {
    const excludeIds = result.map(r => r._id);
    const fillers = await Recipe.find({
      deletedAt: null,
      _id: { $nin: excludeIds },
      'content.dishes.0': { $exists: true }
    }).sort({ viewCount: -1 }).limit(max - result.length);
    result = result.concat(fillers);
  }

  res.json({ success: true, data: result });
}));

/**
 * 计算菜谱营养（基于食材库实时计算）
 * POST /api/recipe/calculate-nutrition
 * body: { dishes: [{ ingredients: [{ name, amount }] }] }
 *   或 { ingredients: [{ name, amount }] }（单道菜）
 * 返回每道菜的累计 nutrition + 命中/未命中食材列表
 */
router.post('/calculate-nutrition', optionalAuth, asyncHandler(async (req, res) => {
  const { dishes, ingredients } = req.body || {};

  // 模式1: 单道菜（直接传 ingredients）
  if (ingredients && Array.isArray(ingredients)) {
    const result = await calcDishNutrition(ingredients);
    return res.json({ success: true, data: result });
  }

  // 模式2: 多道菜（传 dishes 数组）
  if (dishes && Array.isArray(dishes)) {
    const results = await calcMultiDishNutrition(dishes);
    return res.json({ success: true, data: { dishes: results } });
  }

  res.status(400).json({ success: false, errMsg: '请提供 dishes 或 ingredients 参数' });
}));

module.exports = router;
