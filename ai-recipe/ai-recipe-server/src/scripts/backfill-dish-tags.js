/**
 * backfill-dish-tags.js — 存量菜谱 dishType/flavor/cuisine/suitableFor 标签回填（一次性/可重复执行）
 * 用法：node src/scripts/backfill-dish-tags.js [目标Recipe.json路径]
 * 默认目标：pro-data/Recipe.json（线上数据）
 *
 * 本脚本用菜名/步骤关键词启发式打标，零 AI 成本；已有标签的字段不覆盖。
 */
const fs = require('fs');
const path = require('path');

const RECIPE_FILE = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(__dirname, '../../../pro-data/Recipe.json');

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

// ========== cuisine 规则 ==========
const CUISINE_RULES = [
  { c: '川', kws: ['麻辣', '花椒', '豆瓣酱', '麻婆', '回锅', '鱼香', '宫保', '辣子', '水煮肉', '水煮鱼', '钵钵鸡'] },
  { c: '粤', kws: ['白切', '白灼', '老火', '广式', '煲仔', '烧鹅', '蒸鱼', '清蒸', '白灼虾'] },
  { c: '湘', kws: ['剁椒', '腊味', '小炒肉', '辣椒炒肉', '攸县香干'] },
  { c: '鲁', kws: ['葱烧', '糖醋黄河', '九转大肠'] },
  { c: '日式', kws: ['寿司', '刺身', '味增', '天妇罗', '照烧'] },
  { c: '西式', kws: ['意面', '披萨', '汉堡', '沙拉', '奶油', '芝士', '牛排'] },
  { c: '家常', kws: [] }
];

function inferCuisine(dish) {
  const text = `${dish.name || ''} ${(dish.ingredients || []).map(i => i.name).join('')}`;
  for (const rule of CUISINE_RULES) {
    if (rule.kws.length === 0) continue;
    if (rule.kws.some(kw => text.includes(kw))) return rule.c;
  }
  return '家常';
}

// ========== suitableFor 规则（返回数组） ==========
function inferSuitableFor(dish) {
  const text = `${dish.name || ''} ${(dish.ingredients || []).map(i => i.name).join('')} ${(dish.steps || []).join('')}`;
  const tags = new Set();
  const lean = ['鸡胸', '鸡胸肉', '西兰花', '虾仁', '鲈鱼', '鳕鱼', '三文鱼', '瘦牛肉', '牛腱', '燕麦'];
  if (lean.some(k => text.includes(k))) { tags.add('减脂期'); tags.add('增肌期'); }
  if (dish.dishType === '素菜') tags.add('素食者');
  if (dish.dishType === '汤羹' || /粥|炖烂|软烂|清蒸/.test(text)) tags.add('老人');
  if (/酸甜|番茄炒蛋|蒸蛋|蛋挞|土豆泥/.test(text)) tags.add('儿童');
  if (dish.cookTime && Number(dish.cookTime) <= 15) tags.add('上班族');
  if (tags.size === 0) tags.add('一般人群');
  return [...tags];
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
      if (!dish.cuisine) {
        dish.cuisine = inferCuisine(dish);
        updatedDishes++;
        touched = true;
      }
      if (!Array.isArray(dish.suitableFor) || dish.suitableFor.length === 0) {
        dish.suitableFor = inferSuitableFor(dish);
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
