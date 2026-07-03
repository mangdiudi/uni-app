const db = require('../../../utils/db')

Page({
  data: {
    merchantTypes: [],
    recommendMerchants: [],
    loading: true
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    this.setData({ loading: true })
    try {
      const [typesRes, merchantsRes] = await Promise.all([
        db.callFunction('getMerchantTypes'),
        db.getMerchantList({ pageSize: 3 })
      ])

      if (typesRes.success && typesRes.data) {
        this.setData({ merchantTypes: typesRes.data })
      }

      if (merchantsRes.success && merchantsRes.data) {
        this.setData({ recommendMerchants: merchantsRes.data })
      }
    } catch (e) {
      console.error('加载数据失败:', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 选择商家类型
  onSelectType(e) {
    const { id, name } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/merchant/merchant-list/merchant-list?typeId=${id}&typeName=${encodeURIComponent(name)}`
    })
  },

  // 查看商家详情
  goMerchantDetail(e) {
    const { id } = e.currentTarget.dataset
    console.log(e,'e详情')
    wx.navigateTo({
      url: `/pages/merchant/booking-form/booking-form?merchantId=${id}`
    })
  },

  // 搜索
  onSearch() {
    wx.navigateTo({
      url: '/pages/index/search/search'
    })
  }
})
