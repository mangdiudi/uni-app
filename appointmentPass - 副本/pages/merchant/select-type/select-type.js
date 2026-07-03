const cloud = require('../../../utils/cloud')

Page({
  data: {
    merchantTypes: [],
    selectedType: null
  },

  onLoad() {
    this.loadTypes()
  },

  async loadTypes() {
    try {
      const types = await cloud.getMerchantTypes()
      if (types.length) {
        this.setData({ merchantTypes: types })
      }
    } catch (err) {
      console.error('加载商家类型失败:', err)
    }
  },

  onSelectType(e) {
    const { id, name } = e.currentTarget.dataset
    wx.navigateTo({
      url: `/pages/merchant/merchant-list/merchant-list?typeId=${id}&typeName=${encodeURIComponent(name)}`
    })
  },

  onSearch() {
    wx.showToast({ title: '搜索功能开发中', icon: 'none' })
  }
})