const { createModel } = require('../utils/fileDb');

module.exports = createModel('Recipe', {
  defaults: {
    source: 0,        // 0=AI生成 1=预置
    categoryId: '',   // 分类ID（关联 Category）
    coverImage: '',   // 封面图URL（后台上传，用于小程序首页展示）
    isFeatured: false, // 是否精选（true=固定上首页推荐）
    viewCount: 0,
    likeCount: 0,
    deletedAt: null
  }
});
