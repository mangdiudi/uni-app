<template>
  <view class="camera-page">
    <view class="camera-page__header" :style="{ paddingTop: statusBarHeight + 'px' }">
      <view class="camera-page__back" @tap="goBack">
        <image class="camera-page__back-icon" src="/static/icons/icon-back.svg" mode="aspectFit"></image>
      </view>
      <text class="camera-page__title">{{ stepTitle }}</text>
    </view>

    <!-- 步骤 1: 拍照/选择 -->
    <view class="camera-page__body" v-if="step === 'capture'">
      <view class="capture-zone tap-scale" @tap="chooseImage">
        <image class="capture-zone__bg" src="/static/images/ingredients.jpg" mode="aspectFill"></image>
        <view class="capture-zone__overlay"></view>
        <view class="capture-zone__inner">
          <view class="capture-zone__icon-wrap">
            <image class="capture-zone__icon" :src="icons.cameraGreen" mode="aspectFit"></image>
          </view>
          <text class="capture-zone__title">拍照或选择图片</text>
          <text class="capture-zone__desc">拍下冰箱里的食材，AI 自动识别</text>
        </view>
      </view>

      <view class="capture-tips">
        <text class="capture-tips__title">拍摄建议</text>
        <view class="capture-tips__item">
          <image class="capture-tips__icon" src="/static/icons/icon-light.svg" mode="aspectFit"></image>
          <text class="capture-tips__text">光线充足，食材清晰可见</text>
        </view>
        <view class="capture-tips__item">
          <image class="capture-tips__icon" src="/static/icons/icon-frame.svg" mode="aspectFit"></image>
          <text class="capture-tips__text">尽量将所有食材放入画面</text>
        </view>
        <view class="capture-tips__item">
          <image class="capture-tips__icon" src="/static/icons/icon-box.svg" mode="aspectFit"></image>
          <text class="capture-tips__text">避免包装袋遮挡</text>
        </view>
      </view>

      <view class="manual-entry tap-scale" @tap="goManual">
        <text class="manual-entry__text">不拍照也行，</text>
        <text class="manual-entry__link">直接报菜名生成</text>
      </view>
    </view>

    <!-- 步骤 2: 识别中 -->
    <view class="camera-page__body" v-if="step === 'loading'">
      <view class="loading-zone">
        <view class="loading-zone__visual">
          <image v-if="imagePath" :src="imagePath" class="loading-zone__img" mode="aspectFill"></image>
          <view class="loading-zone__overlay">
            <view class="loading-zone__scan"></view>
          </view>
        </view>
        <text class="loading-zone__title">AI 正在识别食材...</text>
        <text class="loading-zone__desc">请稍候，马上就好</text>
      </view>
    </view>

    <!-- 步骤 3: 确认食材 -->
    <view class="camera-page__body camera-page__body--confirm" v-if="step === 'confirm'">
      <!-- 意图模式横幅（说想法跳转） / 成功横幅（拍照识别） / 手动模式横幅（报菜名） -->
      <view class="confirm-banner confirm-banner--intent" v-if="intentMode">
        <view class="confirm-banner__icon-wrap">
          <image class="confirm-banner__icon" src="/static/icons/icon-sparkle-gold.svg" mode="aspectFit"></image>
        </view>
        <view class="confirm-banner__text">
          <text class="confirm-banner__title">你的想法</text>
          <input class="confirm-banner__intent-input" v-model="intentText" placeholder="想吃啥感觉？如：油炸的、清淡来点汤" />
        </view>
      </view>
      <view class="confirm-banner" v-else-if="imagePath">
        <view class="confirm-banner__icon-wrap">
          <image class="confirm-banner__icon" src="/static/icons/icon-check-green.svg" mode="aspectFit"></image>
        </view>
        <view class="confirm-banner__text">
          <text class="confirm-banner__title">识别成功</text>
          <text class="confirm-banner__desc">发现 {{ ingredients.length }} 种食材，确认后生成菜谱</text>
        </view>
      </view>
      <view class="confirm-banner confirm-banner--manual" v-else>
        <view class="confirm-banner__icon-wrap">
          <image class="confirm-banner__icon" src="/static/icons/icon-sparkle-gold.svg" mode="aspectFit"></image>
        </view>
        <view class="confirm-banner__text">
          <text class="confirm-banner__title">报菜名</text>
          <text class="confirm-banner__desc">写下你手头有的食材，至少 1 种，推荐 3-6 种</text>
        </view>
      </view>

      <!-- 缩略图 + 重新拍照 -->
      <view class="confirm-thumb" v-if="imagePath">
        <image :src="imagePath" class="confirm-thumb__img" mode="aspectFill"></image>
        <view class="confirm-thumb__retake tap-scale" @tap="retakePhoto">
          <text class="confirm-thumb__retake-text">重新拍照</text>
        </view>
      </view>

      <!-- 食材清单卡片 -->
      <view class="confirm-card">
        <view class="confirm-card__header">
          <text class="confirm-card__title">{{ intentMode ? '补充手头食材（可选）' : '食材清单' }}</text>
          <text class="confirm-card__hint" v-if="ingredients.length > 0">点击标签可删除</text>
        </view>
        <view class="ingredient-tags" v-if="ingredients.length > 0">
          <view class="ingredient-tag" v-for="(item, index) in ingredients" :key="index" :style="{ background: getTagColor(index) }">
            <text class="ingredient-tag__text">{{ item }}</text>
            <view class="ingredient-tag__remove" @tap="removeIngredient(index)">
              <view class="ingredient-tag__x"></view>
            </view>
          </view>
        </view>
        <view class="confirm-empty" v-else>
          <text class="confirm-empty__text">{{ intentMode ? '不补充也行，AI 按你的想法自由设计' : '暂无食材，请手动添加' }}</text>
        </view>
        <view class="add-ingredient">
          <input class="add-ingredient__input" v-model="newIngredient" placeholder="补充遗漏的食材..." confirm-type="done" @confirm="addIngredient" />
          <view class="add-ingredient__btn tap-scale" @tap="addIngredient">
            <text class="add-ingredient__btn-text">添加</text>
          </view>
        </view>
      </view>

      <!-- 生成偏好：让 AI 的结果可控，而不是只根据食材猜测 -->
      <view class="generation-options">
        <view class="generation-options__header">
          <text class="generation-options__title">本次偏好</text>
          <text class="generation-options__hint">可选，会影响菜谱搭配</text>
        </view>
        <view class="generation-options__row generation-options__row--stack">
          <text class="generation-options__label">菜式</text>
          <view class="generation-options__chips">
            <view v-for="option in modeOptions" :key="option.value" class="generation-options__chip" :class="{ 'generation-options__chip--active': mode === option.value }" @tap="mode = option.value">{{ option.label }}</view>
          </view>
        </view>
        <view class="generation-options__row">
          <text class="generation-options__label">人数</text>
          <picker :range="servingOptions" :range-key="'label'" :value="servingIndex" @change="onServingChange">
            <view class="generation-options__picker">{{ servings }} 人份 ›</view>
          </picker>
        </view>
        <view class="generation-options__row generation-options__row--stack">
          <text class="generation-options__label">口味</text>
          <view class="generation-options__chips">
            <view v-for="option in preferenceOptions" :key="option" class="generation-options__chip" :class="{ 'generation-options__chip--active': preferences === option }" @tap="togglePreference(option)">{{ option }}</view>
          </view>
        </view>
        <view class="generation-options__row generation-options__row--stack">
          <text class="generation-options__label">难度</text>
          <view class="generation-options__chips">
            <view v-for="option in difficultyOptions" :key="option" class="generation-options__chip" :class="{ 'generation-options__chip--active': difficulty === option }" @tap="difficulty = option">{{ option }}</view>
          </view>
        </view>
      </view>

      <!-- 底部操作栏 -->
      <view class="confirm-bar">
        <view class="confirm-bar__secondary tap-scale" @tap="retakePhoto" v-if="imagePath">
          <text class="confirm-bar__secondary-text">重新拍照</text>
        </view>
        <button class="confirm-bar__primary" @tap="fetchSuggestions" :disabled="suggestLoading || (!intentMode && ingredients.length === 0)">
          <text class="confirm-bar__primary-text">{{ suggestLoading ? 'AI 挑选中...' : '下一步：挑几道想吃的' }}</text>
        </button>
      </view>
    </view>

    <!-- 步骤 3.5: 选菜（两段式 Stage1） -->
    <view class="camera-page__body camera-page__body--confirm" v-if="step === 'pick'">
      <view class="pick-zone">
        <view class="pick-zone__heading">
          <text class="pick-zone__title font-display">挑几道想吃的</text>
          <text class="pick-zone__hint">选中后 AI 才生成完整菜谱；标了「池」的是库里现成菜，不扣次数</text>
        </view>
        <view class="pick-list" v-if="candidates.length > 0">
          <view class="pick-item" v-for="c in candidates" :key="c.name" :class="{ 'pick-item--active': selectedNames.includes(c.name) }" @tap="toggleCandidate(c.name)">
            <view class="pick-item__check">
              <view class="pick-item__check-dot" v-if="selectedNames.includes(c.name)"></view>
            </view>
            <view class="pick-item__body">
              <view class="pick-item__line">
                <text class="pick-item__name">{{ c.name }}</text>
                <text class="pick-item__src pick-item__src--pool" v-if="c.source === 'pool'">池·免费</text>
                <text class="pick-item__src pick-item__src--ai" v-else>AI·现做</text>
              </view>
              <text class="pick-item__reason" v-if="c.reason">{{ c.reason }}</text>
              <view class="pick-item__meta" v-if="c.dishType || c.flavor">
                <text v-if="c.dishType">{{ c.dishType }}</text><text v-if="c.flavor"> · {{ c.flavor }}</text>
              </view>
            </view>
          </view>
        </view>
        <view class="pick-empty" v-if="!suggestLoading && candidates.length === 0">
          <text class="pick-empty__text">暂无候选，可让 AI 直接生成全部</text>
        </view>
        <view class="confirm-bar">
          <button class="confirm-bar__primary" @tap="generateFromPick" :disabled="generating || selectedNames.length === 0">
            <text class="confirm-bar__primary-text">{{ generating ? 'AI 生成中...' : '生成选中（' + selectedNames.length + ' 道）' }}</text>
          </button>
        </view>
        <view class="result-zone__secondary-actions">
          <button class="result-zone__regenerate" @tap="fetchSuggestions" :disabled="suggestLoading">
            <text class="result-zone__regenerate-text">{{ suggestLoading ? '刷新中...' : '换一批候选' }}</text>
          </button>
          <button class="result-zone__change-ingredients" @tap="generateRecipe">
            <text class="result-zone__change-text">跳过选菜，AI 直接生成全部</text>
          </button>
        </view>
      </view>
    </view>

    <!-- 步骤 4: 生成结果 -->
    <view class="camera-page__body" v-if="step === 'result'">
      <view class="result-zone">
        <view class="result-zone__header">
          <view class="result-zone__heading">
            <text class="result-zone__title font-display">为你定制的菜谱</text>
            <text class="result-zone__count">{{ recipeDishes.length }} 道菜</text>
          </view>
          <view class="seal seal--sm">
            <text class="seal__text">厨意</text>
          </view>
        </view>

        <!-- 本次搭配解读（AI 新字段 menuSummary，缺失时隐藏） -->
        <view class="result-summary" v-if="menuSummary">
          <text class="result-summary__text font-display">“{{ menuSummary }}”</text>
        </view>

        <!-- 状态徽章条：缓存命中 / 健康定制 -->
        <view class="result-badges" v-if="cacheHit || hasHealthCustomization">
          <view class="result-badge" :class="cacheHit ? 'result-badge--cache' : 'result-badge--fresh'" v-if="cacheHit">
            <image class="result-badge__icon" src="/static/icons/icon-bolt-gold.svg" mode="aspectFit"></image>
            <text class="result-badge__text">秒出（缓存命中）</text>
          </view>
          <view class="result-badge result-badge--fresh" v-else>
            <image class="result-badge__icon" src="/static/icons/icon-sparkle-gold.svg" mode="aspectFit"></image>
            <text class="result-badge__text">AI 新鲜生成</text>
          </view>
          <view class="result-badge result-badge--health" v-if="hasHealthCustomization">
            <image class="result-badge__icon" src="/static/icons/icon-health-green.svg" mode="aspectFit"></image>
            <text class="result-badge__text">已根据健康档案定制</text>
          </view>
        </view>

        <view class="result-dish tap-scale animate-fade-in-up" :class="'delay-' + (index + 1)" v-for="(dish, index) in recipeDishes" :key="index" @tap="goRecipeDetail(index)">
          <view class="result-dish__visual" :style="{ background: getDishImage(dish) ? '' : getDishColor(index) }">
            <image v-if="getDishImage(dish)" class="result-dish__visual-img" :src="getDishImage(dish)" mode="aspectFill"></image>
            <text class="result-dish__num" v-if="!getDishImage(dish)">{{ index + 1 }}</text>
          </view>
          <view class="result-dish__body">
            <text class="result-dish__name">{{ dish.name }}</text>
            <text class="result-dish__reason" v-if="dish.reason">{{ dish.reason }}</text>
            <view class="result-dish__cuisine" v-if="dish.cuisine">
              <text class="result-dish__cuisine-text">{{ dish.cuisine }}系</text>
            </view>
            <view class="result-dish__meta">
              <text class="result-dish__time">{{ dish.cookTime }} 分钟</text>
              <text class="result-dish__dot"></text>
              <text class="result-dish__difficulty">{{ dish.difficulty }}</text>
              <text class="result-dish__dot"></text>
              <text class="result-dish__cal">{{ dish.nutrition?.calories || 0 }} kcal</text>
            </view>
          </view>
          <view class="chevron-right result-dish__arrow"></view>
        </view>

        <view class="result-zone__actions">
          <button class="result-zone__home-btn" @tap="goHome">
            <text class="result-zone__home-text">返回首页</text>
          </button>
        </view>
        <view class="result-zone__secondary-actions">
          <button class="result-zone__regenerate" @tap="regenerateRecipe" :disabled="generating">
            <image v-if="!generating" class="result-zone__regenerate-icon" src="/static/icons/icon-refresh.svg" mode="aspectFit"></image>
            <text class="result-zone__regenerate-text">{{ generating ? '重新生成中...' : '换一批菜谱' }}</text>
          </button>
          <button class="result-zone__change-ingredients" @tap="step = 'confirm'">
            <text class="result-zone__change-text">修改食材重新生成</text>
          </button>
        </view>
      </view>
    </view>

    <!-- 生成菜谱/挑候选 全屏遮罩 -->
    <view class="generating-overlay" v-if="generating || suggestLoading">
      <view class="generating-overlay__content">
        <view class="generating-overlay__spinner"></view>
        <text class="generating-overlay__title">{{ suggestLoading ? 'AI 正在挑选候选菜' : 'AI 正在生成菜谱' }}</text>
        <text class="generating-overlay__desc">{{ suggestLoading ? '请稍候，马上就好...' : '请稍候，正在为你定制专属菜谱...' }}</text>
      </view>
    </view>
  </view>
</template>

<script>
import { useUserStore } from '../../stores/user'
import { generateRecipe, suggestDishes, generateSelected, recognizeIngredients, getHealthProfile } from '../../utils/request'
import { getDishImageUrl, getCardGradient } from '../../utils/recipe-helpers'

export default {
  setup() {
    const userStore = useUserStore()
    return { userStore }
  },
  data() {
    return {
      statusBarHeight: 20,
      step: 'capture',
      icons: {
        cameraGreen: '/static/icons/icon-camera-green.svg'
      },
      imagePath: '',
      ingredients: [],
      newIngredient: '',
      generating: false,
      recipeData: null,
      cacheHit: false,
      healthProfile: null  // { allergies, healthConditions } 用于结果显示徽章
      ,servings: 2,
      servingOptions: [{ label: '1人份', value: 1 }, { label: '2人份', value: 2 }, { label: '3人份', value: 3 }, { label: '4人份', value: 4 }],
      mode: 'smart',
      modeOptions: [
        { value: 'smart', label: '智能搭配' },
        { value: 'quick', label: '快手单菜' },
        { value: 'soup', label: '只要汤羹' },
        { value: 'meat', label: '全是硬菜' },
        { value: 'light', label: '轻食减脂' }
      ],
      preferences: '',
      preferenceOptions: ['清淡少油', '下饭浓香', '高蛋白', '低碳水'],
      difficulty: '',
      difficultyOptions: ['简单', '中等', '复杂'],
      candidates: [],
      selectedNames: [],
      suggestLoading: false,
      intentMode: false,
      intentText: ''
    }
  },
  computed: {
    stepTitle() {
      const map = { capture: '识别食材', loading: 'AI 识别中', confirm: '确认食材', pick: '挑选菜谱', result: '为你定制的菜谱' }
      return map[this.step] || '识别食材'
    },
    recipeDishes() {
      return this.recipeData?.content?.dishes || []
    },
    // 本次搭配解读（v3 新字段，旧缓存无此字段时为空串→隐藏）
    menuSummary() {
      return this.recipeData?.content?.menuSummary || ''
    },
    selectedCandidates() {
      return this.candidates.filter(c => this.selectedNames.includes(c.name))
    },
    // 是否展示"健康定制"徽章
    hasHealthCustomization() {
      const p = this.healthProfile
      if (!p) return false
      return (p.healthConditions && p.healthConditions.length > 0) ||
             (p.allergies && p.allergies.length > 0)
    }
    ,servingIndex() {
      return this.servings - 1
    }
  },
  onLoad(options) {
    const sysInfo = uni.getSystemInfoSync()
    this.statusBarHeight = sysInfo.statusBarHeight || 20
    // 首页「报菜名」入口带参直达确认步，跳过拍照
    if (options && options.mode === 'manual') {
      this.goManual()
      // P1-3：说想法页 needAI 时预填意图作为食材
      if (options.prefill) {
        this.ingredients = [decodeURIComponent(options.prefill)]
      }
    }
    // 说想法页 intent 模式：想法作为意图驱动生成，食材可选
    if (options && options.mode === 'intent') {
      this.intentMode = true
      this.intentText = options.intent ? decodeURIComponent(options.intent) : ''
      this.step = 'confirm'
      this.imagePath = ''
      this.ingredients = []
    }
  },
  methods: {
    goBack() {
      if (this.step === 'capture' || (this.intentMode && this.step === 'confirm')) {
        uni.navigateBack()
      } else if (this.step === 'result') {
        // 结果页返回直接回首页，减少导航层级
        uni.switchTab({ url: '/pages/home/home' })
      } else {
        this.step = 'capture'
      }
    },
    chooseImage() {
      uni.chooseImage({
        count: 1,
        sourceType: ['album', 'camera'],
        success: (res) => {
          this.imagePath = res.tempFilePaths[0]
          this.step = 'loading'
          this.recognizeImage()
        }
      })
    },
    async recognizeImage() {
      try {
        const res = await recognizeIngredients(this.imagePath)
        this.ingredients = res.data.ingredients || []
        if (this.ingredients.length === 0) {
          uni.showToast({ title: '未识别到食材，请手动添加', icon: 'none' })
        }
        this.step = 'confirm'
      } catch (err) {
        console.error('食材识别失败:', err)
        uni.showToast({ title: '识别失败，请手动输入', icon: 'none' })
        this.step = 'confirm'
        this.ingredients = []
      }
    },
    removeIngredient(index) {
      this.ingredients.splice(index, 1)
    },
    onServingChange(e) {
      this.servings = this.servingOptions[e.detail.value].value
    },
    togglePreference(option) {
      this.preferences = this.preferences === option ? '' : option
    },
    addIngredient() {
      const text = this.newIngredient.trim()
      if (text && !this.ingredients.includes(text)) {
        this.ingredients.push(text)
        this.newIngredient = ''
      }
    },
    async ensureHealthProfile() {
      const checked = uni.getStorageSync('healthProfileChecked')
      if (!checked) {
        try {
          const profileRes = await getHealthProfile()
          const p = profileRes.data || {}
          const isBlank = !p.height && !p.weight && !p.age &&
                          (!p.allergies || p.allergies.length === 0) &&
                          (!p.healthConditions || p.healthConditions.length === 0)
          if (isBlank) {
            uni.showToast({ title: '完善健康档案可获定制菜谱', icon: 'none', duration: 2000 })
            uni.setStorageSync('healthProfileChecked', true)
          } else {
            uni.setStorageSync('healthProfileChecked', true)
            this.healthProfile = {
              allergies: p.allergies || [],
              healthConditions: p.healthConditions || []
            }
          }
        } catch (err) {
          console.warn('获取健康档案失败，跳过检查:', err.message)
        }
      } else if (!this.healthProfile) {
        this.healthProfile = {
          allergies: uni.getStorageSync('allergies') || [],
          healthConditions: uni.getStorageSync('healthConditions') || []
        }
      }
    },
    // 两段式 Stage1：确认食材后先列候选菜名
    async fetchSuggestions() {
      if (this.ingredients.length === 0 && !this.intentMode) {
        uni.showToast({ title: '请至少添加一种食材', icon: 'none' })
        return
      }
      this.suggestLoading = true
      try {
        const res = await suggestDishes({
          ingredients: this.ingredients,
          mode: this.mode,
          preferences: this.preferences,
          intent: this.intentMode ? this.intentText : ''
        })
        this.candidates = res.data.candidates || []
        this.selectedNames = res.data.recommended || []
        this.step = 'pick'
      } catch (err) {
        uni.showToast({ title: '获取候选失败：' + err.message, icon: 'none' })
      } finally {
        this.suggestLoading = false
      }
    },
    toggleCandidate(name) {
      const i = this.selectedNames.indexOf(name)
      if (i >= 0) this.selectedNames.splice(i, 1)
      else this.selectedNames.push(name)
    },
    // 两段式 Stage2：按选定菜名生成完整菜谱
    async generateFromPick() {
      if (this.selectedNames.length === 0) return
      await this.ensureHealthProfile()
      this.generating = true
      try {
        const res = await generateSelected({
          ingredients: this.ingredients,
          selected: this.selectedCandidates.map(c => ({ name: c.name, source: c.source, poolRef: c.poolRef })),
          servings: this.servings,
          preferences: this.preferences,
          difficulty: this.difficulty,
          mode: this.mode,
          intent: this.intentMode ? this.intentText : ''
        })
        this.recipeData = res.data.recipe
        this.cacheHit = !!res.data.cacheHit
        this.step = 'result'
        if (res.data.freeCount !== undefined) {
          this.userStore.userInfo.freeCount = res.data.freeCount
          uni.setStorageSync('userInfo', JSON.stringify(this.userStore.userInfo))
        }
        if (res.data.allergenWarning && !res.data.allergenWarning.safe) {
          const warns = res.data.allergenWarning.warnings.map(w => w.dish).join('、')
          uni.showModal({ title: '过敏原提醒', content: `以下菜谱可能含有过敏原：${warns}，请注意安全`, showCancel: false })
        }
      } catch (err) {
        uni.showToast({ title: '生成失败，请重试：' + err.message, icon: 'none' })
      } finally {
        this.generating = false
      }
    },
    // 直接生成（跳过选菜，走旧 /generate）
    async generateRecipe() {
      if (this.ingredients.length === 0 && !this.intentMode) {
        uni.showToast({ title: '请至少添加一种食材', icon: 'none' })
        return
      }
      await this.ensureHealthProfile()
      this.generating = true
      try {
        const res = await generateRecipe({
          ingredients: this.ingredients,
          servings: this.servings,
          preferences: this.preferences,
          difficulty: this.difficulty,
          mode: this.mode,
          intent: this.intentMode ? this.intentText : ''
        })
        this.recipeData = res.data.recipe
        this.cacheHit = !!res.data.cacheHit
        this.step = 'result'

        if (res.data.freeCount !== undefined) {
          this.userStore.userInfo.freeCount = res.data.freeCount
          uni.setStorageSync('userInfo', JSON.stringify(this.userStore.userInfo))
        }

        if (res.data.allergenWarning && !res.data.allergenWarning.safe) {
          const warns = res.data.allergenWarning.warnings.map(w => w.dish).join('、')
          uni.showModal({
            title: '过敏原提醒',
            content: `以下菜谱可能含有过敏原：${warns}，请注意安全`,
            showCancel: false
          })
        }
      } catch (err) {
        uni.showToast({ title: '生成失败，请重试：' + err.message, icon: 'none' })
      } finally {
        this.generating = false
      }
    },
    goManual() {
      this.step = 'confirm'
      this.ingredients = []
      this.imagePath = ''
    },
    async regenerateRecipe() {
      if (this.ingredients.length === 0) return
      this.generating = true
      try {
        const res = await generateRecipe({
          ingredients: this.ingredients,
          servings: this.servings,
          preferences: this.preferences,
          difficulty: this.difficulty,
          mode: this.mode,
          forceRefresh: true
        })
        this.recipeData = res.data.recipe
        this.cacheHit = !!res.data.cacheHit
        // 更新剩余次数
        if (res.data.freeCount !== undefined) {
          this.userStore.userInfo.freeCount = res.data.freeCount
          uni.setStorageSync('userInfo', JSON.stringify(this.userStore.userInfo))
        }
      } catch (err) {
        uni.showToast({ title: '重新生成失败：' + err.message, icon: 'none' })
      } finally {
        this.generating = false
      }
    },
    goHome() {
      uni.switchTab({ url: '/pages/home/home' })
    },
    retakePhoto() {
      this.step = 'capture'
      this.imagePath = ''
      this.ingredients = []
    },
    goRecipeDetail(dishIndex = 0) {
      if (this.recipeData?._id) {
        // 用 redirectTo 替换当前 camera 页，避免返回时还要多按一次
        uni.redirectTo({ url: `/pages/recipe/detail?id=${this.recipeData._id}&dishIndex=${dishIndex}` })
      }
    },
    getDishImage: getDishImageUrl,
    getDishColor(index) {
      return getCardGradient(index)
    },
    getTagColor(index) {
      const colors = [
        'var(--color-primary-soft)',
        'var(--color-accent-soft)',
        'var(--color-danger-soft)',
        '#F5F3EE',
        'var(--color-primary-bg)'
      ]
      return colors[index % colors.length]
    }
  }
}
</script>

<style lang="scss" scoped>
.camera-page {
  min-height: 100vh;
  background: var(--color-base);

  &__header {
    display: flex;
    align-items: center;
    gap: 24rpx;
    padding: 0 32rpx;
    height: 88rpx;
  }

  &__back {
    width: 64rpx;
    height: 64rpx;
    display: flex;
    align-items: center;
    justify-content: center;

    &-icon {
      width: 40rpx;
      height: 40rpx;
    }
  }

  &__title {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__body {
    padding: 32rpx;
  }
}

/* 拍照区 */
.capture-zone {
  border-radius: var(--radius-xl);
  padding: 80rpx 40rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 24rpx rgba(212, 175, 55, 0.08);
  position: relative;
  overflow: hidden;
  min-height: 480rpx;

  &__bg {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 0;
  }

  &__overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(180deg, rgba(250, 250, 247, 0.75) 0%, rgba(250, 250, 247, 0.85) 100%);
    z-index: 1;
  }

  &__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 24rpx;
    position: relative;
    z-index: 2;
  }

  &__icon-wrap {
    width: 120rpx;
    height: 120rpx;
    background: rgba(255, 255, 255, 0.85);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4rpx 20rpx rgba(212, 175, 55, 0.15);
  }

  &__icon {
    width: 64rpx;
    height: 64rpx;
  }

  &__title {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__desc {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
    text-align: center;
  }
}

.capture-tips {
  margin-top: 40rpx;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 32rpx 28rpx;
  box-shadow: 0 2rpx 16rpx rgba(26, 26, 23, 0.04);

  &__title {
    font-size: var(--font-sm);
    font-weight: var(--weight-semibold);
    color: var(--color-ink-soft);
    margin-bottom: 24rpx;
    display: block;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: 16rpx;
    margin-bottom: 16rpx;

    &:last-child {
      margin-bottom: 0;
    }
  }

  &__icon {
    width: 32rpx;
    height: 32rpx;
    flex-shrink: 0;
  }

  &__text {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }
}

.manual-entry {
  margin-top: 32rpx;
  text-align: center;
  background: var(--color-surface);
  border-radius: var(--radius-full);
  padding: 24rpx;
  box-shadow: 0 2rpx 12rpx rgba(26, 26, 23, 0.03);

  &__text {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }

  &__link {
    font-size: var(--font-sm);
    color: var(--color-primary);
    font-weight: var(--weight-semibold);
  }
}

/* 识别中 */
.loading-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 80rpx;

  &__visual {
    width: 400rpx;
    height: 400rpx;
    border-radius: var(--radius-xl);
    overflow: hidden;
    position: relative;
    background: var(--color-surface-alt);
  }

  &__img {
    width: 100%;
    height: 100%;
  }

  &__overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(45, 42, 32, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__scan {
    width: 80%;
    height: 4rpx;
    background: #FFFFFF;
    box-shadow: 0 0 20rpx rgba(255, 255, 255, 0.8);
    animation: scanMove 2s ease-in-out infinite;
  }

  &__title {
    margin-top: 48rpx;
    font-size: var(--font-md);
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
  }

  &__desc {
    margin-top: 12rpx;
    font-size: var(--font-sm);
    color: var(--color-muted);
  }
}

@keyframes scanMove {
  0%, 100% { transform: translateY(-180rpx); }
  50% { transform: translateY(180rpx); }
}

/* 确认食材 */
.camera-page__body--confirm {
  padding-bottom: 200rpx;
}

.confirm-banner {
  background: linear-gradient(135deg, #FBF6E3 0%, #FDF9EC 100%);
  border-radius: var(--radius-lg);
  padding: 32rpx 28rpx;
  display: flex;
  align-items: center;
  gap: 20rpx;
  box-shadow: 0 2rpx 16rpx rgba(212, 175, 55, 0.08);

  &__icon-wrap {
    flex-shrink: 0;
    width: 72rpx;
    height: 72rpx;
    background: rgba(255, 255, 255, 0.7);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  &__icon {
    width: 40rpx;
    height: 40rpx;
  }

  &__text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 4rpx;
  }

  &__title {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: var(--color-primary-dark);
  }

  &__desc {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
  }

  /* 手动模式（报菜名）横幅变体 */
  &--manual {
    background: linear-gradient(135deg, #F6F1E4 0%, #FBF7ED 100%);
  }

  /* 意图模式（说想法）横幅变体 */
  &--intent {
    background: linear-gradient(135deg, #F6F1E4 0%, #FBF7ED 100%);
  }

  &__intent-input {
    margin-top: 8rpx;
    height: 72rpx;
    background: rgba(255, 255, 255, 0.8);
    border: 1rpx solid var(--color-border-soft);
    border-radius: var(--radius-md);
    padding: 0 20rpx;
    font-size: var(--font-sm);
    color: var(--color-ink);
  }
}

.confirm-thumb {
  margin-top: 24rpx;
  position: relative;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: 0 4rpx 20rpx rgba(26, 26, 23, 0.06);

  &__img {
    width: 100%;
    height: 240rpx;
  }

  &__retake {
    position: absolute;
    bottom: 20rpx;
    right: 20rpx;
    background: rgba(0, 0, 0, 0.5);
    border-radius: var(--radius-full);
    padding: 12rpx 24rpx;

    &-text {
      font-size: var(--font-xs);
      color: #FFFFFF;
      font-weight: var(--weight-medium);
    }
  }
}

/* 选菜步（两段式 Stage1） */
.pick-zone {
  &__heading {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
    margin-bottom: 24rpx;
  }

  &__title {
    font-size: var(--font-xl);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__hint {
    font-size: var(--font-xs);
    color: var(--color-ink-soft);
    line-height: 1.5;
  }
}

.pick-list {
  display: flex;
  flex-direction: column;
  gap: 16rpx;
}

.pick-item {
  display: flex;
  align-items: flex-start;
  gap: 20rpx;
  padding: 24rpx;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  border: 2rpx solid transparent;
  transition: border-color 0.15s ease;

  &--active {
    border-color: var(--color-primary);
    background: var(--color-primary-bg);
  }

  &__check {
    width: 40rpx;
    height: 40rpx;
    border-radius: 50%;
    border: 2rpx solid var(--color-border, #E0DCD2);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    margin-top: 4rpx;
  }

  &__check-dot {
    width: 22rpx;
    height: 22rpx;
    border-radius: 50%;
    background: var(--color-primary);
  }

  &__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6rpx;
  }

  &__line {
    display: flex;
    align-items: center;
    gap: 12rpx;
  }

  &__name {
    font-size: var(--font-md);
    font-weight: var(--weight-semi, 600);
    color: var(--color-ink);
  }

  &__src {
    font-size: var(--font-xs);
    padding: 2rpx 12rpx;
    border-radius: 999rpx;

    &--pool {
      color: #3C7A4E;
      background: rgba(60, 122, 78, 0.12);
    }

    &--ai {
      color: var(--color-primary-dark, #A8862A);
      background: var(--color-primary-soft);
    }
  }

  &__reason {
    font-size: var(--font-xs);
    color: var(--color-ink-soft);
  }

  &__meta {
    font-size: var(--font-xs);
    color: var(--color-ink-mute, #A8A29A);
  }
}

.pick-empty {
  padding: 60rpx 0;
  text-align: center;

  &__text {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
  }
}

.confirm-card {
  margin-top: 24rpx;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 32rpx 28rpx;
  box-shadow: 0 2rpx 16rpx rgba(26, 26, 23, 0.04);

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 24rpx;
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
}

.confirm-empty {
  padding: 40rpx 0;
  text-align: center;

  &__text {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }
}

.ingredient-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 32rpx;
}

.ingredient-tag {
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 16rpx 24rpx;
  border-radius: var(--radius-full);

  &__text {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
    font-weight: var(--weight-medium);
  }

  &__remove {
    width: 28rpx;
    height: 28rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-left: 4rpx;
  }

  &__x {
    position: relative;
    width: 18rpx;
    height: 18rpx;
  }

  &__x::before,
  &__x::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    width: 100%;
    height: 3rpx;
    background: var(--color-ink-soft);
    transform: translateY(-50%);
  }

  &__x::before { transform: translateY(-50%) rotate(45deg); }
  &__x::after { transform: translateY(-50%) rotate(-45deg); }
}

.add-ingredient {
  display: flex;
  gap: 16rpx;

  &__input {
    flex: 1;
    height: 80rpx;
    background: var(--color-surface-alt);
    border-radius: var(--radius-md);
    padding: 0 28rpx;
    font-size: var(--font-base);
    color: var(--color-ink);
  }

  &__btn {
    width: 140rpx;
    height: 80rpx;
    background: var(--color-ink);
    border-radius: var(--radius-md);
    display: flex;
    align-items: center;
    justify-content: center;

    &-text {
      font-size: var(--font-sm);
      color: #FFFFFF;
      font-weight: var(--weight-medium);
    }
  }
}

.confirm-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  gap: 20rpx;
  padding: 20rpx 32rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 -4rpx 24rpx rgba(26, 26, 23, 0.06);
  z-index: 50;

  &__secondary {
    flex-shrink: 0;
    height: 96rpx;
    padding: 0 36rpx;
    background: var(--color-surface-alt);
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;

    &-text {
      font-size: var(--font-base);
      color: var(--color-ink-soft);
      font-weight: var(--weight-medium);
    }
  }

  &__primary {
    flex: 1;
    height: 96rpx;
    background: linear-gradient(135deg, #C9A227 0%, #A8862A 100%);
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    box-shadow: var(--shadow-primary);

    &::after { border: none; }

    &-text {
      color: #FFFFFF;
      font-size: var(--font-md);
      font-weight: var(--weight-semibold);
    }

    /* 显式覆盖微信原生 button[disabled] 默认白底，避免白字白底看不见 */
    &[disabled] {
      opacity: 1;
      background: #F0EDE6;
      box-shadow: none;
    }

    &[disabled] .confirm-bar__primary-text {
      color: #B5AFA3;
    }
  }
}

/* 生成结果 */
.result-zone {
  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 16rpx;
  }

  &__heading {
    display: flex;
    flex-direction: column;
    gap: 6rpx;
  }

  &__title {
    font-size: 44rpx;
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    letter-spacing: 2rpx;
  }

  &__count {
    font-size: var(--font-sm);
    color: var(--color-accent);
    font-weight: var(--weight-medium);
  }

  &__regenerate {
    width: 100%;
    height: 88rpx;
    background: var(--color-surface);
    border: 2rpx solid var(--color-primary);
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10rpx;

    &-icon {
      width: 30rpx;
      height: 30rpx;
    }

    &-text {
      font-size: var(--font-base);
      color: var(--color-primary);
      font-weight: var(--weight-semibold);
    }

    &::after { border: none; }

    &[disabled] { opacity: 0.5; }
  }

  &__actions {
    display: flex;
    gap: 20rpx;
    margin-top: 48rpx;
  }

  &__secondary-actions {
    display: flex;
    flex-direction: column;
    gap: 16rpx;
    margin-top: 20rpx;
  }

  &__change-ingredients {
    width: 100%;
    height: 80rpx;
    background: transparent;
    border: none;
    border-radius: var(--radius-full);
    &::after { border: none; }
  }

  &__change-text {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }

  &__home-btn {
    flex: 1;
    height: 88rpx;
    background: linear-gradient(135deg, #C9A227 0%, #A8862A 100%);
    border-radius: var(--radius-full);
    border: none;
    box-shadow: var(--shadow-primary);

    &::after { border: none; }
  }

  &__home-text {
    font-size: var(--font-base);
    color: #FFFFFF;
    font-weight: var(--weight-semibold);
  }
}

/* 本次搭配解读：AI 的话用衬线 + 金色引线，与数据分层 */
.result-summary {
  border-left: 6rpx solid var(--color-primary);
  background: var(--color-primary-soft);
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
  padding: 20rpx 24rpx;
  margin-bottom: 24rpx;

  &__text {
    font-size: var(--font-sm);
    color: var(--color-primary-dark);
    line-height: 1.6;
    letter-spacing: 1rpx;
  }
}

/* 状态徽章 */
.result-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-bottom: 24rpx;
}

.result-badge {
  display: flex;
  align-items: center;
  gap: 8rpx;
  padding: 8rpx 20rpx;
  border-radius: var(--radius-full);
  background: var(--color-surface);
  border: 1rpx solid var(--color-border-soft);

  &__icon {
    width: 24rpx;
    height: 24rpx;
  }

  &__text {
    font-size: var(--font-xs);
    font-weight: var(--weight-medium);
    color: var(--color-ink-soft);
  }

  &--fresh {
    background: var(--color-primary-soft);
    border-color: rgba(212, 175, 55, 0.3);
    .result-badge__text { color: var(--color-primary); }
  }

  &--cache {
    background: var(--color-surface-alt);
    .result-badge__text { color: var(--color-muted); }
  }

  &--health {
    background: rgba(76, 175, 80, 0.12);
    border-color: rgba(76, 175, 80, 0.3);
    .result-badge__text { color: #4caf50; }
  }
}

.result-dish {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 28rpx 0;
  border-bottom: 1rpx solid var(--color-border-soft);

  &:last-child { border-bottom: none; }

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
  }

  &__num {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: rgba(255, 255, 255, 0.85);
  }

  &__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8rpx;
  }

  &__name {
    font-size: var(--font-base);
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
  }

  &__reason {
    font-size: var(--font-xs);
    color: var(--color-accent);
    line-height: 1.5;
  }

  &__cuisine {
    align-self: flex-start;
    padding: 4rpx 16rpx;
    background: var(--color-primary-soft);
    border-radius: var(--radius-full);
    margin-top: 4rpx;

    &-text {
      font-size: 20rpx;
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 10rpx;
  }

  &__time, &__difficulty, &__cal {
    font-size: var(--font-xs);
    color: var(--color-muted);
  }

  &__dot {
    width: 3rpx;
    height: 3rpx;
    border-radius: 50%;
    background: var(--color-border);
  }

  &__arrow { flex-shrink: 0; }
}

/* 生成菜谱全屏遮罩 */
.generating-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 9999;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  backdrop-filter: blur(4px);

  &__content {
    background: var(--color-surface);
    border-radius: var(--radius-xl);
    padding: 60rpx 80rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;
    box-shadow: var(--shadow-lg);
  }

  &__spinner {
    width: 64rpx;
    height: 64rpx;
    border: 5rpx solid var(--color-border-soft);
    border-top-color: var(--color-primary);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  &__title {
    font-size: var(--font-md);
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
    margin-top: 12rpx;
  }

  &__desc {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
.generation-options {
  margin: 24rpx 0 184rpx;
  padding: 28rpx 32rpx;
  background: var(--color-surface);
  border: 1rpx solid var(--color-border-soft);
  border-radius: var(--radius-lg);

  &__header, &__row { display: flex; align-items: center; justify-content: space-between; }
  &__header { margin-bottom: 22rpx; }
  &__title { font-size: var(--font-base); font-weight: var(--weight-bold); color: var(--color-ink); }
  &__hint { font-size: var(--font-xs); color: var(--color-muted); }
  &__row { padding: 16rpx 0; border-top: 1rpx solid var(--color-border-soft); }
  &__row--stack { align-items: flex-start; gap: 22rpx; }
  &__label { flex-shrink: 0; font-size: var(--font-sm); color: var(--color-muted); }
  &__picker { color: var(--color-primary); font-size: var(--font-sm); font-weight: var(--weight-medium); }
  &__chips { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 12rpx; }
  &__chip { padding: 10rpx 18rpx; border-radius: var(--radius-full); background: var(--color-base); color: var(--color-muted); font-size: var(--font-xs); }
  &__chip--active { background: var(--color-primary); color: #fff; }
}
</style>
