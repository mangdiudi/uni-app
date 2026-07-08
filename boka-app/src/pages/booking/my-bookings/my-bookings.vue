<template>
  <view class="page-container">
    <!-- 顶部Tab：我的预约 / 邀请我的 -->
    <view class="top-tab-bar">
      <view :class="['top-tab', bookingTab === 'mine' ? 'active' : '']" @click="switchTab('mine')">
        <text>我的预约</text>
      </view>
      <view :class="['top-tab', bookingTab === 'invited' ? 'active' : '']" @click="switchTab('invited')">
        <text>邀请我的</text>
      </view>
    </view>

    <view class="filter-bar animate-fadeIn">
      <scroll-view scroll-x>
        <view class="filter-list">
          <view :class="['filter-item', statusFilter === item.value ? 'active' : '']"
                v-for="item in statusOptions" :key="item.value"
                @click="onFilterChange(item.value)">
            <text>{{ item.label }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading && bookings.length === 0">
      <text class="loading-text">加载中...</text>
    </view>

    <view class="booking-list animate-fadeIn" v-if="!loading || bookings.length > 0">
      <view class="booking-card" v-for="item in bookings" :key="item._id" @click="viewDetail(item)">
        <view class="card-header">
          <view class="header-left">
            <view :class="['type-icon', item.type]"><image :src="item.type === 'friend' ? '/static/icons/icon-friends.svg' : '/static/icons/icon-store.svg'" mode="aspectFit" class="type-icon-img" /></view>
            <text class="card-type">{{ item.type === 'friend' ? '好友活动' : '商家预约' }}</text>
          </view>
          <view :class="['status-tag', item.status]"><text>{{ item.statusText }}</text></view>
        </view>
        <view class="card-content">
          <text class="card-title">{{ item.title || item.activityType || '活动' }}</text>
          <view class="card-meta" v-if="bookingTab === 'invited' && item.userId"><image src="/static/icons/icon-friends.svg" class="meta-icon" mode="aspectFit" /><text>{{ item.userId.nickName || '好友' }} 邀请你</text></view>
          <view class="card-meta"><image src="/static/icons/icon-calendar.svg" class="meta-icon" mode="aspectFit" /><text>{{ item.date }} {{ item.time }}</text></view>
          <view class="card-meta" v-if="item.locationName"><image src="/static/icons/icon-location.svg" class="meta-icon" mode="aspectFit" /><text>{{ item.locationName }}</text></view>
          <view class="card-meta" v-if="item.activityType"><image src="/static/icons/icon-booking.svg" class="meta-icon" mode="aspectFit" /><text>{{ item.activityType }}</text></view>
        </view>
        <view class="card-footer">
          <text class="create-time">{{ formatDate(item.createdAt) }}</text>
          <view class="footer-actions">
            <!-- 邀请我的：接受/拒绝 -->
            <template v-if="bookingTab === 'invited' && item.status === 'pending'">
              <view class="action-btn accept" @click.stop="onAcceptInvite(item._id)"><text>接受</text></view>
              <view class="action-btn reject" @click.stop="onRejectInvite(item._id)"><text>拒绝</text></view>
            </template>
            <!-- 我的预约：取消 -->
            <view class="action-btn cancel" v-if="bookingTab === 'mine' && item.status === 'pending'" @click.stop="onCancelBooking(item._id)"><text>取消</text></view>
            <view class="action-btn rebook" v-if="item.status === 'completed' || item.status === 'cancelled'" @click.stop="onRebook(item)"><text>再次预约</text></view>
          </view>
        </view>
      </view>
    </view>

    <view class="empty-state" v-if="!loading && bookings.length === 0 && !loadError">
      <image src="/static/icons/icon-clipboard.svg" class="empty-icon-img" mode="aspectFit" />
      <text class="empty-text" v-if="bookingTab === 'mine'">暂无预约记录</text>
      <text class="empty-text" v-else>暂无好友邀请</text>
      <button class="empty-btn" v-if="bookingTab === 'mine'" @click="goBooking">去预约</button>
    </view>

    <!-- 网络错误重试 -->
    <view class="error-state" v-if="loadError">
      <image src="/static/icons/icon-warning.svg" class="error-icon-img" mode="aspectFit" />
      <text class="error-text">网络加载失败</text>
      <view class="retry-btn" @click="loadBookings(true)"><text>点击重试</text></view>
    </view>
  </view>
</template>

<script>
import { getUserBookings, getInvitedBookings, updateBookingStatus, respondBooking } from '@/utils/request'
import { checkLogin } from '@/utils/guard'

export default {
  data() {
    return {
      statusFilter: 'all',
      bookingTab: 'mine',
      statusOptions: [
        { value: 'all', label: '全部' }, { value: 'pending', label: '待确认' },
        { value: 'confirmed', label: '已确认' }, { value: 'completed', label: '已完成' },
        { value: 'cancelled', label: '已取消' }
      ],
      bookings: [], loading: false, loadError: false, page: 1, pageSize: 10, total: 0, hasMore: true
    }
  },
  onShow() { if (!checkLogin()) return; this.loadBookings(true) },
  onReachBottom() { this.loadBookings(false) },
  onPullDownRefresh() { this.loadBookings(true); uni.stopPullDownRefresh() },
  methods: {
    switchTab(tab) {
      this.bookingTab = tab
      this.statusFilter = 'all'
      this.loadBookings(true)
    },
    async loadBookings(refresh = false) {
      if (this.loading) return
      if (!refresh && !this.hasMore) return
      this.loading = true
      this.loadError = false
      try {
        const page = refresh ? 1 : this.page
        const fetcher = this.bookingTab === 'invited' ? getInvitedBookings : getUserBookings
        const res = await fetcher({ status: this.statusFilter, page, pageSize: this.pageSize })
        if (res.success) {
          const bookings = refresh ? res.data : [...this.bookings, ...res.data]
          this.bookings = bookings; this.total = res.total; this.page = page + 1
          this.hasMore = bookings.length < res.total
        }
      } catch (e) {
        console.error('加载预约列表失败:', e)
        this.loadError = true
      } finally { this.loading = false }
    },
    onFilterChange(value) { this.statusFilter = value; this.loadBookings(true) },
    viewDetail(item) {
      if (item.type === 'friend') uni.showToast({ title: '好友活动详情开发中', icon: 'none' })
      else uni.navigateTo({ url: `/pages/merchant/booking-pending/booking-pending?bookingId=${item._id}` })
    },
    onCancelBooking(id) {
      uni.showModal({ title: '取消预约', content: '确定要取消这个预约吗？', confirmColor: '#FF6B6B', success: async (res) => {
        if (res.confirm) {
          uni.showLoading({ title: '取消中...' })
          const result = await updateBookingStatus(id, 'cancelled')
          uni.hideLoading()
          if (result.success) { uni.showToast({ title: '已取消', icon: 'success' }); this.loadBookings(true) }
          else uni.showToast({ title: '取消失败', icon: 'none' })
        }
      }})
    },
    onRebook(item) {
      if (item.type === 'friend') uni.navigateTo({ url: '/pages/friend/select-activity/select-activity' })
      else uni.navigateTo({ url: `/pages/merchant/booking-form/booking-form?merchantId=${item.merchantId}` })
    },
    async onAcceptInvite(id) {
      console.log('[预约] 接受邀请, id:', id)
      uni.showModal({ title: '接受邀请', content: '确定接受这个邀请吗？', success: async (res) => {
        if (res.confirm) {
          uni.showLoading({ title: '处理中...' })
          try {
            const result = await respondBooking(id, 'accepted')
            uni.hideLoading()
            if (result.success) {
              uni.showToast({ title: '已接受邀请', icon: 'success' })
              this.loadBookings(true)
            } else {
              uni.showToast({ title: result.errMsg || '操作失败', icon: 'none' })
            }
          } catch (e) {
            uni.hideLoading()
            console.error('[预约] 接受失败:', e)
            uni.showToast({ title: e.message || '操作失败', icon: 'none' })
          }
        }
      }})
    },
    async onRejectInvite(id) {
      console.log('[预约] 拒绝邀请, id:', id)
      uni.showModal({ title: '拒绝邀请', content: '确定拒绝这个邀请吗？', confirmColor: '#FF6B6B', success: async (res) => {
        if (res.confirm) {
          uni.showLoading({ title: '处理中...' })
          try {
            const result = await respondBooking(id, 'rejected')
            uni.hideLoading()
            if (result.success) {
              uni.showToast({ title: '已拒绝邀请', icon: 'none' })
              this.loadBookings(true)
            } else {
              uni.showToast({ title: result.errMsg || '操作失败', icon: 'none' })
            }
          } catch (e) {
            uni.hideLoading()
            console.error('[预约] 拒绝失败:', e)
            uni.showToast({ title: e.message || '操作失败', icon: 'none' })
          }
        }
      }})
    },
    goBooking() { uni.switchTab({ url: '/pages/index/index' }) },
    formatDate(dateStr) {
      if (!dateStr) return ''
      const d = new Date(dateStr)
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      const h = String(d.getHours()).padStart(2, '0')
      const min = String(d.getMinutes()).padStart(2, '0')
      return `${m}-${day} ${h}:${min}`
    }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; min-height: 100vh; background: #F5F7FA; }
.top-tab-bar { display: flex; background: #fff; border-radius: 20rpx; padding: 8rpx; margin-bottom: 24rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.05); }
.top-tab { flex: 1; text-align: center; padding: 20rpx 0; font-size: 28rpx; color: #666; border-radius: 16rpx; }
.top-tab.active { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; font-weight: 500; }
.filter-bar { margin-bottom: 24rpx; }
.filter-list { display: inline-flex; gap: 16rpx; }
.filter-item { display: inline-flex; padding: 16rpx 28rpx; background: #fff; border-radius: 24rpx; font-size: 26rpx; color: #666; box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.04); }
.filter-item.active { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; font-weight: 500; }
.booking-list { display: flex; flex-direction: column; gap: 20rpx; }
.booking-card { background: #fff; border-radius: 20rpx; overflow: hidden; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.05); }
.card-header { display: flex; align-items: center; justify-content: space-between; padding: 20rpx 24rpx; background: #F8F9FB; border-bottom: 1rpx solid #EEE; }
.header-left { display: flex; align-items: center; }
.type-icon { width: 48rpx; height: 48rpx; border-radius: 12rpx; display: flex; align-items: center; justify-content: center; margin-right: 12rpx; font-size: 28rpx; }
.type-icon.friend { background: rgba(91,127,255,0.15); }
.type-icon.merchant { background: rgba(255,112,67,0.15); }
.card-type { font-size: 24rpx; color: #666; }
.status-tag { padding: 6rpx 16rpx; border-radius: 12rpx; font-size: 22rpx; }
.status-tag.pending { background: rgba(253,203,110,0.15); color: #E17055; }
.status-tag.confirmed { background: rgba(0,184,148,0.15); color: #00B894; }
.status-tag.completed { background: rgba(153,153,153,0.15); color: #999; }
.status-tag.cancelled { background: rgba(153,153,153,0.15); color: #999; }
.card-content { padding: 24rpx; }
.card-title { font-size: 32rpx; font-weight: 600; color: #333; margin-bottom: 16rpx; display: block; }
.card-meta { display: flex; align-items: center; margin-bottom: 12rpx; font-size: 26rpx; color: #666; gap: 8rpx; }
.meta-icon { width: 32rpx; height: 32rpx; flex-shrink: 0; }
.type-icon-img { width: 28rpx; height: 28rpx; }
.card-footer { display: flex; align-items: center; justify-content: space-between; padding: 16rpx 24rpx; background: #F8F9FB; border-top: 1rpx solid #EEE; }
.create-time { font-size: 22rpx; color: #999; }
.footer-actions { display: flex; gap: 16rpx; }
.action-btn { padding: 10rpx 24rpx; border-radius: 16rpx; font-size: 24rpx; }
.action-btn.cancel { background: rgba(255,107,107,0.1); color: #FF6B6B; }
.action-btn.accept { background: rgba(0,184,148,0.1); color: #00B894; }
.action-btn.reject { background: rgba(255,107,107,0.1); color: #FF6B6B; }
.action-btn.rebook { background: rgba(91,127,255,0.1); color: #5B7FFF; }
.empty-state { display: flex; flex-direction: column; align-items: center; padding: 120rpx 0; background: #fff; border-radius: 20rpx; }
.empty-icon-img { width: 120rpx; height: 120rpx; margin-bottom: 24rpx; }
.empty-text { font-size: 28rpx; color: #999; margin-bottom: 32rpx; }
.empty-btn { width: 240rpx; height: 80rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 40rpx; font-size: 28rpx; font-weight: 600; }
.loading-state { display: flex; align-items: center; justify-content: center; padding: 120rpx 0; }
.loading-text { font-size: 28rpx; color: #999; }
.error-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 120rpx 0; }
.error-icon-img { width: 80rpx; height: 80rpx; margin-bottom: 16rpx; }
.error-text { font-size: 28rpx; color: #999; margin-bottom: 24rpx; }
.retry-btn { padding: 16rpx 48rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 40rpx; }
.retry-btn text { color: #fff; font-size: 28rpx; }
</style>
