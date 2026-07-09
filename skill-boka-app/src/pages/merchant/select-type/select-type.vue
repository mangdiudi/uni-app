<template>
  <view class="page-container">
    <!-- 搜索框 -->
    <view class="search-box animate-fadeIn" @click="onSearch">
      <image src="/static/icons/icon-search.svg" class="search-icon-img" mode="aspectFit" />
      <text class="search-placeholder">搜索服务...</text>
    </view>

    <!-- 商家类型网格 -->
    <view class="type-section animate-fadeIn">
      <text class="section-title gradient-text">服务分类</text>
      <view class="type-grid">
        <view class="type-item staggered-item" v-for="(item, idx) in merchantTypes" :key="item._id"
              :style="{ animationDelay: (idx * 0.05) + 's' }"
              @click="onSelectType(item._id, item.name)">
          <view class="type-icon" :style="{ backgroundColor: (item.color || '#5B7FFF') + '20' }">
            <image :src="item.icon || '/static/icons/icon-store.svg'" class="type-icon-img" mode="aspectFit" />
          </view>
          <text class="type-name">{{ item.name }}</text>
        </view>
      </view>
    </view>

    <!-- 推荐商家 -->
    <view class="recommend-section animate-fadeIn">
      <text class="section-title gradient-text">为你推荐</text>
      <view class="recommend-list">
        <view class="recommend-card staggered-item" v-for="(item, idx) in recommendMerchants" :key="item._id"
              :style="{ animationDelay: (idx * 0.06) + 's' }"
              @click="goMerchantDetail(item._id)">
          <view class="card-left">
            <view class="card-avatar">
              <image v-if="item.logo" :src="item.logo" mode="aspectFill"></image>
              <view v-else class="avatar-placeholder"><image src="/static/icons/icon-store.svg" class="placeholder-icon" mode="aspectFit" /></view>
            </view>
            <view class="card-info">
              <text class="card-name">{{ item.name }}</text>
              <view class="card-meta">
                <text class="rating">★ {{ item.rating || '5.0' }}</text>
                <text class="distance" v-if="item.distance">{{ item.distance }}</text>
              </view>
              <text class="price" v-if="item.price">{{ item.price }}</text>
            </view>
          </view>
          <view class="chevron-right" style="border-color: #CCC; width: 12rpx; height: 12rpx;"></view>
        </view>

        <view class="empty-state" v-if="!loading && recommendMerchants.length === 0">
          <text class="empty-text">暂无推荐商家</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getMerchantTypes, getMerchantList } from '@/utils/request'

export default {
  data() {
    return { merchantTypes: [], recommendMerchants: [], loading: true }
  },
  onLoad() { this.loadData() },
  onShow() { this.loadData() },
  methods: {
    async loadData() {
      this.loading = true
      try {
        const [typesRes, merchantsRes] = await Promise.all([
          getMerchantTypes(),
          getMerchantList({ pageSize: 3 })
        ])
        if (typesRes.success && typesRes.data) this.merchantTypes = typesRes.data
        if (merchantsRes.success && merchantsRes.data) this.recommendMerchants = merchantsRes.data
      } catch (e) {
        console.error('加载数据失败:', e)
      } finally {
        this.loading = false
      }
    },
    onSelectType(id, name) {
      uni.navigateTo({ url: `/pages/merchant/merchant-list/merchant-list?typeId=${id}&typeName=${encodeURIComponent(name)}` })
    },
    goMerchantDetail(id) {
      uni.navigateTo({ url: `/pages/merchant/booking-form/booking-form?merchantId=${id}` })
    },
    onSearch() {
      uni.navigateTo({ url: '/pages/index/search/search' })
    }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; }
.search-box { display: flex; align-items: center; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 40rpx; padding: 0 28rpx; height: 88rpx; margin-bottom: 40rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); gap: 16rpx; }
.search-placeholder { font-size: 28rpx; color: #999; }
.search-icon-img { width: 32rpx; height: 32rpx; flex-shrink: 0; }
.type-section, .recommend-section { margin-bottom: 40rpx; }
.section-title { font-size: 32rpx; font-weight: 600; color: #333; margin-bottom: 24rpx; display: block; }
.type-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24rpx; }
.type-item { display: flex; flex-direction: column; align-items: center; padding: 32rpx 16rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.type-item:active { transform: scale(0.93); transition: transform 0.15s ease; }
.type-icon { width: 100rpx; height: 100rpx; display: flex; align-items: center; justify-content: center; border-radius: 28rpx; margin-bottom: 16rpx; }
.type-icon-img { width: 56rpx; height: 56rpx; }
.type-name { font-size: 26rpx; color: #333; font-weight: 500; }
.recommend-list { display: flex; flex-direction: column; gap: 20rpx; }
.recommend-card { display: flex; align-items: center; justify-content: space-between; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; padding: 28rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.recommend-card:active { transform: scale(0.97); transition: transform 0.15s ease; }
.card-left { display: flex; align-items: center; }
.card-avatar { width: 120rpx; height: 120rpx; border-radius: 16rpx; overflow: hidden; margin-right: 24rpx; }
.card-avatar image { width: 100%; height: 100%; }
.card-info { display: flex; flex-direction: column; }
.card-name { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 8rpx; }
.card-meta { display: flex; align-items: center; gap: 16rpx; margin-bottom: 8rpx; }
.rating { display: flex; align-items: center; font-size: 24rpx; color: #FF9500; font-weight: 500; }
.distance { font-size: 22rpx; color: #999; }
.price { font-size: 26rpx; color: #FF7043; font-weight: 600; }
.avatar-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #F0F2F5; }
.placeholder-icon { width: 56rpx; height: 56rpx; }
.empty-state { display: flex; justify-content: center; padding: 60rpx 0; }
.empty-text { font-size: 26rpx; color: #999; }
</style>
