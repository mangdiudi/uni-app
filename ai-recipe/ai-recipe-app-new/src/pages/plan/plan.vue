<template>
  <view class="plan-page">
    <view
      class="plan-page__header"
      :style="{ paddingTop: statusBarHeight + 'px' }"
    >
      <view class="nav-bar" :style="{ height: navBarHeight + 'px' }">
        <text class="nav-bar__title font-display">本周晚餐</text>
        <view class="seal seal--sm nav-bar__seal">
          <text class="seal__text">厨意</text>
        </view>
      </view>
    </view>

    <scroll-view scroll-y class="plan-page__body">
      <!-- 未登录引导 -->
      <view v-if="!userStore.isLoggedIn" class="empty-state animate-fade-in-up">
        <view class="empty-state__icon">
          <image
            class="empty-state__img"
            src="/static/icons/icon-clock-blue.svg"
            mode="aspectFit"
          ></image>
        </view>
        <text class="empty-state__title">登录后可生成晚餐计划</text>
        <text class="empty-state__desc"
          >AI 帮你安排好一周的晚餐，买菜做饭不纠结</text
        >
        <view class="empty-state__btn tap-scale" @tap="goLogin">
          <text class="empty-state__btn-text">去登录</text>
        </view>
      </view>

      <template v-else>
        <!-- 空态：未生成计划 -->
        <view v-if="!plan" class="empty-state animate-fade-in-up">
          <view class="empty-state__icon">
            <image
              class="empty-state__img"
              src="/static/icons/icon-sparkle-gold.svg"
              mode="aspectFit"
            ></image>
          </view>
          <text class="empty-state__title">这周的晚餐，交给厨意</text>
          <text class="empty-state__desc"
            >从你生成过的菜谱里，安排 5 天晚餐不重样</text
          >
          <view class="empty-state__btn tap-scale" @tap="generatePlan">
            <text class="empty-state__btn-text">{{
              generating ? "安排中…" : "生成本周计划"
            }}</text>
          </view>
        </view>

        <!-- 有计划 -->
        <template v-else>
          <!-- 周日历横条 -->
          <view class="week-strip animate-fade-in-up">
            <view
              class="week-strip__day tap-scale"
              :class="{
                'week-strip__day--active': selectedDate === day.date,
                'week-strip__day--today': day.isToday,
              }"
              v-for="day in planDays"
              :key="day.date"
              @tap="selectedDate = day.date"
            >
              <text class="week-strip__label">{{ day.label }}</text>
              <text class="week-strip__date">{{ day.dateText }}</text>
              <view class="week-strip__dot"></view>
            </view>
          </view>

          <!-- 当日大卡片 -->
          <view class="tonight animate-fade-in-up delay-1" v-if="selectedDish">
            <view class="tonight__head">
              <text class="tonight__label">{{
                selectedDay.isToday ? "今晚做什么" : "这天晚餐"
              }}</text>
              <view class="tonight__swap tap-scale" @tap="swapDish">
                <image
                  class="tonight__swap-icon"
                  src="/static/icons/icon-refresh.svg"
                  mode="aspectFit"
                ></image>
                <text class="tonight__swap-text">换一个</text>
              </view>
            </view>
            <view class="tonight__card tap-scale" @tap="goDetail(selectedDish)">
              <view
                class="tonight__visual"
                :style="{
                  background: getDishImage(selectedDish)
                    ? ''
                    : getCardGradient(selectedIndex),
                }"
              >
                <image
                  v-if="getDishImage(selectedDish)"
                  class="tonight__visual-img"
                  :src="getDishImage(selectedDish)"
                  mode="aspectFill"
                ></image>
                <text class="tonight__visual-text" v-else>{{
                  selectedDish.name.charAt(0)
                }}</text>
                <!-- 悬浮收藏钮：半压视觉块右下角 -->
                <view class="tonight__fav tap-scale" @tap.stop="togglePlanFav">
                  <image
                    class="tonight__fav-icon"
                    :src="
                      selectedFavorited
                        ? '/static/icons/icon-heart-red.svg'
                        : '/static/icons/icon-heart-gray.svg'
                    "
                    mode="aspectFit"
                  ></image>
                </view>
              </view>
              <view class="tonight__body">
                <text class="tonight__name font-display">{{
                  selectedDish.name
                }}</text>
                <text class="tonight__reason" v-if="selectedDish.reason">{{
                  selectedDish.reason
                }}</text>
                <view class="tonight__meta">
                  <image
                    class="tonight__meta-icon"
                    src="/static/icons/icon-clock-blue.svg"
                    mode="aspectFit"
                  ></image>
                  <text class="tonight__meta-text font-num"
                    >{{ selectedDish.cookTime || 15 }} 分钟</text
                  >
                  <text class="tonight__meta-dot"></text>
                  <text class="tonight__meta-text"
                    >{{ (selectedDish.ingredients || []).length }} 种食材</text
                  >
                </view>
              </view>
              <view class="chevron-right tonight__arrow"></view>
            </view>

            <!-- 缺的食材提示 -->
            <view
              class="tonight__missing"
              v-if="(selectedDish.missingIngredients || []).length > 0"
            >
              <image
                class="tonight__missing-icon"
                src="/static/icons/icon-warning.svg"
                mode="aspectFit"
              ></image>
              <text class="tonight__missing-text"
                >家里可能还缺：{{
                  selectedDish.missingIngredients.join("、")
                }}</text
              >
            </view>
          </view>

          <!-- 采购清单 -->
          <view class="shopping animate-fade-in-up delay-2">
            <view class="shopping__head">
              <view class="shopping__title-wrap">
                <text class="shopping__title font-display">采购清单</text>
                <text class="shopping__hint"
                  >本周 {{ shoppingItems.length }} 种食材，勾掉家里有的</text
                >
              </view>
              <view class="shopping__copy tap-scale" @tap="copyShoppingList">
                <text class="shopping__copy-text">复制待买清单</text>
              </view>
            </view>
            <view class="shopping__list">
              <view
                class="shopping__item tap-scale"
                :class="{ 'shopping__item--owned': item.owned }"
                v-for="item in shoppingItems"
                :key="item.name"
                @tap="toggleOwned(item.name)"
              >
                <view class="shopping__check">
                  <image
                    v-if="item.owned"
                    class="shopping__check-icon"
                    src="/static/icons/icon-check-green.svg"
                    mode="aspectFit"
                  ></image>
                </view>
                <text class="shopping__name">{{ item.name }}</text>
                <text class="shopping__count" v-if="item.count > 1"
                  >×{{ item.count }}</text
                >
              </view>
            </view>
          </view>

          <!-- 重新生成 -->
          <view class="plan-actions">
            <view class="plan-actions__regen tap-scale" @tap="generatePlan">
              <text class="plan-actions__regen-text">{{
                generating ? "安排中…" : "重新安排本周晚餐"
              }}</text>
            </view>
          </view>
        </template>
      </template>

      <view class="plan-page__footer">
        <view class="seal seal--sm plan-page__footer-seal">
          <text class="seal__text">厨意</text>
        </view>
        <text class="plan-page__footer-text"
          >一周晚餐，厨意帮你出主意</text
        >
      </view>
    </scroll-view>
    <TabBar active="plan" />
  </view>
</template>

<script>
import { getMyHistory, getHotRecipes, checkFavorite, toggleFavorite } from "../../utils/request";
import {
  flattenDishes,
  getDishImageUrl,
  getCardGradient,
} from "../../utils/recipe-helpers";
import { useUserStore } from "../../stores/user";
import TabBar from "../../components/TabBar.vue";

const PLAN_DAYS = 5; // 先做工作日 5 天，控制生成成本
const WEEK_LABELS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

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
      generating: false,
      selectedFavorited: false, // 当前选中菜的收藏状态
      plan: null, // { weekStart, days: [{ date, recipeId, dishIndex }] }
      pool: [], // 候选菜池（flatten 后的 dish 列表）
      selectedDate: "",
      ownedMap: {}, // 食材名 -> 是否家里有
    };
  },
  computed: {
    weekStart() {
      return this.getWeekStart(new Date());
    },
    planDays() {
      if (!this.plan) return [];
      const today = this.formatDate(new Date());
      return this.plan.days.map((d) => {
        const dt = new Date(d.date + "T00:00:00");
        return {
          ...d,
          label: WEEK_LABELS[dt.getDay() === 0 ? 6 : dt.getDay() - 1],
          dateText: d.date.slice(5).replace("-", "/"),
          isToday: d.date === today,
        };
      });
    },
    selectedIndex() {
      return this.planDays.findIndex((d) => d.date === this.selectedDate);
    },
    selectedDay() {
      return this.planDays[this.selectedIndex] || null;
    },
    selectedDish() {
      if (!this.selectedDay || this.pool.length === 0) return null;
      return this.findDish(this.selectedDay.recipeId, this.selectedDay.dishIndex);
    },
    shoppingItems() {
      const map = {};
      this.planDays.forEach((day) => {
        const dish = this.findDish(day.recipeId, day.dishIndex);
        (dish?.ingredients || []).forEach((ing) => {
          const name = (ing.name || "").trim();
          if (!name) return;
          if (!map[name]) map[name] = { name, count: 0 };
          map[name].count += 1;
        });
      });
      return Object.values(map)
        .sort((a, b) => b.count - a.count)
        .map((item) => ({ ...item, owned: !!this.ownedMap[item.name] }));
    },
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    const menuBtn = uni.getMenuButtonBoundingClientRect();
    this.navBarHeight = (menuBtn.top - this.statusBarHeight) * 2 + menuBtn.height;
  },
  watch: {
    // 切换选中日时同步收藏状态
    selectedDish(dish) {
      this.refreshFavState(dish);
    },
  },
  onShow() {
    if (!this.userStore.isLoggedIn) return;
    this.loadOwned();
    this.loadPool().then(() => {
      this.loadPlan();
    });
  },
  methods: {
    getDishImage: getDishImageUrl,
    getCardGradient,
    // ===== 日期工具 =====
    formatDate(date) {
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const d = String(date.getDate()).padStart(2, "0");
      return `${date.getFullYear()}-${m}-${d}`;
    },
    getWeekStart(date) {
      const dt = new Date(date);
      const day = dt.getDay() === 0 ? 7 : dt.getDay();
      dt.setDate(dt.getDate() - (day - 1));
      return this.formatDate(dt);
    },
    // ===== 数据加载 =====
    async loadPool() {
      try {
        // 优先用「我生成的」，兜底用热门菜谱
        if (this.userStore.isLoggedIn) {
          const res = await getMyHistory({ page: 1, pageSize: 30 });
          const dishes = flattenDishes(res.data?.list || []);
          if (dishes.length >= PLAN_DAYS) {
            this.pool = dishes;
            return;
          }
        }
        const hot = await getHotRecipes(20);
        const hotDishes = flattenDishes(hot.data?.list || hot.data || []);
        this.pool = [...this.pool, ...hotDishes];
      } catch (err) {
        console.error("加载菜池失败:", err);
      }
    },
    loadPlan() {
      const raw = uni.getStorageSync("weekPlan");
      if (raw && raw.weekStart === this.weekStart) {
        this.plan = raw;
      } else {
        this.plan = null; // 跨周自动失效
      }
      this.selectedDate = this.defaultSelectedDate();
    },
    defaultSelectedDate() {
      const today = this.formatDate(new Date());
      if (this.plan && this.plan.days.some((d) => d.date === today)) {
        return today;
      }
      return this.plan ? this.plan.days[0].date : "";
    },
    loadOwned() {
      this.ownedMap = uni.getStorageSync("shoppingOwned") || {};
    },
    saveOwned() {
      uni.setStorageSync("shoppingOwned", this.ownedMap);
    },
    findDish(recipeId, dishIndex) {
      return this.pool.find(
        (d) => d._recipeId === recipeId && d._dishIndex === dishIndex
      );
    },
    // ===== 计划生成 =====
    generatePlan() {
      if (this.generating) return;
      if (this.pool.length === 0) {
        uni.showToast({ title: "菜谱加载中，请稍后再试", icon: "none" });
        return;
      }
      this.generating = true;
      // 随机抽 5 道不重样的菜（按菜谱维度去重，一周不吃同一道）
      const byRecipe = {};
      this.pool.forEach((d) => {
        if (!byRecipe[d._recipeId]) byRecipe[d._recipeId] = d;
      });
      const candidates = Object.values(byRecipe);
      const picked = [];
      const bag = [...candidates];
      while (picked.length < PLAN_DAYS && bag.length > 0) {
        const idx = Math.floor(Math.random() * bag.length);
        picked.push(bag.splice(idx, 1)[0]);
      }
      const days = picked.map((dish, i) => {
        const dt = new Date(this.weekStart + "T00:00:00");
        dt.setDate(dt.getDate() + i);
        return {
          date: this.formatDate(dt),
          recipeId: dish._recipeId,
          dishIndex: dish._dishIndex,
        };
      });
      this.plan = { weekStart: this.weekStart, days };
      uni.setStorageSync("weekPlan", this.plan);
      this.selectedDate = this.defaultSelectedDate();
      this.generating = false;
      uni.showToast({ title: "本周晚餐已安排好", icon: "none" });
    },
    swapDish() {
      if (!this.selectedDay || this.pool.length === 0) return;
      const usedIds = this.plan.days.map((d) => d.recipeId);
      const byRecipe = {};
      this.pool.forEach((d) => {
        if (!byRecipe[d._recipeId]) byRecipe[d._recipeId] = d;
      });
      const alternatives = Object.values(byRecipe).filter(
        (d) => !usedIds.includes(d._recipeId)
      );
      if (alternatives.length === 0) {
        uni.showToast({ title: "菜池里没有更多新菜了", icon: "none" });
        return;
      }
      const next = alternatives[Math.floor(Math.random() * alternatives.length)];
      const target = this.plan.days[this.selectedIndex];
      target.recipeId = next._recipeId;
      target.dishIndex = next._dishIndex;
      uni.setStorageSync("weekPlan", this.plan);
    },
    // ===== 采购清单 =====
    toggleOwned(name) {
      this.ownedMap = { ...this.ownedMap, [name]: !this.ownedMap[name] };
      this.saveOwned();
    },
    copyShoppingList() {
      const toBuy = this.shoppingItems.filter((i) => !i.owned);
      if (toBuy.length === 0) {
        uni.showToast({ title: "食材都齐了，开做吧", icon: "none" });
        return;
      }
      uni.setClipboardData({
        data: toBuy.map((i) => i.name).join("、"),
        success() {
          uni.showToast({ title: "待买食材已复制", icon: "none" });
        },
      });
    },
    // ===== 收藏 =====
    async refreshFavState(dish) {
      this.selectedFavorited = false;
      if (!dish || !this.userStore.isLoggedIn) return;
      try {
        const res = await checkFavorite(dish._recipeId, dish._dishIndex);
        this.selectedFavorited = !!res.data?.favorited;
      } catch (e) {}
    },
    async togglePlanFav() {
      if (!this.selectedDish) return;
      if (!this.userStore.isLoggedIn) {
        uni.navigateTo({ url: "/pages/login/login" });
        return;
      }
      try {
        const res = await toggleFavorite(this.selectedDish._recipeId, this.selectedDish._dishIndex);
        this.selectedFavorited = res.data.favorited;
        uni.showToast({
          title: this.selectedFavorited ? "已收藏" : "已取消收藏",
          icon: "none",
        });
      } catch (err) {
        uni.showToast({ title: "操作失败", icon: "none" });
      }
    },
    // ===== 导航 =====
    goDetail(dish) {
      uni.navigateTo({
        url: `/pages/recipe/detail?id=${dish._recipeId}&dishIndex=${dish._dishIndex}`,
      });
    },
    goLogin() {
      uni.navigateTo({ url: "/pages/login/login" });
    },
  },
};
</script>

<style lang="scss" scoped>
.plan-page {
  min-height: 100vh;
  background: var(--color-base);

  &__header {
    background: var(--color-base);
    padding: 0 32rpx;
  }

  &__body {
    height: calc(100vh - 200rpx);
    padding: 24rpx 32rpx 220rpx;
  }

  &__footer {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16rpx;
    padding: 60rpx 0 20rpx;

    &-seal {
      transform: rotate(-6deg);
      opacity: 0.85;
    }

    &-text {
      font-size: var(--font-xs);
      color: var(--color-muted);
      letter-spacing: 2rpx;
    }
  }
}

.nav-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;

  &__title {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    letter-spacing: 4rpx;
  }

  &__seal {
    position: absolute;
    right: 0;
    transform: rotate(-6deg);
  }
}

/* 空态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 160rpx;

  &__icon {
    width: 128rpx;
    height: 128rpx;
    border-radius: 50%;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    box-shadow: var(--shadow-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 40rpx;
  }

  &__img {
    width: 52rpx;
    height: 52rpx;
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
    margin-bottom: 56rpx;
  }

  &__btn {
    padding: 24rpx 72rpx;
    background: var(--gradient-primary);
    border-radius: var(--radius-full);
    box-shadow: var(--shadow-primary);

    &-text {
      font-size: var(--font-md);
      color: #ffffff;
      font-weight: var(--weight-semibold);
      letter-spacing: 2rpx;
    }
  }
}

/* 周日历横条 */
.week-strip {
  display: flex;
  gap: 12rpx;
  margin-bottom: 24rpx;

  &__day {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6rpx;
    padding: 18rpx 0 14rpx;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    border-radius: var(--radius-md);
    transition: all 0.25s ease;

    &--today {
      border-color: var(--color-primary);
    }

    &--active {
      background: var(--gradient-primary);
      border-color: transparent;

      .week-strip__label,
      .week-strip__date {
        color: #ffffff;
      }
      .week-strip__dot {
        background: #ffffff;
      }
    }
  }

  &__label {
    font-size: var(--font-sm);
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
  }

  &__date {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }

  &__dot {
    width: 8rpx;
    height: 8rpx;
    border-radius: 50%;
    background: var(--color-primary);
  }
}

/* 当日大卡片 */
.tonight {
  margin-bottom: 24rpx;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16rpx;
  }

  &__label {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    letter-spacing: 2rpx;
  }

  &__swap {
    display: flex;
    align-items: center;
    gap: 8rpx;
    padding: 8rpx 20rpx;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    border-radius: var(--radius-full);

    &-icon {
      width: 26rpx;
      height: 26rpx;
    }

    &-text {
      font-size: var(--font-xs);
      color: var(--color-ink-soft);
    }
  }

  &__card {
    display: flex;
    align-items: center;
    gap: 24rpx;
    background: var(--color-surface);
    border-radius: var(--radius-lg);
    padding: 28rpx;
    box-shadow: var(--shadow-sm);
    border: 1rpx solid var(--color-border-soft);
  }

  &__visual {
    flex-shrink: 0;
    width: 140rpx;
    height: 140rpx;
    border-radius: var(--radius-md);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: visible;
    position: relative;

    &-img {
      width: 100%;
      height: 100%;
      border-radius: var(--radius-md);
    }

    &-text {
      font-size: 56rpx;
      font-weight: var(--weight-bold);
      color: rgba(255, 255, 255, 0.85);
    }
  }

  &__fav {
    position: absolute;
    right: -16rpx;
    bottom: -16rpx;
    z-index: 2;
    width: 64rpx;
    height: 64rpx;
    border-radius: 50%;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    box-shadow: 0 6rpx 18rpx rgba(26, 26, 23, 0.14);
    display: flex;
    align-items: center;
    justify-content: center;

    &-icon {
      width: 30rpx;
      height: 30rpx;
    }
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
  }

  &__reason {
    font-size: var(--font-xs);
    color: var(--color-primary-dark);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 8rpx;

    &-icon {
      width: 22rpx;
      height: 22rpx;
    }

    &-text {
      font-size: var(--font-xs);
      color: var(--color-muted);
    }

    &-dot {
      width: 3rpx;
      height: 3rpx;
      border-radius: 50%;
      background: var(--color-border);
    }
  }

  &__arrow {
    flex-shrink: 0;
  }

  &__missing {
    display: flex;
    align-items: center;
    gap: 10rpx;
    margin-top: 16rpx;
    padding: 16rpx 20rpx;
    background: rgba(212, 175, 55, 0.12);
    border: 1rpx solid rgba(212, 175, 55, 0.35);
    border-radius: var(--radius-md);

    &-icon {
      width: 26rpx;
      height: 26rpx;
      flex-shrink: 0;
    }

    &-text {
      font-size: var(--font-xs);
      color: var(--color-primary-dark);
      line-height: 1.5;
    }
  }
}

/* 采购清单 */
.shopping {
  background: var(--color-surface);
  border: 1rpx solid var(--color-border-soft);
  border-radius: var(--radius-lg);
  padding: 28rpx;
  box-shadow: var(--shadow-sm);
  margin-bottom: 24rpx;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20rpx;
  }

  &__title-wrap {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
  }

  &__title {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__hint {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }

  &__copy {
    padding: 12rpx 24rpx;
    background: var(--color-primary);
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-xs);
      color: #ffffff;
      font-weight: var(--weight-medium);
    }
  }

  &__list {
    display: flex;
    flex-wrap: wrap;
    gap: 14rpx;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: 10rpx;
    padding: 12rpx 20rpx;
    background: var(--color-base);
    border: 1rpx solid var(--color-border);
    border-radius: var(--radius-full);
    transition: all 0.2s ease;

    &--owned {
      opacity: 0.45;
      border-style: dashed;

      .shopping__name {
        text-decoration: line-through;
      }
    }
  }

  &__check {
    width: 28rpx;
    height: 28rpx;
    border-radius: 50%;
    border: 2rpx solid var(--color-border);
    display: flex;
    align-items: center;
    justify-content: center;

    &-icon {
      width: 20rpx;
      height: 20rpx;
    }
  }

  &__item--owned &__check {
    border-color: var(--color-success, #8a9a5b);
  }

  &__name {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
  }

  &__count {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }
}

/* 重新生成 */
.plan-actions {
  display: flex;
  justify-content: center;
  padding: 12rpx 0 8rpx;

  &__regen {
    padding: 20rpx 56rpx;
    border: 2rpx solid var(--color-primary);
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-sm);
      color: var(--color-primary);
      font-weight: var(--weight-medium);
      letter-spacing: 2rpx;
    }
  }
}
</style>
