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
  },

  // 分享给好友
  onShare() {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
  },

  // 复制预约信息
  onCopyInfo() {
    const { title, date, time, location, friends, costModeText } = this.data
    const info = `📅 Boka活动邀请\n\n🎯 ${title}\n📆 ${date} ${time}\n📍 ${location || '待定'}\n💰 ${costModeText}\n👥 ${friends.join('、')}\n\n快来确认你的预约吧！`

    wx.setClipboardData({
      data: info,
      success: () => {
        wx.showToast({
          title: '已复制到剪贴板',
          icon: 'success'
        })
      }
    })
  },

  // 返回首页
  goHome() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 查看预约详情
  viewBooking() {
    wx.switchTab({
      url: '/pages/booking/my-bookings/my-bookings'
    })
  }
})
