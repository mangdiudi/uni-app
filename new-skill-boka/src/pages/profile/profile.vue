<template>
  <view class="page-container">
    <!-- 用户信息卡片 -->
    <view class="user-card animate-fadeIn" @click="isLoggedIn ? goEditProfile() : goLogin()">
      <view class="user-avatar">
        <image :src="isLoggedIn ? userInfo.avatarUrl : '/static/avatar-default.png'" mode="aspectFill"></image>
        <view class="avatar-badge" v-if="isLoggedIn">
          <image src="/static/icons/icon-camera-gray.svg" mode="aspectFit" class="badge-icon"></image>
        </view>
      </view>
      <view class="user-info">
        <text class="user-name" v-if="isLoggedIn">{{ userInfo.nickName || '用户' }}</text>
        <text class="user-name" v-else>点击登录</text>
        <text class="user-desc" v-if="isLoggedIn">完善资料，让更多好友认识你</text>
        <text class="user-desc" v-else>登录后享受完整服务</text>
      </view>
      <view class="user-arrow" v-if="!isLoggedIn">
        <view class="chevron-right"></view>
      </view>
    </view>

    <!-- 数据统计 -->
    <view class="stats-card animate-fadeIn">
      <view class="stat-item">
        <text class="stat-value">{{ stats.bookingCount }}</text>
        <text class="stat-label">预约次数</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-value">{{ stats.friendCount }}</text>
        <text class="stat-label">好友数</text>
      </view>
      <view class="stat-divider"></view>
      <view class="stat-item">
        <text class="stat-value">{{ stats.favoriteCount }}</text>
        <text class="stat-label">收藏数</text>
      </view>
    </view>

    <!-- 商家端入口 -->
    <view class="merchant-entry animate-fadeIn" v-if="merchantEnabled" @click="goMerchantManage">
      <view class="connection-wave entry-wave"></view>
      <view class="entry-left">
        <view class="entry-icon">
          <image src="/static/icons/icon-store-white.svg" mode="aspectFit" class="entry-icon-img" />
        </view>
        <view class="entry-content">
          <text class="entry-title">商家管理</text>
          <text class="entry-desc">管理您的店铺和预约</text>
        </view>
      </view>
      <view class="chevron-right" style="border-color: rgba(255,255,255,0.8); width: 16rpx; height: 16rpx;"></view>
    </view>

    <!-- 功能菜单 -->
    <view class="menu-card animate-fadeIn">
      <view class="menu-item staggered-item" @click="goFriends">
        <view class="menu-left">
          <view class="menu-icon"><image src="/static/icons/icon-friends.svg" mode="aspectFit" class="menu-icon-img"></image></view>
          <text class="menu-title">好友管理</text>
        </view>
        <view class="chevron-right"></view>
      </view>
      <view class="menu-item staggered-item" v-for="(item, idx) in menuList" :key="item.id"
            :style="{ animationDelay: ((idx + 1) * 0.05) + 's' }"
            @click="onMenuTap(item.path, item.title)">
        <view class="menu-left">
          <view class="menu-icon">
            <image :src="item.icon" mode="aspectFit" class="menu-icon-img"></image>
          </view>
          <text class="menu-title">{{ item.title }}</text>
        </view>
        <view class="chevron-right"></view>
      </view>
    </view>

  </view>
</template>

<script>
import { useUserStore } from '@/stores/user'
import { useFeatureStore } from '@/stores/features'
import { getUserStats } from '@/utils/request'

export default {
  data() {
    return {
      userInfo: null,
      isLoggedIn: false,
      stats: { bookingCount: 0, friendCount: 0, favoriteCount: 0 },
      menuList: [
        { id: 1, icon: '/static/icons/icon-calendar.svg', title: '我的预约', path: '/pages/booking/my-bookings/my-bookings' },
        { id: 2, icon: '/static/icons/icon-edit.svg', title: '编辑资料', path: '/pages/profile/profile-edit/profile-edit' },
        { id: 3, icon: '/static/icons/icon-ticket.svg', title: '优惠券', path: '' },
        { id: 4, icon: '/static/icons/icon-gift.svg', title: '邀请好友', path: '' },
        { id: 5, icon: '/static/icons/icon-chat.svg', title: '意见反馈', path: '' },
        { id: 6, icon: '/static/icons/icon-gear.svg', title: '设置', path: '/pages/profile/settings/settings' }
      ]
    }
  },
  computed: {
    merchantEnabled() {
      const featureStore = useFeatureStore()
      return featureStore.merchantEnabled
    }
  },
  onShow() {
    const userStore = useUserStore()
    this.userInfo = userStore.userInfo
    this.isLoggedIn = userStore.isLoggedIn
    if (this.userInfo) this.loadStats()
  },
  methods: {
    async loadStats() {
      try {
        const res = await getUserStats()
        if (res.success && res.data) {
          this.stats = {
            bookingCount: res.data.bookingCount || 0,
            friendCount: res.data.friendCount || 0,
            favoriteCount: res.data.favoriteCount || 0
          }
        }
      } catch (e) {
        console.error('加载统计数据失败:', e)
      }
    },
    goLogin() {
      uni.navigateTo({ url: '/pages/login/login' })
    },
    goFriends() {
      if (!this.isLoggedIn) { this.goLogin(); return }
      uni.navigateTo({ url: '/pages/profile/friends/friends' })
    },
    goEditProfile() {
      uni.navigateTo({ url: '/pages/profile/profile-edit/profile-edit' })
    },
    onMenuTap(path, title) {
      if (path) {
        if (path === '/pages/booking/my-bookings/my-bookings') {
          uni.switchTab({ url: path })
        } else {
          uni.navigateTo({ url: path })
        }
      } else {
        uni.showToast({ title: `${title}功能开发中`, icon: 'none' })
      }
    },
    goMerchantManage() {
      if (!this.isLoggedIn) { this.goLogin(); return }
      if (!this.merchantEnabled) {
        uni.showToast({ title: '商家功能暂未开通', icon: 'none' })
        return
      }
      uni.navigateTo({ url: '/pages/merchant-manage/manage-home/manage-home' })
    }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.12), transparent 50%), radial-gradient(circle at 80% 30%, rgba(124,92,252,0.08), transparent 50%), linear-gradient(180deg, #5B7FFF 0%, #F5F7FA 400rpx); }
.user-card { display: flex; align-items: center; padding: 40rpx 32rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 24rpx; box-shadow: var(--shadow-md); margin-bottom: 24rpx; }
.user-avatar { width: 128rpx; height: 128rpx; border-radius: 50%; overflow: hidden; margin-right: 28rpx; position: relative; border: 6rpx solid #fff; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.1); }
.user-avatar image { width: 100%; height: 100%; }
.avatar-badge { position: absolute; bottom: 0; right: 0; width: 40rpx; height: 40rpx; background: #5B7FFF; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 4rpx solid #fff; }
.avatar-badge text { font-size: 20rpx; }
.badge-icon { width: 24rpx; height: 24rpx; }
.user-info { flex: 1; display: flex; flex-direction: column; }
.user-name { font-size: 36rpx; font-weight: 600; color: #333; margin-bottom: 8rpx; }
.user-desc { font-size: 24rpx; color: #999; }
.user-arrow text { font-size: 28rpx; color: #ccc; }
.stats-card { display: flex; align-items: center; justify-content: space-around; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 24rpx; padding: 36rpx 24rpx; margin-bottom: 24rpx; box-shadow: var(--shadow-sm); }
.stat-item { display: flex; flex-direction: column; align-items: center; flex: 1; transition: transform 0.2s ease; }
.stat-item:active { transform: scale(0.92); }
.stat-value { font-size: 44rpx; font-weight: 700; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent; margin-bottom: 8rpx; }
.stat-label { font-size: 24rpx; color: #999; }
.stat-divider { width: 1rpx; height: 60rpx; background: #EEE; }
.merchant-entry { display: flex; align-items: center; justify-content: space-between; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 24rpx; padding: 32rpx; margin-bottom: 24rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.3), 0 0 40rpx rgba(124,92,252,0.15); position: relative; overflow: hidden; }
.entry-wave { position: absolute; top: 0; left: 0; right: 0; z-index: 5; }
.entry-left { display: flex; align-items: center; }
.entry-icon { width: 80rpx; height: 80rpx; background: rgba(255,255,255,0.2); border-radius: 20rpx; display: flex; align-items: center; justify-content: center; margin-right: 24rpx; }
.entry-icon-img { width: 40rpx; height: 40rpx; }
.entry-content { display: flex; flex-direction: column; }
.entry-title { font-size: 32rpx; font-weight: 600; color: #fff; margin-bottom: 4rpx; }
.entry-desc { font-size: 24rpx; color: rgba(255,255,255,0.8); }
.menu-card { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 24rpx; overflow: hidden; box-shadow: var(--shadow-sm); }
.menu-item { display: flex; align-items: center; justify-content: space-between; padding: 32rpx; border-bottom: 1rpx solid #F5F5F5; }
.menu-item:last-child { border-bottom: none; }
.menu-left { display: flex; align-items: center; }
.menu-icon { width: 64rpx; height: 64rpx; background: linear-gradient(135deg, rgba(91,127,255,0.1) 0%, rgba(124,92,252,0.08) 100%); border-radius: 16rpx; display: flex; align-items: center; justify-content: center; margin-right: 24rpx; }
.menu-icon text { font-size: 32rpx; }
.menu-icon-img { width: 36rpx; height: 36rpx; }
.menu-title { font-size: 30rpx; color: #333; }
</style>
