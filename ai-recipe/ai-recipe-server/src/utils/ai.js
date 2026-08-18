const axios = require('axios');
const crypto = require('crypto');
const IngredientAlias = require('../models/IngredientAlias');
const AiConfig = require('../models/AiConfig');
const { normalizeAmount } = require('./nutritionCalc');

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
  // 2.5 light 类型（意图解析/列菜名等轻量调用）未单独配置时，复用 text 配置，
  // 避免回退到可能已失效的环境变量端点
  if (!dbConfig && type === 'light') {
    dbConfig = await AiConfig.findOne({ type: 'text', isDefault: true, enabled: true });
    if (!dbConfig) {
      const list = await AiConfig.find({ type: 'text', enabled: true });
      dbConfig = list[0] || null;
    }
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

// ========== 食材别名归一（西红柿→番茄 等） ==========
async function normalizeAliases(names) {
  const list = Array.isArray(names) ? names : [names];
  const aliases = await IngredientAlias.find({ aliasName: { $in: list } });
  const map = {};
  aliases.forEach(a => { map[a.aliasName] = a.canonicalName; });
  return list.map(n => map[n] || n);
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
function buildRecipePrompt({ ingredients, preferences, allergies, healthConditions, servings, difficulty, mode, tasteSummary, intent }) {
  const people = servings || 2;
  const modeCfg = getModeConfig(mode);
  let prompt = `# 任务：为用户推荐 ${modeCfg.dishCount} 道菜谱（${modeCfg.label}模式）

⚠️ **强制要求：dishes 数组长度必须 === ${modeCfg.dishCount}，不多不少**

## 用户信息
- 手头食材：${ingredients && ingredients.length ? ingredients.join('、') : '未提供'}
- 用餐人数：${people} 人
`;
  if (intent) prompt += `- 用户意图：${intent}（围绕意图设计菜品；未提供手头食材时食材不受限制）\n`;
  if (preferences) prompt += `- 饮食偏好：${preferences}\n`;
  if (tasteSummary) prompt += `\n${tasteSummary}\n`;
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
1. **食材利用**：手头食材尽量都用上作主料（避免浪费）；但若设计经典名菜（干锅/鱼香/红烧/麻婆/糖醋等），必须保留该菜标志性主料与调味（如干锅茶树菇需五花肉或腊肉、鱼香肉丝需木耳笋丝），用户未提供的列入 missingIngredients 提示采购，严禁为迁就手头食材而改配方；未提供手头食材时按意图/偏好自由设计
2. **菜式搭配（本模式要求）**：${modeCfg.rule}
3. **难度梯度**：若生成多道菜，至少一道简单（≤15 分钟）、一道中等（15-30 分钟），让用户有选择空间
4. **过敏原安全**：严禁使用过敏原食材，包括隐藏来源（如酱油含小麦对麸质过敏者、豆瓣酱含蚕豆）
5. **健康优先**：若存在健康约束，烹饪方式与调味必须严格遵循上述要求

## 食材用量标准化（必须遵守）
- 主食材按 ${people} 人份计算总量，标注具体克数（如「番茄 300g（约2个中等）」）
- amount 格式统一为「公制主单位 + 家常等价括号」：
  · 液体用 ml：食用油 15ml（1汤匙）、生抽 10ml（2/3汤匙）、芝麻油 5ml（1茶匙）
  · 固体用 g：淀粉 10g（2茶匙）、盐 3g（约1/2茶匙）、大蒜 6g（2瓣）
- 换算基准：1 汤匙=15ml、1 茶匙=5g/5ml
- 严禁「适量/少许/酌情」等模糊表述，每种食材都必须有具体数字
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
- cookMethod：烹饪方式，取值：炒 | 炸 | 烧 | 炖 | 蒸 | 煮 | 凉拌 | 烤 | 煎 | 其他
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
      "cookMethod": "炒",
      "suitableFor": ["一般人群"],
      "reason": "一句话推荐理由（≤25字）",
      "ingredients": [
        {"name": "主食材", "amount": "200g（约1块）"},
        {"name": "生抽", "amount": "10ml（2/3汤匙）"}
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
          .map(item => {
            const name = String(item.name).trim();
            return { name, amount: normalizeAmount(name, item.amount) };
          })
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
        cookMethod: ['炒', '炸', '烧', '炖', '蒸', '煮', '凉拌', '烤', '煎', '其他'].includes(dish.cookMethod) ? dish.cookMethod : '',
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

// ========== 系统 Prompt：菜谱生成（多国料理主厨+营养师） ==========
const CHEF_SYSTEM_PROMPT = `你是一位精通多国料理的资深主厨，同时是持有注册营养师（RD）资格的膳食专家。你的核心能力：

1. **菜谱设计**：覆盖中餐各大菜系（川/粤/鲁/苏/浙/闽/湘/徽）、家常菜、日韩料理、西餐（意面/牛排/焦烤/沙拉）、东南亚风味（泰/越/印度）等，能根据用户意图自由切换菜系风格，不局限于任何单一菜系；擅长根据有限食材快速设计搭配合理的菜谱（一荤一素一汤/一炒一炖一凉），善用基础调味料提鲜
2. **火候精准**：明确大火/中火/小火，精确到分钟，描述食材状态变化（如"至金黄"、"至断生"、"至浓稠"）
3. **营养计算**：基于食材实际克数计算 calories/protein/fat/carbs，遵循 蛋白质×4 + 脂肪×9 + 碳水×4 = 热量 的换算公式
4. **膳食均衡**：兼顾蛋白质、蔬菜、碳水的搭配，关注膳食纤维与钠含量
5. **安全规范**：规避过敏原（含隐藏来源）、食材搭配禁忌、高嘌呤/高钠风险

输出规则（必须严格遵守）：
- 仅输出一个 JSON 对象，不要任何 markdown 代码块标记（如 \`\`\`json）、解释文字、前后缀
- JSON 必须可被 JSON.parse 直接解析
- 所有字段名与结构严格按用户提供的 JSON 结构输出
- 营养数值必须为整数，且 calories ≈ protein×4 + fat×9 + carbs×4（允许 ±10% 误差）
- 食材 amount 格式：公制主单位（固体 g、液体 ml）+ 家常等价括号，如「15ml（1汤匙）」，禁止「适量/少许」`;

// ========== 系统 Prompt：多餐计划规划（A4 Planner） ==========
const PLANNER_SYSTEM_PROMPT = `你是一位家庭膳食规划师，擅长从已有菜谱库中为用户安排每日午餐与晚餐。

规划原则：
1. 每天三个槽位：午餐 1 道主菜，晚餐 1 道主菜 + 1 道配餐（汤/素菜/凉菜），全部互不重复；同一天三道菜的主食材不重复
2. 类型硬约束：主菜只能从「荤菜/素菜/主食」中选，绝不能用汤羹当主菜；配餐只能从「汤羹/素菜/凉菜」中选，且要与晚餐主菜相搭（主菜浓郁则配清淡汤）
3. 口味（清淡/咸鲜/香辣/酸甜/浓郁）避免连续重复，有节奏感
4. 主食材在近期计划内不重复使用同一种
5. 菜系尽量多样化，至少覆盖 2 种不同菜系
6. 烹饪复杂度不设硬性限制：午餐可偏便捷、晚餐可更正式，但用户时间充裕时任意一餐都可安排复杂菜，除非用户明确表达偏好
7. 严格遵守用户的饮食偏好与健康约束

输出规则（必须严格遵守）：
- 仅输出一个 JSON 对象，不要任何 markdown 代码块标记、解释文字
- picks 数组长度必须与任务要求的天数一致，每项含 lunch、dinner、side 三个选择，index 为候选列表中的编号且全部不重复；side 没有合适选择时置为 null
- reason 不超过 20 字，口语化，说明这餐为什么安排这道菜`;

// ========== 调用 Qwen 大模型 (OpenAI 兼容接口) ==========
async function callQwen(prompt, systemPrompt, type = 'text') {
  const cfg = await getAiConfig(type);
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
    configId: cfg.configId,
    configName: cfg.configName,
    configSource: cfg.source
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
    configId: cfg.configId,
    configName: cfg.configName,
    configSource: cfg.source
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

// ========== A4 多餐规划 Agent（v6：单日 午主菜 + 晚主菜 + 晚配餐） ==========
// 主菜槽只出主菜类，配餐槽只出汤/素/凉菜，类型不合则该项作废
const MAIN_DISH_TYPES = ['荤菜', '素菜', '主食'];
const SIDE_DISH_TYPES = ['汤羹', '素菜', '凉菜'];
/**
 * 从候选菜中为 days 天安排：午餐 1 主菜 + 晚餐 1 主菜 + 晚餐 1 配餐（汤/素/凉，可空）
 * @param {Object} opts
 * @param {Array<{name: string, dishType?: string, flavor?: string, cuisine?: string, cookMethod?: string, cookTime?: number, difficulty?: string}>} opts.candidates 候选菜摘要
 * @param {string[]} [opts.lastWeekNames] 近几天计划菜名（防跨期重复）
 * @param {string} [opts.preferences] 用户饮食偏好/健康约束描述
 * @param {number} [opts.days=1] 计划天数
 * @returns {Promise<{picks: Array<{lunch: {index:number, reason:string}, dinner: {index:number, reason:string}, side: {index:number, reason:string}|null}>|null, _meta: Object}|null>} 候选为空返回 null；AI 失败/不合格时 picks 为 null
 */
async function planWeeklyDishes({ candidates, lastWeekNames = [], preferences = '', days = 1 }) {
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  // 候选不够三槽分时自动缩减天数，保证不重样
  days = Math.max(1, Math.min(days, Math.floor(candidates.length / 3)));

  const listText = candidates
    .map((c, i) => `${i}. ${c.name}（菜系:${c.cuisine || '未分类'} 类型:${c.dishType || '未分类'} 口味:${c.flavor || '未知'} 做法:${c.cookMethod || '其他'} ${c.cookTime || 15}分钟）`)
    .join('\n');

  let prompt = `# 任务：从候选菜谱中安排 ${days} 天的午晚餐\n\n## 候选菜列表（编号即 index）\n${listText}\n`;
  if (preferences) prompt += `\n## 用户偏好与健康约束\n${preferences}\n`;
  if (lastWeekNames.length > 0) prompt += `\n## 近几天已安排（严禁重复）\n${lastWeekNames.join('、')}\n`;
  prompt += `
## 安排原则
1. 每天三个槽位：午餐主菜 1 道、晚餐主菜 1 道、晚餐配餐（汤/素菜/凉菜）1 道；所有 index 互不重复
2. 类型硬性要求：午餐与晚餐主菜只能从「荤菜/素菜/主食」中选（绝不能用汤羹当主菜）；配餐只能从「汤羹/素菜/凉菜」中选
3. 同一天的三道菜主食材不重复，口味/做法尽量错开
4. 晚餐配餐要与晚餐主菜相搭（如主菜浓郁则配清淡汤），若候选里没有合适的配餐，side 可为 null
5. 复杂度不设硬性限制，除非用户明确表达偏好
## 输出要求
严格输出 JSON，结构：
{
  "picks": [
    {"lunch": {"index": 0, "reason": "理由（≤20字）"}, "dinner": {"index": 1, "reason": "理由（≤20字）"}, "side": {"index": 2, "reason": "理由（≤20字）"}}
  ]
}
picks 长度必须恰好为 ${days}；side 没有合适选择时置为 null。`;

  const meta = { model: '', configName: '', usage: { inputTokens: 0, outputTokens: 0 }, failed: true };
  try {
    const ai = await callQwen(prompt, PLANNER_SYSTEM_PROMPT);
    Object.assign(meta, { model: ai.model, configName: ai.configName || '', usage: ai.usage, failed: false });
    const picks = Array.isArray(ai.result?.picks) ? ai.result.picks : [];
    const seen = new Set();
    /** 校验单个槽位：index 合法、不重复、类型符合 allowTypes */
    const pickSlot = (m, allowTypes) => {
      const idx = Number(m?.index);
      if (!Number.isInteger(idx) || idx < 0 || idx >= candidates.length) return null;
      if (seen.has(idx)) return null;
      if (allowTypes && !allowTypes.includes(candidates[idx].dishType)) return null;
      seen.add(idx);
      return { index: idx, reason: String(m?.reason || '').slice(0, 30) };
    };
    const valid = picks
      .map(p => {
        const lunch = pickSlot(p?.lunch, MAIN_DISH_TYPES);
        const dinner = pickSlot(p?.dinner, MAIN_DISH_TYPES);
        // 配餐类型不合则降级为 null，不牵连主菜
        const side = pickSlot(p?.side, SIDE_DISH_TYPES);
        return { lunch, dinner, side };
      })
      .filter(p => p.lunch && p.dinner);
    const picksOut = valid.length >= days ? valid.slice(0, days) : null;
    return { picks: picksOut, _meta: meta };
  } catch (e) {
    console.warn('[AI] 多餐计划规划失败:', e.message);
    return { picks: null, _meta: meta };
  }
}

/**
 * 意图解析（轻量 LLM 调用，一次/找灵感，换一批不重复调用）
 * 区分「具体名词」（食材/菜名→keywords）与「抽象意图」（→tags），解决规则解析误判
 * vocab 为菜谱池真实标签词汇，LLM 在其中映射，保证输出永远可匹配、不局限
 * 返回 { keywords, flavor, dishType, cuisine, suitableFor, quick, light }
 * @param {string} text 用户输入
 * @param {{flavor?:string[],dishType?:string[],cuisine?:string[],suitableFor?:string[]}} [vocab] 池真实词汇
 */
async function parseIntent(text, vocab = {}) {
  const empty = { keywords: [], flavor: [], dishType: [], cuisine: [], cookMethod: [], suitableFor: [], quick: false, light: false };
  const failMeta = { model: '', configName: '', usage: { inputTokens: 0, outputTokens: 0 }, failed: true };
  if (!text || !String(text).trim()) return { ...empty, _meta: failMeta };
  const v = {
    flavor: (vocab.flavor || []).join('/') || '香辣/清淡/酸甜/咸鲜/浓郁',
    dishType: (vocab.dishType || []).join('/') || '汤羹/荤菜/素菜/主食/凉菜',
    cuisine: (vocab.cuisine || []).join('/') || '川菜/粤菜/湘菜/家常菜',
    cookMethod: (vocab.cookMethod || []).join('/') || '炒/炸/烧/炖/蒸/煮/凉拌/烤/煎',
    suitableFor: (vocab.suitableFor || []).join('/') || '减脂期/儿童/老人/健身'
  };
  const systemPrompt = '你是意图解析器，只输出一个 JSON 对象，不要任何解释。';
  const prompt = `用户输入："${String(text).trim()}"。
菜谱库可用标签（只能从中选）：
口味 flavor: ${v.flavor}
菜式 dishType: ${v.dishType}
菜系 cuisine: ${v.cuisine}
烹饪方式 cookMethod: ${v.cookMethod}
适用人群/场景 suitableFor: ${v.suitableFor}
请输出 JSON：
{"keywords":["具体食材或菜名名词，如小龙虾/番茄/麻婆豆腐，没有则空数组"],"flavor":[],"dishType":[],"cuisine":[],"cookMethod":[],"suitableFor":[],"quick":false,"light":false}
规则：具体名词只放 keywords；抽象意图映射到对应标签，如"减脂餐"→suitableFor 选减脂相关、"川菜"→cuisine 选川、"清淡"→flavor、"油炸的/想吃炸的"→cookMethod 选炸、"烧烤"→cookMethod 选烤；"辣的X"中 X 是 keyword、"辣的"才是 flavor；quick=要快/省时；light=减脂/低卡。没有则空数组。`;
  try {
    const ai = await callQwen(prompt, systemPrompt, 'light');
    const arr = (x) => (Array.isArray(x) ? x.map(String).filter(Boolean).slice(0, 4) : []);
    const result = ai.result || {};
    return {
      keywords: arr(result.keywords).slice(0, 5),
      flavor: arr(result.flavor),
      dishType: arr(result.dishType),
      cuisine: arr(result.cuisine),
      cookMethod: arr(result.cookMethod),
      suitableFor: arr(result.suitableFor),
      quick: !!result.quick,
      light: !!result.light,
      _meta: { model: ai.model, configName: ai.configName || '', usage: ai.usage, failed: false }
    };
  } catch (e) {
    console.warn('[AI] 意图解析失败，返回空意图:', e.message);
    return { ...empty, _meta: failMeta };
  }
}

// ========== 两段式 Stage1：列候选菜名（light，便宜） ==========
function buildSuggestPrompt({ ingredients, mode, preferences, tasteSummary, count, intent }) {
  const modeCfg = getModeConfig(mode);
  return `# 任务：为用户挑选 ${count} 个候选菜名（${modeCfg.label}）
## 用户信息
- 手头食材：${(ingredients || []).length ? (ingredients || []).join('、') : '未提供'}
${intent ? `- 用户意图：${intent}（菜名须贴合意图）\n` : ''}${preferences ? `- 本次偏好：${preferences}\n` : ''}${tasteSummary ? `\n${tasteSummary}\n` : ''}## 搭配要求：${modeCfg.rule}
## 输出 JSON：{"dishes":[{"name":"菜名(4-8字,体现主食材)","reason":"≤25字推荐理由","dishType":"荤菜|素菜|汤羹|主食|凉菜","flavor":"清淡|咸鲜|香辣|酸甜|浓郁"}]}
规则：${(ingredients || []).length ? '菜名必须能用用户已有食材做出（经典名菜可保留标志性主料，缺的算需采购）' : '按意图/偏好自由设计菜名'}；dishes 长度必须===${count}；只输出 JSON，不要解释。`;
}

async function listDishNames(params) {
  const meta = { model: '', configName: '', usage: { inputTokens: 0, outputTokens: 0 }, failed: true };
  try {
    const ai = await callQwen(buildSuggestPrompt(params), '你是点菜助手，只输出 JSON。', 'light');
    Object.assign(meta, { model: ai.model, configName: ai.configName || '', usage: ai.usage, failed: false });
    const dishes = Array.isArray(ai.result?.dishes) ? ai.result.dishes : [];
    return {
      dishes: dishes
        .map(d => ({ name: String(d.name || '').trim(), reason: String(d.reason || '').slice(0, 30), dishType: d.dishType || '', flavor: d.flavor || '' }))
        .filter(d => d.name),
      _meta: meta
    };
  } catch (e) {
    console.warn('[AI] 列菜名失败:', e.message);
    return { dishes: [], _meta: meta };
  }
}

// ========== 两段式 Stage2：按选定菜名写全（text，质量型） ==========
function buildSelectedRecipePrompt({ ingredients, names, preferences, allergies, healthConditions, servings, difficulty, tasteSummary, intent }) {
  const people = servings || 2;
  let prompt = `# 任务：为用户选定的 ${names.length} 道菜写完整菜谱
⚠️ dishes 数组必须与下列菜名一一对应，长度===${names.length}，菜名不可更改
## 用户选定菜名
${names.map((n, i) => `${i + 1}. ${n}`).join('\n')}
## 用户信息
- 手头食材：${(ingredients || []).length ? (ingredients || []).join('、') : '未提供'}
- 用餐人数：${people} 人
${intent ? `- 用户意图：${intent}\n` : ''}${preferences ? `- 本次偏好：${preferences}\n` : ''}${tasteSummary ? `\n${tasteSummary}\n` : ''}`;
  if (allergies && allergies.length) prompt += `- 过敏原（严禁出现）：${allergies.join('、')}\n`;
  if (healthConditions && healthConditions.length) prompt += `- 健康约束：${healthConditions.join('、')}\n`;
  if (difficulty) prompt += `- 烹饪难度要求：${difficulty}\n`;
  prompt += `
## 烹饪原则
1. 手头食材尽量用上作主料；但经典名菜（干锅/鱼香/红烧/麻婆等）必须保留标志性主料与调味（如干锅茶树菇需五花肉或腊肉），用户未提供的列入 missingIngredients，严禁改配方迁就；未提供手头食材时自由设计
2. 调味与做法贴合用户口味画像
3. 过敏原严禁出现，包括隐藏来源
## 食材用量标准化（必须遵守）
- 主食材按 ${people} 人份计算总量，标注具体克数；amount 格式「公制主单位+家常等价括号」；严禁「适量/少许」
## 步骤描述规范（每步含动作+火候+时间+状态判断）
## 营养估算规则（按 ${people} 人份总量，calories≈protein×4+fat×9+carbs×4）
## 输出要求
- 严格输出 JSON，不要任何额外文字或 markdown 标记
- cuisine 取值：川/粤/鲁/苏/浙/闽/湘/徽/家常/西式/日式/其他
- suitableFor 从 ['减脂期','增肌期','儿童','老人','孕妇','上班族','学生','素食者','一般人群'] 选
- dishType：荤菜|素菜|汤羹|主食|凉菜；flavor：清淡|咸鲜|香辣|酸甜|浓郁；cookMethod：炒|炸|烧|炖|蒸|煮|凉拌|烤|煎|其他
- reason≤25字；每道菜步骤4-6步；menuSummary 一句话总结搭配
## JSON 结构
{"menuSummary":"...","dishes":[{"name":"与选定菜名一致","cuisine":"家常","dishType":"荤菜","flavor":"咸鲜","cookMethod":"炒","suitableFor":["一般人群"],"reason":"...","ingredients":[{"name":"主食材","amount":"200g（约1块）"}],"steps":["动作+火候+时间+状态"],"cookTime":15,"difficulty":"简单","nutrition":{"calories":350,"protein":20,"fat":10,"carbs":45},"tips":"...","missingIngredients":[]}]}
⚠️ dishes 长度必须===${names.length}`;
  return prompt;
}

async function generateSelectedRecipes(params) {
  try {
    const cfg = await getAiConfig('text');
    const hasCfg = cfg.source === 'db' || (process.env.AI_API_KEY && !process.env.AI_API_KEY.startsWith('your-'));
    if (!hasCfg) return generateFallbackRecipe({ ingredients: params.ingredients || [] });
    return await callQwen(buildSelectedRecipePrompt(params), undefined, 'text');
  } catch (e) {
    console.error('[AI] 按名生成失败:', e.message);
    return generateFallbackRecipe({ ingredients: params.ingredients || [] });
  }
}

// ========== 口味画像润色（“AI 眼中的你”展示文案） ==========
/**
 * 用 LLM 把行为统计标签润色成 1-2 句自然文案
 * @returns {Promise<string>} 润色文案，失败返回 ''
 */
async function polishTasteSummary(tags) {
  const lines = [];
  if (tags.cuisines?.length) lines.push(`菜系：${tags.cuisines.join('、')}`);
  if (tags.flavors?.length) lines.push(`口味：${tags.flavors.join('、')}`);
  if (tags.dishTypes?.length) lines.push(`菜式：${tags.dishTypes.join('、')}`);
  if (tags.ingredients?.length) lines.push(`常用食材：${tags.ingredients.join('、')}`);
  if (!lines.length) return '';

  try {
    const cfg = await getAiConfig('light');
    const response = await axios.post(
      `${cfg.baseURL}/chat/completions`,
      {
        model: cfg.model,
        messages: [
          { role: 'system', content: '你是美食 App 的文案，用亲切的第二人称点评用户口味。直接输出 1-2 句话，不要任何前后缀。' },
          { role: 'user', content: `用户偏好统计：\n${lines.join('\n')}\n请用 60 字以内、口语化有温度地描述“AI 眼中的这位用户”，像朋友点评，不要罗列标签，不要出现“标签/数据/统计”字样。` }
        ],
        temperature: 0.9,
        max_tokens: 120
      },
      {
        headers: { Authorization: `Bearer ${cfg.apiKey}`, 'Content-Type': 'application/json' },
        timeout: 8000
      }
    );
    const text = (response.data.choices?.[0]?.message?.content || '').trim();
    if (!text || text.length > 120) return '';
    return text.replace(/^["'“”「」]+|["'“”「」]+$/g, '');
  } catch (e) {
    console.warn('[AI] 口味画像润色失败:', e.message);
    return '';
  }
}

module.exports = {
  computeIngredientsHash,
  normalizeAliases,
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
  planWeeklyDishes,
  parseIntent,
  listDishNames,
  generateSelectedRecipes,
  polishTasteSummary
};
