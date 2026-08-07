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

// ========== 健康约束映射 ==========
const healthConditionMap = {
  '高血压': '盐量减半（每人 ≤3g/餐），避免高钠调味料（蚝油、酱油、豆瓣酱减量），优先用葱/姜/蒜/柠檬汁提味',
  '糖尿病': '选用低 GI 食材，避免加糖，控制碳水总量，增加膳食纤维，烹饪避免勾芡',
  '高血脂': '少油烹饪（油量减半），避免油炸/红烧，优先清蒸/水煮/凉拌，去除动物皮脂',
  '痛风': '避免高嘌呤食材（动物内脏、浓肉汤、海鲜、啤酒），蔬菜焯水去草酸，多喝水',
  '减脂': '总热量控制在 400kcal/人以下，高蛋白低脂，避免勾芡和油炸，蔬菜占比 ≥50%',
  '增肌': '蛋白质 ≥30g/餐，碳水适量补充，烹饪方式以煎/煮为主，避免过度调味',
  '孕期': '食材全熟，避免生食/半熟蛋/未灭菌乳制品，补充叶酸（深色蔬菜）和优质蛋白',
  '儿童': '少盐少辣，食材切小块便于咀嚼，色彩丰富增进食欲，避免骨刺'
};

// ========== 生成模式定义（v4 新增，旧版小程序不传 mode 时默认 smart，行为不变） ==========
const GENERATE_MODES = {
  smart: { dishCount: 3, label: '智能搭配', rule: '3 道菜须涵盖不同类型与烹饪方式（如一荤一素一汤，或一炒一炖一凉），避免重复' },
  quick: { dishCount: 1, label: '快手单菜', rule: '只生成 1 道最省时的菜，cookTime 必须 ≤20 分钟，difficulty 必须为「简单」，优先一锅出的做法' },
  soup: { dishCount: 2, label: '只要汤羹', rule: '生成 2 道汤羹（dishType 均为「汤羹」），一浓一清形成对比，主料以用户已有食材为主' },
  meat: { dishCount: 3, label: '全是硬菜', rule: '生成 3 道荤菜（dishType 均为「荤菜」），适合请客聚餐，烹饪方式要有区分度（如烧/炖/煎各一道）' },
  light: { dishCount: 2, label: '轻食减脂', rule: '生成 2 道低卡菜，每人份热量 ≤350kcal，高蛋白多蔬菜，避免油炸与勾芡' }
};

function getModeConfig(mode) {
  return GENERATE_MODES[mode] || GENERATE_MODES.smart;
}

// ========== Prompt 构建 ==========
function buildRecipePrompt({ ingredients, preferences, allergies, healthConditions, servings, difficulty, mode }) {
  const people = servings || 2;
  const modeCfg = getModeConfig(mode);
  let prompt = `# 任务：为用户推荐 ${modeCfg.dishCount} 道菜谱（${modeCfg.label}模式）

⚠️ **强制要求：dishes 数组长度必须 === ${modeCfg.dishCount}，不多不少**

## 用户信息
- 拥有食材：${ingredients.join('、')}
- 用餐人数：${people} 人
`;
  if (preferences) prompt += `- 饮食偏好：${preferences}\n`;
  if (allergies && allergies.length > 0) {
    prompt += `- 过敏原（严禁出现）：${allergies.join('、')}\n`;
  }
  if (healthConditions && healthConditions.length > 0) {
    prompt += `- 健康约束：${healthConditions.join('、')}\n`;
    const matched = healthConditions
      .map(c => healthConditionMap[c])
      .filter(Boolean);
    if (matched.length > 0) {
      prompt += `- 健康烹饪要求（必须严格执行）：\n`;
      matched.forEach(m => { prompt += `  · ${m}\n`; });
    }
  }
  if (difficulty) {
    prompt += `- 烹饪难度要求：${difficulty}\n`;
  }

  prompt += `
## 烹饪原则
1. **食材利用**：${modeCfg.dishCount} 道菜必须以用户已有食材为主料，辅料（盐/油/酱油/醋/糖/淀粉等基础调味料）可默认具备
2. **菜式搭配（本模式要求）**：${modeCfg.rule}
3. **难度梯度**：若生成多道菜，至少一道简单（≤15 分钟）、一道中等（15-30 分钟），让用户有选择空间
4. **过敏原安全**：严禁使用过敏原食材，包括隐藏来源（如酱油含小麦对麸质过敏者、豆瓣酱含蚕豆）
5. **健康优先**：若存在健康约束，烹饪方式与调味必须严格遵循上述要求

## 食材用量标准化（必须遵守）
- 主食材按 ${people} 人份计算总量，标注具体克数（如「番茄 300g（约 2 个中等）」）
- 调味料使用标准计量：1 茶匙=5g、1 汤匙=15ml、少许=2g、适量=按口味微调
- 食材克数须合理（如鸡蛋 1 个≈50g、鸡腿 1 只≈200g、番茄 1 个≈150g）

## 步骤描述规范（必须遵守）
每步必须包含「动作 + 火候 + 时间 + 状态判断」，如：
- ✅ "中火翻炒番茄 2 分钟至出汁软烂"
- ✅ "大火烧开后转小火炖 15 分钟至汤汁浓稠"
- ❌ "翻炒均匀"（缺少火候、时间、状态）
- ❌ "煮熟即可"（缺少具体时间和判断标准）

## 营养估算规则（必须遵守）
nutrition 字段按 ${people} 人份的整道菜总量估算，基于食材实际克数：
- 热量换算：蛋白质 4kcal/g、脂肪 9kcal/g、碳水 4kcal/g
- calories 应 ≈ protein×4 + fat×9 + carbs×4（允许 ±10% 误差）
- protein/fat/carbs 单位为 g，保留整数
- 参考常见食材每 100g 营养：鸡蛋 144kcal/13g蛋白/9g脂肪；番茄 19kcal/1g蛋白；鸡胸肉 133kcal/31g蛋白/5g脂肪；豆腐 81kcal/8g蛋白/4g脂肪；猪肉五花 395kcal/14g蛋白/37g脂肪

## 难度字段定义
- 简单：≤15 分钟，≤5 步，无需复杂技巧
- 中等：15-30 分钟，5-7 步，需要基本火候控制
- 复杂：>30 分钟，>7 步，需要预处理或多次烹饪

## 输出要求
- 严格输出 JSON，不要任何额外文字、解释或 markdown 代码块标记
- 菜名简洁直观（4-8 字），体现主食材和烹饪方式
- cookTime 为纯数字（分钟）
- 每道菜步骤 4-6 步，按时间顺序排列
- cuisine 取值：川/粤/鲁/苏/浙/闽/湘/徽/家常/西式/日式/其他
- suitableFor 从以下选取：['减脂期','增肌期','儿童','老人','孕妇','上班族','学生','素食者','一般人群']
- reason：每道菜一句话推荐理由（≤25 字，口语化，结合用户食材/偏好/健康约束说明为什么推这道，禁止以"这道菜"开头，如"用掉你剩的半个洋葱，下饭又快手"）
- dishType：菜式类型，取值：荤菜 | 素菜 | 汤羹 | 主食 | 凉菜
- flavor：口味标签，取值：清淡 | 咸鲜 | 香辣 | 酸甜 | 浓郁
- missingIngredients：完成这道菜可能需要额外采购的食材（仅限用户未提供且非基础调味料的，如特殊酱料/配料；基础调味料盐/油/酱/醋/糖/淀粉不算；没有则返回空数组）
- menuSummary：顶层字段，一句话总结整组菜的整体搭配思路（≤30 字，如"一荤一素一汤，约 50 分钟搞定"）

## JSON 结构
⚠️ dishes 数组必须包含恰好 ${modeCfg.dishCount} 个对象（${modeCfg.dishCount} 道菜），不可多不可少
{
  "menuSummary": "整体搭配一句话解读",
  "dishes": [
    {
      "name": "菜名（含主食材）",
      "cuisine": "家常",
      "dishType": "荤菜",
      "flavor": "咸鲜",
      "suitableFor": ["一般人群"],
      "reason": "一句话推荐理由（≤25字）",
      "ingredients": [
        {"name": "主食材", "amount": "200g"},
        {"name": "调味料", "amount": "1茶匙"}
      ],
      "steps": [
        "动作+火候+时间+状态判断",
        "动作+火候+时间+状态判断"
      ],
      "cookTime": 15,
      "difficulty": "简单",
      "nutrition": {"calories": 350, "protein": 20, "fat": 10, "carbs": 45},
      "tips": "实用技巧（1句话，含烹饪要点或替代方案）",
      "missingIngredients": ["可能需额外采购的食材"]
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

/**
 * Turn an imperfect model response into the small, predictable contract used
 * by the client. This is deliberately kept server-side: callers should never
 * need to defend against a missing ingredients/steps array from the model.
 */
function normalizeRecipeResult(result, options = {}) {
  const maxDishes = options.maxDishes || 3;
  const dishes = Array.isArray(result?.dishes) ? result.dishes : [];
  // v3 新增顶层字段：AI 未返回时给空串，前端走隐藏逻辑（旧缓存无此字段同样安全）
  const menuSummary = String(result?.menuSummary || '').trim();
  const names = new Set();
  const validDishes = dishes
    .filter(dish => dish && typeof dish === 'object')
    .map(dish => {
      const name = String(dish.name || '').trim();
      const ingredients = Array.isArray(dish.ingredients)
        ? dish.ingredients
          .filter(item => item && item.name)
          .map(item => ({ name: String(item.name).trim(), amount: String(item.amount || '适量').trim() }))
        : [];
      const steps = Array.isArray(dish.steps)
        ? dish.steps.map(step => String(step || '').trim()).filter(Boolean)
        : [];
      const nutrition = dish.nutrition || {};
      return {
        name,
        cuisine: String(dish.cuisine || '家常').trim(),
        // v4 新增标签字段（推荐/筛选数据地基；旧数据无此字段时给合理默认）
        dishType: ['荤菜', '素菜', '汤羹', '主食', '凉菜'].includes(dish.dishType) ? dish.dishType : '',
        flavor: ['清淡', '咸鲜', '香辣', '酸甜', '浓郁'].includes(dish.flavor) ? dish.flavor : '',
        suitableFor: Array.isArray(dish.suitableFor) ? dish.suitableFor.filter(Boolean).map(String) : ['一般人群'],
        ingredients,
        steps,
        cookTime: Math.max(1, Number.parseInt(dish.cookTime, 10) || 15),
        difficulty: ['简单', '中等', '复杂'].includes(dish.difficulty) ? dish.difficulty : '简单',
        nutrition: {
          calories: Math.max(0, Math.round(Number(nutrition.calories) || 0)),
          protein: Math.max(0, Math.round(Number(nutrition.protein) || 0)),
          fat: Math.max(0, Math.round(Number(nutrition.fat) || 0)),
          carbs: Math.max(0, Math.round(Number(nutrition.carbs) || 0))
        },
        tips: String(dish.tips || '').trim(),
        // v3 新增字段：缺失时给空串/空数组，绝不让前端防御
        reason: String(dish.reason || '').trim(),
        missingIngredients: Array.isArray(dish.missingIngredients)
          ? dish.missingIngredients.filter(Boolean).map(String).map(s => s.trim()).filter(Boolean).slice(0, 6)
          : []
      };
    })
    .filter(dish => {
      if (!dish.name || dish.ingredients.length === 0 || dish.steps.length < 2 || names.has(dish.name)) return false;
      names.add(dish.name);
      return true;
    });

  return { dishes: validDishes.slice(0, maxDishes), menuSummary };
}

// ========== 系统 Prompt：菜谱生成（大厨+营养师） ==========
const CHEF_SYSTEM_PROMPT = `你是一位拥有 20 年经验的中餐大厨，同时是持有注册营养师（RD）资格的膳食专家。你的核心能力：

1. **菜谱设计**：擅长根据有限食材快速设计 3 道搭配合理的菜谱（一荤一素一汤/一炒一炖一凉），善用基础调味料提鲜
2. **火候精准**：明确大火/中火/小火，精确到分钟，描述食材状态变化（如"至金黄"、"至断生"、"至浓稠"）
3. **营养计算**：基于食材实际克数计算 calories/protein/fat/carbs，遵循 蛋白质×4 + 脂肪×9 + 碳水×4 = 热量 的换算公式
4. **膳食均衡**：兼顾蛋白质、蔬菜、碳水的搭配，关注膳食纤维与钠含量
5. **安全规范**：规避过敏原（含隐藏来源）、食材搭配禁忌、高嘌呤/高钠风险

输出规则（必须严格遵守）：
- 仅输出一个 JSON 对象，不要任何 markdown 代码块标记（如 \`\`\`json）、解释文字、前后缀
- JSON 必须可被 JSON.parse 直接解析
- 所有字段名与结构严格按用户提供的 JSON 结构输出
- 营养数值必须为整数，且 calories ≈ protein×4 + fat×9 + carbs×4（允许 ±10% 误差）`;

// ========== 系统 Prompt：周晚餐规划（A4 Planner） ==========
const PLANNER_SYSTEM_PROMPT = `你是一位家庭膳食规划师，擅长从已有菜谱库中为用户安排一周晚餐。

规划原则：
1. 一周内菜品类型（荤菜/素菜/汤羹/主食/凉菜）尽量交替，荤素搭配均衡
2. 口味（清淡/咸鲜/香辣/酸甜/浓郁）避免连续两天重复，有节奏感
3. 主食材一周内不重复使用同一种（如周一用了鸡肉，周内不再安排鸡肉类菜）
4. 工作日优先 cookTime 较短的菜，减少下厨负担
5. 严格遵守用户的饮食偏好与健康约束

输出规则（必须严格遵守）：
- 仅输出一个 JSON 对象，不要任何 markdown 代码块标记、解释文字
- picks 数组长度必须与任务要求的天数一致，index 为候选列表中的编号且不可重复
- reason 不超过 20 字，口语化，说明这天为什么安排这道菜`;

// ========== 调用 Qwen 大模型 (OpenAI 兼容接口) ==========
async function callQwen(prompt, systemPrompt) {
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
          content: systemPrompt || CHEF_SYSTEM_PROMPT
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
      cuisine: '家常',
      suitableFor: ['一般人群', '上班族'],
      ingredients: [
        ...mainIngredients.map((ing, i) => ({
          name: ing,
          amount: i === 0 ? '200g' : '适量'
        })),
        { name: '盐', amount: '适量' },
        { name: '食用油', amount: '2汤匙' }
      ],
      steps: [
        `将${allIngredientNames}洗净切好备用`,
        '热锅凉油，大火加热至油微微冒烟',
        `先下${mainIngredients[0]}大火翻炒 1 分钟至断生变色`,
        ingredients.length > 1 ? `加入${mainIngredients.slice(1).join('、')}中火翻炒 2 分钟至均匀裹油` : '加入调味料中火翻炒 30 秒至出香',
        '加盐调味，大火翻炒 30 秒即可出锅'
      ],
      cookTime: 15,
      difficulty: '简单',
      nutrition: { calories: 280 + ingredients.length * 30, protein: 18, fat: 12, carbs: 20 },
      tips: '大火快炒保持食材口感，调味后快速翻炒均匀即可出锅'
    },
    {
      name: ingredients.length > 1
        ? `${mainIngredients[0]}${mainIngredients[1]}汤`
        : `${mainIngredients[0] || '食材'}汤`,
      cuisine: '家常',
      suitableFor: ['一般人群', '老人', '儿童'],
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
        `将${allIngredientNames}洗净切块备用`,
        '锅中加水放入姜片，大火烧开至沸腾',
        `放入${mainIngredients[0]}大火煮沸 2 分钟至变色`,
        ingredients.length > 1 ? `加入${mainIngredients.slice(1).join('、')}转小火炖 10 分钟至软烂` : '转小火炖 15 分钟至入味',
        '加盐调味，搅拌均匀即可出锅'
      ],
      cookTime: 20,
      difficulty: '简单',
      nutrition: { calories: 150 + ingredients.length * 20, protein: 8, fat: 3, carbs: 18 },
      tips: '大火烧开后转小火慢炖，汤色更清亮不浑浊'
    }
  ];

  // 第 3 道菜：食材 ≥3 种时用凉拌菜，否则用主食材蛋花汤保证总数始终为 3
  if (ingredients.length >= 3) {
    dishes.push({
      name: `凉拌${mainIngredients[2]}`,
      cuisine: '家常',
      suitableFor: ['减脂期', '一般人群'],
      ingredients: [
        { name: mainIngredients[2], amount: '200g' },
        { name: '蒜末', amount: '适量' },
        { name: '生抽', amount: '1汤匙' },
        { name: '醋', amount: '1汤匙' },
        { name: '香油', amount: '少许' }
      ],
      steps: [
        `${mainIngredients[2]}焯水 1 分钟后过凉水沥干`,
        '蒜末加生抽、醋、香油调成料汁搅拌均匀',
        '料汁浇在食材上拌匀入味即可食用'
      ],
      cookTime: 10,
      difficulty: '简单',
      nutrition: { calories: 120, protein: 5, fat: 4, carbs: 15 },
      tips: '焯水时间不宜过长，保持脆嫩口感更佳'
    });
  } else {
    // 食材不足 3 种时，补一道使用主食材的简易清炒/煮汤
    const mainForDish = mainIngredients[0] || '蔬菜';
    dishes.push({
      name: `清炒${mainForDish}`,
      cuisine: '家常',
      suitableFor: ['一般人群', '老人', '儿童'],
      ingredients: [
        { name: mainForDish, amount: '200g' },
        { name: '蒜末', amount: '适量' },
        { name: '盐', amount: '适量' },
        { name: '食用油', amount: '2汤匙' },
        { name: '鸡精', amount: '少许' }
      ],
      steps: [
        `${mainForDish}洗净切好备用`,
        '热锅凉油，放入蒜末炒香',
        `放入${mainForDish}大火翻炒 2 分钟至断生`,
        '加盐调味，大火翻炒 30 秒即可出锅'
      ],
      cookTime: 10,
      difficulty: '简单',
      nutrition: { calories: 150, protein: 6, fat: 8, carbs: 12 },
      tips: '大火快炒保持食材口感，不宜炒太久'
    });
  }

  return {
    result: { dishes },
    usage: { inputTokens: 0, outputTokens: 0 },
    model: 'fallback'
  };
}

// ========== A4 周晚餐规划 Agent（v4 新增，仅新版小程序调用） ==========
/**
 * 从候选菜中选 days 道不重样的菜并给出理由
 * @param {Object} opts
 * @param {Array<{name: string, dishType?: string, flavor?: string, cookTime?: number, difficulty?: string}>} opts.candidates 候选菜摘要
 * @param {string[]} [opts.lastWeekNames] 上周计划菜名（防周间重复）
 * @param {string} [opts.preferences] 用户饮食偏好/健康约束描述
 * @param {number} [opts.days=5] 计划天数
 * @returns {Promise<Array<{index: number, reason: string}>|null>} 失败/不合格返回 null，调用方自行兜底
 */
async function planWeeklyDishes({ candidates, lastWeekNames = [], preferences = '', days = 5 }) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  const listText = candidates
    .map((c, i) => `${i}. ${c.name}（类型:${c.dishType || '未分类'} 口味:${c.flavor || '未知'} ${c.cookTime || 15}分钟 ${c.difficulty || '简单'}）`)
    .join('\n');

  let prompt = `# 任务：从候选菜谱中为本周安排 ${days} 天晚餐\n\n## 候选菜列表（编号即 index）\n${listText}\n`;
  if (preferences) prompt += `\n## 用户偏好与健康约束\n${preferences}\n`;
  if (lastWeekNames.length > 0) prompt += `\n## 上周已安排（严禁重复）\n${lastWeekNames.join('、')}\n`;
  prompt += `
## 输出要求
严格输出 JSON，结构：
{
  "picks": [
    {"index": 0, "reason": "这天安排的理由（≤20字）"}
  ]
}
picks 长度必须恰好为 ${days}，index 取自候选编号且不重复。`;

  try {
    const { result } = await callQwen(prompt, PLANNER_SYSTEM_PROMPT);
    const picks = Array.isArray(result?.picks) ? result.picks : [];
    const seen = new Set();
    const valid = picks.filter(p => {
      const idx = Number(p?.index);
      if (!Number.isInteger(idx) || idx < 0 || idx >= candidates.length) return false;
      if (seen.has(idx)) return false;
      seen.add(idx);
      return true;
    });
    if (valid.length < days) return null;
    return valid.slice(0, days).map(p => ({
      index: Number(p.index),
      reason: String(p.reason || '').slice(0, 30)
    }));
  } catch (e) {
    console.warn('[AI] 周计划规划失败:', e.message);
    return null;
  }
}

module.exports = {
  computeIngredientsHash,
  jaccardSimilarity,
  buildRecipePrompt,
  checkAllergens,
  normalizeRecipeResult,
  generateRecipe,
  generateFallbackRecipe,
  recognizeIngredients,
  getAiConfig,
  GENERATE_MODES,
  getModeConfig,
  planWeeklyDishes
};
