const app = getApp()
const { activityTypes, merchantTypes, merchants } = require('../../utils/mock')

Page({
  data: {
    userInfo: null,
    isLoggedIn: false,
    activityTypes: activityTypes,
    merchantTypes: merchantTypes,
    hotMerchants: [],
    bannerList: [
      { id: 1, image: '/images/banner-1.png', title: '新用户专享' },
      { id: 2, image: '/images/banner-2.png', title: '限时特惠' }
    ],
    loading: true
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    const userInfo = app.globalData.userInfo
    this.setData({
      userInfo: userInfo,
      isLoggedIn: !!userInfo
    })
  },

  async loadData() {
    // 模拟加载数据
    setTimeout(() => {
      this.setData({
        hotMerchants: merchants.slice(0, 3),
        loading: false
      })
    }, 300)
  },

  // 跳转到约好友
  goFriendBooking() {
    wx.navigateTo({
      url: '/pages/friend/select-activity/select-activity'
    })
  },

  // 跳转到约商家
  goMerchantBooking() {
    wx.navigateTo({
      url: '/pages/merchant/select-type/select-type'
    })
  },

  // 跳转到商家详情
  goMerchantDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/merchant/merchant-list/merchant-list?id=${id}`
    })
  },

  // 查看全部商家
  viewAllMerchants() {
    wx.navigateTo({
      url: '/pages/merchant/select-type/select-type'
    })
  },

  // 跳转到登录页
  goLogin() {
    wx.navigateTo({
      url: '/pages/login/login'
    })
  },

  // 搜索
  onSearch() {
    wx.showToast({
      title: '搜索功能开发中',
      icon: 'none'
    })
  }
})
