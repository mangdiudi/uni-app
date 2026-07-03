const cloud = require('../../../utils/cloud')

Page({
  data: {
    stats: {
      todayTotal: 0,
      pending: 0,
      confirmed: 0,
      completed: 0
    },
    todayBookings: [],
    loading: true
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    try {
      const all = await cloud.getAllMerchantBookings()
      const pending = all.filter(b => b.status === 'pending')
      const confirmed = all.filter(b => b.status === 'confirmed')
      const completed = all.filter(b => b.status === 'completed')

      const today = all.filter(b => {
        const todayStr = new Date().toISOString().slice(0, 10)
        return (b.date || '').includes(todayStr)
      })

      this.setData({
        stats: {
          todayTotal: today.length,
          pending: pending.length,
          confirmed: confirmed.length,
          completed: completed.length
        },
        todayBookings: all.slice(0, 10),
        loading: false
      })
    } catch (err) {
      console.error('加载管理数据失败:', err)
      this.setData({ loading: false })
    }
  },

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

  async onConfirmBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '确认预约',
      content: '确定要确认这个预约吗？',
      success: async (res) => {
        if (res.confirm) {
          try { await cloud.updateBookingStatus(id, 'confirmed') } catch (e) {}
          wx.showToast({ title: '已确认', icon: 'success' })
          this.loadData()
        }
      }
    })
  },

  async onRejectBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '拒绝预约',
      content: '确定要拒绝这个预约吗？',
      confirmColor: '#FF6B6B',
      success: async (res) => {
        if (res.confirm) {
          try { await cloud.updateBookingStatus(id, 'cancelled') } catch (e) {}
          wx.showToast({ title: '已拒绝', icon: 'none' })
          this.loadData()
        }
      }
    })
  },

  viewDetail(e) {
    const { id } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/merchant-manage/booking-confirm/booking-confirm?id=${id}`
    })
  }
})