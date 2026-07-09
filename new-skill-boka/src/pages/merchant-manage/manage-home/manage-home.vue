<template>
  <view class="page-container">
    <!-- 统计卡片 -->
    <view class="stats-card animate-fadeIn">
      <view class="connection-wave stats-wave"></view>
      <view class="stats-header">
        <text class="stats-title">今日预约</text>
        <text class="stats-date">{{ stats.todayTotal }}个</text>
      </view>
      <view class="stats-grid">
        <view class="stat-item pending" @click="goBookingConfirm">
          <text class="stat-value">{{ stats.pending }}</text>
          <text class="stat-label">待确认</text>
        </view>
        <view class="stat-item confirmed" @click="goBookingList">
          <text class="stat-value">{{ stats.confirmed }}</text>
          <text class="stat-label">已确认</text>
        </view>
        <view class="stat-item completed" @click="goBookingList">
          <text class="stat-value">{{ stats.completed }}</text>
          <text class="stat-label">已完成</text>
        </view>
      </view>
    </view>

    <!-- 快捷操作 -->
    <view class="quick-actions animate-fadeIn">
      <view class="action-item" @click="goBookingConfirm">
        <view class="action-icon pending"><image src="/static/icons/icon-clock.svg" class="action-icon-img" mode="aspectFit" /></view>
        <text class="action-text">待确认预约</text>
        <view class="badge" v-if="stats.pending > 0"><text>{{ stats.pending }}</text></view>
      </view>
      <view class="action-item" @click="goBookingList">
        <view class="action-icon"><image src="/static/icons/icon-clipboard.svg" class="action-icon-img" mode="aspectFit" /></view>
        <text class="action-text">全部预约</text>
      </view>
    </view>

    <!-- 店铺管理 -->
    <view class="manage-section animate-fadeIn">
      <view class="section-header"><text class="section-title">店铺管理</text></view>
      <view class="manage-grid">
        <view class="manage-item staggered-item" @click="goMerchantInfo">
          <view class="manage-icon"><image src="/static/icons/icon-store.svg" class="manage-icon-img" mode="aspectFit" /></view>
          <text class="manage-text">店铺资料</text>
        </view>
        <view class="manage-item staggered-item" @click="goServices" :style="{ animationDelay: '0.05s' }">
          <view class="manage-icon"><image src="/static/icons/icon-bell.svg" class="manage-icon-img" mode="aspectFit" /></view>
          <text class="manage-text">服务项目</text>
        </view>
        <view class="manage-item staggered-item" @click="goStaff" :style="{ animationDelay: '0.1s' }">
          <view class="manage-icon"><image src="/static/icons/icon-friends.svg" class="manage-icon-img" mode="aspectFit" /></view>
          <text class="manage-text">技师管理</text>
        </view>
        <view class="manage-item staggered-item" :style="{ animationDelay: '0.15s' }">
          <view class="manage-icon"><image src="/static/icons/icon-chart.svg" class="manage-icon-img" mode="aspectFit" /></view>
          <text class="manage-text">数据统计</text>
        </view>
      </view>
    </view>

    <!-- 今日预约列表 -->
    <view class="section animate-fadeIn">
      <view class="section-header">
        <text class="section-title">今日预约</text>
        <text class="section-more" @click="goBookingList">查看全部</text>
      </view>
      <view class="booking-list" v-if="todayBookings.length > 0">
        <view class="booking-item staggered-item" v-for="(item, idx) in todayBookings" :key="item._id" :style="{ animationDelay: (idx * 0.06) + 's' }" @click="viewDetail(item._id)">
          <view class="booking-avatar">
            <view class="avatar-placeholder"></view>
          </view>
          <view class="booking-info">
            <view class="booking-header">
              <text class="booking-title">{{ item.title || item.merchantName }}</text>
              <view :class="['status-tag', item.status]"><text>{{ item.statusText }}</text></view>
            </view>
            <view class="booking-meta"><image src="/static/icons/icon-calendar.svg" class="meta-icon" mode="aspectFit" /><text>{{ item.date }} {{ item.time }}</text></view>
          </view>
          <view class="booking-actions" v-if="item.status === 'pending'">
            <view class="confirm-btn" @click.stop="onConfirmBooking(item._id)"><text>✓</text></view>
            <view class="reject-btn" @click.stop="onRejectBooking(item._id)"><text>✕</text></view>
          </view>
        </view>
      </view>
      <view class="empty-state" v-if="!loading && todayBookings.length === 0">
        <text class="empty-text">今日暂无预约</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getMerchantStats, getMerchantBookings, updateBookingStatus } from '@/utils/request'

export default {
  data() {
    return {
      stats: { todayTotal: 0, pending: 0, confirmed: 0, completed: 0 },
      todayBookings: [], loading: true
    }
  },
  onLoad() { this.loadData() },
  onShow() { this.loadData() },
  methods: {
    async loadData() {
      this.loading = true
      try {
        const [statsRes, bookingsRes] = await Promise.all([
          getMerchantStats(), getMerchantBookings({ status: 'pending', pageSize: 5 })
        ])
        if (statsRes.success) this.stats = statsRes.data
        if (bookingsRes.success) this.todayBookings = bookingsRes.data
      } catch (e) { console.error('加载数据失败:', e) }
      finally { this.loading = false }
    },
    goBookingList() { uni.navigateTo({ url: '/pages/merchant-manage/booking-list/booking-list' }) },
    goBookingConfirm() { uni.navigateTo({ url: '/pages/merchant-manage/booking-list/booking-list?status=pending' }) },
    goMerchantInfo() { uni.navigateTo({ url: '/pages/merchant-manage/info/info' }) },
    goServices() { uni.navigateTo({ url: '/pages/merchant-manage/services/services' }) },
    goStaff() { uni.navigateTo({ url: '/pages/merchant-manage/staff/staff' }) },
    async onConfirmBooking(id) {
      uni.showModal({ title: '确认预约', content: '确定要确认这个预约吗？', success: async (res) => {
        if (res.confirm) {
          uni.showLoading({ title: '确认中...' })
          const result = await updateBookingStatus(id, 'confirmed')
          uni.hideLoading()
          if (result.success) { uni.showToast({ title: '已确认', icon: 'success' }); this.loadData() }
          else uni.showToast({ title: '确认失败', icon: 'none' })
        }
      }})
    },
    async onRejectBooking(id) {
      uni.showModal({ title: '拒绝预约', content: '确定要拒绝这个预约吗？', confirmColor: '#FF6B6B', success: async (res) => {
        if (res.confirm) {
          uni.showLoading({ title: '处理中...' })
          const result = await updateBookingStatus(id, 'cancelled')
          uni.hideLoading()
          if (result.success) { uni.showToast({ title: '已拒绝', icon: 'none' }); this.loadData() }
          else uni.showToast({ title: '操作失败', icon: 'none' })
        }
      }})
    },
    viewDetail(id) { uni.navigateTo({ url: `/pages/merchant-manage/booking-confirm/booking-confirm?id=${id}` }) }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.06), transparent 50%), #F5F7FA; }
.stats-card { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 24rpx; padding: 32rpx; margin-bottom: 32rpx; box-shadow: 0 8rpx 40rpx rgba(91,127,255,0.3), 0 0 60rpx rgba(124,92,252,0.15); position: relative; overflow: hidden; }
.stats-wave { position: absolute; top: 0; left: 0; right: 0; z-index: 5; }
.stats-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 32rpx; }
.stats-title { font-size: 32rpx; font-weight: 600; color: #fff; }
.stats-date { font-size: 28rpx; color: rgba(255,255,255,0.8); }
.stats-grid { display: flex; gap: 20rpx; }
.stat-item { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 24rpx; background: rgba(255,255,255,0.2); border-radius: 16rpx; }
.stat-item.pending { background: rgba(253,203,110,0.3); }
.stat-item.confirmed { background: rgba(0,184,148,0.3); }
.stat-value { font-size: 48rpx; font-weight: 700; color: #fff; margin-bottom: 8rpx; }
.stat-label { font-size: 24rpx; color: rgba(255,255,255,0.9); }
.quick-actions { display: flex; gap: 24rpx; margin-bottom: 40rpx; }
.action-item { flex: 1; display: flex; align-items: center; padding: 28rpx 24rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; box-shadow: var(--shadow-sm); position: relative; }
.action-icon { width: 80rpx; height: 80rpx; display: flex; align-items: center; justify-content: center; background: rgba(91,127,255,0.1); border-radius: 20rpx; margin-right: 20rpx; }
.action-icon-img { width: 40rpx; height: 40rpx; }
.action-icon.pending { background: rgba(253,203,110,0.15); }
.action-text { font-size: 28rpx; color: #333; font-weight: 500; }
.badge { position: absolute; top: 16rpx; right: 16rpx; min-width: 36rpx; height: 36rpx; background: #FF6B6B; border-radius: 18rpx; display: flex; align-items: center; justify-content: center; padding: 0 10rpx; }
.badge text { font-size: 22rpx; color: #fff; font-weight: 600; }
.manage-section { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; padding: 24rpx; margin-bottom: 32rpx; box-shadow: var(--shadow-sm); }
.manage-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24rpx; }
.manage-item { display: flex; flex-direction: column; align-items: center; padding: 20rpx 0; }
.manage-icon { width: 88rpx; height: 88rpx; background: linear-gradient(135deg, rgba(91,127,255,0.1) 0%, rgba(124,92,252,0.1) 100%); border-radius: 24rpx; display: flex; align-items: center; justify-content: center; margin-bottom: 12rpx; }
.manage-icon-img { width: 44rpx; height: 44rpx; }
.manage-text { font-size: 24rpx; color: #333; }
.section { margin-bottom: 32rpx; }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24rpx; }
.section-title { font-size: 32rpx; font-weight: 600; color: #333; }
.section-more { font-size: 26rpx; color: #5B7FFF; }
.booking-list { display: flex; flex-direction: column; gap: 16rpx; }
.booking-item { display: flex; align-items: center; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; padding: 24rpx; box-shadow: var(--shadow-sm); }
.avatar-placeholder { width: 80rpx; height: 80rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 50%; }
.booking-info { flex: 1; }
.booking-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8rpx; }
.booking-title { font-size: 28rpx; font-weight: 500; color: #333; }
.status-tag { padding: 6rpx 16rpx; border-radius: 12rpx; font-size: 22rpx; }
.status-tag.pending { background: rgba(253,203,110,0.15); color: #E17055; }
.status-tag.confirmed { background: rgba(0,184,148,0.15); color: #00B894; }
.booking-meta { display: flex; align-items: center; gap: 8rpx; font-size: 24rpx; color: #999; }
.meta-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.booking-actions { display: flex; gap: 12rpx; margin-left: 16rpx; }
.confirm-btn, .reject-btn { width: 64rpx; height: 64rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28rpx; }
.confirm-btn { background: rgba(0,184,148,0.1); color: #00B894; }
.reject-btn { background: rgba(255,107,107,0.1); color: #FF6B6B; }
.empty-state { display: flex; flex-direction: column; align-items: center; padding: 80rpx 0; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; }
.empty-text { font-size: 28rpx; color: #999; }
</style>
