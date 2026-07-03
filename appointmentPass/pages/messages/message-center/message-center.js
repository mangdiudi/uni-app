const { messages } = require('../../../utils/mock')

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
    filteredMessages: []
  },

  onShow() {
    this.loadData()
  },

  loadData() {
    this.setData({
      messages: messages,
      filteredMessages: messages
    })
  },

  // 切换标签
  onTabChange(e) {
    const { value } = e.currentTarget.dataset
    let filtered = this.data.messages

    if (value !== 'all') {
      filtered = filtered.filter(m => m.type === value)
    }

    this.setData({
      activeTab: value,
      filteredMessages: filtered
    })
  },

  // 查看消息详情
  viewMessage(e) {
    const { id, type } = e.currentTarget.dataset
    // 标记为已读
    const messages = this.data.messages.map(m => {
      if (m.id === id) {
        return { ...m, isRead: true }
      }
      return m
    })

    this.setData({
      messages,
      filteredMessages: this.data.activeTab === 'all'
        ? messages
        : messages.filter(m => m.type === this.data.activeTab)
    })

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
  markAllRead() {
    const messages = this.data.messages.map(m => ({ ...m, isRead: true }))
    this.setData({
      messages,
      filteredMessages: this.data.activeTab === 'all'
        ? messages
        : messages.filter(m => m.type === this.data.activeTab)
    })
    wx.showToast({
      title: '已全部标记为已读',
      icon: 'success'
    })
  },

  // 清空消息
  clearMessages() {
    wx.showModal({
      title: '提示',
      content: '确定要清空所有消息吗？',
      confirmColor: '#FF6B6B',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            messages: [],
            filteredMessages: []
          })
          wx.showToast({
            title: '已清空',
            icon: 'success'
          })
        }
      }
    })
  }
})
