const cloud = require('../../../utils/cloud')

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

  async loadData() {
    try {
      const userInfo = getApp().globalData.userInfo
      if (!userInfo) {
        this.setData({ messages: [], filteredMessages: [] })
        return
      }
      const list = await cloud.getMessages(userInfo._id || userInfo.openid, this.data.activeTab)
      this.setData({
        messages: list,
        filteredMessages: list
      })
    } catch (err) {
      console.error('加载消息失败:', err)
    }
  },

  onTabChange(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ activeTab: value }, () => {
      this.loadData()
    })
  },

  async viewMessage(e) {
    const { id, type } = e.currentTarget.dataset

    try {
      await cloud.markMessageRead(id)
    } catch (err) {
      console.error('标记已读失败:', err)
    }

    const messages = this.data.messages.map(m => {
      if (m._id === id || m.id === id) {
        return { ...m, isRead: true }
      }
      return m
    })

    this.setData({ messages, filteredMessages: messages })

    if (type === 'booking') {
      wx.switchTab({ url: '/pages/booking/my-bookings/my-bookings' })
    } else if (type === 'friend') {
      wx.showToast({ title: '好友动态详情开发中', icon: 'none' })
    } else {
      wx.showToast({ title: '系统通知详情开发中', icon: 'none' })
    }
  },

  async markAllRead() {
    try {
      const userInfo = getApp().globalData.userInfo
      if (userInfo) {
        await cloud.markAllMessagesRead(userInfo._id || userInfo.openid)
      }
    } catch (err) {
      console.error('标记全部已读失败:', err)
    }
    const messages = this.data.messages.map(m => ({ ...m, isRead: true }))
    this.setData({ messages, filteredMessages: messages })
    wx.showToast({ title: '已全部标记为已读', icon: 'success' })
  },

  async clearMessages() {
    wx.showModal({
      title: '提示',
      content: '确定要清空所有消息吗？',
      confirmColor: '#FF6B6B',
      success: async (res) => {
        if (res.confirm) {
          try {
            const userInfo = getApp().globalData.userInfo
            if (userInfo) {
              await cloud.clearMessages(userInfo._id || userInfo.openid)
            }
          } catch (err) {
            console.error('清空消息失败:', err)
          }
          this.setData({ messages: [], filteredMessages: [] })
          wx.showToast({ title: '已清空', icon: 'success' })
        }
      }
    })
  }
})