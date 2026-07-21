<template>
  <view class="health-profile">
    <view class="health-profile__body">
      <!-- 基本信息区 -->
      <view class="section">
        <text class="section-eyebrow">BASIC INFO</text>
        <text class="section-title">基本信息</text>

        <view class="form-group">
          <view class="form-item">
            <text class="form-item__label">身高</text>
            <input class="form-item__input" type="number" v-model="form.height" placeholder="cm" />
          </view>
          <view class="form-item">
            <text class="form-item__label">体重</text>
            <input class="form-item__input" type="number" v-model="form.weight" placeholder="kg" />
          </view>
          <view class="form-item">
            <text class="form-item__label">年龄</text>
            <input class="form-item__input" type="number" v-model="form.age" placeholder="岁" />
          </view>
          <view class="form-item">
            <text class="form-item__label">性别</text>
            <view class="form-item__switch">
              <view class="form-item__switch-item" :class="{ 'form-item__switch-item--active': form.gender === 0 }" @tap="form.gender = 0">
                <text class="form-item__switch-text">女</text>
              </view>
              <view class="form-item__switch-item" :class="{ 'form-item__switch-item--active': form.gender === 1 }" @tap="form.gender = 1">
                <text class="form-item__switch-text">男</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 目标 -->
      <view class="section">
        <text class="section-eyebrow">GOAL</text>
        <text class="section-title">饮食目标</text>
        <view class="goal-list">
          <view
            class="goal-item"
            v-for="goal in goals"
            :key="goal.value"
            :class="{ 'goal-item--active': form.targetGoal === goal.value }"
            @tap="form.targetGoal = goal.value"
          >
            <text class="goal-item__text">{{ goal.label }}</text>
          </view>
        </view>
      </view>

      <!-- 过敏原 -->
      <view class="section">
        <text class="section-eyebrow">ALLERGIES</text>
        <text class="section-title">过敏原</text>
        <text class="section-desc">选择你对哪些食物过敏，AI 生成菜谱时会自动避开</text>

        <view class="allergy-grid">
          <view
            class="allergy-chip"
            v-for="allergen in commonAllergens"
            :key="allergen"
            :class="{ 'allergy-chip--active': form.allergies.includes(allergen) }"
            @tap="toggleAllergy(allergen)"
          >
            <text class="allergy-chip__text">{{ allergen }}</text>
          </view>
        </view>

        <view class="custom-allergy">
          <input class="custom-allergy__input" v-model="customAllergy" placeholder="输入其他过敏原" confirm-type="done" @confirm="addAllergy" />
          <view class="custom-allergy__btn" @tap="addAllergy">
            <text class="custom-allergy__btn-text">添加</text>
          </view>
        </view>
      </view>

      <!-- 健康状况 -->
      <view class="section">
        <text class="section-eyebrow">HEALTH</text>
        <text class="section-title">健康状况</text>
        <text class="section-desc">选择你的健康状况，AI 将据此调整烹饪方式与调味（如减盐、低嘌呤、控糖等）</text>

        <view class="allergy-grid">
          <view
            class="allergy-chip allergy-chip--health"
            v-for="cond in healthConditions"
            :key="cond"
            :class="{ 'allergy-chip--health-active': form.healthConditions.includes(cond) }"
            @tap="toggleHealthCondition(cond)"
          >
            <text class="allergy-chip__text">{{ cond }}</text>
          </view>
        </view>
      </view>

      <!-- 保存按钮 -->
      <view class="save-bar safe-bottom">
        <button class="save-bar__btn" @tap="handleSave" :disabled="saving">
          <text class="save-bar__btn-text">{{ saving ? '保存中...' : '保存档案' }}</text>
        </button>
      </view>
    </view>
  </view>
</template>

<script>
import { getHealthProfile, updateHealthProfile } from '../../utils/request'

export default {
  data() {
    return {
      saving: false,
      customAllergy: '',
      form: {
        height: '',
        weight: '',
        age: '',
        gender: 0,
        targetGoal: '无',
        allergies: [],
        healthConditions: []
      },
      goals: [
        { label: '无特殊目标', value: '无' },
        { label: '减脂', value: '减脂' },
        { label: '增肌', value: '增肌' },
        { label: '维持', value: '维持' }
      ],
      commonAllergens: ['花生', '海鲜', '牛奶', '鸡蛋', '大豆', '小麦', '坚果', '芒果'],
      healthConditions: ['高血压', '糖尿病', '高血脂', '痛风', '减脂', '增肌', '孕期', '儿童']
    }
  },
  watch: {
    // 目标与健康状况联动：选"减脂"自动勾选"减脂"，选"增肌"自动勾选"增肌"
    'form.targetGoal'(newVal) {
      if (newVal === '减脂' && !this.form.healthConditions.includes('减脂')) {
        this.form.healthConditions.push('减脂')
      } else if (newVal === '增肌' && !this.form.healthConditions.includes('增肌')) {
        this.form.healthConditions.push('增肌')
      }
    }
  },
  onLoad() {
    this.fetchProfile()
  },
  methods: {
    async fetchProfile() {
      try {
        const res = await getHealthProfile()
        const data = res.data
        if (data) {
          this.form.height = data.height || ''
          this.form.weight = data.weight || ''
          this.form.age = data.age || ''
          this.form.gender = data.gender ?? 0
          this.form.targetGoal = data.targetGoal || '无'
          this.form.allergies = data.allergies || []
          this.form.healthConditions = data.healthConditions || []
        }
      } catch (err) {
        console.error('获取健康档案失败:', err)
      }
    },
    toggleAllergy(allergen) {
      const idx = this.form.allergies.indexOf(allergen)
      if (idx > -1) {
        this.form.allergies.splice(idx, 1)
      } else {
        this.form.allergies.push(allergen)
      }
    },
    toggleHealthCondition(cond) {
      const idx = this.form.healthConditions.indexOf(cond)
      if (idx > -1) {
        this.form.healthConditions.splice(idx, 1)
      } else {
        this.form.healthConditions.push(cond)
      }
    },
    addAllergy() {
      const text = this.customAllergy.trim()
      if (text && !this.form.allergies.includes(text)) {
        this.form.allergies.push(text)
        this.customAllergy = ''
      }
    },
    async handleSave() {
      this.saving = true
      try {
        await updateHealthProfile({
          height: Number(this.form.height) || undefined,
          weight: Number(this.form.weight) || undefined,
          age: Number(this.form.age) || undefined,
          gender: this.form.gender,
          targetGoal: this.form.targetGoal,
          allergies: this.form.allergies,
          healthConditions: this.form.healthConditions
        })

        // 同步到本地存储（供菜谱详情页读取过敏原 + 健康状况）
        uni.setStorageSync('allergies', this.form.allergies)
        uni.setStorageSync('healthConditions', this.form.healthConditions)

        uni.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() => uni.navigateBack(), 1500)
      } catch (err) {
        uni.showToast({ title: '保存失败', icon: 'none' })
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.health-profile {
  min-height: 100vh;
  background: var(--color-base);

  &__body {
    padding: 32rpx;
    padding-bottom: 180rpx;
  }
}

.section {
  margin-bottom: 48rpx;

  &__header {
    margin-bottom: 24rpx;
    display: flex;
    flex-direction: column;
    gap: 4rpx;
  }

  &-desc {
    font-size: var(--font-sm);
    color: var(--color-muted);
    margin-top: 8rpx;
    display: block;
    margin-bottom: 24rpx;
  }
}

.section-eyebrow {
  font-size: var(--font-xs);
  font-weight: var(--weight-semibold);
  color: var(--color-accent);
  letter-spacing: 4rpx;
  display: block;
}

.section-title {
  font-size: var(--font-lg);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
  margin-top: 4rpx;
  display: block;
  margin-bottom: 24rpx;
}

/* 表单 */
.form-group {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 0 28rpx;
}

.form-item {
  display: flex;
  align-items: center;
  padding: 28rpx 0;
  border-bottom: 1rpx solid var(--color-border-soft);

  &:last-child { border-bottom: none; }

  &__label {
    width: 120rpx;
    font-size: var(--font-base);
    color: var(--color-ink-soft);
    flex-shrink: 0;
  }

  &__input {
    flex: 1;
    font-size: var(--font-base);
    color: var(--color-ink);
    text-align: right;
  }

  &__switch {
    flex: 1;
    display: flex;
    gap: 16rpx;
    justify-content: flex-end;
  }

  &__switch-item {
    padding: 12rpx 40rpx;
    border-radius: var(--radius-full);
    background: var(--color-surface-alt);

    &--active {
      background: var(--color-primary);

      .form-item__switch-text { color: #FFFFFF; }
    }
  }

  &__switch-text {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
  }
}

/* 目标选择 */
.goal-list {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
}

.goal-item {
  padding: 20rpx 40rpx;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  border: 2rpx solid var(--color-border);

  &--active {
    background: var(--color-primary-soft);
    border-color: var(--color-primary);

    .goal-item__text { color: var(--color-primary); }
  }

  &__text {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
    font-weight: var(--weight-medium);
  }
}

/* 过敏原 */
.allergy-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-bottom: 24rpx;
}

.allergy-chip {
  padding: 16rpx 32rpx;
  background: var(--color-surface);
  border-radius: var(--radius-full);
  border: 2rpx solid var(--color-border);

  &--active {
    background: var(--color-danger-soft);
    border-color: var(--color-danger);

    .allergy-chip__text { color: var(--color-danger); }
  }

  /* 健康状况 chip：未选中样式与过敏原一致，选中时用主色（金） */
  &--health-active {
    background: var(--color-primary-soft);
    border-color: var(--color-primary);

    .allergy-chip__text { color: var(--color-primary); }
  }

  &__text {
    font-size: var(--font-sm);
    color: var(--color-ink-soft);
  }
}

.custom-allergy {
  display: flex;
  gap: 16rpx;

  &__input {
    flex: 1;
    height: 80rpx;
    background: var(--color-surface);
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
    }
  }
}

/* 保存按钮 */
.save-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 24rpx 32rpx;
  background: var(--color-base);
  border-top: 1rpx solid var(--color-border-soft);

  &__btn {
    height: 96rpx;
    background: var(--color-primary);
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
  }
}
</style>
