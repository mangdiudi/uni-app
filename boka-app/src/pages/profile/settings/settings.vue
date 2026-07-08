<template>
  <view class="page-container">
    <!-- 设置项 -->
    <view class="settings-card">
      <view class="settings-item" @click="onClearCache">
        <view class="item-left">
          <view class="item-icon"><image src="/static/icons/icon-trash.svg" mode="aspectFit" class="item-icon-img"></image></view>
          <text class="item-title">清除缓存</text>
        </view>
        <view class="item-right">
          <text class="cache-size">{{ cacheSize }}</text>
          <view class="chevron-right"></view>
        </view>
      </view>
      <view class="settings-item" @click="onAbout">
        <view class="item-left">
          <view class="item-icon"><image src="/static/icons/icon-info.svg" mode="aspectFit" class="item-icon-img"></image></view>
          <text class="item-title">关于我们</text>
        </view>
        <view class="item-right">
          <view class="chevron-right"></view>
        </view>
      </view>
      <view class="settings-item" @click="onFeedback">
        <view class="item-left">
          <view class="item-icon"><image src="/static/icons/icon-chat.svg" mode="aspectFit" class="item-icon-img"></image></view>
          <text class="item-title">意见反馈</text>
        </view>
        <view class="item-right">
          <view class="chevron-right"></view>
        </view>
      </view>
    </view>

    <!-- 版本信息 -->
    <view class="version-info">
      <text class="version-text">Boka v1.0.0</text>
      <text class="version-desc">让生活更简单</text>
    </view>

    <!-- 退出登录 -->
    <view class="logout-btn" @click="onLogout">
      <text>退出登录</text>
    </view>
  </view>
</template>

<script>
import { useUserStore } from '@/stores/user'

export default {
  data() {
    return {
      cacheSize: '计算中...'
    }
  },
  onLoad() {
    this.calcCacheSize()
  },
  methods: {
    calcCacheSize() {
      try {
        const info = uni.getStorageInfoSync()
        const sizeKB = info.currentSize || 0
        if (sizeKB < 1024) {
          this.cacheSize = sizeKB + ' KB'
        } else {
          this.cacheSize = (sizeKB / 1024).toFixed(1) + ' MB'
        }
      } catch (e) {
        this.cacheSize = '未知'
      }
    },
    onClearCache() {
      uni.showModal({
        title: '清除缓存',
        content: '确定要清除本地缓存吗？（不会清除登录状态）',
        success: (res) => {
          if (res.confirm) {
            // 保留关键数据
            const token = uni.getStorageSync('token')
            const userInfo = uni.getStorageSync('userInfo')
            uni.clearStorageSync()
            if (token) uni.setStorageSync('token', token)
            if (userInfo) uni.setStorageSync('userInfo', userInfo)
            this.calcCacheSize()
            uni.showToast({ title: '缓存已清除', icon: 'success' })
          }
        }
      })
    },
    onAbout() {
      uni.showModal({
        title: '关于 Boka',
        content: 'Boka - 约好友，约商家\n版本：1.0.0\n\n让生活预约更简单，和好友一起享受美好时光。',
        showCancel: false
      })
    },
    onFeedback() {
      uni.showToast({ title: '意见反馈功能开发中', icon: 'none' })
    },
    onLogout() {
      uni.showModal({
        title: '提示',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            const userStore = useUserStore()
            userStore.logout()
            uni.reLaunch({ url: '/pages/login/login' })
          }
        }
      })
    }
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: #F5F7FA; padding: 30rpx; }
.settings-card { background: #fff; border-radius: 24rpx; overflow: hidden; box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.05); margin-bottom: 40rpx; }
.settings-item { display: flex; align-items: center; justify-content: space-between; padding: 32rpx; border-bottom: 1rpx solid #F5F5F5; }
.settings-item:last-child { border-bottom: none; }
.item-left { display: flex; align-items: center; }
.item-icon { width: 64rpx; height: 64rpx; background: rgba(91,127,255,0.1); border-radius: 16rpx; display: flex; align-items: center; justify-content: center; margin-right: 24rpx; }
.item-icon text { font-size: 32rpx; }
.item-icon-img { width: 36rpx; height: 36rpx; }
.item-title { font-size: 30rpx; color: #333; }
.item-right { display: flex; align-items: center; gap: 12rpx; }
.cache-size { font-size: 24rpx; color: #999; }
.arrow { font-size: 28rpx; color: #CCC; }
.version-info { text-align: center; margin-bottom: 40rpx; }
.version-text { font-size: 28rpx; color: #999; display: block; margin-bottom: 8rpx; }
.version-desc { font-size: 24rpx; color: #CCC; }
.logout-btn { padding: 32rpx; background: #fff; border-radius: 24rpx; text-align: center; font-size: 30rpx; color: #FF6B6B; box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.05); }
</style>
