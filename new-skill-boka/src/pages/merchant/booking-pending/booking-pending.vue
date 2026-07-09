<template>
  <view class="page-container">
    <!-- 状态区域 -->
    <view class="status-section animate-fadeIn">
      <view :class="['status-icon', status]" v-if="status === 'pending'">
        <view class="pulse-ring"></view>
        <image src="/static/icons/icon-clock-white.svg" class="status-icon-img" mode="aspectFit" />
      </view>
      <view class="status-icon confirmed" v-if="status === 'confirmed'">
        <text style="font-size: 64rpx; color: #fff">✓</text>
      </view>
      <text class="status-title" v-if="status === 'pending'">等待商家确认</text>
      <text class="status-title" v-if="status === 'confirmed'">预约已确认</text>
      <text class="status-desc" v-if="status === 'pending'">商家通常会在30分钟内确认您的预约</text>
      <text class="status-desc" v-if="status === 'confirmed'">请按时到店，祝您体验愉快</text>
    </view>

    <!-- 预约信息卡片 -->
    <view class="booking-card animate-slideUp" v-if="booking">
      <view class="card-header">
        <text class="booking-id">{{ bookingId }}</text>
      </view>
      <view class="card-content">
        <text class="merchant-name">{{ booking.merchantName }}</text>
        <view class="info-row">
          <image src="/static/icons/icon-bell.svg" class="info-row-icon" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">服务项目</text>
            <text class="info-value">{{ booking.serviceName }}</text>
          </view>
        </view>
        <view class="info-row" v-if="booking.staffName">
          <image src="/static/icons/icon-person.svg" class="info-row-icon" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">服务人员</text>
            <text class="info-value">{{ booking.staffName }}</text>
          </view>
        </view>
        <view class="info-row">
          <image src="/static/icons/icon-calendar.svg" class="info-row-icon" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">预约时间</text>
            <text class="info-value">{{ booking.date }} {{ booking.time }}</text>
          </view>
        </view>
        <view class="info-row">
          <image src="/static/icons/icon-phone.svg" class="info-row-icon" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">联系电话</text>
            <text class="info-value">{{ booking.phone }}</text>
          </view>
        </view>
        <view class="info-row" v-if="booking.remark">
          <image src="/static/icons/icon-note.svg" class="info-row-icon" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">备注</text>
            <text class="info-value">{{ booking.remark }}</text>
          </view>
        </view>
      </view>
      <view class="card-footer">
        <view class="price-row">
          <text class="price-label">合计：</text>
          <text class="price-value">¥{{ booking.servicePrice }}</text>
        </view>
      </view>
    </view>

    <!-- 操作按钮 -->
    <view class="action-buttons animate-slideUp">
      <button class="action-btn call-btn" @click="onCallMerchant">
        <image src="/static/icons/icon-phone.svg" class="btn-row-icon" mode="aspectFit" /><text>联系商家</text>
      </button>
      <button class="action-btn cancel-btn" @click="onCancelBooking" v-if="status === 'pending'">
        <text>✕ 取消预约</text>
      </button>
    </view>

    <!-- 底部按钮 -->
    <view class="bottom-buttons animate-fadeIn" v-if="status === 'confirmed'">
      <button class="btn-secondary" @click="goHome">返回首页</button>
      <button class="btn-primary" @click="viewBooking">查看预约</button>
    </view>
  </view>
</template>

<script>
import { updateBookingStatus } from '@/utils/request'

export default {
  data() {
    return { booking: null, bookingId: '', status: 'pending', loading: true }
  },
  onLoad(options) {
    if (options.bookingId) {
      this.bookingId = options.bookingId
    }
    // Accept direct params too
    this.booking = {
      merchantName: options.merchantName || '',
      serviceName: options.serviceName || '',
      servicePrice: options.servicePrice || 0,
      staffName: options.staffName || '',
      date: options.date || '',
      time: options.time || '',
      phone: options.phone || '',
      remark: options.remark || ''
    }
    this.status = 'pending'
    this.loading = false
  },
  methods: {
    onCallMerchant() {
      if (this.booking && this.booking.phone) {
        uni.makePhoneCall({ phoneNumber: this.booking.phone, fail: () => uni.showToast({ title: '拨打失败', icon: 'none' }) })
      }
    },
    async onCancelBooking() {
      uni.showModal({
        title: '提示', content: '确定要取消预约吗？', confirmColor: '#FF6B6B',
        success: async (res) => {
          if (res.confirm) {
            uni.showLoading({ title: '取消中...' })
            const result = await updateBookingStatus(this.bookingId, 'cancelled')
            uni.hideLoading()
            if (result.success) {
              this.status = 'cancelled'
              uni.showToast({ title: '已取消', icon: 'success' })
            } else {
              uni.showToast({ title: '取消失败', icon: 'none' })
            }
          }
        }
      })
    },
    goHome() { uni.switchTab({ url: '/pages/index/index' }) },
    viewBooking() { uni.switchTab({ url: '/pages/booking/my-bookings/my-bookings' }) }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.06), transparent 50%), #F5F7FA; }
.status-section { display: flex; flex-direction: column; align-items: center; padding: 60rpx 0; }
.status-icon { width: 140rpx; height: 140rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 32rpx; position: relative; background: linear-gradient(135deg, #FDCB6E 0%, #FFEAA7 100%); box-shadow: 0 8rpx 30rpx rgba(253,203,110,0.3), 0 0 60rpx rgba(253,203,110,0.15); }
.status-icon-img { width: 64rpx; height: 64rpx; }
.status-icon.confirmed { background: linear-gradient(135deg, #00B894 0%, #55EFC4 100%); box-shadow: 0 8rpx 30rpx rgba(0,184,148,0.3), 0 0 60rpx rgba(0,184,148,0.15); }
.pulse-ring { position: absolute; width: 100%; height: 100%; border-radius: 50%; border: 4rpx solid rgba(253,203,110,0.5); animation: pulse 2s ease-out infinite; }
@keyframes pulse { 0% { transform: scale(0.8); opacity: 1; } 100% { transform: scale(1.5); opacity: 0; } }
.status-title { font-size: 36rpx; font-weight: 600; color: #333; margin-bottom: 12rpx; }
.status-desc { font-size: 28rpx; color: #999; }
.booking-card { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 24rpx; overflow: hidden; box-shadow: var(--shadow-md); margin-bottom: 32rpx; }
.card-header { padding: 20rpx 32rpx; background: rgba(248,249,251,0.6); border-bottom: 1rpx solid #EEE; }
.booking-id { font-size: 24rpx; color: #999; font-family: monospace; }
.card-content { padding: 32rpx; }
.merchant-name { font-size: 36rpx; font-weight: 600; color: #333; margin-bottom: 28rpx; display: block; }
.info-row { display: flex; align-items: flex-start; margin-bottom: 24rpx; gap: 20rpx; }
.info-row-icon { width: 40rpx; height: 40rpx; flex-shrink: 0; margin-top: 4rpx; }
.info-content { flex: 1; display: flex; flex-direction: column; }
.info-label { font-size: 24rpx; color: #999; margin-bottom: 4rpx; }
.info-value { font-size: 30rpx; color: #333; }
.card-footer { padding: 24rpx 32rpx; background: rgba(248,249,251,0.6); border-top: 1rpx solid #EEE; }
.price-row { display: flex; align-items: baseline; justify-content: flex-end; }
.price-label { font-size: 28rpx; color: #666; }
.price-value { font-size: 40rpx; font-weight: 700; color: #FF7043; }
.action-buttons { display: flex; gap: 24rpx; margin-bottom: 32rpx; }
.action-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8rpx; height: 88rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 16rpx; font-size: 28rpx; box-shadow: var(--shadow-sm); }
.call-btn { color: #5B7FFF; }
.btn-row-icon { width: 32rpx; height: 32rpx; }
.cancel-btn { color: #FF6B6B; }
.bottom-buttons { display: flex; gap: 24rpx; padding: 24rpx 0; }
.btn-secondary { flex: 1; height: 96rpx; background: #F5F7FA; color: #666; border: none; border-radius: 48rpx; font-size: 32rpx; }
.btn-primary { flex: 1; height: 96rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 48rpx; font-size: 32rpx; font-weight: 600; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.3); }
</style>
