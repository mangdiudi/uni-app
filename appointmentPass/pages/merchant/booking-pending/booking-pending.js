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
      merchantName: options.merchantName || '',
      serviceName: options.serviceName || '',
      servicePrice: options.servicePrice || 0,
      staffName: options.staffName || '',
      date: options.date || '',
      time: options.time || '',
      phone: options.phone || '',
      remark: options.remark || '',
      bookingId: 'BK' + Date.now()
    })
  },

  // 模拟商家确认（测试用）
  onSimulateConfirm() {
    wx.showModal({
      title: '模拟确认',
      content: '是否模拟商家确认预约？（测试功能）',
      success: (res) => {
        if (res.confirm) {
          this.setData({ status: 'confirmed' })
          wx.showToast({
            title: '预约已确认',
            icon: 'success'
          })
        }
      }
    })
  },

  // 联系商家
  onCallMerchant() {
    wx.makePhoneCall({
      phoneNumber: '010-12345678',
      fail: () => {
        wx.showToast({
          title: '拨打失败',
          icon: 'none'
        })
      }
    })
  },

  // 取消预约
  onCancelBooking() {
    wx.showModal({
      title: '提示',
      content: '确定要取消预约吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({
            title: '预约已取消',
            icon: 'success'
          })
          setTimeout(() => {
            wx.navigateBack()
          }, 1500)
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
