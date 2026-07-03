const cloud = require('../../../utils/cloud')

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

  async onLoad(options) {
    const merchantId = options.merchantId || ''

    try {
      const merchant = await cloud.getMerchantById(merchantId)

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
    } catch (err) {
      console.error('加载商家信息失败:', err)
      wx.showToast({ title: '商家信息加载失败', icon: 'none' })
    }
  },

  formatDate(date) {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  },

  onSelectService(e) {
    const { id } = e.currentTarget.dataset
    const service = this.data.merchant.services.find(s => s.id === id)
    this.setData({
      selectedService: service,
      totalPrice: service.price,
      selectedStaff: null
    })
  },

  onSelectStaff(e) {
    const { id } = e.currentTarget.dataset
    const staff = this.data.merchant.staff.find(s => s.id === id)
    this.setData({ selectedStaff: staff })
  },

  onSelectDate(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ selectedDate: value })
  },

  onSelectTime(e) {
    const { value } = e.currentTarget.dataset
    this.setData({ selectedTime: value })
  },

  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    this.setData({
      [`formData.${field}`]: e.detail.value
    })
  },

  async onSubmit() {
    const { merchant, selectedService, selectedStaff, selectedDate, selectedTime, formData } = this.data

    if (!selectedService) {
      wx.showToast({ title: '请选择服务项目', icon: 'none' })
      return
    }
    if (merchant.staff && merchant.staff.length > 0 && !selectedStaff) {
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

    try {
      const res = await cloud.callFunction('createBooking', {
        merchantId: merchant._id || merchant.id,
        merchantName: merchant.name,
        serviceName: selectedService.name,
        servicePrice: selectedService.price,
        staffName: selectedStaff ? selectedStaff.name : '',
        date: selectedDate,
        time: selectedTime,
        phone: formData.phone,
        remark: formData.remark
      })

      const bookingId = res.data && res.data._id ? res.data._id : ''

      wx.redirectTo({
        url: `/pages/merchant/booking-pending/booking-pending?bookingId=${bookingId}&merchantName=${encodeURIComponent(merchant.name)}&serviceName=${encodeURIComponent(selectedService.name)}&servicePrice=${selectedService.price}&staffName=${encodeURIComponent(selectedStaff ? selectedStaff.name : '')}&date=${selectedDate}&time=${selectedTime}&phone=${formData.phone}&remark=${encodeURIComponent(formData.remark)}`
      })
    } catch (err) {
      console.error('创建预约失败:', err)
      wx.showToast({ title: '预约失败，请重试', icon: 'none' })
    }
  }
})