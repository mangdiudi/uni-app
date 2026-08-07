import axios from 'axios'

const api = axios.create({
  baseURL: '/ai-admin/api',
  timeout: 15000
})

// 请求拦截：注入 token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('admin_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截：统一处理
api.interceptors.response.use(
  response => response.data,
  error => {
    const msg = error.response?.data?.errMsg || error.message || '请求失败'
    return Promise.reject(new Error(msg))
  }
)

// ========== 认证 ==========
export const devLogin = (data) => api.post('/auth/dev-login', data)
export const adminLogin = (data) => api.post('/auth/admin-login', data)

// ========== 用户 ==========
export const getUserInfo = () => api.get('/user/profile')

// ========== 菜谱 ==========
export const getHotRecipes = (limit = 100) => api.get(`/recipe/hot/list?limit=${limit}`)
// v4 新增：行为热度 TOP（埋点加权分排序，仅后台使用）
export const getAdminHotRecipes = (limit = 10) => api.get(`/admin/recipes/hot?limit=${limit}`)
export const searchRecipes = (params) => api.get('/recipe/search/list', { params })
export const getRecipeDetail = (id) => api.get(`/recipe/${id}`)

// ========== 收藏 ==========
export const getFavoriteList = (params) => api.get('/favorite/list', { params })

// ========== 分类（公开） ==========
export const getCategoryList = () => api.get('/category/list')

// ========== 健康检查 ==========
export const healthCheck = () => api.get('/health')

// ========== Admin: 用户管理 ==========
export const getAdminUsers = (params) => api.get('/admin/users', { params })
export const updateAdminUser = (id, data) => api.put(`/admin/users/${id}`, data)

// ========== Admin: 菜谱管理 ==========
export const getAdminRecipes = (params) => api.get('/admin/recipes', { params })
export const createAdminRecipe = (data) => api.post('/admin/recipes', data)
export const updateAdminRecipe = (id, data) => api.put(`/admin/recipes/${id}`, data)
export const deleteAdminRecipe = (id) => api.delete(`/admin/recipes/${id}`)
export const toggleRecipeFeatured = (id) => api.patch(`/admin/recipes/${id}/featured`)
// v4 新增：单道菜操作（拆分为独立菜谱 / 单独删除）
export const splitRecipeDish = (id, dishIndex) => api.post(`/admin/recipes/${id}/dishes/${dishIndex}/split`)
export const deleteRecipeDish = (id, dishIndex) => api.delete(`/admin/recipes/${id}/dishes/${dishIndex}`)

// ========== Admin: Dashboard 统计 ==========
export const getAdminDashboard = () => api.get('/admin/dashboard')
// v4 新增：用户行为埋点统计
export const getBehaviorStats = () => api.get('/admin/behavior/stats')

// ========== Admin: 图片上传 ==========
export const uploadImage = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return api.post('/upload/general', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

// ========== Admin: 分类管理 ==========
export const getAdminCategories = () => api.get('/category/all')
export const createCategory = (data) => api.post('/category', data)
export const updateCategory = (id, data) => api.put(`/category/${id}`, data)
export const deleteCategory = (id) => api.delete(`/category/${id}`)

// ========== Admin: API 日志 ==========
export const getAdminLogs = (params) => api.get('/admin/logs', { params })
export const getAdminLogStats = () => api.get('/admin/logs/stats')

// ========== Admin: AI 模型配置 ==========
export const getAiConfigs = () => api.get('/admin/ai-configs')
export const createAiConfig = (data) => api.post('/admin/ai-configs', data)
export const updateAiConfig = (id, data) => api.put(`/admin/ai-configs/${id}`, data)
export const deleteAiConfig = (id) => api.delete(`/admin/ai-configs/${id}`)
export const testAiConfig = (id) => api.post(`/admin/ai-configs/${id}/test`)

// ========== Admin: 食材营养库 ==========
export const getAdminIngredients = (params) => api.get('/admin/ingredients', { params })
export const createAdminIngredient = (data) => api.post('/admin/ingredients', data)
export const updateAdminIngredient = (id, data) => api.put(`/admin/ingredients/${id}`, data)
export const deleteAdminIngredient = (id) => api.delete(`/admin/ingredients/${id}`)

export default api
