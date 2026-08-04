<template>
  <view class="tab-bar">
    <view class="tab-bar__pill">
      <!-- 左侧标签：首页 / 计划 -->
      <view class="tab-bar__group">
        <view
          v-for="item in leftTabs"
          :key="item.path"
          class="tab-bar__item"
          :class="{ 'tab-bar__item--active': active === item.key }"
          @tap="switchTab(item.path)"
        >
          <view
            class="tab-bar__icon"
            :class="{ 'tab-bar__icon--active': active === item.key }"
          >
            <image
              class="tab-bar__icon-img"
              :src="active === item.key ? item.iconActive : item.icon"
              mode="aspectFit"
            ></image>
          </view>
          <text
            class="tab-bar__text"
            :class="{ 'tab-bar__text--active': active === item.key }"
            >{{ item.text }}</text
          >
          <view
            class="tab-bar__dot"
            :class="{ 'tab-bar__dot--show': active === item.key }"
          ></view>
        </view>
      </view>

      <!-- 中央凸起拍照键（签名元素） -->
      <view class="tab-bar__camera" @tap="goCamera">
        <view class="tab-bar__camera-btn">
          <image
            class="tab-bar__camera-icon"
            src="/static/icons/icon-camera-white.svg"
            mode="aspectFit"
          ></image>
        </view>
        <text class="tab-bar__camera-text">拍照</text>
      </view>

      <!-- 右侧标签：菜谱 / 我的 -->
      <view class="tab-bar__group">
        <view
          v-for="item in rightTabs"
          :key="item.path"
          class="tab-bar__item"
          :class="{ 'tab-bar__item--active': active === item.key }"
          @tap="switchTab(item.path)"
        >
          <view
            class="tab-bar__icon"
            :class="{ 'tab-bar__icon--active': active === item.key }"
          >
            <image
              class="tab-bar__icon-img"
              :src="active === item.key ? item.iconActive : item.icon"
              mode="aspectFit"
            ></image>
          </view>
          <text
            class="tab-bar__text"
            :class="{ 'tab-bar__text--active': active === item.key }"
            >{{ item.text }}</text
          >
          <view
            class="tab-bar__dot"
            :class="{ 'tab-bar__dot--show': active === item.key }"
          ></view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { useUserStore } from "../stores/user";

export default {
  name: "TabBar",
  props: {
    active: {
      type: String,
      default: "home",
    },
  },
  data() {
    return {
      leftTabs: [
        {
          key: "home",
          text: "首页",
          path: "/pages/home/home",
          icon: "/static/icons/tab-home.svg",
          iconActive: "/static/icons/tab-home-active.svg",
        },
        {
          key: "plan",
          text: "计划",
          path: "/pages/plan/plan",
          icon: "/static/icons/tab-plan.svg",
          iconActive: "/static/icons/tab-plan-active.svg",
        },
      ],
      rightTabs: [
        {
          key: "mine",
          text: "菜谱",
          path: "/pages/favorite/favorite",
          icon: "/static/icons/tab-favorite.svg",
          iconActive: "/static/icons/tab-favorite-active.svg",
        },
        {
          key: "profile",
          text: "我的",
          path: "/pages/profile/profile",
          icon: "/static/icons/tab-profile.svg",
          iconActive: "/static/icons/tab-profile-active.svg",
        },
      ],
    };
  },
  created() {
    this.userStore = useUserStore();
  },
  methods: {
    switchTab(path) {
      uni.switchTab({ url: path });
    },
    goCamera() {
      if (!this.userStore.isLoggedIn) {
        uni.navigateTo({ url: "/pages/login/login" });
        return;
      }
      uni.navigateTo({ url: "/pages/camera/camera" });
    },
  },
};
</script>

<style lang="scss" scoped>
.tab-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 999;
  padding: 0 28rpx;
  padding-bottom: calc(env(safe-area-inset-bottom) + 24rpx);
  pointer-events: none;

  /* 悬浮胶囊：米白底 + 软阴影，像一枚浮在纸面上的托盘 */
  &__pill {
    pointer-events: auto;
    position: relative;
    height: 116rpx;
    display: flex;
    align-items: stretch;
    background: rgba(252, 250, 244, 0.96);
    backdrop-filter: blur(20px);
    border: 1rpx solid rgba(212, 175, 55, 0.28);
    border-radius: 64rpx;
    box-shadow: 0 16rpx 40rpx rgba(26, 26, 23, 0.14);
  }

  &__group {
    flex: 1;
    display: flex;
    align-items: center;
  }

  &__item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4rpx;
    height: 100%;
    transition: transform 0.15s ease;
    position: relative;
  }

  &__item:active {
    transform: scale(0.92);
  }

  /* 选中指示：图标下方一枚金色小点，呼应印章点砂语言 */
  &__dot {
    width: 8rpx;
    height: 8rpx;
    border-radius: 50%;
    background: var(--color-primary);
    opacity: 0;
    transform: scale(0);
    transition: all 0.25s ease;

    &--show {
      opacity: 1;
      transform: scale(1);
    }
  }

  &__item--active {
    .tab-bar__text {
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
  }

  &__icon {
    width: 42rpx;
    height: 42rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.2s ease;

    &--active {
      transform: translateY(-2rpx);
    }

    &-img {
      width: 42rpx;
      height: 42rpx;
    }
  }

  &__text {
    font-size: 20rpx;
    color: var(--color-muted);
    letter-spacing: 1rpx;
    transition: color 0.2s ease;

    &--active {
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
  }

  /* ---------- 中央拍照键 ---------- */
  &__camera {
    width: 156rpx;
    flex-shrink: 0;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;

    &-btn {
      position: absolute;
      top: -44rpx;
      width: 112rpx;
      height: 112rpx;
      border-radius: 50%;
      background: var(--gradient-primary);
      border: 6rpx solid #fcfaf4;
      box-shadow: 0 10rpx 30rpx rgba(212, 175, 55, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.15s ease;

      /* 镜头内环，呼应印章双环语言 */
      &::after {
        content: "";
        position: absolute;
        top: 7rpx;
        left: 7rpx;
        right: 7rpx;
        bottom: 7rpx;
        border: 1rpx solid rgba(255, 255, 255, 0.55);
        border-radius: 50%;
      }
    }

    &-btn:active {
      transform: scale(0.9);
    }

    &-icon {
      width: 50rpx;
      height: 50rpx;
    }

    &-text {
      position: absolute;
      bottom: 14rpx;
      font-size: 20rpx;
      color: var(--color-primary-dark);
      font-weight: var(--weight-medium);
      letter-spacing: 2rpx;
    }
  }
}
</style>
