const app = getApp()
const db = require('../../../utils/db')

Page({
  data: {
    loading: true,
    saving: false,
    isCreate: false,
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
      status: 'active'
    }
  },

  onLoad() {
    this.loadMerchantTypes().then(() => {
      this.loadMerchantInfo()
    })
  },

  // 加载商家类型列表
  async loadMerchantTypes() {
    try {
      const res = await db.callFunction('getMerchantTypes')
      if (res.success && res.data) {
        this.setData({ typeList: res.data })
      }
    } catch (e) {
      console.error('加载商家类型失败:', e)
      this.setData({
        typeList: [
          { _id: '1', name: '理发店' },
          { _id: '2', name: '餐饮美食' },
          { _id: '3', name: '足浴按摩' },
          { _id: '4', name: '美容美甲' },
          { _id: '5', name: '健身运动' },
          { _id: '6', name: '休闲娱乐' }
        ]
      })
    }
  },

  // 加载商家信息
  async loadMerchantInfo() {
    this.setData({ loading: true })
    try {
      const res = await db.callFunction('getMyMerchantInfo')
      if (res.success && res.data) {
        const merchant = res.data
        const typeIndex = this.data.typeList.findIndex(t => t._id === merchant.typeId)
        this.setData({
          isCreate: false,
          merchantId: merchant._id,
          typeIndex: typeIndex,
          formData: {
            logo: merchant.logo || '',
            name: merchant.name || '',
            typeId: merchant.typeId || '',
            phone: merchant.phone || '',
            address: merchant.address || '',
            latitude: merchant.latitude || 0,
            longitude: merchant.longitude || 0,
            openTime: merchant.openTime || '',
            closeTime: merchant.closeTime || '',
            images: merchant.images || [],
            description: merchant.description || '',
            status: merchant.status || 'active'
          }
        })
      } else {
        this.setData({ isCreate: true })
      }
    } catch (e) {
      console.error('加载商家信息失败:', e)
      this.setData({ isCreate: true })
    } finally {
      this.setData({ loading: false })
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

  // 营业状态切换
  onStatusChange(e) {
    this.setData({
      'formData.status': e.detail.value ? 'active' : 'paused'
    })
  },

  // 上传文件到云存储
  async uploadFile(filePath, cloudPath) {
    if (filePath.startsWith('cloud://')) {
      return filePath
    }
    const res = await wx.cloud.uploadFile({
      cloudPath,
      filePath
    })
    return res.fileID
  },

  // 保存修改
  async onSave() {
    const { formData, merchantId, isCreate } = this.data

    if (!formData.name) {
      wx.showToast({ title: '请输入店铺名称', icon: 'none' })
      return
    }
    if (!formData.typeId) {
      wx.showToast({ title: '请选择店铺类型', icon: 'none' })
      return
    }

    this.setData({ saving: true })
    try {
      let currentMerchantId = merchantId

      // 新建模式：先创建草稿记录
      if (isCreate || !currentMerchantId) {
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
        this.setData({
          merchantId: currentMerchantId,
          isCreate: false
        })
      }

      // 上传Logo
      let logo = formData.logo
      if (logo && !logo.startsWith('cloud://')) {
        logo = await this.uploadFile(logo, `merchants/${currentMerchantId}/logo.png`)
      }

      // 上传店铺照片
      const images = []
      for (const image of formData.images) {
        if (image.startsWith('cloud://')) {
          images.push(image)
        } else {
          const fileID = await this.uploadFile(image, `merchants/${currentMerchantId}/images_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.png`)
          images.push(fileID)
        }
      }
      console.log('跟新', formData)
      // 更新商家信息
      const updateData = {
        merchantId: currentMerchantId,
        ...formData,
        logo,
        images
      }

      const res = await db.callFunction('updateMerchantInfo', updateData)
      if (res.success) {
        wx.showToast({ title: isCreate ? '创建成功' : '保存成功', icon: 'success' })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      } else {
        wx.showToast({ title: res.errMsg || '保存失败', icon: 'none' })
      }
    } catch (e) {
      console.error('保存失败:', e)
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  }
})
