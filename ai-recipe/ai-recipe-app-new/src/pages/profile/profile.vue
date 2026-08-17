<template>
  <view class="profile-page">
    <view
      class="profile-page__header"
      :style="{ paddingTop: statusBarHeight + 'px' }"
    >
      <view class="profile-page__header-content">
        <text class="profile-page__header-title font-display">我的</text>
      </view>
    </view>

    <scroll-view scroll-y class="profile-page__body">
      <!-- 未登录状态 -->
      <view v-if="!userStore.isLoggedIn" class="login-prompt">
        <view class="login-prompt__avatar"></view>
        <text class="login-prompt__text">登录后享受更多功能</text>
        <view class="login-prompt__btn tap-scale" @tap="goLogin">
          <text class="login-prompt__btn-text">去登录</text>
        </view>
      </view>

      <!-- 已登录：用户信息（只读展示，授权在登录页完成） -->
      <view v-else class="user-card">
        <!-- 头像区域：只读展示 -->
        <view class="user-card__avatar-wrap">
          <image
            v-if="fullAvatarUrl"
            class="user-card__avatar-img"
            :src="fullAvatarUrl"
            mode="aspectFill"
          ></image>
          <view
            v-else
            class="user-card__avatar"
            :style="{ background: 'var(--color-primary)' }"
          >
            <text class="user-card__avatar-text">{{
              userStore.userInfo?.nickName?.charAt(0) || "U"
            }}</text>
          </view>
        </view>

        <!-- 昵称区域：只读展示 -->
        <view class="user-card__info">
          <text class="user-card__name font-display">{{
            userStore.userInfo?.nickName || "微信用户"
          }}</text>
          <view class="user-card__tags">
            <view class="user-card__tag user-card__tag--free">
              <text class="user-card__tag-text"
                >剩余 {{ userStore.freeCount }} 次</text
              >
            </view>
          </view>
        </view>
      </view>

      <!-- 签到 -->
      <view class="checkin-card" v-if="userStore.isLoggedIn">
        <view class="checkin-card__left">
          <text class="checkin-card__title">每日签到</text>
          <text class="checkin-card__desc">签到得免费生成次数</text>
        </view>
        <view class="checkin-card__btn tap-scale" @tap="handleCheckin">
          <text class="checkin-card__btn-text">签到</text>
        </view>
      </view>

      <!-- AI 眼中的你 -->
      <view class="taste-card" v-if="userStore.isLoggedIn">
        <view class="taste-card__head">
          <text class="taste-card__title font-display">AI 眼中的你</text>
          <view class="taste-card__level">
            <text class="taste-card__level-text"
              >{{ taste.level }} · 已通过 {{ taste.eventCount }} 道菜了解你</text
            >
          </view>
        </view>
        <template v-if="taste.hasData">
          <text class="taste-card__summary" v-if="taste.summary">{{
            taste.summary
          }}</text>
          <view
            class="taste-card__section"
            v-for="sec in tasteSections"
            :key="sec.label"
          >
            <text class="taste-card__label">{{ sec.label }}</text>
            <view class="taste-card__tags">
              <view
                class="taste-card__tag"
                v-for="t in sec.items"
                :key="t.name"
              >
                <text class="taste-card__tag-text">{{ t.name }}</text>
              </view>
            </view>
          </view>
        </template>
        <view v-else class="taste-card__empty">
          <text class="taste-card__empty-text"
            >AI 还不了解你，去生成或收藏几道菜吧</text
          >
        </view>
      </view>

      <!-- 功能列表 -->
      <view class="menu-group" v-if="userStore.isLoggedIn">
        <view class="menu-item tap-scale" @tap="goHealthProfile">
          <view class="menu-item__icon menu-item__icon--health">
            <image
              class="menu-ico-img"
              :src="icons.heart"
              mode="aspectFit"
            ></image>
          </view>
          <text class="menu-item__text">健康档案</text>
          <text class="menu-item__hint">{{ healthProfileStatus }}</text>
          <view class="chevron-right menu-item__arrow"></view>
        </view>
      </view>

      <!-- 设置 -->
      <view class="menu-group" v-if="userStore.isLoggedIn">
        <view class="menu-item tap-scale" @tap="showAbout">
          <view class="menu-item__icon menu-item__icon--about">
            <image
              class="menu-ico-img"
              :src="icons.info"
              mode="aspectFit"
            ></image>
          </view>
          <text class="menu-item__text">关于厨意</text>
          <view class="chevron-right menu-item__arrow"></view>
        </view>
        <view class="menu-item tap-scale" @tap="handleLogout">
          <view class="menu-item__icon menu-item__icon--logout">
            <image
              class="menu-ico-img"
              :src="icons.logout"
              mode="aspectFit"
            ></image>
          </view>
          <text class="menu-item__text">退出登录</text>
          <view class="chevron-right menu-item__arrow"></view>
        </view>
      </view>

      <view class="profile-page__footer">
        <view class="seal seal--sm profile-page__footer-seal">
          <text class="seal__text">厨意</text>
        </view>
        <text class="profile-page__footer-text"
          >厨意AI v1.0.0 · 今天吃什么，AI 帮你出厨意</text
        >
      </view>
    </scroll-view>
    <TabBar active="profile" />
  </view>
</template>

<script>
import { useUserStore } from "../../stores/user";
import { getHealthProfile, getTasteProfile } from "../../utils/request";
import { getApiOrigin } from "../../utils/recipe-helpers";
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
      allergyCount: 0,
      healthProfileStatus: "未设置", // "已完善" | "未设置"
      taste: {
        hasData: false,
        eventCount: 0,
        level: "初识",
        summary: "",
        cuisines: [],
        flavors: [],
        dishTypes: [],
        ingredients: [],
      },
      icons: {
        heart: "/static/icons/icon-heart.svg",
        info: "/static/icons/icon-info.svg",
        logout: "/static/icons/icon-logout.svg",
      },
    };
  },
  computed: {
    fullAvatarUrl() {
      const url = this.userStore.userInfo?.avatarUrl;
      if (!url) return '';
      if (url.startsWith('http')) return url;
      return getApiOrigin() + url;
    },
    tasteSections() {
      const t = this.taste;
      const secs = [];
      if (t.cuisines?.length) secs.push({ label: "菜系", items: t.cuisines });
      if (t.flavors?.length) secs.push({ label: "口味", items: t.flavors });
      if (t.dishTypes?.length) secs.push({ label: "菜式", items: t.dishTypes });
      if (t.ingredients?.length) secs.push({ label: "常做", items: t.ingredients });
      return secs;
    }
  },
  onShow() {
    if (this.userStore.isLoggedIn) {
      this.fetchHealthProfile();
      this.fetchTasteProfile();
    }
  },
  methods: {
    async fetchHealthProfile() {
      try {
        const res = await getHealthProfile();
        const data = res.data || {};
        this.allergyCount = data.allergies?.length || 0;
        // 判定是否"已完善"：身高/体重/年龄 至少有一项填写
        const hasBasic = data.height || data.weight || data.age;
        this.healthProfileStatus = hasBasic ? "已完善" : "未设置";
        // 同步到本地存储，供 detail.vue/camera.vue 读取
        uni.setStorageSync("allergies", data.allergies || []);
        uni.setStorageSync("healthConditions", data.healthConditions || []);
      } catch (err) {
        console.error("获取健康档案失败:", err);
      }
    },
    async fetchTasteProfile() {
      try {
        const res = await getTasteProfile();
        this.taste = { ...this.taste, ...(res.data || {}) };
      } catch (err) {
        console.error("获取口味画像失败:", err);
      }
    },
    goLogin() {
      uni.navigateTo({ url: "/pages/login/login" });
    },
    goHealthProfile() {
      uni.navigateTo({ url: "/pages/profile/health-profile" });
    },
    async handleCheckin() {
      try {
        const res = await this.userStore.checkin();
        uni.showToast({ title: res.message, icon: "none" });
      } catch (err) {
        uni.showToast({ title: err.message || "签到失败", icon: "none" });
      }
    },
    showAbout() {
      uni.showModal({
        title: "关于厨意AI",
        content:
          "厨意AI是一款 AI 智能菜谱小程序，拍下食材即可生成个性化菜谱。\n\n如有问题，请反馈至：support@chuyi.app",
        showCancel: false,
      });
    },
    handleLogout() {
      uni.showModal({
        title: "退出登录",
        content: "确定要退出登录吗？",
        success: (res) => {
          if (res.confirm) {
            this.userStore.logout();
            uni.reLaunch({ url: "/pages/login/login" });
          }
        },
      });
    },
  },
  onLoad() {
    const sysInfo = uni.getSystemInfoSync();
    this.statusBarHeight = sysInfo.statusBarHeight || 20;
  },
};
</script>

<style lang="scss" scoped>
.profile-page {
  min-height: 100vh;
  background: var(--color-base);

  &__header {
    background: var(--color-base);

    &-content {
      height: 88rpx;
      padding: 0 32rpx;
      display: flex;
      align-items: center;
    }

    &-title {
      font-size: var(--font-xl);
      font-weight: var(--weight-bold);
      color: var(--color-ink);
    }
  }

  &__body {
    height: calc(100vh - 0rpx);
    padding: 0 32rpx;
  }

  &__footer {
    padding: 64rpx 0 220rpx;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20rpx;

    &-seal {
      transform: rotate(-6deg);
    }

    &-text {
      font-size: var(--font-xs);
      color: var(--color-muted);
    }
  }
}

/* 登录提示 */
.login-prompt {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 48rpx 32rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 24rpx;
  margin-bottom: 32rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);

  &__avatar {
    width: 120rpx;
    height: 120rpx;
    border-radius: 50%;
    background: var(--color-surface-alt);
    border: 4rpx solid var(--color-border);
  }

  &__text {
    font-size: var(--font-base);
    color: var(--color-muted);
  }

  &__btn {
    padding: 20rpx 64rpx;
    background: var(--color-primary);
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-md);
      color: #ffffff;
      font-weight: var(--weight-semibold);
    }
  }
}

/* 用户卡片 */
.user-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 32rpx;
  display: flex;
  align-items: center;
  gap: 24rpx;
  margin-bottom: 24rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);

  &__avatar {
    flex-shrink: 0;
    width: 96rpx;
    height: 96rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;

    &-text {
      font-size: var(--font-lg);
      font-weight: var(--weight-bold);
      color: #ffffff;
    }

    &-img {
      flex-shrink: 0;
      width: 96rpx;
      height: 96rpx;
      border-radius: 50%;
      border: 4rpx solid var(--color-border);
    }

    &-wrap {
      flex-shrink: 0;
      width: 96rpx;
      height: 96rpx;
      border-radius: 50%;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  }

  &__info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 12rpx;
  }

  &__name {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__tags {
    display: flex;
    gap: 12rpx;
  }

  &__tag {
    padding: 6rpx 20rpx;
    background: var(--color-accent-soft);
    border-radius: var(--radius-full);

    &-text {
      font-size: 22rpx;
      color: var(--color-accent);
      font-weight: var(--weight-medium);
    }

    &--free {
      background: var(--color-primary-soft);

      .user-card__tag-text {
        color: var(--color-primary);
      }
    }
  }
}

/* 签到卡片 */
.checkin-card {
  background: linear-gradient(135deg, #d4af37 0%, #e8c84e 100%);
  border-radius: var(--radius-lg);
  padding: 28rpx 32rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 32rpx;
  box-shadow: 0 8rpx 32rpx rgba(212, 175, 55, 0.18);

  &__left {
    display: flex;
    flex-direction: column;
    gap: 8rpx;
  }

  &__title {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: #2d2d2d;
  }

  &__desc {
    font-size: var(--font-xs);
    color: rgba(45, 45, 45, 0.6);
  }

  &__btn {
    padding: 16rpx 40rpx;
    background: rgba(45, 45, 45, 0.12);
    border-radius: var(--radius-full);
    border: 2rpx solid rgba(45, 45, 45, 0.2);

    &-text {
      font-size: var(--font-sm);
      color: #2d2d2d;
      font-weight: var(--weight-semibold);
    }
  }
}

/* AI 眼中的你 */
.taste-card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 32rpx;
  margin-bottom: 32rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);
  display: flex;
  flex-direction: column;
  gap: 24rpx;

  &__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  &__title {
    font-size: var(--font-md);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
  }

  &__level {
    padding: 6rpx 20rpx;
    background: var(--color-primary-soft);
    border-radius: var(--radius-full);

    &-text {
      font-size: 22rpx;
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
  }

  &__summary {
    font-size: var(--font-sm);
    color: var(--color-ink);
    line-height: 1.6;
    padding: 20rpx 24rpx;
    background: var(--color-base);
    border-radius: var(--radius-md);
    border-left: 6rpx solid var(--color-primary);
  }

  &__section {
    display: flex;
    flex-direction: column;
    gap: 12rpx;
  }

  &__label {
    font-size: var(--font-xs);
    color: var(--color-muted);
    font-weight: var(--weight-medium);
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 12rpx;
  }

  &__tag {
    padding: 8rpx 24rpx;
    background: var(--color-primary-soft);
    border-radius: var(--radius-full);

    &-text {
      font-size: var(--font-sm);
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
  }

  &__empty {
    padding: 24rpx 0;
    display: flex;
    align-items: center;
    justify-content: center;

    &-text {
      font-size: var(--font-sm);
      color: var(--color-muted);
    }
  }
}

/* 菜单组 */
.menu-group {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  padding: 0 28rpx;
  margin-bottom: 24rpx;
  box-shadow: var(--shadow-sm);
  border: 1rpx solid var(--color-border-soft);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 24rpx;
  padding: 28rpx 0;
  border-bottom: 1rpx solid var(--color-border-soft);

  &:last-child {
    border-bottom: none;
  }

  &__icon {
    flex-shrink: 0;
    width: 64rpx;
    height: 64rpx;
    border-radius: var(--radius-md);
    display: flex;
    align-items: center;
    justify-content: center;

    &--health {
      background: var(--color-primary-soft);
    }
    &--fav {
      background: var(--color-accent-soft);
    }
    &--about {
      background: var(--color-surface-alt);
    }
    &--logout {
      background: var(--color-danger-soft);
    }
  }

  &__arrow {
    flex-shrink: 0;
  }
}

/* 菜单图标图片 */
.menu-ico-img {
  width: 32rpx;
  height: 32rpx;
}

.menu-item {
  &__text {
    flex: 1;
    font-size: var(--font-base);
    color: var(--color-ink);
    font-weight: var(--weight-medium);
  }

  &__hint {
    font-size: var(--font-sm);
    color: var(--color-muted);
  }
}
</style>
