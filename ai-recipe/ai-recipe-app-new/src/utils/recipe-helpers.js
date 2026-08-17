/**
 * 菜谱相关工具函数
 * - 主料/辅料分组
 * - 烹饪步骤火候/时间/状态解析（含 SVG 图标映射）
 * - 跨页面共享：封面图映射 / API Origin / 卡片渐变色
 */

// ========== 共享：本地封面图映射（兼容旧数据） ==========
export const RECIPE_IMAGES = {
  '番茄炒蛋': '/static/images/more/Scrambled-eggs-with-tomatoes.jpg',
  '番茄蛋汤': '/static/images/more/Scrambled-eggs-with-tomatoes.jpg',
  '番茄汤': '/static/images/more/Scrambled-eggs-with-tomatoes.jpg',
  '凉拌番茄': '/static/images/more/Scrambled-eggs-with-tomatoes.jpg',
  '土豆炖排骨': '/static/images/more/Potato-stewed-pork-ribs.jpg',
  '西兰花炒鸡胸肉': '/static/images/more/chicken-breast-with-broccoli.jpg',
  '麻婆豆腐': '/static/images/more/Mapo-tofu.jpg',
  '土豆炖牛肉': '/static/images/more/Beef-stew-with-potatoes.jpg'
}

// ========== 分类兜底图（dishType → 通用图） ==========
const CATEGORY_FALLBACK = {
  '荤菜': 'https://s41.ax1x.com/2026/08/17/pmjQRxg.webp',
  '素菜': 'https://s41.ax1x.com/2026/08/17/pmjQ4qs.webp',
  '汤羹': 'https://s41.ax1x.com/2026/08/17/pmjQfMQ.webp',
  '凉菜': 'https://s41.ax1x.com/2026/08/17/pmjQhrj.webp'
}

/**
 * 获取 API 服务器 Origin（用于拼接相对路径的图片 URL）
 * @returns {string}
 */
export function getApiOrigin() {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://124.222.116.54'
  try { return new URL(baseUrl).origin } catch { return 'http://124.222.116.54' }
}

/**
 * 获取扁平化 dish 条目的封面图 URL
 * 优先级：coverImage > 菜名精确匹配 > 分类兜底图 > 空字符串
 * @param {{coverImage?: string, name?: string, dishType?: string}} item
 * @returns {string}
 */
export function getDishImageUrl(item) {
  if (item?.coverImage) {
    return item.coverImage.startsWith('http')
      ? item.coverImage
      : getApiOrigin() + item.coverImage
  }
  // 菜名精确匹配（本地图）
  if (RECIPE_IMAGES[item?.name]) return RECIPE_IMAGES[item.name]
  // 分类兜底图（远程 CDN）
  if (item?.dishType && CATEGORY_FALLBACK[item.dishType]) {
    return CATEGORY_FALLBACK[item.dishType]
  }
  return ''
}

// ========== 共享：无图回退渐变色 ==========
const CARD_GRADIENTS = [
  'linear-gradient(135deg, #D4AF37 0%, #E8C84E 100%)',
  'linear-gradient(135deg, #B8732E 0%, #D4924A 100%)',
  'linear-gradient(135deg, #B8961E 0%, #D4AF37 100%)',
  'linear-gradient(135deg, #8A9A5B 0%, #A8B874 100%)',
  'linear-gradient(135deg, #2D2D2D 0%, #4A4232 100%)',
  'linear-gradient(135deg, #C44A3D 0%, #D46A5D 100%)'
]

export function getCardGradient(index) {
  return CARD_GRADIENTS[index % CARD_GRADIENTS.length]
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
// icon 字段：火候标签使用的 SVG 图标（替代 emoji）
const HEAT_PATTERNS = [
  { regex: /大火/g, label: '大火', color: '#E54D3C', icon: '/static/icons/icon-flame-red.svg' },
  { regex: /中火/g, label: '中火', color: '#F08A24', icon: '/static/icons/icon-flame-orange.svg' },
  { regex: /小火/g, label: '小火', color: '#4CAF50', icon: '/static/icons/icon-flame-green.svg' },
  { regex: /微火/g, label: '微火', color: '#9E9E9E', icon: '/static/icons/icon-flame-gray.svg' },
  { regex: /旺火/g, label: '旺火', color: '#E54D3C', icon: '/static/icons/icon-flame-red.svg' }
]

/**
 * 从步骤文本中解析火候、时间、状态
 * @param {string} text 步骤文本
 * @returns {{heat: string|null, heatColor: string, heatIcon: string, time: string|null, status: string|null}}
 */
export function parseStepTags(text) {
  if (!text) return { heat: null, heatColor: '', heatIcon: '', time: null, status: null }

  // 火候
  let heat = null
  let heatColor = ''
  let heatIcon = ''
  for (const p of HEAT_PATTERNS) {
    if (p.regex.test(text)) {
      heat = p.label
      heatColor = p.color
      heatIcon = p.icon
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

  return { heat, heatColor, heatIcon, time, status }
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
        dishType: dish.dishType || '',
        flavor: dish.flavor || '',
        cuisine: dish.cuisine || '',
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
