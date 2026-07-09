<template>
  <view class="page">
    <!-- Atmospheric aurora background -->
    <view class="aurora">
      <view class="aurora-blob blob-1"></view>
      <view class="aurora-blob blob-2"></view>
      <view class="aurora-blob blob-3"></view>
    </view>

    <!-- Fixed glass navigation -->
    <view class="nav">
      <view class="nav-inner">
        <view class="nav-brand">
          <text class="nav-title gradient-text">Boka</text>
          <text class="nav-sub">约好友，玩起来</text>
        </view>
        <view class="nav-actions">
          <view class="nav-icon-btn" @click="goMessageCenter">
            <image src="/static/icons/icon-bell.svg" class="nav-ico" mode="aspectFit"></image>
            <view class="nav-dot"></view>
          </view>
        </view>
      </view>
    </view>

    <!-- Scrollable content -->
    <view class="content">
      <!-- Search -->
      <view class="search glass-card animate-fadeIn" @click="onSearch">
        <image class="search-ico" src="/static/icons/icon-search.svg" mode="aspectFit"></image>
        <text class="search-ph">搜索活动、好友、商家…</text>
        <view class="search-go">
          <text>搜索</text>
        </view>
      </view>

      <!-- Banner -->
      <view class="banner animate-fadeIn">
        <image class="banner-img" src="/static/banner.png" mode="aspectFit"></image>
        <view class="banner-veil"></view>
        <view class="banner-body">
          <text class="banner-title">约上好友，一起出发</text>
          <text class="banner-desc">发起活动，邀请好友参加</text>
          <view class="banner-btn" @click="merchantEnabled ? viewAllMerchants() : goFriendBooking()">
            <text>{{ merchantEnabled ? '立即探索' : '约起来' }}</text>
          </view>
        </view>
        <view class="banner-glow"></view>
      </view>

      <!-- Quick action -->
      <view class="quick animate-fadeIn" @click="goFriendBooking">
        <view class="quick-left">
          <view class="quick-badge">
            <image src="/static/icons/icon-friends.svg" class="quick-ico" mode="aspectFit"></image>
          </view>
          <view class="quick-text">
            <text class="quick-title">发起活动</text>
            <text class="quick-desc">选活动 · 约好友 · 一键搞定</text>
          </view>
        </view>
        <view class="chevron-right quick-chev"></view>
      </view>

      <!-- Categories -->
      <view class="section animate-fadeIn">
        <view class="section-head">
          <text class="section-title">热门活动</text>
        </view>
        <view class="cat-grid">
          <view class="cat-item staggered-item" v-for="(item, idx) in homeCategories" :key="item.id"
                :style="{ animationDelay: (idx * 0.05) + 's' }"
                @click="goCategory(item)">
            <view class="cat-icon" :style="{ background: item.color + '16' }">
              <image :src="item.icon" mode="aspectFit"></image>
            </view>
            <text class="cat-name">{{ item.name }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { useUserStore } from '@/stores/user'
import { useFeatureStore } from '@/stores/features'
import { homeCategories } from '@/utils/mock'

export default {
  data() {
    return {
      userInfo: null,
      isLoggedIn: false,
      homeCategories,
      loading: false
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
  },
  methods: {
    goFriendBooking() {
      uni.navigateTo({ url: '/pages/friend/select-activity/select-activity' })
    },
    goCategory(item) {
      if (item.activityId === 0) {
        uni.navigateTo({ url: '/pages/friend/select-activity/select-activity' })
      } else {
        uni.navigateTo({
          url: `/pages/friend/fill-details/fill-details?activity=${encodeURIComponent(item.name)}&activityId=${item.activityId}`
        })
      }
    },
    viewAllMerchants() {
      if (!this.merchantEnabled) {
        uni.showToast({ title: '商家功能暂未开通', icon: 'none' })
        return
      }
      uni.navigateTo({ url: '/pages/merchant/select-type/select-type' })
    },
    onSearch() {
      uni.navigateTo({ url: '/pages/index/search/search' })
    },
    goMessageCenter() {
      uni.switchTab({ url: '/pages/messages/message-center/message-center' })
    }
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh; position: relative;
  background:
    radial-gradient(circle at 18% 8%, rgba(91,127,255,0.14), transparent 46%),
    radial-gradient(circle at 88% 22%, rgba(124,92,252,0.12), transparent 46%),
    linear-gradient(180deg, #ECEFFB 0%, #F5F7FC 38%, #FFFFFF 100%);
}

/* Aurora ambient */
.aurora { position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
.aurora-blob { position: absolute; border-radius: 50%; filter: blur(60rpx); }
.blob-1 { width: 380rpx; height: 380rpx; background: rgba(91,127,255,0.16); top: 90rpx; right: -60rpx; animation: drift1 14s ease-in-out infinite; }
.blob-2 { width: 300rpx; height: 300rpx; background: rgba(124,92,252,0.12); top: 460rpx; left: -80rpx; animation: drift2 16s ease-in-out infinite; }
.blob-3 { width: 240rpx; height: 240rpx; background: rgba(91,127,255,0.10); bottom: 120rpx; right: 40rpx; animation: drift3 18s ease-in-out infinite; }
@keyframes drift1 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-24rpx,34rpx) scale(1.07); } }
@keyframes drift2 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(36rpx,-26rpx) scale(1.06); } }
@keyframes drift3 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-22rpx,-30rpx) scale(1.08); } }

/* Navigation */
.nav {
  position: fixed; top: 0; left: 0; right: 0; z-index: 100;
  background: rgba(255,255,255,0.62); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
  border-bottom: 1rpx solid rgba(91,127,255,0.07);
  padding: 0 32rpx; padding-top: var(--status-bar-height, 44rpx);
}
.nav-inner { display: flex; align-items: flex-end; justify-content: space-between; padding: 22rpx 0 18rpx; }
.nav-brand { display: flex; flex-direction: column; }
.nav-title { font-size: 46rpx; font-weight: 700; line-height: 1.1; margin-bottom: 6rpx; }
.nav-sub { font-size: 23rpx; color: #8A90A6; letter-spacing: 1rpx; }
.nav-actions { display: flex; align-items: center; padding-bottom: 6rpx; }
.nav-icon-btn { width: 64rpx; height: 64rpx; border-radius: 20rpx; background: rgba(91,127,255,0.08); display: flex; align-items: center; justify-content: center; position: relative; }
.nav-icon-btn:active { transform: scale(0.92); }
.nav-ico { width: 38rpx; height: 38rpx; }
.nav-dot { position: absolute; top: 14rpx; right: 16rpx; width: 14rpx; height: 14rpx; border-radius: 50%; background: #FF6B6B; border: 2rpx solid #fff; }

/* Content */
.content { position: relative; z-index: 2; padding: 0 30rpx; padding-top: calc(var(--status-bar-height, 44rpx) + 160rpx); padding-bottom: 48rpx; }

/* Search */
.search { display: flex; align-items: center; height: 92rpx; border-radius: 46rpx; margin-bottom: 18rpx; box-shadow: var(--shadow-md); overflow: hidden; }
.search-ico { width: 36rpx; height: 36rpx; margin: 0 18rpx 0 30rpx; flex-shrink: 0; }
.search-ph { flex: 1; font-size: 28rpx; color: #B0B5C8; }
.search-go { margin-right: 12rpx; height: 64rpx; padding: 0 30rpx; border-radius: 32rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 27rpx; font-weight: 600; box-shadow: 0 6rpx 16rpx rgba(91,127,255,0.28); }

/* Banner */
.banner { position: relative; height: 360rpx; border-radius: 28rpx; overflow: hidden; }
.banner-img { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
.banner-veil { position: absolute; inset: 0; z-index: 2; }
.banner-glow { position: absolute; top: -40rpx; right: -40rpx; width: 200rpx; height: 200rpx; border-radius: 50%; background: rgba(255,255,255,0.18); filter: blur(40rpx); z-index: 3; pointer-events: none; }
.banner-body { position: absolute; left: 0; top: 0; height: 100%; width: 58%; z-index: 4; display: flex; flex-direction: column; justify-content: center; padding-left: 40rpx; }
.banner-title { font-size: 38rpx; font-weight: 700; color: #fff; margin-bottom: 12rpx; letter-spacing: 1rpx; }
.banner-desc { font-size: 24rpx; color: rgba(255,255,255,0.88); margin-bottom: 26rpx; }
.banner-btn { display: inline-flex; align-items: center; justify-content: center; padding: 14rpx 34rpx; background: rgba(255,255,255,0.92); border-radius: 30rpx; width: fit-content; color: #5B7FFF; font-size: 24rpx; font-weight: 600; box-shadow: 0 6rpx 16rpx rgba(0,0,0,0.14); }
.banner-btn:active { transform: scale(0.96); }

/* Quick action */
.quick { display: flex; align-items: center; justify-content: space-between; margin: 18rpx 0; padding: 26rpx 30rpx; border-radius: 24rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.6); box-shadow: var(--shadow-sm); }
.quick:active { transform: scale(0.99); }
.quick-left { display: flex; align-items: center; gap: 22rpx; }
.quick-badge { width: 76rpx; height: 76rpx; border-radius: 22rpx; background: linear-gradient(135deg, rgba(91,127,255,0.16), rgba(124,92,252,0.16)); display: flex; align-items: center; justify-content: center; }
.quick-ico { width: 40rpx; height: 40rpx; }
.quick-text { display: flex; flex-direction: column; }
.quick-title { font-size: 30rpx; font-weight: 600; color: #1A1A2E; margin-bottom: 4rpx; }
.quick-desc { font-size: 22rpx; color: #9A9FB2; }
.quick-chev { border-color: #C0C4D2; }

/* Section */
.section { margin-bottom: 24rpx; }
.section-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24rpx; padding: 0 4rpx; }
.section-title { font-size: 34rpx; font-weight: 700; color: #1A1A2E; letter-spacing: 1rpx; }
.section-more { display: flex; align-items: center; }
.section-more-text { font-size: 24rpx; color: #5B7FFF; background: rgba(91,127,255,0.10); padding: 8rpx 22rpx; border-radius: 24rpx; font-weight: 500; }

/* Category grid */
.cat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 28rpx 20rpx; }
.cat-item { display: flex; flex-direction: column; align-items: center; gap: 14rpx; transition: transform 0.2s ease; }
.cat-item:active { transform: scale(0.9); }
.cat-icon { width: 96rpx; height: 96rpx; border-radius: 26rpx; display: flex; align-items: center; justify-content: center; }
.cat-icon image { width: 50rpx; height: 50rpx; }
.cat-name { font-size: 24rpx; color: #3A3F5C; }
</style>
