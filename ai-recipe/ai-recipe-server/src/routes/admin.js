const express = require('express');
const User = require('../models/User');
const Recipe = require('../models/Recipe');
const Favorite = require('../models/Favorite');
const ApiCallLog = require('../models/ApiCallLog');
const AiConfig = require('../models/AiConfig');
const Ingredient = require('../models/Ingredient');
const BehaviorEvent = require('../models/BehaviorEvent');
const { auth, adminOnly, asyncHandler } = require('../middleware/auth');
const { getDishScores } = require('../utils/behavior');

const router = express.Router();

// 所有 admin 接口需登录且具备 admin / super_admin 角色（v4 安全加固）
router.use(auth, adminOnly);

// ========== Dashboard 统计 ==========

/**
 * Dashboard 统计数据
 * GET /api/admin/dashboard
 */
router.get('/dashboard', asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalRecipes,
    totalFavorites,
    todayLogs,
    todayRecipes
  ] = await Promise.all([
    User.countDocuments({ deletedAt: null }),
    Recipe.countDocuments({ deletedAt: null }),
    Favorite.countDocuments({}),
    ApiCallLog.countDocuments({ createdAt: { $gte: today } }),
    Recipe.countDocuments({ createdAt: { $gte: today }, deletedAt: null })
  ]);

  res.json({
    success: true,
    data: {
      totalUsers,
      totalRecipes,
      totalFavorites,
      todayCalls: todayLogs,
      todayNewRecipes: todayRecipes
    }
  });
}));

// ========== 用户管理 ==========

/**
 * 用户列表（分页）
 * GET /api/admin/users?page=1&pageSize=20&keyword=
 */
router.get('/users', asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 20, keyword } = req.query;
  const skip = (Number(page) - 1) * Number(pageSize);

  let query = { deletedAt: null };
  if (keyword) {
    // 简易关键词匹配（nickName / phone）
    const all = await User.find({ deletedAt: null });
    const filtered = all.filter(u =>
      (u.nickName || '').includes(keyword) || (u.phone || '').includes(keyword)
    );
    const list = filtered.slice(skip, skip + Number(pageSize)).map(u => ({
      _id: u._id,
      nickName: u.nickName,
      avatarUrl: u.avatarUrl,
      phone: u.phone,
      vipLevel: u.vipLevel,
      freeCount: u.freeCount,
      role: u.role,
      createdAt: u.createdAt
    }));
    return res.json({
      success: true,
      data: { list, total: filtered.length, page: Number(page), pageSize: Number(pageSize) }
    });
  }

  const all = await User.find(query);
  const list = all.slice(skip, skip + Number(pageSize)).map(u => ({
    _id: u._id,
    nickName: u.nickName,
    avatarUrl: u.avatarUrl,
    phone: u.phone,
    vipLevel: u.vipLevel,
    freeCount: u.freeCount,
    role: u.role,
    createdAt: u.createdAt
  }));

  res.json({
    success: true,
    data: { list, total: all.length, page: Number(page), pageSize: Number(pageSize) }
  });
}));

/**
 * 修改用户免费次数 / 会员等级
 * PUT /api/admin/users/:id
 */
router.put('/users/:id', asyncHandler(async (req, res) => {
  const { freeCount, vipLevel } = req.body;
  const update = {};
  if (freeCount !== undefined) update.freeCount = Number(freeCount);
  if (vipLevel !== undefined) update.vipLevel = Number(vipLevel);

  const user = await User.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!user) return res.status(404).json({ success: false, errMsg: '用户不存在' });

  res.json({
    success: true,
    data: {
      _id: user._id,
      nickName: user.nickName,
      vipLevel: user.vipLevel,
      freeCount: user.freeCount
    }
  });
}));

// ========== 菜谱管理 ==========

/**
 * 菜谱列表（分页，支持搜索 + 来源筛选 + 分类筛选）
 * GET /api/admin/recipes?page=1&pageSize=20&keyword=&source=&categoryId=
 */
router.get('/recipes', asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 20, keyword, source, categoryId } = req.query;
  const skip = (Number(page) - 1) * Number(pageSize);

  let query = { deletedAt: null };
  if (source !== undefined && source !== '') query.source = Number(source);
  if (categoryId) query.categoryId = categoryId;

  let recipes = await Recipe.find(query).sort({ createdAt: -1 });

  if (keyword) {
    recipes = recipes.filter(r =>
      (r.ingredients || []).some(i => i.includes(keyword)) ||
      (r.content?.dishes || []).some(d => (d.name || '').includes(keyword))
    );
  }

  const list = recipes.slice(skip, skip + Number(pageSize));
  res.json({
    success: true,
    data: { list, total: recipes.length, page: Number(page), pageSize: Number(pageSize) }
  });
}));

/**
 * 行为热度 TOP 菜谱（v4 新增）
 * GET /api/admin/recipes/hot?limit=10
 * 热度 = 行为埋点加权分（生成×3/收藏×5/浏览×1...带时间衰减） + viewCount×0.05 兼容冷启动
 */
router.get('/recipes/hot', asyncHandler(async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

  const all = await Recipe.find({ deletedAt: null, 'content.dishes.0': { $exists: true } });
  const dishScores = await getDishScores();
  const popScore = (r) => (r.content.dishes || []).reduce(
    (sum, d, i) => sum + (dishScores.get(`${r._id}:${i}`) || 0), 0
  ) + (r.viewCount || 0) * 0.05;

  const list = all
    .map(r => {
      const plain = JSON.parse(JSON.stringify(r));
      plain.heatScore = Number(popScore(r).toFixed(1));
      return plain;
    })
    .sort((a, b) => b.heatScore - a.heatScore)
    .slice(0, limit);

  res.json({ success: true, data: list });
}));

/**
 * 新增菜谱（后台手动录入）
 * POST /api/admin/recipes
 */
router.post('/recipes', asyncHandler(async (req, res) => {
  const { name, ingredients, content, categoryId, coverImage, isFeatured } = req.body;

  if (!name || !ingredients || !content) {
    return res.status(400).json({ success: false, errMsg: '缺少必填字段' });
  }

  const recipe = await Recipe.create({
    name,
    ingredients,
    content,
    categoryId: categoryId || '',
    coverImage: coverImage || '',
    isFeatured: !!isFeatured,
    source: 1  // 后台手动录入的标记为预置
  });

  res.json({ success: true, data: recipe });
}));

/**
 * 更新菜谱（支持 categoryId、coverImage、isFeatured）
 * PUT /api/admin/recipes/:id
 */
router.put('/recipes/:id', asyncHandler(async (req, res) => {
  const { categoryId, coverImage, isFeatured } = req.body;
  const update = {};
  if (categoryId !== undefined) update.categoryId = categoryId;
  if (coverImage !== undefined) update.coverImage = coverImage;
  if (isFeatured !== undefined) update.isFeatured = !!isFeatured;

  const recipe = await Recipe.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!recipe) return res.status(404).json({ success: false, errMsg: '菜谱不存在' });

  res.json({
    success: true,
    data: {
      _id: recipe._id,
      categoryId: recipe.categoryId,
      coverImage: recipe.coverImage,
      isFeatured: recipe.isFeatured
    }
  });
}));

/**
 * 切换菜谱精选状态
 * PATCH /api/admin/recipes/:id/featured
 */
router.patch('/recipes/:id/featured', asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe) return res.status(404).json({ success: false, errMsg: '菜谱不存在' });

  recipe.isFeatured = !recipe.isFeatured;
  await recipe.save();

  res.json({ success: true, data: { _id: recipe._id, isFeatured: recipe.isFeatured } });
}));

/**
 * 删除菜谱（软删除）
 * DELETE /api/admin/recipes/:id
 */
router.delete('/recipes/:id', asyncHandler(async (req, res) => {
  const recipe = await Recipe.findByIdAndUpdate(
    req.params.id,
    { deletedAt: new Date().toISOString() },
    { new: true }
  );
  if (!recipe) return res.status(404).json({ success: false, errMsg: '菜谱不存在' });
  res.json({ success: true, data: { _id: recipe._id, deletedAt: recipe.deletedAt } });
}));

/**
 * 将单道菜拆分为独立菜谱（v4 新增）
 * POST /api/admin/recipes/:id/dishes/:dishIndex/split
 * 拆出后该菜成为独立 Recipe，可单独设分类/封面/精选/删除；
 * 原菜谱中移除该菜，收藏关系同步迁移/重排索引
 */
router.post('/recipes/:id/dishes/:dishIndex/split', asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe || recipe.deletedAt) return res.status(404).json({ success: false, errMsg: '菜谱不存在' });

  const dishIndex = Number(req.params.dishIndex);
  const dishes = recipe.content?.dishes || [];
  if (!Number.isInteger(dishIndex) || dishIndex < 0 || dishIndex >= dishes.length) {
    return res.status(400).json({ success: false, errMsg: '菜品索引无效' });
  }
  if (dishes.length === 1) {
    return res.status(400).json({ success: false, errMsg: '仅剩 1 道菜，无需拆分' });
  }

  const dish = dishes[dishIndex];

  // 新建独立菜谱，继承原菜谱的基础信息
  const newRecipe = await Recipe.create({
    userId: recipe.userId || '',
    ingredients: recipe.ingredients || [],
    ingredientsHash: recipe.ingredientsHash || '',
    generationKey: `${recipe.generationKey || ''}_split_${dishIndex}_${Date.now()}`,
    generationMeta: recipe.generationMeta || {},
    content: { dishes: [dish] },
    categoryId: recipe.categoryId || '',
    coverImage: recipe.coverImage || '',
    source: recipe.source === 1 ? 1 : 0,
    isFeatured: false
  });

  // 从原菜谱移除该菜
  dishes.splice(dishIndex, 1);
  recipe.content.dishes = dishes;
  await recipe.save();

  // 收藏关系修正：被拆出的菜迁到新菜谱；后面的菜索引前移
  const favorites = await Favorite.find({ recipeId: recipe._id });
  for (const fav of favorites) {
    if (fav.dishIndex === dishIndex) {
      fav.recipeId = newRecipe._id;
      fav.dishIndex = 0;
      await fav.save();
    } else if (fav.dishIndex > dishIndex) {
      fav.dishIndex = fav.dishIndex - 1;
      await fav.save();
    }
  }

  res.json({ success: true, data: { newRecipeId: newRecipe._id, sourceRecipeId: recipe._id } });
}));

/**
 * 删除单道菜（v4 新增）
 * DELETE /api/admin/recipes/:id/dishes/:dishIndex
 * 菜删完后菜谱自动软删；收藏同步清理/重排索引
 */
router.delete('/recipes/:id/dishes/:dishIndex', asyncHandler(async (req, res) => {
  const recipe = await Recipe.findById(req.params.id);
  if (!recipe || recipe.deletedAt) return res.status(404).json({ success: false, errMsg: '菜谱不存在' });

  const dishIndex = Number(req.params.dishIndex);
  const dishes = recipe.content?.dishes || [];
  if (!Number.isInteger(dishIndex) || dishIndex < 0 || dishIndex >= dishes.length) {
    return res.status(400).json({ success: false, errMsg: '菜品索引无效' });
  }

  dishes.splice(dishIndex, 1);

  if (dishes.length === 0) {
    // 最后一道菜被删：菜谱整体软删，收藏全部清理
    recipe.deletedAt = new Date().toISOString();
    await recipe.save();
    const favorites = await Favorite.find({ recipeId: recipe._id });
    for (const fav of favorites) {
      await Favorite.deleteOne({ _id: fav._id });
    }
    return res.json({ success: true, data: { recipeDeleted: true } });
  }

  recipe.content.dishes = dishes;
  await recipe.save();

  // 收藏修正：对应菜的收藏删除，后面的索引前移
  const favorites = await Favorite.find({ recipeId: recipe._id });
  for (const fav of favorites) {
    if (fav.dishIndex === dishIndex) {
      await Favorite.deleteOne({ _id: fav._id });
    } else if (fav.dishIndex > dishIndex) {
      fav.dishIndex = fav.dishIndex - 1;
      await fav.save();
    }
  }

  res.json({ success: true, data: { remainingDishes: dishes.length } });
}));

// ========== 用户行为统计（v4 新增） ==========

/**
 * 行为埋点统计
 * GET /api/admin/behavior/stats
 * 返回：总事件数 / 今日事件数 / 按事件类型聚合
 */
router.get('/behavior/stats', asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const all = await BehaviorEvent.find({});
  const byType = {};
  let todayEvents = 0;
  const activeUsers = new Set();

  all.forEach(ev => {
    byType[ev.eventType] = (byType[ev.eventType] || 0) + 1;
    if (ev.userId) activeUsers.add(String(ev.userId));
    if (ev.createdAt && new Date(ev.createdAt) >= today) todayEvents += 1;
  });

  res.json({
    success: true,
    data: {
      totalEvents: all.length,
      todayEvents,
      activeUsers: activeUsers.size,
      byType
    }
  });
}));

// ========== API 调用日志 ==========

/**
 * 日志列表（分页）
 * GET /api/admin/logs?page=1&pageSize=20&callType=&cacheHit=
 */
router.get('/logs', asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 20, callType, cacheHit } = req.query;
  const skip = (Number(page) - 1) * Number(pageSize);

  const query = {};
  if (callType) query.callType = callType;
  if (cacheHit !== undefined && cacheHit !== '') query.cacheHit = cacheHit === 'true';

  const all = await ApiCallLog.find(query).sort({ createdAt: -1 });
  const list = all.slice(skip, skip + Number(pageSize));

  res.json({
    success: true,
    data: { list, total: all.length, page: Number(page), pageSize: Number(pageSize) }
  });
}));

/**
 * 日志统计（用于 Dashboard 图表）
 * GET /api/admin/logs/stats
 */
router.get('/logs/stats', asyncHandler(async (req, res) => {
  const all = await ApiCallLog.find({});

  // 按 callType 聚合
  const byType = {};
  // 按日期聚合（最近7天）
  const byDate = {};
  const today = new Date();
  const dateKeys = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dateKeys.push(key);
    byDate[key] = { generate: 0, recognize: 0, cache: 0 };
  }

  let totalTokens = 0;
  let totalCost = 0;
  let cacheHits = 0;

  all.forEach(log => {
    // 类型聚合
    const type = log.callType || 'other';
    byType[type] = (byType[type] || 0) + 1;

    // 日期聚合
    if (log.createdAt) {
      const key = log.createdAt.slice(0, 10);
      if (byDate[key]) {
        if (log.callType === 'recipe_generate') {
          if (log.cacheHit) byDate[key].cache += 1;
          else byDate[key].generate += 1;
        } else if (log.callType === 'image_recognize') {
          byDate[key].recognize += 1;
        }
      }
    }

    totalTokens += (log.inputTokens || 0) + (log.outputTokens || 0);
    totalCost += (log.cost || 0);
    if (log.cacheHit) cacheHits += 1;
  });

  res.json({
    success: true,
    data: {
      totalCalls: all.length,
      cacheHits,
      cacheRate: all.length > 0 ? (cacheHits / all.length * 100).toFixed(1) : 0,
      totalTokens,
      totalCost: totalCost.toFixed(4),
      byType,
      byDate: dateKeys.map(k => ({ date: k, ...byDate[k] }))
    }
  });
}));

// ========== AI 模型配置 ==========

/**
 * 获取所有 AI 配置
 * GET /api/admin/ai-configs
 */
router.get('/ai-configs', asyncHandler(async (req, res) => {
  const list = await AiConfig.find({}).sort({ createdAt: 1 });
  res.json({ success: true, data: list });
}));

/**
 * 新增配置
 * POST /api/admin/ai-configs
 */
router.post('/ai-configs', asyncHandler(async (req, res) => {
  const { name, description, type, model, baseUrl, apiKey, temperature, maxTokens, enabled, isDefault } = req.body;
  if (!name || !model || !baseUrl) {
    return res.status(400).json({ success: false, errMsg: '缺少必填字段(name/model/baseUrl)' });
  }

  // 若设为默认，取消同 type 其他默认
  if (isDefault) {
    const sameType = await AiConfig.find({ type, isDefault: true });
    for (const c of sameType) {
      await AiConfig.findByIdAndUpdate(c._id, { isDefault: false });
    }
  }

  const config = await AiConfig.create({
    name,
    description: description || '',
    type: type || 'text',
    model,
    baseUrl,
    apiKey: apiKey || '',
    temperature: temperature !== undefined ? Number(temperature) : 0.7,
    maxTokens: maxTokens !== undefined ? Number(maxTokens) : 2000,
    enabled: enabled !== false,
    isDefault: !!isDefault
  });

  res.json({ success: true, data: config });
}));

/**
 * 更新配置
 * PUT /api/admin/ai-configs/:id
 */
router.put('/ai-configs/:id', asyncHandler(async (req, res) => {
  const { name, description, type, model, baseUrl, apiKey, temperature, maxTokens, enabled, isDefault } = req.body;
  const update = {};
  if (name !== undefined) update.name = name;
  if (description !== undefined) update.description = description;
  if (type !== undefined) update.type = type;
  if (model !== undefined) update.model = model;
  if (baseUrl !== undefined) update.baseUrl = baseUrl;
  if (apiKey !== undefined) update.apiKey = apiKey;
  if (temperature !== undefined) update.temperature = Number(temperature);
  if (maxTokens !== undefined) update.maxTokens = Number(maxTokens);
  if (enabled !== undefined) update.enabled = enabled;
  if (isDefault !== undefined) update.isDefault = isDefault;

  // 若设为默认，取消同 type 其他默认
  if (isDefault) {
    const current = await AiConfig.findById(req.params.id);
    if (current) {
      const sameType = await AiConfig.find({ type: current.type, isDefault: true });
      for (const c of sameType) {
        if (String(c._id) !== String(req.params.id)) {
          await AiConfig.findByIdAndUpdate(c._id, { isDefault: false });
        }
      }
    }
  }

  const config = await AiConfig.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!config) return res.status(404).json({ success: false, errMsg: '配置不存在' });

  res.json({ success: true, data: config });
}));

/**
 * 删除配置
 * DELETE /api/admin/ai-configs/:id
 */
router.delete('/ai-configs/:id', asyncHandler(async (req, res) => {
  await AiConfig.deleteOne({ _id: req.params.id });
  res.json({ success: true, data: { _id: req.params.id } });
}));

/**
 * 测试配置连通性
 * POST /api/admin/ai-configs/:id/test
 */
router.post('/ai-configs/:id/test', asyncHandler(async (req, res) => {
  const config = await AiConfig.findById(req.params.id);
  if (!config) return res.status(404).json({ success: false, errMsg: '配置不存在' });

  const axios = require('axios');
  const startAt = Date.now();
  try {
    const response = await axios.post(
      `${config.baseUrl}/chat/completions`,
      {
        model: config.model,
        messages: [{ role: 'user', content: '你好，请回复"OK"' }],
        max_tokens: 10
      },
      {
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );
    const reply = response.data.choices?.[0]?.message?.content || '';
    res.json({
      success: true,
      data: {
        ok: true,
        reply: reply.slice(0, 100),
        latency: Date.now() - startAt
      }
    });
  } catch (err) {
    res.json({
      success: true,
      data: {
        ok: false,
        error: err.response?.data?.error?.message || err.message,
        latency: Date.now() - startAt
      }
    });
  }
}));

// ========== 食材营养库管理 ==========

/**
 * 食材列表（分页，支持 keyword + category 筛选）
 * GET /api/admin/ingredients?page=1&pageSize=20&keyword=&category=
 */
router.get('/ingredients', asyncHandler(async (req, res) => {
  const { page = 1, pageSize = 20, keyword, category } = req.query;
  const skip = (Number(page) - 1) * Number(pageSize);

  let ingredients = await Ingredient.find({ deletedAt: null }).sort({ category: 1, createdAt: 1 });

  if (keyword) {
    const kw = keyword.toLowerCase();
    ingredients = ingredients.filter(i =>
      (i.name || '').toLowerCase().includes(kw) ||
      (Array.isArray(i.aliases) && i.aliases.some(a => (a || '').toLowerCase().includes(kw)))
    );
  }
  if (category) {
    ingredients = ingredients.filter(i => i.category === category);
  }

  const list = ingredients.slice(skip, skip + Number(pageSize));
  res.json({
    success: true,
    data: { list, total: ingredients.length, page: Number(page), pageSize: Number(pageSize) }
  });
}));

/**
 * 新增食材
 * POST /api/admin/ingredients
 */
router.post('/ingredients', asyncHandler(async (req, res) => {
  const { name, aliases, category, ediblePart, defaultWeight, unitWeight, nutrition } = req.body;
  if (!name) {
    return res.status(400).json({ success: false, errMsg: '食材名称为必填' });
  }

  // 重名检查
  const exists = await Ingredient.findOne({ name, deletedAt: null });
  if (exists) {
    return res.status(400).json({ success: false, errMsg: `食材「${name}」已存在` });
  }

  const ingredient = await Ingredient.create({
    name,
    aliases: Array.isArray(aliases) ? aliases : [],
    category: category || 'other',
    ediblePart: ediblePart != null ? Number(ediblePart) : 100,
    defaultWeight: defaultWeight != null ? Number(defaultWeight) : 100,
    unitWeight: unitWeight != null ? Number(unitWeight) : null,
    nutrition: {
      calories: Number(nutrition?.calories) || 0,
      protein: Number(nutrition?.protein) || 0,
      fat: Number(nutrition?.fat) || 0,
      carbs: Number(nutrition?.carbs) || 0,
      fiber: Number(nutrition?.fiber) || 0,
      sodium: Number(nutrition?.sodium) || 0
    }
  });

  res.json({ success: true, data: ingredient });
}));

/**
 * 更新食材
 * PUT /api/admin/ingredients/:id
 */
router.put('/ingredients/:id', asyncHandler(async (req, res) => {
  const { name, aliases, category, ediblePart, defaultWeight, unitWeight, nutrition } = req.body;
  const update = {};
  if (name !== undefined) update.name = name;
  if (aliases !== undefined) update.aliases = Array.isArray(aliases) ? aliases : [];
  if (category !== undefined) update.category = category;
  if (ediblePart !== undefined) update.ediblePart = Number(ediblePart);
  if (defaultWeight !== undefined) update.defaultWeight = Number(defaultWeight);
  if (unitWeight !== undefined) update.unitWeight = unitWeight == null ? null : Number(unitWeight);
  if (nutrition !== undefined) {
    update.nutrition = {
      calories: Number(nutrition.calories) || 0,
      protein: Number(nutrition.protein) || 0,
      fat: Number(nutrition.fat) || 0,
      carbs: Number(nutrition.carbs) || 0,
      fiber: Number(nutrition.fiber) || 0,
      sodium: Number(nutrition.sodium) || 0
    };
  }

  const ingredient = await Ingredient.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!ingredient) return res.status(404).json({ success: false, errMsg: '食材不存在' });

  res.json({ success: true, data: ingredient });
}));

/**
 * 删除食材（软删除）
 * DELETE /api/admin/ingredients/:id
 */
router.delete('/ingredients/:id', asyncHandler(async (req, res) => {
  const ingredient = await Ingredient.findByIdAndUpdate(
    req.params.id,
    { deletedAt: new Date().toISOString() },
    { new: true }
  );
  if (!ingredient) return res.status(404).json({ success: false, errMsg: '食材不存在' });
  res.json({ success: true, data: { _id: ingredient._id, deletedAt: ingredient.deletedAt } });
}));

module.exports = router;
