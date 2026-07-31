<template>
  <view class="splash">
    <view class="splash__glow"></view>
    <view class="splash__content">
      <view class="splash__logo">
        <view class="splash__seal-wrap">
          <view class="seal seal--lg seal--gold splash__seal">
            <text class="seal__text">厨意</text>
          </view>
        </view>
        <text class="splash__brand font-display">厨意</text>
        <view class="splash__divider"></view>
        <text class="splash__tagline">AI 为你出厨意</text>
      </view>
    </view>
    <view class="splash__loading">
      <view class="splash__dot"></view>
      <view class="splash__dot splash__dot--2"></view>
      <view class="splash__dot splash__dot--3"></view>
    </view>
  </view>
</template>

<script>
export default {
  onLoad() {
    setTimeout(() => {
      const token = uni.getStorageSync('token')
      if (token) {
        uni.switchTab({ url: '/pages/home/home' })
      } else {
        uni.redirectTo({ url: '/pages/login/login' })
      }
    }, 1800)
  }
}
</script>

<style lang="scss" scoped>
.splash {
  min-height: 100vh;
  background: linear-gradient(160deg, #2D2D2D 0%, #3D3520 50%, #5A4A1E 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;

  &__glow {
    position: absolute;
    top: 20%;
    left: 50%;
    transform: translateX(-50%);
    width: 500rpx;
    height: 500rpx;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(212, 175, 55, 0.08) 0%, transparent 70%);
    animation: pulse 4s ease-in-out infinite;
  }

  &__content {
    position: relative;
    z-index: 1;
    animation: scaleIn 0.8s ease-out;
  }

  &__logo {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;
  }

  &__seal-wrap {
    margin-bottom: 16rpx;
  }

  &__seal {
    transform: rotate(-6deg);
    animation: sealIn 0.9s cubic-bezier(0.34, 1.56, 0.64, 1) both;
  }

  &__brand {
    font-size: 100rpx;
    font-weight: 700;
    color: #FFFFFF;
    letter-spacing: 12rpx;
    text-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.15);
  }

  &__divider {
    width: 48rpx;
    height: 3rpx;
    background: rgba(212, 175, 55, 0.5);
    border-radius: 2rpx;
  }

  &__tagline {
    font-size: 26rpx;
    color: rgba(212, 175, 55, 0.7);
    letter-spacing: 8rpx;
    font-weight: 400;
  }

  &__loading {
    position: absolute;
    bottom: 180rpx;
    display: flex;
    gap: 14rpx;
  }

  &__dot {
    width: 12rpx;
    height: 12rpx;
    border-radius: 50%;
    background: rgba(212, 175, 55, 0.5);
    animation: dotBounce 1.4s ease-in-out infinite;

    &--2 { animation-delay: 0.2s; }
    &--3 { animation-delay: 0.4s; }
  }
}
</style>
