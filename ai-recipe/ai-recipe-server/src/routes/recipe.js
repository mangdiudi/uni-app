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
const { trackEvent, getDishScores } = require('../utils/behavior');
const {
  computeIngredientsHash,
  jaccardSimilarity,
  checkAllergens,
  generateRecipe,
  generateFallbackRecipe,
  normalizeRecipeResult,
  recognizeIngredients,
  getModeConfig,
  GENERATE_MODES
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
  const { ingredients, preferences, servings, difficulty, forceRefresh, mode } = req.body;
  const normalizedMode = GENERATE_MODES[mode] ? mode : 'smart'; // 旧版不传 mode → smart，行为不变
  const modeCfg = getModeConfig(normalizedMode);

  if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
    return res.status(400).json({ success: false, errMsg: '请提供食材列表' });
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
    const aiResult = await generateRecipe({
      ingredients: normalizedIngredients,
      preferences,
      allergies,
      healthConditions,
      dietaryRestrictions,
      servings: normalizedServings,
      difficulty: normalizedDifficulty,
      mode: normalizedMode
    });

    aiResult.result = normalizeRecipeResult(aiResult.result, { maxDishes: modeCfg.dishCount });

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
        existingRecipe.generationMeta = { servings: normalizedServings, preferences: String(preferences || '').trim(), difficulty: normalizedDifficulty, mode: normalizedMode };
        existingRecipe.userId = req.userId; // v3：归属生成者，供 my-history 查询
        await existingRecipe.save();
        recipe = existingRecipe;
      } else {
        recipe = await Recipe.create({
          userId: req.userId,
          ingredientsHash,
          generationKey,
          ingredients: normalizedIngredients,
          generationMeta: { servings: normalizedServings, preferences: String(preferences || '').trim(), difficulty: normalizedDifficulty, mode: normalizedMode },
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
        generationMeta: { servings: normalizedServings, preferences: String(preferences || '').trim(), difficulty: normalizedDifficulty, mode: normalizedMode },
        content: aiResult.result,
        source: 0
      });
    }

    // 记录 API 调用日志
    await ApiCallLog.create({
      userId: req.userId,
      callType: 'recipe_generate',
      modelName: aiResult.model,
      inputTokens: aiResult.usage.inputTokens,
      outputTokens: aiResult.usage.outputTokens,
      cost: 0,
      cacheHit: false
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
      cacheHit: true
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
      inputTokens: result.usage.inputTokens,
      outputTokens: result.usage.outputTokens,
      cost: 0,
      cacheHit: false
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
    query.$or = [
      { 'content.dishes.name': { $regex: keyword, $options: 'i' } },
      { 'content.dishes.ingredients.name': { $regex: keyword, $options: 'i' } }
    ];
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
