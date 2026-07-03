const { bookings } = require('../../../utils/mock')

Page({
  data: {
    booking: null,
    status: 'pending'
  },

  onLoad(options) {
    const id = options.id
    // 查找预约记录
    const booking = bookings.find(b => b.id === id) || bookings[0]
    this.setData({
      booking,
      status: booking.status
    })
  },

  // 确认预约
  onConfirm() {
    wx.showModal({
      title: '确认预约',
      content: '确定要确认这个预约吗？确认后将通知用户。',
      success: (res) => {
        if (res.confirm) {
          this.setData({ status: 'confirmed' })
          wx.showToast({
            title: '已确认',
            icon: 'success'
          })
        }
      }
    })
  },

  // 拒绝预约
  onReject() {
    wx.showModal({
      title: '拒绝预约',
      content: '确定要拒绝这个预约吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (res.confirm) {
          this.setData({ status: 'cancelled' })
          wx.showToast({
            title: '已拒绝',
            icon: 'none'
          })
        }
      }
    })
  },

  // 联系用户
  onCallUser() {
    wx.makePhoneCall({
      phoneNumber: '138****8888',
      fail: () => {
        wx.showToast({
          title: '拨打失败',
          icon: 'none'
        })
      }
    })
  },

  // 返回列表
  goBack() {
    wx.navigateBack()
  }
})
