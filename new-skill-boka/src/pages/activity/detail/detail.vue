<template>
  <view class="page-container">
    <!-- 状态栏占位 -->
    <view class="status-bar"></view>
    <!-- 自定义导航栏 -->
    <view class="custom-nav">
      <view class="nav-back" @click="goBack">
        <text class="back-arrow">←</text>
      </view>
      <text class="nav-title">活动详情</text>
      <view class="nav-placeholder"></view>
    </view>
    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading">
      <view class="skeleton-card">
        <view class="skeleton skeleton-title"></view>
        <view class="skeleton skeleton-meta"></view>
        <view class="skeleton skeleton-meta short"></view>
        <view class="skeleton skeleton-meta"></view>
      </view>
      <view class="skeleton-card">
        <view class="skeleton skeleton-section-title"></view>
        <view class="skeleton-avatar-row">
          <view class="skeleton skeleton-avatar" v-for="n in 3" :key="n"></view>
        </view>
      </view>
    </view>

    <!-- 活动详情 -->
    <view v-if="!loading && activity" class="detail-body animate-fadeIn">
      <!-- 头部信息卡 -->
      <view class="hero-card">
        <view class="hero-type-badge">
          <image src="/static/icons/icon-friends.svg" class="badge-icon" mode="aspectFit" />
          <text>{{ activity.activityType || '公开活动' }}</text>
        </view>
        <text class="hero-title">{{ activity.title }}</text>
        <view class="hero-status" :class="activity.status">
          <text>{{ activity.statusText }}</text>
        </view>
      </view>

      <!-- 基本信息 -->
      <view class="info-card">
        <view class="info-item">
          <view class="info-icon-wrap"><image src="/static/icons/icon-calendar.svg" class="info-icon-img" mode="aspectFit" /></view>
          <view class="info-detail">
            <text class="info-label">活动时间</text>
            <text class="info-value">{{ activity.date }} {{ activity.time }}</text>
          </view>
        </view>
        <view class="info-item" v-if="activity.locationName">
          <view class="info-icon-wrap"><image src="/static/icons/icon-location.svg" class="info-icon-img" mode="aspectFit" /></view>
          <view class="info-detail">
            <text class="info-label">活动地点</text>
            <text class="info-value">{{ activity.locationName }}</text>
            <text class="info-sub" v-if="activity.locationAddress">{{ activity.locationAddress }}</text>
          </view>
        </view>
        <view class="info-item">
          <view class="info-icon-wrap"><image src="/static/icons/icon-money.svg" class="info-icon-img" mode="aspectFit" /></view>
          <view class="info-detail">
            <text class="info-label">费用模式</text>
            <text class="info-value">{{ costModeText }}</text>
          </view>
        </view>
        <view class="info-item" v-if="activity.remark">
          <view class="info-icon-wrap"><image src="/static/icons/icon-note.svg" class="info-icon-img" mode="aspectFit" /></view>
          <view class="info-detail">
            <text class="info-label">备注</text>
            <text class="info-value">{{ activity.remark }}</text>
          </view>
        </view>
      </view>

      <!-- 地图 -->
      <view class="map-card" v-if="activity.latitude && activity.longitude" @click="onOpenMap">
        <map class="detail-map" :latitude="activity.latitude" :longitude="activity.longitude"
             :markers="mapMarkers" :scale="16" :show-location="true"></map>
        <view class="map-nav-tip"><text>点击地图可导航前往</text></view>
      </view>

      <!-- 参与者列表 -->
      <view class="joiners-card">
        <view class="joiners-header">
          <text class="joiners-title">已报名</text>
          <text class="joiners-count">{{ activity.joiners.length }}/{{ activity.maxParticipants }}人</text>
        </view>
        <!-- 进度条 -->
        <view class="progress-bar">
          <view class="progress-fill" :style="{ width: progressPercent + '%' }"></view>
        </view>
        <!-- 参与者头像列表 -->
        <view class="joiners-list">
          <view class="joiner-item" v-for="joiner in activity.joiners" :key="joiner.userId ? joiner.userId._id || joiner.userId : joiner._id">
            <view class="joiner-avatar">
              <image :src="(joiner.userId ? joiner.userId.avatarUrl : joiner.avatarUrl) || '/static/avatar-default.png'" mode="aspectFill" />
              <view class="joiner-organizer-badge" v-if="isOrganizer(joiner)"><text>发起</text></view>
            </view>
            <text class="joiner-name">{{ joiner.userId ? joiner.userId.nickName : joiner.nickName }}</text>
          </view>
          <!-- 空位 -->
          <view class="joiner-item empty" v-for="n in emptySlots" :key="'empty-' + n">
            <view class="joiner-avatar empty-slot"><text>?</text></view>
            <text class="joiner-name placeholder">等你来</text>
          </view>
        </view>
      </view>

      <!-- 发起者信息 -->
      <view class="organizer-card" v-if="activity.userId">
        <text class="organizer-label">发起者</text>
        <view class="organizer-info">
          <view class="organizer-avatar">
            <image :src="activity.userId.avatarUrl || '/static/avatar-default.png'" mode="aspectFill" />
          </view>
          <text class="organizer-name">{{ activity.userId.nickName }}</text>
        </view>
      </view>
    </view>

    <!-- 底部操作栏 -->
    <view class="bottom-bar safe-area-bottom" v-if="!loading && activity">
      <!-- 发起者：可以取消活动或再次分享 -->
      <template v-if="isOwner">
        <view class="bottom-tip owner-tip"><text>这是你发起的活动，可分享到群</text></view>
        <view class="bottom-actions">
          <view class="action-cancel" v-if="activity.status === 'open'" @click="onCancelActivity"><text>取消活动</text></view>
          <button open-type="share" class="action-share-btn">
            <image src="/static/icons/icon-share.svg" class="share-ico" mode="aspectFit" />
            <text>分享到群</text>
          </button>
        </view>
      </template>
      <!-- 已报名：退出按钮 -->
      <template v-else-if="hasJoined">
        <view class="bottom-tip joined-tip"><text>你已报名，期待你的参与！</text></view>
        <view class="action-leave" @click="onLeave"><text>退出报名</text></view>
      </template>
      <!-- 未报名：报名按钮 -->
      <template v-else>
        <view class="action-join" v-if="activity.status === 'open'" @click="onJoin">
          <text>我要参加</text>
        </view>
        <view class="action-disabled" v-else><text>{{ activity.statusText }}</text></view>
      </template>
    </view>

    <!-- 登录提示（未登录时） -->
    <view class="login-prompt" v-if="!loading && !isLoggedIn">
      <text class="login-text">登录后即可报名</text>
      <button class="login-btn" @click="goLogin"><text>微信快捷登录</text></button>
    </view>
  </view>
</template>

<script>
import { getActivityDetail, joinActivity, leaveActivity, cancelActivity } from '@/utils/request'
import { checkLogin } from '@/utils/guard'

export default {
  data() {
    return {
      activityId: '',
      activity: null,
      hasJoined: false,
      isOwner: false,
      loading: true,
      isLoggedIn: false
    }
  },
  computed: {
    costModeText() {
      const map = { aa: 'AA制', treat: '发起者请客', free: '免费' }
      return map[this.activity?.costMode] || 'AA制'
    },
    progressPercent() {
      if (!this.activity) return 0
      return Math.min(100, (this.activity.joiners.length / this.activity.maxParticipants) * 100)
    },
    emptySlots() {
      if (!this.activity) return 0
      return Math.max(0, this.activity.maxParticipants - this.activity.joiners.length)
    },
    mapMarkers() {
      if (!this.activity || !this.activity.latitude) return []
      return [{
        id: 1,
        latitude: this.activity.latitude,
        longitude: this.activity.longitude,
        title: this.activity.locationName,
        callout: {
          content: this.activity.locationName,
          display: 'ALWAYS',
          fontSize: 12,
          borderRadius: 4,
          bgColor: '#fff',
          padding: 6
        },
        width: 28,
        height: 28
      }]
    }
  },
  onLoad(options) {
    this.activityId = options.id || ''
    this.isLoggedIn = !!uni.getStorageSync('token')
    if (this.activityId) this.loadDetail()
  },
  onShow() {
    this.isLoggedIn = !!uni.getStorageSync('token')
    if (this.activityId) this.loadDetail()
  },
  // 微信分享配置
  onShareAppMessage() {
    if (!this.activity) return {}
    const remaining = this.activity.maxParticipants - this.activity.joiners.length
    const title = remaining > 0
      ? `🎯 ${this.activity.title} · 还差${remaining}人`
      : `${this.activity.title} · ${this.activity.statusText}`
    return {
      title,
      path: `/pages/activity/detail/detail?id=${this.activityId}`,
      imageUrl: '/static/banner.png'
    }
  },
  methods: {
    async loadDetail() {
      this.loading = true
      try {
        const res = await getActivityDetail(this.activityId)
        if (res.success) {
          this.activity = res.data
          this.hasJoined = res.hasJoined
          this.isOwner = res.isOwner
        }
      } catch (e) {
        console.error('加载活动详情失败:', e)
        uni.showToast({ title: '活动不存在或已被删除', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    isOrganizer(joiner) {
      if (!this.activity) return false
      const joinerId = joiner.userId ? (joiner.userId._id || joiner.userId) : joiner._id
      const ownerId = this.activity.userId ? (this.activity.userId._id || this.activity.userId) : ''
      return String(joinerId) === String(ownerId)
    },
    async onJoin() {
      if (!checkLogin()) {
        uni.navigateTo({ url: '/pages/login/login' })
        return
      }
      uni.showLoading({ title: '报名中...' })
      try {
        const res = await joinActivity(this.activityId)
        uni.hideLoading()
        if (res.success) {
          uni.showToast({ title: '报名成功！', icon: 'success' })
          this.loadDetail()
        }
      } catch (e) {
        uni.hideLoading()
        uni.showToast({ title: e.message || '报名失败', icon: 'none' })
      }
    },
    async onLeave() {
      uni.showModal({
        title: '退出报名',
        content: '确定要退出这个活动吗？',
        confirmColor: '#FF6B6B',
        success: async (res) => {
          if (res.confirm) {
            uni.showLoading({ title: '退出中...' })
            try {
              const result = await leaveActivity(this.activityId)
              uni.hideLoading()
              if (result.success) {
                uni.showToast({ title: '已退出', icon: 'success' })
                this.loadDetail()
              }
            } catch (e) {
              uni.hideLoading()
              uni.showToast({ title: e.message || '退出失败', icon: 'none' })
            }
          }
        }
      })
    },
    async onCancelActivity() {
      uni.showModal({
        title: '取消活动',
        content: '取消后所有参与者会收到通知，确定要取消吗？',
        confirmColor: '#FF6B6B',
        success: async (res) => {
          if (res.confirm) {
            uni.showLoading({ title: '取消中...' })
            try {
              const result = await cancelActivity(this.activityId)
              uni.hideLoading()
              if (result.success) {
                uni.showToast({ title: '活动已取消', icon: 'none' })
                this.loadDetail()
              }
            } catch (e) {
              uni.hideLoading()
              uni.showToast({ title: e.message || '取消失败', icon: 'none' })
            }
          }
        }
      })
    },
    onOpenMap() {
      // #ifdef MP-WEIXIN
      if (this.activity && this.activity.latitude) {
        uni.openLocation({
          latitude: this.activity.latitude,
          longitude: this.activity.longitude,
          name: this.activity.locationName,
          address: this.activity.locationAddress,
          scale: 18
        })
      }
      // #endif
    },
    goLogin() {
      uni.navigateTo({ url: '/pages/login/login' })
    },
    goBack() {
      const pages = getCurrentPages()
      if (pages.length > 1) {
        uni.navigateBack()
      } else {
        uni.switchTab({ url: '/pages/index/index' })
      }
    }
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), #F5F7FA; padding-bottom: 200rpx; }
.status-bar { height: var(--status-bar-height, 44rpx); }
.custom-nav { display: flex; align-items: center; justify-content: space-between; padding: 16rpx 30rpx; background: rgba(255,255,255,0.8); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); }
.nav-back { width: 60rpx; height: 60rpx; display: flex; align-items: center; justify-content: center; background: rgba(91,127,255,0.08); border-radius: 50%; }
.back-arrow { font-size: 32rpx; color: #5B7FFF; }
.nav-title { font-size: 32rpx; font-weight: 600; color: #333; }
.nav-placeholder { width: 60rpx; }

/* 加载骨架 */
.loading-state { padding: 30rpx; }
.skeleton-card { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; padding: 32rpx; margin-bottom: 20rpx; }
.skeleton { background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%); border-radius: 8rpx; animation: shimmer 1.5s infinite; }
.skeleton-title { height: 48rpx; width: 70%; margin-bottom: 24rpx; }
.skeleton-meta { height: 28rpx; width: 90%; margin-bottom: 16rpx; }
.skeleton-meta.short { width: 50%; }
.skeleton-section-title { height: 32rpx; width: 40%; margin-bottom: 24rpx; }
.skeleton-avatar-row { display: flex; gap: 20rpx; }
.skeleton-avatar { width: 80rpx; height: 80rpx; border-radius: 50%; }
@keyframes shimmer { 0% { opacity: 0.5; } 50% { opacity: 1; } 100% { opacity: 0.5; } }

/* 详情主体 */
.detail-body { padding: 30rpx; }

/* 头部卡片 */
.hero-card { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 24rpx; padding: 40rpx 32rpx; margin-bottom: 24rpx; box-shadow: 0 12rpx 40rpx rgba(91,127,255,0.3); position: relative; overflow: hidden; }
.hero-card::after { content: ''; position: absolute; top: -40rpx; right: -40rpx; width: 200rpx; height: 200rpx; border-radius: 50%; background: rgba(255,255,255,0.08); }
.hero-type-badge { display: inline-flex; align-items: center; gap: 8rpx; background: rgba(255,255,255,0.2); padding: 8rpx 20rpx; border-radius: 16rpx; margin-bottom: 20rpx; }
.badge-icon { width: 24rpx; height: 24rpx; }
.hero-type-badge text { font-size: 22rpx; color: rgba(255,255,255,0.9); }
.hero-title { font-size: 40rpx; font-weight: 700; color: #fff; margin-bottom: 16rpx; display: block; line-height: 1.3; }
.hero-status { display: inline-flex; padding: 6rpx 18rpx; border-radius: 12rpx; font-size: 22rpx; }
.hero-status.open { background: rgba(255,255,255,0.25); }
.hero-status.open text { color: #fff; }
.hero-status.full { background: rgba(253,203,110,0.3); }
.hero-status.full text { color: #F0A830; }
.hero-status.cancelled { background: rgba(255,107,107,0.2); }
.hero-status.cancelled text { color: rgba(255,255,255,0.7); }

/* 信息卡片 */
.info-card { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; padding: 8rpx 0; margin-bottom: 24rpx; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.06); }
.info-item { display: flex; align-items: flex-start; padding: 24rpx 32rpx; gap: 20rpx; border-bottom: 1rpx solid #F5F5F5; }
.info-item:last-child { border-bottom: none; }
.info-icon-wrap { width: 60rpx; height: 60rpx; background: rgba(91,127,255,0.08); border-radius: 16rpx; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.info-icon-img { width: 32rpx; height: 32rpx; }
.info-detail { flex: 1; display: flex; flex-direction: column; gap: 4rpx; }
.info-label { font-size: 22rpx; color: #999; }
.info-value { font-size: 28rpx; color: #333; font-weight: 500; }
.info-sub { font-size: 24rpx; color: #999; }

/* 地图 */
.map-card { border-radius: 20rpx; overflow: hidden; margin-bottom: 24rpx; background: rgba(255,255,255,0.72); border: 1rpx solid rgba(255,255,255,0.5); box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.06); }
.detail-map { width: 100%; height: 320rpx; }
.map-nav-tip { padding: 16rpx; text-align: center; font-size: 22rpx; color: #999; background: rgba(248,249,251,0.8); }

/* 参与者卡片 */
.joiners-card { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; padding: 32rpx; margin-bottom: 24rpx; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.06); }
.joiners-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20rpx; }
.joiners-title { font-size: 30rpx; font-weight: 600; color: #333; }
.joiners-count { font-size: 26rpx; color: #5B7FFF; font-weight: 500; }
.progress-bar { height: 12rpx; background: #F0F2F5; border-radius: 6rpx; margin-bottom: 28rpx; overflow: hidden; }
.progress-fill { height: 100%; background: linear-gradient(90deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 6rpx; transition: width 0.5s ease; }
.joiners-list { display: flex; flex-wrap: wrap; gap: 24rpx; }
.joiner-item { display: flex; flex-direction: column; align-items: center; width: 120rpx; gap: 8rpx; }
.joiner-avatar { width: 88rpx; height: 88rpx; border-radius: 50%; overflow: hidden; position: relative; border: 3rpx solid rgba(91,127,255,0.15); }
.joiner-avatar image { width: 100%; height: 100%; }
.joiner-organizer-badge { position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #5B7FFF, #7C5CFC); padding: 2rpx 12rpx; border-radius: 10rpx; }
.joiner-organizer-badge text { font-size: 18rpx; color: #fff; white-space: nowrap; }
.joiner-name { font-size: 22rpx; color: #333; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 120rpx; }
.joiner-item.empty .joiner-avatar { background: #F5F7FA; border: 3rpx dashed #D0D0D0; display: flex; align-items: center; justify-content: center; }
.joiner-item.empty .joiner-avatar text { font-size: 28rpx; color: #CCC; }
.joiner-item.empty .joiner-name { color: #CCC; }

/* 发起者信息 */
.organizer-card { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; padding: 24rpx 32rpx; display: flex; align-items: center; gap: 20rpx; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.06); }
.organizer-label { font-size: 22rpx; color: #999; }
.organizer-info { display: flex; align-items: center; gap: 16rpx; flex: 1; }
.organizer-avatar { width: 64rpx; height: 64rpx; border-radius: 50%; overflow: hidden; }
.organizer-avatar image { width: 100%; height: 100%; }
.organizer-name { font-size: 28rpx; color: #333; font-weight: 500; }

/* 底部操作栏 */
.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; background: rgba(255,255,255,0.92); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1rpx solid rgba(255,255,255,0.5); padding: 20rpx 30rpx; box-shadow: 0 -4rpx 20rpx rgba(91,127,255,0.06); }
.bottom-tip { text-align: center; font-size: 24rpx; color: #999; margin-bottom: 16rpx; }
.owner-tip text { color: #5B7FFF; }
.joined-tip text { color: #00B894; }
.bottom-actions { display: flex; gap: 20rpx; }
.action-cancel { flex: 1; height: 88rpx; display: flex; align-items: center; justify-content: center; border: 2rpx solid #FF6B6B; border-radius: 44rpx; }
.action-cancel text { color: #FF6B6B; font-size: 30rpx; }
.action-share-btn { flex: 2; height: 88rpx; display: flex; align-items: center; justify-content: center; gap: 8rpx; background: linear-gradient(135deg, #07C160 0%, #06AD56 100%); border-radius: 44rpx; border: none; padding: 0; margin: 0; line-height: normal; box-shadow: 0 6rpx 20rpx rgba(7,193,96,0.3); }
.action-share-btn::after { display: none; }
.action-share-btn text { color: #fff; font-size: 30rpx; font-weight: 600; }
.share-ico { width: 32rpx; height: 32rpx; }
.action-join { height: 96rpx; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 48rpx; box-shadow: 0 6rpx 20rpx rgba(91,127,255,0.3); }
.action-join text { color: #fff; font-size: 34rpx; font-weight: 700; }
.action-join:active { transform: scale(0.98); }
.action-leave { height: 88rpx; display: flex; align-items: center; justify-content: center; border: 2rpx solid #999; border-radius: 44rpx; }
.action-leave text { color: #999; font-size: 28rpx; }
.action-disabled { height: 96rpx; display: flex; align-items: center; justify-content: center; background: #E8E8E8; border-radius: 48rpx; }
.action-disabled text { color: #999; font-size: 30rpx; }

/* 登录提示 */
.login-prompt { position: fixed; bottom: 0; left: 0; right: 0; background: rgba(255,255,255,0.95); backdrop-filter: blur(20px); padding: 24rpx 30rpx; padding-bottom: calc(24rpx + env(safe-area-inset-bottom)); border-top: 1rpx solid #F0F0F0; display: flex; flex-direction: column; align-items: center; gap: 16rpx; }
.login-text { font-size: 26rpx; color: #999; }
.login-btn { width: 80%; height: 88rpx; background: linear-gradient(135deg, #07C160 0%, #06AD56 100%); color: #fff; border: none; border-radius: 44rpx; font-size: 30rpx; font-weight: 600; box-shadow: 0 6rpx 20rpx rgba(7,193,96,0.3); }
</style>
