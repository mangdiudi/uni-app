/**
 * HTTP 请求封装 - AI 智能菜谱小程序
 * 对齐后端 Express 路由，统一 { success, errMsg, data } 格式
 */

// 根据平台自动设置 BASE_URL
// H5: 空字符串，通过 vite proxy 转发
// 小程序: 从环境变量读取后端地址
let BASE_URL = ''
// #ifdef MP-WEIXIN
BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'
// #endif

const getToken = () => uni.getStorageSync('token') || ''

const request = (options) => {
  return new Promise((resolve, reject) => {
    const token = getToken()
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data,
      timeout: options.timeout || 60000,
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.header || {})
      },
      success(res) {
        if (res.statusCode === 401) {
          uni.removeStorageSync('token')
          uni.removeStorageSync('userInfo')
          uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
          setTimeout(() => uni.reLaunch({ url: '/pages/login/login' }), 1500)
          reject(new Error('未授权'))
          return
        }
        const data = res.data
        if (data && data.success === false) {
          reject(new Error(data.errMsg || '请求失败'))
          return
        }
        resolve(data)
      },
      fail(err) {
        console.error('请求失败:', err)
        reject(err)
      }
    })
  })
}

// ========== 认证相关 ==========
export const wxLogin = (code, profile = {}) => request({ url: '/api/auth/wx-login', method: 'POST', data: { code, ...profile } })
export const devLogin = (data = {}) => request({ url: '/api/auth/dev-login', method: 'POST', data })
export const updateProfile = (data) => request({ url: '/api/auth/profile', method: 'PUT', data })

// ========== 用户相关 ==========
export const getUserInfo = () => request({ url: '/api/user/profile' })
export const getHealthProfile = () => request({ url: '/api/user/health-profile' })
export const updateHealthProfile = (data) => request({ url: '/api/user/health-profile', method: 'PUT', data })
export const dailyCheckin = () => request({ url: '/api/user/checkin', method: 'POST' })
// v5 新增：AI 口味画像（“AI 眼中的你”）
export const getTasteProfile = () => request({ url: '/api/user/taste-profile' })

// ========== 菜谱相关 ==========
export const generateRecipe = (data) => request({ url: '/api/recipe/generate', method: 'POST', data, timeout: 120000 })
export const suggestDishes = (data) => request({ url: '/api/recipe/suggest-dishes', method: 'POST', data, timeout: 60000 })
export const generateSelected = (data) => request({ url: '/api/recipe/generate-selected', method: 'POST', data, timeout: 120000 })
export const calculateNutrition = (data) => request({ url: '/api/recipe/calculate-nutrition', method: 'POST', data })

// ========== 食材图片识别 ==========
export const recognizeIngredients = (filePath) => {
  return new Promise((resolve, reject) => {
    const token = getToken()
    uni.uploadFile({
      url: BASE_URL + '/api/recipe/recognize',
      filePath,
      name: 'file',
      timeout: 120000,
      header: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      success(res) {
        const data = JSON.parse(res.data)
        if (data.success) {
          resolve(data)
        } else {
          reject(new Error(data.errMsg || '识别失败'))
        }
      },
      fail(err) {
        reject(err)
      }
    })
  })
}
export const getRecipeDetail = (id) => request({ url: `/api/recipe/${id}` })
// v3 新增：我的生成历史（后端纯增量接口）
export const getMyHistory = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/recipe/my-history?${query}` })
}
export const searchRecipes = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/recipe/search/list?${query}` })
}
export const getHotRecipes = (limit = 10) => request({ url: `/api/recipe/hot/list?limit=${limit}` })
// v4 新增：个性化推荐（后端纯增量接口，未登录自动退化为热门+探索位）
export const getRecommendRecipes = (limit = 12) => request({ url: `/api/recipe/recommend?limit=${limit}` })
// v5 新增：意图灵感（池优先，零 AI 成本；exclude 用于换一批）
export const getIntentRecipes = (data) => request({ url: '/api/recipe/intent', method: 'POST', data })

// ========== 行为埋点（v4 新增，失败静默，不阻塞 UI） ==========
export const reportBehavior = (data) => request({ url: '/api/behavior/report', method: 'POST', data, timeout: 5000 }).catch(() => {})

// ========== 用餐计划（v6：单天计划，每餐数组，可加菜/换菜/删菜，近3天防重） ==========
export const getWeekPlan = () => request({ url: '/api/plan/current' })
export const generateWeekPlan = () => request({ url: '/api/plan/generate', method: 'POST', data: {}, timeout: 120000 })
// 换一道：替换某餐第 index 道
export const swapWeekPlanDish = (date, meal, index) => request({ url: '/api/plan/swap', method: 'POST', data: { date, meal, index } })
// 手动指定：index 为 null 时追加（加一道），否则替换该位置
export const setPlanManualDish = (date, meal, name, index = null) => request({ url: '/api/plan/manual-set', method: 'POST', data: { date, meal, name, index } })
// 删除某餐第 index 道菜
export const removePlanDish = (date, meal, index) => request({ url: '/api/plan/remove', method: 'POST', data: { date, meal, index } })
// 手动指定输入联想（防抖调用）
export const searchPlanDish = (name) => request({ url: `/api/plan/search-dish?name=${encodeURIComponent(name)}` })

// ========== 分类相关 ==========
export const getCategoryList = () => request({ url: '/api/category/list' })

// ========== 收藏相关 ==========
export const toggleFavorite = (recipeId, dishIndex = 0) => request({ url: '/api/favorite/toggle', method: 'POST', data: { recipeId, dishIndex } })
export const getFavoriteList = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/favorite/list?${query}` })
}
export const checkFavorite = (recipeId, dishIndex = 0) => request({ url: `/api/favorite/check/${recipeId}?dishIndex=${dishIndex}` })

// ========== 文件上传 ==========
export const uploadFile = (filePath, formData = {}) => {
  return new Promise((resolve, reject) => {
    const token = getToken()
    uni.uploadFile({
      url: BASE_URL + '/api/upload/general',
      filePath,
      name: 'file',
      header: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      formData,
      success(res) {
        const data = JSON.parse(res.data)
        if (data.success) {
          resolve(data)
        } else {
          reject(new Error(data.errMsg || '上传失败'))
        }
      },
      fail(err) {
        reject(err)
      }
    })
  })
}

// ========== 工具函数 ==========
const buildQuery = (params) => {
  if (!params) return ''
  return Object.keys(params)
    .filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&')
}
