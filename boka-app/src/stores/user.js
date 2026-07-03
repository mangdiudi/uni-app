import { defineStore } from 'pinia'

export const useUserStore = defineStore('user', {
  state: () => ({
    userInfo: null,
    token: '',
    isLoggedIn: false
  }),
  actions: {
    setUserInfo(info) {
      this.userInfo = info
      this.isLoggedIn = !!info
      if (info) {
        uni.setStorageSync('userInfo', info)
      } else {
        uni.removeStorageSync('userInfo')
      }
    },
    setToken(token) {
      this.token = token
      if (token) {
        uni.setStorageSync('token', token)
      } else {
        uni.removeStorageSync('token')
      }
    },
    login(userInfo, token) {
      this.setUserInfo(userInfo)
      this.setToken(token)
    },
    logout() {
      this.userInfo = null
      this.token = ''
      this.isLoggedIn = false
      uni.removeStorageSync('userInfo')
      uni.removeStorageSync('token')
      uni.removeTabBarBadge({ index: 2, fail: () => {} })
    }
  }
})
