<template>
  <view class="page-container">
    <!-- 状态筛选 -->
    <view class="filter-bar animate-fadeIn">
      <scroll-view scroll-x class="filter-scroll">
        <view class="filter-list">
          <view :class="['filter-item', statusFilter === item.value ? 'active' : '']"
                v-for="item in statusOptions" :key="item.value"
                @click="onFilterChange(item.value)">
            <text>{{ item.label }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 预约列表 -->
    <view class="booking-list animate-fadeIn">
      <view class="booking-item staggered-item" v-for="(item, idx) in bookings" :key="item._id"
            :style="{ animationDelay: (idx * 0.06) + 's' }" @click="viewDetail(item._id)">
        <view class="booking-avatar">
          <view class="avatar-placeholder"></view>
        </view>
        <view class="booking-info">
          <view class="booking-header">
            <text class="booking-title">{{ item.title || item.merchantName }}</text>
            <view :class="['status-tag', item.status]"><text>{{ item.statusText }}</text></view>
          </view>
          <view class="booking-detail">
            <text class="detail-text" v-if="item.activityType">{{ item.activityType }}</text>
            <text class="detail-text" v-if="item.serviceName">{{ item.serviceName }}</text>
          </view>
          <view class="booking-meta"><image src="/static/icons/icon-calendar.svg" class="meta-icon" mode="aspectFit" /><text>{{ item.date }} {{ item.time }}</text></view>
        </view>
        <view class="booking-actions" v-if="item.status === 'pending'">
          <view class="confirm-btn" @click.stop="onConfirmBooking(item._id)"><text>✓</text></view>
          <view class="reject-btn" @click.stop="onRejectBooking(item._id)"><text>✕</text></view>
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-if="!loading && bookings.length === 0">
      <image src="/static/icons/icon-clipboard.svg" class="empty-icon-img" mode="aspectFit" />
      <text class="empty-text">暂无预约记录</text>
    </view>
  </view>
</template>

<script>
import { getMerchantBookings, updateBookingStatus } from '@/utils/request'

export default {
  data() {
    return {
      statusFilter: 'all',
      statusOptions: [
        { value: 'all', label: '全部' }, { value: 'pending', label: '待确认' },
        { value: 'confirmed', label: '已确认' }, { value: 'completed', label: '已完成' },
        { value: 'cancelled', label: '已取消' }
      ],
      bookings: [], loading: false, page: 1, pageSize: 10, total: 0, hasMore: true
    }
  },
  onLoad(options) {
    if (options.status) this.statusFilter = options.status
    this.loadBookings(true)
  },
  onPullDownRefresh() { this.loadBookings(true); uni.stopPullDownRefresh() },
  onReachBottom() { this.loadBookings(false) },
  methods: {
    async loadBookings(refresh = false) {
      if (this.loading) return
      if (!refresh && !this.hasMore) return
      this.loading = true
      try {
        const page = refresh ? 1 : this.page
        const res = await getMerchantBookings({ status: this.statusFilter, page, pageSize: this.pageSize })
        if (res.success) {
          const bookings = refresh ? res.data : [...this.bookings, ...res.data]
          this.bookings = bookings; this.total = res.total; this.page = page + 1
          this.hasMore = bookings.length < res.total
        }
      } catch (e) { console.error('加载预约列表失败:', e) }
      finally { this.loading = false }
    },
    onFilterChange(value) { this.statusFilter = value; this.loadBookings(true) },
    async onConfirmBooking(id) {
      uni.showModal({ title: '确认预约', content: '确定要确认这个预约吗？', success: async (res) => {
        if (res.confirm) {
          uni.showLoading({ title: '确认中...' })
          const result = await updateBookingStatus(id, 'confirmed')
          uni.hideLoading()
          if (result.success) { uni.showToast({ title: '已确认', icon: 'success' }); this.loadBookings(true) }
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
          if (result.success) { uni.showToast({ title: '已拒绝', icon: 'none' }); this.loadBookings(true) }
          else uni.showToast({ title: '操作失败', icon: 'none' })
        }
      }})
    },
    viewDetail(id) { uni.navigateTo({ url: `/pages/merchant-manage/booking-confirm/booking-confirm?id=${id}` }) }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; }
.filter-bar { margin-bottom: 24rpx; }
.filter-scroll { white-space: nowrap; margin: 0 -30rpx; padding: 0 30rpx; }
.filter-list { display: inline-flex; gap: 16rpx; }
.filter-item { display: inline-flex; padding: 16rpx 28rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; font-size: 26rpx; color: #666; box-shadow: 0 2rpx 8rpx rgba(91,127,255,0.08); }
.filter-item.active { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; font-weight: 500; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.3); }
.booking-list { display: flex; flex-direction: column; gap: 16rpx; }
.booking-item { display: flex; align-items: center; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; padding: 24rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.booking-avatar { margin-right: 20rpx; }
.avatar-placeholder { width: 80rpx; height: 80rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 50%; }
.booking-info { flex: 1; }
.booking-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8rpx; }
.booking-title { font-size: 30rpx; font-weight: 500; color: #333; }
.status-tag { padding: 6rpx 16rpx; border-radius: 12rpx; font-size: 22rpx; }
.status-tag.pending { background: rgba(253,203,110,0.15); color: #E17055; box-shadow: 0 0 12rpx rgba(253,203,110,0.4); }
.status-tag.confirmed { background: rgba(0,184,148,0.15); color: #00B894; box-shadow: 0 0 12rpx rgba(0,184,148,0.4); }
.status-tag.completed { background: rgba(153,153,153,0.15); color: #999; }
.status-tag.cancelled { background: rgba(153,153,153,0.15); color: #999; }
.booking-detail { margin-bottom: 8rpx; }
.detail-text { font-size: 24rpx; color: #666; margin-right: 16rpx; }
.booking-meta { display: flex; align-items: center; gap: 8rpx; font-size: 24rpx; color: #999; }
.meta-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.booking-actions { display: flex; gap: 12rpx; margin-left: 16rpx; }
.confirm-btn, .reject-btn { width: 64rpx; height: 64rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 28rpx; }
.confirm-btn { background: rgba(0,184,148,0.1); color: #00B894; }
.reject-btn { background: rgba(255,107,107,0.1); color: #FF6B6B; }
.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 120rpx 0; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.empty-icon-img { width: 100rpx; height: 100rpx; margin-bottom: 24rpx; }
.empty-text { font-size: 28rpx; color: #999; }
</style>
