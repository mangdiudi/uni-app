<template>
  <view class="login-container">
    <!-- Logo区域 -->
    <view class="logo-section animate-fadeIn">
      <view class="logo-wrapper">
        <text class="logo-text">约</text>
      </view>
      <text class="app-name">Boka</text>
      <text class="app-slogan">社交预约 · 智能生活 · 便捷服务</text>
    </view>

    <!-- 登录表单区域 -->
    <view class="login-section animate-slideUp">
      <!-- 头像选择 -->
      <view class="avatar-section">
        <view class="avatar-btn" @click="onChooseAvatar">
          <image class="avatar-image" :src="avatarUrl || '/static/avatar-default.png'" mode="aspectFill" />
          <view class="avatar-mask">
            <image src="/static/icons/icon-camera.svg" class="camera-icon" mode="aspectFit" />
          </view>
        </view>
        <text class="avatar-hint">点击选择头像（可选）</text>
      </view>

      <!-- 昵称输入 -->
      <view class="nickname-section">
        <text class="label">昵称</text>
        <input class="nickname-input" type="text" placeholder="选填，不填默认“微信用户”" v-model="nickName" />
      </view>

      <!-- 微信一键登录 -->
      <button class="wx-login-btn" @click="onWxLogin" :loading="loading">
        <image src="/static/icons/icon-wechat.svg" class="login-btn-icon" mode="aspectFit" />
        <text class="btn-text">微信一键登录</text>
      </button>

      <!-- 手机号登录 -->
      <button class="phone-login-btn" @click="onPhoneLogin">
        <image src="/static/icons/icon-phone.svg" class="login-btn-icon" mode="aspectFit" />
        <text class="btn-text">手机号登录</text>
      </button>

      <!-- 协议勾选 -->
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

    <!-- 底部商家入驻 -->
    <view class="footer-section animate-fadeIn" v-if="merchantEnabled">
      <view class="divider-line">
        <view class="line"></view>
        <text class="divider-text">我是商家</text>
        <view class="line"></view>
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
      isAgreed: false
    }
  },
  computed: {
    merchantEnabled() {
      const featureStore = useFeatureStore()
      return featureStore.merchantEnabled
    }
  },
  methods: {
    onChooseAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          this.avatarUrl = res.tempFilePaths[0]
        }
      })
    },
    async onWxLogin() {
      if (!this.isAgreed) {
        uni.showToast({ title: '请同意用户协议', icon: 'none' })
        return
      }

      this.loading = true
      try {
        // 第一步：获取微信登录 code
        console.log('[登录] 开始获取微信登录code...')
        const loginRes = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('获取登录凭证超时，请检查网络后重试')), 10000)
          uni.login({
            provider: 'weixin',
            success: (res) => { clearTimeout(timer); resolve(res) },
            fail: (err) => { clearTimeout(timer); reject(err) }
          })
        })
        const code = loginRes.code
        console.log('[登录] 获取code成功:', code)

        // 第二步：用 code 换取后端 token
        console.log('[登录] 正在请求后端登录接口...')
        const res = await wxLogin(code)
        console.log('[登录] 后端返回:', JSON.stringify(res))

        if (!res.success) {
          throw new Error(res.errMsg || '微信登录失败，请重试')
        }

        // 保存 token
        const userStore = useUserStore()
        userStore.setToken(res.data.token)

        // 如果用户填了昵称就更新，否则用后端返回的
        const userInfo = {
          nickName: this.nickName || res.data.userInfo.nickName || '微信用户',
          avatarUrl: this.avatarUrl || res.data.userInfo.avatarUrl || '/static/avatar-default.png'
        }

        // 如果用户选了本地头像，上传
        if (this.avatarUrl && !this.avatarUrl.startsWith('http')) {
          try {
            const uploadRes = await uploadFile(this.avatarUrl, { type: 'avatar' })
            userInfo.avatarUrl = uploadRes.data.url
          } catch (e) {
            console.log('头像上传失败，使用默认头像', e)
          }
        }

        // 更新用户信息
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
        // 手机号登录也通过微信登录流程（获取openid后绑定手机号）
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
.login-container {
  min-height: 100vh; background: linear-gradient(180deg, #5B7FFF 0%, #7C5CFC 40%, #ffffff 40%);
  display: flex; flex-direction: column; padding: 0 60rpx;
}
.logo-section { display: flex; flex-direction: column; align-items: center; padding-top: 180rpx; margin-bottom: 100rpx; }
.logo-wrapper {
  width: 160rpx; height: 160rpx; background: #ffffff; border-radius: 40rpx;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.2); margin-bottom: 32rpx;
}
.logo-text {
  font-size: 72rpx; font-weight: 700;
  background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%);
  -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
}
.app-name { font-size: 48rpx; font-weight: 700; color: #ffffff; margin-bottom: 16rpx; }
.app-slogan { font-size: 26rpx; color: rgba(255, 255, 255, 0.8); }
.login-section { width: 100%; }
.avatar-section { display: flex; flex-direction: column; align-items: center; margin-bottom: 40rpx; }
.avatar-btn {
  width: 160rpx; height: 160rpx; border-radius: 50%; padding: 0; margin: 0;
  background: transparent; border: none; position: relative; overflow: hidden;
}
.avatar-image { width: 100%; height: 100%; border-radius: 50%; }
.avatar-mask {
  position: absolute; bottom: 0; left: 0; right: 0; height: 48rpx;
  background: rgba(0, 0, 0, 0.5); display: flex; align-items: center; justify-content: center;
}
.avatar-hint { font-size: 24rpx; color: #999999; margin-top: 16rpx; }
.camera-icon { width: 28rpx; height: 28rpx; }
.login-btn-icon { width: 36rpx; height: 36rpx; flex-shrink: 0; }
.nickname-section {
  display: flex; align-items: center; background: #ffffff; border-radius: 50rpx;
  padding: 0 32rpx; height: 100rpx; margin-bottom: 30rpx; border: 2rpx solid #E8E8E8;
}
.nickname-section .label { font-size: 30rpx; color: #333333; margin-right: 24rpx; white-space: nowrap; }
.nickname-input { flex: 1; font-size: 30rpx; color: #333333; }
.wx-login-btn {
  display: flex; align-items: center; justify-content: center; gap: 12rpx; width: 100%; height: 100rpx;
  background: linear-gradient(135deg, #07C160 0%, #06AD56 100%); border-radius: 50rpx;
  border: none; margin-bottom: 30rpx; box-shadow: 0 8rpx 30rpx rgba(7, 193, 96, 0.35);
}
.wx-login-btn:active { transform: scale(0.98); }
.wx-login-btn .btn-text { font-size: 32rpx; font-weight: 600; color: #ffffff; }
.phone-login-btn {
  display: flex; align-items: center; justify-content: center; gap: 12rpx; width: 100%; height: 100rpx;
  background: #ffffff; border: 2rpx solid #5B7FFF; border-radius: 50rpx; margin-bottom: 40rpx;
}
.phone-login-btn .btn-text { font-size: 32rpx; font-weight: 600; color: #5B7FFF; }
.agreement { display: flex; justify-content: center; margin-bottom: 60rpx; }
.agreement-label { display: flex; align-items: center; }
.agreement-text { font-size: 24rpx; color: #999999; }
.link { color: #5B7FFF; }
.footer-section { margin-top: auto; padding-bottom: 80rpx; }
.divider-line { display: flex; align-items: center; justify-content: center; margin-bottom: 40rpx; }
.divider-line .line { width: 120rpx; height: 1rpx; background: #E0E0E0; }
.divider-text { font-size: 24rpx; color: #CCCCCC; margin: 0 24rpx; }
.merchant-entry { display: flex; align-items: center; justify-content: center; gap: 8rpx; padding: 20rpx; }
.entry-text { font-size: 28rpx; color: #666666; }
</style>
