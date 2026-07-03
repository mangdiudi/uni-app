const { merchants } = require('../../../utils/mock')

Page({
  data: {
    merchant: null,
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
    const merchantId = parseInt(options.merchantId) || 1
    const merchant = merchants.find(m => m.id === merchantId) || merchants[0]

    // 生成日期范围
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

    this.setData({
      merchant,
      dateRange: dates,
      timeSlots: merchant.timeSlots || []
    })
  },

  formatDate(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  },

  // 选择服务
  onSelectService(e) {
    const { id } = e.currentTarget.dataset
    const service = this.data.merchant.services.find(s => s.id === id)
    this.setData({
      selectedService: service,
      totalPrice: service.price,
      selectedStaff: null
    })
  },

  // 选择技师/发型师
  onSelectStaff(e) {
    const { id } = e.currentTarget.dataset
    const staff = this.data.merchant.staff.find(s => s.id === id)
    this.setData({
      selectedStaff: staff
    })
  },

  // 选择日期
  onSelectDate(e) {
    const { value } = e.currentTarget.dataset
    this.setData({
      selectedDate: value
    })
  },

  // 选择时间
  onSelectTime(e) {
    const { value } = e.currentTarget.dataset
    this.setData({
      selectedTime: value
    })
  },

  // 表单输入
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [`formData.${field}`]: e.detail.value
    })
  },

  // 提交预约
  onSubmit() {
    const { merchant, selectedService, selectedStaff, selectedDate, selectedTime, formData } = this.data

    if (!selectedService) {
      wx.showToast({ title: '请选择服务项目', icon: 'none' })
      return
    }
    if (merchant.staff.length > 0 && !selectedStaff) {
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

    // 跳转到待确认页
    const params = new URLSearchParams({
      merchantId: merchant.id,
      merchantName: merchant.name,
      serviceName: selectedService.name,
      servicePrice: selectedService.price,
      staffName: selectedStaff ? selectedStaff.name : '',
      date: selectedDate,
      time: selectedTime,
      phone: formData.phone,
      remark: formData.remark
    }).toString()

    wx.redirectTo({
      url: `/pages/merchant/booking-pending/booking-pending?${params}`
    })
  }
})
