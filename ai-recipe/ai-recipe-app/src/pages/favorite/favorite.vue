<template>
  <view class="favorite-page">
    <view class="favorite-page__body">
      <!-- 骨架屏 -->
      <view v-if="loading" class="skeleton-list">
        <view
          class="skeleton"
          style="
            width: 100%;
            height: 120rpx;
            border-radius: 20rpx;
            margin-bottom: 20rpx;
          "
          v-for="i in 5"
          :key="i"
        ></view>
      </view>

      <!-- 收藏列表 -->
      <view v-else-if="flatFavorites.length > 0" class="fav-list">
        <view
          class="fav-item tap-scale animate-fade-in-up"
          :class="'delay-' + ((index % 5) + 1)"
          v-for="(item, index) in flatFavorites"
          :key="item._recipeId + '-' + item._dishIndex"
          @tap="goDetail(item._recipeId, item._dishIndex)"
        >
          <view
            class="fav-item__visual"
            :style="{
              background: getDishImage(item) ? '' : getColor(index),
            }"
          >
            <image
              v-if="getDishImage(item)"
              class="fav-item__visual-img"
              :src="getDishImage(item)"
              mode="aspectFill"
            ></image>
            <text
              class="fav-item__visual-text"
              v-if="!getDishImage(item)"
              >{{ item.name.charAt(0) }}</text
            >
          </view>
          <view class="fav-item__body">
            <text class="fav-item__name">{{ item.name }}</text>
            <text class="fav-item__ingredients">{{
              (item.ingredients || []).map(i => i.name).join(" · ")
            }}</text>
            <view class="fav-item__meta">
              <text class="fav-item__time"
                >{{ item.cookTime || 15 }} 分钟</text
              >
              <text class="fav-item__dot"></text>
              <text class="fav-item__cal"
                >{{ item.nutrition?.calories || 0 }} kcal</text
              >
            </view>
          </view>
          <view class="chevron-right fav-item__arrow"></view>
        </view>
      </view>

      <!-- 未登录引导 -->
      <view v-else-if="!userStore.isLoggedIn" class="empty-state">
        <view class="empty-state__icon">
          <image
            class="empty-state__heart"
            :src="icons.heart"
            mode="aspectFit"
          ></image>
        </view>
        <text class="empty-state__title">登录后查看收藏</text>
        <text class="empty-state__desc"
          >登录后，收藏的菜谱都会在这里</text
        >
        <view class="empty-state__btn tap-scale" @tap="goLogin">
          <text class="empty-state__btn-text">去登录</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-else class="empty-state">
        <view class="empty-state__icon">
          <image
            class="empty-state__heart"
            :src="icons.heart"
            mode="aspectFit"
          ></image>
        </view>
        <text class="empty-state__title">还没有收藏</text>
        <text class="empty-state__desc"
          >生成菜谱后，点击收藏即可在这里找到</text
        >
        <view class="empty-state__btn tap-scale" @tap="goHome">
          <text class="empty-state__btn-text">去发现菜谱</text>
        </view>
      </view>
    </view>
    <TabBar active="favorite" />
  </view>
</template>

<script>
import { getFavoriteList } from "../../utils/request";
import { flattenDishes } from "../../utils/recipe-helpers";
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
      loading: true,
      favorites: [],
      icons: {
        heart: "/static/icons/icon-heart.svg",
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
    flatFavorites() {
      return flattenDishes(this.favorites);
    }
  },
  onShow() {
    if (this.userStore.isLoggedIn) {
      this.fetchFavorites();
    } else {
      this.loading = false;
      this.favorites = [];
    }
  },
  methods: {
    async fetchFavorites() {
      this.loading = true;
      try {
        const res = await getFavoriteList({ page: 1, pageSize: 50 });
        this.favorites = res.data.list || [];
      } catch (err) {
        console.error("获取收藏失败:", err);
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
    getFirstName(recipe) {
      return recipe?.content?.dishes?.[0]?.name || "未知菜谱";
    },
    getFirstDish(recipe) {
      return recipe?.content?.dishes?.[0] || null;
    },
    getColor(index) {
      const colors = [
        "linear-gradient(135deg, #D4AF37 0%, #E8C84E 100%)",
        "linear-gradient(135deg, #B8732E 0%, #D4924A 100%)",
        "linear-gradient(135deg, #B8961E 0%, #D4AF37 100%)",
        "linear-gradient(135deg, #8A9A5B 0%, #A8B874 100%)",
        "linear-gradient(135deg, #2D2D2D 0%, #4A4232 100%)",
      ];
      return colors[index % colors.length];
    },
    getRecipeImage(recipe) {
      // 优先使用后端上传的封面图
      if (recipe.coverImage) return recipe.coverImage;
      const dishName = this.getFirstName(recipe);
      return this.recipeImages[dishName] || "";
    },
    getDishImage(item) {
      if (item.coverImage) return item.coverImage;
      return this.recipeImages[item.name] || "";
    },
  },
};
</script>

<style lang="scss" scoped>
.favorite-page {
  min-height: 100vh;
  background: var(--color-base);

  &__body {
    padding: 32rpx;
    padding-bottom: 160rpx;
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
      font-size: var(--font-xl);
      font-weight: var(--weight-bold);
      color: rgba(255, 255, 255, 0.85);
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
  padding-top: 140rpx;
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
