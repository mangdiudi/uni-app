const { merchantTypes } = require('../../../utils/mock')

Page({
  data: {
    merchantTypes: merchantTypes,
    selectedType: null
  },

  // 选择商家类型
  onSelectType(e) {
    const { id, name } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/merchant/merchant-list/merchant-list?typeId=${id}&typeName=${encodeURIComponent(name)}`
    })
  },

  // 搜索商家
  onSearch() {
    wx.showToast({
      title: '搜索功能开发中',
      icon: 'none'
    })
  }
})
