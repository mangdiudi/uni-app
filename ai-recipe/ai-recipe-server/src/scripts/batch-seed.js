/**
 * 批量预置菜谱生成脚本
 * 使用 qwen3.6-35b 批量生成常见菜谱，写入 Recipe.json
 *
 * 用法：
 *   node src/scripts/batch-seed.js              # 生成全部
 *   node src/scripts/batch-seed.js --dry-run     # 只打印不写入
 *   node src/scripts/batch-seed.js --category 家常菜  # 只生成某分类
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const axios = require('axios');
const path = require('path');
const fs = require('fs');

// 确保食材营养库已加载（calcDishNutrition 依赖 Ingredient 模型）
require('../models/Ingredient');
const { calcDishNutrition } = require('../utils/nutritionCalc');

// ========== 菜谱批次定义 ==========
// 每批 3 道菜 + 对应主食材，AI 会据此生成菜谱
const BATCHES = [
  // === 家常菜 (categoryId: 1) ===
  { category: '1', ingredientList: ['五花肉', '白菜', '粉条'], hint: '红烧肉、白菜炖粉条、拍黄瓜' },
  { category: '1', ingredientList: ['鸡蛋', '韭菜', '豆芽'], hint: '韭菜炒蛋、醋溜豆芽、蛋花汤' },
  { category: '1', ingredientList: ['茄子', '青椒', '肉末'], hint: '鱼香茄子、虎皮青椒、肉末茄子' },
  { category: '1', ingredientList: ['豆腐', '大葱', '鸡蛋'], hint: '大葱炒蛋、家常豆腐、葱烧豆腐' },
  { category: '1', ingredientList: ['土豆', '青椒', '胡萝卜'], hint: '地三鲜、土豆丝、胡萝卜炒肉' },
  { category: '1', ingredientList: ['鸡肉', '香菇', '栗子'], hint: '黄焖鸡、香菇滑鸡、栗子烧鸡' },
  { category: '1', ingredientList: ['鱼', '姜', '葱'], hint: '清蒸鱼、红烧鱼、酸菜鱼' },
  { category: '1', ingredientList: ['南瓜', '小米', '红枣'], hint: '南瓜小米粥、蒸南瓜、红枣银耳汤' },
  { category: '1', ingredientList: ['豆角', '肉末', '蒜'], hint: '干煸豆角、豆角炒肉末、蒜蓉豆角' },
  { category: '1', ingredientList: ['莲藕', '排骨', '玉米'], hint: '莲藕排骨汤、凉拌莲藕、玉米排骨汤' },
  { category: '1', ingredientList: ['菠菜', '花生米', '粉丝'], hint: '菠菜拌粉丝、老醋花生、菠菜炒蛋' },
  { category: '1', ingredientList: ['冬瓜', '虾皮', '紫菜'], hint: '冬瓜虾皮汤、紫菜蛋花汤、清炒冬瓜' },
  { category: '1', ingredientList: ['芹菜', '牛肉', '百合'], hint: '芹菜炒牛肉、西芹百合、凉拌芹菜' },
  { category: '1', ingredientList: ['苦瓜', '鸡蛋', '瘦肉'], hint: '苦瓜炒蛋、苦瓜排骨汤、凉拌苦瓜' },
  { category: '1', ingredientList: ['山药', '枸杞', '排骨'], hint: '山药排骨汤、清炒山药、枸杞山药粥' },

  // === 快手菜 (categoryId: 2) ===
  { category: '2', ingredientList: ['鸡蛋', '番茄', '葱花'], hint: '番茄炒蛋、葱花蛋饼、番茄蛋汤' },
  { category: '2', ingredientList: ['鸡胸肉', '黄瓜', '胡萝卜'], hint: '鸡胸肉沙拉、黄瓜炒鸡丁、胡萝卜鸡丝' },
  { category: '2', ingredientList: ['虾仁', '鸡蛋', '豌豆'], hint: '虾仁炒蛋、豌豆虾仁、蛋花虾仁汤' },
  { category: '2', ingredientList: ['火腿', '鸡蛋', '青椒'], hint: '火腿炒蛋、青椒火腿、蛋煎火腿片' },
  { category: '2', ingredientList: ['金针菇', '鸡蛋', '小葱'], hint: '金针菇炒蛋、葱油金针菇、金针菇蛋汤' },
  { category: '2', ingredientList: ['豆腐', '皮蛋', '小葱'], hint: '皮蛋豆腐、小葱拌豆腐、豆腐羹' },
  { category: '2', ingredientList: ['午餐肉', '鸡蛋', '生菜'], hint: '午餐肉煎蛋、生菜午餐肉卷、蛋炒午餐肉' },
  { category: '2', ingredientList: ['面条', '鸡蛋', '青菜'], hint: '阳春面、鸡蛋炒面、青菜鸡蛋面' },
  { category: '2', ingredientList: ['年糕', '白菜', '火腿'], hint: '炒年糕、白菜年糕汤、火腿煎年糕' },
  { category: '2', ingredientList: ['馄饨皮', '肉末', '紫菜'], hint: '紫菜馄饨、煎馄饨、肉末馄饨汤' },

  // === 减脂餐 (categoryId: 3) ===
  { category: '3', ingredientList: ['鸡胸肉', '西兰花', '玉米'], hint: '水煮鸡胸肉配西兰花、玉米鸡胸沙拉、鸡胸肉蔬菜卷' },
  { category: '3', ingredientList: ['三文鱼', '芦笋', '牛油果'], hint: '香煎三文鱼、芦笋沙拉、牛油果三文鱼碗' },
  { category: '3', ingredientList: ['虾仁', '黄瓜', '木耳'], hint: '白灼虾仁、黄瓜虾仁沙拉、凉拌木耳' },
  { category: '3', ingredientList: ['牛肉', '生菜', '番茄'], hint: '水煮牛肉片配生菜、番茄牛肉沙拉、生菜牛肉卷' },
  { category: '3', ingredientList: ['豆腐', '海带', '冬瓜'], hint: '海带豆腐汤、清蒸豆腐、冬瓜豆腐煲' },
  { category: '3', ingredientList: ['鸡蛋', '菠菜', '全麦面包'], hint: '菠菜蛋饼、水煮蛋配菠菜、全麦菠菜蛋三明治' },
  { category: '3', ingredientList: ['鸡胸肉', '彩椒', '生菜'], hint: '彩椒鸡丁、鸡胸肉生菜杯、烤彩椒鸡胸' },
  { category: '3', ingredientList: ['紫薯', '燕麦', '牛奶'], hint: '紫薯燕麦粥、紫薯牛奶糊、燕麦紫薯能量棒' },

  // === 儿童餐 (categoryId: 4) ===
  { category: '4', ingredientList: ['鸡蛋', '番茄', '土豆'], hint: '番茄炒蛋、土豆泥、番茄蛋花汤' },
  { category: '4', ingredientList: ['鸡胸肉', '玉米', '豌豆'], hint: '鸡米花、玉米鸡肉饼、豌豆鸡肉丸' },
  { category: '4', ingredientList: ['虾仁', '鸡蛋', '米饭'], hint: '虾仁蛋炒饭、蒸虾饼、虾仁蒸蛋' },
  { category: '4', ingredientList: ['胡萝卜', '鸡蛋', '面粉'], hint: '胡萝卜鸡蛋饼、胡萝卜蛋糕、蛋煎胡萝卜' },
  { category: '4', ingredientList: ['南瓜', '牛奶', '鸡蛋'], hint: '南瓜蛋羹、牛奶南瓜羹、南瓜小蛋糕' },
  { category: '4', ingredientList: ['鸡翅', '可乐', '土豆'], hint: '可乐鸡翅、土豆泥配鸡翅、烤鸡翅配薯条' },
  { category: '4', ingredientList: ['三文鱼', '西兰花', '米饭'], hint: '三文鱼饭团、西兰花三文鱼粥、香煎三文鱼配饭' },

  // === 更多家常菜补充 ===
  { category: '1', ingredientList: ['羊肉', '洋葱', '孜然'], hint: '孜然羊肉、洋葱炒羊肉、羊肉汤' },
  { category: '1', ingredientList: ['猪蹄', '花生', '黄豆'], hint: '花生炖猪蹄、黄豆猪蹄汤、红烧猪蹄' },
  { category: '1', ingredientList: ['牛肉', '番茄', '土豆'], hint: '番茄炖牛腩、土豆烧牛肉、番茄牛肉汤' },
  { category: '1', ingredientList: ['带鱼', '豆腐', '白菜'], hint: '红烧带鱼、带鱼豆腐汤、白菜炖带鱼' },
  { category: '1', ingredientList: ['鸡肉', '花生米', '干辣椒'], hint: '宫保鸡丁、辣子鸡、口水鸡' },
  { category: '1', ingredientList: ['五花肉', '蒜苔', '青椒'], hint: '回锅肉、蒜苔炒肉、青椒肉丝' },
  { category: '1', ingredientList: ['草鱼', '酸菜', '豆芽'], hint: '酸菜鱼、水煮鱼、豆瓣鱼' },
  { category: '1', ingredientList: ['排骨', '玉米', '山药'], hint: '玉米排骨汤、山药排骨煲、排骨莲藕汤' },
  { category: '1', ingredientList: ['花菜', '五花肉', '干辣椒'], hint: '干锅花菜、花菜炒肉、手撕花菜' },
  { category: '1', ingredientList: ['莴笋', '腊肉', '蒜苗'], hint: '莴笋炒腊肉、清炒莴笋、蒜苗回锅肉' },
  { category: '1', ingredientList: ['毛豆', '肉末', '雪菜'], hint: '雪菜毛豆、毛豆炒肉末、雪菜肉末面' },
  { category: '1', ingredientList: ['鱿鱼', '青椒', '洋葱'], hint: '铁板鱿鱼、青椒炒鱿鱼、洋葱鱿鱼圈' },
  { category: '1', ingredientList: ['鸭肉', '啤酒', '姜片'], hint: '啤酒鸭、姜母鸭、红烧鸭块' },
  { category: '1', ingredientList: ['红薯', '糯米', '桂花'], hint: '桂花糯米藕、红薯粥、糯米红薯丸' },
  { category: '1', ingredientList: ['木耳', '腐竹', '黄瓜'], hint: '凉拌腐竹、木耳拌黄瓜、腐竹炒木耳' },

  // === 更多快手菜补充 ===
  { category: '2', ingredientList: ['米饭', '鸡蛋', '火腿'], hint: '蛋炒饭、火腿蛋炒饭、酱油炒饭' },
  { category: '2', ingredientList: ['饺子皮', '韭菜', '鸡蛋'], hint: '韭菜鸡蛋饺子、煎饺、韭菜盒子' },
  { category: '2', ingredientList: ['面粉', '葱花', '鸡蛋'], hint: '葱油饼、鸡蛋灌饼、葱花鸡蛋饼' },
  { category: '2', ingredientList: ['米粉', '肉末', '酸豆角'], hint: '酸豆角肉末粉、炒米粉、肉末拌粉' },
  { category: '2', ingredientList: ['吐司', '鸡蛋', '芝士'], hint: '芝士蛋三明治、法式吐司、蛋煎吐司' },
  { category: '2', ingredientList: ['土豆', '芝士', '培根'], hint: '芝士焗土豆、培根土豆泥、烤土豆片' },

  // === 更多减脂餐补充 ===
  { category: '3', ingredientList: ['豆腐', '西葫芦', '番茄'], hint: '番茄豆腐煲、西葫芦炒豆腐、凉拌豆腐' },
  { category: '3', ingredientList: ['鳕鱼', '西兰花', '柠檬'], hint: '柠檬蒸鳕鱼、鳕鱼西兰花、香煎鳕鱼' },
  { category: '3', ingredientList: ['鸡蛋白', '菠菜', '全麦意面'], hint: '蛋白菠菜卷、全麦意面配菠菜、蛋白蔬菜汤' },
  { category: '3', ingredientList: ['虾仁', '牛油果', '藜麦'], hint: '藜麦虾仁沙拉、牛油果虾仁碗、清炒虾仁' },
];

// ========== 简化的 AI Prompt（生成单批 3 道菜）==========
function buildPresetPrompt(ingredients, hint) {
  return `# 任务：根据食材生成 3 道菜谱

## 食材
${ingredients.join('、')}

## 参考方向
${hint}

## 输出要求
- 严格输出 JSON，不要任何额外文字、markdown 代码块标记
- dishes 数组必须包含恰好 3 个对象
- 菜名简洁直观（4-8 字）
- cookTime 为纯数字（分钟）
- 每道菜步骤 4-6 步，必须包含「动作 + 火候 + 时间 + 状态判断」
- cuisine 取值：川/粤/鲁/苏/浙/闽/湘/徽/家常/西式/日式/其他
- suitableFor 从：['减脂期','增肌期','儿童','老人','孕妇','上班族','学生','素食者','一般人群']

## 食材用量标准化（必须遵守）
- 按 2 人份计算总量，标注具体克数
- amount 格式统一为「公制主单位 + 家常等价括号」：
  · 液体用 ml：食用油 15ml（1汤匙）、生抽 10ml（2/3汤匙）
  · 固体用 g：淀粉 10g（2茶匙）、盐 3g（约1/2茶匙）、大蒜 6g（2瓣）
- 严禁「适量/少许/酌情」等模糊表述，每种食材都必须有具体数字
- 食材克数须合理（如鸡蛋 1 个≈50g、鸡腿 1 只≈200g、番茄 1 个≈150g）

## JSON 结构
{
  "dishes": [
    {
      "name": "菜名",
      "cuisine": "家常",
      "suitableFor": ["一般人群"],
      "ingredients": [
        {"name": "主食材", "amount": "200g（约1块）"},
        {"name": "调味料", "amount": "10ml（2/3汤匙）"}
      ],
      "steps": ["动作+火候+时间+状态判断"],
      "cookTime": 15,
      "difficulty": "简单",
      "nutrition": {"calories": 350, "protein": 20, "fat": 10, "carbs": 45},
      "tips": "实用技巧1句话"
    }
  ]
}`;
}

// ========== AI 调用（含重试） ==========
async function callAI(prompt, retries = 2) {
  const baseURL = process.env.AI_BASE_URL || 'https://glai2.wuxidata.com.cn:9005/v1';
  const apiKey = process.env.AI_API_KEY;
  const model = process.env.AI_MODEL || 'qwen3.6-35b';

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) {
      console.log(`    ♻️ 重试 ${attempt}/${retries}...`);
      await sleep(5000);
    }

    try {
      const response = await axios.post(
        `${baseURL}/chat/completions`,
        {
          model,
          messages: [
            {
              role: 'system',
              content: `你是一位拥有 20 年经验的中餐大厨和注册营养师。仅输出可被 JSON.parse 直接解析的 JSON，不要 markdown 代码块标记。`
            },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          max_tokens: 4000
        },
        {
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 120000
        }
      );

      const msg = response.data.choices[0]?.message || {};
      let content = msg.content || msg.reasoning_content || '';
      if (!content) throw new Error('AI 返回空内容');

      // 提取 JSON
      const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (codeBlockMatch) {
        content = codeBlockMatch[1].trim();
      } else {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('无法解析 JSON: ' + content.substring(0, 100));
        content = jsonMatch[0];
      }
      return JSON.parse(content);
    } catch (err) {
      if (attempt === retries) throw err;
    }
  }
}

// ========== 校验 ==========
function validateDish(dish) {
  if (!dish.name || typeof dish.name !== 'string') return '缺少 name';
  if (!Array.isArray(dish.ingredients) || dish.ingredients.length === 0) return '缺少 ingredients';
  if (!Array.isArray(dish.steps) || dish.steps.length < 2) return 'steps 太少';
  if (typeof dish.cookTime !== 'number' || dish.cookTime <= 0) return 'cookTime 无效';
  if (!dish.nutrition || typeof dish.nutrition.calories !== 'number') return 'nutrition 无效';
  if (!['简单', '中等', '复杂'].includes(dish.difficulty)) dish.difficulty = '中等';
  return null;
}

// ========== 写入 Recipe.json ==========
function getRecipeFilePath() {
  return path.join(__dirname, '../../data/Recipe.json');
}

function loadRecipes() {
  const filePath = getRecipeFilePath();
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function saveRecipes(data) {
  const filePath = getRecipeFilePath();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// ========== 主流程 ==========
async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const categoryFilter = args.includes('--category') ? args[args.indexOf('--category') + 1] : null;

  // 分类名到 ID 的映射
  const categoryNameMap = { '家常菜': '1', '快手菜': '2', '减脂餐': '3', '儿童餐': '4' };
  const targetCategory = categoryFilter ? (categoryNameMap[categoryFilter] || categoryFilter) : null;

  let batches = BATCHES;
  if (targetCategory) {
    batches = batches.filter(b => b.category === targetCategory);
    console.log(`\n📂 筛选分类: ${categoryFilter} (${targetCategory}), 共 ${batches.length} 批\n`);
  } else {
    console.log(`\n📋 共 ${batches.length} 批，预计生成 ${batches.length * 3} 道菜\n`);
  }

  if (dryRun) {
    console.log('🔍 [DRY RUN] 仅打印，不写入\n');
  }

  // 加载现有菜谱（用于去重）
  let existingRecipes = loadRecipes();
  const existingDishNames = new Set();
  existingRecipes.forEach(r => {
    (r.content?.dishes || []).forEach(d => {
      if (!r.deletedAt) existingDishNames.add(d.name);
    });
  });
  console.log(`📊 现有未删除菜谱 ${existingRecipes.filter(r => !r.deletedAt).length} 条，含 ${existingDishNames.size} 道菜\n`);

  let success = 0;
  let skipped = 0;
  let failed = 0;
  const failedBatches = [];

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const label = `[${i + 1}/${batches.length}]`;

    try {
      console.log(`${label} 🔄 生成中... 食材: ${batch.ingredientList.join(', ')} | 方向: ${batch.hint}`);

      const prompt = buildPresetPrompt(batch.ingredientList, batch.hint);
      const result = await callAI(prompt);

      if (!result.dishes || !Array.isArray(result.dishes)) {
        throw new Error('返回格式错误：缺少 dishes 数组');
      }

      // 校验每道菜
      let valid = true;
      for (const dish of result.dishes) {
        const err = validateDish(dish);
        if (err) {
          console.log(`  ⚠️ ${dish.name || '?'}: ${err}`);
          valid = false;
        }
      }

      if (!valid) {
        console.log(`  ❌ 校验失败，跳过此批`);
        failed++;
        failedBatches.push({ batch, reason: '校验失败' });
        continue;
      }

      // 去重检查（精确匹配 + 菜名相似度）
      const nameSimilarity = (a, b) => {
        const setA = new Set(a.replace(/[的着了一个两三口]/g, '').split(''));
        const setB = new Set(b.replace(/[的着了一个两三口]/g, '').split(''));
        if (setA.size === 0 || setB.size === 0) return 0;
        let overlap = 0;
        for (const c of setA) if (setB.has(c)) overlap++;
        return overlap / Math.max(setA.size, setB.size);
      };
      const newDishes = result.dishes.filter(d => {
        if (existingDishNames.has(d.name)) return false;
        // 检查菜名相似度（≥0.7 视为重复，如 "番茄炒蛋" vs "鸡蛋炒番茄"）
        const isSimilar = [...existingDishNames].some(existing => nameSimilarity(d.name, existing) >= 0.7);
        if (isSimilar) {
          console.log(`  ⚠️ 菜名相似，过滤: "${d.name}"`);
          return false;
        }
        return true;
      });
      if (newDishes.length === 0) {
        console.log(`  ⏭️ 全部重复，跳过`);
        skipped++;
        continue;
      }

      // 用食材库重新计算每道菜的营养值，覆盖 AI 估算值（防止 AI 幻觉）
      for (const dish of newDishes) {
        try {
          const nutritionResult = await calcDishNutrition(dish.ingredients || []);
          if (nutritionResult.nutrition && nutritionResult.nutrition.calories > 0) {
            const oldCal = dish.nutrition?.calories || 0;
            dish.nutrition = nutritionResult.nutrition;
            console.log(`    🔄 ${dish.name}: AI估算 ${oldCal}kcal → 计算值 ${nutritionResult.nutrition.calories}kcal (命中 ${nutritionResult.matched.length}/${dish.ingredients.length} 食材)`);
            if (nutritionResult.missing.length > 0) {
              console.log(`      ⚠️ 未匹配食材: ${nutritionResult.missing.join(', ')}`);
            }
          }
        } catch (e) {
          console.warn(`    ⚠️ ${dish.name} 营养计算失败: ${e.message}，保留 AI 估算值`);
        }
      }

      // 构建 Recipe 记录
      const recipeRecord = {
        _id: `preset_${Date.now()}_${i}`,
        ingredients: batch.ingredientList,
        ingredientsHash: `preset_seed_${i}`,
        content: { dishes: newDishes },
        source: 1,
        categoryId: batch.category,
        coverImage: '',
        isFeatured: false,
        viewCount: Math.floor(Math.random() * 500) + 100,
        likeCount: Math.floor(Math.random() * 80) + 10,
        deletedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      if (dryRun) {
        console.log(`  ✅ [DRY RUN] ${newDishes.map(d => d.name).join(', ')}`);
      } else {
        // 写入文件
        existingRecipes.push(recipeRecord);
        saveRecipes(existingRecipes);
        existingDishNames.add(...newDishes.map(d => d.name));
        console.log(`  ✅ 写入 ${newDishes.map(d => d.name).join(', ')}`);
      }

      success++;

      // 频率控制：间隔 3 秒
      if (i < batches.length - 1) {
        await sleep(3000);
      }

    } catch (err) {
      console.log(`  ❌ 失败: ${err.message}`);
      failed++;
      failedBatches.push({ batch, reason: err.message });

      // 失败后等 5 秒再继续
      await sleep(5000);
    }
  }

  // 汇总
  console.log('\n' + '='.repeat(60));
  console.log(`📊 完成汇总:`);
  console.log(`  ✅ 成功: ${success} 批`);
  console.log(`  ⏭️ 跳过(重复): ${skipped} 批`);
  console.log(`  ❌ 失败: ${failed} 批`);
  console.log(`  📝 共写入约 ${success * 3} 道菜`);

  if (failedBatches.length > 0) {
    console.log(`\n⚠️ 失败列表:`);
    failedBatches.forEach(f => {
      console.log(`  - ${f.batch.hint} | ${f.reason}`);
    });
  }

  console.log('\n🎉 完成！重启服务器使数据生效。');
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

main().catch(err => {
  console.error('脚本异常:', err);
  process.exit(1);
});
