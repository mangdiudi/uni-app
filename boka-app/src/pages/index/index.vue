<template>
  <view class="page-container">
    <!-- 顶部导航栏 -->
    <view class="nav-bar">
      <view class="nav-content">
        <view class="greeting">
          <text class="nav-title">Boka</text>
          <text class="nav-subtitle">发现美好，预约从这里开始</text>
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
        <text class="search-placeholder">搜索商家、活动、好友...</text>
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
          <text class="banner-title">发现周边好服务</text>
          <text class="banner-desc">预约服务，享受美好生活</text>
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
            <text class="arrow-text">›</text>
          </view>
        </view>
        <view class="card-text">
          <text class="card-title">约好友</text>
          <text class="card-desc">发起活动，约上好友一起</text>
        </view>
      </view>

      <view class="entrance-card merchant-card" @click="goMerchantBooking()">
        <view class="card-left">
          <view class="card-icon-wrap">
            <image class="card-icon-img merchant-icon" src="/static/homeIcon.png"></image>
          </view>
          <view class="card-arrow merchant-arrow">
            <text class="arrow-text">›</text>
          </view>
        </view>
        <view class="card-text">
          <text class="card-title">约商家</text>
          <text class="card-desc">预约服务，享受美好时光</text>
        </view>
      </view>
    </view>

    <!-- 服务分类 -->
    <view class="section animate-fadeIn">
      <view class="section-header">
        <text class="section-title">热门服务</text>
        <text class="section-more" @click="viewAllMerchants">全部服务 ></text>
      </view>
      <view class="type-grid">
        <view class="type-item" v-for="(item, index) in merchantTypes" :key="item._id"
              @click="goMerchantBooking(item._id)">
          <view class="type-icon" v-if="item.iconPath">
            <image :src="item.iconPath" mode="aspectFit" @error="onIconError(index)"></image>
          </view>
          <view class="type-icon type-icon-text" v-else>
            <text>{{ item.name[0] }}</text>
          </view>
          <text class="type-name">{{ item.name }}</text>
        </view>
      </view>
    </view>

    <!-- 热门推荐 -->
    <view class="section animate-fadeIn">
      <view class="section-header">
        <text class="section-title">热门推荐</text>
        <text class="section-more" @click="viewAllMerchants">查看更多 ></text>
      </view>
      <view class="merchant-list">
        <view class="hot-merchant-card" v-for="item in hotMerchants" :key="item._id"
              @click="goMerchantDetail(item._id)">
          <view class="merchant-avatar">
            <image :src="item.avatar" mode="aspectFill"></image>
          </view>
          <view class="merchant-info">
            <view class="merchant-name-row">
              <text class="merchant-name">{{ item.name }}</text>
              <text class="merchant-tag" v-if="item.isPremium">优质商家</text>
            </view>
            <view class="merchant-meta">
              <text class="merchant-rating">
                <text class="rating-num">{{ item.rating }}</text>
                <text class="rating-text">分</text>
              </text>
              <text class="merchant-reviews">{{ item.reviewCount }}条评价</text>
            </view>
            <view class="merchant-tags">
              <text class="tag-price">{{ item.price }}</text>
              <text class="tag-type" v-for="tag in item.tags" :key="tag">{{ tag }}</text>
            </view>
            <text class="merchant-distance">距离你 {{ item.distance }}</text>
          </view>
          <view class="merchant-action">
            <view class="book-btn">立即预约</view>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getMerchantTypes, getMerchantList } from '@/utils/request'
import { useUserStore } from '@/stores/user'
import { useFeatureStore } from '@/stores/features'
import { activityTypes } from '@/utils/mock'

export default {
  data() {
    return {
      userInfo: null,
      isLoggedIn: false,
      merchantTypes: [],
      hotMerchants: [],
      loading: true
    }
  },
  computed: {
    merchantEnabled() {
      const featureStore = useFeatureStore()
      return featureStore.merchantEnabled
    }
  },
  onLoad() {
    this.loadData()
  },
  onShow() {
    const userStore = useUserStore()
    this.userInfo = userStore.userInfo
    this.isLoggedIn = userStore.isLoggedIn
  },
  onPullDownRefresh() {
    this.loadData()
    uni.stopPullDownRefresh()
  },
  methods: {
    async loadData() {
      this.loading = true
      try {
        const [typesRes, merchantsRes] = await Promise.all([
          getMerchantTypes(),
          getMerchantList({ pageSize: 3 })
        ])
        if (typesRes && typesRes.success && typesRes.data) this.merchantTypes = typesRes.data
        if (merchantsRes && merchantsRes.success) this.hotMerchants = merchantsRes.data
      } catch (e) {
        console.error('加载数据失败:', e)
      } finally {
        this.loading = false
      }
    },
    goFriendBooking() {
      uni.navigateTo({ url: '/pages/friend/select-activity/select-activity' })
    },
    goMerchantBooking(typeId) {
      if (!this.merchantEnabled) {
        uni.showToast({ title: '商家功能暂未开通', icon: 'none' })
        return
      }
      if (typeId) {
        const type = this.merchantTypes.find(t => t._id === typeId)
        uni.navigateTo({
          url: `/pages/merchant/merchant-list/merchant-list?typeId=${typeId}&typeName=${encodeURIComponent(type ? type.name : '全部')}`
        })
      } else {
        uni.navigateTo({ url: '/pages/merchant/select-type/select-type' })
      }
    },
    goMerchantDetail(id) {
      if (!this.merchantEnabled) {
        uni.showToast({ title: '商家功能暂未开通', icon: 'none' })
        return
      }
      uni.navigateTo({ url: `/pages/merchant/booking-form/booking-form?merchantId=${id}` })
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
    onIconError(index) {
      this.merchantTypes[index].iconPath = ''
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
.search-btn { width: 140rpx; height: 64rpx; margin-right: 12rpx; background: linear-gradient(135deg, #7B68EE 0%, #9B8FFF 100%); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 28rpx; font-weight: 500; border-radius: 32rpx; }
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
.friend-arrow { background: linear-gradient(135deg, #7B68EE 0%, #9B8FFF 100%); }
.merchant-arrow { background: linear-gradient(135deg, #FF8A65 0%, #FF7043 100%); }
.arrow-text { font-size: 20rpx; color: #fff; }
.card-text { flex: 1; display: flex; flex-direction: column; padding-top: 4rpx; }
.card-title { font-size: 28rpx; font-weight: 600; color: #333; margin-bottom: 8rpx; }
.card-desc { font-size: 20rpx; color: #888; line-height: 1.4; }
.section { margin-bottom: 40rpx; position: relative; z-index: 2; }
.section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 24rpx; }
.section-title { font-size: 34rpx; font-weight: 600; color: #333; }
.section-more { font-size: 24rpx; color: #999; }
.type-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24rpx; background: #fff; border-radius: 24rpx; padding: 32rpx 16rpx; box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.04); }
.type-item { display: flex; flex-direction: column; align-items: center; gap: 12rpx; }
.type-icon { width: 96rpx; height: 96rpx; display: flex; align-items: center; justify-content: center; border-radius: 24rpx; overflow: hidden; }
.type-icon-text { background: linear-gradient(135deg, #7B68EE 0%, #9B8FFF 100%); color: #fff; font-size: 36rpx; font-weight: 600; }
.type-icon image { width: 100%; height: 100%; }
.type-name { font-size: 24rpx; color: #333; }
.merchant-list { display: flex; flex-direction: column; gap: 20rpx; }
.hot-merchant-card { display: flex; background: #fff; border-radius: 24rpx; padding: 24rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.04); }
.merchant-avatar { width: 160rpx; height: 160rpx; border-radius: 16rpx; overflow: hidden; margin-right: 24rpx; flex-shrink: 0; }
.merchant-avatar image { width: 100%; height: 100%; }
.merchant-info { flex: 1; display: flex; flex-direction: column; justify-content: space-between; }
.merchant-name-row { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.merchant-name { font-size: 30rpx; font-weight: 600; color: #333; }
.merchant-tag { font-size: 20rpx; color: #7B68EE; background: rgba(123,104,238,0.1); padding: 4rpx 12rpx; border-radius: 8rpx; }
.merchant-meta { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.merchant-rating { display: flex; align-items: baseline; }
.rating-num { font-size: 28rpx; color: #FF7043; font-weight: 600; }
.rating-text { font-size: 20rpx; color: #FF7043; margin-left: 2rpx; }
.merchant-reviews { font-size: 22rpx; color: #999; }
.merchant-tags { display: flex; gap: 8rpx; margin-bottom: 8rpx; }
.tag-price { font-size: 22rpx; color: #FF7043; background: rgba(255,112,67,0.1); padding: 4rpx 12rpx; border-radius: 8rpx; }
.tag-type { font-size: 22rpx; color: #666; background: #F5F5F5; padding: 4rpx 12rpx; border-radius: 8rpx; }
.merchant-distance { font-size: 22rpx; color: #999; }
.merchant-action { display: flex; align-items: flex-end; }
.book-btn { padding: 12rpx 28rpx; background: linear-gradient(135deg, #7B68EE 0%, #9B8FFF 100%); color: #fff; font-size: 24rpx; font-weight: 500; border-radius: 32rpx; }
</style>
