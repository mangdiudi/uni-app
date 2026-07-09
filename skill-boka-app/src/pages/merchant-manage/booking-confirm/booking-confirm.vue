<template>
  <view class="page-container" v-if="booking">
    <!-- 状态栏 -->
    <view :class="['status-bar', status]">
      <view class="status-icon">
        <image :src="status === 'pending' ? '/static/icons/icon-clock.svg' : status === 'confirmed' ? '/static/icons/icon-check-circle.svg' : '/static/icons/icon-warning.svg'" class="status-icon-img" mode="aspectFit" />
      </view>
      <text class="status-text">{{ status === 'pending' ? '待确认' : status === 'confirmed' ? '已确认' : '已拒绝' }}</text>
    </view>

    <!-- 用户信息 -->
    <view class="user-card animate-fadeIn">
      <view class="user-avatar">
        <view class="avatar-placeholder"></view>
      </view>
      <view class="user-info">
        <text class="user-name">用户</text>
        <text class="user-phone">{{ booking.userPhone || '138****8888' }}</text>
      </view>
      <view class="call-btn" @click="onCallUser"><image src="/static/icons/icon-phone.svg" class="call-icon" mode="aspectFit" /></view>
    </view>

    <!-- 预约详情 -->
    <view class="detail-card animate-slideUp">
      <view class="connection-wave detail-wave"></view>
      <view class="detail-header">
        <text class="booking-id">{{ booking._id }}</text>
        <view :class="['status-tag', status]">
          <text>{{ status === 'pending' ? '待确认' : status === 'confirmed' ? '已确认' : '已拒绝' }}</text>
        </view>
      </view>
      <view class="detail-content">
        <text class="booking-title">{{ booking.title || booking.merchantName }}</text>
        <view class="info-row">
          <image class="row-icon" src="/static/icons/icon-clipboard.svg" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">预约类型</text>
            <text class="info-value">{{ booking.type === 'friend' ? '好友活动' : '商家服务' }}</text>
          </view>
        </view>
        <view class="info-row" v-if="booking.activityType">
          <image class="row-icon" src="/static/icons/icon-booking.svg" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">活动类型</text>
            <text class="info-value">{{ booking.activityType }}</text>
          </view>
        </view>
        <view class="info-row" v-if="booking.serviceName">
          <image class="row-icon" src="/static/icons/icon-bell.svg" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">服务项目</text>
            <text class="info-value">{{ booking.serviceName }}</text>
          </view>
        </view>
        <view class="info-row" v-if="booking.staffName">
          <image class="row-icon" src="/static/icons/icon-friends.svg" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">服务人员</text>
            <text class="info-value">{{ booking.staffName }}</text>
          </view>
        </view>
        <view class="info-row">
          <image class="row-icon" src="/static/icons/icon-calendar.svg" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">预约时间</text>
            <text class="info-value">{{ booking.date }} {{ booking.time }}</text>
          </view>
        </view>
        <view class="info-row">
          <image class="row-icon" src="/static/icons/icon-clock.svg" mode="aspectFit" />
          <view class="info-content">
            <text class="info-label">创建时间</text>
            <text class="info-value">{{ booking.createdAt }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 操作按钮 -->
    <view class="action-buttons animate-slideUp" v-if="status === 'pending'">
      <button class="action-btn reject-btn" @click="onReject"><text>✕ 拒绝</text></button>
      <button class="action-btn confirm-btn" @click="onConfirm"><text>✓ 确认预约</text></button>
    </view>
    <view class="action-buttons animate-slideUp" v-if="status !== 'pending'">
      <button class="back-btn" @click="goBack">返回列表</button>
    </view>
  </view>
</template>

<script>
import { updateBookingStatus } from '@/utils/request'

export default {
  data() {
    return { booking: null, status: 'pending' }
  },
  onLoad(options) {
    // In real app, fetch booking by id from API
    // For now, use mock data from eventChannel or passed data
    const eventChannel = this.getOpenerEventChannel?.()
    if (eventChannel) {
      eventChannel.on('bookingData', (data) => {
        this.booking = data; this.status = data.status || 'pending'
      })
    }
    // Fallback: try to get from global/mock
    if (!this.booking) {
      const mockBooking = {
        _id: options.id || 'BK001', title: '男士剪发', merchantName: '造型工坊',
        type: 'merchant', serviceName: '男士剪发', staffName: '张师傅',
        date: '2025-01-20', time: '14:00', status: 'pending',
        createdAt: '2025-01-19 10:30', userPhone: '138****8888'
      }
      this.booking = mockBooking; this.status = mockBooking.status
    }
  },
  methods: {
    onConfirm() {
      uni.showModal({ title: '确认预约', content: '确定要确认这个预约吗？确认后将通知用户。', success: async (res) => {
        if (res.confirm) {
          try { await updateBookingStatus(this.booking._id, 'confirmed') } catch (e) {}
          this.status = 'confirmed'
          uni.showToast({ title: '已确认', icon: 'success' })
        }
      }})
    },
    onReject() {
      uni.showModal({ title: '拒绝预约', content: '确定要拒绝这个预约吗？', confirmColor: '#FF6B6B', success: async (res) => {
        if (res.confirm) {
          try { await updateBookingStatus(this.booking._id, 'cancelled') } catch (e) {}
          this.status = 'cancelled'
          uni.showToast({ title: '已拒绝', icon: 'none' })
        }
      }})
    },
    onCallUser() {
      uni.makePhoneCall({ phoneNumber: '13800008888', fail: () => uni.showToast({ title: '拨打失败', icon: 'none' }) })
    },
    goBack() { uni.navigateBack() }
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.06), transparent 50%), #F5F7FA; }
.status-bar { display: flex; flex-direction: column; align-items: center; padding: 60rpx 0 40rpx; }
.status-bar.pending { background: linear-gradient(180deg, rgba(253,203,110,0.15) 0%, transparent 100%); }
.status-bar.confirmed { background: linear-gradient(180deg, rgba(0,184,148,0.15) 0%, transparent 100%); }
.status-bar.cancelled { background: linear-gradient(180deg, rgba(208,208,208,0.15) 0%, transparent 100%); }
.status-icon { width: 120rpx; height: 120rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 16rpx; background: #fff; box-shadow: var(--shadow-md); }
.status-bar.pending .status-icon { box-shadow: 0 8rpx 30rpx rgba(253,203,110,0.3), 0 0 40rpx rgba(253,203,110,0.15); }
.status-bar.confirmed .status-icon { box-shadow: 0 8rpx 30rpx rgba(0,184,148,0.3), 0 0 40rpx rgba(0,184,148,0.15); }
.status-icon-img { width: 56rpx; height: 56rpx; }
.status-text { font-size: 32rpx; font-weight: 600; color: #333; }
.user-card { display: flex; align-items: center; margin: 0 30rpx 24rpx; padding: 24rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; box-shadow: var(--shadow-sm); }
.user-avatar { margin-right: 20rpx; }
.avatar-placeholder { width: 80rpx; height: 80rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.user-info { flex: 1; }
.user-name { font-size: 30rpx; font-weight: 500; color: #333; display: block; margin-bottom: 4rpx; }
.user-phone { font-size: 24rpx; color: #999; }
.call-btn { width: 72rpx; height: 72rpx; background: rgba(0,184,148,0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.call-icon { width: 36rpx; height: 36rpx; }
.detail-card { margin: 0 30rpx 32rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; overflow: hidden; box-shadow: var(--shadow-md); position: relative; }
.detail-wave { margin: 0; border-radius: 0; }
.detail-header { display: flex; align-items: center; justify-content: space-between; padding: 20rpx 24rpx; background: rgba(248,249,251,0.6); border-bottom: 1rpx solid #EEE; }
.booking-id { font-size: 24rpx; color: #999; font-family: monospace; }
.status-tag { padding: 6rpx 16rpx; border-radius: 12rpx; font-size: 22rpx; }
.status-tag.pending { background: rgba(253,203,110,0.15); color: #E17055; box-shadow: 0 0 8rpx rgba(253,203,110,0.3); }
.status-tag.confirmed { background: rgba(0,184,148,0.15); color: #00B894; box-shadow: 0 0 8rpx rgba(0,184,148,0.3); }
.status-tag.cancelled { background: rgba(153,153,153,0.15); color: #999; }
.detail-content { padding: 24rpx; }
.booking-title { font-size: 34rpx; font-weight: 600; color: #333; margin-bottom: 24rpx; display: block; }
.info-row { display: flex; align-items: flex-start; margin-bottom: 20rpx; }
.info-row:last-child { margin-bottom: 0; }
.row-icon { width: 32rpx; height: 32rpx; margin-right: 16rpx; margin-top: 4rpx; flex-shrink: 0; }
.info-content { flex: 1; display: flex; flex-direction: column; }
.info-label { font-size: 24rpx; color: #999; margin-bottom: 4rpx; }
.info-value { font-size: 28rpx; color: #333; }
.action-buttons { display: flex; gap: 24rpx; padding: 0 30rpx 40rpx; }
.action-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8rpx; height: 96rpx; border-radius: 48rpx; border: none; font-size: 32rpx; font-weight: 600; }
.reject-btn { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); color: #FF6B6B; border: 2rpx solid #FF6B6B; box-shadow: var(--shadow-sm); }
.confirm-btn { background: linear-gradient(135deg, #00B894 0%, #55EFC4 100%); color: #fff; box-shadow: 0 8rpx 24rpx rgba(0,184,148,0.35); }
.back-btn { flex: 1; height: 96rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 48rpx; font-size: 32rpx; font-weight: 600; }
</style>
