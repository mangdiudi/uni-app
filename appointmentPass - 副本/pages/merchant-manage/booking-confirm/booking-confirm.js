const cloud = require('../../../utils/cloud')

Page({
  data: {
    booking: null,
    status: 'pending'
  },

  async onLoad(options) {
    const id = options.id
    if (!id) return

    try {
      const db = wx.cloud.database()
      const res = await db.collection('bookings').doc(id).get()
      if (res.data) {
        this.setData({ booking: res.data, status: res.data.status })
      }
    } catch (err) {
      console.error('加载预约详情失败:', err)
    }
  },

  async onConfirm() {
    wx.showModal({
      title: '确认预约',
      content: '确定要确认这个预约吗？确认后将通知用户。',
      success: async (res) => {
        if (res.confirm) {
          try {
            await cloud.updateBookingStatus(this.data.booking._id, 'confirmed')
          } catch (e) {}
          this.setData({ status: 'confirmed' })
          wx.showToast({ title: '已确认', icon: 'success' })
        }
      }
    })
  },

  async onReject() {
    wx.showModal({
      title: '拒绝预约',
      content: '确定要拒绝这个预约吗？',
      confirmColor: '#FF6B6B',
      success: async (res) => {
        if (res.confirm) {
          try {
            await cloud.updateBookingStatus(this.data.booking._id, 'cancelled')
          } catch (e) {}
          this.setData({ status: 'cancelled' })
          wx.showToast({ title: '已拒绝', icon: 'none' })
        }
      }
    })
  },

  onCallUser() {
    wx.makePhoneCall({
      phoneNumber: '138****8888',
      fail: () => {
        wx.showToast({ title: '拨打失败', icon: 'none' })
      }
    })
  },

  goBack() {
    wx.navigateBack()
  }
})