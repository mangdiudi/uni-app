<template>
  <view class="search-page">
    <view
      class="search-page__header"
      :style="{ paddingTop: statusBarHeight + 'px' }"
    >
      <view class="search-bar" :style="{ height: navBarHeight + 'px' }">
        <image
          class="search-bar__icon"
          :src="icons.search"
          mode="aspectFit"
        ></image>
        <input
          class="search-bar__input"
          v-model="keyword"
          placeholder="输入食材或菜名，如：番茄 鸡蛋"
          confirm-type="search"
          @confirm="handleSearch"
          focus
        />
        <view class="search-bar__clear" v-if="keyword" @tap="keyword = ''">
          <view class="search-bar__clear-icon"></view>
        </view>
      </view>
    </view>

    <scroll-view scroll-y class="search-page__body" :style="{ height: 'calc(100vh - ' + (statusBarHeight + navBarHeight) + 'px - 110rpx)' }">
      <!-- 分类筛选标识 -->
      <view class="category-filter" v-if="currentCategory">
        <view class="category-filter__tag">
          <text class="category-filter__name">{{ currentCategory.name }}</text>
          <view class="category-filter__close" @tap="clearCategory">
            <text class="category-filter__close-icon">×</text>
          </view>
        </view>
      </view>

      <!-- 搜索结果 -->
      <view v-if="flatResults.length > 0" class="results">
        <text class="results__count">找到 {{ flatResults.length }} 个菜谱</text>
        <view class="results__list">
          <view
            class="recipe-row tap-scale animate-fade-in-up"
            :class="'delay-' + ((index % 5) + 1)"
            v-for="(item, index) in flatResults"
            :key="item._recipeId + '-' + item._dishIndex"
            @tap="goDetail(item._recipeId, item._dishIndex)"
          >
            <view
              class="recipe-row__visual"
              :style="{
                background: getDishImage(item) ? '' : getColor(index),
              }"
            >
              <image
                v-if="getDishImage(item)"
                class="recipe-row__visual-img"
                :src="getDishImage(item)"
                mode="aspectFill"
              ></image>
              <text
                class="recipe-row__visual-text"
                v-if="!getDishImage(item)"
                >{{ item.name.charAt(0) }}</text
              >
            </view>
            <view class="recipe-row__body">
              <text class="recipe-row__name">{{ item.name }}</text>
              <text class="recipe-row__ingredients">{{
                (item.ingredients || []).map(i => i.name).join(" · ")
              }}</text>
              <view class="recipe-row__meta">
                <text class="recipe-row__time"
                  >{{ item.cookTime || 15 }} 分钟</text
                >
                <text class="recipe-row__dot"></text>
                <text class="recipe-row__cal"
                  >{{
                    item.nutrition?.calories || 0
                  }}
                  kcal</text
                >
              </view>
            </view>
            <view class="chevron-right recipe-row__arrow"></view>
          </view>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-else class="empty">
        <!-- 历史搜索 -->
        <view class="empty__section" v-if="history.length > 0">
          <view class="empty__section-header">
            <text class="empty__section-title">历史搜索</text>
            <text class="empty__section-clear" @tap="clearHistory">清除</text>
          </view>
          <view class="tag-list">
            <view
              class="tag tap-scale"
              v-for="(item, index) in history"
              :key="index"
              @tap="
                keyword = item;
                handleSearch();
              "
            >
              <text class="tag__text">{{ item }}</text>
            </view>
          </view>
        </view>

        <!-- 热门搜索 -->
        <view class="empty__section">
          <view class="empty__section-header">
            <text class="empty__section-title">热门搜索</text>
          </view>
          <view class="tag-list">
            <view
              class="tag tap-scale"
              v-for="(item, index) in hotKeywords"
              :key="index"
              @tap="
                keyword = item;
                handleSearch();
              "
            >
              <text class="tag__text">{{ item }}</text>
            </view>
          </view>
        </view>

        <!-- 快捷食材 -->
        <view class="empty__section">
          <view class="empty__section-header">
            <text class="empty__section-title">快捷食材</text>
          </view>
          <view class="ingredient-grid">
            <view
              class="ingredient-grid__item tap-scale"
              :class="{
                'ingredient-grid__item--active':
                  selectedIngredients.includes(item),
              }"
              v-for="(item, index) in quickIngredients"
              :key="index"
              @tap="toggleIngredient(item)"
            >
              <text
                class="ingredient-grid__text"
                :class="{
                  'ingredient-grid__text--active':
                    selectedIngredients.includes(item),
                }"
                >{{ item }}</text
              >
            </view>
          </view>
          <view class="empty__action" v-if="selectedIngredients.length > 0">
            <button class="empty__action-btn" @tap="searchByIngredients">
              <text class="empty__action-text"
                >用 {{ selectedIngredients.join("、") }} 搜索</text
              >
            </button>
          </view>
        </view>
      </view>
    </scroll-view>
    <TabBar active="search" />
  </view>
</template>

<script>
import { searchRecipes } from "../../utils/request";
import { flattenDishes } from "../../utils/recipe-helpers";
import TabBar from "../../components/TabBar.vue";

export default {
  components: { TabBar },
  data() {
    return {
      statusBarHeight: 20,
      navBarHeight: 44,
      keyword: "",
      currentCategory: null, // { id, name } 当前筛选的分类
      icons: {
        search: "/static/icons/icon-search.svg",
      },
      searchResults: [],
      total: 0,
      history: JSON.parse(uni.getStorageSync("searchHistory") || "[]"),
      hotKeywords: ["番茄炒蛋", "减脂餐", "鸡胸肉", "土豆", "快手菜", "家常菜"],
      quickIngredients: [
        "番茄",
        "鸡蛋",
        "土豆",
        "鸡胸肉",
        "豆腐",
        "西兰花",
        "排骨",
        "青椒",
        "洋葱",
        "白菜",
      ],
      selectedIngredients: [],
      recipeImages: {
        番茄炒蛋: "/static/images/more/Scrambled-eggs-with-tomatoes.jpg",
        番茄蛋汤: "/static/images/more/Scrambled-eggs-with-tomatoes.jpg",
        番茄汤: "/static/images/more/Scrambled-eggs-with-tomatoes.jpg",
        凉拌番茄: "/static/images/more/Scrambled-eggs-with-tomatoes.jpg",
        土豆炖排骨: "/static/images/more/Potato-stewed-pork-ribs.jpg",
        西兰花炒鸡胸肉: "/static/images/more/chicken-breast-with-broccoli.jpg",
        麻婆豆腐: "/static/images/more/Mapo-tofu.jpg",
        土豆炖牛肉: "/static/images/more/Beef-stew-with-potatoes.jpg",
      },
    };
  },
  computed: {
    flatResults() {
      return flattenDishes(this.searchResults);
    }
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    // 获取胶囊按钮位置，计算导航栏高度
    const menuBtn = uni.getMenuButtonBoundingClientRect();
    this.navBarHeight = (menuBtn.top - this.statusBarHeight) * 2 + menuBtn.height;
  },
  onShow() {
    // tabBar 页每次显示时重新注册事件监听
    uni.$off("search-keyword");
    uni.$off("search-category");

    uni.$on("search-keyword", (keyword) => {
      this.keyword = keyword;
      this.handleSearch();
    });

    uni.$on("search-category", (cat) => {
      this.currentCategory = cat;
      this.keyword = "";
      this.searchByCategory();
    });
  },
  onUnload() {
    uni.$off("search-keyword");
    uni.$off("search-category");
  },
  methods: {
    async handleSearch() {
      const kw = this.keyword.trim();
      if (!kw) {
        this.searchResults = [];
        return;
      }

      // 关键词搜索时清除分类筛选
      this.currentCategory = null;

      // 保存历史
      const history = this.history.filter((h) => h !== kw);
      history.unshift(kw);
      this.history = history.slice(0, 10);
      uni.setStorageSync("searchHistory", JSON.stringify(this.history));

      try {
        const res = await searchRecipes({ keyword: kw, page: 1, pageSize: 20 });
        this.searchResults = res.data.list || [];
        this.total = res.data.total || 0;
      } catch (err) {
        uni.showToast({ title: "搜索失败", icon: "none" });
      }
    },
    async searchByCategory() {
      if (!this.currentCategory) return;
      try {
        const res = await searchRecipes({
          categoryId: this.currentCategory.id,
          page: 1,
          pageSize: 20,
        });
        this.searchResults = res.data.list || [];
        this.total = res.data.total || 0;
      } catch (err) {
        uni.showToast({ title: "加载失败", icon: "none" });
      }
    },
    clearCategory() {
      this.currentCategory = null;
      this.searchResults = [];
      this.total = 0;
    },
    clearHistory() {
      this.history = [];
      uni.removeStorageSync("searchHistory");
    },
    toggleIngredient(item) {
      const idx = this.selectedIngredients.indexOf(item);
      if (idx > -1) {
        this.selectedIngredients.splice(idx, 1);
      } else {
        this.selectedIngredients.push(item);
      }
    },
    searchByIngredients() {
      this.keyword = this.selectedIngredients.join(" ");
      this.handleSearch();
    },
    goDetail(id, dishIndex = 0) {
      uni.navigateTo({ url: `/pages/recipe/detail?id=${id}&dishIndex=${dishIndex}` });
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
    getApiOrigin() {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://124.222.116.54';
      try { return new URL(baseUrl).origin; } catch { return 'http://124.222.116.54'; }
    },
    getRecipeImage(recipe) {
      // 优先使用后台上传的封面图
      if (recipe.coverImage) {
        return recipe.coverImage.startsWith('http')
          ? recipe.coverImage
          : this.getApiOrigin() + recipe.coverImage;
      }
      // 其次使用本地硬编码映射（兼容旧数据）
      const dishName = this.getFirstName(recipe);
      return this.recipeImages[dishName] || "";
    },
    getDishImage(item) {
      if (item.coverImage) {
        return item.coverImage.startsWith('http')
          ? item.coverImage
          : this.getApiOrigin() + item.coverImage;
      }
      return this.recipeImages[item.name] || "";
    },
  },
};
</script>

<style lang="scss" scoped>
.search-page {
  min-height: 100vh;
  background: var(--color-base);

  &__header {
    background: var(--color-base);
    padding: 0 32rpx 24rpx;
  }

  &__body {
    padding-bottom: 20rpx;
  }
}

.search-bar {
  height: 80rpx;
  background: var(--color-surface);
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  gap: 16rpx;
  padding: 0 28rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);

  &__icon {
    width: 32rpx;
    height: 32rpx;
    flex-shrink: 0;
  }

  &__input {
    flex: 1;
    font-size: var(--font-base);
    color: var(--color-ink);
  }

  &__clear {
    width: 36rpx;
    height: 36rpx;
    border-radius: 50%;
    background: var(--color-border);
    display: flex;
    align-items: center;
    justify-content: center;

    &-icon {
      position: relative;
      width: 16rpx;
      height: 16rpx;
    }

    &-icon::before,
    &-icon::after {
      content: "";
      position: absolute;
      top: 50%;
      left: 0;
      width: 100%;
      height: 3rpx;
      background: var(--color-muted);
      transform: translateY(-50%);
    }

    &-icon::before {
      transform: translateY(-50%) rotate(45deg);
    }
    &-icon::after {
      transform: translateY(-50%) rotate(-45deg);
    }
  }
}

/* 分类筛选标识 */
.category-filter {
  padding: 16rpx 32rpx 0;

  &__tag {
    display: inline-flex;
    align-items: center;
    gap: 12rpx;
    background: var(--color-primary-soft);
    border: 1rpx solid var(--color-primary);
    border-radius: var(--radius-full);
    padding: 10rpx 24rpx;
  }

  &__name {
    font-size: var(--font-sm);
    color: var(--color-primary);
    font-weight: var(--weight-medium);
  }

  &__close {
    width: 32rpx;
    height: 32rpx;
    border-radius: 50%;
    background: rgba(212, 175, 55, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__close-icon {
    font-size: 28rpx;
    color: var(--color-primary);
    line-height: 1;
  }
}

/* 搜索结果 */
.results {
  padding: 24rpx 32rpx;

  &__count {
    font-size: var(--font-sm);
    color: var(--color-muted);
    margin-bottom: 24rpx;
    display: block;
  }
}

.recipe-row {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 24rpx 0;
  border-bottom: 1rpx solid var(--color-border-soft);

  &:last-child {
    border-bottom: none;
  }

  &__visual {
    flex-shrink: 0;
    width: 88rpx;
    height: 88rpx;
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
      font-size: var(--font-lg);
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
.empty {
  padding: 32rpx;

  &__section {
    background: var(--color-surface);
    border-radius: var(--radius-lg);
    padding: 32rpx;
    margin-bottom: 24rpx;
    box-shadow: var(--shadow-sm);
    border: 1rpx solid var(--color-border-soft);

    &-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24rpx;
    }

    &-title {
      font-size: var(--font-md);
      font-weight: var(--weight-bold);
      color: var(--color-ink);
    }

    &-clear {
      font-size: var(--font-sm);
      color: var(--color-muted);
    }
  }

  &__action {
    margin-top: 32rpx;

    &-btn {
      height: 88rpx;
      background: var(--color-primary);
      border-radius: var(--radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      border: none;

      &::after {
        border: none;
      }
    }

    &-text {
      font-size: var(--font-md);
      color: #ffffff;
      font-weight: var(--weight-semibold);
    }
  }
}

.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.tag {
  padding: 10rpx 24rpx;
  background: var(--color-surface-alt);
  border-radius: var(--radius-full);
  border: 1rpx solid var(--color-border);

  &__text {
    font-size: var(--font-xs);
    color: var(--color-ink-soft);
  }
}

.ingredient-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;

  &__item {
    padding: 10rpx 24rpx;
    background: var(--color-surface);
    border-radius: var(--radius-full);
    border: 2rpx solid var(--color-border);
  }

  &__text {
    font-size: var(--font-xs);
    color: var(--color-ink-soft);

    &--active {
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
  }

  &__item--active {
    background: var(--color-primary-soft);
    border-color: var(--color-primary);
  }
}
</style>
