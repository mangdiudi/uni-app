<template>
  <view class="page-container">
    <!-- 步骤指示器 -->
    <view class="steps">
      <view class="step active"><view class="step-dot"></view><text class="step-text">选择活动</text></view>
      <view class="step-line"></view>
      <view class="step"><view class="step-dot"></view><text class="step-text">填写详情</text></view>
      <view class="step-line"></view>
      <view class="step"><view class="step-dot"></view><text class="step-text">选择好友</text></view>
      <view class="step-line"></view>
      <view class="step"><view class="step-dot"></view><text class="step-text">完成</text></view>
    </view>

    <!-- 活动类型网格 -->
    <view class="activity-grid animate-fadeIn">
     <view :class="['activity-item staggered-item', selectedType && selectedType.id === item.id ? 'selected' : '']"
            v-for="(item, idx) in activityTypes" :key="item.id"
            :style="{ animationDelay: (idx * 0.05) + 's' }"
            @click="onSelectType(item)">
        <view class="activity-icon" :style="{ backgroundColor: item.color + '20' }">
          <image :src="item.icon" mode="aspectFit" class="activity-icon-img"></image>
        </view>
        <text class="activity-name">{{ item.name }}</text>
      </view>
    </view>

    <!-- 自定义活动输入 -->
    <view class="custom-section animate-fadeIn" v-if="selectedType && selectedType.id === 8">
      <text class="section-title">自定义活动名称</text>
      <input class="custom-input" placeholder="请输入活动名称" v-model="customActivity" maxlength="20" />
    </view>

    <!-- 确认按钮 -->
    <view class="bottom-bar safe-area-bottom">
      <button class="btn-primary" @click="onConfirm">下一步</button>
    </view>
  </view>
</template>

<script>
import { activityTypes } from '@/utils/mock'
import { checkLogin } from '@/utils/guard'

export default {
  data() {
    return { activityTypes, selectedType: null, customActivity: '' }
  },
  onShow() { checkLogin() },
  methods: {
    onSelectType(item) {
      this.selectedType = { id: item.id, name: item.name }
    },
    onConfirm() {
      let activityName = ''
      if (this.selectedType && this.selectedType.id === 8) {
        if (!this.customActivity.trim()) { uni.showToast({ title: '请输入活动名称', icon: 'none' }); return }
        activityName = this.customActivity
      } else if (this.selectedType) {
        activityName = this.selectedType.name
      } else {
        uni.showToast({ title: '请选择活动类型', icon: 'none' }); return
      }
      uni.navigateTo({
        url: `/pages/friend/fill-details/fill-details?activity=${encodeURIComponent(activityName)}&activityId=${this.selectedType.id}`
      })
    }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; padding-bottom: 180rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), #F5F7FA; }
.steps { display: flex; align-items: center; justify-content: center; margin-bottom: 60rpx; padding: 24rpx 0; }
.step { display: flex; flex-direction: column; align-items: center; }
.step-dot { width: 24rpx; height: 24rpx; border-radius: 50%; background: #D0D0D0; margin-bottom: 12rpx; }
.step.active .step-dot { background: #5B7FFF; box-shadow: 0 0 0 8rpx rgba(91,127,255,0.2), 0 0 16rpx rgba(91,127,255,0.4); }
.step-text { font-size: 22rpx; color: #999; }
.step.active .step-text { color: #5B7FFF; font-weight: 500; }
.step-line { width: 60rpx; height: 4rpx; background: #D0D0D0; margin: 0 8rpx; margin-bottom: 32rpx; border-radius: 4rpx; }
.step-line.active { background: linear-gradient(90deg, #5B7FFF, #7C5CFC); }
.activity-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24rpx; margin-bottom: 40rpx; }
.activity-item { display: flex; flex-direction: column; align-items: center; padding: 28rpx 16rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; box-shadow: var(--shadow-sm); transition: transform 0.2s ease; }
.activity-item:active { transform: scale(0.95); }
.activity-item.selected { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); box-shadow: 0 8rpx 24rpx rgba(91,127,255,0.4), 0 0 32rpx rgba(124,92,252,0.2); border-color: transparent; }
.activity-icon { width: 88rpx; height: 88rpx; display: flex; align-items: center; justify-content: center; border-radius: 24rpx; margin-bottom: 12rpx; }
.activity-icon-img { width: 44rpx; height: 44rpx; }
.activity-item.selected .activity-icon { background: rgba(255,255,255,0.2); }
.activity-name { font-size: 24rpx; color: #333; }
.activity-item.selected .activity-name { color: #fff; font-weight: 500; }
.custom-section { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; padding: 32rpx; margin-bottom: 40rpx; box-shadow: var(--shadow-sm); }
.section-title { font-size: 28rpx; font-weight: 500; color: #333; margin-bottom: 20rpx; display: block; }
.custom-input { width: 100%; height: 88rpx; background: #F8F9FB; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; border: 2rpx solid transparent; transition: all 0.3s ease; }
.custom-input:focus { border-color: #5B7FFF; background: #fff; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.1); }
.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 24rpx 30rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1rpx solid var(--glass-border); box-shadow: 0 -4rpx 20rpx rgba(91,127,255,0.06); }
</style>
