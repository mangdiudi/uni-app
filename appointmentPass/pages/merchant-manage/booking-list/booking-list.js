const { bookings } = require('../../../utils/mock')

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
    filteredBookings: []
  },

  onLoad() {
    this.setData({
      bookings: bookings,
      filteredBookings: bookings
    })
  },

  // 切换筛选
  onFilterChange(e) {
    const { value } = e.currentTarget.dataset
    let filtered = this.data.bookings

    if (value !== 'all') {
      filtered = filtered.filter(b => b.status === value)
    }

    this.setData({
      statusFilter: value,
      filteredBookings: filtered
    })
  },

  // 确认预约
  onConfirmBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '确认预约',
      content: '确定要确认这个预约吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({
            title: '已确认',
            icon: 'success'
          })
          this.loadData()
        }
      }
    })
  },

  // 拒绝预约
  onRejectBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '拒绝预约',
      content: '确定要拒绝这个预约吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({
            title: '已拒绝',
            icon: 'none'
          })
          this.loadData()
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

  loadData() {
    // 模拟重新加载数据
    const filtered = this.data.statusFilter === 'all'
      ? bookings
      : bookings.filter(b => b.status === this.data.statusFilter)

    this.setData({
      bookings: bookings,
      filteredBookings: filtered
    })
  }
})
