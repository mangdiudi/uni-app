<template>
  <view class="login-page">
    <!-- Aurora ambient background -->
    <view class="aurora">
      <view class="aurora-blob blob-1"></view>
      <view class="aurora-blob blob-2"></view>
      <view class="aurora-blob blob-3"></view>
      <view class="aurora-blob blob-4"></view>
    </view>

    <!-- Content wrapper for vertical centering -->
    <view class="login-content">
    <!-- Brand -->
    <view class="brand animate-fadeIn">
      <view class="brand-mark">
        <text class="brand-glyph">约</text>
        <view class="mark-ring"></view>
      </view>
      <text class="brand-name">Boka</text>
      <text class="brand-tag">社交预约 · 智能生活 · 便捷服务</text>
    </view>

    <!-- Form card -->
    <view class="form-card animate-slideUp">
      <view class="card-accent"></view>

      <!-- Avatar (optional) -->
      <view class="avatar-row">
        <button class="avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
          <image class="avatar-img" :src="avatarUrl || '/static/avatar-default.png'" mode="aspectFill" />
          <view class="avatar-cam">
            <image src="/static/icons/icon-camera.svg" class="cam-icon" mode="aspectFit" />
          </view>
        </button>
        <text class="avatar-tip">点击设置头像 · 选填</text>
      </view>

      <!-- Nickname (optional) -->
      <view class="field">
        <text class="field-label">昵称</text>
        <input class="field-input" type="nickname" placeholder="选填，不填默认「微信用户」" placeholder-class="ph" v-model="nickName" :focus="nickNameFocus" @blur="onNickNameBlur" />
      </view>

      <!-- WeChat login -->
      <button class="btn btn-wechat" open-type="chooseAvatar" @chooseavatar="onWxLoginAvatar" :loading="loading">
        <image src="/static/icons/icon-wechat.svg" class="btn-ico" mode="aspectFit" />
        <text class="btn-label">微信一键登录</text>
      </button>

      <!-- Phone login -->
      <button class="btn btn-phone" @click="onPhoneLogin">
        <image src="/static/icons/icon-phone.svg" class="btn-ico" mode="aspectFit" />
        <text class="btn-label">手机号登录</text>
      </button>

      <!-- Agreement -->
      <view class="agreement">
        <label class="agreement-label">
          <checkbox :checked="isAgreed" @click="isAgreed = !isAgreed" color="#5B7FFF" />
          <text class="agreement-text">
            登录即表示同意
            <text class="link">《用户协议》</text>和<text class="link">《隐私政策》</text>
          </text>
        </label>
      </view>
    </view>
    </view>

    <!-- Merchant entry -->
    <view class="footer animate-fadeIn" v-if="merchantEnabled">
      <view class="divider">
        <view class="divider-line"></view>
        <text class="divider-text">我是商家</text>
        <view class="divider-line"></view>
      </view>
      <view class="merchant-entry" @click="goMerchantEntry">
        <text class="entry-text">商家入驻</text>
        <view class="chevron-right"></view>
      </view>
    </view>
  </view>
</template>

<script>
import { useUserStore } from '../../stores/user'
import { useFeatureStore } from '../../stores/features'
import { wxLogin, updateUserInfo, uploadFile } from '../../utils/request'

export default {
  data() {
    return {
      loading: false,
      avatarUrl: '',
      nickName: '',
      isAgreed: false,
      nickNameFocus: false,
      awaitingNickname: false,
      avatarNeedUpload: false
    }
  },
  computed: {
    merchantEnabled() {
      const featureStore = useFeatureStore()
      return featureStore.merchantEnabled
    }
  },
  methods: {
    onChooseAvatar(e) {
      if (e.detail.avatarUrl) {
        this.avatarUrl = e.detail.avatarUrl
        this.avatarNeedUpload = true
      }
    },
    onNickNameBlur(e) {
      if (e.detail.value) {
        this.nickName = e.detail.value
      }
      this.nickNameFocus = false
      if (this.awaitingNickname) {
        this.awaitingNickname = false
        this.onWxLogin()
      }
    },
    onWxLoginAvatar(e) {
      if (e.detail.avatarUrl) {
        this.avatarUrl = e.detail.avatarUrl
        this.avatarNeedUpload = true
      }
      if (!this.isAgreed) {
        uni.showToast({ title: '请同意用户协议', icon: 'none' })
        return
      }
      if (!this.nickName) {
        this.awaitingNickname = true
        this.nickNameFocus = true
        uni.showToast({ title: '头像已选择，请点击昵称选择微信昵称', icon: 'none' })
        return
      }
      this.onWxLogin()
    },
    async onWxLogin() {
      if (!this.isAgreed) {
        uni.showToast({ title: '请同意用户协议', icon: 'none' })
        return
      }

      this.loading = true
      try {
        const loginRes = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('获取登录凭证超时，请检查网络后重试')), 10000)
          uni.login({
            provider: 'weixin',
            success: (res) => { clearTimeout(timer); resolve(res) },
            fail: (err) => { clearTimeout(timer); reject(err) }
          })
        })
        const code = loginRes.code

        const res = await wxLogin(code)
        if (!res.success) {
          throw new Error(res.errMsg || '微信登录失败，请重试')
        }

        const userStore = useUserStore()
        userStore.setToken(res.data.token)

        const userInfo = {
          nickName: this.nickName || res.data.userInfo.nickName || '微信用户',
          avatarUrl: this.avatarUrl || res.data.userInfo.avatarUrl || '/static/avatar-default.png'
        }

        console.log('[登录] avatarNeedUpload:', this.avatarNeedUpload, 'avatarUrl:', this.avatarUrl)
        if (this.avatarNeedUpload && this.avatarUrl) {
          this.avatarNeedUpload = false
          try {
            const uploadRes = await uploadFile(this.avatarUrl, { type: 'avatar' })
            console.log('[登录] 头像上传成功:', JSON.stringify(uploadRes))
            userInfo.avatarUrl = uploadRes.data.url || uploadRes.data
          } catch (e) {
            console.log('[登录] 头像上传失败:', e)
            uni.showToast({ title: '头像上传失败，将使用默认头像', icon: 'none' })
            userInfo.avatarUrl = '/static/avatar-default.png'
          }
        }
        console.log('[登录] 最终 userInfo:', JSON.stringify(userInfo))

        try {
          const saveRes = await updateUserInfo(userInfo)
          console.log('[登录] updateUserInfo 返回:', JSON.stringify(saveRes))
          if (saveRes.success && saveRes.data) {
            userStore.setUserInfo({ ...userInfo, ...saveRes.data })
          } else {
            userStore.setUserInfo({ ...userInfo, ...res.data.userInfo })
          }
        } catch (e) {
          console.log('[登录] updateUserInfo 失败:', e)
          userStore.setUserInfo({ ...userInfo, ...res.data.userInfo })
        }

        uni.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => uni.switchTab({ url: '/pages/index/index' }), 1500)
      } catch (err) {
        console.error('登录失败', err)
        uni.showToast({ title: err.message || '登录失败，请重试', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    async onPhoneLogin() {
      if (!this.avatarUrl) return uni.showToast({ title: '请选择头像', icon: 'none' })
      if (!this.nickName) return uni.showToast({ title: '请输入昵称', icon: 'none' })
      if (!this.isAgreed) return uni.showToast({ title: '请同意用户协议', icon: 'none' })
      this.loading = true
      try {
        const loginRes = await new Promise((resolve, reject) => {
          uni.login({ provider: 'weixin', success: resolve, fail: reject })
        })
        const res = await wxLogin(loginRes.code)
        if (res.success) {
          const userStore = useUserStore()
          userStore.setToken(res.data.token)
          const userInfo = { nickName: this.nickName || '用户' }
          try {
            const saveRes = await updateUserInfo(userInfo)
            if (saveRes.success && saveRes.data) {
              userStore.setUserInfo(saveRes.data)
            } else {
              userStore.setUserInfo({ ...userInfo, ...res.data.userInfo })
            }
          } catch (e) {
            userStore.setUserInfo({ ...userInfo, ...res.data.userInfo })
          }
          uni.showToast({ title: '登录成功', icon: 'success' })
          setTimeout(() => uni.switchTab({ url: '/pages/index/index' }), 1500)
        } else {
          throw new Error(res.errMsg || '登录失败')
        }
      } catch (err) {
        console.error('手机号登录失败', err)
        uni.showToast({ title: err.message || '登录失败，请重试', icon: 'none' })
      } finally {
        this.loading = false
      }
    },
    goMerchantEntry() {
      uni.navigateTo({ url: '/pages/merchant/entry/entry' })
    }
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: linear-gradient(165deg, #3D5BFF 0%, #5B7FFF 28%, #6B5CF5 58%, #4A3FB8 100%);
  display: flex; flex-direction: column;
  padding: 0 56rpx;
  padding-top: var(--status-bar-height, 44rpx);
  position: relative; overflow: hidden;
  box-sizing: border-box;
}

/* Aurora ambient blobs — signature drift */
.aurora { position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
.aurora-blob { position: absolute; border-radius: 50%; filter: blur(70rpx); }
.blob-1 { width: 520rpx; height: 520rpx; background: rgba(255,255,255,0.22); top: -140rpx; right: -120rpx; animation: drift1 13s ease-in-out infinite; }
.blob-2 { width: 420rpx; height: 420rpx; background: rgba(140,110,255,0.40); top: 180rpx; left: -140rpx; animation: drift2 15s ease-in-out infinite; }
.blob-3 { width: 380rpx; height: 380rpx; background: rgba(91,160,255,0.30); bottom: 60rpx; right: -100rpx; animation: drift3 17s ease-in-out infinite; }
.blob-4 { width: 300rpx; height: 300rpx; background: rgba(255,255,255,0.14); top: 520rpx; right: 80rpx; animation: drift1 19s ease-in-out infinite reverse; }

@keyframes drift1 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-30rpx,40rpx) scale(1.08); } }
@keyframes drift2 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(40rpx,-30rpx) scale(1.06); } }
@keyframes drift3 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-26rpx,-36rpx) scale(1.1); } }

/* Content wrapper */
.login-content { flex: 1; display: flex; flex-direction: column; justify-content: center; position: relative; z-index: 2; }

/* Brand */
.brand { display: flex; flex-direction: column; align-items: center; margin-bottom: 48rpx; position: relative; z-index: 2; }
.brand-mark {
  width: 148rpx; height: 148rpx; border-radius: 38rpx;
  background: rgba(255,255,255,0.16); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px);
  border: 1rpx solid rgba(255,255,255,0.35);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 24rpx 60rpx rgba(30,40,90,0.30), inset 0 1rpx 0 rgba(255,255,255,0.4);
  margin-bottom: 30rpx; position: relative;
}
.mark-ring {
  position: absolute; inset: -10rpx; border-radius: 46rpx;
  border: 1rpx solid rgba(255,255,255,0.18); pointer-events: none;
}
.brand-glyph { font-size: 70rpx; font-weight: 700; color: #fff; line-height: 1; }
.brand-name { font-size: 60rpx; font-weight: 700; color: #fff; letter-spacing: 3rpx; margin-bottom: 14rpx; }
.brand-tag { font-size: 24rpx; color: rgba(255,255,255,0.78); letter-spacing: 1rpx; }

/* Form card */
.form-card {
  width: 100%; background: #ffffff; border-radius: 36rpx;
  padding: 56rpx 44rpx 44rpx; position: relative; z-index: 2;
  box-shadow: 0 32rpx 90rpx rgba(40,50,120,0.38); box-sizing: border-box;
}
.card-accent {
  position: absolute; top: 0; left: 50%; transform: translateX(-50%);
  width: 120rpx; height: 6rpx; border-radius: 0 0 6rpx 6rpx;
  background: linear-gradient(90deg, #5B7FFF, #7C5CFC);
}

/* Avatar */
.avatar-row { display: flex; flex-direction: column; align-items: center; margin-bottom: 40rpx; }
.avatar-btn {
  width: 132rpx; height: 132rpx; border-radius: 50%; position: relative; overflow: hidden;
  padding: 0; margin: 0; background: transparent; border: 4rpx solid #EEF1FF; line-height: 1;
  box-shadow: 0 10rpx 28rpx rgba(91,127,255,0.16);
}
.avatar-btn::after { border: none; }
.avatar-img { width: 100%; height: 100%; border-radius: 50%; }
.avatar-cam {
  position: absolute; bottom: 0; left: 0; right: 0; height: 40rpx;
  background: rgba(0,0,0,0.42); display: flex; align-items: center; justify-content: center;
}
.cam-icon { width: 24rpx; height: 24rpx; }
.avatar-tip { font-size: 22rpx; color: #B0B5C8; margin-top: 16rpx; }

/* Field */
.field { margin-bottom: 30rpx; }
.field-label { font-size: 26rpx; color: #8A90A6; letter-spacing: 1rpx; margin-bottom: 14rpx; display: block; }
.field-input {
  width: 100%; height: 92rpx; background: #F5F6FB; border: 2rpx solid transparent;
  border-radius: 22rpx; padding: 0 28rpx; font-size: 30rpx; color: #1A1A2E; box-sizing: border-box;
  transition: all 0.25s ease;
}
.field-input:focus { border-color: #5B7FFF; background: #fff; box-shadow: 0 0 0 6rpx rgba(91,127,255,0.10); }
.ph { color: #C0C4D2; }

/* Buttons */
.btn {
  display: flex; align-items: center; justify-content: center; gap: 12rpx;
  width: 100%; height: 96rpx; border-radius: 26rpx; border: none;
  margin-bottom: 20rpx; position: relative; overflow: hidden; transition: transform 0.15s ease, box-shadow 0.2s ease;
  box-sizing: border-box;
}
.btn-wechat { background: linear-gradient(135deg, #07C160 0%, #06AD56 100%); box-shadow: 0 14rpx 30rpx rgba(7,193,96,0.32); }
.btn-wechat::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 50%; background: linear-gradient(180deg, rgba(255,255,255,0.18) 0%, transparent 100%); pointer-events: none; }
.btn-phone { background: #F5F6FB; border: 2rpx solid #5B7FFF; box-shadow: 0 6rpx 18rpx rgba(91,127,255,0.12); }
.btn:active { transform: scale(0.97); }
.btn-ico { width: 36rpx; height: 36rpx; flex-shrink: 0; }
.btn-label { font-size: 32rpx; font-weight: 600; }
.btn-wechat .btn-label { color: #fff; }
.btn-phone .btn-label { color: #5B7FFF; }

/* Agreement */
.agreement { display: flex; justify-content: center; margin-top: 36rpx; }
.agreement-label { display: flex; align-items: center; }
.agreement-text { font-size: 23rpx; color: #9A9FB2; }
.link { color: #5B7FFF; }

/* Footer */
.footer { margin-top: auto; padding-top: 56rpx; padding-bottom: calc(64rpx + env(safe-area-inset-bottom)); position: relative; z-index: 2; }
.divider { display: flex; align-items: center; justify-content: center; margin-bottom: 28rpx; }
.divider-line { width: 100rpx; height: 1rpx; background: rgba(255,255,255,0.3); }
.divider-text { font-size: 23rpx; color: rgba(255,255,255,0.7); margin: 0 24rpx; letter-spacing: 1rpx; }
.merchant-entry { display: flex; align-items: center; justify-content: center; gap: 8rpx; padding: 18rpx; }
.entry-text { font-size: 28rpx; color: rgba(255,255,255,0.88); }
.merchant-entry .chevron-right { border-color: rgba(255,255,255,0.7); }
</style>
