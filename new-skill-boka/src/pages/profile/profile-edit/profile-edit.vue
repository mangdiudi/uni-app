<template>
  <view class="page-container">
    <!-- 头像区域 -->
    <view class="avatar-section" @click="onChangeAvatar">
      <view class="avatar-wrap">
        <image :src="formData.avatarUrl || '/static/avatar-default.png'" mode="aspectFill" class="avatar-img"></image>
        <view class="avatar-edit-badge"><image src="/static/icons/icon-camera.svg" class="camera-badge-icon" mode="aspectFit" /></view>
      </view>
      <text class="avatar-hint">点击更换头像</text>
    </view>

    <!-- 表单 -->
    <view class="form-card">
      <view class="form-item">
        <text class="form-label gradient-text">昵称</text>
        <input class="form-input" v-model="formData.nickName" placeholder="请输入昵称" maxlength="20" />
      </view>
      <view class="form-item">
        <text class="form-label gradient-text">性别</text>
        <view class="gender-options">
          <view :class="['gender-item', formData.gender === 1 ? 'selected' : '']" @click="formData.gender = 1">
            <image src="/static/icons/icon-male.svg" class="gender-icon" mode="aspectFit" /><text>男</text>
          </view>
          <view :class="['gender-item', formData.gender === 2 ? 'selected' : '']" @click="formData.gender = 2">
            <image src="/static/icons/icon-female.svg" class="gender-icon" mode="aspectFit" /><text>女</text>
          </view>
          <view :class="['gender-item', formData.gender === 0 ? 'selected' : '']" @click="formData.gender = 0">
            <image src="/static/icons/icon-neutral.svg" class="gender-icon" mode="aspectFit" /><text>保密</text>
          </view>
        </view>
      </view>
      <view class="form-item">
        <text class="form-label gradient-text">手机号</text>
        <input class="form-input" v-model="formData.phone" placeholder="请输入手机号" type="number" maxlength="11" />
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="bottom-bar">
      <button class="btn-save" @click="onSave" :loading="saving">保存修改</button>
    </view>
  </view>
</template>

<script>
import { useUserStore } from '@/stores/user'
import { getUserInfo, updateUserInfo, uploadFile } from '@/utils/request'

export default {
  data() {
    return {
      formData: {
        nickName: '',
        avatarUrl: '',
        gender: 0,
        phone: ''
      },
      saving: false
    }
  },
  onLoad() {
    this.loadProfile()
  },
  methods: {
    async loadProfile() {
      const userStore = useUserStore()
      const storeInfo = userStore.userInfo || {}
      try {
        const res = await getUserInfo()
        console.log('[编辑资料] getUserInfo 返回:', JSON.stringify(res))
        console.log('[编辑资料] storeInfo:', JSON.stringify(storeInfo))
        if (res.success && res.data) {
          const d = res.data
          this.formData = {
            nickName: d.nickName || storeInfo.nickName || '',
            avatarUrl: d.avatarUrl || storeInfo.avatarUrl || '',
            gender: d.gender || storeInfo.gender || 0,
            phone: d.phone || storeInfo.phone || ''
          }
        } else {
          this.formData = {
            nickName: storeInfo.nickName || '',
            avatarUrl: storeInfo.avatarUrl || '',
            gender: storeInfo.gender || 0,
            phone: storeInfo.phone || ''
          }
        }
      } catch (e) {
        console.error('加载资料失败:', e)
        this.formData = {
          nickName: storeInfo.nickName || '',
          avatarUrl: storeInfo.avatarUrl || '',
          gender: storeInfo.gender || 0,
          phone: storeInfo.phone || ''
        }
      }
    },
    onChangeAvatar() {
      uni.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: async (res) => {
          const tempPath = res.tempFilePaths[0]
          uni.showLoading({ title: '上传中...' })
          try {
            const uploadRes = await uploadFile(tempPath, { type: 'avatar' })
            uni.hideLoading()
            if (uploadRes && uploadRes.data) {
              this.formData.avatarUrl = uploadRes.data.url || uploadRes.data
              uni.showToast({ title: '头像已更换', icon: 'success' })
            }
          } catch (e) {
            uni.hideLoading()
            uni.showToast({ title: '上传失败', icon: 'none' })
          }
        }
      })
    },
    async onSave() {
      if (!this.formData.nickName.trim()) {
        uni.showToast({ title: '请输入昵称', icon: 'none' })
        return
      }
      this.saving = true
      try {
        const res = await updateUserInfo({
          nickName: this.formData.nickName,
          avatarUrl: this.formData.avatarUrl,
          gender: this.formData.gender,
          phone: this.formData.phone
        })
        if (res && res.success !== false) {
          const userStore = useUserStore()
          userStore.setUserInfo({
            ...userStore.userInfo,
            nickName: this.formData.nickName,
            avatarUrl: this.formData.avatarUrl,
            gender: this.formData.gender,
            phone: this.formData.phone
          })
          uni.showToast({ title: '保存成功', icon: 'success' })
          setTimeout(() => { uni.navigateBack() }, 1000)
        } else {
          uni.showToast({ title: res?.errMsg || '保存失败', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '网络错误', icon: 'none' })
      } finally {
        this.saving = false
      }
    }
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; padding-bottom: 180rpx; }
.avatar-section { display: flex; flex-direction: column; align-items: center; padding: 60rpx 0 40rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); }
.avatar-wrap { width: 160rpx; height: 160rpx; border-radius: 50%; overflow: hidden; position: relative; border: 6rpx solid rgba(255,255,255,0.5); box-shadow: 0 8rpx 30rpx rgba(0,0,0,0.2); }
.avatar-img { width: 100%; height: 100%; }
.avatar-edit-badge { position: absolute; bottom: 0; right: 0; width: 48rpx; height: 48rpx; background: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4rpx 12rpx rgba(0,0,0,0.15); }
.camera-badge-icon { width: 24rpx; height: 24rpx; }
.avatar-hint { font-size: 24rpx; color: rgba(255,255,255,0.8); margin-top: 16rpx; }
.form-card { margin: 24rpx 30rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; padding: 8rpx 32rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.form-item { padding: 28rpx 0; border-bottom: 1rpx solid #F5F5F5; }
.form-item:last-child { border-bottom: none; }
.form-label { font-size: 28rpx; font-weight: 500; color: #333; margin-bottom: 16rpx; display: block; }
.form-input { width: 100%; height: 80rpx; background: #F8F9FB; border-radius: 12rpx; padding: 0 20rpx; font-size: 28rpx; box-sizing: border-box; border: 2rpx solid transparent; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.form-input:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15), 0 8rpx 30rpx rgba(91,127,255,0.12); }
.gender-options { display: flex; gap: 16rpx; }
.gender-item { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8rpx; padding: 20rpx; background: #F8F9FB; border-radius: 12rpx; font-size: 28rpx; border: 2rpx solid transparent; }
.gender-icon { width: 32rpx; height: 32rpx; flex-shrink: 0; }
.gender-item.selected { background: rgba(91,127,255,0.1); border-color: #5B7FFF; color: #5B7FFF; }
.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 24rpx 30rpx; padding-bottom: calc(24rpx + env(safe-area-inset-bottom)); background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border-top: 1rpx solid rgba(255,255,255,0.5); box-shadow: 0 -4rpx 20rpx rgba(91,127,255,0.08); }
.btn-save { width: 100%; height: 96rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 48rpx; font-size: 32rpx; font-weight: 600; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.4); position: relative; overflow: hidden; }
.btn-save::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 50%; background: linear-gradient(180deg, rgba(255,255,255,0.15), transparent); border-radius: 48rpx 48rpx 0 0; }
.btn-save:active { box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.5); transform: scale(0.97); }
</style>
