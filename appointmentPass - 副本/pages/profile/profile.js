const app = getApp()
const cloud = require('../../utils/cloud')

Page({
  data: {
    userInfo: null,
    isLoggedIn: false,
    stats: {
      bookingCount: 0,
      friendCount: 0,
      favoriteCount: 0
    },
    menuList: [
      { id: 1, icon: 'icon-booking', title: '我的预约', path: '/pages/booking/my-bookings/my-bookings' },
      { id: 2, icon: 'icon-coupon', title: '优惠券', path: '' },
      { id: 3, icon: 'icon-favorite', title: '收藏商家', path: '' },
      { id: 4, icon: 'icon-invite', title: '邀请好友', path: '' },
      { id: 5, icon: 'icon-feedback', title: '意见反馈', path: '' },
      { id: 6, icon: 'icon-settings', title: '设置', path: '' }
    ]
  },

  onShow() {
    const userInfo = app.globalData.userInfo
    this.setData({
      userInfo: userInfo,
      isLoggedIn: !!userInfo
    })
    if (userInfo) {
      this.loadStats()
    }
  },

  async loadStats() {
    try {
      const userInfo = app.globalData.userInfo
      const [bookings, activities, friends] = await Promise.all([
        cloud.getBookings(userInfo._id || userInfo.openid),
        cloud.getActivities(userInfo._id || userInfo.openid),
        cloud.getFriends(userInfo._id || userInfo.openid)
      ])
      this.setData({
        stats: {
          bookingCount: bookings.length,
          friendCount: friends.length,
          favoriteCount: 0
        }
      })
    } catch (err) {
      console.error('加载统计数据失败:', err)
    }
  },

  goLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  onMenuTap(e) {
    const { path, title } = e.currentTarget.dataset
    if (path) {
      wx.navigateTo({ url: path })
    } else {
      wx.showToast({ title: `${title}功能开发中`, icon: 'none' })
    }
  },

  goMerchantManage() {
    if (!this.data.isLoggedIn) {
      this.goLogin()
      return
    }
    wx.navigateTo({
      url: '/pages/merchant-manage/manage-home/manage-home'
    })
  },

  onLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearUserInfo()
          this.setData({
            userInfo: null,
            isLoggedIn: false
          })
          wx.showToast({ title: '已退出登录', icon: 'success' })
        }
      }
    })
  }
})