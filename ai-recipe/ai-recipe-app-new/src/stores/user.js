import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { devLogin, wxLogin, getUserInfo, updateProfile, dailyCheckin } from '../utils/request'

export const useUserStore = defineStore('user', () => {
  // ========== State ==========
  const token = ref(uni.getStorageSync('token') || '')
  const userInfo = ref(JSON.parse(uni.getStorageSync('userInfo') || 'null'))

  // ========== Getters ==========
  const isLoggedIn = computed(() => !!token.value)
  const freeCount = computed(() => userInfo.value?.freeCount ?? 0)
  const isVip = computed(() => (userInfo.value?.vipLevel ?? 0) > 0)

  // ========== Actions ==========

  /**
   * 微信一键登录
   * 尝试 uni.login() 获取 code（3秒超时），失败则静默降级为 dev-login
   * @param {object} profile 可选 { nickName, avatarUrl }，登录页授权时传入
   */
  const loginWithWx = async (profile = {}) => {
    let code = null

    // 尝试获取微信 code，3 秒超时
    try {
      const loginRes = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('timeout')), 3000)
        uni.login({
          provider: 'weixin',
          success: (res) => { clearTimeout(timer); resolve(res) },
          fail: (err) => { clearTimeout(timer); reject(err) }
        })
      })
      code = loginRes.code
    } catch (err) {
      console.log('[登录] uni.login 未成功，静默降级为 dev-login')
    }

    let res
    if (code) {
      // 拿到微信 code，走 wx-login（携带登录页授权的头像/昵称）
      res = await wxLogin(code, profile)
    } else {
      // 降级：走 dev-login（保留昵称）
      res = await devLogin({ nickName: profile.nickName || '微信用户', avatarUrl: profile.avatarUrl || '' })
    }

    setToken(res.data.token)
    setUserInfo(res.data.userInfo)
    return res.data
  }

  /**
   * 开发环境登录
   */
  const loginDev = async (nickName) => {
    const res = await devLogin({ nickName })
    setToken(res.data.token)
    setUserInfo(res.data.userInfo)
    return res.data
  }

  /**
   * 从服务器刷新用户信息
   */
  const refreshUserInfo = async () => {
    if (!token.value) return
    try {
      const res = await getUserInfo()
      setUserInfo(res.data)
    } catch (err) {
      console.error('刷新用户信息失败:', err)
    }
  }

  /**
   * 更新用户资料
   */
  const updateUserProfile = async (data) => {
    const res = await updateProfile(data)
    setUserInfo(res.data)
    return res.data
  }

  /**
   * 每日签到
   */
  const checkin = async () => {
    const res = await dailyCheckin()
    if (userInfo.value) {
      userInfo.value.freeCount = res.data.freeCount
      uni.setStorageSync('userInfo', JSON.stringify(userInfo.value))
    }
    return res.data
  }

  /**
   * 退出登录
   */
  const logout = () => {
    token.value = ''
    userInfo.value = null
    uni.removeStorageSync('token')
    uni.removeStorageSync('userInfo')
  }

  // ========== 内部方法 ==========
  const setToken = (t) => {
    token.value = t
    uni.setStorageSync('token', t)
  }

  const setUserInfo = (info) => {
    userInfo.value = info
    uni.setStorageSync('userInfo', JSON.stringify(info))
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    freeCount,
    isVip,
    loginWithWx,
    loginDev,
    refreshUserInfo,
    updateUserProfile,
    checkin,
    logout,
    setToken,
    setUserInfo
  }
})
