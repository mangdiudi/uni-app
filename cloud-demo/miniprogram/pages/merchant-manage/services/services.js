const app = getApp()
const db = require('../../../utils/db')
const upload = require('../../../utils/upload')

Page({
  data: {
    loading: true,
    saving: false,
    services: [],
    showModal: false,
    editingId: '',
    formData: {
      image: '',
      name: '',
      price: '',
      duration: '',
      description: ''
    }
  },

  onLoad() {
    this.loadServices()
  },

  onShow() {
    this.loadServices()
  },

  // 加载服务列表
  async loadServices() {
    this.setData({ loading: true })
    try {
      // 获取商家信息
      const merchantRes = await db.getMyMerchantInfo()
      if (!merchantRes.success || !merchantRes.data) {
        wx.showToast({ title: '未找到商家信息', icon: 'none' })
        return
      }

      const merchantId = merchantRes.data._id
      const res = await db.getMerchantServices(merchantId)
      if (res.success) {
        this.setData({ services: res.data || [] })
      }
    } catch (e) {
      console.error('加载服务列表失败:', e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 新增服务
  onAddService() {
    this.setData({
      editingId: '',
      formData: {
        image: '',
        name: '',
        price: '',
        duration: '',
        description: ''
      },
      showModal: true
    })
  },

  // 编辑服务
  onEditService(e) {
    const { id } = e.currentTarget.dataset
    const service = this.data.services.find(s => s._id === id)
    if (service) {
      this.setData({
        editingId: id,
        formData: {
          image: service.image || '',
          name: service.name || '',
          price: service.price || '',
          duration: service.duration || '',
          description: service.description || ''
        },
        showModal: true
      })
    }
  },

  // 关闭弹窗
  onCloseModal() {
    this.setData({ showModal: false })
  },

  // 阻止事件冒泡（空函数，仅用于 catchtap）
  preventBubble() {},

  // 表单输入
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [`formData.${field}`]: e.detail.value
    })
  },

  // 选择图片
  onChooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          'formData.image': res.tempFiles[0].tempFilePath
        })
      }
    })
  },

  // 保存服务
  async onSaveService() {
    const { formData, editingId } = this.data

    if (!formData.name) {
      wx.showToast({ title: '请输入服务名称', icon: 'none' })
      return
    }
    if (!formData.price) {
      wx.showToast({ title: '请输入服务价格', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    try {
      // 获取商家信息
      const merchantRes = await db.getMyMerchantInfo()
      if (!merchantRes.success || !merchantRes.data) {
        wx.showToast({ title: '未找到商家信息', icon: 'none' })
        return
      }

      const merchantId = merchantRes.data._id

      // 上传图片
      let image = formData.image
      if (image && !image.startsWith('cloud://')) {
        image = await upload.uploadServiceImage(image, merchantId, editingId || 'new')
      }

      const serviceData = {
        merchantId,
        ...formData,
        image,
        price: parseFloat(formData.price),
        duration: formData.duration ? parseInt(formData.duration) : 0
      }

      let res
      if (editingId) {
        res = await db.callFunction('updateService', { serviceId: editingId, ...serviceData })
      } else {
        res = await db.callFunction('addService', serviceData)
      }

      if (res.success) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        this.setData({ showModal: false })
        this.loadServices()
      } else {
        wx.showToast({ title: res.errMsg || '保存失败', icon: 'none' })
      }
    } catch (e) {
      console.error('保存服务失败:', e)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  // 切换状态
  async onToggleStatus(e) {
    const { id, status } = e.currentTarget.dataset
    const newStatus = status === 'active' ? 'inactive' : 'active'

    try {
      const res = await db.callFunction('updateService', {
        serviceId: id,
        status: newStatus
      })

      if (res.success) {
        wx.showToast({ title: newStatus === 'active' ? '已上架' : '已下架', icon: 'success' })
        this.loadServices()
      }
    } catch (e) {
      console.error('更新状态失败:', e)
    }
  },

  // 删除服务
  onDeleteService(e) {
    const { id, name } = e.currentTarget.dataset
    wx.showModal({
      title: '确认删除',
      content: `确定要删除服务"${name}"吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await db.callFunction('deleteService', { serviceId: id })
            if (result.success) {
              wx.showToast({ title: '删除成功', icon: 'success' })
              this.loadServices()
            }
          } catch (e) {
            console.error('删除服务失败:', e)
          }
        }
      }
    })
  }
})
