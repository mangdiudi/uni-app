/**
 * 批量补充缺失食材到食材库
 * 营养数据参考《中国食物成分表》标准版第6版（每100g可食部）
 */
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../../data/Ingredient.json');
const data = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

let nextId = Math.max(...data.map(i => parseInt(i._id))) + 1;
const now = new Date().toISOString();

function add(name, aliases, category, ediblePart, defaultWeight, unitWeight, nutrition) {
  data.push({
    name,
    aliases,
    category,
    ediblePart,
    defaultWeight,
    unitWeight,
    nutrition,
    _id: String(nextId++),
    createdAt: now,
    updatedAt: now,
    deletedAt: null
  });
}

// ========== 肉禽类 ==========
add('鸡爪', ['鸡脚', '凤爪'], 'meat', 60, 200, 35,
  { calories: 254, protein: 23.9, fat: 16.4, carbs: 0, fiber: 0, sodium: 68 });
add('鸡腿肉', ['鸡腿'], 'meat', 85, 200, 150,
  { calories: 181, protein: 16, fat: 13, carbs: 0, fiber: 0, sodium: 65 });
add('猪大肠', ['肥肠'], 'meat', 100, 300, 0,
  { calories: 196, protein: 6.9, fat: 18.7, carbs: 0, fiber: 0, sodium: 46 });
add('猪蹄', ['猪脚', '猪手'], 'meat', 60, 400, 300,
  { calories: 260, protein: 22.6, fat: 18.8, carbs: 0, fiber: 0, sodium: 60 });
add('培根', ['烟肉'], 'meat', 100, 80, 25,
  { calories: 181, protein: 7.4, fat: 15.3, carbs: 1.5, fiber: 0, sodium: 764 });
add('火腿', ['火腿丁', '火腿末', '火腿片', '火腿肠'], 'meat', 100, 50, 0,
  { calories: 145, protein: 16, fat: 7.6, carbs: 3.6, fiber: 0, sodium: 920 });
add('腊肉', ['熏肉'], 'meat', 100, 100, 0,
  { calories: 498, protein: 11.8, fat: 48.8, carbs: 2.9, fiber: 0, sodium: 764 });
add('肉末', ['肉糜', '肉馅', '猪肉末'], 'meat', 100, 100, 0,
  { calories: 143, protein: 20.3, fat: 6.2, carbs: 1.5, fiber: 0, sodium: 57 });

// ========== 水产海鲜 ==========
add('三文鱼', ['鲑鱼'], 'seafood', 90, 200, 0,
  { calories: 139, protein: 20.4, fat: 6.3, carbs: 0, fiber: 0, sodium: 63 });
add('鲍鱼', [], 'seafood', 85, 100, 50,
  { calories: 105, protein: 12.6, fat: 0.8, carbs: 6.6, fiber: 0, sodium: 201 });
add('龙虾', ['鲜活龙虾', '麻辣龙虾', '龙虾肉', '龙虾头尾'], 'seafood', 65, 300, 500,
  { calories: 93, protein: 18.6, fat: 1.1, carbs: 1, fiber: 0, sodium: 165 });
add('虾皮', ['虾米'], 'seafood', 100, 10, 0,
  { calories: 153, protein: 30.7, fat: 2.2, carbs: 2.5, fiber: 0, sodium: 5057 });
add('熟蟹肉', ['蟹肉', '蟹黄'], 'seafood', 100, 100, 0,
  { calories: 95, protein: 13.8, fat: 3.6, carbs: 2.3, fiber: 0, sodium: 260 });

// ========== 蔬菜类 ==========
add('山药', ['淮山', '铁棍山药'], 'vegetable', 83, 200, 0,
  { calories: 56, protein: 1.9, fat: 0.2, carbs: 12.4, fiber: 0.8, sodium: 18 });
add('芦笋', [], 'vegetable', 90, 150, 0,
  { calories: 19, protein: 2.6, fat: 0.2, carbs: 2.5, fiber: 1.9, sodium: 3 });
add('莴笋', ['莴苣'], 'vegetable', 60, 200, 0,
  { calories: 14, protein: 1, fat: 0.1, carbs: 2.8, fiber: 0.6, sodium: 36 });
add('蒜苔', ['蒜薹'], 'vegetable', 85, 150, 0,
  { calories: 61, protein: 2, fat: 0.3, carbs: 13.5, fiber: 2.5, sodium: 4 });
add('蒜苗', ['青蒜', '青蒜苗'], 'vegetable', 85, 100, 0,
  { calories: 40, protein: 2.4, fat: 0.4, carbs: 8, fiber: 1.8, sodium: 14 });
add('西葫芦', ['角瓜'], 'vegetable', 92, 200, 0,
  { calories: 18, protein: 0.8, fat: 0.2, carbs: 3.5, fiber: 1, sodium: 5 });
add('豆角', ['四季豆', '扁豆', '芸豆'], 'vegetable', 90, 200, 0,
  { calories: 34, protein: 2.5, fat: 0.2, carbs: 6.7, fiber: 2.1, sodium: 4 });
add('豌豆', ['青豆'], 'vegetable', 100, 100, 0,
  { calories: 111, protein: 7.4, fat: 0.3, carbs: 21.2, fiber: 3, sodium: 1 });
add('彩椒', ['甜椒', '甜辣椒', '灯笼椒'], 'vegetable', 92, 100, 100,
  { calories: 22, protein: 1, fat: 0.2, carbs: 4.5, fiber: 1.4, sodium: 4 });
add('红椒', ['红辣椒'], 'vegetable', 90, 50, 30,
  { calories: 22, protein: 1.3, fat: 0.3, carbs: 4.3, fiber: 1.5, sodium: 3 });
add('小米辣', ['小米椒', '指天椒'], 'vegetable', 90, 20, 5,
  { calories: 22, protein: 1.3, fat: 0.3, carbs: 4.3, fiber: 1.5, sodium: 3 });
add('鲜百合', ['百合'], 'vegetable', 95, 50, 0,
  { calories: 162, protein: 3.2, fat: 0.1, carbs: 37.1, fiber: 1.7, sodium: 8 });
add('紫菜', ['干紫菜'], 'vegetable', 100, 5, 0,
  { calories: 250, protein: 26.7, fat: 1.1, carbs: 44.1, fiber: 21.6, sodium: 710 });
add('酸豆角', ['酸豇豆'], 'vegetable', 100, 80, 0,
  { calories: 25, protein: 2, fat: 0.2, carbs: 4.5, fiber: 1.5, sodium: 800 });
add('西芹', ['美芹'], 'vegetable', 92, 100, 0,
  { calories: 17, protein: 0.8, fat: 0.1, carbs: 3.3, fiber: 1.4, sodium: 73 });

// ========== 调味料/香料 ==========
add('花椒', ['麻椒'], 'seasoning', 100, 5, 0,
  { calories: 258, protein: 6.7, fat: 8.9, carbs: 35.7, fiber: 28.7, sodium: 47 });
add('花椒粉', [], 'seasoning', 100, 3, 0,
  { calories: 258, protein: 6.7, fat: 8.9, carbs: 35.7, fiber: 28.7, sodium: 47 });
add('花椒油', [], 'seasoning', 100, 5, 0,
  { calories: 90, protein: 0, fat: 9.9, carbs: 0, fiber: 0, sodium: 1 });
add('八角', ['大料', '大茴香'], 'seasoning', 100, 3, 2,
  { calories: 337, protein: 6.3, fat: 15.9, carbs: 35.4, fiber: 14.6, sodium: 32 });
add('桂皮', ['肉桂'], 'seasoning', 100, 3, 0,
  { calories: 247, protein: 4, fat: 1.2, carbs: 56, fiber: 53.1, sodium: 10 });
add('肉桂粉', ['桂皮粉'], 'seasoning', 100, 2, 0,
  { calories: 247, protein: 4, fat: 1.2, carbs: 56, fiber: 53.1, sodium: 10 });
add('五香粉', [], 'seasoning', 100, 3, 0,
  { calories: 285, protein: 8, fat: 8, carbs: 45, fiber: 20, sodium: 100 });
add('白胡椒', [], 'seasoning', 100, 2, 0,
  { calories: 251, protein: 10.4, fat: 3.3, carbs: 47.3, fiber: 10.4, sodium: 20 });
add('白胡椒粉', [], 'seasoning', 100, 2, 0,
  { calories: 251, protein: 10.4, fat: 3.3, carbs: 47.3, fiber: 10.4, sodium: 20 });
add('黑胡椒', ['黑胡椒粉'], 'seasoning', 100, 2, 0,
  { calories: 251, protein: 10.4, fat: 3.3, carbs: 47.3, fiber: 10.4, sodium: 20 });
add('胡椒粉', [], 'seasoning', 100, 2, 0,
  { calories: 251, protein: 10.4, fat: 3.3, carbs: 47.3, fiber: 10.4, sodium: 20 });
add('孜然粉', ['孜然'], 'seasoning', 100, 3, 0,
  { calories: 375, protein: 17.8, fat: 22.5, carbs: 33.7, fiber: 10.5, sodium: 77 });
add('蒜粉', ['蒜蓉粉'], 'seasoning', 100, 3, 0,
  { calories: 331, protein: 16.6, fat: 0.7, carbs: 72.7, fiber: 9, sodium: 60 });
add('鸡精', ['鸡粉'], 'seasoning', 100, 3, 0,
  { calories: 200, protein: 8, fat: 2, carbs: 35, fiber: 0, sodium: 8000 });
add('冰糖', [], 'seasoning', 100, 15, 0,
  { calories: 397, protein: 0, fat: 0, carbs: 99.3, fiber: 0, sodium: 2 });
add('蜂蜜', [], 'seasoning', 100, 15, 0,
  { calories: 321, protein: 0.4, fat: 1.9, carbs: 75.6, fiber: 0.4, sodium: 3 });
add('米酒', ['醪糟', '酒酿'], 'seasoning', 100, 30, 0,
  { calories: 91, protein: 1.6, fat: 0, carbs: 18.6, fiber: 0, sodium: 10 });
add('豆豉', ['淡豆豉'], 'seasoning', 100, 15, 0,
  { calories: 244, protein: 20.6, fat: 8.2, carbs: 24.9, fiber: 4.9, sodium: 1500 });
add('泡椒', ['泡辣椒', '剁椒'], 'seasoning', 100, 30, 0,
  { calories: 25, protein: 1, fat: 0.3, carbs: 5, fiber: 1.2, sodium: 600 });
add('辣椒油', ['红油', '油辣子'], 'seasoning', 100, 10, 0,
  { calories: 90, protein: 0.5, fat: 9.9, carbs: 0.5, fiber: 0, sodium: 5 });
add('香油', ['芝麻油', '麻油'], 'seasoning', 100, 5, 0,
  { calories: 898, protein: 0, fat: 99.7, carbs: 0.2, fiber: 0, sodium: 1 });
add('黄油', ['奶油', '牛油'], 'seasoning', 100, 20, 0,
  { calories: 717, protein: 0.9, fat: 81.1, carbs: 0.1, fiber: 0, sodium: 643 });
add('橄榄油', [], 'seasoning', 100, 10, 0,
  { calories: 899, protein: 0, fat: 99.9, carbs: 0, fiber: 0, sodium: 0 });
add('蒸鱼豉油', [], 'seasoning', 100, 15, 0,
  { calories: 75, protein: 8, fat: 0, carbs: 10, fiber: 0, sodium: 5000 });
add('海盐', [], 'seasoning', 100, 3, 0,
  { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 38000 });
add('代糖', ['零卡糖', '赤藓糖醇'], 'seasoning', 100, 5, 0,
  { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sodium: 0 });
add('蟹黄酱', ['蟹酱'], 'seasoning', 100, 20, 0,
  { calories: 250, protein: 15, fat: 20, carbs: 3, fiber: 0, sodium: 800 });
add('柠檬汁', ['柠檬'], 'seasoning', 100, 15, 30,
  { calories: 29, protein: 0.9, fat: 0.3, carbs: 9.3, fiber: 1.3, sodium: 2 });
add('高汤', ['素高汤', '鸡汤', '骨汤'], 'seasoning', 100, 200, 0,
  { calories: 5, protein: 0.5, fat: 0.1, carbs: 0.5, fiber: 0, sodium: 200 });

// ========== 谷物/主食 ==========
add('米粉', ['米线', '河粉'], 'grain', 100, 200, 0,
  { calories: 110, protein: 2.6, fat: 0.3, carbs: 24.3, fiber: 0.5, sodium: 150 });
add('碱水面', ['热干面', '鲜面条'], 'grain', 100, 200, 0,
  { calories: 280, protein: 9, fat: 1, carbs: 58, fiber: 1, sodium: 400 });
add('年糕', ['糯米年糕'], 'grain', 100, 150, 0,
  { calories: 154, protein: 3.3, fat: 0.6, carbs: 34.7, fiber: 0.8, sodium: 10 });
add('吐司', ['面包片', '吐司面包'], 'grain', 100, 60, 30,
  { calories: 266, protein: 8, fat: 3.2, carbs: 50, fiber: 2, sodium: 450 });
add('饺子皮', ['水饺皮'], 'grain', 100, 100, 10,
  { calories: 280, protein: 8, fat: 1, carbs: 58, fiber: 1, sodium: 200 });
add('馄饨皮', ['云吞皮'], 'grain', 100, 80, 8,
  { calories: 280, protein: 8, fat: 1, carbs: 58, fiber: 1, sodium: 200 });

// ========== 蛋/干果/其他 ==========
add('皮蛋', ['松花蛋', '变蛋'], 'egg', 90, 60, 60,
  { calories: 171, protein: 14.2, fat: 10.7, carbs: 4.5, fiber: 0, sodium: 549 });
add('枸杞', ['枸杞子'], 'other', 100, 10, 0,
  { calories: 258, protein: 13.9, fat: 1.5, carbs: 64.1, fiber: 16.9, sodium: 252 });
add('红枣', ['大枣', '干枣'], 'other', 90, 20, 10,
  { calories: 125, protein: 1.6, fat: 0.2, carbs: 30.5, fiber: 1.6, sodium: 6 });
add('板栗', ['栗子', '新鲜栗子', '熟栗子', '糖炒栗子'], 'other', 85, 100, 10,
  { calories: 185, protein: 4.2, fat: 1.7, carbs: 40.5, fiber: 1.7, sodium: 2 });
add('核桃', ['核桃碎', '核桃仁'], 'other', 65, 30, 8,
  { calories: 654, protein: 14.9, fat: 58.8, carbs: 19.1, fiber: 9.5, sodium: 6 });
add('牛油果', ['鳄梨', '牛油果仁'], 'fruit', 75, 100, 150,
  { calories: 171, protein: 2, fat: 15.3, carbs: 7.4, fiber: 6.7, sodium: 7 });
add('啤酒', [], 'other', 100, 330, 330,
  { calories: 34, protein: 0.3, fat: 0, carbs: 3.1, fiber: 0, sodium: 9 });
add('可乐', [], 'other', 100, 330, 330,
  { calories: 43, protein: 0, fat: 0, carbs: 10.6, fiber: 0, sodium: 12 });
add('泡打粉', ['发粉'], 'other', 100, 5, 0,
  { calories: 53, protein: 0, fat: 0, carbs: 13, fiber: 0, sodium: 10600 });
add('迷迭香', [], 'seasoning', 100, 2, 0,
  { calories: 131, protein: 3.3, fat: 5.9, carbs: 20.7, fiber: 14.1, sodium: 26 });

// ========== 给已有食材追加别名 ==========
const aliasUpdates = {
  '鸡胸肉': ['鸡丁'],
  '羊肉': ['羊腩块', '羊肉块'],
  '螃蟹': ['熟蟹肉'],
  '辣椒': ['线椒', '青红椒'],
  '芹菜': ['香芹'],
  '葱': ['葱段', '葱花'],
  '木耳菜': ['木耳菜']
};

for (const [targetName, newAliases] of Object.entries(aliasUpdates)) {
  const item = data.find(i => i.name === targetName);
  if (item) {
    if (!item.aliases) item.aliases = [];
    for (const a of newAliases) {
      if (!item.aliases.includes(a)) {
        item.aliases.push(a);
      }
    }
    item.updatedAt = now;
  }
}

// 写入文件
fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf-8');
console.log(`✅ 食材库更新完成！`);
console.log(`   原有: 79 种`);
console.log(`   新增: ${nextId - 1 - 79} 种`);
console.log(`   总计: ${data.length} 种`);
