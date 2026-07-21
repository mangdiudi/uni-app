const { createModel } = require('../utils/fileDb');

/**
 * 食材营养库模型
 * 每 100g 可食部分的标准营养数据，参考《中国食物成分表》（标准版第6版）
 */
module.exports = createModel('Ingredient', {
  defaults: {
    name: '',           // 食材标准名（如「番茄」）
    aliases: [],        // 别名数组（如 ['西红柿']），用于菜谱食材名匹配
    category: '',       // 分类：vegetable/meat/egg/bean/dairy/grain/seasoning/seafood/other
    ediblePart: 100,    // 可食部分占比 %
    defaultWeight: 100, // 默认单次用量（g），用于「适量」「少许」估算
    unitWeight: null,   // 单个/单只默认重量（g），用于「1个」「1只」估算；null 表示无
    nutrition: {        // 每 100g 可食部分的营养
      calories: 0,      // 热量 kcal
      protein: 0,       // 蛋白质 g
      fat: 0,           // 脂肪 g
      carbs: 0,         // 碳水化合物 g
      fiber: 0,         // 膳食纤维 g
      sodium: 0         // 钠 mg
    },
    deletedAt: null
  }
});
