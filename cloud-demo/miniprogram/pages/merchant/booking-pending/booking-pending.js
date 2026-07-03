const db = require('../../../utils/db')

Page({
  data: {
    booking: null,
    bookingId: '',
    status: 'pending',
    loading: true
  },

  onLoad(options) {
    const bookingId = options.bookingId
    if (bookingId) {
      this.setData({ bookingId })
      this.loadBookingDetail(bookingId)
    } else {
      // 兼容旧的参数传递方式
      this.setData({
        booking: {
          merchantName: options.merchantName || '',
          serviceName: options.serviceName || '',
          servicePrice: options.servicePrice || 0,
          staffName: options.staffName || '',
          date: options.date || '',
          time: options.time || '',
          phone: options.phone || '',
          remark: options.remark || ''
        },
        status: 'pending',
        loading: false
      })
    }
  },

  async loadBookingDetail(bookingId) {
    this.setData({ loading: true })
    try {
      // 通过云函数获取预约详情
      const res = await db.callFunction('getBookingDetail', { bookingId })
      if (res.success) {
        this.setData({
          booking: res.data,
          status: res.data.status,
          loading: false
        })
      } else {
        this.setData({ loading: false })
        wx.showToast({ title: '加载失败', icon: 'none' })
      }
    } catch (e) {
      console.error('加载预约详情失败:', e)
      this.setData({ loading: false })
    }
  },

  // 联系商家
  onCallMerchant() {
    if (this.data.booking && this.data.booking.phone) {
      wx.makePhoneCall({
        phoneNumber: this.data.booking.phone,
        fail: () => {
          wx.showToast({ title: '拨打失败', icon: 'none' })
        }
      })
    }
  },

  // 取消预约
  async onCancelBooking() {
    wx.showModal({
      title: '提示',
      content: '确定要取消预约吗？',
      confirmColor: '#FF6B6B',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '取消中...' })
          const result = await db.updateBookingStatus(this.data.bookingId, 'cancelled')
          wx.hideLoading()

          if (result.success) {
            this.setData({ status: 'cancelled' })
            wx.showToast({ title: '已取消', icon: 'success' })
          } else {
            wx.showToast({ title: '取消失败', icon: 'none' })
          }
        }
      }
    })
  },

  // 返回首页
  goHome() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 查看预约
  viewBooking() {
    wx.switchTab({
      url: '/pages/booking/my-bookings/my-bookings'
    })
  }
})
