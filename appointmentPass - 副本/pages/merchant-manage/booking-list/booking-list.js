const cloud = require('../../../utils/cloud')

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
    this.loadData()
  },

  async loadData() {
    try {
      const list = await cloud.getAllMerchantBookings(this.data.statusFilter)
      this.setData({ bookings: list, filteredBookings: list })
    } catch (err) {
      console.error('加载预约列表失败:', err)
    }
  },

  onFilterChange(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ statusFilter: value }, () => {
      this.loadData()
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