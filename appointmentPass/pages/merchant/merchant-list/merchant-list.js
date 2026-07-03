const { merchants } = require('../../../utils/mock')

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
    this.setData({
      typeName,
      merchants: merchants
    })
  },

  // 切换排序
  onSortChange(e) {
    const { value } = e.currentTarget.dataset
    this.setData({
      sortType: value
    })
    // 模拟排序
    this.sortMerchants(value)
  },

  sortMerchants(type) {
    let sorted = [...merchants]
    switch (type) {
      case 'distance':
        sorted.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance))
        break
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating)
        break
      case 'price':
        sorted.sort((a, b) => {
          const priceA = parseInt(a.price.replace(/[^0-9]/g, ''))
          const priceB = parseInt(b.price.replace(/[^0-9]/g, ''))
          return priceA - priceB
        })
        break
      default:
        // 推荐排序
        sorted.sort((a, b) => b.rating * b.reviewCount - a.rating * a.reviewCount)
    }
    this.setData({ merchants: sorted })
  },

  // 进入商家详情/预约
  goBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/merchant/booking-form/booking-form?merchantId=${id}`
    })
  }
})
