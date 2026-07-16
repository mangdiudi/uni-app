<template>
  <view class="profile-page">
    <view
      class="profile-page__header"
      :style="{ paddingTop: statusBarHeight + 'px' }"
    >
      <view class="profile-page__header-content">
        <text class="profile-page__header-title">我的</text>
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

      <!-- 已登录：用户信息 -->
      <view v-else class="user-card">
        <!-- 头像区域 -->
        <button
          class="user-card__avatar-btn"
          open-type="chooseAvatar"
          @chooseavatar="onChooseAvatar"
        >
          <image
            v-if="userStore.userInfo?.avatarUrl"
            class="user-card__avatar-img"
            :src="userStore.userInfo.avatarUrl"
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
        </button>

        <!-- 昵称区域 -->
        <view class="user-card__info">
          <input
            class="user-card__name-input"
            type="nickname"
            v-model="nickName"
            placeholder="点击获取昵称"
            @blur="onNicknameInput"
          />
          <view class="user-card__tags">
            <view class="user-card__tag" v-if="userStore.isVip">
              <text class="user-card__tag-text">会员</text>
            </view>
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
          <text class="menu-item__hint">{{
            allergyCount > 0 ? `${allergyCount} 项过敏原` : "未设置"
          }}</text>
          <view class="chevron-right menu-item__arrow"></view>
        </view>
        <view class="menu-item tap-scale" @tap="goFavorite">
          <view class="menu-item__icon menu-item__icon--fav">
            <image
              class="menu-ico-img"
              :src="icons.heartAmber"
              mode="aspectFit"
            ></image>
          </view>
          <text class="menu-item__text">我的收藏</text>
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
          <text class="menu-item__text">关于智味</text>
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
        <text class="profile-page__footer-text"
          >智味 v1.0.0 · 让每一餐都有灵感</text
        >
      </view>
    </scroll-view>
    <TabBar active="profile" />
  </view>
</template>

<script>
import { useUserStore } from "../../stores/user";
import { getHealthProfile } from "../../utils/request";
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
      nickName: '',
      icons: {
        heart: "/static/icons/icon-heart.svg",
        heartAmber: "/static/icons/icon-heart-amber.svg",
        info: "/static/icons/icon-info.svg",
        logout: "/static/icons/icon-logout.svg",
      },
    };
  },
  onShow() {
    if (this.userStore.isLoggedIn) {
      this.fetchHealthProfile();
      // 初始化昵称
      this.nickName = this.userStore.userInfo?.nickName || '';
    }
  },
  methods: {
    async fetchHealthProfile() {
      try {
        const res = await getHealthProfile();
        this.allergyCount = res.data?.allergies?.length || 0;
        uni.setStorageSync("allergies", res.data?.allergies || []);
      } catch (err) {
        console.error("获取健康档案失败:", err);
      }
    },
    // 选择头像回调
    async onChooseAvatar(e) {
      const avatarUrl = e.detail.avatarUrl;
      try {
        await this.userStore.updateUserProfile({ avatarUrl });
        uni.showToast({ title: '头像更新成功', icon: 'success' });
      } catch (err) {
        uni.showToast({ title: '头像更新失败', icon: 'none' });
      }
    },
    // 昵称输入失焦回调
    async onNicknameInput(e) {
      const nickName = e.detail.value;
      if (nickName && nickName !== this.userStore.userInfo?.nickName) {
        try {
          await this.userStore.updateUserProfile({ nickName });
          uni.showToast({ title: '昵称更新成功', icon: 'success' });
        } catch (err) {
          uni.showToast({ title: '昵称更新失败', icon: 'none' });
        }
      }
    },
    goLogin() {
      uni.navigateTo({ url: "/pages/login/login" });
    },
    goHealthProfile() {
      uni.navigateTo({ url: "/pages/profile/health-profile" });
    },
    goFavorite() {
      uni.switchTab({ url: "/pages/favorite/favorite" });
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
        title: "关于智味",
        content:
          "智味是一款 AI 智能菜谱小程序，拍下食材即可生成个性化菜谱。\n\n如有问题，请反馈至：support@zhiwei.app",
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
    padding: 64rpx 0 160rpx;
    text-align: center;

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

    &-btn {
      flex-shrink: 0;
      width: 96rpx;
      height: 96rpx;
      padding: 0;
      margin: 0;
      background: transparent;
      border: none;
      border-radius: 50%;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;

      &::after {
        display: none;
      }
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

  &__name-input {
    font-size: var(--font-lg);
    font-weight: var(--weight-bold);
    color: var(--color-ink);
    background: transparent;
    border: none;
    padding: 0;
    margin: 0;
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
