Page({
  data: {
    loading: true
  },

  onLoad() {
    // 模拟启动加载
    setTimeout(() => {
      this.setData({ loading: false })
      // 跳转到首页
      wx.switchTab({
        url: '/pages/index/index'
      })
    }, 2000)
  }
})
