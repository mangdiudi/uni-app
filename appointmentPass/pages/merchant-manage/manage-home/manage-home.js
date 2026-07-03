const { bookings } = require('../../../utils/mock')

Page({
  data: {
    stats: {
      todayTotal: 12,
      pending: 5,
      confirmed: 4,
      completed: 3
    },
    todayBookings: [],
    loading: true
  },

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    // 模拟加载数据
    setTimeout(() => {
      this.setData({
        todayBookings: bookings.slice(0, 3),
        loading: false
      })
    }, 300)
  },

  // 快捷操作
  goBookingList() {
    wx.navigateTo({
      url: '/pages/merchant-manage/booking-list/booking-list'
    })
  },

  goBookingConfirm() {
    wx.navigateTo({
      url: '/pages/merchant-manage/booking-confirm/booking-confirm'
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
  }
})
