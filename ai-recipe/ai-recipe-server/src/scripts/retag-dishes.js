/**
 * retag-dishes.js — 全量覆盖式重打标（dishType/flavor/cuisine/cookMethod/suitableFor）
 *
 * 背景：旧 backfill 脚本的关键词规则有 bug（如"水煮"同时命中香辣/清淡导致误标），
 * 本脚本用 AI 覆盖式重写全部标签，AI 不可用时自动降级为修正版规则。
 *
 * 用法：
 *   node src/scripts/retag-dishes.js                 # AI 重打标（默认读 ai-recipe-server/.env）
 *   node src/scripts/retag-dishes.js --rules-only    # 强制规则模式（零网络依赖）
 *   RETAG_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1 \
 *   RETAG_API_KEY=sk-xxx RETAG_MODEL=qwen-turbo \
 *   node src/scripts/retag-dishes.js                 # 指定其他模型（如线上买的 DashScope）
 *   node src/scripts/retag-dishes.js [Recipe.json路径]   # 默认目标 pro-data/Recipe.json
 */
const fs = require('fs');
const path = require('path');
const axios = require('axios');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const RECIPE_FILE = process.argv.find(a => a.endsWith('.json'))
  ? path.resolve(process.argv.find(a => a.endsWith('.json')))
  : path.join(__dirname, '../../../pro-data/Recipe.json');
const RULES_ONLY = process.argv.includes('--rules-only');

// 配置优先级：RETAG_* 环境变量 > data/AiConfig.json（线上已购模型） > .env
function resolveCfg() {
  if (process.env.RETAG_BASE_URL && process.env.RETAG_API_KEY) {
    return {
      baseURL: process.env.RETAG_BASE_URL,
      apiKey: process.env.RETAG_API_KEY,
      model: process.env.RETAG_MODEL || 'qwen-turbo'
    };
  }
  try {
    const list = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/AiConfig.json'), 'utf-8'));
    const db = list.find(x => x.enabled && x.type === 'text' && x.baseUrl && x.apiKey);
    if (db) return { baseURL: db.baseUrl, apiKey: db.apiKey, model: process.env.RETAG_MODEL || db.model };
  } catch (e) { /* ignore */ }
  return {
    baseURL: process.env.AI_BASE_URL,
    apiKey: process.env.AI_API_KEY,
    model: process.env.RETAG_MODEL || process.env.AI_MODEL || 'qwen-turbo'
  };
}
const CFG = resolveCfg();

// ========== 标签词表（与后端 prompt/vocab 完全一致） ==========
const VOCAB = {
  dishType: ['荤菜', '素菜', '汤羹', '主食', '凉菜'],
  flavor: ['清淡', '咸鲜', '香辣', '酸甜', '浓郁'],
  cuisine: ['川', '粤', '湘', '鲁', '苏', '浙', '闽', '徽', '家常', '西式', '日式', '其他'],
  cookMethod: ['炒', '炸', '烧', '炖', '蒸', '煮', '凉拌', '烤', '煎', '其他'],
  suitableFor: ['减脂期', '增肌期', '儿童', '老人', '孕妇', '上班族', '学生', '素食者', '一般人群']
};

// ========== 修正版规则（降级模式用；修复了"水煮"误标香辣等 bug） ==========
const MEAT_KEYWORDS = [
  '猪肉', '五花', '排骨', '牛肉', '牛腩', '牛排', '羊肉', '鸡', '鸭', '鹅',
  '鱼', '虾', '蟹', '贝', '鱿', '海鲜', '鸡蛋', '蛋', '豆腐', '肉末', '肉丝', '肉片', '火腿', '腊肠', '培根'
];

function inferDishType(dish) {
  const text = `${dish.name || ''} ${(dish.ingredients || []).map(i => i.name).join('')}`;
  if (/汤|羹|煲|炖盅|滚汤|蛋花/.test(text)) return '汤羹';
  if (/凉拌|沙拉|白切|卤|腌|拍黄瓜/.test(text)) return '凉菜';
  if (/炒饭|炒面|拌面|焖饭|粥|饺子|包子|馒头|饼|意面|盖饭|煲仔饭/.test(text)) return '主食';
  if (MEAT_KEYWORDS.some(kw => text.includes(kw))) return '荤菜';
  return '素菜';
}

function inferFlavor(dish) {
  const text = `${dish.name || ''} ${(dish.steps || []).join('')} ${(dish.ingredients || []).map(i => i.name).join('')}`;
  // 香辣：辣椒系关键词（水煮鱼/水煮肉等川式水煮算香辣）
  if (/辣|麻|豆瓣|辣椒|花椒|剁椒|泡椒|水煮鱼|水煮肉|水煮牛/.test(text)) return '香辣';
  if (/糖醋|番茄|酸甜|柠檬|菠萝|酸汤/.test(text)) return '酸甜';
  if (/红烧|焖|酱|咖喱|卤|浓汤|奶油|芝士|蚝油/.test(text)) return '浓郁';
  // 清淡：白灼/清蒸/清炒/普通水煮（健身水煮鸡胸这类）/凉拌
  if (/清蒸|白灼|清炒|水煮|蒸|凉拌|沙拉|清汤|焯/.test(text)) return '清淡';
  return '咸鲜';
}

function inferCuisine(dish) {
  const text = `${dish.name || ''} ${(dish.ingredients || []).map(i => i.name).join('')}`;
  if (/麻辣|花椒|豆瓣酱|麻婆|回锅|鱼香|宫保|辣子|水煮肉|水煮鱼|钵钵鸡/.test(text)) return '川';
  if (/白切|白灼|老火|广式|煲仔|烧鹅|蒸鱼|清蒸/.test(text)) return '粤';
  if (/剁椒|腊味|小炒肉|辣椒炒肉|攸县香干/.test(text)) return '湘';
  if (/葱烧|糖醋黄河|九转大肠/.test(text)) return '鲁';
  if (/寿司|刺身|味增|天妇罗|照烧/.test(text)) return '日式';
  if (/意面|披萨|汉堡|沙拉|奶油|芝士|牛排/.test(text)) return '西式';
  return '家常';
}

function inferCookMethod(dish) {
  const text = `${dish.name || ''} ${(dish.steps || []).join('')}`;
  if (/凉拌|沙拉|拌/.test(text)) return '凉拌';
  if (/清蒸|蒸/.test(text)) return '蒸';
  if (/油炸|炸至|裹粉|天妇罗|炸/.test(text)) return '炸';
  if (/烤|烧烤/.test(text)) return '烤';
  if (/红烧|焖|酱烧|卤|烧/.test(text)) return '烧';
  if (/炖|煲|煨/.test(text)) return '炖';
  if (/水煮|白灼|焯|煮/.test(text)) return '煮';
  if (/煎/.test(text)) return '煎';
  if (/炒/.test(text)) return '炒';
  return '其他';
}

function inferSuitableFor(dish) {
  const text = `${dish.name || ''} ${(dish.ingredients || []).map(i => i.name).join('')} ${(dish.steps || []).join('')}`;
  const tags = new Set();
  const lean = ['鸡胸', '西兰花', '虾仁', '鲈鱼', '鳕鱼', '三文鱼', '瘦牛肉', '牛腱', '燕麦'];
  if (lean.some(k => text.includes(k))) { tags.add('减脂期'); tags.add('增肌期'); }
  if (dish.dishType === '素菜') tags.add('素食者');
  if (dish.dishType === '汤羹' || /粥|炖烂|软烂|清蒸/.test(text)) tags.add('老人');
  if (/酸甜|番茄炒蛋|蒸蛋|蛋挞|土豆泥/.test(text)) tags.add('儿童');
  if (dish.cookTime && Number(dish.cookTime) <= 15) tags.add('上班族');
  if (tags.size === 0) tags.add('一般人群');
  return [...tags];
}

// ========== 名称校准：修复 AI 偶发的硬不一致（菜名已表明做法/类型） ==========
function calibrate(t, dish) {
  const n = String(dish.name || '');
  if (/^凉拌|^沙拉/.test(n)) { t.dishType = '凉菜'; t.cookMethod = '凉拌'; }
  if (/^清蒸|^粉蒸|^蒸/.test(n)) { t.cookMethod = '蒸'; if (t.flavor === '浓郁') t.flavor = '清淡'; }
  if (/^白灼/.test(n)) { t.cookMethod = '煮'; t.flavor = '清淡'; }
  if (/^油炸|^干炸|^酥炸|^炸/.test(n)) t.cookMethod = '炸';
  if (/^红烧|^酱烧/.test(n)) t.cookMethod = '烧';
  if (/炒饭|炒面|拌面|焖饭|煲仔饭|盖饭|粥$|饺子|包子/.test(n)) t.dishType = '主食';
  return t;
}

function ruleTags(dish) {
  const dishType = inferDishType(dish);
  return calibrate({
    dishType,
    flavor: inferFlavor(dish),
    cuisine: inferCuisine(dish),
    cookMethod: inferCookMethod(dish),
    suitableFor: inferSuitableFor({ ...dish, dishType })
  }, dish);
}

// ========== AI 重打标 ==========
async function callAi(prompt) {
  const res = await axios.post(
    `${CFG.baseURL}/chat/completions`,
    {
      model: CFG.model,
      messages: [
        { role: 'system', content: '你是中餐标签专家，只输出一个 JSON 数组，不要任何解释或 markdown 标记。' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.2,
      max_tokens: 2000
    },
    { headers: { Authorization: `Bearer ${CFG.apiKey}`, 'Content-Type': 'application/json' }, timeout: 30000 }
  );
  const content = res.data.choices?.[0]?.message?.content || '';
  const m = content.match(/\[[\s\S]*\]/);
  if (!m) throw new Error('AI 返回无 JSON 数组');
  return JSON.parse(m[0]);
}

async function precheck() {
  try {
    // 用真实打标任务预检，防"原文回显"假通过
    const r = await callAi(`# 任务：为下列菜品准确打标
词表（只能从中选）：
dishType: ${VOCAB.dishType.join('/')}
flavor: ${VOCAB.flavor.join('/')}
cuisine: ${VOCAB.cuisine.join('/')}
cookMethod: ${VOCAB.cookMethod.join('/')}
suitableFor 从中选1-3个: ${VOCAB.suitableFor.join('/')}
菜品列表：
0. 水煮鸡胸配西兰花 | 食材: 鸡胸肉、西兰花 | 步骤: 水开放入鸡胸煮8分钟至熟透
输出 JSON 数组，每项 {"i":编号,"dishType":"","flavor":"","cuisine":"","cookMethod":"","suitableFor":[]}`);
    return Array.isArray(r) && r[0] && r[0].flavor === '清淡';
  } catch (e) {
    console.warn('[Retag] AI 预检失败:', e.message);
    return false;
  }
}

function buildBatchPrompt(batch) {
  const lines = batch.map(({ dish }, idx) => {
    const ings = (dish.ingredients || []).map(i => i.name).join('、');
    const steps = (dish.steps || []).slice(0, 2).join('；').slice(0, 80);
    return `${idx}. ${dish.name} | 食材: ${ings} | 步骤: ${steps}`;
  }).join('\n');
  return `# 任务：为下列菜品准确打标
词表（只能从中选）：
dishType: ${VOCAB.dishType.join('/')}
flavor: ${VOCAB.flavor.join('/')}
cuisine: ${VOCAB.cuisine.join('/')}
cookMethod: ${VOCAB.cookMethod.join('/')}
suitableFor 从中选1-3个: ${VOCAB.suitableFor.join('/')}
菜品列表：
${lines}
判定标准：flavor 按实际调味与做法判（健身水煮鸡胸=清淡，川式水煮鱼=香辣，红烧=浓郁）；cookMethod 按核心烹饪动作判；suitableFor 按食材特性判。
输出 JSON 数组，每项 {"i":编号,"dishType":"","flavor":"","cuisine":"","cookMethod":"","suitableFor":[]}`;
}

function validateTags(raw, dish) {
  const pick = (v, vocab, fallback) => (vocab.includes(v) ? v : fallback);
  const rules = ruleTags(dish);
  return {
    dishType: pick(raw.dishType, VOCAB.dishType, rules.dishType),
    flavor: pick(raw.flavor, VOCAB.flavor, rules.flavor),
    cuisine: pick(raw.cuisine, VOCAB.cuisine, rules.cuisine),
    cookMethod: pick(raw.cookMethod, VOCAB.cookMethod, rules.cookMethod),
    suitableFor: Array.isArray(raw.suitableFor) && raw.suitableFor.some(s => VOCAB.suitableFor.includes(s))
      ? raw.suitableFor.filter(s => VOCAB.suitableFor.includes(s))
      : rules.suitableFor
  };
}

async function main() {
  if (!fs.existsSync(RECIPE_FILE)) {
    console.error('[Retag] 未找到 Recipe.json:', RECIPE_FILE);
    process.exit(1);
  }
  const recipes = JSON.parse(fs.readFileSync(RECIPE_FILE, 'utf-8'));
  const all = [];
  recipes.forEach(r => {
    (r.content?.dishes || []).forEach(dish => { if (dish && dish.name) all.push({ dish }); });
  });
  console.log(`[Retag] 共 ${all.length} 道菜，模式: ${RULES_ONLY ? '规则' : 'AI(' + CFG.model + ')'}`);

  let useAI = !RULES_ONLY && CFG.baseURL && CFG.apiKey;
  if (useAI && !(await precheck())) {
    console.warn('[Retag] AI 不可用，降级为规则模式');
    useAI = false;
  }

  let aiCount = 0;
  let ruleCount = 0;
  if (useAI) {
    const BATCH = 12;
    for (let i = 0; i < all.length; i += BATCH) {
      const batch = all.slice(i, i + BATCH);
      try {
        const arr = await callAi(buildBatchPrompt(batch));
        const byIdx = {};
        arr.forEach(x => { byIdx[Number(x.i)] = x; });
        batch.forEach(({ dish }, idx) => {
          const t = calibrate(validateTags(byIdx[idx] || {}, dish), dish);
          Object.assign(dish, t);
          aiCount++;
        });
        console.log(`[Retag] AI 批次 ${Math.floor(i / BATCH) + 1}: ${batch.length} 道完成`);
      } catch (e) {
        console.warn(`[Retag] 批次 ${Math.floor(i / BATCH) + 1} 失败(${e.message})，该批降级规则`);
        batch.forEach(({ dish }) => { Object.assign(dish, ruleTags(dish)); ruleCount++; });
      }
    }
  } else {
    all.forEach(({ dish }) => { Object.assign(dish, ruleTags(dish)); ruleCount++; });
  }

  fs.writeFileSync(RECIPE_FILE, JSON.stringify(recipes, null, 2), 'utf-8');
  console.log(`[Retag] 完成：AI 打标 ${aiCount} 道 / 规则打标 ${ruleCount} 道，已写回 ${RECIPE_FILE}`);
}

main().catch(e => { console.error('[Retag]  fatal:', e.message); process.exit(1); });
