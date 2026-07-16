<template>
  <view class="tab-bar safe-bottom">
    <view
      class="tab-bar__item"
      :class="{ 'tab-bar__item--active': active === item.key }"
      v-for="item in tabs"
      :key="item.path"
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
    </view>
  </view>
</template>

<script>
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
      tabs: [
        {
          key: "home",
          text: "首页",
          path: "/pages/home/home",
          icon: "/static/icons/tab-home.svg",
          iconActive: "/static/icons/tab-home-active.svg",
        },
        {
          key: "search",
          text: "搜索",
          path: "/pages/search/search",
          icon: "/static/icons/tab-search.svg",
          iconActive: "/static/icons/tab-search-active.svg",
        },
        {
          key: "favorite",
          text: "收藏",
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
  methods: {
    switchTab(path) {
      uni.switchTab({ url: path });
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
  height: 108rpx;
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(20px);
  display: flex;
  align-items: center;
  box-shadow: 0 -8rpx 32rpx rgba(26, 26, 23, 0.08);

  &__item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6rpx;
    height: 100%;
    padding: 8rpx 0;
    transition: transform 0.15s ease;
    position: relative;
    border-radius: var(--radius-md);
  }

  &__item:active {
    transform: scale(0.92);
  }

  &__item--active {
    .tab-bar__text {
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
  }

  &__icon {
    width: 44rpx;
    height: 44rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.2s ease;

    &--active {
      transform: translateY(-2rpx);
    }

    &-img {
      width: 44rpx;
      height: 44rpx;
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
}
</style>
