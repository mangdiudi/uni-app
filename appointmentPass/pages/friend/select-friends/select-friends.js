const { friends } = require('../../../utils/mock')
const { buildQuery } = require('../../../utils/util')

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
      reminder: parseInt(options.reminder) || 30,
      friends: friends.map(f => ({ ...f, isSelected: false }))
    })
  },

  // 搜索好友
  onSearch(e) {
    const searchKey = e.detail.value.toLowerCase()
    this.setData({
      searchKey,
      friends: friends.map(f => ({
        ...f,
        isSelected: this.data.selectedFriends.some(s => s.id === f.id)
      })).filter(f => f.name.toLowerCase().includes(searchKey))
    })
  },

  // 选择/取消好友
  onSelectFriend(e) {
    const { id } = e.currentTarget.dataset
    let { friends, selectedFriends, maxParticipants } = this.data

    const friend = friends.find(f => f.id === id)
    if (!friend) return

    const isSelected = selectedFriends.some(f => f.id === id)

    if (isSelected) {
      // 取消选择
      selectedFriends = selectedFriends.filter(f => f.id !== id)
      friends = friends.map(f => f.id === id ? { ...f, isSelected: false } : f)
    } else {
      // 检查人数限制
      if (selectedFriends.length >= maxParticipants - 1) {
        wx.showToast({
          title: `最多选择${maxParticipants - 1}位好友`,
          icon: 'none'
        })
        return
      }
      // 选择
      selectedFriends.push(friend)
      friends = friends.map(f => f.id === id ? { ...f, isSelected: true } : f)
    }

    this.setData({
      friends,
      selectedFriends
    })
  },

  // 确认预约
  onConfirm() {
    const { selectedFriends } = this.data

    if (selectedFriends.length === 0) {
      wx.showToast({
        title: '请至少选择一位好友',
        icon: 'none'
      })
      return
    }

    // 跳转到成功页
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
