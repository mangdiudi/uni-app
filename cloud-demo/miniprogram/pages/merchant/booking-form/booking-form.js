const db = require('../../../utils/db')

Page({
  data: {
    loading: true,
    merchant: null,
    services: [],
    staffList: [],
    selectedService: null,
    selectedStaff: null,
    selectedDate: '',
    selectedTime: '',
    dateRange: [],
    timeSlots: [],
    totalPrice: 0,
    formData: {
      remark: '',
      phone: ''
    }
  },

  onLoad(options) {
    const merchantId = options.merchantId
    if (!merchantId) {
      wx.showToast({ title: '参数错误', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
      return
    }
    this.setData({ merchantId })
    this.loadMerchantData(merchantId)
    this.generateDateRange()
  },

  // 生成日期范围
  generateDateRange() {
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
    this.setData({ dateRange: dates })
  },

  formatDate(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  },

  // 加载商家数据
  async loadMerchantData(merchantId) {
    this.setData({ loading: true })
    try {
      // 并行加载商家信息、服务、技师
      const [merchantRes, servicesRes, staffRes] = await Promise.all([
        db.getMerchantDetail(merchantId),
        db.getMerchantServices(merchantId),
        db.getMerchantStaff(merchantId)
      ])

      if (merchantRes.success && merchantRes.data) {
        this.setData({
          merchant: merchantRes.data,
          timeSlots: merchantRes.data.timeSlots || []
        })
      } else {
        wx.showToast({ title: '商家信息加载失败', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1500)
        return
      }

      if (servicesRes.success) {
        this.setData({ services: servicesRes.data || [] })
      }

      if (staffRes.success) {
        this.setData({ staffList: staffRes.data || [] })
      }
    } catch (e) {
      console.error('加载商家数据失败:', e)
      wx.showToast({ title: '加载失败，请重试', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 选择服务
  onSelectService(e) {
    const { id } = e.currentTarget.dataset
    const service = this.data.services.find(s => s._id === id)
    this.setData({
      selectedService: service,
      totalPrice: service ? service.price : 0,
      selectedStaff: null
    })
  },

  // 选择技师/发型师
  onSelectStaff(e) {
    const { id } = e.currentTarget.dataset
    const staff = this.data.staffList.find(s => s._id === id)
    this.setData({
      selectedStaff: staff
    })
  },

  // 选择日期
  onSelectDate(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ selectedDate: value })
  },

  // 选择时间
  onSelectTime(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ selectedTime: value })
  },

  // 表单输入
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [`formData.${field}`]: e.detail.value
    })
  },

  // 提交预约
  async onSubmit() {
    const { merchant, selectedService, selectedStaff, selectedDate, selectedTime, formData } = this.data

    if (!selectedService) {
      wx.showToast({ title: '请选择服务项目', icon: 'none' })
      return
    }
    if (this.data.staffList.length > 0 && !selectedStaff) {
      wx.showToast({ title: '请选择服务人员', icon: 'none' })
      return
    }
    if (!selectedDate) {
      wx.showToast({ title: '请选择日期', icon: 'none' })
      return
    }
    if (!selectedTime) {
      wx.showToast({ title: '请选择时间', icon: 'none' })
      return
    }
    if (!formData.phone.trim()) {
      wx.showToast({ title: '请填写联系电话', icon: 'none' })
      return
    }

    wx.showLoading({ title: '提交中...' })
    try {
      const bookingData = {
        type: 'merchant',
        merchantId: merchant._id,
        merchantName: merchant.name,
        serviceName: selectedService.name,
        servicePrice: selectedService.price,
        staffName: selectedStaff ? selectedStaff.name : '',
        date: selectedDate,
        time: selectedTime,
        phone: formData.phone,
        remark: formData.remark || ''
      }

      const res = await db.createBooking(bookingData)
      wx.hideLoading()

      if (res.success) {
        // 跳转到待确认页，传递 bookingId
        wx.redirectTo({
          url: `/pages/merchant/booking-pending/booking-pending?bookingId=${res.data._id}`
        })
      } else {
        wx.showToast({ title: res.errMsg || '提交失败', icon: 'none' })
      }
    } catch (e) {
      wx.hideLoading()
      console.error('提交预约失败:', e)
      wx.showToast({ title: '提交失败，请重试', icon: 'none' })
    }
  }
})
