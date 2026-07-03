const cloud = require('../../../utils/cloud')

Page({
  data: {
    typeName: '',
    merchants: [],
    sortType: 'recommend',
    sortOptions: [
      { value: 'recommend', label: '智能推荐' },
      { value: 'distance', label: '距离最近' },
      { value: 'rating', label: '评分最高' },
      { value: 'price', label: '价格最低' }
    ]
  },

  onLoad(options) {
    const typeName = decodeURIComponent(options.typeName || '全部商家')
    this.setData({ typeName })
    this.loadMerchants(typeName)
  },

  async loadMerchants(typeName, sortType = 'recommend') {
    try {
      const list = await cloud.getMerchants(typeName === '全部商家' ? '' : typeName, sortType)
      this.setData({ merchants: list })
    } catch (err) {
      console.error('加载商家列表失败:', err)
    }
  },

  onSortChange(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ sortType: value })
    this.loadMerchants(this.data.typeName, value)
  },

  goBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/merchant/booking-form/booking-form?merchantId=${id}`
    })
  }
})