/**
 * nutritionCalc.js — 食材营养计算工具
 * 基于食材库（Ingredient 模型）按用量换算累计营养值
 * 数据参考《中国食物成分表》标准版第6版
 */
const Ingredient = require('../models/Ingredient');

// ========== 单位换算常量 ==========
const UNIT_GRAMS = {
  // 体积/计量 → 克数（近似）
  '勺': 15, '汤匙': 15, '大勺': 15, '汤勺': 15,
  '茶匙': 5, '小勺': 5, '茶勺': 5,
  '勺(大)': 15, '勺(小)': 5,
  '杯': 240, '碗': 250, '盘': 200,
  '毫升': 1, 'ml': 1,
  '滴': 0.05, ' pinch': 0.3
};

// 数量单位（依赖食材 unitWeight）
const COUNT_UNITS = ['个', '只', '根', '条', '块', '片', '颗', '头', '尾', '把', '束', '瓣'];

// 模糊量词 → 默认克数
const FUZZY_AMOUNTS = ['适量', '少许', '一小撮', '若干', '按口味', '依个人口味', '个人喜好'];

/**
 * 解析用量字符串 → 克数
 * @param {string} amountStr 用量描述，如 "200g"、"1勺"、"适量"、"2个"
 * @param {object} ingredient 食材记录（用于 unitWeight / defaultWeight）
 * @returns {number} 克数（解析失败返回 0）
 */
function parseAmount(amountStr, ingredient) {
  if (!amountStr || typeof amountStr !== 'string') return 0;
  const s = amountStr.trim().replace(/\s+/g, '').replace(/（/g, '(').replace(/）/g, ')');

  // 1. 提取括号前的主部分（如 "200g(约2个)" → "200g"）
  const parenIdx = s.indexOf('(');
  const main = parenIdx > 0 ? s.slice(0, parenIdx) : s;

  // 2. 数字 + 克/毫升
  const gMatch = main.match(/^(\d+(?:\.\d+)?)\s*(g|克|公克)$/i);
  if (gMatch) return parseFloat(gMatch[1]);

  const mlMatch = main.match(/^(\d+(?:\.\d+)?)\s*(ml|毫升)$/i);
  if (mlMatch) return parseFloat(mlMatch[1]); // 水/油近似 1:1

  // 3. 数字 + 数量单位（个/只/根...）
  const countRe = new RegExp('^(\\d+(?:\\.\\d+)?)\\s*(' + COUNT_UNITS.join('|') + ')$');
  const countMatch = main.match(countRe);
  if (countMatch) {
    const count = parseFloat(countMatch[1]);
    const unitW = ingredient?.unitWeight;
    if (unitW && unitW > 0) return count * unitW;
    // 食材库未配置 unitWeight 时，按品类粗略兜底
    return count * 100;
  }

  // 4. 数字 + 勺/茶匙/杯...
  for (const unit in UNIT_GRAMS) {
    const re = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${unit}$`);
    const m = main.match(re);
    if (m) return parseFloat(m[1]) * UNIT_GRAMS[unit];
  }
  // 复合：如 "1大勺"、"2小勺"
  const compoundMatch = main.match(/^(\d+(?:\.\d+)?)\s*(大勺|小勺)$/);
  if (compoundMatch) {
    return parseFloat(compoundMatch[1]) * (compoundMatch[2] === '大勺' ? 15 : 5);
  }

  // 5. 纯数字（如 "200"）→ 视为克
  const numMatch = main.match(/^(\d+(?:\.\d+)?)$/);
  if (numMatch) return parseFloat(numMatch[1]);

  // 6. 模糊量词 → 食材默认用量
  if (FUZZY_AMOUNTS.some(f => s.includes(f))) {
    return ingredient?.defaultWeight || 50;
  }

  // 7. "1小把"、"半根" 等无法精确解析 → 兜底默认用量
  return ingredient?.defaultWeight || 50;
}

/**
 * 构建食材名 → 食材记录的查询索引（含别名）
 * @param {string[]} names 需要查询的食材名
 * @returns {Promise<{nameToIngredient: Map, missing: string[]}>}
 */
async function buildIngredientIndex(names) {
  const all = await Ingredient.find({ deletedAt: null });
  const nameToIngredient = new Map();

  for (const ing of all) {
    // 标准名
    if (ing.name) nameToIngredient.set(ing.name, ing);
    // 别名
    if (Array.isArray(ing.aliases)) {
      for (const a of ing.aliases) {
        if (a) nameToIngredient.set(a, ing);
      }
    }
  }

  const missing = [];
  for (const n of names) {
    if (!nameToIngredient.has(n)) missing.push(n);
  }
  return { nameToIngredient, missing };
}

/**
 * 模糊匹配（针对食材名带修饰，如 "番茄块"、"去皮番茄"）
 */
function fuzzyMatch(name, nameToIngredient) {
  if (!name) return null;
  // 精确
  if (nameToIngredient.has(name)) return nameToIngredient.get(name);
  // 包含匹配：食材库中某个标准名/别名是 name 的子串
  for (const [key, ing] of nameToIngredient) {
    if (key.length >= 2 && name.includes(key)) return ing;
  }
  // 反向：name 是某标准名的子串
  for (const [key, ing] of nameToIngredient) {
    if (key.length >= 2 && key.includes(name)) return ing;
  }
  return null;
}

/**
 * 计算单道菜的营养
 * @param {Array<{name, amount}>} ingredients
 * @returns {Promise<{nutrition, matched, missing, details}>}
 */
async function calcDishNutrition(ingredients) {
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    return {
      nutrition: { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 0 },
      matched: [], missing: [], details: []
    };
  }

  const names = ingredients.map(i => i.name).filter(Boolean);
  const { nameToIngredient, missing: preMissing } = await buildIngredientIndex(names);

  const result = { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 0 };
  const matched = [];
  const missing = [];
  const details = [];

  for (const item of ingredients) {
    const ing = fuzzyMatch(item.name, nameToIngredient);
    if (!ing) {
      missing.push(item.name);
      continue;
    }
    const grams = parseAmount(item.amount, ing);
    if (grams <= 0) continue;

    // 按可食部比例折算
    const edible = (ing.ediblePart == null || ing.ediblePart <= 0) ? 100 : ing.ediblePart;
    const edibleGrams = grams * (edible / 100);
    const factor = edibleGrams / 100; // 营养值基准是 100g

    const n = ing.nutrition || {};
    const contrib = {
      name: item.name,
      standardName: ing.name,
      grams,
      edibleGrams: Math.round(edibleGrams * 10) / 10,
      calories: Math.round((n.calories || 0) * factor),
      protein: Math.round((n.protein || 0) * factor * 10) / 10,
      fat: Math.round((n.fat || 0) * factor * 10) / 10,
      carbs: Math.round((n.carbs || 0) * factor * 10) / 10
    };

    result.calories += contrib.calories;
    result.protein += contrib.protein;
    result.fat += contrib.fat;
    result.carbs += contrib.carbs;
    result.fiber += (n.fiber || 0) * factor;
    result.sodium += (n.sodium || 0) * factor;

    matched.push(item.name);
    details.push(contrib);
  }

  // 取整
  return {
    nutrition: {
      calories: Math.round(result.calories),
      protein: Math.round(result.protein * 10) / 10,
      fat: Math.round(result.fat * 10) / 10,
      carbs: Math.round(result.carbs * 10) / 10,
      fiber: Math.round(result.fiber * 10) / 10,
      sodium: Math.round(result.sodium)
    },
    matched: [...new Set(matched)],
    missing: [...new Set(missing)],
    details
  };
}

/**
 * 批量计算多道菜的营养
 * @param {Array<{ingredients: Array<{name, amount}>}>} dishes
 */
async function calcMultiDishNutrition(dishes) {
  const results = [];
  for (const dish of dishes) {
    const r = await calcDishNutrition(dish.ingredients || []);
    results.push(r);
  }
  return results;
}

module.exports = {
  parseAmount,
  buildIngredientIndex,
  fuzzyMatch,
  calcDishNutrition,
  calcMultiDishNutrition
};
