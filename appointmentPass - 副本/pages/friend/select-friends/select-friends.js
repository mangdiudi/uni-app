const { buildQuery } = require('../../../utils/util')
const cloud = require('../../../utils/cloud')

Page({
  data: {
    activity: '',
    title: '',
    date: '',
    time: '',
    location: '',
    costMode: '',
    maxParticipants: 2,
    remark: '',
    reminder: 30,
    friends: [],
    selectedFriends: [],
    searchKey: ''
  },

  onLoad(options) {
    this.setData({
      activity: options.activity || '',
      title: options.title || '',
      date: options.date || '',
      time: options.time || '',
      location: options.location || '',
      costMode: options.costMode || 'aa',
      maxParticipants: parseInt(options.maxParticipants) || 2,
      remark: options.remark || '',
      reminder: parseInt(options.reminder) || 30
    })
    this.loadFriends()
  },

  async loadFriends() {
    try {
      const userInfo = getApp().globalData.userInfo
      if (!userInfo) return
      const list = await cloud.getFriends(userInfo._id || userInfo.openid)
      this.setData({
        friends: list.map(f => ({ ...f, isSelected: false }))
      })
    } catch (err) {
      console.error('加载好友失败:', err)
    }
  },

  onSearch(e) {
    const searchKey = e.detail.value.toLowerCase()
    const { friends, selectedFriends } = this.data
    if (!searchKey) {
      this.loadFriends()
      return
    }
    this.setData({
      searchKey,
      friends: friends.filter(f => {
        f.isSelected = selectedFriends.some(s => s.id === f.id)
        return f.name.toLowerCase().includes(searchKey)
      })
    })
  },

  onSelectFriend(e) {
    const { id } = e.currentTarget.dataset
    let { friends, selectedFriends, maxParticipants } = this.data

    const friend = friends.find(f => f.id === id)
    if (!friend) return

    const isSelected = selectedFriends.some(f => f.id === id)

    if (isSelected) {
      selectedFriends = selectedFriends.filter(f => f.id !== id)
      friends = friends.map(f => f.id === id ? { ...f, isSelected: false } : f)
    } else {
      if (selectedFriends.length >= maxParticipants - 1) {
        wx.showToast({
          title: `最多选择${maxParticipants - 1}位好友`,
          icon: 'none'
        })
        return
      }
      selectedFriends.push(friend)
      friends = friends.map(f => f.id === id ? { ...f, isSelected: true } : f)
    }

    this.setData({ friends, selectedFriends })
  },

  async onConfirm() {
    const { selectedFriends } = this.data

    if (selectedFriends.length === 0) {
      wx.showToast({ title: '请至少选择一位好友', icon: 'none' })
      return
    }

    const params = buildQuery({
      activity: this.data.activity,
      title: this.data.title,
      date: this.data.date,
      time: this.data.time,
      location: this.data.location,
      costMode: this.data.costMode,
      friends: selectedFriends.map(f => f.name).join(','),
      remark: this.data.remark,
      reminder: this.data.reminder
    })

    wx.redirectTo({
      url: `/pages/friend/booking-success/booking-success?${params}`
    })
  }
})