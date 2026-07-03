const cloud = require('../../../utils/cloud')

Page({
  data: {
    merchantName: '',
    serviceName: '',
    servicePrice: 0,
    staffName: '',
    date: '',
    time: '',
    phone: '',
    remark: '',
    bookingId: '',
    status: 'pending'
  },

  onLoad(options) {
    this.setData({
      merchantName: decodeURIComponent(options.merchantName || ''),
      serviceName: decodeURIComponent(options.serviceName || ''),
      servicePrice: options.servicePrice || 0,
      staffName: decodeURIComponent(options.staffName || ''),
      date: options.date || '',
      time: options.time || '',
      phone: options.phone || '',
      remark: decodeURIComponent(options.remark || ''),
      bookingId: options.bookingId || ('BK' + Date.now())
    })
  },

  onSimulateConfirm() {
    wx.showModal({
      title: '模拟确认',
      content: '是否模拟商家确认预约？（测试功能）',
      success: (res) => {
        if (res.confirm) {
          this.setData({ status: 'confirmed' })
          wx.showToast({ title: '预约已确认', icon: 'success' })
        }
      }
    })
  },

  onCallMerchant() {
    wx.makePhoneCall({
      phoneNumber: '010-12345678',
      fail: () => {
        wx.showToast({ title: '拨打失败', icon: 'none' })
      }
    })
  },

  async onCancelBooking() {
    wx.showModal({
      title: '提示',
      content: '确定要取消预约吗？',
      confirmColor: '#FF6B6B',
      success: async (res) => {
        if (res.confirm) {
          try {
            await cloud.cancelBooking(this.data.bookingId)
          } catch (err) {
            console.error('取消预约失败:', err)
          }
          wx.showToast({ title: '预约已取消', icon: 'success' })
          setTimeout(() => { wx.navigateBack() }, 1500)
        }
      }
    })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  },

  viewBooking() {
    wx.switchTab({ url: '/pages/booking/my-bookings/my-bookings' })
  }
})