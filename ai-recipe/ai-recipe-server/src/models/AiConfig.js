const { createModel } = require('../utils/fileDb');

/**
 * AI 模型配置
 * type: 'text' 文本模型 / 'multimodal' 多模态模型
 * 用途：菜谱生成（text）、食材图片识别（multimodal）
 */
module.exports = createModel('AiConfig', {
  defaults: {
    name: '',
    description: '',
    type: 'text',          // text | multimodal
    model: '',
    baseUrl: '',
    apiKey: '',
    temperature: 0.7,
    maxTokens: 2000,
    enabled: true,
    isDefault: false
  }
});
