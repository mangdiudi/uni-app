/**
 * 种子数据脚本
 * 运行: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const IngredientAlias = require('../models/IngredientAlias');
const User = require('../models/User');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-recipe';

// ========== 预置菜谱 ==========
const presetRecipes = [
  {
    ingredients: ['番茄', '鸡蛋'],
    ingredientsHash: 'preset_001',
    content: {
      dishes: [
        {
          name: '番茄炒蛋',
          ingredients: [
            { name: '番茄', amount: '2个' },
            { name: '鸡蛋', amount: '3个' },
            { name: '盐', amount: '适量' },
            { name: '糖', amount: '少许' },
            { name: '食用油', amount: '2勺' }
          ],
          steps: [
            '番茄洗净切块，鸡蛋打散加少许盐',
            '热锅凉油，倒入蛋液炒至凝固盛出',
            '锅中加油，放入番茄翻炒出汁',
            '加糖、盐调味，倒入炒好的蛋翻炒均匀',
            '出锅装盘'
          ],
          cookTime: 15,
          difficulty: '简单',
          nutrition: { calories: 280, protein: 16, fat: 18, carbs: 12 },
          tips: '蛋液中加少许水，炒出来的蛋更嫩滑'
        },
        {
          name: '番茄蛋汤',
          ingredients: [
            { name: '番茄', amount: '2个' },
            { name: '鸡蛋', amount: '2个' },
            { name: '盐', amount: '适量' },
            { name: '香油', amount: '少许' },
            { name: '葱花', amount: '适量' }
          ],
          steps: [
            '番茄去皮切块，鸡蛋打散',
            '锅中加水烧开，放入番茄煮3分钟',
            '淋入蛋液，用筷子搅散成蛋花',
            '加盐调味，淋香油撒葱花出锅'
          ],
          cookTime: 10,
          difficulty: '简单',
          nutrition: { calories: 120, protein: 8, fat: 6, carbs: 8 },
          tips: '蛋液沿锅边慢慢淋入，蛋花更漂亮'
        }
      ]
    },
    source: 1,
    viewCount: 999
  },
  {
    ingredients: ['土豆', '排骨'],
    ingredientsHash: 'preset_002',
    content: {
      dishes: [
        {
          name: '土豆炖排骨',
          ingredients: [
            { name: '排骨', amount: '500g' },
            { name: '土豆', amount: '2个' },
            { name: '姜片', amount: '3片' },
            { name: '料酒', amount: '2勺' },
            { name: '生抽', amount: '3勺' },
            { name: '老抽', amount: '1勺' },
            { name: '盐', amount: '适量' }
          ],
          steps: [
            '排骨冷水下锅焯水，捞出洗净',
            '热锅加油放姜片，下排骨煎至微黄',
            '加料酒、生抽、老抽翻炒上色',
            '加水没过排骨，大火烧开转小火炖30分钟',
            '土豆切块放入锅中，继续炖15分钟',
            '大火收汁，加盐调味出锅'
          ],
          cookTime: 50,
          difficulty: '中等',
          nutrition: { calories: 520, protein: 35, fat: 28, carbs: 32 },
          tips: '土豆不要太早放，否则容易炖烂'
        }
      ]
    },
    source: 1,
    viewCount: 666
  },
  {
    ingredients: ['鸡胸肉', '西兰花'],
    ingredientsHash: 'preset_003',
    content: {
      dishes: [
        {
          name: '西兰花炒鸡胸肉',
          ingredients: [
            { name: '鸡胸肉', amount: '200g' },
            { name: '西兰花', amount: '1颗' },
            { name: '蒜末', amount: '适量' },
            { name: '生抽', amount: '2勺' },
            { name: '蚝油', amount: '1勺' },
            { name: '盐', amount: '适量' },
            { name: '黑胡椒', amount: '少许' }
          ],
          steps: [
            '鸡胸肉切丁，加生抽、料酒、淀粉腌制10分钟',
            '西兰花掰小朵焯水1分钟捞出',
            '热锅加油，放蒜末爆香',
            '下鸡丁炒至变色',
            '加入西兰花翻炒',
            '加蚝油、盐、黑胡椒调味出锅'
          ],
          cookTime: 20,
          difficulty: '简单',
          nutrition: { calories: 320, protein: 42, fat: 8, carbs: 18 },
          tips: '鸡胸肉腌制后口感更嫩，减脂首选'
        }
      ]
    },
    source: 1,
    viewCount: 888
  },
  {
    ingredients: ['豆腐', '肉末'],
    ingredientsHash: 'preset_004',
    content: {
      dishes: [
        {
          name: '麻婆豆腐',
          ingredients: [
            { name: '嫩豆腐', amount: '1块' },
            { name: '猪肉末', amount: '100g' },
            { name: '豆瓣酱', amount: '2勺' },
            { name: '花椒粉', amount: '少许' },
            { name: '蒜末', amount: '适量' },
            { name: '葱花', amount: '适量' },
            { name: '生抽', amount: '1勺' },
            { name: '淀粉水', amount: '适量' }
          ],
          steps: [
            '豆腐切小块，冷水下锅焯水去豆腥',
            '热锅加油，下肉末炒散变色',
            '加豆瓣酱、蒜末炒出红油',
            '加水烧开，放入豆腐煮3分钟',
            '加生抽调味，淋淀粉水勾薄芡',
            '撒花椒粉、葱花出锅'
          ],
          cookTime: 15,
          difficulty: '中等',
          nutrition: { calories: 250, protein: 18, fat: 15, carbs: 12 },
          tips: '豆腐焯水后不容易碎，勾芡分两次更均匀'
        }
      ]
    },
    source: 1,
    viewCount: 777
  }
];

// ========== 食材同义词 ==========
const ingredientAliases = [
  { aliasName: '西红柿', canonicalName: '番茄' },
  { aliasName: '土豆', canonicalName: '马铃薯' },
  { aliasName: '洋芋', canonicalName: '马铃薯' },
  { aliasName: '地瓜', canonicalName: '红薯' },
  { aliasName: '红苕', canonicalName: '红薯' },
  { aliasName: '包包白', canonicalName: '卷心菜' },
  { aliasName: '莲花白', canonicalName: '卷心菜' },
  { aliasName: '大白菜', canonicalName: '白菜' },
  { aliasName: '小葱', canonicalName: '葱' },
  { aliasName: '香葱', canonicalName: '葱' },
  { aliasName: '大葱', canonicalName: '葱' }
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('[MongoDB] 连接成功');

    // 清空旧数据
    await Recipe.deleteMany({ source: 1 });
    await IngredientAlias.deleteMany({});
    console.log('[Seed] 清空旧数据');

    // 插入预置菜谱
    await Recipe.insertMany(presetRecipes);
    console.log(`[Seed] 插入 ${presetRecipes.length} 条预置菜谱`);

    // 插入食材同义词
    await IngredientAlias.insertMany(ingredientAliases);
    console.log(`[Seed] 插入 ${ingredientAliases.length} 条食材同义词`);

    // 创建管理员账号（如果不存在）
    const adminExists = await User.findOne({ role: 'admin' });
    if (!adminExists) {
      const admin = await User.create({
        openid: 'admin_root',
        nickName: '管理员',
        role: 'admin',
        freeCount: 9999
      });
      console.log(`[Seed] 创建管理员账号: ${admin.nickName}`);
    }

    console.log('[Seed] 种子数据导入完成');
    process.exit(0);
  } catch (err) {
    console.error('[Seed] 失败:', err);
    process.exit(1);
  }
}

seed();
