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
        :class="{ 'detail__hero--compact': !heroImage }"
        :style="{ background: heroImage ? '' : heroColor }"
      >
        <image
          v-if="heroImage"
          class="detail__hero-img"
          :src="heroImage"
          mode="aspectFill"
        ></image>
        <view class="detail__hero-overlay"></view>
        <view class="seal seal--sm seal--gold detail__hero-seal">
          <text class="seal__text">厨意</text>
        </view>
        <text class="detail__hero-name font-display">{{
          currentDish?.name || "未知菜谱"
        }}</text>
        <view class="detail__hero-meta">
          <text class="detail__hero-meta-item"
            >{{ currentDish?.cookTime || 0 }} 分钟</text
          >
          <text class="detail__hero-meta-sep"></text>
          <text class="detail__hero-meta-item">{{
            currentDish?.difficulty || "简单"
          }}</text>
          <text class="detail__hero-meta-sep"></text>
          <text class="detail__hero-meta-item"
            >{{
              displayNutrition.calories || currentDish?.nutrition?.calories || 0
            }}
            kcal</text
          >
        </view>
      </view>

      <!-- 悬浮收藏钮（半压 hero 下缘，借鉴 pixso 的浮动爱心钮） -->
      <view class="detail-fav tap-scale" @tap="toggleFav">
        <image
          class="detail-fav__icon"
          :src="isFavorited ? icons.heartRed : icons.heartGray"
          mode="aspectFit"
        ></image>
      </view>

      <!-- 三舱分段：食材 / 步骤 / 烹饪 -->
      <view class="detail-tabs">
        <view
          class="detail-tabs__item"
          :class="{ 'detail-tabs__item--active': detailTab === 'ingredients' }"
          @tap="setTab('ingredients')"
        >
          <text class="detail-tabs__text">食材</text>
        </view>
        <view
          class="detail-tabs__item"
          :class="{ 'detail-tabs__item--active': detailTab === 'steps' }"
          @tap="setTab('steps')"
        >
          <text class="detail-tabs__text">步骤</text>
        </view>
        <view
          class="detail-tabs__item"
          :class="{ 'detail-tabs__item--active': detailTab === 'cook' }"
          @tap="setTab('cook')"
        >
          <text class="detail-tabs__text">烹饪</text>
        </view>
      </view>

      <!-- 菜系 + 适宜人群标签条 -->
      <view class="dish-tags" v-if="recipeCuisine || recipeSuitableFor.length">
        <view
          class="dish-tags__item dish-tags__item--cuisine"
          v-if="recipeCuisine"
        >
          <text class="dish-tags__text">{{ recipeCuisine }}系</text>
        </view>
        <view
          class="dish-tags__item"
          v-for="(s, i) in recipeSuitableFor"
          :key="i"
        >
          <text class="dish-tags__text">{{ s }}</text>
        </view>
      </view>

      <!-- AI 推荐理由（新字段，旧数据无此字段时隐藏） -->
      <view
        class="reason-card animate-fade-in-up"
        v-show="detailTab === 'ingredients'"
        v-if="currentDish?.reason"
      >
        <view class="reason-card__mark">
          <image
            class="reason-card__mark-icon"
            src="/static/icons/icon-sparkle-gold.svg"
            mode="aspectFit"
          ></image>
          <text class="reason-card__mark-text">厨意荐</text>
        </view>
        <text class="reason-card__text">{{ currentDish.reason }}</text>
      </view>

      <!-- 缺的食材提示（新字段，可直接去采购） -->
      <view
        class="missing-tip"
        v-show="detailTab === 'ingredients'"
        v-if="(currentDish?.missingIngredients || []).length > 0"
      >
        <image
          class="missing-tip__icon"
          src="/static/icons/icon-warning.svg"
          mode="aspectFit"
        ></image>
        <text class="missing-tip__text"
          >做这道菜，家里可能还缺：{{
            currentDish.missingIngredients.join("、")
          }}</text
        >
      </view>

      <!-- 过敏原警告 -->
      <view
        class="allergy-warning"
        v-show="detailTab === 'ingredients'"
        v-if="allergyWarnings.length > 0"
      >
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

      <!-- 食材清单（按主料/辅料分组） -->
      <view class="section" v-show="detailTab === 'ingredients'">
        <view class="section__header">
          <view class="section__header-row">
            <view>
              <text class="section-eyebrow">INGREDIENTS</text>
              <text class="section-title">食材清单</text>
            </view>
            <!-- 份数选择器（下拉） -->
            <picker :range="servingOptions" :range-key="'label'" :value="servingIndex" @change="onServingChange">
              <view class="serving-dropdown">
                <text class="serving-dropdown__text">{{ servings }}人份</text>
                <view class="serving-dropdown__arrow"></view>
              </view>
            </picker>
          </view>
        </view>

        <!-- 主料组 -->
        <view class="ingredient-group" v-if="groupedIngredients.main.length">
          <view class="ingredient-group__title">
            <view class="ingredient-group__marker"></view>
            <text class="ingredient-group__label">主料</text>
            <text class="ingredient-group__count"
              >{{ groupedIngredients.main.length }} 种</text
            >
          </view>
          <view class="ingredient-list">
            <view
              class="ingredient-item"
              v-for="(ing, index) in groupedIngredients.main"
              :key="'m' + index"
            >
              <view class="ingredient-item__left">
                <view class="ingredient-item__dot"></view>
                <text class="ingredient-item__name">{{ ing.name }}</text>
              </view>
              <text class="ingredient-item__amount">{{ scaleAmount(ing.amount) }}</text>
            </view>
          </view>
        </view>

        <!-- 辅料组 -->
        <view
          class="ingredient-group"
          v-if="groupedIngredients.auxiliary.length"
        >
          <view class="ingredient-group__title">
            <view class="ingredient-group__marker ingredient-group__marker--aux"></view>
            <text class="ingredient-group__label">调料</text>
            <text class="ingredient-group__count"
              >{{ groupedIngredients.auxiliary.length }} 种</text
            >
          </view>
          <view class="ingredient-list">
            <view
              class="ingredient-item"
              v-for="(ing, index) in groupedIngredients.auxiliary"
              :key="'a' + index"
            >
              <view class="ingredient-item__left">
                <view class="ingredient-item__dot ingredient-item__dot--aux"></view>
                <text class="ingredient-item__name">{{ ing.name }}</text>
              </view>
              <text class="ingredient-item__amount">{{ scaleAmount(ing.amount) }}</text>
            </view>
          </view>
        </view>
      </view>

      <!-- 烹饪步骤（带火候/时间/状态标签） -->
      <view class="section" v-show="detailTab === 'steps'">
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
              <text class="step-item__num-text font-num">{{ index + 1 }}</text>
            </view>
            <view class="step-item__body">
              <!-- 标签条：火候 + 时间 -->
              <view
                class="step-item__tags"
                v-if="parseStep(step).heat || parseStep(step).time"
              >
                <view
                  class="step-tag step-tag--heat"
                  v-if="parseStep(step).heat"
                  :style="{
                    background: parseStep(step).heatColor + '22',
                    color: parseStep(step).heatColor,
                  }"
                >
                  <image
                    class="step-tag__icon"
                    :src="parseStep(step).heatIcon"
                    mode="aspectFit"
                  ></image>
                  <text class="step-tag__text">{{ parseStep(step).heat }}</text>
                </view>
                <view
                  class="step-tag step-tag--time"
                  v-if="parseStep(step).time"
                >
                  <image
                    class="step-tag__icon"
                    src="/static/icons/icon-clock-blue.svg"
                    mode="aspectFit"
                  ></image>
                  <text class="step-tag__text">{{ parseStep(step).time }}</text>
                </view>
              </view>
              <text class="step-item__text">{{ step }}</text>
              <!-- 状态提示 -->
              <view class="step-item__status" v-if="parseStep(step).status">
                <image
                  class="step-item__status-icon"
                  src="/static/icons/icon-check-green.svg"
                  mode="aspectFit"
                ></image>
                <text class="step-item__status-text">{{
                  parseStep(step).status
                }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 烹饪舱：准备概览 + 开始做饭 -->
      <view class="cook-cabin" v-show="detailTab === 'cook'">
        <view class="cook-prep">
          <view class="cook-prep__row">
            <text class="cook-prep__label">共几步</text>
            <text class="cook-prep__value font-num"
              >{{ cookSummary.stepCount }} 步</text
            >
          </view>
          <view class="cook-prep__row">
            <text class="cook-prep__label">大约耗时</text>
            <text class="cook-prep__value font-num"
              >{{ cookSummary.time }} 分钟</text
            >
          </view>
          <view class="cook-prep__row" v-if="cookSummary.heats.length">
            <text class="cook-prep__label">涉及火候</text>
            <text class="cook-prep__value">{{
              cookSummary.heats.join("、")
            }}</text>
          </view>
        </view>
        <view class="cook-start-section">
          <view class="cook-start-btn tap-scale" @tap="startCookingMode">
            <image
              class="cook-start-btn__icon"
              src="/static/icons/icon-pot-white.svg"
              mode="aspectFit"
            ></image>
            <text class="cook-start-btn__text">开始做饭</text>
          </view>
          <text class="cook-start-hint"
            >进入烹饪模式，屏幕常亮 + 大字体步骤</text
          >
        </view>
      </view>

      <!-- 营养成分（基于食材库实时计算） -->
      <view class="section" v-show="detailTab === 'ingredients'">
        <view class="section__header">
          <text class="section-eyebrow">NUTRITION</text>
          <text class="section-title">营养成分</text>
        </view>
        <view class="nutrition-card">
          <view class="nutrition-card__main">
            <text class="nutrition-card__cal-num">{{
              displayNutrition.calories || 0
            }}</text>
            <text class="nutrition-card__cal-unit">kcal</text>
          </view>
          <view class="nutrition-card__bars">
            <view class="nutrition-bar">
              <text class="nutrition-bar__label">蛋白质</text>
              <view class="nutrition-bar__track">
                <view
                  class="nutrition-bar__fill"
                  :style="{
                    background: 'var(--color-primary)',
                    width: nutritionRatios.protein + '%',
                  }"
                ></view>
              </view>
              <text class="nutrition-bar__value"
                >{{ displayNutrition.protein || 0 }}g</text
              >
            </view>
            <view class="nutrition-bar">
              <text class="nutrition-bar__label">脂肪</text>
              <view class="nutrition-bar__track">
                <view
                  class="nutrition-bar__fill"
                  :style="{
                    background: 'var(--color-accent)',
                    width: nutritionRatios.fat + '%',
                  }"
                ></view>
              </view>
              <text class="nutrition-bar__value"
                >{{ displayNutrition.fat || 0 }}g</text
              >
            </view>
            <view class="nutrition-bar">
              <text class="nutrition-bar__label">碳水</text>
              <view class="nutrition-bar__track">
                <view
                  class="nutrition-bar__fill"
                  :style="{
                    background: 'var(--color-primary-light)',
                    width: nutritionRatios.carbs + '%',
                  }"
                ></view>
              </view>
              <text class="nutrition-bar__value"
                >{{ displayNutrition.carbs || 0 }}g</text
              >
            </view>
          </view>
        </view>
      </view>

      <!-- 小贴士 -->
      <view
        class="section"
        v-show="detailTab === 'ingredients'"
        v-if="currentDish.tips"
      >
        <view class="tips-card">
          <text class="tips-card__label">小贴士</text>
          <text class="tips-card__text">{{ currentDish.tips }}</text>
        </view>
      </view>

      <!-- 免责声明 -->
      <view class="disclaimer" v-show="detailTab === 'ingredients'">
        <text class="disclaimer__text"
          >本菜谱由 AI
          生成，营养数据仅供参考。如有食物过敏，请务必咨询专业医生。</text
        >
      </view>

      <!-- 底部操作栏（收藏已上移为 hero 悬浮钮） -->
      <view class="action-bar safe-bottom">
        <button class="action-bar__share" open-type="share">
          <text class="action-bar__share-text">分享菜谱</text>
        </button>
      </view>
    </template>

    <!-- 烹饪模式全屏遮罩 -->
    <view class="cook-overlay" v-if="cookingMode">
      <view class="cook-overlay__top">
        <view class="cook-overlay__close" @tap="exitCookingMode">
          <image class="cook-overlay__close-icon" src="/static/icons/icon-close-white.svg" mode="aspectFit"></image>
        </view>
        <text class="cook-overlay__dish-name">{{ currentDish?.name }}</text>
        <view class="cook-overlay__progress">
          <text class="cook-overlay__progress-text">{{ cookingStepIndex + 1 }} / {{ currentDish.steps.length }}</text>
          <view class="cook-overlay__progress-bar">
            <view class="cook-overlay__progress-fill" :style="{ width: stepProgress + '%' }"></view>
          </view>
        </view>
      </view>

      <view class="cook-overlay__body">
        <!-- 火候 + 时间标签 -->
        <view class="cook-overlay__tags" v-if="parseStep(currentCookingStepText).heat || parseStep(currentCookingStepText).time">
          <view class="cook-overlay__tag cook-overlay__tag--heat" v-if="parseStep(currentCookingStepText).heat">
            <image class="cook-overlay__tag-icon" :src="parseStep(currentCookingStepText).heatIcon" mode="aspectFit"></image>
            <text class="cook-overlay__tag-text">{{ parseStep(currentCookingStepText).heat }}</text>
          </view>
          <view class="cook-overlay__tag cook-overlay__tag--time" v-if="parseStep(currentCookingStepText).time">
            <image class="cook-overlay__tag-icon" src="/static/icons/icon-clock-white.svg" mode="aspectFit"></image>
            <text class="cook-overlay__tag-text">{{ parseStep(currentCookingStepText).time }}</text>
          </view>
        </view>

        <!-- 步骤文字 -->
        <text class="cook-overlay__step-text">{{ currentCookingStepText }}</text>

        <!-- 状态提示 -->
        <view class="cook-overlay__status" v-if="parseStep(currentCookingStepText).status">
          <image class="cook-overlay__status-icon" src="/static/icons/icon-check-white.svg" mode="aspectFit"></image>
          <text class="cook-overlay__status-text">{{ parseStep(currentCookingStepText).status }}</text>
        </view>

        <!-- 计时器 -->
        <view class="cook-overlay__timer" v-if="currentStepTimerTotal > 0">
          <text class="cook-overlay__timer-label">倒计时</text>
          <text class="cook-overlay__timer-value font-num" :class="{ 'cook-overlay__timer-value--warn': timerSeconds <= 30 && timerSeconds > 0, 'cook-overlay__timer-value--done': timerSeconds === 0 }">{{ formatTimer(timerSeconds) }}</text>
          <view class="cook-overlay__timer-controls">
            <view class="cook-overlay__timer-btn" @tap="toggleTimer">
              <text class="cook-overlay__timer-btn-text">{{ timerRunning ? '暂停' : (timerSeconds === 0 ? '开始' : '继续') }}</text>
            </view>
            <view class="cook-overlay__timer-btn cook-overlay__timer-btn--reset" @tap="resetTimer" v-if="timerRunning || timerSeconds < currentStepTimerTotal">
              <text class="cook-overlay__timer-btn-text">重置</text>
            </view>
          </view>
        </view>
      </view>

      <view class="cook-overlay__bottom">
        <view class="cook-overlay__nav" :class="{ 'cook-overlay__nav--disabled': cookingStepIndex === 0 }" @tap="prevCookingStep">
          <text class="cook-overlay__nav-text">上一步</text>
        </view>
        <view class="cook-overlay__check" :class="{ 'cook-overlay__check--done': isCurrentStepCompleted }" @tap="toggleStepComplete">
          <text class="cook-overlay__check-text">{{ isCurrentStepCompleted ? '已完成' : '完成此步' }}</text>
        </view>
        <view class="cook-overlay__nav" :class="{ 'cook-overlay__nav--disabled': cookingStepIndex === currentDish.steps.length - 1 }" @tap="nextCookingStep">
          <text class="cook-overlay__nav-text">{{ cookingStepIndex === currentDish.steps.length - 1 ? '完成' : '下一步' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import {
  getRecipeDetail,
  toggleFavorite,
  checkFavorite,
} from "../../utils/request";
import { useUserStore } from "../../stores/user";
import {
  RECIPE_IMAGES,
  getApiOrigin,
  groupIngredients,
  parseStepTags,
} from "../../utils/recipe-helpers";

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
      detailTab: "ingredients", // 三舱分段：ingredients 食材 / steps 步骤 / cook 烹饪
      servings: 2, // 当前显示份数
      baseServings: 2, // 菜谱生成时的基准份数（scaleAmount 的缩放基数）
      servingOptions: [
        { label: '1人份', value: 1 },
        { label: '2人份', value: 2 },
        { label: '3人份', value: 3 },
        { label: '4人份', value: 4 }
      ],
      icons: {
        warning: "/static/icons/icon-warning.svg",
        heartRed: "/static/icons/icon-heart-red.svg",
        heartGray: "/static/icons/icon-heart-gray.svg",
      },
      // 烹饪模式
      cookingMode: false,
      cookingStepIndex: 0,
      completedSteps: {}, // { stepIndex: true }
      timerSeconds: 0,
      timerInterval: null,
      timerRunning: false,
      currentStepTimerTotal: 0,
    };
  },
  computed: {
    // servings 对应的 picker index
    servingIndex() {
      return this.servings - 1;
    },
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
    // 直接使用存储的营养值（生成时已预计算）
    displayNutrition() {
      return this.currentDish?.nutrition || {};
    },
    // 按 P×4 + F×9 + C×4 计算三大营养素热量占比（用于进度条宽度）
    nutritionRatios() {
      const n = this.displayNutrition;
      const p = Number(n.protein) || 0;
      const f = Number(n.fat) || 0;
      const c = Number(n.carbs) || 0;
      const total = p * 4 + f * 9 + c * 4;
      if (total <= 0) return { protein: 0, fat: 0, carbs: 0 };
      return {
        protein: Math.round(((p * 4) / total) * 100),
        fat: Math.round(((f * 9) / total) * 100),
        carbs: Math.round(((c * 4) / total) * 100),
      };
    },
    // 菜系（如"家常"、"川菜"）- 跟随当前切换的菜
    recipeCuisine() {
      return this.currentDish?.cuisine || "";
    },
    // 适宜人群数组（如["减脂人群","高蛋白需求"]）- 跟随当前切换的菜
    recipeSuitableFor() {
      const v = this.currentDish?.suitableFor;
      if (Array.isArray(v)) return v;
      if (typeof v === "string" && v) return [v];
      return [];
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
      if (this.recipe?.coverImage) {
        const url = this.recipe.coverImage;
        return url.startsWith('http') ? url : getApiOrigin() + url;
      }
      // 其次使用本地硬编码映射（兼容旧数据）
      const dishName = this.currentDish?.name || this.firstDish?.name || "";
      return RECIPE_IMAGES[dishName] || "";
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
    // 食材按主料/辅料分组
    groupedIngredients() {
      return groupIngredients(this.currentDish?.ingredients || []);
    },
    // 烹饪模式相关
    currentCookingStepText() {
      return this.currentDish?.steps?.[this.cookingStepIndex] || '';
    },
    stepProgress() {
      const total = this.currentDish?.steps?.length || 1;
      return Math.round(((this.cookingStepIndex + 1) / total) * 100);
    },
    isCurrentStepCompleted() {
      return !!this.completedSteps[this.cookingStepIndex];
    },
    // 烹饪舱概览：步数 / 耗时 / 涉及火候
    cookSummary() {
      const steps = this.currentDish?.steps || [];
      const heats = [];
      steps.forEach((s) => {
        const t = parseStepTags(s);
        if (t.heat && !heats.includes(t.heat)) heats.push(t.heat);
      });
      return {
        stepCount: steps.length,
        time: this.currentDish?.cookTime || 0,
        heats,
      };
    },
  },
  watch: {},
  onLoad(options) {
    if (options.id) {
      // 支持 dishIndex 参数，直达指定菜品
      this._pendingDishIndex = parseInt(options.dishIndex) || 0;
      this.fetchDetail(options.id);
    }
  },
  onUnload() {
    this.stopTimer();
    if (this.cookingMode) {
      uni.setKeepScreenOn({ keepScreenOn: false });
    }
  },
  methods: {
    // 解析步骤标签（火候/时间/状态）
    parseStep(text) {
      return parseStepTags(text);
    },
    // 切换三舱分段
    setTab(tab) {
      this.detailTab = tab;
    },
    // 份量下拉选择
    onServingChange(e) {
      this.servings = this.servingOptions[e.detail.value].value;
    },
    async fetchDetail(id) {
      this.loading = true;
      try {
        const res = await getRecipeDetail(id);
        this.recipe = res.data;
        // 食材用量是按生成时的份数写的：以该份数为基准（baseServings），
        // 避免把 3 人份菜谱的用量当作 2 人份来缩放
        const generatedServings = Number(this.recipe?.generationMeta?.servings);
        this.baseServings = [1, 2, 3, 4].includes(generatedServings)
          ? generatedServings
          : 2;
        this.servings = this.baseServings;

        // 设置指定的 dishIndex
        if (this._pendingDishIndex > 0) {
          const maxIndex = (this.recipe?.content?.dishes?.length || 1) - 1;
          this.activeDishIndex = Math.min(this._pendingDishIndex, maxIndex);
          this._pendingDishIndex = 0;
        }

        // 检查收藏状态（精确到当前查看的这道菜）
        if (this.userStore.isLoggedIn) {
          try {
            const favRes = await checkFavorite(id, this.activeDishIndex);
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
        const res = await toggleFavorite(this.recipe._id, this.activeDishIndex);
        this.isFavorited = res.data.favorited;
        uni.showToast({
          title: this.isFavorited ? "已收藏" : "已取消收藏",
          icon: "none",
        });
      } catch (err) {
        uni.showToast({ title: "操作失败", icon: "none" });
      }
    },
    // 食材用量按份数缩放（以生成时的基准份数为基数）
    scaleAmount(amount) {
      if (!amount || this.servings === this.baseServings) return amount;
      const ratio = this.servings / this.baseServings;
      const match = amount.match(/(\d+\.?\d*)\s*(g|ml|个|根|片|块|条|勺|汤匙|粒|瓣|颗)?/);
      if (match) {
        const num = parseFloat(match[1]);
        const unit = match[2] || '';
        const scaled = Math.round(num * ratio * 10) / 10;
        return scaled + (unit ? unit : '');
      }
      return amount;
    },
    onShareAppMessage() {
      return {
        title: `${this.currentDish?.name || "菜谱"} - 厨意AI菜谱`,
        path: `/pages/recipe/detail?id=${this.recipe?._id}`,
      };
    },
    // ========== 烹饪模式 ==========
    startCookingMode() {
      this.cookingMode = true;
      this.cookingStepIndex = 0;
      this.completedSteps = {};
      // 保持屏幕常亮
      uni.setKeepScreenOn({ keepScreenOn: true });
      // 检测第一步是否含时间，自动启动计时器
      this.checkAndStartTimer();
    },
    exitCookingMode() {
      this.cookingMode = false;
      this.stopTimer();
      // 恢复正常屏幕亮度
      uni.setKeepScreenOn({ keepScreenOn: false });
    },
    nextCookingStep() {
      const total = this.currentDish?.steps?.length || 0;
      if (this.cookingStepIndex < total - 1) {
        this.cookingStepIndex++;
        this.checkAndStartTimer();
      } else {
        // 最后一步，退出烹饪模式
        this.exitCookingMode();
        uni.showToast({ title: '烹饪完成！', icon: 'none' });
      }
    },
    prevCookingStep() {
      if (this.cookingStepIndex > 0) {
        this.stopTimer();
        this.cookingStepIndex--;
        this.checkAndStartTimer();
      }
    },
    toggleStepComplete() {
      const idx = this.cookingStepIndex;
      if (this.completedSteps[idx]) {
        delete this.completedSteps[idx];
      } else {
        this.completedSteps[idx] = true;
        // 自动进入下一步
        const total = this.currentDish?.steps?.length || 0;
        if (idx < total - 1) {
          setTimeout(() => this.nextCookingStep(), 500);
        }
      }
    },
    // 从步骤文本中提取时间（秒）
    extractTimerSeconds(text) {
      if (!text) return 0;
      const match = text.match(/(\d+)\s*分钟/);
      if (match) return parseInt(match[1]) * 60;
      const secMatch = text.match(/(\d+)\s*秒/);
      if (secMatch) return parseInt(secMatch[1]);
      return 0;
    },
    checkAndStartTimer() {
      this.stopTimer();
      const text = this.currentCookingStepText;
      const seconds = this.extractTimerSeconds(text);
      if (seconds > 0) {
        this.currentStepTimerTotal = seconds;
        this.timerSeconds = seconds;
        this.timerRunning = false;
      } else {
        this.currentStepTimerTotal = 0;
        this.timerSeconds = 0;
      }
    },
    toggleTimer() {
      if (this.timerSeconds === 0 && !this.timerRunning) {
        // 重置状态，重新开始
        this.timerSeconds = this.currentStepTimerTotal;
      }
      if (this.timerRunning) {
        this.stopTimer();
      } else {
        this.startTimer();
      }
    },
    startTimer() {
      this.timerRunning = true;
      this.timerInterval = setInterval(() => {
        if (this.timerSeconds > 0) {
          this.timerSeconds--;
          if (this.timerSeconds === 0) {
            this.stopTimer();
            // 震动提醒
            uni.vibrateShort({ type: 'heavy' });
            uni.showToast({ title: '时间到！', icon: 'none' });
          }
        }
      }, 1000);
    },
    stopTimer() {
      this.timerRunning = false;
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
    },
    resetTimer() {
      this.stopTimer();
      this.timerSeconds = this.currentStepTimerTotal;
    },
    formatTimer(seconds) {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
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

  &--compact {
    height: 260rpx;
    border-radius: 0 0 32rpx 32rpx;
  }

  &-seal {
    position: absolute;
    top: 28rpx;
    right: 28rpx;
    z-index: 3;
    transform: rotate(6deg);
  }
}

/* 菜系 + 适宜人群标签条 */
.dish-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  padding: 20rpx 32rpx 0;

  &__item {
    padding: 8rpx 24rpx;
    border-radius: var(--radius-full);
    background: var(--color-accent-soft);
    border: 2rpx solid transparent;

    &--cuisine {
      background: var(--color-primary-soft);
      border-color: rgba(212, 175, 55, 0.3);
    }
  }

  &__text {
    font-size: 22rpx;
    color: var(--color-accent);
    font-weight: var(--weight-medium);
  }

  &__item--cuisine &__text {
    color: var(--color-primary);
  }
}

/* 悬浮收藏钮：半压 hero 下缘 */
.detail-fav {
  position: relative;
  z-index: 6;
  width: 88rpx;
  height: 88rpx;
  margin-top: -44rpx;
  margin-left: 40rpx;
  border-radius: 50%;
  background: var(--color-surface);
  border: 1rpx solid var(--color-border-soft);
  box-shadow: 0 8rpx 24rpx rgba(26, 26, 23, 0.12);
  display: flex;
  align-items: center;
  justify-content: center;

  &__icon {
    width: 40rpx;
    height: 40rpx;
  }
}

/* 三舱分段胶囊 */
.detail-tabs {
  display: flex;
  gap: 8rpx;
  margin: 24rpx 32rpx 8rpx;
  padding: 8rpx;
  background: rgba(45, 42, 32, 0.05);
  border-radius: var(--radius-full);

  &__item {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 18rpx 0;
    border-radius: var(--radius-full);
    transition: all 0.25s ease;

    &--active {
      background: var(--gradient-primary);
      box-shadow: 0 6rpx 16rpx rgba(212, 175, 55, 0.3);

      .detail-tabs__text {
        color: #ffffff;
        font-weight: var(--weight-semibold);
      }
    }
  }

  &__text {
    font-size: var(--font-sm);
    color: var(--color-muted);
    letter-spacing: 4rpx;
  }
}

/* 烹饪舱 */
.cook-cabin {
  padding: 16rpx 0 0;
}

.cook-prep {
  margin: 0 32rpx 32rpx;
  background: var(--color-surface);
  border: 1rpx solid var(--color-border-soft);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  padding: 8rpx 28rpx;

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 0;
    border-bottom: 1rpx solid var(--color-border-soft);

    &:last-child {
      border-bottom: none;
    }
  }

  &__label {
    font-size: var(--font-sm);
    color: var(--color-muted);
    letter-spacing: 2rpx;
  }

  &__value {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }
}

/* AI 推荐理由卡 */
.reason-card {
  display: flex;
  align-items: flex-start;
  gap: 16rpx;
  margin: 24rpx 32rpx 0;
  padding: 24rpx;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.1) 0%, rgba(212, 175, 55, 0.04) 100%);
  border: 1rpx solid rgba(212, 175, 55, 0.3);
  border-radius: var(--radius-md);

  &__mark {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6rpx;
    padding-top: 2rpx;

    &-icon {
      width: 28rpx;
      height: 28rpx;
    }

    &-text {
      font-size: 20rpx;
      color: var(--color-primary-dark);
      letter-spacing: 2rpx;
      font-weight: var(--weight-medium);
    }
  }

  &__text {
    flex: 1;
    font-size: var(--font-sm);
    color: var(--color-primary-dark);
    line-height: 1.7;
  }
}

/* 缺的食材提示 */
.missing-tip {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin: 20rpx 32rpx 0;
  padding: 18rpx 22rpx;
  background: rgba(212, 175, 55, 0.12);
  border: 1rpx solid rgba(212, 175, 55, 0.35);
  border-radius: var(--radius-md);

  &__icon {
    width: 28rpx;
    height: 28rpx;
    flex-shrink: 0;
  }

  &__text {
    flex: 1;
    font-size: var(--font-xs);
    color: var(--color-primary-dark);
    line-height: 1.6;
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
  margin-top: 32rpx;

  &__header {
    margin-bottom: 24rpx;
    display: flex;
    flex-direction: column;
    gap: 4rpx;

    &-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
  }
}

/* 份数下拉选择器 */
.serving-dropdown {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 12rpx 24rpx;
  background: var(--color-surface);
  border-radius: var(--radius-full);
  border: 2rpx solid var(--color-border);

  &__text {
    font-size: var(--font-sm);
    color: var(--color-ink);
    font-weight: var(--weight-medium);
    white-space: nowrap;
  }

  &__arrow {
    width: 0;
    height: 0;
    border-left: 8rpx solid transparent;
    border-right: 8rpx solid transparent;
    border-top: 10rpx solid var(--color-ink-soft);
    margin-top: 4rpx;
  }
}

/* 食材清单 */
.ingredient-group {
  margin-bottom: 24rpx;

  &:last-child {
    margin-bottom: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 12rpx;
    margin-bottom: 16rpx;
    padding: 0 4rpx;
  }

  &__marker {
    width: 6rpx;
    height: 26rpx;
    border-radius: 3rpx;
    background: var(--color-primary);

    &--aux {
      background: var(--color-accent);
    }
  }

  &__label {
    font-size: var(--font-sm);
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
  }

  &__count {
    font-size: var(--font-xs);
    color: var(--color-muted);
    margin-left: auto;
  }
}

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

  &__left {
    display: flex;
    align-items: center;
    gap: 16rpx;
    flex: 1;
    min-width: 0;
  }

  &__dot {
    width: 10rpx;
    height: 10rpx;
    border-radius: 50%;
    background: var(--color-primary);
    flex-shrink: 0;

    &--aux {
      background: var(--color-accent);
    }
  }

  &__name {
    font-size: var(--font-base);
    color: var(--color-ink);
    font-weight: var(--weight-medium);
    flex: 1;
    min-width: 0;
  }

  &__amount {
    font-size: var(--font-sm);
    color: var(--color-primary);
    background: var(--color-primary-soft);
    padding: 6rpx 18rpx;
    border-radius: var(--radius-full);
    font-weight: var(--weight-medium);
    flex-shrink: 0;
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
    background: linear-gradient(135deg, #d4af37 0%, #e8c84e 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4rpx 16rpx rgba(212, 175, 55, 0.3);

    &-text {
      font-size: var(--font-sm);
      font-weight: var(--weight-bold);
      color: #ffffff;
    }
  }

  &__body {
    flex: 1;
    padding-top: 4rpx;
    display: flex;
    flex-direction: column;
    gap: 12rpx;
  }

  &__tags {
    display: flex;
    gap: 12rpx;
    flex-wrap: wrap;
  }

  &__text {
    font-size: var(--font-base);
    color: var(--color-ink-soft);
    line-height: 1.7;
  }

  &__status {
    display: inline-flex;
    align-items: center;
    gap: 8rpx;
    align-self: flex-start;
    padding: 6rpx 16rpx;
    background: rgba(76, 175, 80, 0.1);
    border-radius: var(--radius-full);
    border: 1rpx solid rgba(76, 175, 80, 0.25);
  }

  &__status-icon {
    width: 20rpx;
    height: 20rpx;
  }

  &__status-text {
    font-size: var(--font-xs);
    color: #4caf50;
    font-weight: var(--weight-medium);
  }
}

/* 步骤标签（火候/时间） */
.step-tag {
  display: inline-flex;
  align-items: center;
  gap: 6rpx;
  padding: 6rpx 16rpx;
  border-radius: var(--radius-full);
  background: var(--color-surface-alt);

  &__icon {
    width: 22rpx;
    height: 22rpx;
  }

  &__text {
    font-size: var(--font-xs);
    font-weight: var(--weight-semibold);
  }

  &--time {
    background: rgba(33, 150, 243, 0.12);

    .step-tag__text {
      color: #2196f3;
    }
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

/* ========== 开始做饭按钮 ========== */
.cook-start-section {
  padding: 0 32rpx;
  margin-bottom: 48rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;
}

.cook-start-btn {
  width: 100%;
  height: 104rpx;
  background: linear-gradient(135deg, #2d2d2d 0%, #3d3520 50%, #5a4a1e 100%);
  border-radius: var(--radius-xl);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  box-shadow: 0 8rpx 32rpx rgba(45, 42, 32, 0.2);

  &__icon {
    width: 44rpx;
    height: 44rpx;
  }

  &__text {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: #FFFFFF;
    letter-spacing: 4rpx;
  }
}

.cook-start-hint {
  font-size: var(--font-xs);
  color: var(--color-muted);
}

/* ========== 烹饪模式全屏遮罩 ========== */
.cook-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  background: #1a1a17;
  display: flex;
  flex-direction: column;
  padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom);

  &__top {
    padding: 24rpx 32rpx;
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    border-bottom: 1rpx solid rgba(255, 255, 255, 0.08);
  }

  &__close {
    width: 64rpx;
    height: 64rpx;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__close-icon {
    width: 40rpx;
    height: 40rpx;
    opacity: 0.7;
  }

  &__dish-name {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: #FFFFFF;
    letter-spacing: 2rpx;
  }

  &__progress {
    display: flex;
    align-items: center;
    gap: 16rpx;
  }

  &__progress-text {
    font-size: var(--font-sm);
    color: rgba(255, 255, 255, 0.5);
    flex-shrink: 0;
  }

  &__progress-bar {
    flex: 1;
    height: 6rpx;
    background: rgba(255, 255, 255, 0.1);
    border-radius: var(--radius-full);
    overflow: hidden;
  }

  &__progress-fill {
    height: 100%;
    background: var(--color-primary);
    border-radius: var(--radius-full);
    transition: width 0.3s ease;
  }

  &__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 48rpx 48rpx;
    gap: 32rpx;
  }

  &__tags {
    display: flex;
    gap: 16rpx;
    margin-bottom: 8rpx;
  }

  &__tag {
    display: flex;
    align-items: center;
    gap: 10rpx;
    padding: 8rpx 24rpx;
    border-radius: var(--radius-full);

    &--heat {
      background: rgba(229, 77, 60, 0.15);
    }

    &--time {
      background: rgba(33, 150, 243, 0.15);
    }

    &-icon {
      width: 26rpx;
      height: 26rpx;
    }

    .cook-overlay__tag-text {
      font-size: var(--font-sm);
      color: rgba(255, 255, 255, 0.8);
      font-weight: var(--weight-medium);
    }
  }

  &__step-text {
    font-size: 44rpx;
    font-weight: var(--weight-semibold);
    color: #FFFFFF;
    line-height: 1.6;
    text-align: center;
    letter-spacing: 2rpx;
  }

  &__status {
    display: flex;
    align-items: center;
    gap: 10rpx;
    padding: 12rpx 28rpx;
    background: rgba(76, 175, 80, 0.15);
    border-radius: var(--radius-full);
    border: 1rpx solid rgba(76, 175, 80, 0.3);

    &-icon {
      width: 26rpx;
      height: 26rpx;
    }
  }

  &__status-text {
    font-size: var(--font-base);
    color: #4caf50;
    font-weight: var(--weight-medium);
  }

  &__timer {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16rpx;
    margin-top: 16rpx;
  }

  &__timer-label {
    font-size: var(--font-sm);
    color: rgba(255, 255, 255, 0.5);
    letter-spacing: 2rpx;
  }

  &__timer-value {
    font-size: 96rpx;
    font-weight: 700;
    color: #FFFFFF;
    letter-spacing: 8rpx;
    font-variant-numeric: tabular-nums;

    &--warn {
      color: #F08A24;
    }

    &--done {
      color: #E54D3C;
      animation: timerPulse 0.6s ease-in-out infinite;
    }
  }

  &__timer-controls {
    display: flex;
    gap: 20rpx;
  }

  &__timer-btn {
    padding: 16rpx 48rpx;
    background: var(--color-primary);
    border-radius: var(--radius-full);

    &--reset {
      background: rgba(255, 255, 255, 0.12);
    }

    .cook-overlay__timer-btn-text {
      font-size: var(--font-base);
      color: #FFFFFF;
      font-weight: var(--weight-semibold);
    }

    &--reset .cook-overlay__timer-btn-text {
      color: rgba(255, 255, 255, 0.7);
    }
  }

  &__bottom {
    padding: 24rpx 32rpx;
    display: flex;
    align-items: center;
    gap: 20rpx;
    border-top: 1rpx solid rgba(255, 255, 255, 0.08);
  }

  &__nav {
    flex: 1;
    height: 96rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.08);
    border-radius: var(--radius-full);

    &--disabled {
      opacity: 0.3;
      pointer-events: none;
    }

    .cook-overlay__nav-text {
      font-size: var(--font-base);
      color: rgba(255, 255, 255, 0.7);
      font-weight: var(--weight-medium);
    }
  }

  &__check {
    flex: 1.2;
    height: 96rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-primary);
    border-radius: var(--radius-full);
    transition: all 0.3s ease;

    &--done {
      background: #4caf50;
    }

    .cook-overlay__check-text {
      font-size: var(--font-base);
      color: #FFFFFF;
      font-weight: var(--weight-semibold);
    }
  }
}

@keyframes timerPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
</style>
