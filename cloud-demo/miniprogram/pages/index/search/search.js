const db = require('../../../utils/db')

Page({
  data: {
    keyword: '',
    results: [],
    loading: false,
    searched: false,
    page: 1,
    pageSize: 10,
    hasMore: true
  },

  onLoad() {
    // 自动聚焦搜索框
  },

  // 输入关键词
  onInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  // 清空输入
  onClear() {
    this.setData({ keyword: '', results: [], searched: false })
  },

  // 执行搜索
  async onSearch() {
    const { keyword } = this.data
    if (!keyword.trim()) {
      wx.showToast({ title: '请输入搜索关键词', icon: 'none' })
      return
    }
    this.setData({ page: 1, hasMore: true })
    await this.doSearch(true)
  },

  // 搜索逻辑
  async doSearch(refresh = false) {
    if (this.data.loading) return
    if (!refresh && !this.data.hasMore) return

    this.setData({ loading: true })
    try {
      const page = refresh ? 1 : this.data.page
      const res = await db.searchMerchants({
        keyword: this.data.keyword,
        page,
        pageSize: this.data.pageSize
      })

      if (res.success) {
        const results = refresh ? res.data : [...this.data.results, ...res.data]
        this.setData({
          results,
          page: page + 1,
          hasMore: results.length < res.total,
          searched: true
        })
      } else {
        this.setData({ searched: true })
      }
    } catch (e) {
      console.error('搜索失败:', e)
      this.setData({ searched: true })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 点击商家
  goMerchantDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/merchant/booking-form/booking-form?merchantId=${id}`
    })
  },

  // 上拉加载更多
  onReachBottom() {
    this.doSearch(false)
  }
})
