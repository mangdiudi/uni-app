<template>
  <view class="mine-page">
    <!-- 自定义导航栏 -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px', height: (statusBarHeight + navBarHeight) + 'px' }">
      <view class="nav-bar__content" :style="{ height: navBarHeight + 'px' }">
        <view class="nav-bar__brand">
          <text class="nav-bar__title font-display">我的菜谱</text>
          <view class="seal seal--sm nav-bar__seal">
            <text class="seal__text">私房</text>
          </view>
        </view>
      </view>
    </view>
    <view :style="{ height: (statusBarHeight + navBarHeight) + 'px' }"></view>

    <view class="mine-page__body">
      <!-- 叙事文案 -->
      <view class="mine-intro animate-fade-in-up">
        <text class="mine-intro__text">AI 为你生成的、你亲手收藏的，都在这里。</text>
      </view>

      <!-- 分段切换：我生成的 / 我收藏的 -->
      <view class="mine-tabs">
        <view
          class="mine-tabs__item"
          :class="{ 'mine-tabs__item--active': segment === 'generated' }"
          @tap="segment = 'generated'"
        >
          <text class="mine-tabs__text">我生成的</text>
          <text class="mine-tabs__count font-num" v-if="flatHistory.length > 0">{{ flatHistory.length }}</text>
        </view>
        <view
          class="mine-tabs__item"
          :class="{ 'mine-tabs__item--active': segment === 'favorite' }"
          @tap="segment = 'favorite'"
        >
          <text class="mine-tabs__text">我收藏的</text>
          <text class="mine-tabs__count font-num" v-if="flatFavorites.length > 0">{{ flatFavorites.length }}</text>
        </view>
      </view>

      <!-- 未登录引导 -->
      <view v-if="!userStore.isLoggedIn" class="empty-state">
        <view class="empty-state__icon">
          <image class="empty-state__heart" src="/static/icons/icon-heart.svg" mode="aspectFit"></image>
        </view>
        <text class="empty-state__title">登录后查看你的菜谱库</text>
        <text class="empty-state__desc">生成的、收藏的菜谱都会在这里</text>
        <view class="empty-state__btn tap-scale" @tap="goLogin">
          <text class="empty-state__btn-text">去登录</text>
        </view>
      </view>

      <template v-else>
        <!-- 骨架屏 -->
        <view v-if="loading" class="skeleton-list">
          <view
            class="skeleton"
            style="width: 100%; height: 120rpx; border-radius: 20rpx; margin-bottom: 20rpx;"
            v-for="i in 5"
            :key="i"
          ></view>
        </view>

        <!-- 我生成的 -->
        <template v-else-if="segment === 'generated'">
          <view v-if="flatHistory.length > 0" class="fav-list">
            <view
              class="fav-item tap-scale animate-fade-in-up"
              :class="'delay-' + ((index % 5) + 1)"
              v-for="(item, index) in flatHistory"
              :key="item._recipeId + '-' + item._dishIndex"
              @tap="goDetail(item._recipeId, item._dishIndex)"
            >
              <view
                class="fav-item__visual"
                :style="{ background: getDishImage(item) ? '' : getColor(index) }"
              >
                <image
                  v-if="getDishImage(item)"
                  class="fav-item__visual-img"
                  :src="getDishImage(item)"
                  mode="aspectFill"
                ></image>
                <text class="fav-item__visual-text font-display" v-else>{{ item.name.charAt(0) }}</text>
              </view>
              <view class="fav-item__body">
                <text class="fav-item__name font-display">{{ item.name }}</text>
                <text class="fav-item__ingredients">{{ (item.ingredients || []).map(i => i.name).join(" · ") }}</text>
                <view class="fav-item__meta">
                  <image class="fav-item__meta-icon" src="/static/icons/icon-clock-blue.svg" mode="aspectFit"></image>
                  <text class="fav-item__time font-num">{{ item.cookTime || 15 }} 分钟</text>
                  <text class="fav-item__dot"></text>
                  <text class="fav-item__cal">{{ item.nutrition?.calories || 0 }} kcal</text>
                </view>
              </view>
              <view class="chevron-right fav-item__arrow"></view>
            </view>
          </view>
          <view v-else class="empty-state">
            <view class="empty-state__icon">
              <image class="empty-state__heart" src="/static/icons/icon-sparkle-gold.svg" mode="aspectFit"></image>
            </view>
            <text class="empty-state__title">还没有生成过菜谱</text>
            <text class="empty-state__desc">拍下食材或报个菜名，AI 为你出菜</text>
            <view class="empty-state__btn tap-scale" @tap="goCamera">
              <text class="empty-state__btn-text">去生成菜谱</text>
            </view>
          </view>
        </template>

        <!-- 我收藏的 -->
        <template v-else>
          <view v-if="flatFavorites.length > 0" class="fav-list">
            <view
              class="fav-item tap-scale animate-fade-in-up"
              :class="'delay-' + ((index % 5) + 1)"
              v-for="(item, index) in flatFavorites"
              :key="item._recipeId + '-' + item._dishIndex"
              @tap="goDetail(item._recipeId, item._dishIndex)"
            >
              <view
                class="fav-item__visual"
                :style="{ background: getDishImage(item) ? '' : getColor(index) }"
              >
                <image
                  v-if="getDishImage(item)"
                  class="fav-item__visual-img"
                  :src="getDishImage(item)"
                  mode="aspectFill"
                ></image>
                <text class="fav-item__visual-text font-display" v-else>{{ item.name.charAt(0) }}</text>
              </view>
              <view class="fav-item__body">
                <text class="fav-item__name font-display">{{ item.name }}</text>
                <text class="fav-item__ingredients">{{ (item.ingredients || []).map(i => i.name).join(" · ") }}</text>
                <view class="fav-item__meta">
                  <image class="fav-item__meta-icon" src="/static/icons/icon-clock-blue.svg" mode="aspectFit"></image>
                  <text class="fav-item__time font-num">{{ item.cookTime || 15 }} 分钟</text>
                  <text class="fav-item__dot"></text>
                  <text class="fav-item__cal">{{ item.nutrition?.calories || 0 }} kcal</text>
                </view>
              </view>
              <view class="chevron-right fav-item__arrow"></view>
            </view>
          </view>
          <view v-else class="empty-state">
            <view class="empty-state__icon">
              <image class="empty-state__heart" src="/static/icons/icon-heart.svg" mode="aspectFit"></image>
            </view>
            <text class="empty-state__title">还没有收藏</text>
            <text class="empty-state__desc">生成菜谱后，点击收藏即可在这里找到</text>
            <view class="empty-state__btn tap-scale" @tap="goHome">
              <text class="empty-state__btn-text">去发现菜谱</text>
            </view>
          </view>
        </template>
      </template>
    </view>
    <TabBar active="mine" />
  </view>
</template>

<script>
import { getFavoriteList, getMyHistory } from "../../utils/request";
import { flattenDishes, getDishImageUrl, getCardGradient } from "../../utils/recipe-helpers";
import { useUserStore } from "../../stores/user";
import TabBar from "../../components/TabBar.vue";

export default {
  components: { TabBar },
  setup() {
    const userStore = useUserStore();
    return { userStore };
  },
  data() {
    return {
      statusBarHeight: 20,
      navBarHeight: 44,
      loading: true,
      segment: "generated", // generated=我生成的 favorite=我收藏的
      favorites: [],
      history: [],
    };
  },
  computed: {
    flatFavorites() {
      // 后端返回的每个 recipe 带有 _dishIndex，只展示被收藏的那道菜
      return this.favorites
        .map((recipe) => {
          const dishes = recipe?.content?.dishes || [];
          const idx = recipe._dishIndex ?? 0;
          const dish = dishes[idx] || dishes[0];
          if (!dish) return null;
          return {
            _recipeId: recipe._id,
            _dishIndex: idx,
            name: dish.name || '未知菜谱',
            ingredients: dish.ingredients || [],
            cookTime: dish.cookTime || 0,
            difficulty: dish.difficulty || '简单',
            nutrition: dish.nutrition || {},
            coverImage: recipe.coverImage || '',
          };
        })
        .filter(Boolean);
    },
    flatHistory() {
      return flattenDishes(this.history);
    },
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    const menuBtn = uni.getMenuButtonBoundingClientRect();
    this.navBarHeight = (menuBtn.top - this.statusBarHeight) * 2 + menuBtn.height;
  },
  onShow() {
    if (this.userStore.isLoggedIn) {
      this.fetchAll();
    } else {
      this.loading = false;
      this.favorites = [];
      this.history = [];
    }
  },
  methods: {
    getDishImage: getDishImageUrl,
    getColor(index) {
      return getCardGradient(index);
    },
    async fetchAll() {
      this.loading = true;
      try {
        const [favRes, hisRes] = await Promise.all([
          getFavoriteList({ page: 1, pageSize: 50 }),
          getMyHistory({ page: 1, pageSize: 100 }),
        ]);
        this.favorites = favRes.data.list || [];
        this.history = hisRes.data.list || [];
      } catch (err) {
        console.error("获取我的菜谱失败:", err);
      } finally {
        this.loading = false;
      }
    },
    goDetail(id, dishIndex = 0) {
      uni.navigateTo({ url: `/pages/recipe/detail?id=${id}&dishIndex=${dishIndex}` });
    },
    goHome() {
      uni.switchTab({ url: "/pages/home/home" });
    },
    goLogin() {
      uni.navigateTo({ url: "/pages/login/login" });
    },
    goCamera() {
      uni.navigateTo({ url: "/pages/camera/camera" });
    },
  },
};
</script>

<style lang="scss" scoped>
.mine-page {
  min-height: 100vh;
  background: var(--color-base);

  &__body {
    padding: 24rpx 32rpx 220rpx;
  }
}

/* 导航栏 */
.nav-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: var(--color-base);

  &__content {
    height: 88rpx;
    padding: 0 32rpx;
    display: flex;
    align-items: center;
  }

  &__brand {
    display: flex;
    align-items: center;
    gap: 14rpx;
  }

  &__title {
    font-size: var(--font-xl);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    letter-spacing: 4rpx;
  }

  &__seal {
    transform: rotate(-6deg);
  }
}

/* 叙事文案 */
.mine-intro {
  padding: 8rpx 0 28rpx;

  &__text {
    font-size: var(--font-sm);
    color: var(--color-muted);
    letter-spacing: 1rpx;
  }
}

/* 分段切换 */
.mine-tabs {
  display: flex;
  gap: 16rpx;
  margin-bottom: 28rpx;

  &__item {
    display: flex;
    align-items: center;
    gap: 10rpx;
    padding: 16rpx 32rpx;
    border-radius: var(--radius-full);
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);

    &--active {
      background: var(--color-ink);
      border-color: var(--color-ink);

      .mine-tabs__text {
        color: #ffffff;
        font-weight: var(--weight-semibold);
      }
      .mine-tabs__count {
        color: var(--color-primary);
      }
    }
  }

  &__text {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
  }

  &__count {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }
}

.skeleton-list {
  padding: 0;
}

.fav-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
}

.fav-item {
  display: flex;
  align-items: center;
  gap: 24rpx;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 24rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);

  &__visual {
    flex-shrink: 0;
    width: 96rpx;
    height: 96rpx;
    border-radius: var(--radius-md);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;

    &-img {
      width: 100%;
      height: 100%;
    }

    &-text {
      font-size: 44rpx;
      font-weight: var(--weight-bold);
      color: rgba(255, 255, 255, 0.9);
      line-height: 1;
    }
  }

  &__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    overflow: hidden;
  }

  &__name {
    font-size: var(--font-base);
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
  }

  &__ingredients {
    font-size: var(--font-xs);
    color: var(--color-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 10rpx;
  }
  &__meta-icon {
    width: 22rpx;
    height: 22rpx;
  }
  &__time,
  &__cal {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }
  &__dot {
    width: 3rpx;
    height: 3rpx;
    border-radius: 50%;
    background: var(--color-border);
  }
  &__arrow {
    flex-shrink: 0;
  }
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 120rpx;
  animation: scaleIn 0.5s ease-out;

  &__icon {
    width: 112rpx;
    height: 112rpx;
    border-radius: 50%;
    background: var(--color-primary-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 36rpx;
  }

  &__heart {
    width: 48rpx;
    height: 48rpx;
  }

  &__title {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    margin-bottom: 12rpx;
  }

  &__desc {
    font-size: var(--font-sm);
    color: var(--color-muted);
    margin-bottom: 48rpx;
  }

  &__btn {
    padding: 24rpx 64rpx;
    background: var(--color-primary);
    border-radius: var(--radius-full);
    box-shadow: var(--shadow-primary);

    &-text {
      font-size: var(--font-md);
      color: #ffffff;
      font-weight: var(--weight-semibold);
    }
  }
}
</style>
