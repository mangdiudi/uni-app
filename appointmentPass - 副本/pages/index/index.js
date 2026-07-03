const app = getApp()
const cloud = require('../../utils/cloud')

Page({
  data: {
    userInfo: null,
    isLoggedIn: false,
    activityTypes: [],
    merchantTypes: [],
    hotMerchants: [],
    bannerList: [
      { id: 1, image: '/images/banner-1.png', title: '新用户专享' },
      { id: 2, image: '/images/banner-2.png', title: '限时特惠' }
    ],
    loading: true
  },

  onShow() {
    const userInfo = app.globalData.userInfo
    this.setData({
      userInfo: userInfo,
      isLoggedIn: !!userInfo
    })
    this.loadData()
  },

  async loadData() {
    try {
      const [activityTypes, merchantTypes, hotMerchants] = await Promise.all([
        cloud.getActivityTypes(),
        cloud.getMerchantTypes(),
        cloud.getHotMerchants(3)
      ])
      this.setData({
        activityTypes: activityTypes.length ? activityTypes : [],
        merchantTypes: merchantTypes.length ? merchantTypes : [],
        hotMerchants,
        loading: false
      })
    } catch (err) {
      console.error('首页数据加载失败:', err)
      wx.showToast({ title: '数据加载失败', icon: 'none' })
      this.setData({ loading: false })
    }
  },

  goFriendBooking() {
    wx.navigateTo({
      url: '/pages/friend/select-activity/select-activity'
    })
  },

  goMerchantBooking() {
    wx.navigateTo({
      url: '/pages/merchant/select-type/select-type'
    })
  },

  goMerchantDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/merchant/booking-form/booking-form?merchantId=${id}`
    })
  },

  viewAllMerchants() {
    wx.navigateTo({
      url: '/pages/merchant/select-type/select-type'
    })
  },

  goLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  },

  onSearch() {
    wx.showToast({
      title: '搜索功能开发中',
      icon: 'none'
    })
  }
})