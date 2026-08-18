<template>
  <view class="home">
    <!-- 自定义导航栏 -->
    <view class="nav-bar" :style="{ paddingTop: statusBarHeight + 'px', height: (statusBarHeight + navBarHeight) + 'px' }">
      <view class="nav-bar__content" :style="{ height: navBarHeight + 'px' }">
        <view class="nav-bar__brand">
          <text class="nav-bar__title font-display">厨意</text>
          <view class="seal seal--sm nav-bar__seal">
            <text class="seal__text">厨意</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 占位（导航栏高度） -->
    <view :style="{ height: (statusBarHeight + navBarHeight) + 'px' }"></view>

    <!-- 滚动内容 -->
    <scroll-view scroll-y class="home__scroll" :style="{ height: 'calc(100vh - ' + (statusBarHeight + navBarHeight) + 'px)' }">
      <!-- 报头：分时问候（杂志刊头感） -->
      <view class="masthead animate-fade-in-up">
        <text class="masthead__hello">{{ greeting.hello }}</text>
        <text class="masthead__title font-display">{{ greeting.title }}</text>
        <view class="masthead__rule gold-rule"></view>
      </view>

      <!-- 细搜索条：工具入口（搜索不再是目的地） -->
      <view class="search-strip tap-scale animate-fade-in-up delay-1" @tap="goSearch">
        <image
          class="search-strip__icon"
          src="/static/icons/icon-search.svg"
          mode="aspectFit"
        ></image>
        <text class="search-strip__placeholder">搜索菜名或食材…</text>
      </view>

      <!-- 决策双入口：拍冰箱 / 说想法（Hero 区） -->
      <view class="decide animate-fade-in-up delay-2">
        <view class="decide__card decide__card--camera tap-scale" @tap="goCamera">
          <image class="decide__bg" src="https://s41.ax1x.com/2026/08/17/pmj8Dl8.webp" mode="aspectFill"></image>
          <view class="decide__overlay"></view>
          <view class="decide__content">
            <view class="decide__icon-wrap">
              <image
                class="decide__icon"
                src="/static/icons/icon-camera-white.svg"
                mode="aspectFit"
              ></image>
            </view>
            <text class="decide__title font-display">拍冰箱</text>
            <text class="decide__desc">拍一下现有食材，AI 出菜</text>
            <view class="decide__seal seal seal--sm seal--gold">
              <text class="seal__text">拍</text>
            </view>
          </view>
        </view>
        <view class="decide__card decide__card--manual tap-scale" @tap="goIdea">
          <image class="decide__bg" src="https://s41.ax1x.com/2026/08/17/pmj8BSf.webp" mode="aspectFill"></image>
          <view class="decide__overlay decide__overlay--light"></view>
          <view class="decide__content">
            <view class="decide__icon-wrap decide__icon-wrap--light">
              <image
                class="decide__icon"
                src="/static/icons/icon-sparkle-gold.svg"
                mode="aspectFit"
              ></image>
            </view>
            <text class="decide__title font-display">说想法</text>
            <text class="decide__desc">不知道吃啥，说个感觉</text>
          </view>
        </view>
      </view>

      <!-- [暂时注释] 今日抽一菜：与下方灵感推荐功能重叠，待重新设计后恢复 -->
      <!--
      <view class="section" v-if="!loading && flatDishes.length > 0">
        <view class="section__header">
          <view class="section__heading">
            <text class="section-eyebrow">DECIDE FOR YOU</text>
            <text class="section-title font-display">今日抽一菜</text>
          </view>
          <view class="section__more" @tap="drawAgain">
            <image
              class="section__more-icon"
              src="/static/icons/icon-refresh.svg"
              mode="aspectFit"
            ></image>
            <text class="section__more-text">换一个</text>
          </view>
        </view>
        <view class="gacha tap-scale animate-fade-in-up" @tap="goDrawDetail">
          <text class="gacha__index font-num">{{ drawIndex }}</text>
          <view class="gacha__body">
            <text class="gacha__name font-display">{{ drawDish.name }}</text>
            <text class="gacha__reason" v-if="drawDish.reason">{{
              drawDish.reason
            }}</text>
            <view class="gacha__meta">
              <image
                class="gacha__meta-icon"
                src="/static/icons/icon-clock-blue.svg"
                mode="aspectFit"
              ></image>
              <text class="gacha__time font-num"
                >{{ drawDish.cookTime || 15 }} 分钟</text
              >
              <text class="gacha__dot"></text>
              <text class="gacha__difficulty">{{
                drawDish.difficulty || "简单"
              }}</text>
              <text class="gacha__dot"></text>
              <text class="gacha__cal font-num"
                >{{ drawDish.nutrition?.calories || 0 }} kcal</text
              >
            </view>
          </view>
          <view class="chevron-right gacha__arrow"></view>
        </view>
      </view>
      -->

      <!-- 灵感推荐：随机 3 道（替代「今日推荐」+「大家都在看」） -->
      <view class="section" v-if="inspiration.length > 0">
        <view class="section__header">
          <view class="section__heading">
            <text class="section-eyebrow">INSPIRATION</text>
            <text class="section-title font-display">灵感推荐</text>
          </view>
        </view>
        <view class="recipe-list">
          <view
            class="recipe-row tap-scale animate-fade-in-up"
            :class="'delay-' + Math.min(index + 1, 5)"
            v-for="(item, index) in inspiration"
            :key="item._recipeId + '-' + item._dishIndex"
            @tap="goDetail(item._recipeId, item._dishIndex)"
          >
            <view
              class="recipe-row__visual"
              :style="{ background: getDishImage(item) ? '' : getColor(index) }"
            >
              <image
                v-if="getDishImage(item)"
                class="recipe-row__visual-img"
                :src="getDishImage(item)"
                mode="aspectFill"
              ></image>
              <text class="recipe-row__visual-char font-display" v-else>{{
                item.name.charAt(0)
              }}</text>
            </view>
            <view class="recipe-row__body">
              <text class="recipe-row__name font-display">{{
                item.name
              }}</text>
              <text class="recipe-row__ingredients">{{
                (item.ingredients || []).map((i) => i.name).join(" · ")
              }}</text>
              <view class="recipe-row__meta">
                <image
                  class="recipe-row__meta-icon"
                  src="/static/icons/icon-clock-blue.svg"
                  mode="aspectFit"
                ></image>
                <text class="recipe-row__time font-num"
                  >{{ item.cookTime || 15 }} 分钟</text
                >
                <text class="recipe-row__dot"></text>
                <text class="recipe-row__cal font-num"
                  >{{ item.nutrition?.calories || 0 }} kcal</text
                >
              </view>
            </view>
            <view class="chevron-right recipe-row__arrow"></view>
          </view>
        </view>
      </view>

      <!-- 加载骨架屏 -->
      <view class="home-skeleton" v-if="loading">
        <view class="skeleton" style="width: 100%; height: 180rpx; border-radius: 24rpx; margin-bottom: 32rpx;"></view>
        <view class="skeleton" style="width: 30%; height: 28rpx; margin-bottom: 24rpx;"></view>
        <view class="skeleton" style="width: 100%; height: 120rpx; border-radius: 20rpx; margin-bottom: 16rpx;" v-for="i in 3" :key="i"></view>
      </view>

      <!-- 页脚印章 -->
      <view class="home__footer">
        <view class="seal seal--sm home__footer-seal">
          <text class="seal__text">厨意</text>
        </view>
        <text class="home__footer-text">今天吃什么，AI 帮你出厨意</text>
      </view>
    </scroll-view>
    <TabBar active="home" />
  </view>
</template>

<script>
import { useUserStore } from "../../stores/user";
import {
  getHotRecipes,
  getRecommendRecipes,
  reportBehavior,
} from "../../utils/request";
import {
  flattenDishes,
  getDishImageUrl,
  getCardGradient,
} from "../../utils/recipe-helpers";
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
      hotRecipes: [],
      drawPos: 0, // 抽卡当前下标
    };
  },
  computed: {
    flatDishes() {
      return flattenDishes(this.hotRecipes);
    },
    /** 抽卡：随机起点 + 「换一个」步进，循环抽取 */
    drawDish() {
      const list = this.flatDishes;
      if (list.length === 0) return {};
      return list[this.drawPos % list.length];
    },
    drawIndex() {
      return String((this.drawPos % Math.max(this.flatDishes.length, 1)) + 1).padStart(2, "0");
    },
    /** 晚餐灵感：排除抽卡当前菜品后随机取 3 道 */
    inspiration() {
      const list = this.flatDishes.filter(
        (d) =>
          !(
            d._recipeId === this.drawDish._recipeId &&
            d._dishIndex === this.drawDish._dishIndex
          )
      );
      const pool = [...list];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      return pool.slice(0, 3);
    },
    /** 分时问候：hello 按时段，标题中性（不按餐次承诺内容） */
    greeting() {
      const h = new Date().getHours();
      let hello = "你好";
      if (h >= 5 && h < 10) hello = "早上好";
      else if (h >= 10 && h < 14) hello = "中午好";
      else if (h >= 14 && h < 17) hello = "下午好";
      else if (h >= 17 && h < 21) hello = "晚上好";
      else hello = "夜深了";
      return { hello, title: "今天吃什么，AI 有主意" };
    },
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    // 获取胶囊按钮位置，计算导航栏内容高度
    const menuBtn = uni.getMenuButtonBoundingClientRect();
    this.navBarHeight = (menuBtn.top - this.statusBarHeight) * 2 + menuBtn.height;
    // 抽卡随机起点
    this.drawPos = Math.floor(Math.random() * 18);
  },
  onShow() {
    // 仅在无数据时拉取，避免每次回前台列表闪烁；下拉刷新负责手动更新
    if (this.hotRecipes.length === 0) {
      this.fetchHotRecipes();
    }
    if (this.userStore.isLoggedIn) {
      this.userStore.refreshUserInfo();
    }
  },
  onPullDownRefresh() {
    this.fetchHotRecipes().finally(() => {
      uni.stopPullDownRefresh();
    });
  },
  methods: {
    getDishImage: getDishImageUrl,
    getColor(index) {
      return getCardGradient(index);
    },
    async fetchHotRecipes() {
      try {
        // v4：优先个性化推荐（后端新接口，未登录自动退化为热门+探索位）
        const res = await getRecommendRecipes(12);
        this.hotRecipes = res.data || [];
      } catch (err) {
        // 推荐接口异常时回退到原热门接口，保证老逻辑兼容
        console.error("获取推荐菜谱失败，回退热门列表:", err);
        try {
          const res = await getHotRecipes(12);
          this.hotRecipes = res.data || [];
        } catch (e) {
          console.error("获取热门菜谱失败:", e);
        }
      } finally {
        this.loading = false;
      }
    },
    /** 抽卡换一个：步进到下一道，并上报「跳过当前菜」埋点 */
    drawAgain() {
      if (this.flatDishes.length === 0) return;
      // v4：记录用户跳过的菜，供推荐降权
      const skipped = this.drawDish;
      if (skipped && skipped._recipeId) {
        reportBehavior({
          recipeId: skipped._recipeId,
          dishIndex: skipped._dishIndex,
          eventType: "draw_skip",
          source: "home",
        });
      }
      this.drawPos = (this.drawPos + 1 + Math.floor(Math.random() * 3)) % this.flatDishes.length;
    },
    goDrawDetail() {
      if (!this.drawDish._recipeId) return;
      this.goDetail(this.drawDish._recipeId, this.drawDish._dishIndex);
    },
    /** 拍冰箱：走拍照流程（未登录先登录） */
    goCamera() {
      if (!this.userStore.isLoggedIn) {
        uni.navigateTo({ url: "/pages/login/login" });
        return;
      }
      uni.navigateTo({ url: "/pages/camera/camera" });
    },
    /** 说想法：意图灵感入口（池优先，零 AI 成本） */
    goIdea() {
      if (!this.userStore.isLoggedIn) {
        uni.navigateTo({ url: "/pages/login/login" });
        return;
      }
      uni.navigateTo({ url: "/pages/idea/idea" });
    },
    /** 搜索降级为工具：navigateTo 进入，不再占 Tab */
    goSearch() {
      uni.navigateTo({ url: "/pages/search/search" });
    },
    goDetail(id, dishIndex = 0) {
      uni.navigateTo({ url: `/pages/recipe/detail?id=${id}&dishIndex=${dishIndex}` });
    },
  },
};
</script>

<style lang="scss" scoped>
.home {
  min-height: 100vh;
  background: var(--color-base);

  &__footer {
    padding: 48rpx 0 220rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;

    &-text {
      font-size: var(--font-xs);
      color: var(--color-muted);
      letter-spacing: 2rpx;
    }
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
    justify-content: space-between;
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

/* 报头：分时问候 */
.masthead {
  padding: 36rpx 32rpx 12rpx;
  display: flex;
  flex-direction: column;

  &__hello {
    font-size: var(--font-sm);
    color: var(--color-accent);
    font-weight: var(--weight-semibold);
    letter-spacing: 6rpx;
  }

  &__title {
    margin-top: 10rpx;
    font-size: 52rpx;
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    letter-spacing: 2rpx;
    line-height: 1.3;
  }

  &__rule {
    margin-top: 22rpx;
  }
}

/* 细搜索条（工具入口） */
.search-strip {
  margin: 24rpx 32rpx 0;
  background: var(--color-surface);
  border-radius: var(--radius-full);
  padding: 18rpx 28rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);

  &__icon {
    width: 28rpx;
    height: 28rpx;
    flex-shrink: 0;
    opacity: 0.55;
  }

  &__placeholder {
    font-size: var(--font-sm);
    color: var(--color-muted);
    letter-spacing: 1rpx;
  }
}

/* 决策双入口（Hero 区） */
.decide {
  padding: 28rpx 32rpx 8rpx;
  display: flex;
  gap: 20rpx;

  &__card {
    flex: 1;
    border-radius: var(--radius-xl);
    padding: 0;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
    min-height: 280rpx;

    /* 拍冰箱：深色主卡 */
    &--camera {
      box-shadow: 0 12rpx 40rpx rgba(45, 42, 32, 0.2);
    }

    /* 说想法：浅色副卡 */
    &--manual {
      box-shadow: var(--shadow-sm);

      .decide__title {
        color: var(--color-ink);
      }
      .decide__desc {
        color: var(--color-muted);
      }
    }
  }

  &__bg {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
  }

  &__overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.4);
    z-index: 1;

    &--light {
      background: rgba(255, 255, 255, 0.3);
    }
  }

  &__content {
    position: relative;
    z-index: 2;
    padding: 36rpx 28rpx;
    display: flex;
    flex-direction: column;
    gap: 10rpx;
    flex: 1;
  }

  &__icon-wrap {
    width: 72rpx;
    height: 72rpx;
    border-radius: var(--radius-lg);
    background: var(--gradient-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 12rpx;
    box-shadow: 0 6rpx 18rpx rgba(212, 175, 55, 0.35);

    &--light {
      background: var(--color-primary-soft);
      box-shadow: none;
    }
  }

  &__icon {
    width: 40rpx;
    height: 40rpx;
  }

  &__title {
    font-size: 36rpx;
    font-weight: var(--weight-bold);
    letter-spacing: 3rpx;
    color: #ffffff;
  }

  &__desc {
    font-size: var(--font-xs);
    letter-spacing: 1rpx;
    line-height: 1.5;
    color: rgba(255, 255, 255, 0.75);
  }

  &__seal {
    position: absolute;
    top: 20rpx;
    right: 16rpx;
    transform: rotate(8deg);
  }
}

/* 分区通用 */
.section {
  margin-top: 44rpx;

  &__header {
    padding: 0 32rpx 24rpx;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
  }

  &__heading {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
  }

  &__more {
    display: flex;
    align-items: center;
    gap: 8rpx;

    &-icon {
      width: 26rpx;
      height: 26rpx;
    }

    &-text {
      font-size: var(--font-sm);
      color: var(--color-accent);
      font-weight: var(--weight-medium);
    }
  }
}

/* 决策抽卡 */
.gacha {
  margin: 0 32rpx;
  background: var(--color-surface);
  border-radius: var(--radius-xl);
  border: 1rpx solid var(--color-border-soft);
  border-left: 6rpx solid var(--color-primary);
  padding: 36rpx 32rpx;
  display: flex;
  align-items: center;
  gap: 28rpx;
  box-shadow: 0 8rpx 32rpx rgba(26, 26, 23, 0.07);

  &__index {
    flex-shrink: 0;
    font-size: 64rpx;
    font-weight: var(--weight-bold);
    color: var(--color-primary);
    line-height: 1;
    letter-spacing: 1rpx;
  }

  &__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 10rpx;
    overflow: hidden;
  }

  &__name {
    font-size: 40rpx;
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    letter-spacing: 2rpx;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__reason {
    font-size: var(--font-sm);
    color: var(--color-accent);
    line-height: 1.5;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 8rpx;
    margin-top: 4rpx;
  }

  &__meta-icon {
    width: 22rpx;
    height: 22rpx;
  }

  &__time,
  &__difficulty,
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

/* 晚餐灵感列表 */
.recipe-list {
  padding: 0 32rpx;
}

.recipe-row {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 28rpx 0;
  border-bottom: 1rpx solid var(--color-border-soft);

  &:last-child {
    border-bottom: none;
  }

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

    &-char {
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
    font-size: 32rpx;
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
    letter-spacing: 1rpx;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
    gap: 8rpx;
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

/* 加载骨架屏 */
.home-skeleton {
  padding: 44rpx 32rpx 0;
}
</style>
