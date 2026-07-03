const db = require('../../../utils/db')

Page({
  data: {
    statusFilter: 'all',
    statusOptions: [
      { value: 'all', label: '全部' },
      { value: 'pending', label: '待确认' },
      { value: 'confirmed', label: '已确认' },
      { value: 'completed', label: '已完成' },
      { value: 'cancelled', label: '已取消' }
    ],
    bookings: [],
    loading: false,
    page: 1,
    pageSize: 10,
    total: 0,
    hasMore: true
  },

  onLoad(options) {
    if (options.status) {
      this.setData({ statusFilter: options.status })
    }
    this.loadBookings(true)
  },

  async loadBookings(refresh = false) {
    if (this.data.loading) return
    if (!refresh && !this.data.hasMore) return

    this.setData({ loading: true })

    try {
      const page = refresh ? 1 : this.data.page
      const res = await db.getMerchantBookings({
        status: this.data.statusFilter,
        page,
        pageSize: this.data.pageSize
      })

      if (res.success) {
        const bookings = refresh ? res.data : [...this.data.bookings, ...res.data]
        this.setData({
          bookings,
          total: res.total,
          page: page + 1,
          hasMore: bookings.length < res.total,
          loading: false
        })
      } else {
        this.setData({ loading: false })
      }
    } catch (e) {
      console.error('加载预约列表失败:', e)
      this.setData({ loading: false })
    }
  },

  // 切换筛选
  onFilterChange(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ statusFilter: value })
    this.loadBookings(true)
  },

  // 确认预约
  async onConfirmBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '确认预约',
      content: '确定要确认这个预约吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '确认中...' })
          const result = await db.updateBookingStatus(id, 'confirmed')
          wx.hideLoading()

          if (result.success) {
            wx.showToast({ title: '已确认', icon: 'success' })
            this.loadBookings(true)
          } else {
            wx.showToast({ title: '确认失败', icon: 'none' })
          }
        }
      }
    })
  },

  // 拒绝预约
  async onRejectBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '拒绝预约',
      content: '确定要拒绝这个预约吗？',
      confirmColor: '#FF6B6B',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          const result = await db.updateBookingStatus(id, 'cancelled')
          wx.hideLoading()

          if (result.success) {
            wx.showToast({ title: '已拒绝', icon: 'none' })
            this.loadBookings(true)
          } else {
            wx.showToast({ title: '操作失败', icon: 'none' })
          }
        }
      }
    })
  },

  // 查看详情
  viewDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/merchant-manage/booking-confirm/booking-confirm?id=${id}`
    })
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadBookings(true)
    wx.stopPullDownRefresh()
  },

  // 上拉加载更多
  onReachBottom() {
    this.loadBookings(false)
  }
})
