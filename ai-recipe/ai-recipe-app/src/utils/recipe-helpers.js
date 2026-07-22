/**
 * 菜谱相关工具函数
 * - 食材 emoji 映射
 * - 主料/辅料分组
 * - 烹饪步骤火候/时间/状态解析
 */

// ========== 食材 Emoji 映射 ==========
const EMOJI_MAP = {
  // 蔬菜
  '番茄': '🍅', '西红柿': '🍅', '鸡蛋': '🥚', '土豆': '🥔', '洋葱': '🧅',
  '葱': '🧅', '葱花': '🌿', '小葱': '🧅', '大葱': '🧅', '青菜': '🥬',
  '白菜': '🥬', '菠菜': '🥬', '生菜': '🥬', '芹菜': '🥬', '韭菜': '🥬',
  '胡萝卜': '🥕', '萝卜': '🥕', '白萝卜': '🥕', '红萝卜': '🥕',
  '黄瓜': '🥒', '丝瓜': '🥒', '冬瓜': '🥒', '南瓜': '🎃',
  '茄子': '🍆', '青椒': '🫑', '红椒': '🫑', '辣椒': '🌶', '小米椒': '🌶',
  '蘑菇': '🍄', '香菇': '🍄', '金针菇': '🍄', '平菇': '🍄', '杏鲍菇': '🍄',
  '豆芽': '🌱', '豌豆': '🫛', '豆角': '🫛', '四季豆': '🫛', '扁豆': '🫛',
  '西兰花': '🥦', '花菜': '🥦', '菜花': '🥦',
  '玉米': '🌽', '香菜': '🌿', '蒜': '🧄', '大蒜': '🧄', '蒜末': '🧄',
  '蒜蓉': '🧄', '蒜片': '🧄', '姜': '🫚', '生姜': '🫚', '姜片': '🫚', '姜丝': '🫚',
  // 肉类
  '肉': '🥩', '猪肉': '🥩', '五花肉': '🥩', '瘦肉': '🥩', '里脊': '🥩',
  '牛肉': '🥩', '羊肉': '🥩', '排骨': '🍖', '猪排': '🍖',
  '鸡腿': '🍗', '鸡肉': '🍗', '鸡': '🍗', '鸡翅': '🍗', '鸡胸肉': '🍗',
  '鸭': '🦆', '鸭肉': '🦆',
  // 海鲜
  '鱼': '🐟', '鲈鱼': '🐟', '鲫鱼': '🐟', '草鱼': '🐟', '带鱼': '🐟',
  '虾': '🦐', '基围虾': '🦐', '虾仁': '🦐', '螃蟹': '🦀', '蟹': '🦀',
  '贝': '🐚', '蛤蜊': '🐚', '扇贝': '🐚', '生蚝': '🦪', '牡蛎': '🦪',
  '鱿鱼': '🦑', '章鱼': '🐙',
  // 蛋/豆/奶
  '豆腐': '🧈', '内酯豆腐': '🧈', '老豆腐': '🧈', '豆干': '🧈', '腐竹': '🧈',
  '牛奶': '🥛', '奶油': '🥛', '芝士': '🧀', '奶酪': '🧀', '黄油': '🧈',
  // 主食
  '面条': '🍜', '挂面': '🍜', '米粉': '🍜', '米线': '🍜',
  '米': '🍚', '大米': '🍚', '米饭': '🍚', '糯米': '🍚',
  '面粉': '🌾', '淀粉': '🌾', '生粉': '🌾',
  '面包': '🍞', '馒头': '🍞', '饺子皮': '🥟',
  // 调料
  '酱油': '🫗', '生抽': '🫗', '老抽': '🫗', '醋': '🫗', '料酒': '🫗',
  '蚝油': '🫗', '油': '🫗', '食用油': '🫗', '橄榄油': '🫗', '花生油': '🫗',
  '香油': '🫗', '麻油': '🫗', '花椒油': '🫗',
  '盐': '🧂', '糖': '🧂', '冰糖': '🧂', '白糖': '🧂', '红糖': '🧂',
  '胡椒粉': '🧂', '花椒': '🫘', '麻椒': '🫘', '八角': '⭐', '桂皮': '🌿',
  '香叶': '🌿', '丁香': '🌿', '孜然': '🌿', '五香粉': '🌿',
  '豆瓣酱': '🫘', '甜面酱': '🫘', '番茄酱': '🥫', '芝麻酱': '🫘',
  '味精': '🧂', '鸡精': '🧂',
  '蜂蜜': '🍯', '清水': '💧', '高汤': '💧', '水': '💧',
  // 其他
  '果仁': '🥜', '花生': '🥜', '核桃': '🥜', '芝麻': '🥜', '白芝麻': '🥜', '黑芝麻': '🥜'
}

/**
 * 根据食材名获取 emoji
 * @param {string} name 食材名
 * @returns {string} emoji 字符
 */
export function getIngredientEmoji(name) {
  if (!name) return '🥄'
  // 精确匹配
  if (EMOJI_MAP[name]) return EMOJI_MAP[name]
  // 包含匹配
  for (const key in EMOJI_MAP) {
    if (name.includes(key) || key.includes(name)) return EMOJI_MAP[key]
  }
  return '🥄'
}

// ========== 辅料关键词 ==========
const AUXILIARY_KEYWORDS = [
  '盐', '糖', '冰糖', '白糖', '红糖', '油', '酱油', '生抽', '老抽',
  '醋', '料酒', '蚝油', '香油', '麻油', '花椒油', '花生油', '橄榄油', '食用油',
  '胡椒粉', '花椒', '麻椒', '八角', '桂皮', '香叶', '丁香', '孜然', '五香粉',
  '豆瓣酱', '甜面酱', '番茄酱', '芝麻酱', '味精', '鸡精', '蜂蜜',
  '蒜末', '蒜蓉', '蒜片', '蒜', '大蒜', '姜片', '姜丝', '姜', '生姜',
  '葱花', '葱', '小葱', '大葱', '香菜', '清水', '高汤', '水',
  '淀粉', '生粉', '面粉', '芝麻', '白芝麻', '黑芝麻', '花生碎',
  '辣椒', '小米椒', '青椒', '红椒', '干辣椒'
]

/**
 * 判断食材是否为辅料/调料
 * @param {string} name 食材名
 * @returns {boolean}
 */
export function isAuxiliaryIngredient(name) {
  if (!name) return false
  return AUXILIARY_KEYWORDS.some(kw => name.includes(kw))
}

/**
 * 按主料/辅料分组
 * @param {Array<{name: string, amount: string}>} ingredients
 * @returns {{main: Array, auxiliary: Array}}
 */
export function groupIngredients(ingredients) {
  if (!Array.isArray(ingredients)) return { main: [], auxiliary: [] }
  const main = []
  const auxiliary = []
  ingredients.forEach(ing => {
    if (isAuxiliaryIngredient(ing.name)) {
      auxiliary.push(ing)
    } else {
      main.push(ing)
    }
  })
  return { main, auxiliary }
}

// ========== 步骤解析 ==========
const HEAT_PATTERNS = [
  { regex: /大火/g, label: '大火', color: '#E54D3C' },
  { regex: /中火/g, label: '中火', color: '#F08A24' },
  { regex: /小火/g, label: '小火', color: '#4CAF50' },
  { regex: /微火/g, label: '微火', color: '#9E9E9E' },
  { regex: /旺火/g, label: '旺火', color: '#E54D3C' }
]

/**
 * 从步骤文本中解析火候、时间、状态
 * @param {string} text 步骤文本
 * @returns {{heat: string|null, heatColor: string, time: string|null, status: string|null}}
 */
export function parseStepTags(text) {
  if (!text) return { heat: null, heatColor: '', time: null, status: null }

  // 火候
  let heat = null
  let heatColor = ''
  for (const p of HEAT_PATTERNS) {
    if (p.regex.test(text)) {
      heat = p.label
      heatColor = p.color
      break
    }
  }

  // 时间：匹配 "X 分钟"、"X 秒"、"X-Y 分钟"
  let time = null
  const timeMatch = text.match(/(\d+(?:-\d+)?)\s*(分钟|秒)/)
  if (timeMatch) {
    time = timeMatch[1] + timeMatch[2]
  }

  // 状态：匹配 "至xxx"，截到逗号、句号或步末
  let status = null
  const statusMatch = text.match(/至([^\s，。；,;]+)/)
  if (statusMatch && statusMatch[1].length >= 2) {
    status = '至' + statusMatch[1]
  }

  return { heat, heatColor, time, status }
}

// ========== 菜谱扁平化 ==========
/**
 * 将包含多道菜的 Recipe 列表展开为独立的 dish 条目
 * 每个 dish 条目携带 _recipeId + _dishIndex，用于导航到详情页指定菜品
 * @param {Array} recipes - Recipe 文档数组
 * @returns {Array<{_recipeId, _dishIndex, dish, name, ingredients, cookTime, difficulty, nutrition, coverImage}>}
 */
export function flattenDishes(recipes) {
  if (!Array.isArray(recipes)) return []
  const result = []
  recipes.forEach(recipe => {
    const dishes = recipe?.content?.dishes || []
    dishes.forEach((dish, dishIndex) => {
      result.push({
        _recipeId: recipe._id,
        _dishIndex: dishIndex,
        _recipe: recipe,
        dish,
        name: dish.name || '未知菜谱',
        ingredients: dish.ingredients || [],
        cookTime: dish.cookTime || 0,
        difficulty: dish.difficulty || '简单',
        nutrition: dish.nutrition || {},
        coverImage: recipe.coverImage || ''
      })
    })
  })
  return result
}
