const app = getApp()
const cloud = require('../../utils/cloud')

Page({
  data: {
    loading: false
  },

  async onWxLogin() {
    this.setData({ loading: true })
    try {
      const profileRes = await wx.getUserProfile({ desc: '用于完善用户资料' })
      const userInfo = {
        nickName: profileRes.userInfo.nickName || '微信用户',
        avatarUrl: profileRes.userInfo.avatarUrl || '/images/avatar-default.png',
        gender: profileRes.userInfo.gender
      }

      const loginRes = await cloud.callFunction('login', { userInfo })

      if (loginRes.code === 0) {
        app.setUserInfo({ ...userInfo, _id: loginRes.data._id, openid: loginRes.openid })
        wx.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => { wx.navigateBack() }, 1500)
      } else {
        wx.showToast({ title: '登录失败', icon: 'none' })
      }
    } catch (err) {
      console.error('登录失败:', err)
      wx.showToast({ title: '登录取消', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  onPhoneLogin(e) {
    if (!e.detail.code) {
      wx.showToast({ title: '获取手机号失败', icon: 'none' })
      return
    }
    this.setData({ loading: true })
    try {
      const userInfo = {
        nickName: '手机号用户',
        avatarUrl: '/images/avatar-default.png',
        phone: '138****8888'
      }
      app.setUserInfo(userInfo)
      wx.showToast({ title: '登录成功', icon: 'success' })
      setTimeout(() => { wx.navigateBack() }, 1500)
    } catch (err) {
      console.error('手机号登录失败:', err)
    } finally {
      this.setData({ loading: false })
    }
  },

  goMerchantEntry() {
    wx.showToast({ title: '商家入驻功能开发中', icon: 'none' })
  }
})