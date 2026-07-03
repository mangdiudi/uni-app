const app = getApp()
const db = require('../../utils/db')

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
      // 获取用户预约数量
      const res = await db.getUserBookings({ pageSize: 100 })
      if (res.success) {
        this.setData({
          'stats.bookingCount': res.total
        })
      }
    } catch (e) {
      console.error('加载统计数据失败:', e)
    }
  },

  // 跳转到登录页
  goLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  },

  // 菜单点击
  onMenuTap(e) {
    const { path, title } = e.currentTarget.dataset
    if (path) {
      // 我的预约是tabBar页面，需要使用switchTab
      if (path === '/pages/booking/my-bookings/my-bookings') {
        wx.switchTab({ url: path })
      } else {
        wx.navigateTo({ url: path })
      }
    } else {
      wx.showToast({
        title: `${title}功能开发中`,
        icon: 'none'
      })
    }
  },

  // 商家端入口
  goMerchantManage() {
    if (!this.data.isLoggedIn) {
      this.goLogin()
      return
    }
    wx.navigateTo({
      url: '/pages/merchant-manage/manage-home/manage-home'
    })
  },

  // 退出登录
  onLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          app.clearUserInfo()
          this.setData({
            userInfo: null,
            isLoggedIn: false,
            stats: {
              bookingCount: 0,
              friendCount: 0,
              favoriteCount: 0
            }
          })
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          })
        }
      }
    })
  }
})
