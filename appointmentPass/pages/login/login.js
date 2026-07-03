const app = getApp()

Page({
  data: {
    loading: false
  },

  // 微信一键登录
  async onWxLogin() {
    this.setData({ loading: true })
    try {
      // 获取用户信息
      const res = await wx.getUserProfile({
        desc: '用于完善用户资料'
      })
      // 模拟登录成功
      const userInfo = {
        nickName: res.userInfo.nickName || '微信用户',
        avatarUrl: res.userInfo.avatarUrl || '/images/avatar-default.png',
        gender: res.userInfo.gender
      }
      app.setUserInfo(userInfo)
      wx.showToast({
        title: '登录成功',
        icon: 'success'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    } catch (err) {
      console.log('登录取消', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 手机号登录
  async onPhoneLogin(e) {
    if (!e.detail.code) {
      wx.showToast({
        title: '获取手机号失败',
        icon: 'none'
      })
      return
    }
    this.setData({ loading: true })
    try {
      // 模拟手机号登录
      const userInfo = {
        nickName: '手机号用户',
        avatarUrl: '/images/avatar-default.png',
        phone: '138****8888'
      }
      app.setUserInfo(userInfo)
      wx.showToast({
        title: '登录成功',
        icon: 'success'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    } catch (err) {
      console.log('手机号登录失败', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 商家入驻
  goMerchantEntry() {
    wx.showToast({
      title: '商家入驻功能开发中',
      icon: 'none'
    })
  }
})
