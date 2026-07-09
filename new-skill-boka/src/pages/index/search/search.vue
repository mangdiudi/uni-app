<template>
  <view class="page-container">
    <!-- 搜索栏 -->
    <view class="search-bar">
      <view class="search-input-wrap">
        <image class="search-icon" src="/static/搜索.png" mode="aspectFit"></image>
        <input class="search-input" placeholder="搜索活动、好友..." v-model="keyword"
               @confirm="onSearch" :focus="true" confirm-type="search" />
        <view class="clear-btn" v-if="keyword" @click="onClear">
          <text>✕</text>
        </view>
      </view>
      <view class="search-btn" @click="onSearch">
        <text>搜索</text>
      </view>
    </view>

    <!-- 搜索结果 -->
    <view class="result-list" v-if="results.length > 0">
      <view class="result-item staggered-item" v-for="(item, idx) in results" :key="item._id"
            :style="{ animationDelay: (idx * 0.05) + 's' }"
            @click="goMerchantDetail(item._id)">
        <view class="result-avatar">
          <image :src="item.logo || '/static/avatar-default.png'" mode="aspectFill"></image>
        </view>
        <view class="result-info">
          <text class="result-name">{{ item.name }}</text>
          <view class="result-meta">
            <text class="result-rating" v-if="item.rating > 0">★ {{ item.rating }}</text>
            <text class="result-reviews">{{ item.reviewCount || 0 }}条评价</text>
          </view>
          <view class="result-tags" v-if="item.serviceTags && item.serviceTags.length > 0">
            <text class="tag" v-for="tag in item.serviceTags" :key="tag">{{ tag }}</text>
          </view>
          <text class="result-address" v-if="item.address">{{ item.address }}</text>
        </view>
        <view class="result-action">
          <view class="book-btn">预约</view>
        </view>
      </view>
    </view>

    <!-- 搜索功能预告 -->
    <view class="empty-state" v-if="!searched && !merchantEnabled">
      <image src="/static/icons/icon-search.svg" class="empty-icon-img" mode="aspectFit" />
      <text class="empty-text">搜索功能即将上线</text>
      <text class="empty-hint">敬请期待</text>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-if="searched && results.length === 0 && !loading && merchantEnabled">
      <image src="/static/icons/icon-search.svg" class="empty-icon-img" mode="aspectFit" />
      <text class="empty-text">未找到相关结果</text>
      <text class="empty-hint">换个关键词试试吧</text>
    </view>

    <!-- 加载状态 -->
    <view class="skeleton-list" v-if="loading">
      <view class="skeleton-card" v-for="n in 3" :key="n">
        <view class="skeleton-avatar skeleton"></view>
        <view class="skeleton-body">
          <view class="skeleton-line w60 skeleton"></view>
          <view class="skeleton-line w40 skeleton"></view>
          <view class="skeleton-line w80 skeleton"></view>
        </view>
        <view class="skeleton-btn skeleton"></view>
      </view>
    </view>
  </view>
</template>

<script>
import { searchMerchants } from '@/utils/request'
import { useFeatureStore } from '@/stores/features'

export default {
  data() {
    return {
      keyword: '',
      results: [],
      loading: false,
      searched: false,
      page: 1,
      pageSize: 10,
      hasMore: true
    }
  },
  computed: {
    merchantEnabled() {
      const featureStore = useFeatureStore()
      return featureStore.merchantEnabled
    }
  },
  methods: {
    onClear() {
      this.keyword = ''
      this.results = []
      this.searched = false
    },
    async onSearch() {
      if (!this.merchantEnabled) {
        this.searched = true
        return
      }
      if (!this.keyword.trim()) {
        uni.showToast({ title: '请输入搜索关键词', icon: 'none' })
        return
      }
      this.page = 1
      this.hasMore = true
      await this.doSearch(true)
    },
    async doSearch(refresh = false) {
      if (this.loading) return
      if (!refresh && !this.hasMore) return
      this.loading = true
      try {
        const page = refresh ? 1 : this.page
        const res = await searchMerchants({ keyword: this.keyword, page, pageSize: this.pageSize })
        if (res.success) {
          const results = refresh ? res.data : [...this.results, ...res.data]
          this.results = results
          this.page = page + 1
          this.hasMore = results.length < res.total
          this.searched = true
        } else {
          this.searched = true
        }
      } catch (e) {
        console.error('搜索失败:', e)
        this.searched = true
      } finally {
        this.loading = false
      }
    },
    goMerchantDetail(id) {
      if (!this.merchantEnabled) {
        uni.showToast({ title: '商家功能暂未开通', icon: 'none' })
        return
      }
      uni.navigateTo({ url: `/pages/merchant/booking-form/booking-form?merchantId=${id}` })
    }
  },
  onReachBottom() {
    this.doSearch(false)
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; }
.search-bar { display: flex; align-items: center; padding: 20rpx 30rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border-bottom: 1rpx solid rgba(255,255,255,0.5); box-shadow: 0 2rpx 8rpx rgba(91,127,255,0.08); position: sticky; top: 0; z-index: 10; }
.search-input-wrap { flex: 1; display: flex; align-items: center; height: 72rpx; background: #F5F7FA; border-radius: 36rpx; padding: 0 24rpx; }
.search-icon { width: 32rpx; height: 32rpx; margin-right: 12rpx; opacity: 0.5; }
.search-input { flex: 1; font-size: 28rpx; color: #333; }
.clear-btn { width: 40rpx; height: 40rpx; display: flex; align-items: center; justify-content: center; }
.clear-btn text { font-size: 24rpx; color: #999; }
.search-btn { margin-left: 20rpx; padding: 0 24rpx; height: 72rpx; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 36rpx; color: #fff; font-size: 28rpx; font-weight: 500; }
.result-list { padding: 20rpx 30rpx; }
.result-item { display: flex; align-items: center; padding: 24rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; margin-bottom: 16rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.result-item:active { transform: scale(0.98); transition: transform 0.15s ease; }
.result-avatar { width: 120rpx; height: 120rpx; border-radius: 16rpx; overflow: hidden; margin-right: 20rpx; flex-shrink: 0; }
.result-avatar image { width: 100%; height: 100%; }
.result-info { flex: 1; display: flex; flex-direction: column; }
.result-name { font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 8rpx; }
.result-meta { display: flex; align-items: center; gap: 12rpx; margin-bottom: 8rpx; }
.result-rating { font-size: 24rpx; color: #FF7043; font-weight: 500; }
.result-reviews { font-size: 22rpx; color: #999; }
.result-tags { display: flex; gap: 8rpx; margin-bottom: 8rpx; flex-wrap: wrap; }
.result-tags .tag { font-size: 20rpx; color: #666; background: #F5F5F5; padding: 4rpx 12rpx; border-radius: 8rpx; }
.result-address { font-size: 22rpx; color: #999; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.result-action { margin-left: 16rpx; }
.book-btn { padding: 12rpx 28rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; font-size: 24rpx; font-weight: 500; border-radius: 32rpx; }
.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 200rpx 0; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; margin: 20rpx 30rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.empty-icon-img { width: 120rpx; height: 120rpx; margin-bottom: 24rpx; }
.empty-text { font-size: 30rpx; color: #666; margin-bottom: 12rpx; }
.empty-hint { font-size: 24rpx; color: #999; }
.skeleton-list { padding: 20rpx 30rpx; }
.skeleton-card { display: flex; align-items: center; padding: 24rpx; background: rgba(255,255,255,0.72); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; margin-bottom: 16rpx; }
.skeleton-avatar { width: 120rpx; height: 120rpx; border-radius: 16rpx; margin-right: 20rpx; flex-shrink: 0; }
.skeleton-body { flex: 1; display: flex; flex-direction: column; gap: 12rpx; }
.skeleton-line { height: 24rpx; border-radius: 8rpx; }
.skeleton-line.w60 { width: 60%; }
.skeleton-line.w40 { width: 40%; }
.skeleton-line.w80 { width: 80%; }
.skeleton-btn { width: 80rpx; height: 56rpx; border-radius: 32rpx; flex-shrink: 0; }
</style>
