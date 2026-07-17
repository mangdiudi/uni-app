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
      maxTokens: dbConfig.maxTokens ?? 4000,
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
    maxTokens: 4000,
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
  let prompt = `# 任务：为用户推荐 3 道菜谱

## 用户信息
- 拥有食材：${ingredients.join('、')}
- 用餐人数：${servings || 2} 人
`;
  if (preferences) prompt += `- 饮食偏好：${preferences}\n`;
  if (allergies && allergies.length > 0) {
    prompt += `- 过敏原（严禁出现）：${allergies.join('、')}\n`;
  }
  if (healthConditions && healthConditions.length > 0) {
    prompt += `- 健康约束：${healthConditions.join('、')}\n`;
  }
  if (difficulty) {
    prompt += `- 烹饪难度要求：${difficulty}\n`;
  }

  prompt += `
## 烹饪原则
1. **食材利用**：优先消耗用户已有食材，辅料（盐/油/酱油等基础调味料）可默认具备
2. **营养均衡**：2 道菜应涵盖不同类型（如一荤一素、一菜一汤）
3. **难度区分**：2 道菜一道简单、一道中等，让用户有选择空间
4. **过敏原安全**：严禁使用过敏原食材，包括隐藏来源（如酱油含小麦对麸质过敏者）
5. **调味比例**：遵循"少许盐=3g、一勺=15ml、适量=按口味"的标准化描述
6. **火候精确**：明确大火/中火/小火及具体时间，如"大火翻炒 2 分钟"

## 输出要求
- 严格输出 JSON，不要任何额外文字、解释或 markdown 标记
- 菜名简洁直观（4-8 字），体现主食材和烹饪方式
- 步骤按时间顺序，每步 15-30 字，精简描述动作+火候+时间
- 营养成分按 ${servings || 2} 人份估算
- cookTime 为纯数字（分钟）
- 每道菜步骤不超过 5 步，避免冗余

## JSON 结构
{
  "dishes": [
    {
      "name": "菜名（含主食材）",
      "ingredients": [
        {"name": "主食材", "amount": "200g"},
        {"name": "调味料", "amount": "1勺"}
      ],
      "steps": [
        "动作+火候+时间",
        "动作+火候+时间"
      ],
      "cookTime": 15,
      "difficulty": "简单",
      "nutrition": {"calories": 350, "protein": 20, "fat": 10, "carbs": 45},
      "tips": "实用技巧（1句话）"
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
        {
          role: 'system',
          content: `你是一位拥有 20 年经验的中餐大厨和注册营养师。你擅长：
1. 根据有限食材快速设计菜谱，善用调味料提鲜
2. 精准控制火候和烹饪时间，确保菜品口感
3. 计算营养成分，保证膳食均衡
4. 规避常见过敏原和食材搭配禁忌（如菠菜+豆腐影响钙吸收）

你的回答必须严格为 JSON 格式，不包含任何解释、markdown 标记或额外文字。`
        },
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
          content: `你是食材识别专家，熟悉中式烹饪常用食材。识别要求：
1. 识别图片中所有可见食材（蔬菜、肉类、蛋类、豆制品、调味料等）
2. 返回标准中文名称（如"西红柿"统一为"番茄"）
3. 无法确认的食材不要返回
4. 严格返回 JSON 数组格式，如 ["番茄","鸡蛋","小葱"]

不要返回任何其他文字。`
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: '请识别这张图片中的所有食材，返回标准中文名称的 JSON 数组。' },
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
  const ingredients = params.ingredients || [];
  const mainIngredients = ingredients.slice(0, 3); // 取前3个作为主食材
  const allIngredientNames = ingredients.join('、');

  const dishes = [
    {
      name: ingredients.length > 1
        ? `${mainIngredients[0]}炒${mainIngredients[1] || '蛋'}`
        : `${mainIngredients[0] || '食材'}炒蛋`,
      ingredients: [
        ...mainIngredients.map((ing, i) => ({
          name: ing,
          amount: i === 0 ? '200g' : '适量'
        })),
        { name: '盐', amount: '适量' },
        { name: '食用油', amount: '2勺' }
      ],
      steps: [
        `将${allIngredientNames}洗净切好备用`,
        '热锅凉油，大火加热至冒烟',
        `先下${mainIngredients[0]}翻炒1分钟至断生`,
        ingredients.length > 1 ? `加入${mainIngredients.slice(1).join('、')}翻炒均匀` : '加入调味料翻炒均匀',
        '加盐调味，翻炒均匀即可出锅'
      ],
      cookTime: 15,
      difficulty: '简单',
      nutrition: { calories: 280 + ingredients.length * 30, protein: 18, fat: 12, carbs: 20 },
      tips: '大火快炒保持食材口感，调味后快速翻炒均匀'
    },
    {
      name: ingredients.length > 1
        ? `${mainIngredients[0]}${mainIngredients[1]}汤`
        : `${mainIngredients[0] || '食材'}汤`,
      ingredients: [
        ...mainIngredients.map((ing, i) => ({
          name: ing,
          amount: i === 0 ? '200g' : '100g'
        })),
        { name: '姜片', amount: '3片' },
        { name: '盐', amount: '适量' },
        { name: '清水', amount: '800ml' }
      ],
      steps: [
        `将${allIngredientNames}洗净切块`,
        '锅中加水放入姜片，大火烧开',
        `放入${mainIngredients[0]}大火煮沸`,
        ingredients.length > 1 ? `加入${mainIngredients.slice(1).join('、')}转小火炖10分钟` : '转小火炖15分钟',
        '加盐调味即可'
      ],
      cookTime: 20,
      difficulty: '简单',
      nutrition: { calories: 150 + ingredients.length * 20, protein: 8, fat: 3, carbs: 18 },
      tips: '大火烧开后转小火慢炖，汤色更清亮'
    }
  ];

  // 如果有3种以上食材，加一道凉拌菜
  if (ingredients.length >= 3) {
    dishes.push({
      name: `凉拌${mainIngredients[2]}`,
      ingredients: [
        { name: mainIngredients[2], amount: '200g' },
        { name: '蒜末', amount: '适量' },
        { name: '生抽', amount: '1勺' },
        { name: '醋', amount: '1勺' },
        { name: '香油', amount: '少许' }
      ],
      steps: [
        `${mainIngredients[2]}焯水后过凉水沥干`,
        '蒜末加生抽、醋、香油调成料汁',
        '料汁浇在食材上拌匀即可'
      ],
      cookTime: 10,
      difficulty: '简单',
      nutrition: { calories: 120, protein: 5, fat: 4, carbs: 15 },
      tips: '焯水时间不宜过长，保持脆嫩口感'
    });
  }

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
