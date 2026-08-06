const { createModel } = require('../utils/fileDb');

/**
 * 行为事件表（只追加不修改，是推荐/热度统计的数据地基）
 * eventType: generate | view | favorite | unfavorite | draw_skip | search | copy_shopping | plan_adopt | cook_done
 * source:    home | search | plan | favorite | camera | detail
 */
module.exports = createModel('BehaviorEvent', {
  defaults: {
    userId: '',
    recipeId: '',
    dishIndex: -1,   // -1 表示菜谱级事件（如 search）
    eventType: '',
    source: '',
    meta: {}         // 附加信息（如 search 关键词、draw_skip 的菜名）
  }
});
