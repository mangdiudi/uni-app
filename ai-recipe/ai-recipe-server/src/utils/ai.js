const axios = require('axios');
const crypto = require('crypto');
const IngredientAlias = require('../models/IngredientAlias');
const AiConfig = require('../models/AiConfig');

/**
 * 从数据库读取指定类型的默认 AI 配置
 * 优先级：DB 默认配置 > DB 启用的同类型第一条 > 环境变量
 */
async function getAiConfig(type) {
  // 1. 查 DB 默认配置
  let dbConfig = await AiConfig.findOne({ type, isDefault: true, enabled: true });
  // 2. 没有 default，取该类型第一条启用的
  if (!dbConfig) {
    const list = await AiConfig.find({ type, enabled: true });
    dbConfig = list[0] || null;
  }

  if (dbConfig && dbConfig.baseUrl && dbConfig.model) {
    return {
      baseURL: dbConfig.baseUrl,
      apiKey: dbConfig.apiKey,
      model: dbConfig.model,
      temperature: dbConfig.temperature ?? 0.7,
      maxTokens: dbConfig.maxTokens ?? 2000,
      source: 'db',
      configId: dbConfig._id,
      configName: dbConfig.name
    };
  }

  // 3. 回退到环境变量
  return {
    baseURL: process.env.AI_BASE_URL || 'https://glai2.wuxidata.com.cn:9005/v1',
    apiKey: process.env.AI_API_KEY,
    model: process.env.AI_MODEL || 'qwen3.6-35b',
    temperature: 0.7,
    maxTokens: 2000,
    source: 'env',
    configId: null,
    configName: process.env.AI_MODEL || 'qwen3.6-35b (env)'
  };
}

/**
 * AI 大模型调用工具
 * 支持用户部署的 Qwen 模型 (OpenAI 兼容接口)
 */

// ========== 食材 Hash 计算 ==========
async function computeIngredientsHash(ingredients) {
  const aliases = await IngredientAlias.find({
    aliasName: { $in: ingredients }
  });

  const aliasMap = {};
  aliases.forEach(a => { aliasMap[a.aliasName] = a.canonicalName; });

  const normalized = [...new Set(
    ingredients.map(i => aliasMap[i] || i)
  )].sort();

  return crypto.createHash('md5').update(normalized.join(',')).digest('hex');
}

// ========== Jaccard 相似度 ==========
function jaccardSimilarity(listA, listB) {
  const setA = new Set(listA);
  const setB = new Set(listB);
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  if (union.size === 0) return 0;
  return intersection.size / union.size;
}

// ========== Prompt 构建 ==========
function buildRecipePrompt({ ingredients, preferences, allergies, healthConditions, servings, difficulty }) {
  let prompt = `你是一个专业的中餐营养师和厨师。请根据以下信息为用户推荐菜谱：\n\n`;
  prompt += `【用户食材】${ingredients.join('、')}\n`;
  if (preferences) prompt += `【饮食偏好】${preferences}\n`;
  if (allergies && allergies.length > 0) {
    prompt += `【过敏原-严禁出现】${allergies.join('、')}\n`;
  }
  if (healthConditions && healthConditions.length > 0) {
    prompt += `【健康约束】${healthConditions.join('、')}\n`;
  }
  prompt += `【用餐人数】${servings || 2}\n`;
  if (difficulty) prompt += `【烹饪难度】${difficulty}\n`;

  prompt += `\n请推荐 3 道菜谱，每道菜包含：
1. 菜名
2. 所需食材及用量
3. 详细烹饪步骤（编号列表，每个步骤不超过 50 字）
4. 预估烹饪时间（分钟）
5. 难度等级（简单/中等/较难）
6. 营养成分估算（热量 kcal、蛋白质 g、脂肪 g、碳水化合物 g）
7. 小贴士

请以 JSON 格式输出，结构如下：
{
  "dishes": [
    {
      "name": "菜名",
      "ingredients": [{"name": "食材", "amount": "用量"}],
      "steps": ["步骤1", "步骤2"],
      "cookTime": 15,
      "difficulty": "简单",
      "nutrition": {"calories": 350, "protein": 20, "fat": 10, "carbs": 45},
      "tips": "小贴士"
    }
  ]
}`;

  return prompt;
}

// ========== 过敏原二次校验 ==========
function checkAllergens(dishes, allergies) {
  if (!allergies || allergies.length === 0) return { safe: true, warnings: [] };

  const warnings = [];
  dishes.forEach(dish => {
    const dishIngredients = dish.ingredients.map(i => i.name);
    const found = allergies.filter(a =>
      dishIngredients.some(ing => ing.includes(a) || a.includes(ing))
    );
    if (found.length > 0) {
      warnings.push({ dish: dish.name, allergens: found });
    }
  });

  return { safe: warnings.length === 0, warnings };
}

// ========== 调用 Qwen 大模型 (OpenAI 兼容接口) ==========
async function callQwen(prompt) {
  const cfg = await getAiConfig('text');
  const { baseURL, apiKey, model, temperature, maxTokens } = cfg;

  console.log(`[AI] 菜谱生成调用: ${model}, 来源=${cfg.source}, 配置=${cfg.configName}`);

  const response = await axios.post(
    `${baseURL}/chat/completions`,
    {
      model,
      messages: [
        { role: 'system', content: '你是一个专业的中餐营养师和厨师，擅长根据食材推荐菜谱。请严格按 JSON 格式输出，不要输出其他内容。' },
        { role: 'user', content: prompt }
      ],
      temperature,
      max_tokens: maxTokens
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 60000
    }
  );

  const content = response.data.choices[0].message.content;
  const usage = response.data.usage || {};

  // 提取 JSON（处理可能的 markdown 代码块包裹）
  let jsonStr = content;
  const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    jsonStr = codeBlockMatch[1].trim();
  } else {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('AI 返回格式异常，无法解析 JSON');
    jsonStr = jsonMatch[0];
  }

  return {
    result: JSON.parse(jsonStr),
    usage: {
      inputTokens: usage.prompt_tokens || 0,
      outputTokens: usage.completion_tokens || 0
    },
    model: `${model}`,
    configId: cfg.configId
  };
}

// ========== 食材图片识别 (多模态) ==========
async function recognizeIngredients(imageBase64, mimeType) {
  const cfg = await getAiConfig('multimodal');
  const { baseURL, apiKey, model, maxTokens } = cfg;
  const dataUrl = `data:${mimeType};base64,${imageBase64}`;

  console.log(`[AI] 食材识别调用: ${model}, 来源=${cfg.source}, 配置=${cfg.configName}`);

  const response = await axios.post(
    `${baseURL}/chat/completions`,
    {
      model,
      messages: [
        {
          role: 'system',
          content: '你是一个食材识别专家。请识别图片中的食材，以JSON数组格式返回，如["番茄","鸡蛋","小葱"]。只返回JSON数组，不要输出其他内容。如果无法识别食材，返回空数组[]。'
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: '请识别这张图片中的所有食材，包括蔬菜、肉类、蛋类、豆腐、调味料等。只返回食材名称的JSON数组。' },
            { type: 'image_url', image_url: { url: dataUrl } }
          ]
        }
      ],
      max_tokens: maxTokens,
      temperature: 0.3
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 60000
    }
  );

  const content = response.data.choices[0].message.content || '';
  const usage = response.data.usage || {};

  // 解析识别结果 - 期望是 JSON 数组
  let ingredients = [];
  try {
    let jsonStr = content.trim();
    // 处理 markdown 代码块
    const codeBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlockMatch) {
      jsonStr = codeBlockMatch[1].trim();
    }
    // 尝试提取 JSON 数组
    const arrayMatch = jsonStr.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      ingredients = JSON.parse(arrayMatch[0]);
    } else {
      ingredients = JSON.parse(jsonStr);
    }
  } catch (e) {
    console.error('[AI] 食材识别结果解析失败:', e.message, 'content:', content);
  }

  return {
    ingredients,
    usage: {
      inputTokens: usage.prompt_tokens || 0,
      outputTokens: usage.completion_tokens || 0
    },
    model: `${model}`,
    configId: cfg.configId
  };
}

// ========== 统一调用入口 ==========
async function generateRecipe(params) {
  const prompt = buildRecipePrompt(params);

  try {
    // 优先看 DB 是否有可用配置
    const cfg = await getAiConfig('text');
    const hasDbConfig = cfg.source === 'db';
    const hasEnvConfig = process.env.AI_API_KEY && !process.env.AI_API_KEY.startsWith('your-');

    if (hasDbConfig || hasEnvConfig) {
      const result = await callQwen(prompt);
      return result; // model 字段已在 callQwen 内返回
    }
    console.warn('[AI] 未配置任何 AI 模型，使用兜底数据');
    return generateFallbackRecipe(params);
  } catch (err) {
    console.error('[AI] 调用失败:', err.message);
    return generateFallbackRecipe(params);
  }
}

// ========== 兜底数据（AI 不可用时） ==========
function generateFallbackRecipe(params) {
  const ingredients = params.ingredients;
  const dishes = [
    {
      name: `${ingredients[0] || '食材'}炒蛋`,
      ingredients: [
        { name: ingredients[0] || '鸡蛋', amount: '2个' },
        { name: '盐', amount: '适量' },
        { name: '食用油', amount: '2勺' }
      ],
      steps: [
        '将食材洗净切好备用',
        '鸡蛋打散加少许盐搅拌均匀',
        '热锅凉油，倒入蛋液翻炒至凝固',
        '加入食材翻炒均匀，调味即可出锅'
      ],
      cookTime: 15,
      difficulty: '简单',
      nutrition: { calories: 280, protein: 18, fat: 12, carbs: 20 },
      tips: '蛋液下锅后快速翻炒，保持嫩滑口感'
    },
    {
      name: `${ingredients[0] || '食材'}汤`,
      ingredients: [
        { name: ingredients[0] || '主食材', amount: '200g' },
        { name: '姜片', amount: '3片' },
        { name: '盐', amount: '适量' },
        { name: '清水', amount: '500ml' }
      ],
      steps: [
        '食材洗净切块',
        '锅中加水放入姜片烧开',
        '放入食材大火煮沸转小火炖15分钟',
        '加盐调味即可'
      ],
      cookTime: 20,
      difficulty: '简单',
      nutrition: { calories: 150, protein: 8, fat: 3, carbs: 18 },
      tips: '小火慢炖汤色更清亮'
    },
    {
      name: `凉拌${ingredients[0] || '食材'}`,
      ingredients: [
        { name: ingredients[0] || '主食材', amount: '150g' },
        { name: '蒜末', amount: '适量' },
        { name: '生抽', amount: '1勺' },
        { name: '醋', amount: '1勺' },
        { name: '香油', amount: '少许' }
      ],
      steps: [
        '食材焯水后过凉水沥干',
        '蒜末加生抽醋香油调成料汁',
        '料汁浇在食材上拌匀即可'
      ],
      cookTime: 10,
      difficulty: '简单',
      nutrition: { calories: 120, protein: 5, fat: 4, carbs: 15 },
      tips: '焯水时间不宜过长保持脆嫩'
    }
  ];

  return {
    result: { dishes },
    usage: { inputTokens: 0, outputTokens: 0 },
    model: 'fallback'
  };
}

module.exports = {
  computeIngredientsHash,
  jaccardSimilarity,
  buildRecipePrompt,
  checkAllergens,
  generateRecipe,
  recognizeIngredients,
  getAiConfig
};
