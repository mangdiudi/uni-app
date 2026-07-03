const db = require('../../../utils/db')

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

  onLoad() {
    this.loadData()
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    this.setData({ loading: true })
    try {
      // 并行加载统计和今日预约
      const [statsRes, bookingsRes] = await Promise.all([
        db.getMerchantStats(),
        db.getMerchantBookings({ status: 'pending', pageSize: 5 })
      ])

      if (statsRes.success) {
        this.setData({ stats: statsRes.data })
      }

      if (bookingsRes.success) {
        this.setData({ todayBookings: bookingsRes.data })
      }
    } catch (e) {
      console.error('加载数据失败:', e)
    } finally {
      this.setData({ loading: false })
    }
  },

  // 快捷操作
  goBookingList() {
    wx.navigateTo({
      url: '/pages/merchant-manage/booking-list/booking-list'
    })
  },

  goBookingConfirm() {
    wx.navigateTo({
      url: '/pages/merchant-manage/booking-list/booking-list?status=pending'
    })
  },

  // 店铺管理
  goMerchantInfo() {
    wx.navigateTo({
      url: '/pages/merchant-manage/info/info'
    })
  },

  goServices() {
    wx.navigateTo({
      url: '/pages/merchant-manage/services/services'
    })
  },

  goStaff() {
    wx.navigateTo({
      url: '/pages/merchant-manage/staff/staff'
    })
  },

  // 确认预约
  async onConfirmBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '确认预约',
      content: '确定要确认这个预约吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '确认中...' })
          const result = await db.updateBookingStatus(id, 'confirmed')
          wx.hideLoading()

          if (result.success) {
            wx.showToast({ title: '已确认', icon: 'success' })
            this.loadData()
          } else {
            wx.showToast({ title: '确认失败', icon: 'none' })
          }
        }
      }
    })
  },

  // 拒绝预约
  async onRejectBooking(e) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '拒绝预约',
      content: '确定要拒绝这个预约吗？',
      confirmColor: '#FF6B6B',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' })
          const result = await db.updateBookingStatus(id, 'cancelled')
          wx.hideLoading()

          if (result.success) {
            wx.showToast({ title: '已拒绝', icon: 'none' })
            this.loadData()
          } else {
            wx.showToast({ title: '操作失败', icon: 'none' })
          }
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
