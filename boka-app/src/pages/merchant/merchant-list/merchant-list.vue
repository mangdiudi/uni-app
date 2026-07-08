<template>
  <view class="page-container">
    <view class="sort-bar animate-fadeIn">
      <view :class="['sort-item', sortType === item.value ? 'active' : '']"
            v-for="item in sortOptions" :key="item.value"
            @click="onSortChange(item.value)">
        <text>{{ item.label }}</text>
      </view>
    </view>

    <view class="merchant-list animate-fadeIn">
      <view class="merchant-card" v-for="item in merchants" :key="item._id"
            @click="goBooking(item._id)">
        <view class="merchant-avatar">
          <image :src="item.logo || '/static/avatar-default.png'" mode="aspectFill"></image>
        </view>
        <view class="merchant-info">
          <view class="merchant-header">
            <text class="merchant-name">{{ item.name }}</text>
            <view class="merchant-rating" v-if="item.rating > 0">
              <text>★ {{ item.rating }}</text>
            </view>
          </view>
          <view class="merchant-meta">
            <text class="review-count">{{ item.reviewCount || 0 }}条评价</text>
          </view>
          <view class="merchant-tags" v-if="item.serviceTags && item.serviceTags.length > 0">
            <text class="tag" v-for="tag in item.serviceTags" :key="tag">{{ tag }}</text>
          </view>
          <view class="merchant-address" v-if="item.address">
            <image src="/static/icons/icon-location.svg" class="addr-icon" mode="aspectFit" /><text>{{ item.address }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getMerchantList } from '@/utils/request'

export default {
  data() {
    return {
      typeName: '', typeId: '', merchants: [], sortType: 'recommend',
      sortOptions: [
        { value: 'recommend', label: '智能推荐' },
        { value: 'distance', label: '距离最近' },
        { value: 'rating', label: '评分最高' },
        { value: 'price', label: '价格最低' }
      ],
      page: 1, pageSize: 10, total: 0, loading: false, hasMore: true
    }
  },
  onLoad(options) {
    this.typeName = decodeURIComponent(options.typeName || '全部商家')
    this.typeId = options.typeId || ''
    uni.setNavigationBarTitle({ title: this.typeName })
    this.loadMerchants(true)
  },
  onReachBottom() { this.loadMerchants(false) },
  onPullDownRefresh() { this.loadMerchants(true); uni.stopPullDownRefresh() },
  methods: {
    async loadMerchants(refresh = false) {
      if (this.loading) return
      if (!refresh && !this.hasMore) return
      this.loading = true
      try {
        const page = refresh ? 1 : this.page
        const res = await getMerchantList({ typeId: this.typeId, page, pageSize: this.pageSize })
        if (res.success) {
          const merchants = refresh ? res.data : [...this.merchants, ...res.data]
          this.merchants = merchants
          this.total = res.total
          this.page = page + 1
          this.hasMore = merchants.length < res.total
        } else {
          uni.showToast({ title: '加载失败', icon: 'none' })
        }
      } catch (e) {
        console.error('加载商家列表失败:', e)
      } finally {
        this.loading = false
      }
    },
    onSortChange(value) {
      this.sortType = value
      this.loadMerchants(true)
    },
    goBooking(id) {
      uni.navigateTo({ url: `/pages/merchant/booking-form/booking-form?merchantId=${id}` })
    }
  }
}
</script>

<style scoped>
.page-container { padding: 0 30rpx; padding-top: 20rpx; min-height: 100vh; background: #F5F7FA; }
.sort-bar { display: flex; gap: 24rpx; padding: 20rpx 0; margin-bottom: 20rpx; }
.sort-item { font-size: 26rpx; color: #666; padding: 12rpx 24rpx; border-radius: 20rpx; background: #fff; }
.sort-item.active { background: #5B7FFF; color: #fff; font-weight: 500; }
.merchant-list { display: flex; flex-direction: column; gap: 24rpx; }
.merchant-card { background: #fff; border-radius: 24rpx; overflow: hidden; box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.06); }
.merchant-avatar { width: 100%; height: 300rpx; }
.merchant-avatar image { width: 100%; height: 100%; }
.merchant-info { padding: 24rpx; }
.merchant-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12rpx; }
.merchant-name { font-size: 32rpx; font-weight: 600; color: #333; }
.merchant-rating { font-size: 28rpx; color: #FF9500; font-weight: 600; }
.merchant-meta { display: flex; align-items: center; gap: 8rpx; margin-bottom: 12rpx; }
.review-count { font-size: 24rpx; color: #999; }
.merchant-tags { display: flex; gap: 8rpx; margin-bottom: 12rpx; flex-wrap: wrap; }
.tag { font-size: 22rpx; padding: 6rpx 16rpx; background: rgba(91,127,255,0.1); color: #5B7FFF; border-radius: 8rpx; }
.merchant-address { display: flex; align-items: center; gap: 8rpx; font-size: 24rpx; color: #999; }
.addr-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
</style>
