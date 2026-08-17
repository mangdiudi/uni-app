<template>
  <view class="idea-page">
    <view
      class="idea-page__header"
      :style="{ paddingTop: statusBarHeight + 'px' }"
    >
      <view class="idea-page__nav" :style="{ height: navBarHeight + 'px' }">
        <view class="idea-page__back tap-scale" @tap="goBack">
          <image
            class="idea-page__back-icon"
            src="/static/icons/icon-back.svg"
            mode="aspectFit"
          ></image>
        </view>
        <text class="idea-page__title font-display">说想法</text>
      </view>
      <view class="idea-page__sub">
        <text class="idea-page__sub-text">不知道吃啥？说个感觉，AI 从菜谱库里给你挑</text>
      </view>
    </view>

    <scroll-view scroll-y class="idea-page__body">
      <!-- 意图输入 -->
      <view class="intent-box">
        <view class="intent-box__input-wrap">
          <textarea
            class="intent-box__textarea"
            v-model="text"
            placeholder="说个感觉就行，比如：下班好累，来点快手的；想吃辣的开开胃"
            placeholder-class="intent-box__placeholder"
            maxlength="60"
            auto-height
            :show-confirm-bar="false"
          />
          <text class="intent-box__count font-num">{{ text.length }}/60</text>
        </view>
        <view class="intent-box__ideas">
          <text class="intent-box__ideas-label">试试说</text>
          <view
            v-for="s in ideas"
            :key="s"
            class="intent-box__idea tap-scale"
            @tap="useIdea(s)"
          >
            <text class="intent-box__idea-text">{{ s }}</text>
          </view>
        </view>
        <view class="intent-box__chips">
          <view
            v-for="(c, i) in chips"
            :key="c.label"
            class="intent-box__chip tap-scale"
            :class="{ 'intent-box__chip--on': selected.includes(i) }"
            @tap="toggleChip(i)"
          >
            <text class="intent-box__chip-text">{{ c.label }}</text>
          </view>
        </view>
        <view class="intent-box__btn tap-scale" @tap="find">
          <text class="intent-box__btn-text">{{ loading ? '挑选中…' : '找灵感' }}</text>
        </view>
      </view>

      <!-- 结果 -->
      <view v-if="list.length > 0" class="results">
        <text class="results__count">为你挑了 {{ list.length }} 道</text>
        <view class="results__list">
          <view
            class="dish-card tap-scale animate-fade-in-up"
            v-for="(item, index) in list"
            :key="item._recipeId + '-' + item._dishIndex"
            @tap="goDetail(item._recipeId, item._dishIndex)"
          >
            <view
              class="dish-card__visual"
              :style="{ background: getDishImage(item) ? '' : getColor(index) }"
            >
              <image
                v-if="getDishImage(item)"
                class="dish-card__visual-img"
                :src="getDishImage(item)"
                mode="aspectFill"
              ></image>
              <text v-else class="dish-card__visual-text">{{ item.name.charAt(0) }}</text>
            </view>
            <view class="dish-card__body">
              <text class="dish-card__name font-display">{{ item.name }}</text>
              <view class="dish-card__tags">
                <text class="dish-card__tag" v-if="item.flavor">{{ item.flavor }}</text>
                <text class="dish-card__tag" v-if="item.dishType">{{ item.dishType }}</text>
                <text class="dish-card__tag" v-if="item.cuisine">{{ item.cuisine }}</text>
              </view>
              <view class="dish-card__meta">
                <text class="dish-card__time font-num">{{ item.cookTime || 15 }} 分钟</text>
                <text class="dish-card__dot"></text>
                <text class="dish-card__cal">{{ item.calories || 0 }} kcal</text>
              </view>
            </view>
            <view class="chevron-right dish-card__arrow"></view>
          </view>
        </view>

        <view class="results__more tap-scale" v-if="!exhausted" @tap="swap">
          <text class="results__more-text">不喜欢？换一批</text>
        </view>
        <view class="results__end" v-else>
          <text class="results__end-text">库里符合的都看完啦，换个想法试试</text>
        </view>
      </view>

      <!-- 库里没有 → AI 现做 CTA -->
      <view v-else-if="!loading && needAI" class="needai">
        <text class="needai__title">库里暂时没有「{{ text }}」相关的现成菜谱</text>
        <text class="needai__sub">让 AI 用你的想法现做一道</text>
        <view class="needai__btn tap-scale" @tap="goAiMake">
          <text class="needai__btn-text">让 AI 现做</text>
        </view>
      </view>

      <!-- 空状态 -->
      <view v-else-if="!loading" class="empty">
        <text class="empty__text">选个标签或说个感觉，开始找灵感</text>
      </view>
    </scroll-view>

    <!-- 找灵感加载遮罩 -->
    <view class="generating-overlay" v-if="loading">
      <view class="generating-overlay__content">
        <view class="generating-overlay__spinner"></view>
        <text class="generating-overlay__title">AI 正在找灵感</text>
        <text class="generating-overlay__desc">请稍候，正在库里为你挑菜...</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getIntentRecipes } from "../../utils/request";
import { getDishImageUrl, getCardGradient } from "../../utils/recipe-helpers";

export default {
  data() {
    return {
      statusBarHeight: 20,
      navBarHeight: 44,
      text: "",
      loading: false,
      list: [],
      shownNames: [],
      exhausted: false,
      needAI: false,
      selected: [],
      ideas: [
        "下班好累，来点快手的",
        "想吃辣的开开胃",
        "清淡点，喝口热汤",
        "周末想炖个硬菜",
      ],
      chips: [
        { label: "香辣", key: "flavor", value: "香辣" },
        { label: "清淡", key: "flavor", value: "清淡" },
        { label: "酸甜", key: "flavor", value: "酸甜" },
        { label: "汤羹", key: "dishType", value: "汤羹" },
        { label: "硬菜", key: "dishType", value: "荤菜" },
        { label: "素菜", key: "dishType", value: "素菜" },
        { label: "快手", key: "quick", value: true },
        { label: "减脂", key: "light", value: true },
      ],
    };
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
    const menuBtn = uni.getMenuButtonBoundingClientRect();
    this.navBarHeight = (menuBtn.top - this.statusBarHeight) * 2 + menuBtn.height;
  },
  methods: {
    getDishImage: getDishImageUrl,
    getColor: getCardGradient,
    goBack() {
      uni.navigateBack();
    },
    toggleChip(i) {
      const idx = this.selected.indexOf(i);
      if (idx >= 0) this.selected.splice(idx, 1);
      else this.selected.push(i);
    },
    useIdea(s) {
      this.text = s;
    },
    buildIntent(extraExclude = []) {
      const sel = this.selected.map((i) => this.chips[i]);
      return {
        text: this.text.trim(),
        flavor: [...new Set(sel.filter((c) => c.key === "flavor").map((c) => c.value))],
        dishType: [...new Set(sel.filter((c) => c.key === "dishType").map((c) => c.value))],
        quick: sel.some((c) => c.key === "quick"),
        light: sel.some((c) => c.key === "light"),
        exclude: extraExclude,
        limit: 6,
      };
    },
    async find() {
      this.loading = true;
      this.shownNames = [];
      this.exhausted = false;
      try {
        const res = await getIntentRecipes(this.buildIntent());
        this.list = res.data?.list || [];
        this.exhausted = !!res.data?.exhausted;
        this.needAI = !!res.data?.needAI;
        this.shownNames = this.list.map((i) => i.name);
      } catch (err) {
        uni.showToast({ title: err.message || "加载失败", icon: "none" });
      } finally {
        this.loading = false;
      }
    },
    async swap() {
      this.loading = true;
      try {
        const res = await getIntentRecipes(this.buildIntent(this.shownNames));
        this.list = res.data?.list || [];
        this.exhausted = !!res.data?.exhausted;
        this.needAI = !!res.data?.needAI;
        this.shownNames = this.shownNames.concat(this.list.map((i) => i.name));
      } catch (err) {
        uni.showToast({ title: err.message || "加载失败", icon: "none" });
      } finally {
        this.loading = false;
      }
    },
    goDetail(id, dishIndex = 0) {
      uni.navigateTo({ url: `/pages/recipe/detail?id=${id}&dishIndex=${dishIndex}` });
    },
    /** 库里没有时：跳转意图模式，让 AI 按想法现做 */
    goAiMake() {
      const t = (this.text || '').trim();
      const q = t ? `&intent=${encodeURIComponent(t)}` : '';
      uni.navigateTo({ url: `/pages/camera/camera?mode=intent${q}` });
    },
  },
};
</script>

<style lang="scss" scoped>
.idea-page {
  min-height: 100vh;
  background: var(--color-base);

  &__header {
    background: var(--color-base);
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: 16rpx;
    padding: 0 32rpx;
  }

  &__back {
    flex-shrink: 0;
    width: 64rpx;
    height: 64rpx;
    border-radius: 50%;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    box-shadow: var(--shadow-sm);
    display: flex;
    align-items: center;
    justify-content: center;

    &-icon {
      width: 32rpx;
      height: 32rpx;
    }
  }

  &__title {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__sub {
    padding: 0 32rpx 16rpx;

    &-text {
      font-size: var(--font-xs);
      color: var(--color-muted);
    }
  }

  &__body {
    height: calc(100vh - 200rpx);
    padding: 0 32rpx 40rpx;
  }
}

.intent-box {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 28rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);
  display: flex;
  flex-direction: column;
  gap: 24rpx;
  margin-bottom: 32rpx;

  &__input-wrap {
    position: relative;
    background: var(--color-base);
    border-radius: var(--radius-lg);
    padding: 24rpx;
    border: 1rpx solid var(--color-border-soft);
  }

  &__textarea {
    width: 100%;
    min-height: 120rpx;
    font-size: var(--font-base);
    color: var(--color-ink);
    line-height: 1.6;
  }

  &__placeholder {
    color: var(--color-muted);
  }

  &__count {
    position: absolute;
    right: 24rpx;
    bottom: 12rpx;
    font-size: 20rpx;
    color: var(--color-muted);
  }

  &__ideas {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12rpx;

    &-label {
      font-size: var(--font-xs);
      color: var(--color-muted);
    }
  }

  &__idea {
    padding: 8rpx 20rpx;
    border-radius: var(--radius-full);
    background: var(--color-primary-soft);

    &-text {
      font-size: var(--font-xs);
      color: var(--color-primary);
    }
  }

  &__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 16rpx;
  }

  &__chip {
    padding: 12rpx 28rpx;
    border-radius: var(--radius-full);
    background: var(--color-base);
    border: 1rpx solid var(--color-border-soft);

    &-text {
      font-size: var(--font-sm);
      color: var(--color-ink);
    }

    &--on {
      background: var(--color-primary-soft);
      border-color: var(--color-primary);

      .intent-box__chip-text {
        color: var(--color-primary);
        font-weight: var(--weight-semibold);
      }
    }
  }

  &__btn {
    align-self: stretch;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20rpx 0;
    background: var(--color-primary);
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-md);
      color: #ffffff;
      font-weight: var(--weight-semibold);
    }
  }
}

.results {
  &__count {
    font-size: var(--font-sm);
    color: var(--color-muted);
    display: block;
    margin-bottom: 20rpx;
  }

  &__list {
    display: flex;
    flex-direction: column;
    gap: 20rpx;
  }

  &__more {
    margin-top: 32rpx;
    align-self: center;
    display: flex;
    justify-content: center;
    padding: 20rpx 56rpx;
    background: var(--color-surface);
    border: 1rpx solid var(--color-border-soft);
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-md);
      color: var(--color-primary);
      font-weight: var(--weight-semibold);
    }
  }

  &__end {
    margin-top: 32rpx;
    display: flex;
    justify-content: center;

    &-text {
      font-size: var(--font-sm);
      color: var(--color-muted);
    }
  }
}

.dish-card {
  display: flex;
  align-items: center;
  gap: 20rpx;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 20rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);

  &__visual {
    flex-shrink: 0;
    width: 120rpx;
    height: 120rpx;
    border-radius: var(--radius-md);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;

    &-img {
      width: 100%;
      height: 100%;
    }

    &-text {
      font-size: var(--font-xl);
      font-weight: var(--weight-bold);
      color: #ffffff;
    }
  }

  &__body {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 10rpx;
  }

  &__name {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__tags {
    display: flex;
    gap: 10rpx;
  }

  &__tag {
    font-size: 20rpx;
    color: var(--color-primary);
    background: var(--color-primary-soft);
    padding: 4rpx 14rpx;
    border-radius: var(--radius-full);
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
    width: 6rpx;
    height: 6rpx;
    border-radius: 50%;
    background: var(--color-border);
  }

  &__arrow {
    flex-shrink: 0;
  }
}

.needai {
  margin-top: 40rpx;
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  border: 1rpx solid var(--color-border-soft);
  box-shadow: var(--shadow-sm);
  padding: 48rpx 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16rpx;

  &__title {
    font-size: var(--font-md);
    font-weight: var(--weight-semibold);
    color: var(--color-ink);
    text-align: center;
  }

  &__sub {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }

  &__btn {
    margin-top: 16rpx;
    padding: 18rpx 56rpx;
    background: var(--color-primary);
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-md);
      color: #ffffff;
      font-weight: var(--weight-semibold);
    }
  }
}

.empty {
  padding: 80rpx 0;
  display: flex;
  justify-content: center;

  &__text {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }
}

/* 找灵感全屏遮罩 */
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
</style>
