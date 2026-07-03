const { activityTypes } = require('../../../utils/mock')

Page({
  data: {
    activityTypes: activityTypes,
    selectedType: null,
    customActivity: ''
  },

  // 选择活动类型
  onSelectType(e) {
    const { id, name } = e.currentTarget.dataset
    this.setData({
      selectedType: { id, name }
    })
  },

  // 自定义活动输入
  onCustomInput(e) {
    this.setData({
      customActivity: e.detail.value
    })
  },

  // 确认选择
  onConfirm() {
    const { selectedType, customActivity } = this.data
    let activityName = ''

    if (selectedType && selectedType.id === 8) {
      // 自定义活动
      if (!customActivity.trim()) {
        wx.showToast({
          title: '请输入活动名称',
          icon: 'none'
        })
        return
      }
      activityName = customActivity
    } else if (selectedType) {
      activityName = selectedType.name
    } else {
      wx.showToast({
        title: '请选择活动类型',
        icon: 'none'
      })
      return
    }

    wx.navigateTo({
      url: `/pages/friend/fill-details/fill-details?activity=${encodeURIComponent(activityName)}&activityId=${selectedType.id}`
    })
  }
})
