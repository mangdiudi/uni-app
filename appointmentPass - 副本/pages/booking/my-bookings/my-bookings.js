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

  onShow() {
    this.loadData()
  },

  async loadData() {
    try {
      const userInfo = getApp().globalData.userInfo
      if (!userInfo) {
        this.setData({ bookings: [], filteredBookings: [] })
        return
      }
      const list = await cloud.getBookings(userInfo._id || userInfo.openid, this.data.statusFilter)
      this.setData({
        bookings: list,
        filteredBookings: list
      })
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

  viewDetail(e) {
    const { id, type } = e.currentTarget.dataset
    if (type === 'friend') {
      wx.showToast({ title: '好友活动详情开发中', icon: 'none' })
    } else {
      wx.navigateTo({
        url: `/pages/merchant/booking-pending/booking-pending?bookingId=${id}`
      })
    }
  },

  async onCancelBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '取消预约',
      content: '确定要取消这个预约吗？',
      confirmColor: '#FF6B6B',
      success: async (res) => {
        if (res.confirm) {
          try {
            await cloud.cancelBooking(id)
          } catch (err) {
            console.error('取消预约失败:', err)
          }
          wx.showToast({ title: '已取消', icon: 'success' })
          this.loadData()
        }
      }
    })
  },

  onRebook(e) {
    const { type, merchantid } = e.currentTarget.dataset
    if (type === 'friend') {
      wx.navigateTo({ url: '/pages/friend/select-activity/select-activity' })
    } else {
      wx.navigateTo({
        url: `/pages/merchant/booking-form/booking-form?merchantId=${merchantid}`
      })
    }
  }
})