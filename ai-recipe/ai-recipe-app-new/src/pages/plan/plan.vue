<template>
  <view class="plan-page">
    <view
      class="plan-page__header"
      :style="{ paddingTop: statusBarHeight + 'px' }"
    >
      <view class="nav-bar" :style="{ height: navBarHeight + 'px' }">
        <text class="nav-bar__title font-display">用餐计划</text>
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
        <text class="empty-state__title">登录后可生成用餐计划</text>
        <text class="empty-state__desc"
          >AI 帮你安排好午餐和晚餐，买菜做饭不纠结</text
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
          <text class="empty-state__title">接下来吃什么，交给厨意</text>
          <text class="empty-state__desc"
            >AI 按你的口味安排午餐主菜 + 晚餐主菜和配汤，近 3 天不重样</text
          >
          <view class="empty-state__btn tap-scale" @tap="generatePlan">
            <text class="empty-state__btn-text">{{
              generating ? "安排中…" : "生成用餐计划"
            }}</text>
          </view>
        </view>

        <!-- 有计划：午餐 / 晚餐两个折叠区块 -->
        <template v-else>
          <!-- 日期横幅：今天/明天 动态显示 -->
          <view class="day-banner animate-fade-in-up" v-if="planDay">
            <view class="day-banner__left">
              <text
                class="day-banner__label"
                :class="{ 'day-banner__label--tomorrow': !planDay.isToday }"
                >{{ planDay.label }}</text
              >
              <text class="day-banner__date font-num">{{
                planDay.dateText
              }}</text>
            </view>
            <text class="day-banner__count"
              >已安排 {{ totalDishCount }} 道菜</text
            >
          </view>

          <view class="meal-list">
            <view
              class="meal-card animate-fade-in-up"
              v-for="(meal, mIdx) in mealSections"
              :key="meal.key"
              :style="{ animationDelay: mIdx * 0.08 + 's' }"
            >
              <!-- 餐头：点击折叠/展开 -->
              <view class="meal-card__head tap-scale" @tap="toggleMeal(meal.key)">
                <view class="meal-card__head-left">
                  <text class="meal-card__label">{{ meal.label }}</text>
                  <text class="meal-card__count">{{
                    meal.dishes.length ? meal.dishes.length + " 道菜" : "待安排"
                  }}</text>
                </view>
                <view
                  class="chevron-down meal-card__chevron"
                  :class="{
                    'meal-card__chevron--open': isMealExpanded(meal.key),
                  }"
                ></view>
              </view>

              <view class="meal-card__body" v-if="isMealExpanded(meal.key)">
                <!-- 手动输入面板（加一道 / 指定替换共用） -->
                <view class="manual" v-if="isManualOpen(meal.key)">
                  <input
                    class="manual__input"
                    v-model="manualText"
                    :placeholder="
                      manualTarget && manualTarget.index == null
                        ? '想加什么菜？如：番茄牛腩'
                        : '输入菜名替换这一道，如：番茄牛腩'
                    "
                    confirm-type="search"
                    :focus="true"
                    @input="onManualInput"
                    @confirm="confirmManual"
                  />
                  <view class="manual__sugs" v-if="manualSuggestions.length">
                    <view
                      class="manual__sug tap-scale"
                      v-for="s in manualSuggestions"
                      :key="s.name"
                      @tap="pickSuggestion(s)"
                    >
                      <text class="manual__sug-name">{{ s.name }}</text>
                      <text class="manual__sug-meta"
                        >{{ s.flavor || "家常" }} ·
                        {{ s.cookTime || 15 }}分钟</text
                      >
                    </view>
                  </view>
                  <view class="manual__actions">
                    <view
                      class="manual__cancel tap-scale"
                      @tap="closeManual"
                    >
                      <text class="manual__cancel-text">取消</text>
                    </view>
                    <view
                      class="manual__confirm tap-scale"
                      @tap="confirmManual"
                    >
                      <text class="manual__confirm-text">{{
                        manualSaving
                          ? "保存中…"
                          : manualTarget && manualTarget.index == null
                          ? "加上这道"
                          : "就吃这道"
                      }}</text>
                    </view>
                  </view>
                </view>

                <!-- 菜卡列表 -->
                <view
                  class="dish-wrap"
                  v-for="(dish, idx) in meal.dishes"
                  :key="meal.key + ':' + idx + ':' + dish.name"
                >
                  <view class="dish-card tap-scale" @tap="goDetail(dish)">
                    <view
                      class="dish-card__visual"
                      :style="{
                        background: getDishImage(dish)
                          ? ''
                          : getCardGradient(mIdx * 2 + idx),
                      }"
                    >
                      <image
                        v-if="getDishImage(dish)"
                        class="dish-card__visual-img"
                        :src="getDishImage(dish)"
                        mode="aspectFill"
                      ></image>
                      <text class="dish-card__visual-text" v-else>{{
                        dish.name.charAt(0)
                      }}</text>
                      <!-- 悬浮收藏钮 -->
                      <view
                        class="dish-card__fav tap-scale"
                        v-if="!dish._manual"
                        @tap.stop="toggleMealFav(dish)"
                      >
                        <image
                          class="dish-card__fav-icon"
                          :src="
                            favMap[dish._recipeId + ':' + dish._dishIndex]
                              ? '/static/icons/icon-heart-red.svg'
                              : '/static/icons/icon-heart-gray.svg'
                          "
                          mode="aspectFit"
                        ></image>
                      </view>
                      <!-- 手动指定标记 -->
                      <view class="dish-card__manual-badge" v-if="dish._manual">
                        <text class="dish-card__manual-badge-text">手动</text>
                      </view>
                    </view>
                    <view class="dish-card__body">
                      <text class="dish-card__name font-display">{{
                        dish.name
                      }}</text>
                      <text class="dish-card__reason" v-if="dish.reason">{{
                        dish.reason
                      }}</text>
                      <view class="dish-card__meta" v-if="!dish._manual">
                        <image
                          class="dish-card__meta-icon"
                          src="/static/icons/icon-clock-blue.svg"
                          mode="aspectFit"
                        ></image>
                        <text class="dish-card__meta-text font-num"
                          >{{ dish.cookTime || 15 }} 分钟</text
                        >
                        <text class="dish-card__meta-dot"></text>
                        <text class="dish-card__meta-text">{{
                          dish.dishType || "家常菜"
                        }}</text>
                      </view>
                    </view>
                    <view
                      class="chevron-right dish-card__arrow"
                      v-if="!dish._manual"
                    ></view>
                  </view>

                  <!-- 每道菜的操作：换一道 / 指定 / 删除 -->
                  <view class="dish-ops">
                    <view
                      class="dish-ops__btn tap-scale"
                      @tap.stop="swapDish(meal.key, idx)"
                    >
                      <image
                        class="dish-ops__icon"
                        src="/static/icons/icon-refresh.svg"
                        mode="aspectFit"
                      ></image>
                      <text class="dish-ops__text">{{
                        swappingKey === meal.key + ":" + idx
                          ? "换菜中…"
                          : "换一道"
                      }}</text>
                    </view>
                    <view
                      class="dish-ops__btn tap-scale"
                      @tap.stop="openManual(meal.key, idx)"
                    >
                      <text class="dish-ops__text">指定</text>
                    </view>
                    <view
                      class="dish-ops__btn dish-ops__btn--danger tap-scale"
                      @tap.stop="confirmRemove(meal.key, idx)"
                    >
                      <text class="dish-ops__text">删除</text>
                    </view>
                  </view>

                  <!-- 缺的食材提示 -->
                  <view
                    class="dish-card__missing"
                    v-if="
                      !dish._manual && (dish.missingIngredients || []).length > 0
                    "
                  >
                    <image
                      class="dish-card__missing-icon"
                      src="/static/icons/icon-warning.svg"
                      mode="aspectFit"
                    ></image>
                    <text class="dish-card__missing-text"
                      >家里可能还缺：{{ dish.missingIngredients.join("、") }}</text
                    >
                  </view>
                </view>

                <!-- 空餐提示 -->
                <view
                  class="meal-card__empty"
                  v-if="!meal.dishes.length && !isManualOpen(meal.key)"
                >
                  <text class="meal-card__empty-text"
                    >这一餐还没安排，点下方加一道吧</text
                  >
                </view>

                <!-- 加一道 -->
                <view
                  class="add-dish tap-scale"
                  v-if="!isManualOpen(meal.key)"
                  @tap="openManual(meal.key, null)"
                >
                  <text class="add-dish__text">＋ 加一道</text>
                </view>
              </view>
            </view>
          </view>

          <!-- 采购清单（按分类分组 + 用量汇总） -->
          <view class="shopping animate-fade-in-up delay-2">
            <view class="shopping__head">
              <view class="shopping__title-wrap">
                <text class="shopping__title font-display">采购清单</text>
                <text class="shopping__hint"
                  >共 {{ shoppingFlat.length }} 种食材，勾掉家里有的</text
                >
              </view>
              <view class="shopping__copy tap-scale" @tap="copyShoppingList">
                <text class="shopping__copy-text">复制待买清单</text>
              </view>
            </view>
            <view
              class="shopping__group"
              v-for="group in shoppingGroups"
              :key="group.category"
            >
              <text class="shopping__group-label">{{ group.label }}</text>
              <view class="shopping__list">
                <view
                  class="shopping__item tap-scale"
                  :class="{ 'shopping__item--owned': isOwned(item.name) }"
                  v-for="item in group.items"
                  :key="item.name"
                  @tap="toggleOwned(item.name)"
                >
                  <view class="shopping__check">
                    <image
                      v-if="isOwned(item.name)"
                      class="shopping__check-icon"
                      src="/static/icons/icon-check-green.svg"
                      mode="aspectFit"
                    ></image>
                  </view>
                  <text class="shopping__name">{{ item.name }}</text>
                  <text class="shopping__count" v-if="item.amount">{{
                    item.amount
                  }}</text>
                </view>
              </view>
            </view>
          </view>

          <!-- 重新生成 -->
          <view class="plan-actions">
            <view class="plan-actions__regen tap-scale" @tap="generatePlan">
              <text class="plan-actions__regen-text">{{
                generating ? "安排中…" : "重新安排"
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
          >每餐吃什么，厨意帮你出主意</text
        >
      </view>
    </scroll-view>
    <TabBar active="plan" />
  </view>
</template>

<script>
import {
  getWeekPlan,
  generateWeekPlan,
  swapWeekPlanDish,
  setPlanManualDish,
  removePlanDish,
  searchPlanDish,
  checkFavorite,
  toggleFavorite,
} from "../../utils/request";
import {
  getDishImageUrl,
  getCardGradient,
} from "../../utils/recipe-helpers";
import { useUserStore } from "../../stores/user";
import TabBar from "../../components/TabBar.vue";

const MEAL_LABELS = { lunch: "午餐", dinner: "晚餐" };
const MEAL_KEYS = ["lunch", "dinner"];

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
      swappingKey: "", // 正在换菜的 `${meal}:${index}`
      plan: null, // 服务端计划 { weekStart, generatedBy, days: [{ date, meals: { lunch: [], dinner: [] } }], shopping }
      expandedMeals: { lunch: true, dinner: true },
      ownedMap: {}, // 食材名 -> 是否家里有
      favMap: {}, // `${recipeId}:${dishIndex}` -> 是否收藏
      // 手动指定 / 加一道
      manualTarget: null, // { meal, index } index 为 null 表示加一道
      manualText: "",
      manualSuggestions: [],
      manualSaving: false,
      manualTimer: null,
    };
  },
  computed: {
    /** 单天计划（取第一天），带今天/明天标签 */
    planDay() {
      if (!this.plan || !this.plan.days?.length) return null;
      const d = this.plan.days[0];
      const now = new Date();
      const today = this.formatDate(now);
      const tomorrow = this.formatDate(
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      );
      return {
        ...d,
        label: d.date === today ? "今天" : d.date === tomorrow ? "明天" : d.date.slice(5).replace("-", "/"),
        dateText: d.date.slice(5).replace("-", "/"),
        isToday: d.date === today,
      };
    },
    /** 午餐 / 晚餐两个区块，各自的菜数组 */
    mealSections() {
      if (!this.planDay) return [];
      return MEAL_KEYS.map((key) => ({
        key,
        label: MEAL_LABELS[key],
        dishes: this.planDay.meals?.[key] || [],
      }));
    },
    totalDishCount() {
      return this.mealSections.reduce((n, m) => n + m.dishes.length, 0);
    },
    shoppingGroups() {
      if (this.plan?.shopping?.length) return this.plan.shopping;
      // 兜底：旧缓存无 shopping 时按名称聚合不分组
      const map = {};
      this.mealSections.forEach((meal) => {
        meal.dishes.forEach((dish) => {
          (dish?.ingredients || []).forEach((ing) => {
            const name = (ing.name || "").trim();
            if (!name) return;
            map[name] = (map[name] || 0) + 1;
          });
        });
      });
      const items = Object.entries(map).map(([name, count]) => ({
        name,
        amount: count > 1 ? `×${count}` : "",
      }));
      return items.length ? [{ category: "other", label: "食材", items }] : [];
    },
    shoppingFlat() {
      return this.shoppingGroups.reduce((acc, g) => acc.concat(g.items), []);
    },
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    const menuBtn = uni.getMenuButtonBoundingClientRect();
    this.navBarHeight = (menuBtn.top - this.statusBarHeight) * 2 + menuBtn.height;
  },
  onShow() {
    if (!this.userStore.isLoggedIn) return;
    this.loadOwned();
    this.loadPlan();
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
    /** 计划是否有效：当天或前一晚生成的明天计划（与后端同口径） */
    isPlanValid(plan) {
      if (!plan?.weekStart || !(plan.days || []).length) return false;
      const now = new Date();
      const today = this.formatDate(now);
      const tomorrow = this.formatDate(
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
      );
      return plan.weekStart === today || plan.weekStart === tomorrow;
    },
    // ===== 数据加载 =====
    async loadPlan() {
      try {
        const res = await getWeekPlan();
        if (res.data) {
          this.plan = res.data;
          uni.setStorageSync("weekPlan", res.data); // 本地缓存供离线降级
        } else {
          uni.removeStorageSync("weekPlan");
          this.plan = null;
        }
      } catch (e) {
        // 网络异常降级：读本地缓存（仍在有效期内才有效）
        const raw = uni.getStorageSync("weekPlan");
        this.plan = this.isPlanValid(raw) ? raw : null;
      }
      this.refreshAllFavs();
    },
    loadOwned() {
      this.ownedMap = uni.getStorageSync("shoppingOwned") || {};
    },
    saveOwned() {
      uni.setStorageSync("shoppingOwned", this.ownedMap);
    },
    // ===== 折叠/展开 =====
    isMealExpanded(meal) {
      return this.expandedMeals[meal] !== false; // 默认展开
    },
    toggleMeal(meal) {
      this.expandedMeals = {
        ...this.expandedMeals,
        [meal]: !this.isMealExpanded(meal),
      };
    },
    // ===== 计划生成（有计划时先确认，避免误清手动加的菜） =====
    async generatePlan() {
      if (this.generating) return;
      if (this.plan) {
        const confirmed = await new Promise((resolve) => {
          uni.showModal({
            title: "重新安排",
            content: "重新生成会替换当前计划（含手动加的菜），继续吗？",
            confirmText: "重新安排",
            cancelText: "再想想",
            success: (r) => resolve(r.confirm),
            fail: () => resolve(false),
          });
        });
        if (!confirmed) return;
      }
      this.generating = true;
      try {
        const res = await generateWeekPlan();
        this.plan = res.data;
        uni.setStorageSync("weekPlan", res.data);
        this.expandedMeals = { lunch: true, dinner: true };
        this.closeManual();
        this.refreshAllFavs();
        uni.showToast({ title: "午晚餐已安排好", icon: "none" });
      } catch (err) {
        uni.showToast({ title: err.message || "计划生成失败", icon: "none" });
      } finally {
        this.generating = false;
      }
    },
    // ===== 换一道 =====
    async swapDish(meal, index) {
      const key = `${meal}:${index}`;
      if (this.swappingKey || !this.planDay) return;
      this.swappingKey = key;
      try {
        const res = await swapWeekPlanDish(this.planDay.date, meal, index);
        this.plan = res.data;
        uni.setStorageSync("weekPlan", res.data);
        this.refreshAllFavs();
      } catch (err) {
        uni.showToast({ title: err.message || "换菜失败", icon: "none" });
      } finally {
        this.swappingKey = "";
      }
    },
    // ===== 删除一道 =====
    confirmRemove(meal, index) {
      uni.showModal({
        title: "删除这道菜",
        content: "确定从计划里移除吗？",
        confirmText: "删除",
        confirmColor: "#C75146",
        success: (r) => {
          if (r.confirm) this.removeDish(meal, index);
        },
      });
    },
    async removeDish(meal, index) {
      if (!this.planDay) return;
      try {
        const res = await removePlanDish(this.planDay.date, meal, index);
        this.plan = res.data;
        uni.setStorageSync("weekPlan", res.data);
        this.refreshAllFavs();
        uni.showToast({ title: "已移除", icon: "none" });
      } catch (err) {
        uni.showToast({ title: err.message || "删除失败", icon: "none" });
      }
    },
    // ===== 手动指定 / 加一道 =====
    isManualOpen(meal) {
      return !!this.manualTarget && this.manualTarget.meal === meal;
    },
    /** index 传 null = 加一道（追加），传数字 = 指定替换该位置 */
    openManual(meal, index) {
      this.manualTarget = { meal, index };
      this.manualText = "";
      this.manualSuggestions = [];
    },
    closeManual() {
      this.manualTarget = null;
      this.manualText = "";
      this.manualSuggestions = [];
    },
    onManualInput() {
      clearTimeout(this.manualTimer);
      const q = this.manualText.trim();
      if (!q) {
        this.manualSuggestions = [];
        return;
      }
      this.manualTimer = setTimeout(async () => {
        try {
          const res = await searchPlanDish(q);
          this.manualSuggestions = res.data || [];
        } catch (e) {
          this.manualSuggestions = [];
        }
      }, 300);
    },
    pickSuggestion(s) {
      this.manualText = s.name;
      this.manualSuggestions = [];
    },
    /** 查找同名菜是否已出现在其他菜位（只提示，不拦截） */
    findDuplicate(name) {
      if (!this.manualTarget) return "";
      const norm = (s) => String(s || "").replace(/\s/g, "").toLowerCase();
      const q = norm(name);
      for (const meal of this.mealSections) {
        meal.dishes.forEach((dish, idx) => {
          if (
            this.manualTarget.meal === meal.key &&
            this.manualTarget.index === idx
          )
            return; // 跳过被替换的自己
          if (norm(dish.name) === q) {
            this._dupAt = `${meal.label}（第 ${idx + 1} 道）`;
          }
        });
      }
      const at = this._dupAt || "";
      this._dupAt = "";
      return at;
    },
    async confirmManual() {
      if (!this.manualTarget || this.manualSaving) return;
      const name = this.manualText.trim();
      if (!name) {
        uni.showToast({ title: "先输入菜名", icon: "none" });
        return;
      }
      // 重复只提示，用户确认仍可使用
      const dupAt = this.findDuplicate(name);
      if (dupAt) {
        const confirmed = await new Promise((resolve) => {
          uni.showModal({
            title: "菜名重复提醒",
            content: `「${name}」已安排在${dupAt}，仍要使用吗？`,
            confirmText: "仍要使用",
            cancelText: "再想想",
            success: (r) => resolve(r.confirm),
            fail: () => resolve(false),
          });
        });
        if (!confirmed) return;
      }
      this.manualSaving = true;
      try {
        const res = await setPlanManualDish(
          this.planDay.date,
          this.manualTarget.meal,
          name,
          this.manualTarget.index
        );
        this.plan = res.data;
        uni.setStorageSync("weekPlan", res.data);
        uni.showToast({
          title: res.matched ? "已安排进计划" : "已添加（未收录菜谱）",
          icon: "none",
        });
        this.closeManual();
        this.refreshAllFavs();
      } catch (err) {
        uni.showToast({ title: err.message || "保存失败", icon: "none" });
      } finally {
        this.manualSaving = false;
      }
    },
    // ===== 采购清单 =====
    isOwned(name) {
      return !!this.ownedMap[name];
    },
    toggleOwned(name) {
      this.ownedMap = { ...this.ownedMap, [name]: !this.ownedMap[name] };
      this.saveOwned();
    },
    copyShoppingList() {
      const toBuy = this.shoppingFlat.filter((i) => !this.isOwned(i.name));
      if (toBuy.length === 0) {
        uni.showToast({ title: "食材都齐了，开做吧", icon: "none" });
        return;
      }
      uni.setClipboardData({
        data: toBuy
          .map((i) => (i.amount ? `${i.name} ${i.amount}` : i.name))
          .join("、"),
        success() {
          uni.showToast({ title: "待买食材已复制", icon: "none" });
        },
      });
    },
    // ===== 收藏 =====
    async refreshAllFavs() {
      if (!this.plan || !this.userStore.isLoggedIn) return;
      const map = {};
      const tasks = [];
      this.mealSections.forEach((meal) => {
        meal.dishes.forEach((dish) => {
          if (!dish || dish._manual || !dish._recipeId) return;
          const key = `${dish._recipeId}:${dish._dishIndex}`;
          tasks.push(
            checkFavorite(dish._recipeId, dish._dishIndex)
              .then((res) => {
                map[key] = !!res.data?.favorited;
              })
              .catch(() => {})
          );
        });
      });
      await Promise.all(tasks);
      this.favMap = map;
    },
    async toggleMealFav(dish) {
      if (!this.userStore.isLoggedIn) {
        uni.navigateTo({ url: "/pages/login/login" });
        return;
      }
      const key = `${dish._recipeId}:${dish._dishIndex}`;
      try {
        const res = await toggleFavorite(dish._recipeId, dish._dishIndex);
        this.favMap = { ...this.favMap, [key]: res.data.favorited };
        uni.showToast({
          title: res.data.favorited ? "已收藏" : "已取消收藏",
          icon: "none",
        });
      } catch (err) {
        uni.showToast({ title: "操作失败", icon: "none" });
      }
    },
    // ===== 导航 =====
    goDetail(dish) {
      if (!dish || dish._manual) return; // 手动指定的池外菜无详情页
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
    text-align: center;
    line-height: 1.6;
    padding: 0 40rpx;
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

/* 日期横幅：今天 / 明天 动态 */
.day-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 28rpx 32rpx;
  margin-bottom: 20rpx;
  background: linear-gradient(135deg, #26261f 0%, #1a1a17 100%);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);

  &__left {
    display: flex;
    align-items: baseline;
    gap: 16rpx;
  }

  &__label {
    font-size: 44rpx;
    font-weight: var(--weight-bold);
    color: var(--color-primary);
    letter-spacing: 2rpx;

    &--tomorrow {
      color: #e8e2d0;
    }
  }

  &__date {
    font-size: var(--font-sm);
    color: rgba(232, 226, 208, 0.7);
  }

  &__count {
    font-size: var(--font-xs);
    color: rgba(232, 226, 208, 0.75);
  }
}

/* 午餐 / 晚餐两个折叠区块 */
.meal-list {
  display: flex;
  flex-direction: column;
  gap: 20rpx;
  margin-bottom: 24rpx;
}

.meal-card {
  background: var(--color-surface);
  border: 1rpx solid var(--color-border-soft);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 26rpx 28rpx;

    &-left {
      display: flex;
      align-items: center;
      gap: 16rpx;
    }
  }

  &__label {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    letter-spacing: 2rpx;

    &::before {
      content: "";
      display: inline-block;
      width: 6rpx;
      height: 24rpx;
      border-radius: 4rpx;
      background: var(--color-primary);
      margin-right: 12rpx;
      vertical-align: -2rpx;
    }
  }

  &__count {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }

  &__chevron {
    transition: transform 0.25s ease;

    &--open {
      transform: rotate(225deg);
    }
  }

  &__body {
    padding: 20rpx 28rpx 28rpx;
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    border-top: 1rpx dashed var(--color-border-soft);
  }

  &__empty {
    padding: 28rpx;
    background: var(--color-base);
    border: 1rpx dashed var(--color-border);
    border-radius: var(--radius-md);
    text-align: center;

    &-text {
      font-size: var(--font-xs);
      color: var(--color-muted);
    }
  }
}

/* 单道菜卡片 */
.dish-wrap {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
}

.dish-card {
  display: flex;
  align-items: center;
  gap: 22rpx;
  background: var(--color-base);
  border-radius: var(--radius-md);
  padding: 22rpx;
  border: 1rpx solid var(--color-border-soft);

  &__visual {
    flex-shrink: 0;
    width: 116rpx;
    height: 116rpx;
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
      font-size: 48rpx;
      font-weight: var(--weight-bold);
      color: rgba(255, 255, 255, 0.85);
    }
  }

  &__fav {
    position: absolute;
    right: -12rpx;
    bottom: -12rpx;
    z-index: 2;
    width: 56rpx;
    height: 56rpx;
    border-radius: 50%;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    box-shadow: 0 6rpx 18rpx rgba(26, 26, 23, 0.14);
    display: flex;
    align-items: center;
    justify-content: center;

    &-icon {
      width: 26rpx;
      height: 26rpx;
    }
  }

  &__manual-badge {
    position: absolute;
    left: -8rpx;
    top: -8rpx;
    z-index: 2;
    padding: 2rpx 12rpx;
    border-radius: var(--radius-full);
    background: var(--color-primary);
    box-shadow: var(--shadow-sm);

    &-text {
      font-size: 20rpx;
      color: #ffffff;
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
    font-size: 34rpx;
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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
    padding: 12rpx 20rpx;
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

/* 每道菜的操作行 */
.dish-ops {
  display: flex;
  align-items: center;
  gap: 14rpx;
  padding-left: 4rpx;

  &__btn {
    display: flex;
    align-items: center;
    gap: 6rpx;
    padding: 8rpx 22rpx;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    border-radius: var(--radius-full);

    &--danger .dish-ops__text {
      color: #c75146;
    }
  }

  &__icon {
    width: 22rpx;
    height: 22rpx;
  }

  &__text {
    font-size: var(--font-xs);
    color: var(--color-ink-soft);
  }
}

/* 加一道 */
.add-dish {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 22rpx;
  border: 1rpx dashed var(--color-primary);
  border-radius: var(--radius-md);
  background: rgba(212, 175, 55, 0.06);

  &__text {
    font-size: var(--font-sm);
    color: var(--color-primary-dark);
    font-weight: var(--weight-medium);
    letter-spacing: 2rpx;
  }
}

/* 手动输入面板 */
.manual {
  padding: 20rpx;
  background: var(--color-base);
  border: 1rpx solid var(--color-primary);
  border-radius: var(--radius-md);

  &__input {
    height: 72rpx;
    padding: 0 24rpx;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border);
    border-radius: var(--radius-full);
    font-size: var(--font-sm);
    color: var(--color-ink);
  }

  &__sugs {
    margin-top: 12rpx;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    max-height: 320rpx;
    overflow-y: auto;
  }

  &__sug {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14rpx 20rpx;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    border-radius: var(--radius-md);

    &-name {
      font-size: var(--font-sm);
      color: var(--color-ink);
      font-weight: var(--weight-medium);
    }

    &-meta {
      font-size: var(--font-xs);
      color: var(--color-muted);
    }
  }

  &__actions {
    margin-top: 16rpx;
    display: flex;
    justify-content: flex-end;
    gap: 16rpx;
  }

  &__cancel {
    padding: 12rpx 32rpx;
    border: 1rpx solid var(--color-border);
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-xs);
      color: var(--color-muted);
    }
  }

  &__confirm {
    padding: 12rpx 32rpx;
    background: var(--gradient-primary);
    border-radius: var(--radius-full);
    box-shadow: var(--shadow-primary);

    &-text {
      font-size: var(--font-xs);
      color: #ffffff;
      font-weight: var(--weight-semibold);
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

  &__group {
    margin-bottom: 20rpx;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__group-label {
    display: block;
    font-size: var(--font-xs);
    color: var(--color-muted);
    margin-bottom: 12rpx;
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
