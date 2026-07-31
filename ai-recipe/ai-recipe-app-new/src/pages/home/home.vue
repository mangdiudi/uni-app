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
        <view class="nav-bar__badge" v-if="userStore.freeCount > 0">
          <text class="nav-bar__badge-text"
            >今日剩余 {{ userStore.freeCount }} 次</text
          >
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

      <!-- Hero: 拍食材入口（签名元素） -->
      <view class="hero" @tap="goCamera">
        <view class="hero__card animate-breathe tap-scale">
          <view class="hero__icon-wrap">
            <image
              class="hero__icon"
              :src="icons.camera"
              mode="aspectFit"
            ></image>
          </view>
          <view class="hero__text">
            <text class="hero__title">拍下食材</text>
            <text class="hero__desc">AI 为你量身生成菜谱</text>
          </view>
          <view class="hero__arrow">
            <view class="chevron-right chevron-right--light"></view>
          </view>
        </view>
      </view>

      <!-- 次要入口：文字搜索 -->
      <view class="search-entry tap-scale" @tap="goSearch">
        <image
          class="search-entry__icon"
          :src="icons.search"
          mode="aspectFit"
        ></image>
        <text class="search-entry__placeholder">输入食材或菜名搜索...</text>
        <view class="search-entry__btn">
          <text class="search-entry__btn-text">搜索</text>
        </view>
      </view>

      <!-- 加载骨架屏 -->
      <view class="home-skeleton" v-if="loading">
        <view class="home-skeleton__section">
          <view class="skeleton" style="width: 40%; height: 28rpx; margin-bottom: 24rpx;"></view>
          <scroll-view scroll-x class="home-skeleton__scroll" :show-scrollbar="false">
            <view class="skeleton" style="width: 280rpx; height: 320rpx; border-radius: 24rpx; flex-shrink: 0; margin-right: 20rpx;" v-for="i in 4" :key="i"></view>
          </scroll-view>
        </view>
        <view class="home-skeleton__section">
          <view class="skeleton" style="width: 30%; height: 28rpx; margin-bottom: 24rpx;"></view>
          <view class="skeleton" style="width: 100%; height: 120rpx; border-radius: 20rpx; margin-bottom: 16rpx;" v-for="i in 3" :key="i"></view>
        </view>
      </view>

      <!-- 今日推荐 -->
      <view class="section" v-if="flatDishes.length > 0">
        <view class="section__header">
          <view class="section__heading">
            <text class="section-eyebrow">TODAY'S PICK</text>
            <text class="section-title font-display">今日推荐</text>
          </view>
          <view class="section__more" @tap="goSearch">
            <text class="section__more-text">更多</text>
            <view class="chevron-right"></view>
          </view>
        </view>
        <scroll-view scroll-x class="section__scroll" :show-scrollbar="false">
          <view
            class="recipe-card animate-fade-in-up"
            v-for="(item, index) in flatDishes.slice(0, 8)"
            :key="item._recipeId + '-' + item._dishIndex"
            @tap="goDetail(item._recipeId, item._dishIndex)"
            :style="{ animationDelay: index * 0.08 + 's' }"
          >
            <!-- 有图变体 -->
            <view class="recipe-card__visual" v-if="getDishImage(item)">
              <image
                class="recipe-card__visual-img"
                :src="getDishImage(item)"
                mode="aspectFill"
              ></image>
            </view>
            <!-- 无图变体：排版卡片（编辑感大字 + 序号） -->
            <view class="recipe-card__type" v-else>
              <text class="recipe-card__type-index font-num">{{
                formatIndex(index)
              }}</text>
              <text class="recipe-card__type-char font-display">{{
                item.name.charAt(0)
              }}</text>
              <view class="gold-rule"></view>
            </view>
            <view class="recipe-card__body">
              <text class="recipe-card__name font-display">{{
                item.name
              }}</text>
              <view class="recipe-card__meta">
                <image
                  class="recipe-card__meta-icon"
                  src="/static/icons/icon-clock-blue.svg"
                  mode="aspectFit"
                ></image>
                <text class="recipe-card__time font-num"
                  >{{ item.cookTime || 15 }} 分钟</text
                >
                <text class="recipe-card__dot"></text>
                <text class="recipe-card__difficulty">{{
                  item.difficulty || "简单"
                }}</text>
              </view>
              <view class="recipe-card__tags">
                <text class="recipe-card__tag"
                  ><text class="font-num">{{
                    item.nutrition?.calories || 0
                  }}</text>
                  kcal</text
                >
              </view>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 分类入口 -->
      <view class="section" v-if="categories.length > 0">
        <view class="section__header">
          <view class="section__heading">
            <text class="section-eyebrow">CATEGORIES</text>
            <text class="section-title font-display">菜谱分类</text>
          </view>
        </view>
        <view class="category-grid">
          <view
            class="category-item tap-scale"
            v-for="cat in categories"
            :key="cat._id"
            @tap="goSearchWithCategory(cat)"
          >
            <view class="category-item__img-wrap">
              <image
                v-if="cat.image"
                class="category-item__img"
                :src="cat.image"
                mode="aspectFill"
              ></image>
              <text class="category-item__char font-display" v-else>{{
                cat.name.charAt(0)
              }}</text>
            </view>
            <view class="category-item__info">
              <text class="category-item__name">{{ cat.name }}</text>
              <text class="category-item__desc">点击查看</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 热门菜谱列表（编辑式序号） -->
      <view class="section" v-if="flatDishes.length > 8">
        <view class="section__header">
          <view class="section__heading">
            <text class="section-eyebrow">POPULAR</text>
            <text class="section-title font-display">大家都在看</text>
          </view>
        </view>
        <view class="recipe-list">
          <view
            class="recipe-row tap-scale animate-fade-in-up"
            :class="'delay-' + Math.min(index + 1, 5)"
            v-for="(item, index) in flatDishes.slice(8, 18)"
            :key="item._recipeId + '-' + item._dishIndex"
            @tap="goDetail(item._recipeId, item._dishIndex)"
          >
            <text class="recipe-row__index font-num">{{
              formatIndex(index)
            }}</text>
            <view class="recipe-row__body">
              <text class="recipe-row__name font-display">{{
                item.name
              }}</text>
              <text class="recipe-row__ingredients">{{
                (item.ingredients || []).map(i => i.name).join(" · ")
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
                <text class="recipe-row__difficulty">{{
                  item.difficulty || "简单"
                }}</text>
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

      <!-- 底部留白 -->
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
import { getHotRecipes, getCategoryList } from "../../utils/request";
import {
  flattenDishes,
  getDishImageUrl,
  getApiOrigin,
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
      icons: {
        camera: "/static/icons/icon-camera.svg",
        search: "/static/icons/icon-search.svg",
      },
      categories: [],
    };
  },
  computed: {
    flatDishes() {
      return flattenDishes(this.hotRecipes);
    },
    /** 分时问候：按当前时段返回刊头文案 */
    greeting() {
      const h = new Date().getHours();
      if (h >= 5 && h < 10) return { hello: "早上好", title: "早餐想吃点什么？" };
      if (h >= 10 && h < 14) return { hello: "中午好", title: "午餐吃点好的？" };
      if (h >= 14 && h < 17) return { hello: "下午好", title: "来点晚餐灵感？" };
      if (h >= 17 && h < 21) return { hello: "晚上好", title: "今晚吃什么？" };
      return { hello: "夜深了", title: "明天想吃点什么？" };
    },
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    // 获取胶囊按钮位置，计算导航栏内容高度
    const menuBtn = uni.getMenuButtonBoundingClientRect();
    this.navBarHeight = (menuBtn.top - this.statusBarHeight) * 2 + menuBtn.height;
  },
  onShow() {
    // 仅在无数据时拉取，避免每次回前台列表闪烁；下拉刷新负责手动更新
    if (this.hotRecipes.length === 0) {
      this.fetchHotRecipes();
    }
    if (this.categories.length === 0) {
      this.fetchCategories();
    }
    if (this.userStore.isLoggedIn) {
      this.userStore.refreshUserInfo();
    }
  },
  onPullDownRefresh() {
    Promise.all([this.fetchHotRecipes(), this.fetchCategories()]).finally(
      () => {
        uni.stopPullDownRefresh();
      }
    );
  },
  methods: {
    getDishImage: getDishImageUrl,
    formatIndex(index) {
      return String(index + 1).padStart(2, "0");
    },
    async fetchHotRecipes() {
      try {
        const res = await getHotRecipes(12);
        this.hotRecipes = res.data || [];
      } catch (err) {
        console.error("获取热门菜谱失败:", err);
      } finally {
        this.loading = false;
      }
    },
    async fetchCategories() {
      // 本地分类图片映射（真机不支持 HTTP 时用本地图片）
      const localCategoryImages = {
        家常菜: "/static/images/Classification/Homemade-and-simple.jpg",
        快手菜: "/static/images/Classification/quick-meal.jpg",
        减脂餐: "/static/images/Classification/fat-loss-meal.jpg",
        儿童餐: "/static/images/Classification/Kids-Meal.jpg",
      };
      try {
        const res = await getCategoryList();
        const origin = getApiOrigin();
        this.categories = (res.data || []).map((cat) => {
          let img = cat.image;
          if (img && !img.startsWith("http")) {
            img = origin + img;
          }
          // 如果图片是 http 或为空，且本地有映射，则用本地图片
          if ((!img || !img.startsWith("https")) && localCategoryImages[cat.name]) {
            img = localCategoryImages[cat.name];
          }
          return { ...cat, image: img };
        });
      } catch (err) {
        console.error("获取分类失败:", err);
        this.categories = [];
      }
    },
    goCamera() {
      if (!this.userStore.isLoggedIn) {
        uni.navigateTo({ url: "/pages/login/login" });
        return;
      }
      uni.navigateTo({ url: "/pages/camera/camera" });
    },
    goSearch() {
      uni.switchTab({ url: "/pages/search/search" });
    },
    goSearchWithCategory(cat) {
      uni.switchTab({ url: "/pages/search/search" });
      // 通过全局事件传递分类信息
      uni.$emit("search-category", { id: cat._id, name: cat.name });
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
    padding: 48rpx 0 180rpx;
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

  &__badge {
    background: var(--color-primary-soft);
    padding: 8rpx 20rpx;
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-xs);
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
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

/* Hero - 签名元素 */
.hero {
  padding: 28rpx 32rpx 20rpx;

  &__card {
    background: linear-gradient(135deg, #2d2d2d 0%, #3d3520 50%, #5a4a1e 100%);
    border-radius: var(--radius-xl);
    padding: 44rpx 36rpx;
    display: flex;
    align-items: center;
    gap: 28rpx;
    box-shadow: 0 12rpx 40rpx rgba(45, 42, 32, 0.2);
    position: relative;
    overflow: hidden;
  }

  /* 装饰性纹理 */
  &__card::before {
    content: "";
    position: absolute;
    top: -80rpx;
    right: -40rpx;
    width: 240rpx;
    height: 240rpx;
    border-radius: 50%;
    background: radial-gradient(
      circle,
      rgba(212, 175, 55, 0.08) 0%,
      transparent 70%
    );
  }

  &__card::after {
    content: "";
    position: absolute;
    bottom: -60rpx;
    right: 60rpx;
    width: 160rpx;
    height: 160rpx;
    border-radius: 50%;
    background: radial-gradient(
      circle,
      rgba(212, 175, 55, 0.05) 0%,
      transparent 70%
    );
  }

  &__icon-wrap {
    flex-shrink: 0;
    width: 88rpx;
    height: 88rpx;
    background: rgba(255, 255, 255, 0.12);
    border-radius: var(--radius-lg);
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1rpx solid rgba(255, 255, 255, 0.08);
  }

  &__icon {
    width: 56rpx;
    height: 56rpx;
  }

  &__text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
  }

  &__title {
    font-size: var(--font-xl);
    font-weight: var(--weight-bold);
    color: #ffffff;
    letter-spacing: 3rpx;
  }

  &__desc {
    font-size: var(--font-sm);
    color: rgba(255, 255, 255, 0.65);
    letter-spacing: 2rpx;
  }

  &__arrow {
    flex-shrink: 0;
    padding: 16rpx;
  }
}

/* 搜索入口 */
.search-entry {
  margin: 0 32rpx 36rpx;
  background: var(--color-surface);
  border-radius: var(--radius-full);
  padding: 18rpx 28rpx;
  display: flex;
  align-items: center;
  gap: 16rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);

  &__icon {
    width: 32rpx;
    height: 32rpx;
    flex-shrink: 0;
  }

  &__placeholder {
    flex: 1;
    font-size: var(--font-base);
    color: var(--color-muted);
  }

  &__btn {
    background: var(--color-primary);
    padding: 12rpx 32rpx;
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-sm);
      color: #ffffff;
      font-weight: var(--weight-medium);
      letter-spacing: 1rpx;
    }
  }
}

/* 分区通用 */
.section {
  margin-bottom: 48rpx;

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

    &-text {
      font-size: var(--font-sm);
      color: var(--color-muted);
    }
  }

  &__scroll {
    white-space: nowrap;
    padding: 0 32rpx;
  }
}

/* 横滑菜谱卡片 */
.recipe-card {
  display: inline-block;
  width: 300rpx;
  margin-right: 20rpx;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: 0 4rpx 20rpx rgba(26, 26, 23, 0.08),
    0 1rpx 3rpx rgba(26, 26, 23, 0.04);
  border: 1rpx solid var(--color-border-soft);
  vertical-align: top;
  transition: box-shadow 0.2s ease;

  &__visual {
    height: 180rpx;
    position: relative;
    overflow: hidden;

    &-img {
      width: 100%;
      height: 100%;
    }
  }

  /* 无图排版变体：奶油底 + 大字 + 序号 */
  &__type {
    height: 180rpx;
    background: linear-gradient(160deg, #f7f4ec 0%, #efe9da 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 10rpx;
    position: relative;

    &-index {
      position: absolute;
      top: 14rpx;
      left: 18rpx;
      font-size: var(--font-xs);
      font-weight: var(--weight-semibold);
      color: var(--color-primary-dark);
      letter-spacing: 2rpx;
    }

    &-char {
      font-size: 84rpx;
      line-height: 1;
      color: var(--color-ink);
      opacity: 0.85;
    }
  }

  &__body {
    padding: 22rpx 24rpx;
  }

  &__name {
    font-size: var(--font-md);
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
    letter-spacing: 1rpx;
    margin-bottom: 12rpx;
    white-space: normal;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 8rpx;
    margin-bottom: 12rpx;
  }

  &__meta-icon {
    width: 24rpx;
    height: 24rpx;
  }

  &__time,
  &__difficulty {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }

  &__dot {
    width: 4rpx;
    height: 4rpx;
    border-radius: 50%;
    background: var(--color-border);
  }

  &__tags {
    display: flex;
    gap: 8rpx;
  }

  &__tag {
    font-size: var(--font-xs);
    color: var(--color-accent);
    background: var(--color-accent-soft);
    padding: 4rpx 16rpx;
    border-radius: var(--radius-full);
    font-weight: var(--weight-medium);
  }
}

/* 分类宫格 */
.category-grid {
  padding: 0 32rpx;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20rpx;
}

.category-item {
  border-radius: var(--radius-lg);
  padding: 28rpx 24rpx;
  display: flex;
  align-items: center;
  gap: 20rpx;
  background: var(--color-surface);
  box-shadow: 0 2rpx 16rpx rgba(26, 26, 23, 0.06);
  border: 1rpx solid var(--color-border-soft);
  position: relative;
  overflow: hidden;

  &__img-wrap {
    flex-shrink: 0;
    width: 88rpx;
    height: 88rpx;
    border-radius: 50%;
    overflow: hidden;
    box-shadow: 0 2rpx 12rpx rgba(212, 175, 55, 0.1);
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-primary-soft);
  }

  &__char {
    font-size: 40rpx;
    font-weight: var(--weight-bold);
    color: var(--color-primary-dark);
    line-height: 1;
  }

  &__img {
    width: 100%;
    height: 100%;
  }

  &__info {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
  }

  &__name {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__desc {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }
}

/* 列表式菜谱（编辑式序号） */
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

  &__index {
    flex-shrink: 0;
    width: 72rpx;
    text-align: center;
    font-size: 44rpx;
    font-weight: var(--weight-bold);
    color: var(--color-primary-dark);
    letter-spacing: 1rpx;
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

/* 加载骨架屏 */
.home-skeleton {
  padding: 0 32rpx;

  &__section {
    margin-bottom: 48rpx;
  }

  &__scroll {
    display: flex;
    white-space: nowrap;
  }
}
</style>
