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
      <view :class="['activity-item', selectedType && selectedType.id === item.id ? 'selected' : '']"
            v-for="item in activityTypes" :key="item.id"
            @click="onSelectType(item)">
        <view class="activity-icon" :style="{ backgroundColor: item.color + '20' }">
          <text :style="{ color: item.color, fontSize: '44rpx' }">{{ item.icon }}</text>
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
.page-container { padding: 30rpx; padding-bottom: 180rpx; min-height: 100vh; background: #F5F7FA; }
.steps { display: flex; align-items: center; justify-content: center; margin-bottom: 60rpx; padding: 24rpx 0; }
.step { display: flex; flex-direction: column; align-items: center; }
.step-dot { width: 24rpx; height: 24rpx; border-radius: 50%; background: #D0D0D0; margin-bottom: 12rpx; }
.step.active .step-dot { background: #5B7FFF; box-shadow: 0 0 0 8rpx rgba(91,127,255,0.2); }
.step-text { font-size: 22rpx; color: #999; }
.step.active .step-text { color: #5B7FFF; font-weight: 500; }
.step-line { width: 60rpx; height: 4rpx; background: #D0D0D0; margin: 0 8rpx; margin-bottom: 32rpx; }
.activity-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 24rpx; margin-bottom: 40rpx; }
.activity-item { display: flex; flex-direction: column; align-items: center; padding: 28rpx 16rpx; background: #fff; border-radius: 20rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.05); }
.activity-item.selected { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); box-shadow: 0 8rpx 24rpx rgba(91,127,255,0.4); }
.activity-icon { width: 88rpx; height: 88rpx; display: flex; align-items: center; justify-content: center; border-radius: 24rpx; margin-bottom: 12rpx; }
.activity-item.selected .activity-icon { background: rgba(255,255,255,0.2); }
.activity-name { font-size: 24rpx; color: #333; }
.activity-item.selected .activity-name { color: #fff; font-weight: 500; }
.custom-section { background: #fff; border-radius: 20rpx; padding: 32rpx; margin-bottom: 40rpx; box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.05); }
.section-title { font-size: 28rpx; font-weight: 500; color: #333; margin-bottom: 20rpx; display: block; }
.custom-input { width: 100%; height: 88rpx; background: #F8F9FB; border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; }
.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 24rpx 30rpx; background: #fff; box-shadow: 0 -4rpx 20rpx rgba(0,0,0,0.05); }
.btn-primary { width: 100%; height: 96rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 48rpx; font-size: 32rpx; font-weight: 600; }
</style>
