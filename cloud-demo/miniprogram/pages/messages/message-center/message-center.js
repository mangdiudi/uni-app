const db = require('../../../utils/db')
const app = getApp()

Page({
  data: {
    activeTab: 'all',
    tabs: [
      { value: 'all', label: '全部' },
      { value: 'booking', label: '预约消息' },
      { value: 'friend', label: '好友动态' },
      { value: 'system', label: '系统通知' }
    ],
    messages: [],
    loading: false
  },

  onShow() {
    this.loadMessages()
  },

  async loadMessages() {
    this.setData({ loading: true })
    try {
      const res = await db.getMessages({ type: this.data.activeTab })
      if (res.success) {
        this.setData({
          messages: res.data,
          loading: false
        })
      } else {
        this.setData({ loading: false })
      }
    } catch (e) {
      console.error('加载消息失败:', e)
      this.setData({ loading: false })
    }
  },

  // 切换标签
  onTabChange(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ activeTab: value })
    this.loadMessages()
  },

  // 查看消息详情
  async viewMessage(e) {
    const { id, type, relatedid } = e.currentTarget.dataset

    // 标记为已读
    await db.markMessageRead(id)

    // 更新本地状态
    const messages = this.data.messages.map(m => {
      if (m._id === id) {
        return { ...m, isRead: true }
      }
      return m
    })
    this.setData({ messages })

    // 刷新TabBar角标
    app.updateUnreadBadge()

    // 根据类型跳转
    if (type === 'booking') {
      wx.switchTab({
        url: '/pages/booking/my-bookings/my-bookings'
      })
    } else if (type === 'friend') {
      wx.showToast({
        title: '好友动态详情开发中',
        icon: 'none'
      })
    } else {
      wx.showToast({
        title: '系统通知详情开发中',
        icon: 'none'
      })
    }
  },

  // 全部标记为已读
  async markAllRead() {
    wx.showLoading({ title: '处理中...' })
    const res = await db.markMessageRead('all')
    wx.hideLoading()

    if (res.success) {
      const messages = this.data.messages.map(m => ({ ...m, isRead: true }))
      this.setData({ messages })
      wx.showToast({ title: '已全部标记为已读', icon: 'success' })
      // 刷新TabBar角标
      app.updateUnreadBadge()
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.loadMessages()
    wx.stopPullDownRefresh()
  }
})
