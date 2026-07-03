const app = getApp()
const db = require('../../../utils/db')

Page({
  data: {
    loading: false,
    submitting: false,
    merchantId: '',
    typeList: [],
    typeIndex: -1,
    formData: {
      logo: '',
      name: '',
      typeId: '',
      phone: '',
      address: '',
      latitude: 0,
      longitude: 0,
      openTime: '',
      closeTime: '',
      images: [],
      description: '',
      serviceTags: []
    },
    showServiceModal: false,
    newService: ''
  },

  onLoad() {
    this.loadMerchantTypes()
  },

  // 加载商家类型
  async loadMerchantTypes() {
    try {
      const res = await db.callFunction('getMerchantTypes')
      if (res.success) {
        this.setData({ typeList: res.data })
      }
    } catch (e) {
      console.error('加载商家类型失败:', e)
      // 使用默认类型
      this.setData({
        typeList: [
          { _id: '1', name: '美容美发' },
          { _id: '2', name: '美食餐饮' },
          { _id: '3', name: '休闲娱乐' },
          { _id: '4', name: '生活服务' },
          { _id: '5', name: '医疗健康' }
        ]
      })
    }
  },

  // 表单输入
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [`formData.${field}`]: e.detail.value
    })
  },

  // 选择店铺类型
  onTypeChange(e) {
    const index = e.detail.value
    this.setData({
      typeIndex: index,
      'formData.typeId': this.data.typeList[index]._id
    })
  },

  // 选择Logo
  onChooseLogo() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          'formData.logo': res.tempFiles[0].tempFilePath
        })
      }
    })
  },

  // 选择店铺照片
  onChoosePhotos() {
    const remaining = 6 - this.data.formData.images.length
    if (remaining <= 0) {
      wx.showToast({ title: '最多上传6张照片', icon: 'none' })
      return
    }

    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const newImages = res.tempFiles.map(f => f.tempFilePath)
        this.setData({
          'formData.images': [...this.data.formData.images, ...newImages]
        })
      }
    })
  },

  // 删除照片
  onDeletePhoto(e) {
    const { index } = e.currentTarget.dataset
    const images = [...this.data.formData.images]
    images.splice(index, 1)
    this.setData({ 'formData.images': images })
  },

  // 地图选点
  onChooseLocation() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          'formData.address': res.address + res.name,
          'formData.latitude': res.latitude,
          'formData.longitude': res.longitude
        })
      }
    })
  },

  // 开始时间
  onOpenTimeChange(e) {
    this.setData({ 'formData.openTime': e.detail.value })
  },

  // 结束时间
  onCloseTimeChange(e) {
    this.setData({ 'formData.closeTime': e.detail.value })
  },

  // 打开添加服务弹窗
  onAddService() {
    this.setData({ showServiceModal: true, newService: '' })
  },

  // 关闭弹窗
  onCloseServiceModal() {
    this.setData({ showServiceModal: false })
  },

  // 阻止事件冒泡（空函数，仅用于 catchtap）
  preventBubble() {},

  // 输入服务名称
  onServiceInput(e) {
    this.setData({ newService: e.detail.value })
  },

  // 确认添加服务
  onConfirmAddService() {
    const { newService, formData } = this.data
    if (!newService.trim()) {
      wx.showToast({ title: '请输入服务名称', icon: 'none' })
      return
    }
    this.setData({
      'formData.serviceTags': [...formData.serviceTags, newService.trim()],
      showServiceModal: false
    })
  },

  // 删除服务
  onDeleteService(e) {
    const { index } = e.currentTarget.dataset
    const serviceTags = [...this.data.formData.serviceTags]
    serviceTags.splice(index, 1)
    this.setData({ 'formData.serviceTags': serviceTags })
  },

  // 表单验证
  validateForm() {
    const { formData } = this.data
    const rules = [
      { field: 'name', message: '请输入店铺名称' },
      { field: 'typeId', message: '请选择店铺类型' },
      { field: 'phone', message: '请输入联系电话' },
      { field: 'address', message: '请输入详细地址' },
      { field: 'openTime', message: '请选择开始时间' },
      { field: 'closeTime', message: '请选择结束时间' }
    ]

    for (const rule of rules) {
      if (!formData[rule.field]) {
        wx.showToast({ title: rule.message, icon: 'none' })
        return false
      }
    }

    if (formData.images.length === 0) {
      wx.showToast({ title: '请上传至少一张店铺照片', icon: 'none' })
      return false
    }

    return true
  },

  // 上传文件到云存储
  async uploadFile(filePath, cloudPath) {
    if (!filePath || filePath.startsWith('cloud://')) {
      return filePath
    }
    const res = await wx.cloud.uploadFile({
      cloudPath,
      filePath
    })
    return res.fileID
  },

  // 提交入驻申请 - 分步提交
  async onSubmit() {
    if (!this.validateForm()) return
    if (this.data.submitting) return // 防重复提交

    this.setData({ loading: true, submitting: true })
    try {
      const { formData, merchantId } = this.data

      // 第一步：如果还没有 merchantId，先创建草稿记录
      let currentMerchantId = merchantId
      if (!currentMerchantId) {
        const basicInfo = {
          name: formData.name,
          typeId: formData.typeId,
          phone: formData.phone,
          address: formData.address,
          latitude: formData.latitude,
          longitude: formData.longitude,
          openTime: formData.openTime,
          closeTime: formData.closeTime,
          description: formData.description
        }

        const draftRes = await db.callFunction('createMerchantDraft', { basicInfo })
        if (!draftRes.success) {
          wx.showToast({ title: draftRes.errMsg || '创建失败', icon: 'none' })
          return
        }
        currentMerchantId = draftRes.data._id
        this.setData({ merchantId: currentMerchantId })
      }

      // 第二步：上传图片到 merchants/{merchantId}/ 目录
      wx.showLoading({ title: '上传图片中...' })

      // 上传Logo
      let logoFileID = formData.logo
      if (formData.logo && !formData.logo.startsWith('cloud://')) {
        logoFileID = await this.uploadFile(
          formData.logo,
          `merchants/${currentMerchantId}/logo.png`
        )
      }

      // 上传店铺照片
      const imageFileIDs = []
      for (let i = 0; i < formData.images.length; i++) {
        const image = formData.images[i]
        if (image.startsWith('cloud://')) {
          imageFileIDs.push(image)
        } else {
          const fileID = await this.uploadFile(
            image,
            `merchants/${currentMerchantId}/images/${i + 1}.png`
          )
          imageFileIDs.push(fileID)
        }
      }

      wx.hideLoading()

      // 第三步：更新商家记录
      const updateRes = await db.callFunction('updateMerchantEntry', {
        merchantId: currentMerchantId,
        logo: logoFileID,
        images: imageFileIDs,
        serviceTags: formData.serviceTags
      })

      if (updateRes.success) {
        wx.showToast({
          title: '提交成功',
          icon: 'success'
        })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.showToast({
          title: updateRes.errMsg || '提交失败',
          icon: 'none'
        })
      }
    } catch (e) {
      console.error('提交失败:', e)
      wx.showToast({
        title: '提交失败，请重试',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false, submitting: false })
    }
  }
})
