App({
  onLaunch() {
    try {
      wx.cloud.init({
        env: wx.cloud.DYNAMIC_CURRENT_ENV
      })
    } catch (e) {
      console.log('云环境初始化失败，部分功能暂不可用', e)
    }

    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo) {
      this.globalData.userInfo = userInfo
      this.globalData.isLoggedIn = true
      // 登录后检查未读消息数
      this.updateUnreadBadge()
    }
  },

  onShow() {
    // 每次显示时刷新未读消息数
    if (this.globalData.isLoggedIn) {
      this.updateUnreadBadge()
    }
  },

  globalData: {
    userInfo: null,
    isLoggedIn: false
  },

  // 检查是否已登录
  checkLogin() {
    return !!this.globalData.userInfo
  },

  // 保存用户信息
  setUserInfo(userInfo) {
    this.globalData.userInfo = userInfo
    this.globalData.isLoggedIn = true
    wx.setStorageSync('userInfo', userInfo)
    // 登录后检查未读消息数
    this.updateUnreadBadge()
  },

  // 清除用户信息
  clearUserInfo() {
    this.globalData.userInfo = null
    this.globalData.isLoggedIn = false
    wx.removeStorageSync('userInfo')
    // 清除角标
    wx.removeTabBarBadge({ index: 2 })
  },

  // 更新未读消息角标
  async updateUnreadBadge() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'quickstartFunctions',
        data: { type: 'getUnreadMessageCount' }
      })
      if (res.result && res.result.success) {
        const count = res.result.data.count
        if (count > 0) {
          wx.setTabBarBadge({
            index: 2, // 消息Tab的索引
            text: count > 99 ? '99+' : String(count)
          })
        } else {
          wx.removeTabBarBadge({ index: 2 })
        }
      }
    } catch (e) {
      console.error('获取未读消息数失败:', e)
    }
  }
})
