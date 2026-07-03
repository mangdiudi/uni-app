const cloud = require('../../../utils/cloud')

Page({
  data: {
    activityTypes: [],
    selectedType: null,
    customActivity: ''
  },

  onLoad() {
    this.loadActivityTypes()
  },

  async loadActivityTypes() {
    try {
      const types = await cloud.getActivityTypes()
      if (types.length) {
        this.setData({ activityTypes: types })
      }
    } catch (err) {
      console.error('加载活动类型失败:', err)
    }
  },

  onSelectType(e) {
    const { id, name } = e.currentTarget.dataset
    this.setData({
      selectedType: { id, name }
    })
  },

  onCustomInput(e) {
    this.setData({
      customActivity: e.detail.value
    })
  },

  onConfirm() {
    const { selectedType, customActivity } = this.data
    let activityName = ''

    if (selectedType && String(selectedType.id) === '8') {
      if (!customActivity.trim()) {
        wx.showToast({ title: '请输入活动名称', icon: 'none' })
        return
      }
      activityName = customActivity
    } else if (selectedType) {
      activityName = selectedType.name
    } else {
      wx.showToast({ title: '请选择活动类型', icon: 'none' })
      return
    }

    wx.navigateTo({
      url: `/pages/friend/fill-details/fill-details?activity=${encodeURIComponent(activityName)}&activityId=${selectedType.id}`
    })
  }
})