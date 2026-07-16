const { createModel } = require('../utils/fileDb');

// 菜谱分类模型
// 字段：name（分类名）、icon（emoji 图标）、image（展示图URL，优先于 icon）、sort（排序值，越小越靠前）、enabled（是否启用，false 则小程序不展示）
module.exports = createModel('Category', {
  defaults: {
    name: '',
    icon: '',
    image: '',     // 展示图URL（后台上传，优先于 icon 显示）
    sort: 0,
    enabled: true,
    deletedAt: null
  }
});
