/**
 * backfill-dish-tags.js — 存量菜谱 dishType/flavor 标签回填（一次性/可重复执行）
 * 用法：node src/scripts/backfill-dish-tags.js
 *
 * 背景：v4 起 AI 生成会输出 dishType/flavor，但存量 Recipe.json 没有这两个字段。
 * 本脚本用菜名/步骤关键词启发式打标，零 AI 成本；已有标签的菜品不覆盖。
 */
const fs = require('fs');
const path = require('path');

const RECIPE_FILE = path.join(__dirname, '../../data/Recipe.json');

// ========== dishType 规则（按优先级从上到下匹配） ==========
const DISH_TYPE_RULES = [
  { type: '汤羹', kws: ['汤', '羹', '煲', '炖盅', '滚汤', '蛋花'] },
  { type: '凉菜', kws: ['凉拌', '沙拉', '白切', '卤', '腌', '拍黄瓜'] },
  { type: '主食', kws: ['炒饭', '炒面', '拌面', '焖饭', '粥', '饺子', '包子', '馒头', '饼', '意面', '盖饭', '煲仔饭'] },
  { type: '素菜', kws: ['炒青菜', '炒时蔬', '素炒', '清炒西兰花', '炒蔬菜', '凉拌蔬菜'] },
  { type: '荤菜', kws: [] } // 兜底：含动物蛋白关键词或未命中时默认
];
const MEAT_KEYWORDS = [
  '猪肉', '五花', '排骨', '牛肉', '牛腩', '牛排', '羊肉', '鸡', '鸭', '鹅',
  '鱼', '虾', '蟹', '贝', '鱿', '海鲜', '鸡蛋', '蛋', '豆腐', '肉末', '肉丝', '肉片', '火腿', '腊肠', '培根'
];

// ========== flavor 规则 ==========
const FLAVOR_RULES = [
  { flavor: '香辣', kws: ['辣', '麻辣', '豆瓣酱', '辣椒', '花椒', '水煮', '香辣', '剁椒', '泡椒'] },
  { flavor: '酸甜', kws: ['糖醋', '番茄', '酸甜', '柠檬', '菠萝', '酸汤'] },
  { flavor: '浓郁', kws: ['红烧', '焖', '酱', '咖喱', '卤', '浓汤', '奶油', '芝士', '蚝油'] },
  { flavor: '清淡', kws: ['清蒸', '白灼', '清炒', '水煮', '蒸', '凉拌', '沙拉', '清汤', '焯'] },
  { flavor: '咸鲜', kws: [] } // 兜底
];

function inferDishType(dish) {
  const text = `${dish.name || ''} ${(dish.ingredients || []).map(i => i.name).join('')}`;
  for (const rule of DISH_TYPE_RULES) {
    if (rule.kws.length === 0) continue;
    if (rule.kws.some(kw => text.includes(kw))) return rule.type;
  }
  if (MEAT_KEYWORDS.some(kw => text.includes(kw))) return '荤菜';
  return '素菜';
}

function inferFlavor(dish) {
  const text = `${dish.name || ''} ${(dish.steps || []).join('')} ${(dish.ingredients || []).map(i => i.name).join('')}`;
  for (const rule of FLAVOR_RULES) {
    if (rule.kws.length === 0) continue;
    if (rule.kws.some(kw => text.includes(kw))) return rule.flavor;
  }
  return '咸鲜';
}

function main() {
  if (!fs.existsSync(RECIPE_FILE)) {
    console.error('[BackfillTags] 未找到 Recipe.json:', RECIPE_FILE);
    process.exit(1);
  }

  const recipes = JSON.parse(fs.readFileSync(RECIPE_FILE, 'utf-8'));
  let updatedDishes = 0;
  let updatedRecipes = 0;

  recipes.forEach(recipe => {
    const dishes = recipe?.content?.dishes;
    if (!Array.isArray(dishes)) return;
    let touched = false;
    dishes.forEach(dish => {
      if (!dish.dishType) {
        dish.dishType = inferDishType(dish);
        updatedDishes++;
        touched = true;
      }
      if (!dish.flavor) {
        dish.flavor = inferFlavor(dish);
        updatedDishes++;
        touched = true;
      }
    });
    if (touched) updatedRecipes++;
  });

  if (updatedRecipes > 0) {
    fs.writeFileSync(RECIPE_FILE, JSON.stringify(recipes, null, 2), 'utf-8');
  }
  console.log(`[BackfillTags] 完成：${updatedRecipes} 份菜谱 / ${updatedDishes} 个字段打标（已有标签未覆盖）`);
}

main();
