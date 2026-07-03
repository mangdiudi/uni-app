const app = getApp()
const db = require('../../utils/db')

Page({
  data: {
    loading: false,
    avatarUrl: '',
    nickName: '',
    isAgreed: false
  },

  // 选择头像
  onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    this.setData({ avatarUrl })
  },

  // 输入昵称
  onNicknameInput(e) {
    this.setData({ nickName: e.detail.value })
  },

  // 勾选协议
  onAgreementChange(e) {
    this.setData({
      isAgreed: e.detail.value.length > 0
    })
  },

  // 微信一键登录
  async onWxLogin() {
    const { avatarUrl, nickName, isAgreed } = this.data

    if (!avatarUrl) {
      wx.showToast({ title: '请选择头像', icon: 'none' })
      return
    }
    if (!nickName) {
      wx.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }
    if (!isAgreed) {
      wx.showToast({ title: '请同意用户协议', icon: 'none' })
      return
    }

    this.setData({ loading: true })
    try {
      // 上传头像到云存储
      let finalAvatarUrl = avatarUrl
      if (avatarUrl && !avatarUrl.startsWith('cloud://')) {
        const uploadRes = await wx.cloud.uploadFile({
          cloudPath: `users/avatar_${Date.now()}.png`,
          filePath: avatarUrl
        })
        finalAvatarUrl = uploadRes.fileID
      }

      const userInfo = {
        nickName: nickName || '微信用户',
        avatarUrl: finalAvatarUrl || '/images/avatar-default.png'
      }

      // 保存到云数据库
      const saveRes = await db.saveUserInfo(userInfo)
      if (saveRes.success) {
        app.setUserInfo(userInfo)
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'none'
        })
      }
    } catch (err) {
      console.log('登录失败', err)
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 手机号登录
  async onPhoneLogin(e) {
    const { isAgreed } = this.data
    if (!isAgreed) {
      wx.showToast({ title: '请同意用户协议', icon: 'none' })
      return
    }

    if (!e.detail.code) {
      wx.showToast({
        title: '获取手机号失败',
        icon: 'none'
      })
      return
    }
    this.setData({ loading: true })
    try {
      // 通过云函数解密手机号
      const phoneRes = await db.getPhoneNumber(e.detail.code)
      let phoneNumber = ''
      if (phoneRes.success && phoneRes.data) {
        phoneNumber = phoneRes.data.phoneNumber
      }

      const { avatarUrl, nickName } = this.data
      const userInfo = {
        nickName: nickName || '微信用户',
        avatarUrl: avatarUrl || '/images/avatar-default.png',
        phone: phoneNumber
      }

      // 保存到云数据库
      const saveRes = await db.saveUserInfo(userInfo)
      if (saveRes.success) {
        app.setUserInfo(userInfo)
        wx.showToast({
          title: '登录成功',
          icon: 'success'
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.showToast({
          title: '登录失败，请重试',
          icon: 'none'
        })
      }
    } catch (err) {
      console.log('手机号登录失败', err)
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 商家入驻
  goMerchantEntry() {
    wx.navigateTo({
      url: '/pages/merchant/entry/entry'
    })
  }
})
