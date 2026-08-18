<template>
  <view class="login">
    <!-- 全屏品牌背景图 -->
    <image
      class="login__bg"
      src="/static/images/login-bg.jpg"
      mode="aspectFill"
    ></image>
    <!-- 渐变遮罩：保证文字可读性 -->
    <view class="login__mask"></view>

    <!-- 胶囊按钮安全区占位 -->
    <view :style="{ height: statusBarHeight + navBarHeight + 'px' }"></view>

    <view class="login__content">
      <!-- 品牌区 -->
      <view class="login__brand animate-scale-in">
        <view class="seal seal--lg seal--gold login__seal">
          <text class="seal__text">厨意</text>
        </view>
        <text class="login__title font-display">厨意</text>
        <view class="login__divider"></view>
        <text class="login__subtitle">拍下食材，AI 为你出厨意</text>
      </view>

      <!-- 功能卖点 -->
      <view class="login__features animate-fade-in-up delay-1">
        <view class="login__feature">
          <text class="login__feature-dot"></text>
          <text class="login__feature-text">拍一拍食材，自动识别</text>
        </view>
        <view class="login__feature">
          <text class="login__feature-dot"></text>
          <text class="login__feature-text">AI 出菜谱，步骤清晰不翻车</text>
        </view>
        <view class="login__feature">
          <text class="login__feature-dot"></text>
          <text class="login__feature-text">用餐计划，每餐不重样</text>
        </view>
      </view>
    </view>

    <!-- 底部登录区 -->
    <view class="login__bottom animate-fade-in-up delay-2">
      <button
        class="login__btn tap-scale"
        @tap="handleWxLogin"
        :disabled="loading"
      >
        <text class="login__btn-text">{{
          loading ? "登录中…" : "微信一键登录"
        }}</text>
      </button>
      <view class="login__terms">
        <text class="login__terms-text"
          >登录即代表同意《用户协议》和《隐私政策》</text
        >
      </view>
    </view>
  </view>
</template>

<script>
import { useUserStore } from "../../stores/user";

export default {
  setup() {
    const userStore = useUserStore();
    return { userStore };
  },
  data() {
    return {
      statusBarHeight: 20,
      navBarHeight: 44,
      loading: false,
    };
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    const menuBtn = uni.getMenuButtonBoundingClientRect();
    this.navBarHeight = (menuBtn.top - this.statusBarHeight) * 2 + menuBtn.height;
  },
  methods: {
    // 一键静默登录：wx.login 取 code 换 openid，账号与全部用户数据关联
    // 头像/昵称不影响关联，后置到「我的」页自愿完善
    async handleWxLogin() {
      if (this.loading) return;
      this.loading = true;
      try {
        await this.userStore.loginWithWx({});
        uni.switchTab({ url: "/pages/home/home" });
      } catch (err) {
        uni.showToast({ title: "登录失败：" + err.message, icon: "none" });
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.login {
  min-height: 100vh;
  background: #1a1a17;
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;

  &__bg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
  }

  &__mask {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 1;
    background: linear-gradient(
      180deg,
      rgba(20, 18, 14, 0.55) 0%,
      rgba(20, 18, 14, 0.2) 30%,
      rgba(20, 18, 14, 0.35) 60%,
      rgba(20, 18, 14, 0.88) 100%
    );
    pointer-events: none;
  }

  &__content {
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 120rpx;
    flex: 1;
  }

  &__brand {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;
  }

  &__seal {
    transform: rotate(-6deg);
    margin-bottom: 8rpx;
  }

  &__title {
    font-size: 92rpx;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 14rpx;
    text-shadow: 0 4rpx 32rpx rgba(0, 0, 0, 0.5);
  }

  &__divider {
    width: 44rpx;
    height: 3rpx;
    background: rgba(212, 175, 55, 0.6);
    border-radius: 2rpx;
  }

  &__subtitle {
    font-size: 26rpx;
    color: rgba(232, 226, 208, 0.85);
    letter-spacing: 3rpx;
    text-shadow: 0 2rpx 16rpx rgba(0, 0, 0, 0.5);
  }

  &__features {
    margin-top: 88rpx;
    display: flex;
    flex-direction: column;
    gap: 24rpx;
    padding: 36rpx 48rpx;
    background: rgba(20, 18, 14, 0.35);
    border: 1rpx solid rgba(212, 175, 55, 0.25);
    border-radius: var(--radius-lg);
    backdrop-filter: blur(8rpx);
  }

  &__feature {
    display: flex;
    align-items: center;
    gap: 18rpx;
  }

  &__feature-dot {
    width: 10rpx;
    height: 10rpx;
    border-radius: 50%;
    background: var(--color-primary);
    box-shadow: 0 0 12rpx rgba(212, 175, 55, 0.6);
  }

  &__feature-text {
    font-size: var(--font-sm);
    color: rgba(255, 255, 255, 0.92);
    letter-spacing: 2rpx;
  }

  &__bottom {
    position: relative;
    z-index: 2;
    padding: 0 64rpx calc(48rpx + env(safe-area-inset-bottom));
  }

  &__btn {
    height: 96rpx;
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: var(--gradient-primary);
    box-shadow: 0 12rpx 36rpx rgba(212, 175, 55, 0.35);

    &-text {
      color: #2d2d2d;
      font-size: var(--font-md);
      font-weight: var(--weight-semibold);
      letter-spacing: 4rpx;
    }

    &::after {
      border: none;
    }
  }

  &__terms {
    margin-top: 28rpx;
    display: flex;
    justify-content: center;

    &-text {
      font-size: var(--font-xs);
      color: rgba(232, 226, 208, 0.55);
      letter-spacing: 1rpx;
    }
  }
}
</style>
