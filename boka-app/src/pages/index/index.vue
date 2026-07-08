<template>
  <view class="page-container">
    <!-- 顶部导航栏 -->
    <view class="nav-bar">
      <view class="nav-content">
        <view class="greeting">
          <text class="nav-title">Boka</text>
          <text class="nav-subtitle">约好友，玩起来</text>
        </view>
        <view class="nav-icons">
          <view class="notify-btn" @click="goMessageCenter">
            <image src="/static/ling.png" class="icon-notify" mode="aspectFit"></image>
          </view>
        </view>
      </view>
    </view>

    <!-- 搜索框 -->
    <view class="search-box">
      <view class="search-input" @click="onSearch">
        <image class="search-icon" src="/static/搜索.png" mode="aspectFit"></image>
        <text class="search-placeholder">搜索活动、好友...</text>
      </view>
      <view class="search-btn" @click="onSearch">
        <text>搜索</text>
      </view>
    </view>

    <!-- Banner -->
    <view class="banner animate-fadeIn">
      <image class="banner-bg-img" src="/static/banner.png" mode="widthFix"></image>
      <view class="banner-content">
        <view class="banner-text">
          <text class="banner-title">约上好友，一起出发</text>
          <text class="banner-desc">发起活动，邀请好友参加</text>
          <view class="banner-btn" @click="merchantEnabled ? viewAllMerchants() : goFriendBooking()">
            <text>{{ merchantEnabled ? '立即探索' : '约起来' }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 核心入口卡片 -->
    <view class="main-entrance animate-fadeIn">
      <view class="entrance-card friend-card" @click="goFriendBooking">
        <view class="card-left">
          <view class="card-icon-wrap">
            <image class="card-icon-img friend-icon" src="/static/homeIcon.png"></image>
          </view>
          <view class="card-arrow friend-arrow">
            <view class="chevron-right" style="border-color: #fff; width: 12rpx; height: 12rpx;"></view>
          </view>
        </view>
        <view class="card-text">
          <text class="card-title">约好友</text>
          <text class="card-desc">发起活动，约上好友一起</text>
        </view>
      </view>

      <view class="entrance-card merchant-card" v-if="merchantEnabled" @click="goMerchantBooking()">
        <view class="card-left">
          <view class="card-icon-wrap">
            <image class="card-icon-img merchant-icon" src="/static/homeIcon.png"></image>
          </view>
          <view class="card-arrow merchant-arrow">
            <view class="chevron-right" style="border-color: #fff; width: 12rpx; height: 12rpx;"></view>
          </view>
        </view>
        <view class="card-text">
          <text class="card-title">约商家</text>
          <text class="card-desc">预约服务，享受美好时光</text>
        </view>
      </view>
    </view>

    <!-- 热门活动 -->
    <view class="section animate-fadeIn">
      <view class="section-header">
        <text class="section-title">热门活动</text>
        <text class="section-more" @click="goFriendBooking">发起活动</text>
        <view class="chevron-right section-chevron" @click="goFriendBooking"></view>
      </view>
      <view class="type-grid">
        <view class="type-item" v-for="item in homeCategories" :key="item.id"
              @click="goCategory(item)">
          <view class="category-icon">
            <image :src="item.image" mode="aspectFit"></image>
          </view>
          <text class="type-name">{{ item.name }}</text>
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
    goMerchantBooking(typeId) {
      if (!this.merchantEnabled) {
        uni.showToast({ title: '商家功能暂未开通', icon: 'none' })
        return
      }
      if (typeId) {
        uni.navigateTo({ url: '/pages/merchant/select-type/select-type' })
      } else {
        uni.navigateTo({ url: '/pages/merchant/select-type/select-type' })
      }
    },
    viewAllMerchants() {
      if (!this.merchantEnabled) {
        uni.showToast({ title: '商家功能暂未开通', icon: 'none' })
        return
      }
      uni.navigateTo({ url: '/pages/merchant/select-type/select-type' })
    },
    goLogin() {
      uni.navigateTo({ url: '/pages/login/login' })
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
.page-container {
  padding: 0 30rpx;
  padding-top: 240rpx;
  padding-bottom: 30rpx;
  background: linear-gradient(135deg, #E8EAF6 0%, #F5F7FA 40%, #FFFFFF 100%);
  min-height: 100vh;
  position: relative;
}
.page-container::before {
  content: '';
  position: absolute;
  top: 0; right: 0;
  width: 100%; height: 400rpx;
  background: linear-gradient(90deg, transparent 30%, #B2C2FC 100%);
  opacity: 0.4; z-index: 0;
}
.nav-bar { position: fixed; top: 0; left: 0; right: 0; z-index: 100; background: transparent; padding: 0 30rpx; padding-top: 88rpx; }
.nav-content { display: flex; align-items: flex-start; justify-content: space-between; padding: 20rpx 0 16rpx; }
.greeting { display: flex; flex-direction: column; }
.nav-title { font-size: 44rpx; font-weight: 700; color: #1A1A2E; margin-bottom: 8rpx; }
.nav-subtitle { font-size: 24rpx; color: #666; }
.nav-icons { display: flex; align-items: center; padding-top: 10rpx; }
.notify-btn { width: 48rpx; height: 48rpx; display: flex; align-items: center; justify-content: center; }
.icon-notify { width: 40rpx; height: 40rpx; }
.search-box { display: flex; align-items: center; height: 88rpx; background: #fff; border-radius: 44rpx; margin-bottom: 30rpx; box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06); overflow: hidden; position: relative; z-index: 2; }
.search-input { flex: 1; display: flex; align-items: center; height: 100%; padding: 0 32rpx; }
.search-icon { width: 40rpx; height: 40rpx; margin-right: 16rpx; }
.search-placeholder { font-size: 28rpx; color: #999; }
.search-btn { width: 140rpx; height: 64rpx; margin-right: 12rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 28rpx; font-weight: 500; border-radius: 32rpx; }
.banner { position: relative; height: 280rpx; border-radius: 24rpx; overflow: hidden; z-index: 2; }
.banner-bg-img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; z-index: 1; }
.banner-content { position: absolute; left: 0; top: 0; width: 55%; height: 100%; display: flex; flex-direction: column; justify-content: center; padding-left: 40rpx; z-index: 3; }
.banner-text { display: flex; flex-direction: column; }
.banner-title { font-size: 36rpx; font-weight: 700; color: #fff; margin-bottom: 12rpx; }
.banner-desc { font-size: 24rpx; color: rgba(255,255,255,0.9); margin-bottom: 24rpx; }
.banner-btn { display: inline-flex; align-items: center; justify-content: center; padding: 12rpx 32rpx; background: rgba(255,255,255,0.8); border-radius: 32rpx; width: fit-content; color: #6f78f6; font-size: 20rpx; }
.main-entrance { display: flex; gap: 24rpx; margin-bottom: 40rpx; position: relative; z-index: 2; }
.entrance-card { flex: 1; display: flex; flex-direction: row; align-items: flex-start; padding: 24rpx 20rpx; border-radius: 24rpx; background: #fff; box-shadow: 0 8rpx 30rpx rgba(0,0,0,0.06); position: relative; overflow: hidden; }
.friend-card { background: linear-gradient(135deg, #EEEDFE 0%, #E4E3FF 100%); }
.merchant-card { background: linear-gradient(135deg, #FFF0E6 0%, #FFE4D4 100%); }
.card-left { display: flex; flex-direction: column; align-items: center; margin-right: 16rpx; }
.card-icon-wrap { width: 80rpx; height: 80rpx; overflow: hidden; position: relative; margin-bottom: 12rpx; }
.card-icon-img { width: 260rpx; height: 500rpx; position: absolute; }
.friend-icon { left: -2rpx; top: -196rpx; }
.merchant-icon { left: -156rpx; top: -368rpx; }
.card-arrow { width: 30rpx; height: 30rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.friend-arrow { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); }
.merchant-arrow { background: linear-gradient(135deg, #FF8A65 0%, #FF7043 100%); }
.arrow-text { font-size: 20rpx; color: #fff; }
.card-text { flex: 1; display: flex; flex-direction: column; padding-top: 4rpx; }
.card-title { font-size: 28rpx; font-weight: 600; color: #333; margin-bottom: 8rpx; }
.card-desc { font-size: 20rpx; color: #888; line-height: 1.4; }
.section { margin-bottom: 40rpx; position: relative; z-index: 2; }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24rpx; }
.section-title { font-size: 34rpx; font-weight: 600; color: #333; }
.section-more { font-size: 24rpx; color: #999; }
.section-chevron { border-color: #999; }
.type-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24rpx; background: #fff; border-radius: 24rpx; padding: 32rpx 16rpx; box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.04); }
.type-item { display: flex; flex-direction: column; align-items: center; gap: 12rpx; }
.category-icon { width: 96rpx; height: 96rpx; display: flex; align-items: center; justify-content: center; border-radius: 20rpx; overflow: hidden; }
.category-icon image { width: 100%; height: 100%; }
.type-name { font-size: 24rpx; color: #333; }
</style>
