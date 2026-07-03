const { buildQuery } = require('../../../utils/util')

Page({
  data: {
    activity: '',
    activityId: 0,
    formData: {
      title: '',
      date: '',
      time: '',
      location: '',
      costMode: 'aa',
      maxParticipants: 2,
      remark: '',
      reminder: 30
    },
    dateRange: [],
    timeSlots: [],
    costModes: [
      { value: 'aa', label: 'AA制' },
      { value: 'treat', label: '我请客' }
    ],
    reminderOptions: [
      { value: 0, label: '不提醒' },
      { value: 15, label: '提前15分钟' },
      { value: 30, label: '提前30分钟' },
      { value: 60, label: '提前1小时' },
      { value: 1440, label: '提前1天' }
    ]
  },

  onLoad(options) {
    const activity = decodeURIComponent(options.activity || '')
    const activityId = options.activityId || 0

    // 生成日期范围
    const dates = []
    const today = new Date()
    for (let i = 0; i < 14; i++) {
      const d = new Date(today)
      d.setDate(today.getDate() + i)
      const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
      dates.push({
        value: this.formatDate(d),
        label: i === 0 ? '今天' : i === 1 ? '明天' : dayNames[d.getDay()],
        date: `${d.getMonth() + 1}/${d.getDate()}`
      })
    }

    // 生成时间段
    const times = []
    for (let h = 8; h < 23; h++) {
      times.push(`${String(h).padStart(2, '0')}:00`)
      times.push(`${String(h).padStart(2, '0')}:30`)
    }

    this.setData({
      activity,
      activityId,
      dateRange: dates,
      timeSlots: times
    })
  },

  formatDate(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  },

  // 表单输入
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [`formData.${field}`]: e.detail.value
    })
  },

  // 选择日期
  onSelectDate(e) {
    const { value } = e.currentTarget.dataset
    this.setData({
      'formData.date': value
    })
  },

  // 选择时间
  onSelectTime(e) {
    const { value } = e.currentTarget.dataset
    this.setData({
      'formData.time': value
    })
  },

  // 选择费用模式
  onSelectCostMode(e) {
    const { value } = e.currentTarget.dataset
    this.setData({
      'formData.costMode': value
    })
  },

  // 选择提醒时间
  onSelectReminder(e) {
    const { value } = e.currentTarget.dataset
    this.setData({
      'formData.reminder': value
    })
  },

  // 参与人数加减
  onParticipantsChange(e) {
    const { type } = e.currentTarget.dataset
    let { maxParticipants } = this.data.formData
    if (type === 'add' && maxParticipants < 20) {
      maxParticipants++
    } else if (type === 'subtract' && maxParticipants > 2) {
      maxParticipants--
    }
    this.setData({
      'formData.maxParticipants': maxParticipants
    })
  },

  // 下一步
  onNext() {
    const { formData, activity } = this.data

    if (!formData.title.trim()) {
      wx.showToast({ title: '请输入活动名称', icon: 'none' })
      return
    }
    if (!formData.date) {
      wx.showToast({ title: '请选择日期', icon: 'none' })
      return
    }
    if (!formData.time) {
      wx.showToast({ title: '请选择时间', icon: 'none' })
      return
    }

    const params = buildQuery({
      activity,
      title: formData.title,
      date: formData.date,
      time: formData.time,
      location: formData.location,
      costMode: formData.costMode,
      maxParticipants: formData.maxParticipants,
      remark: formData.remark,
      reminder: formData.reminder
    })

    wx.navigateTo({
      url: `/pages/friend/select-friends/select-friends?${params}`
    })
  }
})
