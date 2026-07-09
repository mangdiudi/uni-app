<template>
  <view class="page-container">
    <view class="loading-state" v-if="loading">
      <view class="loading-spinner"></view>
      <text class="loading-text">加载中...</text>
    </view>

    <block v-if="!loading && merchant">
      <!-- 商家信息 -->
      <view class="merchant-card animate-fadeIn">
        <view class="merchant-avatar">
          <image :src="merchant.logo || '/static/avatar-default.png'" mode="aspectFill"></image>
        </view>
        <view class="merchant-info">
          <text class="merchant-name">{{ merchant.name }}</text>
          <view class="merchant-meta">
            <text class="rating">★ {{ merchant.rating || '暂无评分' }}</text>
            <text class="review-count">{{ merchant.reviewCount || 0 }}条评价</text>
          </view>
          <view class="merchant-tags" v-if="merchant.serviceTags && merchant.serviceTags.length > 0">
            <text class="tag" v-for="t in merchant.serviceTags" :key="t">{{ t }}</text>
          </view>
        </view>
      </view>

      <!-- 服务选择 -->
      <view class="section animate-fadeIn" v-if="services.length > 0">
        <text class="section-title">选择服务</text>
        <view class="service-list">
          <view :class="['service-item', selectedService && selectedService._id === item._id ? 'selected' : '']"
                v-for="item in services" :key="item._id" @click="onSelectService(item)">
            <view class="service-info">
              <text class="service-name">{{ item.name }}</text>
              <text class="service-duration" v-if="item.duration">约{{ item.duration }}分钟</text>
            </view>
            <text class="service-price">¥{{ item.price }}</text>
          </view>
        </view>
      </view>

      <!-- 服务人员选择 -->
      <view class="section animate-fadeIn" v-if="staffList.length > 0">
        <text class="section-title">选择服务人员</text>
        <scroll-view scroll-x class="staff-scroll">
          <view class="staff-list">
            <view :class="['staff-item', selectedStaff && selectedStaff._id === item._id ? 'selected' : '']"
                  v-for="item in staffList" :key="item._id" @click="onSelectStaff(item)">
              <view class="staff-avatar">
                <image :src="item.image || '/static/avatar-default.png'" mode="aspectFill"></image>
              </view>
              <text class="staff-name">{{ item.name }}</text>
              <text class="staff-title">{{ item.title }}</text>
              <text class="staff-rating">★ {{ item.rating }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 日期选择 -->
      <view class="section animate-fadeIn">
        <text class="section-title">选择日期</text>
        <scroll-view scroll-x>
          <view class="date-list">
            <view :class="['date-item', selectedDate === item.value ? 'selected' : '']"
                  v-for="item in dateRange" :key="item.value" @click="onSelectDate(item.value)">
              <text class="date-label">{{ item.label }}</text>
              <text class="date-value">{{ item.date }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 时间选择 -->
      <view class="section animate-fadeIn">
        <text class="section-title">选择时间</text>
        <scroll-view scroll-x>
          <view class="time-list">
            <view :class="['time-item', selectedTime === item ? 'selected' : '']"
                  v-for="item in timeSlots" :key="item" @click="onSelectTime(item)">
              <text>{{ item }}</text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 联系电话 -->
      <view class="section animate-fadeIn">
        <text class="section-title">联系电话</text>
        <input class="form-input" placeholder="请输入您的联系电话" type="number" v-model="formData.phone" />
      </view>

      <!-- 备注 -->
      <view class="section animate-fadeIn">
        <text class="section-title">备注（选填）</text>
        <textarea class="form-textarea" placeholder="添加备注信息" v-model="formData.remark" maxlength="200" />
      </view>

      <!-- 底部提交 -->
      <view class="bottom-bar safe-area-bottom">
        <view class="price-info">
          <text class="price-label">合计：</text>
          <text class="price-value">¥{{ totalPrice }}</text>
        </view>
        <button class="submit-btn" @click="onSubmit">提交预约</button>
      </view>
    </block>
  </view>
</template>

<script>
import { getMerchantDetail, getMerchantServices, getMerchantStaff, createBooking } from '@/utils/request'

export default {
  data() {
    return {
      loading: true, merchantId: '', merchant: null,
      services: [], staffList: [],
      selectedService: null, selectedStaff: null,
      selectedDate: '', selectedTime: '',
      dateRange: [], timeSlots: [],
      totalPrice: 0,
      formData: { remark: '', phone: '' }
    }
  },
  onLoad(options) {
    if (!options.merchantId) { uni.showToast({ title: '参数错误', icon: 'none' }); setTimeout(() => uni.navigateBack(), 1500); return }
    this.merchantId = options.merchantId
    this.generateDateRange()
    this.loadMerchantData(this.merchantId)
  },
  methods: {
    generateDateRange() {
      const dates = []
      const today = new Date()
      for (let i = 0; i < 14; i++) {
        const d = new Date(today); d.setDate(today.getDate() + i)
        const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
        dates.push({
          value: this.formatDate(d),
          label: i === 0 ? '今天' : i === 1 ? '明天' : dayNames[d.getDay()],
          date: `${d.getMonth() + 1}/${d.getDate()}`
        })
      }
      this.dateRange = dates
    },
    formatDate(date) {
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    },
    async loadMerchantData(id) {
      this.loading = true
      try {
        const [merchantRes, servicesRes, staffRes] = await Promise.all([
          getMerchantDetail(id), getMerchantServices(id), getMerchantStaff(id)
        ])
        if (merchantRes.success && merchantRes.data) {
          this.merchant = merchantRes.data
          this.timeSlots = merchantRes.data.timeSlots || []
        } else {
          uni.showToast({ title: '商家信息加载失败', icon: 'none' })
          setTimeout(() => uni.navigateBack(), 1500); return
        }
        if (servicesRes.success) this.services = servicesRes.data || []
        if (staffRes.success) this.staffList = staffRes.data || []
      } catch (e) {
        console.error('加载商家数据失败:', e)
        uni.showToast({ title: '加载失败，请重试', icon: 'none' })
      } finally { this.loading = false }
    },
    onSelectService(item) {
      this.selectedService = item
      this.totalPrice = item.price || 0
      this.selectedStaff = null
    },
    onSelectStaff(item) { this.selectedStaff = item },
    onSelectDate(value) { this.selectedDate = value },
    onSelectTime(value) { this.selectedTime = value },
    async onSubmit() {
      if (!this.selectedService) { uni.showToast({ title: '请选择服务项目', icon: 'none' }); return }
      if (this.staffList.length > 0 && !this.selectedStaff) { uni.showToast({ title: '请选择服务人员', icon: 'none' }); return }
      if (!this.selectedDate) { uni.showToast({ title: '请选择日期', icon: 'none' }); return }
      if (!this.selectedTime) { uni.showToast({ title: '请选择时间', icon: 'none' }); return }
      if (!this.formData.phone.trim()) { uni.showToast({ title: '请填写联系电话', icon: 'none' }); return }
      uni.showLoading({ title: '提交中...' })
      try {
        const res = await createBooking({
          type: 'merchant', merchantId: this.merchant._id, merchantName: this.merchant.name,
          serviceName: this.selectedService.name, servicePrice: this.selectedService.price,
          staffName: this.selectedStaff ? this.selectedStaff.name : '',
          date: this.selectedDate, time: this.selectedTime,
          phone: this.formData.phone, remark: this.formData.remark || ''
        })
        uni.hideLoading()
        if (res.success) {
          uni.redirectTo({ url: `/pages/merchant/booking-pending/booking-pending?bookingId=${res.data._id}` })
        } else {
          uni.showToast({ title: res.errMsg || '提交失败', icon: 'none' })
        }
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: '提交失败，请重试', icon: 'none' })
      }
    }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; padding-bottom: 180rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; }
.loading-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 200rpx 0; }
.loading-spinner { width: 48rpx; height: 48rpx; border: 4rpx solid #EEE; border-top-color: #5B7FFF; border-radius: 50%; animation: spin 0.8s linear infinite; margin-bottom: 16rpx; }
@keyframes spin { to { transform: rotate(360deg); } }
.loading-text { font-size: 26rpx; color: #999; }
.merchant-card { display: flex; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; overflow: hidden; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); margin-bottom: 32rpx; }
.merchant-avatar { width: 200rpx; height: 200rpx; }
.merchant-avatar image { width: 100%; height: 100%; }
.merchant-info { flex: 1; padding: 24rpx; display: flex; flex-direction: column; justify-content: center; }
.merchant-name { font-size: 32rpx; font-weight: 600; color: #333; margin-bottom: 12rpx; }
.merchant-meta { display: flex; align-items: center; gap: 16rpx; }
.rating { font-size: 26rpx; color: #FF9500; font-weight: 500; }
.review-count { font-size: 24rpx; color: #999; }
.merchant-tags { display: flex; gap: 8rpx; margin-top: 8rpx; flex-wrap: wrap; }
.tag { font-size: 22rpx; padding: 4rpx 12rpx; background: rgba(91,127,255,0.1); color: #5B7FFF; border-radius: 8rpx; }
.section { margin-bottom: 32rpx; }
.section-title { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 20rpx; display: block; }
.service-list { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; overflow: hidden; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.service-item { display: flex; align-items: center; justify-content: space-between; padding: 28rpx 24rpx; border-bottom: 1rpx solid #F5F5F5; }
.service-item:last-child { border-bottom: none; }
.service-item.selected { background: rgba(91,127,255,0.05); }
.service-name { font-size: 30rpx; color: #333; margin-bottom: 8rpx; }
.service-duration { font-size: 24rpx; color: #999; }
.service-price { font-size: 32rpx; color: #FF7043; font-weight: 600; }
.staff-list { display: flex; gap: 20rpx; padding-bottom: 8rpx; }
.staff-item { display: flex; flex-direction: column; align-items: center; padding: 24rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; min-width: 180rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.staff-item.selected { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); }
.staff-avatar { width: 100rpx; height: 100rpx; border-radius: 50%; overflow: hidden; margin-bottom: 12rpx; }
.staff-avatar image { width: 100%; height: 100%; }
.staff-name { font-size: 28rpx; color: #333; margin-bottom: 4rpx; }
.staff-item.selected .staff-name { color: #fff; }
.staff-title { font-size: 22rpx; color: #999; margin-bottom: 4rpx; }
.staff-item.selected .staff-title { color: rgba(255,255,255,0.8); }
.staff-rating { font-size: 22rpx; color: #FF9500; }
.staff-item.selected .staff-rating { color: #FFD700; }
.date-list, .time-list { display: inline-flex; gap: 16rpx; }
.date-item { display: inline-flex; flex-direction: column; align-items: center; padding: 20rpx 28rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 16rpx; box-shadow: 0 2rpx 8rpx rgba(91,127,255,0.08); }
.date-item.selected { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); }
.date-label { font-size: 24rpx; color: #666; margin-bottom: 4rpx; }
.date-value { font-size: 28rpx; font-weight: 500; color: #333; }
.date-item.selected .date-label, .date-item.selected .date-value { color: #fff; }
.time-item { display: inline-flex; padding: 16rpx 24rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 12rpx; font-size: 26rpx; color: #333; box-shadow: 0 2rpx 8rpx rgba(91,127,255,0.08); }
.time-item.selected { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; }
.form-input { width: 100%; height: 88rpx; background: rgba(255,255,255,0.72); border: 2rpx solid rgba(255,255,255,0.5); border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.form-input:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15), 0 8rpx 30rpx rgba(91,127,255,0.12); }
.form-textarea { width: 100%; min-height: 160rpx; background: rgba(255,255,255,0.72); border: 2rpx solid rgba(255,255,255,0.5); border-radius: 16rpx; padding: 24rpx; font-size: 28rpx; box-sizing: border-box; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.form-textarea:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15), 0 8rpx 30rpx rgba(91,127,255,0.12); }
.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; display: flex; align-items: center; justify-content: space-between; padding: 24rpx 30rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border-top: 1rpx solid rgba(255,255,255,0.5); box-shadow: 0 -4rpx 20rpx rgba(91,127,255,0.08); }
.price-label { font-size: 28rpx; color: #666; }
.price-value { font-size: 40rpx; font-weight: 700; color: #FF7043; }
.submit-btn { width: 300rpx; height: 88rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 44rpx; font-size: 32rpx; font-weight: 600; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.4); position: relative; overflow: hidden; }
.submit-btn::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 50%; background: linear-gradient(180deg, rgba(255,255,255,0.15), transparent); border-radius: 44rpx 44rpx 0 0; }
.submit-btn:active { box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.5); transform: scale(0.97); }
</style>
