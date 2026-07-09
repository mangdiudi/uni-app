/**
 * 路由守卫工具函数
 */

/**
 * 检查是否已登录，未登录自动跳转到登录页
 * @returns {boolean} 是否已登录
 */
export const checkLogin = () => {
  const token = uni.getStorageSync('token')
  if (!token) {
    uni.navigateTo({ url: '/pages/login/login' })
    return false
  }
  return true
}
