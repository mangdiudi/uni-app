<template>
  <view class="splash-container">
    <view class="splash-particle p1 floating-orb"></view>
    <view class="splash-particle p2 floating-orb" style="animation-delay: -1.5s;"></view>
    <view class="splash-particle p3 floating-orb" style="animation-delay: -3s;"></view>
    <view class="splash-particle p4 floating-orb" style="animation-delay: -4.5s;"></view>
    <view class="splash-particle p5 floating-orb" style="animation-delay: -2s;"></view>
    <view class="logo-wrapper">
      <text class="logo-text">约</text>
    </view>
    <text class="app-name">Boka</text>
    <text class="app-slogan">社交预约 · 智能生活 · 便捷服务</text>
    <view class="loading-wrapper" v-if="loading">
      <view class="loading-dot"></view>
      <view class="loading-dot"></view>
      <view class="loading-dot"></view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return { loading: true }
  },
  onLoad() {
    setTimeout(() => {
      this.loading = false
      const token = uni.getStorageSync('token')
      if (token) {
        uni.switchTab({ url: '/pages/index/index' })
      } else {
        uni.redirectTo({ url: '/pages/login/login' })
      }
    }, 1500)
  }
}
</script>

<style scoped>
.splash-container {
  min-height: 100vh;
  background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 50%, #5B7FFF 100%);
  background-size: 200% 200%;
  animation: gradientShift 8s ease infinite;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  position: relative; overflow: hidden;
}
.splash-particle {
  position: absolute; border-radius: 50%; background: rgba(255,255,255,0.15); filter: blur(4px);
  z-index: 0; pointer-events: none;
}
.p1 { width: 24rpx; height: 24rpx; top: 15%; left: 20%; }
.p2 { width: 16rpx; height: 16rpx; top: 25%; right: 25%; }
.p3 { width: 20rpx; height: 20rpx; bottom: 30%; left: 30%; }
.p4 { width: 12rpx; height: 12rpx; bottom: 20%; right: 20%; }
.p5 { width: 18rpx; height: 18rpx; top: 50%; left: 10%; }
.logo-wrapper {
  width: 200rpx; height: 200rpx; background: #ffffff; border-radius: 50rpx;
  display: flex; align-items: center; justify-content: center; margin-bottom: 40rpx;
  box-shadow: 0 20rpx 60rpx rgba(91, 127, 255, 0.4), 0 0 80rpx rgba(124, 92, 252, 0.3); animation: logoPulse 2s ease-in-out infinite;
  position: relative; z-index: 1;
}
@keyframes logoPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
.logo-text {
  font-size: 96rpx; font-weight: 700;
  background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.app-name { font-size: 56rpx; font-weight: 700; color: #ffffff; margin-bottom: 16rpx; }
.app-slogan { font-size: 28rpx; color: rgba(255, 255, 255, 0.8); margin-bottom: 60rpx; }
.loading-wrapper { display: flex; gap: 16rpx; }
.loading-dot {
  width: 16rpx; height: 16rpx; background: rgba(255, 255, 255, 0.8);
  border-radius: 50%; animation: dotBounce 1.4s ease-in-out infinite;
}
.loading-dot:nth-child(1) { animation-delay: 0s; }
.loading-dot:nth-child(2) { animation-delay: 0.2s; }
.loading-dot:nth-child(3) { animation-delay: 0.4s; }
@keyframes dotBounce {
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.5; }
  40% { transform: scale(1); opacity: 1; }
}
</style>
