const cloud = require('../../../utils/cloud')

Page({
  data: {
    activity: '',
    title: '',
    date: '',
    time: '',
    location: '',
    costMode: '',
    costModeText: '',
    friends: [],
    remark: '',
    reminder: 30,
    bookingId: ''
  },

  onLoad(options) {
    const friendsList = options.friends ? options.friends.split(',') : []
    const costMode = options.costMode || 'aa'

    this.setData({
      activity: options.activity || '',
      title: options.title || '',
      date: options.date || '',
      time: options.time || '',
      location: options.location || '',
      costMode,
      costModeText: costMode === 'aa' ? 'AA制' : '我请客',
      friends: friendsList,
      remark: options.remark || '',
      reminder: parseInt(options.reminder) || 30,
      bookingId: 'BK' + Date.now()
    })

    this.saveActivity(options, friendsList)
  },

  async saveActivity(options, friendsList) {
    try {
      await cloud.callFunction('createActivity', {
        activity: options.activity || '',
        title: options.title || '',
        date: options.date || '',
        time: options.time || '',
        location: options.location || '',
        costMode: options.costMode || 'aa',
        maxParticipants: options.maxParticipants || 2,
        remark: options.remark || '',
        reminder: options.reminder || 30,
        friends: friendsList
      })
    } catch (err) {
      console.error('保存活动记录失败:', err)
    }
  },

  onShare() {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
  },

  onCopyInfo() {
    const { title, date, time, location, friends, costModeText } = this.data
    const info = `📅 约起来活动邀请\n\n🎯 ${title}\n📆 ${date} ${time}\n📍 ${location || '待定'}\n💰 ${costModeText}\n👥 ${friends.join('、')}\n\n快来确认你的预约吧！`

    wx.setClipboardData({
      data: info,
      success: () => {
        wx.showToast({ title: '已复制到剪贴板', icon: 'success' })
      }
    })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  },

  viewBooking() {
    wx.switchTab({ url: '/pages/booking/my-bookings/my-bookings' })
  }
})