<template>
  <view class="login">
    <view class="login__bg"></view>
    <view class="login__glow"></view>
    <view class="login__content">
      <view class="login__brand animate-scale-in">
        <text class="login__title">智味</text>
        <view class="login__divider"></view>
        <text class="login__subtitle">拍下食材，AI 为你生成菜谱</text>
      </view>

      <view class="login__illustration animate-float">
        <view class="login__plate">
          <view class="login__ingredient login__ingredient--1"></view>
          <view class="login__ingredient login__ingredient--2"></view>
          <view class="login__ingredient login__ingredient--3"></view>
        </view>
        <view class="login__plate-shadow"></view>
      </view>

      <view class="login__actions animate-fade-in-up delay-2">
        <button
          class="login__btn login__btn--primary tap-scale"
          @tap="handleWxLogin"
          :disabled="loading"
        >
          <text class="login__btn-text">{{
            loading ? "登录中..." : "微信一键登录"
          }}</text>
        </button>
      </view>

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
    return { loading: false };
  },
  methods: {
    async handleWxLogin() {
      this.loading = true;
      try {
        await this.userStore.loginWithWx();
        uni.switchTab({ url: "/pages/home/home" });
      } catch (err) {
        uni.showToast({ title: "登录失败：" + err.message, icon: "none" });
      } finally {
        this.loading = false;
      }
    },
    async handleDevLogin() {
      this.loading = true;
      try {
        await this.userStore.loginDev("体验用户");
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
  background: var(--color-base);
  position: relative;
  overflow: hidden;

  &__bg {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 560rpx;
    background: linear-gradient(160deg, #2d2d2d 0%, #3d3520 50%, #5a4a1e 100%);
    border-radius: 0 0 48rpx 48rpx;
  }

  &__glow {
    position: absolute;
    top: 80rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 400rpx;
    height: 400rpx;
    border-radius: 50%;
    background: radial-gradient(
      circle,
      rgba(212, 175, 55, 0.08) 0%,
      transparent 70%
    );
    pointer-events: none;
  }

  &__content {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 160rpx;
  }

  &__brand {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;
  }

  &__title {
    font-size: 84rpx;
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 10rpx;
    text-shadow: 0 4rpx 24rpx rgba(0, 0, 0, 0.12);
  }

  &__divider {
    width: 40rpx;
    height: 3rpx;
    background: rgba(212, 175, 55, 0.4);
    border-radius: 2rpx;
  }

  &__subtitle {
    font-size: 26rpx;
    color: rgba(212, 175, 55, 0.75);
    letter-spacing: 3rpx;
  }

  &__illustration {
    margin-top: 72rpx;
    margin-bottom: 72rpx;
    position: relative;
  }

  &__plate {
    width: 260rpx;
    height: 260rpx;
    border-radius: 50%;
    background: var(--color-surface);
    box-shadow: 0 16rpx 48rpx rgba(0, 0, 0, 0.06),
      0 4rpx 12rpx rgba(0, 0, 0, 0.03);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20rpx;
  }

  &__plate-shadow {
    position: absolute;
    bottom: -16rpx;
    left: 50%;
    transform: translateX(-50%);
    width: 200rpx;
    height: 24rpx;
    border-radius: 50%;
    background: rgba(26, 26, 23, 0.06);
    filter: blur(8rpx);
  }

  &__ingredient {
    border-radius: 50%;

    &--1 {
      width: 56rpx;
      height: 56rpx;
      background: var(--color-primary);
      box-shadow: inset 0 -4rpx 8rpx rgba(0, 0, 0, 0.08);
    }
    &--2 {
      width: 44rpx;
      height: 44rpx;
      background: var(--color-accent);
      box-shadow: inset 0 -4rpx 8rpx rgba(0, 0, 0, 0.08);
    }
    &--3 {
      width: 36rpx;
      height: 36rpx;
      background: var(--color-olive);
      box-shadow: inset 0 -4rpx 8rpx rgba(0, 0, 0, 0.08);
    }
  }

  &__actions {
    width: 100%;
    padding: 0 64rpx;
    display: flex;
    flex-direction: column;
    gap: 20rpx;
  }

  &__btn {
    height: 92rpx;
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    transition: all 0.2s ease;

    &--primary {
      background: var(--gradient-primary);
      box-shadow: var(--shadow-primary);

      .login__btn-text {
        color: #2d2d2d;
        font-size: var(--font-md);
        font-weight: var(--weight-semibold);
        letter-spacing: 2rpx;
      }
    }

    &--ghost {
      background: transparent;
      border: 2rpx solid var(--color-border);

      .login__btn-text {
        color: var(--color-ink-soft);
        font-size: var(--font-md);
        letter-spacing: 2rpx;
      }
    }

    &::after {
      border: none;
    }
  }

  &__terms {
    margin-top: 40rpx;

    &-text {
      font-size: var(--font-xs);
      color: var(--color-muted);
      letter-spacing: 1rpx;
    }
  }
}
</style>
