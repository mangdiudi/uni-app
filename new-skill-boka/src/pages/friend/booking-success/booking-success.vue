<template>
  <view class="page-container">
    <!-- 浮动粒子 -->
    <view class="success-particle sp1 floating-orb"></view>
    <view class="success-particle sp2 floating-orb" style="animation-delay: -1s;"></view>
    <view class="success-particle sp3 floating-orb" style="animation-delay: -2s;"></view>
    <view class="success-particle sp4 floating-orb" style="animation-delay: -3s;"></view>

    <!-- 成功动画 -->
    <view class="success-animation animate-fadeIn">
      <view class="success-circle">
        <view class="success-icon"><text>✓</text></view>
      </view>
      <text class="success-title">预约成功！</text>
      <text class="success-desc">活动已创建，快去通知好友吧</text>
    </view>

    <!-- 活动信息卡片 -->
    <view class="booking-card animate-slideUp">
      <view class="connection-wave card-wave"></view>
      <view class="card-header">
        <view class="activity-tag"><image src="/static/icons/icon-friends.svg" class="tag-icon" mode="aspectFit" /><text>{{ activity }}</text></view>
        <text class="booking-id">{{ bookingId }}</text>
      </view>
      <view class="card-content">
        <text class="booking-title">{{ title }}</text>
        <view class="info-row"><image src="/static/icons/icon-calendar.svg" class="info-icon" mode="aspectFit" /><text class="info-text">{{ date }} {{ time }}</text></view>
        <view class="info-row" v-if="locationName"><image src="/static/icons/icon-location.svg" class="info-icon" mode="aspectFit" /><view class="loc-text-wrap"><text class="info-text">{{ locationName }}</text><text class="info-sub" v-if="locationAddress">{{ locationAddress }}</text></view></view>
        <view class="info-row"><image src="/static/icons/icon-money.svg" class="info-icon" mode="aspectFit" /><text class="info-text">{{ costModeText }}</text></view>
        <view class="info-row"><image src="/static/icons/icon-friends.svg" class="info-icon" mode="aspectFit" /><text class="info-text">{{ friends.join('、') }}</text></view>
        <view class="info-row" v-if="remark"><image src="/static/icons/icon-note.svg" class="info-icon" mode="aspectFit" /><text class="info-text">{{ remark }}</text></view>
      </view>
      <view class="card-footer">
        <view class="reminder-badge" v-if="reminder">
          <image src="/static/icons/icon-bell.svg" class="reminder-icon" mode="aspectFit" /><text>预约提醒：{{ reminder }}</text>
        </view>
      </view>
    </view>

    <!-- 地图展示 -->
    <view class="map-card animate-slideUp" v-if="latitude && longitude">
      <map
        class="booking-map"
        :latitude="latitude"
        :longitude="longitude"
        :markers="mapMarkers"
        :scale="16"
        @click="onOpenMap"
      ></map>
      <view class="map-tip"><text>点击地图可导航前往</text></view>
    </view>

    <!-- 操作按钮 -->
    <view class="action-buttons animate-slideUp">
      <!-- #ifdef MP-WEIXIN -->
      <button open-type="share" class="action-btn share-btn-native">
        <image src="/static/icons/icon-share.svg" class="btn-icon" mode="aspectFit" />
        <text>分享到微信群</text>
      </button>
      <!-- #endif -->
      <button class="action-btn copy-btn" @click="onCopyShareText">
        <image src="/static/icons/icon-clipboard.svg" class="btn-icon" mode="aspectFit" />
        <text>复制邀请文案</text>
      </button>
    </view>
    <!-- 提示 -->
    <view class="auth-tip">
      <text>若"分享到微信群"无法点击，请先复制邀请文案，粘贴到微信群聊中发送。</text>
    </view>

    <!-- 底部按钮 -->
    <view class="bottom-buttons animate-fadeIn">
      <button class="btn-secondary" @click="goHome">返回首页</button>
      <button class="btn-primary" @click="viewBooking">查看预约</button>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      activity: '', title: '', date: '', time: '',
      locationName: '', locationAddress: '', latitude: null, longitude: null,
      costMode: '', costModeText: '', friends: [], remark: '',
      reminder: '', bookingId: '', activityId: '', mode: ''
    }
  },
  computed: {
    mapMarkers() {
      if (!this.latitude || !this.longitude) return []
      return [{
        id: 1,
        latitude: this.latitude,
        longitude: this.longitude,
        title: this.locationName,
        width: 32,
        height: 32
      }]
    }
  },
  onLoad(options) {
    const dec = (v) => { try { return decodeURIComponent(v || '') } catch { return v || '' } }
    const friendsList = options.friends ? dec(options.friends).split(',') : []
    const costMode = dec(options.costMode) || 'aa'
    this.activity = dec(options.activity)
    this.title = dec(options.title)
    this.date = dec(options.date)
    this.time = dec(options.time)
    this.locationName = dec(options.locationName)
    this.locationAddress = dec(options.locationAddress)
    this.latitude = parseFloat(options.latitude) || null
    this.longitude = parseFloat(options.longitude) || null
    this.costMode = costMode
    this.costModeText = costMode === 'aa' ? 'AA制' : '我请客'
    this.friends = friendsList
    this.remark = dec(options.remark)
    this.reminder = dec(options.reminder)
    this.bookingId = dec(options.bookingId) || 'BK' + Date.now()
    this.activityId = dec(options.activityId) || ''
    this.mode = dec(options.mode) || ''
  },
  // 微信分享配置
  onShareAppMessage() {
    const remaining = this.friends.length > 0 ? '' : ''
    const title = this.mode === 'public'
      ? `🎯 ${this.title} · ${this.date} ${this.time}`
      : `📢 ${this.title} · ${this.date} ${this.time} · 快来确认吧`
    const path = this.activityId
      ? `/pages/activity/detail/detail?id=${this.activityId}`
      : `/pages/index/index`
    return {
      title,
      path,
      imageUrl: '/static/banner.png'
    }
  },
  methods: {
    onShare() {
      uni.showToast({ title: '分享功能需在小程序端使用', icon: 'none' })
    },
    onCopyShareText() {
      // 复制带活动信息的邀请文案
      const { title, date, time, locationName, locationAddress, costModeText } = this
      const locText = locationName ? `${locationName}${locationAddress ? '（' + locationAddress + '）' : ''}` : '待定'
      let shareText = `🎯 ${title}\n📅 ${date} ${time}\n📍 ${locText}\n💰 ${costModeText}`
      if (this.activityId) {
        shareText += `\n\n打开Boka小程序，搜索活动即可参加！`
      } else {
        shareText += `\n\n快来确认你的预约吧！`
      }
      uni.setClipboardData({
        data: shareText,
        success: () => {
          uni.showModal({
            title: '已复制邀请文案',
            content: '请打开微信群聊，粘贴到输入框发送给好友。',
            showCancel: false,
            confirmText: '知道了'
          })
        }
      })
    },
    onCopyInfo() {
      const { title, date, time, locationName, locationAddress, friends, costModeText } = this
      const locText = locationName ? `${locationName}${locationAddress ? '（' + locationAddress + '）' : ''}` : '待定'
      const info = `Boka活动邀请\n\n活动：${title}\n时间：${date} ${time}\n地点：${locText}\n费用：${costModeText}\n参与好友：${friends.join('、')}\n\n快来确认你的预约吧！`
      uni.setClipboardData({ data: info, success: () => { uni.showToast({ title: '已复制到剪贴板', icon: 'success' }) } })
    },
    onOpenMap() {
      // #ifdef MP-WEIXIN
      uni.openLocation({
        latitude: this.latitude,
        longitude: this.longitude,
        name: this.locationName,
        address: this.locationAddress,
        scale: 18
      })
      // #endif
    },
    goHome() { uni.switchTab({ url: '/pages/index/index' }) },
    viewBooking() { uni.switchTab({ url: '/pages/booking/my-bookings/my-bookings' }) }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.12), transparent 50%), radial-gradient(circle at 80% 30%, rgba(124,92,252,0.08), transparent 50%), linear-gradient(180deg, #5B7FFF 0%, #F5F7FA 300rpx); position: relative; overflow: hidden; }
.success-particle { position: absolute; border-radius: 50%; background: rgba(255,255,255,0.2); filter: blur(4px); z-index: 0; pointer-events: none; }
.sp1 { width: 20rpx; height: 20rpx; top: 12%; left: 20%; }
.sp2 { width: 16rpx; height: 16rpx; top: 20%; right: 25%; }
.sp3 { width: 24rpx; height: 24rpx; top: 35%; left: 15%; }
.sp4 { width: 14rpx; height: 14rpx; top: 40%; right: 20%; }
.success-animation { display: flex; flex-direction: column; align-items: center; padding-top: 80rpx; margin-bottom: 40rpx; position: relative; z-index: 1; }
.success-circle { width: 160rpx; height: 160rpx; background: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-bottom: 32rpx; box-shadow: 0 20rpx 60rpx rgba(0,184,148,0.3), 0 0 80rpx rgba(0,184,148,0.15); animation: successPulse 1s ease-out; }
@keyframes successPulse { 0% { transform: scale(0.5); opacity: 0; } 50% { transform: scale(1.1); } 100% { transform: scale(1); opacity: 1; } }
.success-icon { width: 100rpx; height: 100rpx; background: linear-gradient(135deg, #00B894 0%, #55EFC4 100%); border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 0 24rpx rgba(0,184,148,0.4); }
.success-icon text { font-size: 48rpx; color: #fff; font-weight: bold; }
.success-title { font-size: 40rpx; font-weight: 700; color: #fff; margin-bottom: 12rpx; }
.success-desc { font-size: 28rpx; color: rgba(255,255,255,0.9); }
.booking-card { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 24rpx; overflow: hidden; box-shadow: var(--shadow-lg); margin-bottom: 32rpx; position: relative; }
.card-wave { margin: 0; border-radius: 0; }
.card-header { display: flex; align-items: center; justify-content: space-between; padding: 24rpx 32rpx; background: rgba(248,249,251,0.6); border-bottom: 1rpx solid #EEE; }
.activity-tag { display: inline-flex; align-items: center; gap: 8rpx; background: rgba(91,127,255,0.1); color: #5B7FFF; padding: 8rpx 20rpx; border-radius: 16rpx; font-size: 24rpx; }
.tag-icon { width: 28rpx; height: 28rpx; }
.booking-id { font-size: 22rpx; color: #999; font-family: monospace; }
.card-content { padding: 32rpx; }
.booking-title { font-size: 36rpx; font-weight: 600; color: #333; margin-bottom: 28rpx; display: block; }
.info-row { display: flex; align-items: flex-start; margin-bottom: 20rpx; gap: 16rpx; }
.info-icon { width: 32rpx; height: 32rpx; flex-shrink: 0; margin-top: 4rpx; }
.info-row:last-child { margin-bottom: 0; }
.info-text { font-size: 28rpx; color: #666; line-height: 1.6; }
.card-footer { padding: 20rpx 32rpx; background: rgba(248,249,251,0.6); border-top: 1rpx solid #EEE; }
.reminder-badge { display: inline-flex; align-items: center; gap: 8rpx; background: rgba(253,203,110,0.15); color: #E17055; padding: 10rpx 20rpx; border-radius: 16rpx; font-size: 24rpx; box-shadow: 0 0 8rpx rgba(253,203,110,0.2); }
.reminder-icon { width: 28rpx; height: 28rpx; }
.action-buttons { display: flex; gap: 20rpx; margin-bottom: 32rpx; position: relative; z-index: 1; }
.action-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8rpx; height: 88rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 16rpx; font-size: 28rpx; box-shadow: var(--shadow-sm); }
.btn-icon { width: 32rpx; height: 32rpx; }
.share-btn-native {
  color: #07C160;
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1rpx solid var(--glass-border);
  border-radius: 16rpx;
  font-size: 28rpx;
  box-shadow: var(--shadow-sm);
}
.share-btn-native::after { display: none; }
.auth-tip { margin-bottom: 24rpx; padding: 20rpx 24rpx; background: rgba(253,203,110,0.12); border: 1rpx solid rgba(253,203,110,0.3); border-radius: 16rpx; position: relative; z-index: 1; }
.auth-tip text { font-size: 24rpx; color: #E17055; line-height: 1.5; }
.copy-btn { color: #5B7FFF; }
.bottom-buttons { display: flex; gap: 24rpx; padding: 24rpx 0; position: relative; z-index: 1; }
.btn-secondary { flex: 1; height: 96rpx; background: #F5F7FA; color: #666; border: none; border-radius: 48rpx; font-size: 32rpx; }
.btn-primary { flex: 1; height: 96rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 48rpx; font-size: 32rpx; font-weight: 600; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.3); }
.loc-text-wrap { display: flex; flex-direction: column; gap: 4rpx; flex: 1; }
.info-sub { font-size: 24rpx; color: #999; line-height: 1.4; }
.map-card { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 24rpx; overflow: hidden; box-shadow: var(--shadow-md); margin-bottom: 32rpx; position: relative; z-index: 1; }
.booking-map { width: 100%; height: 360rpx; }
.map-tip { padding: 16rpx 32rpx; text-align: center; font-size: 24rpx; color: #999; background: rgba(248,249,251,0.6); }
</style>
