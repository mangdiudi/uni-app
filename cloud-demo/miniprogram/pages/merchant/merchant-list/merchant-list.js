const db = require('../../../utils/db')

Page({
  data: {
    typeName: '',
    typeId: '',
    merchants: [],
    sortType: 'recommend',
    sortOptions: [
      { value: 'recommend', label: '智能推荐' },
      { value: 'distance', label: '距离最近' },
      { value: 'rating', label: '评分最高' },
      { value: 'price', label: '价格最低' }
    ],
    page: 1,
    pageSize: 10,
    total: 0,
    loading: false,
    hasMore: true
  },

  onLoad(options) {
    const typeName = decodeURIComponent(options.typeName || '全部商家')
    const typeId = options.typeId || ''
    this.setData({
      typeName,
      typeId
    })
    this.loadMerchants(true)
  },

  async loadMerchants(refresh = false) {
    if (this.data.loading) return
    if (!refresh && !this.data.hasMore) return

    this.setData({ loading: true })

    try {
      const page = refresh ? 1 : this.data.page
      const res = await db.getMerchantList({
        typeId: this.data.typeId,
        page,
        pageSize: this.data.pageSize
      })

      if (res.success) {
        const merchants = refresh ? res.data : [...this.data.merchants, ...res.data]
        this.setData({
          merchants,
          total: res.total,
          page: page + 1,
          hasMore: merchants.length < res.total,
          loading: false
        })
      } else {
        this.setData({ loading: false })
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
      }
    } catch (e) {
      console.error('加载商家列表失败:', e)
      this.setData({ loading: false })
    }
  },

  // 切换排序
  onSortChange(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ sortType: value })
    this.loadMerchants(true)
  },

  // 进入商家详情/预约
  goBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/merchant/booking-form/booking-form?merchantId=${id}`
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadMerchants(true)
    wx.stopPullDownRefresh()
  },

  // 上拉加载更多
  onReachBottom() {
    this.loadMerchants(false)
  }
})
