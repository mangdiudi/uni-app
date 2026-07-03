const app = getApp()
const db = require('../../utils/db')

Page({
  data: {
    userInfo: null,
    isLoggedIn: false,
    merchantTypes: [],
    hotMerchants: [],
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
    this.setData({ loading: true })
    try {
      // 并行加载商家类型和热门商家
      const [typesRes, merchantsRes] = await Promise.all([
        db.callFunction('getMerchantTypes'),
        db.getMerchantList({ pageSize: 3 })
      ])

      if (typesRes.success && typesRes.data) {
        this.setData({ merchantTypes: typesRes.data })
      }

      if (merchantsRes.success) {
        this.setData({ hotMerchants: merchantsRes.data })
      }
    } catch (e) {
      console.error('加载数据失败:', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 跳转到约好友
  goFriendBooking() {
    wx.navigateTo({
      url: '/pages/friend/select-activity/select-activity'
    })
  },

  // 跳转到约商家
  goMerchantBooking(e) {
    const typeId = e.currentTarget.dataset.type
    if (typeId) {
      const type = this.data.merchantTypes.find(t => t._id === typeId)
      wx.navigateTo({
        url: `/pages/merchant/merchant-list/merchant-list?typeId=${typeId}&typeName=${encodeURIComponent(type ? type.name : '全部')}`
      })
    } else {
      wx.navigateTo({
        url: '/pages/merchant/select-type/select-type'
      })
    }
  },

  // 跳转到商家详情
  goMerchantDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/merchant/booking-form/booking-form?merchantId=${id}`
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
    wx.navigateTo({
      url: '/pages/index/search/search'
    })
  },

  // 图标加载失败，回退到文字图标
  onIconError(e) {
    console.log(e,'eee加载')
    const index = e.currentTarget.dataset.index
    this.setData({
      [`merchantTypes[${index}].iconPath`]: ''
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadData()
    wx.stopPullDownRefresh()
  }
})
