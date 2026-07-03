const app = getApp()
const db = require('../../../utils/db')
const upload = require('../../../utils/upload')

Page({
  data: {
    loading: true,
    saving: false,
    staffList: [],
    showModal: false,
    showTagModal: false,
    editingId: '',
    newTag: '',
    formData: {
      image: '',
      name: '',
      title: '',
      phone: '',
      description: '',
      tags: []
    }
  },

  onLoad() {
    this.loadStaffList()
  },

  onShow() {
    this.loadStaffList()
  },

  // 加载技师列表
  async loadStaffList() {
    this.setData({ loading: true })
    try {
      // 获取商家信息
      const merchantRes = await db.getMyMerchantInfo()
      if (!merchantRes.success || !merchantRes.data) {
        wx.showToast({ title: '未找到商家信息', icon: 'none' })
        return
      }

      const merchantId = merchantRes.data._id
      const res = await db.getMerchantStaff(merchantId)
      if (res.success) {
        this.setData({ staffList: res.data || [] })
      }
    } catch (e) {
      console.error('加载技师列表失败:', e)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 新增技师
  onAddStaff() {
    this.setData({
      editingId: '',
      formData: {
        image: '',
        name: '',
        title: '',
        phone: '',
        description: '',
        tags: []
      },
      showModal: true
    })
  },

  // 编辑技师
  onEditStaff(e) {
    const { id } = e.currentTarget.dataset
    const staff = this.data.staffList.find(s => s._id === id)
    if (staff) {
      this.setData({
        editingId: id,
        formData: {
          image: staff.image || '',
          name: staff.name || '',
          title: staff.title || '',
          phone: staff.phone || '',
          description: staff.description || '',
          tags: staff.tags || []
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

  // 选择头像
  onChooseAvatar() {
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

  // 打开添加标签弹窗
  onAddTag() {
    this.setData({ showTagModal: true, newTag: '' })
  },

  // 关闭标签弹窗
  onCloseTagModal() {
    this.setData({ showTagModal: false })
  },

  // 输入标签
  onTagInput(e) {
    this.setData({ newTag: e.detail.value })
  },

  // 确认添加标签
  onConfirmAddTag() {
    const { newTag, formData } = this.data
    if (!newTag.trim()) {
      wx.showToast({ title: '请输入标签', icon: 'none' })
      return
    }
    if (formData.tags.includes(newTag.trim())) {
      wx.showToast({ title: '标签已存在', icon: 'none' })
      return
    }
    this.setData({
      'formData.tags': [...formData.tags, newTag.trim()],
      showTagModal: false
    })
  },

  // 删除标签
  onDeleteTag(e) {
    const { index } = e.currentTarget.dataset
    const tags = [...this.data.formData.tags]
    tags.splice(index, 1)
    this.setData({ 'formData.tags': tags })
  },

  // 保存技师
  async onSaveStaff() {
    const { formData, editingId } = this.data

    if (!formData.name) {
      wx.showToast({ title: '请输入技师姓名', icon: 'none' })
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

      // 上传头像
      let image = formData.image
      if (image && !image.startsWith('cloud://')) {
        image = await upload.uploadStaffImage(image, merchantId, editingId || 'new')
      }

      const staffData = {
        merchantId,
        ...formData,
        image
      }

      let res
      if (editingId) {
        res = await db.callFunction('updateStaff', { staffId: editingId, ...staffData })
      } else {
        res = await db.callFunction('addStaff', staffData)
      }

      if (res.success) {
        wx.showToast({ title: '保存成功', icon: 'success' })
        this.setData({ showModal: false })
        this.loadStaffList()
      } else {
        wx.showToast({ title: res.errMsg || '保存失败', icon: 'none' })
      }
    } catch (e) {
      console.error('保存技师失败:', e)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  },

  // 切换状态
  async onToggleStatus(e) {
    const { id, status } = e.currentTarget.dataset
    const newStatus = status === 'active' ? 'inactive' : 'active'
    const action = newStatus === 'active' ? '复职' : '离职'

    wx.showModal({
      title: '确认操作',
      content: `确定要将该技师设置为${action}吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await db.callFunction('updateStaff', {
              staffId: id,
              status: newStatus
            })

            if (result.success) {
              wx.showToast({ title: `已${action}`, icon: 'success' })
              this.loadStaffList()
            }
          } catch (e) {
            console.error('更新状态失败:', e)
          }
        }
      }
    })
  },

  // 删除技师
  onDeleteStaff(e) {
    const { id, name } = e.currentTarget.dataset
    wx.showModal({
      title: '确认删除',
      content: `确定要删除技师"${name}"吗？此操作不可恢复。`,
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await db.callFunction('deleteStaff', { staffId: id })
            if (result.success) {
              wx.showToast({ title: '删除成功', icon: 'success' })
              this.loadStaffList()
            }
          } catch (e) {
            console.error('删除技师失败:', e)
          }
        }
      }
    })
  }
})
