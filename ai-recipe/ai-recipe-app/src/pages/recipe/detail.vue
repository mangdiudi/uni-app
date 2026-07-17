<template>
  <view class="detail">
    <!-- 骨架屏 -->
    <view class="skeleton-page" v-if="loading">
      <view class="skeleton skeleton-page__hero"></view>
      <view class="skeleton-page__body">
        <view
          class="skeleton"
          style="width: 60%; height: 40rpx; margin-bottom: 20rpx"
        ></view>
        <view
          class="skeleton"
          style="width: 100%; height: 200rpx; margin-bottom: 24rpx"
        ></view>
        <view class="skeleton" style="width: 100%; height: 200rpx"></view>
      </view>
    </view>

    <template v-if="!loading && recipe">
      <!-- 头图区 -->
      <view
        class="detail__hero"
        :style="{ background: heroImage ? '' : heroColor }"
      >
        <image
          v-if="heroImage"
          class="detail__hero-img"
          :src="heroImage"
          mode="aspectFill"
        ></image>
        <view class="detail__hero-overlay"></view>
        <text class="detail__hero-name">{{
          firstDish?.name || "未知菜谱"
        }}</text>
        <view class="detail__hero-meta">
          <text class="detail__hero-meta-item"
            >{{ firstDish?.cookTime || 0 }} 分钟</text
          >
          <text class="detail__hero-meta-sep"></text>
          <text class="detail__hero-meta-item">{{
            firstDish?.difficulty || "简单"
          }}</text>
          <text class="detail__hero-meta-sep"></text>
          <text class="detail__hero-meta-item"
            >{{ firstDish?.nutrition?.calories || 0 }} kcal</text
          >
        </view>
      </view>

      <!-- 菜谱切换 -->
      <view class="dish-tabs" v-if="recipe.content.dishes.length > 1">
        <view
          class="dish-tabs__item"
          v-for="(dish, index) in recipe.content.dishes"
          :key="index"
          :class="{ 'dish-tabs__item--active': activeDishIndex === index }"
          @tap="activeDishIndex = index"
        >
          <text class="dish-tabs__text">{{ dish.name }}</text>
        </view>
      </view>

      <!-- 过敏原警告 -->
      <view class="allergy-warning" v-if="allergyWarnings.length > 0">
        <view class="allergy-warning__icon"
          ><image
            class="allergy-warning__icon-img"
            :src="icons.warning"
            mode="aspectFit"
          ></image
        ></view>
        <view class="allergy-warning__content">
          <text class="allergy-warning__title">过敏原提醒</text>
          <text class="allergy-warning__desc"
            >本菜谱含有：{{ allergyWarnings.join("、") }}</text
          >
        </view>
      </view>

      <!-- 食材清单 -->
      <view class="section">
        <view class="section__header">
          <text class="section-eyebrow">INGREDIENTS</text>
          <text class="section-title">食材清单</text>
        </view>
        <view class="ingredient-list">
          <view
            class="ingredient-item"
            v-for="(ing, index) in currentDish.ingredients"
            :key="index"
          >
            <text class="ingredient-item__name">{{ ing.name }}</text>
            <text class="ingredient-item__amount">{{ ing.amount }}</text>
          </view>
        </view>
      </view>

      <!-- 烹饪步骤 -->
      <view class="section">
        <view class="section__header">
          <text class="section-eyebrow">STEPS</text>
          <text class="section-title">烹饪步骤</text>
        </view>
        <view class="step-list">
          <view
            class="step-item"
            v-for="(step, index) in currentDish.steps"
            :key="index"
          >
            <view class="step-item__num">
              <text class="step-item__num-text">{{ index + 1 }}</text>
            </view>
            <view class="step-item__body">
              <text class="step-item__text">{{ step }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 营养成分 -->
      <view class="section">
        <view class="section__header">
          <text class="section-eyebrow">NUTRITION</text>
          <text class="section-title">营养成分</text>
        </view>
        <view class="nutrition-card">
          <view class="nutrition-card__main">
            <text class="nutrition-card__cal-num">{{
              currentDish.nutrition?.calories || 0
            }}</text>
            <text class="nutrition-card__cal-unit">kcal</text>
          </view>
          <view class="nutrition-card__bars">
            <view class="nutrition-bar">
              <text class="nutrition-bar__label">蛋白质</text>
              <view class="nutrition-bar__track">
                <view
                  class="nutrition-bar__fill"
                  style="background: var(--color-primary); width: 45%"
                ></view>
              </view>
              <text class="nutrition-bar__value"
                >{{ currentDish.nutrition?.protein || 0 }}g</text
              >
            </view>
            <view class="nutrition-bar">
              <text class="nutrition-bar__label">脂肪</text>
              <view class="nutrition-bar__track">
                <view
                  class="nutrition-bar__fill"
                  style="background: var(--color-accent); width: 30%"
                ></view>
              </view>
              <text class="nutrition-bar__value"
                >{{ currentDish.nutrition?.fat || 0 }}g</text
              >
            </view>
            <view class="nutrition-bar">
              <text class="nutrition-bar__label">碳水</text>
              <view class="nutrition-bar__track">
                <view
                  class="nutrition-bar__fill"
                  style="background: var(--color-primary-light); width: 55%"
                ></view>
              </view>
              <text class="nutrition-bar__value"
                >{{ currentDish.nutrition?.carbs || 0 }}g</text
              >
            </view>
          </view>
        </view>
      </view>

      <!-- 小贴士 -->
      <view class="section" v-if="currentDish.tips">
        <view class="tips-card">
          <text class="tips-card__label">小贴士</text>
          <text class="tips-card__text">{{ currentDish.tips }}</text>
        </view>
      </view>

      <!-- 免责声明 -->
      <view class="disclaimer">
        <text class="disclaimer__text"
          >本菜谱由 AI
          生成，营养数据仅供参考。如有食物过敏，请务必咨询专业医生。</text
        >
      </view>

      <!-- 底部操作栏 -->
      <view class="action-bar safe-bottom">
        <view class="action-bar__fav tap-scale" @tap="toggleFav">
          <image
            class="action-bar__fav-icon"
            :src="isFavorited ? icons.heartRed : icons.heartGray"
            mode="aspectFit"
          ></image>
          <text class="action-bar__fav-text">{{
            isFavorited ? "已收藏" : "收藏"
          }}</text>
        </view>
        <button class="action-bar__share" open-type="share">
          <text class="action-bar__share-text">分享菜谱</text>
        </button>
      </view>
    </template>
  </view>
</template>

<script>
import {
  getRecipeDetail,
  toggleFavorite,
  checkFavorite,
} from "../../utils/request";
import { useUserStore } from "../../stores/user";

export default {
  setup() {
    const userStore = useUserStore();
    return { userStore };
  },
  data() {
    return {
      loading: true,
      recipe: null,
      activeDishIndex: 0,
      isFavorited: false,
      icons: {
        warning: "/static/icons/icon-warning.svg",
        heartRed: "/static/icons/icon-heart-red.svg",
        heartGray: "/static/icons/icon-heart-gray.svg",
      },
      recipeImages: {
        番茄炒蛋: "/static/images/more/Scrambled-eggs-with-tomatoes.png",
        番茄蛋汤: "/static/images/more/Scrambled-eggs-with-tomatoes.png",
        番茄汤: "/static/images/more/Scrambled-eggs-with-tomatoes.png",
        凉拌番茄: "/static/images/more/Scrambled-eggs-with-tomatoes.png",
        土豆炖排骨: "/static/images/more/Potato-stewed-pork-ribs.png",
        西兰花炒鸡胸肉: "/static/images/more/chicken-breast-with-broccoli.png",
        麻婆豆腐: "/static/images/more/Mapo-tofu.png",
        土豆炖牛肉: "/static/images/more/Beef-stew-with-potatoes.png",
      },
    };
  },
  computed: {
    firstDish() {
      return this.recipe?.content?.dishes?.[0] || null;
    },
    currentDish() {
      return (
        this.recipe?.content?.dishes?.[this.activeDishIndex] ||
        this.firstDish ||
        {}
      );
    },
    heroColor() {
      const colors = [
        "linear-gradient(135deg, #2D2D2D 0%, #3D3520 50%, #5A4A1E 100%)",
        "linear-gradient(135deg, #D4AF37 0%, #E8C84E 100%)",
        "linear-gradient(135deg, #B8732E 0%, #D4924A 100%)",
        "linear-gradient(135deg, #C44A3D 0%, #D46A5D 100%)",
      ];
      return colors[this.activeDishIndex % colors.length];
    },
    heroImage() {
      // 优先使用后台上传的封面图
      if (this.recipe?.coverImage) return this.recipe.coverImage;
      // 其次使用本地硬编码映射（兼容旧数据）
      const dishName = this.currentDish?.name || this.firstDish?.name || "";
      return this.recipeImages[dishName] || "";
    },
    allergyWarnings() {
      if (!this.userStore.userInfo) return [];
      // 从用户健康档案获取过敏原（简化版）
      const userAllergies = uni.getStorageSync("allergies") || [];
      if (userAllergies.length === 0) return [];
      const dishIngredients =
        this.currentDish.ingredients?.map((i) => i.name) || [];
      return userAllergies.filter((a) =>
        dishIngredients.some((ing) => ing.includes(a) || a.includes(ing))
      );
    },
  },
  onLoad(options) {
    if (options.id) {
      this.fetchDetail(options.id);
    }
  },
  methods: {
    async fetchDetail(id) {
      this.loading = true;
      try {
        const res = await getRecipeDetail(id);
        this.recipe = res.data;

        // 检查收藏状态
        if (this.userStore.isLoggedIn) {
          try {
            const favRes = await checkFavorite(id);
            this.isFavorited = favRes.data.favorited;
          } catch (e) {}
        }
      } catch (err) {
        uni.showToast({ title: "加载失败", icon: "none" });
      } finally {
        this.loading = false;
      }
    },
    async toggleFav() {
      if (!this.userStore.isLoggedIn) {
        uni.navigateTo({ url: "/pages/login/login" });
        return;
      }
      try {
        const res = await toggleFavorite(this.recipe._id);
        this.isFavorited = res.data.favorited;
        uni.showToast({
          title: this.isFavorited ? "已收藏" : "已取消收藏",
          icon: "none",
        });
      } catch (err) {
        uni.showToast({ title: "操作失败", icon: "none" });
      }
    },
    onShareAppMessage() {
      return {
        title: `${this.firstDish?.name || "菜谱"} - 智味 AI 菜谱`,
        path: `/pages/recipe/detail?id=${this.recipe?._id}`,
      };
    },
  },
};
</script>

<style lang="scss" scoped>
.detail {
  min-height: 100vh;
  background: var(--color-base);
  padding-bottom: 140rpx;
}

.skeleton-page {
  &__hero {
    height: 400rpx;
  }
  &__body {
    padding: 32rpx;
  }
}

/* 头图区 */
.detail__hero {
  height: 400rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20rpx;
  position: relative;
  overflow: hidden;

  &-img {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
  }

  &-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      180deg,
      rgba(45, 45, 45, 0.45) 0%,
      rgba(45, 45, 45, 0.65) 100%
    );
    z-index: 1;
  }

  &::before {
    content: "";
    position: absolute;
    top: -80rpx;
    right: -80rpx;
    width: 280rpx;
    height: 280rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.06);
    z-index: 2;
  }

  &-name {
    font-size: var(--font-2xl);
    font-weight: 700;
    color: #ffffff;
    letter-spacing: 4rpx;
    z-index: 3;
  }

  &-meta {
    display: flex;
    align-items: center;
    gap: 20rpx;
    z-index: 3;
  }

  &-meta-item {
    font-size: var(--font-sm);
    color: rgba(255, 255, 255, 0.8);
  }

  &-meta-sep {
    width: 4rpx;
    height: 4rpx;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.4);
  }
}

/* 菜谱切换 */
.dish-tabs {
  display: flex;
  gap: 16rpx;
  padding: 24rpx 32rpx;
  overflow-x: auto;

  &__item {
    flex-shrink: 0;
    padding: 16rpx 32rpx;
    border-radius: var(--radius-full);
    background: var(--color-surface);
    border: 2rpx solid var(--color-border);

    &--active {
      background: var(--color-primary);
      border-color: var(--color-primary);

      .dish-tabs__text {
        color: #ffffff;
      }
    }
  }

  &__text {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
    font-weight: var(--weight-medium);
    white-space: nowrap;
  }
}

/* 过敏原警告 */
.allergy-warning {
  margin: 0 32rpx 32rpx;
  background: var(--color-danger-soft);
  border-radius: var(--radius-md);
  padding: 24rpx;
  display: flex;
  gap: 20rpx;
  border: 2rpx solid rgba(196, 74, 61, 0.15);

  &__icon {
    width: 40rpx;
    height: 40rpx;
    border-radius: 50%;
    background: var(--color-danger);
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;

    &-img {
      width: 24rpx;
      height: 24rpx;
    }
  }

  &__content {
    display: flex;
    flex-direction: column;
    gap: 4rpx;
  }

  &__title {
    font-size: var(--font-sm);
    font-weight: var(--weight-semibold);
    color: var(--color-danger);
  }

  &__desc {
    font-size: var(--font-xs);
    color: var(--color-danger);
  }
}

/* 分区 */
.section {
  padding: 0 32rpx;
  margin-bottom: 48rpx;

  &__header {
    margin-bottom: 24rpx;
    display: flex;
    flex-direction: column;
    gap: 4rpx;
  }
}

/* 食材清单 */
.ingredient-list {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 8rpx 28rpx;
}

.ingredient-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24rpx 0;
  border-bottom: 1rpx solid var(--color-border-soft);

  &:last-child {
    border-bottom: none;
  }

  &__name {
    font-size: var(--font-base);
    color: var(--color-ink);
    font-weight: var(--weight-medium);
  }

  &__amount {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }
}

/* 步骤 */
.step-list {
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.step-item {
  display: flex;
  gap: 24rpx;

  &__num {
    flex-shrink: 0;
    width: 56rpx;
    height: 56rpx;
    border-radius: 50%;
    background: var(--color-primary);
    display: flex;
    align-items: center;
    justify-content: center;

    &-text {
      font-size: var(--font-sm);
      font-weight: var(--weight-bold);
      color: #ffffff;
    }
  }

  &__body {
    flex: 1;
    padding-top: 8rpx;
  }

  &__text {
    font-size: var(--font-base);
    color: var(--color-ink-soft);
    line-height: 1.7;
  }
}

/* 营养成分 */
.nutrition-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 32rpx;
  display: flex;
  gap: 40rpx;

  &__main {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 160rpx;
  }

  &__cal-num {
    font-size: 64rpx;
    font-weight: 700;
    color: var(--color-primary);
    line-height: 1;
  }

  &__cal-unit {
    font-size: var(--font-xs);
    color: var(--color-muted);
    margin-top: 8rpx;
  }

  &__bars {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 20rpx;
    justify-content: center;
  }
}

.nutrition-bar {
  display: flex;
  align-items: center;
  gap: 16rpx;

  &__label {
    font-size: var(--font-xs);
    color: var(--color-muted);
    width: 80rpx;
    flex-shrink: 0;
  }

  &__track {
    flex: 1;
    height: 12rpx;
    background: var(--color-border-soft);
    border-radius: var(--radius-full);
    overflow: hidden;
  }

  &__fill {
    height: 100%;
    border-radius: var(--radius-full);
    transition: width 0.6s ease;
  }

  &__value {
    font-size: var(--font-xs);
    color: var(--color-ink-soft);
    font-weight: var(--weight-medium);
    width: 60rpx;
    text-align: right;
  }
}

/* 小贴士 */
.tips-card {
  background: var(--color-accent-soft);
  border-radius: var(--radius-lg);
  padding: 28rpx;
  border-left: 6rpx solid var(--color-accent);

  &__label {
    font-size: var(--font-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-accent);
    letter-spacing: 2rpx;
    display: block;
    margin-bottom: 12rpx;
  }

  &__text {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
    line-height: 1.7;
  }
}

/* 免责声明 */
.disclaimer {
  padding: 0 32rpx 48rpx;

  &__text {
    font-size: var(--font-xs);
    color: var(--color-muted);
    line-height: 1.6;
    text-align: center;
  }
}

/* 底部操作栏 */
.action-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--color-surface);
  border-top: 1rpx solid var(--color-border-soft);
  padding: 16rpx 32rpx;
  display: flex;
  align-items: center;
  gap: 24rpx;

  &__fav {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4rpx;
    width: 120rpx;

    &-icon {
      width: 40rpx;
      height: 40rpx;
    }

    &-text {
      font-size: 20rpx;
      color: var(--color-muted);
    }
  }

  &__share {
    flex: 1;
    height: 80rpx;
    background: var(--color-primary);
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    line-height: 80rpx;

    &-text {
      color: #ffffff;
      font-size: var(--font-md);
      font-weight: var(--weight-semibold);
    }

    &::after {
      border: none;
    }
  }
}
</style>
