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

  onShow() {
    this.loadData()
  },

  loadData() {
    // 模拟加载数据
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

  // 查看详情
  viewDetail(e) {
    const { id, type } = e.currentTarget.dataset
    // 根据类型跳转不同页面
    if (type === 'friend') {
      wx.showToast({
        title: '好友活动详情开发中',
        icon: 'none'
      })
    } else {
      wx.navigateTo({
        url: `/pages/merchant/booking-pending/booking-pending?bookingId=${id}`
      })
    }
  },

  // 取消预约
  onCancelBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '取消预约',
      content: '确定要取消这个预约吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({
            title: '已取消',
            icon: 'success'
          })
          this.loadData()
        }
      }
    })
  },

  // 再次预约
  onRebook(e) {
    const { type, merchantId } = e.currentTarget.dataset
    if (type === 'friend') {
      wx.navigateTo({
        url: '/pages/friend/select-activity/select-activity'
      })
    } else {
      wx.navigateTo({
        url: `/pages/merchant/booking-form/booking-form?merchantId=${merchantId}`
      })
    }
  }
})
