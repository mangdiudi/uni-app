<template>
  <view class="page-container">
    <view class="page-header">
      <text class="page-title">商家入驻申请</text>
      <text class="page-subtitle">填写店铺信息，开始接单</text>
    </view>

    <view class="form-section">
      <!-- Logo -->
      <view class="form-item">
        <text class="form-label">店铺Logo <text class="required">*</text></text>
        <view class="logo-upload" @click="onChooseLogo">
          <image v-if="formData.logo" class="logo-preview" :src="formData.logo" mode="aspectFill" />
          <view v-else class="logo-placeholder">
            <image src="/static/icons/icon-camera-gray.svg" class="logo-camera-icon" mode="aspectFit" />
            <text class="placeholder-text">上传Logo</text>
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">店铺名称 <text class="required">*</text></text>
        <input class="form-input" placeholder="请输入店铺名称" v-model="formData.name" />
      </view>

      <view class="form-item">
        <text class="form-label">店铺类型 <text class="required">*</text></text>
        <picker mode="selector" :range="typeList" range-key="name" :value="typeIndex" @change="onTypeChange">
          <view class="picker-value">
            <text>{{ typeIndex >= 0 ? typeList[typeIndex].name : '请选择店铺类型' }}</text>
            <view class="chevron-right"></view>
          </view>
        </picker>
      </view>

      <view class="form-item">
        <text class="form-label">联系电话 <text class="required">*</text></text>
        <input class="form-input" type="number" placeholder="请输入联系电话" v-model="formData.phone" />
      </view>

      <view class="form-item">
        <text class="form-label">详细地址 <text class="required">*</text></text>
        <textarea class="form-textarea" placeholder="请输入详细地址" v-model="formData.address" />
      </view>

      <view class="form-item">
        <text class="form-label">营业时间 <text class="required">*</text></text>
        <view class="time-range">
          <picker mode="time" :value="formData.openTime" @change="onOpenTimeChange">
            <view class="time-picker"><text>{{ formData.openTime || '开始时间' }}</text></view>
          </picker>
          <text class="time-separator">至</text>
          <picker mode="time" :value="formData.closeTime" @change="onCloseTimeChange">
            <view class="time-picker"><text>{{ formData.closeTime || '结束时间' }}</text></view>
          </picker>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">店铺照片 <text class="required">*</text></text>
        <view class="photos-grid">
          <view class="photo-item" v-for="(img, idx) in formData.images" :key="idx">
            <image class="photo-image" :src="img" mode="aspectFill" />
            <view class="photo-delete" @click.stop="onDeletePhoto(idx)"><text>✕</text></view>
          </view>
          <view class="photo-add" v-if="formData.images.length < 6" @click="onChoosePhotos">
            <text style="font-size: 48rpx; color: #CCC">＋</text>
            <text class="add-text">添加照片</text>
          </view>
        </view>
        <text class="form-hint">最多上传6张店铺环境照片</text>
      </view>

      <view class="form-item">
        <text class="form-label">店铺介绍</text>
        <textarea class="form-textarea large" placeholder="请介绍您的店铺特色、服务理念等" v-model="formData.description" maxlength="500" />
        <text class="form-hint">已有 {{ formData.description.length || 0 }}/500 字</text>
      </view>

      <view class="form-item">
        <text class="form-label">服务项目</text>
        <view class="services-list">
          <view class="service-tag" v-for="(s, idx) in formData.serviceTags" :key="idx">
            <text>{{ s }}</text>
            <text class="tag-delete" @click="onDeleteService(idx)">×</text>
          </view>
          <view class="service-add" @click="onAddService"><text>＋ 添加</text></view>
        </view>
      </view>
    </view>

    <view class="submit-section">
      <button class="submit-btn" @click="onSubmit" :disabled="loading">
        <text>{{ loading ? '提交中...' : '提交入驻申请' }}</text>
      </button>
      <text class="submit-hint">提交后将由管理员审核，审核通过后即可开始接单</text>
    </view>

    <!-- 添加服务弹窗 -->
    <view class="modal-mask" v-if="showServiceModal" @click="onCloseServiceModal">
      <view class="modal-content" @click.stop>
        <view class="modal-header">
          <text class="modal-title">添加服务项目</text>
          <text class="modal-close" @click="onCloseServiceModal">×</text>
        </view>
        <input class="modal-input" placeholder="请输入服务项目名称" v-model="newService" />
        <view class="modal-footer">
          <button class="modal-btn cancel" @click="onCloseServiceModal">取消</button>
          <button class="modal-btn confirm" @click="onConfirmAddService">确定</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getMerchantTypes, createMerchant, uploadFile } from '@/utils/request'

export default {
  data() {
    return {
      loading: false, submitting: false,
      typeList: [], typeIndex: -1,
      formData: {
        logo: '', name: '', typeId: '', phone: '', address: '',
        openTime: '', closeTime: '', images: [], description: '', serviceTags: []
      },
      showServiceModal: false, newService: ''
    }
  },
  onLoad() { this.loadMerchantTypes() },
  methods: {
    async loadMerchantTypes() {
      try {
        const res = await getMerchantTypes()
        if (res.success) this.typeList = res.data
        else this.setDefaultTypes()
      } catch (e) { this.setDefaultTypes() }
    },
    setDefaultTypes() {
      this.typeList = [
        { _id: '1', name: '美容美发' }, { _id: '2', name: '美食餐饮' },
        { _id: '3', name: '休闲娱乐' }, { _id: '4', name: '生活服务' }
      ]
    },
    onTypeChange(e) {
      this.typeIndex = e.detail.value
      this.formData.typeId = this.typeList[this.typeIndex]._id
    },
    onChooseLogo() {
      uni.chooseImage({ count: 1, sizeType: ['compressed'], success: (res) => { this.formData.logo = res.tempFilePaths[0] } })
    },
    onChoosePhotos() {
      const remaining = 6 - this.formData.images.length
      if (remaining <= 0) { uni.showToast({ title: '最多上传6张照片', icon: 'none' }); return }
      uni.chooseImage({ count: remaining, sizeType: ['compressed'], success: (res) => { this.formData.images = [...this.formData.images, ...res.tempFilePaths] } })
    },
    onDeletePhoto(idx) { this.formData.images.splice(idx, 1) },
    onOpenTimeChange(e) { this.formData.openTime = e.detail.value },
    onCloseTimeChange(e) { this.formData.closeTime = e.detail.value },
    onAddService() { this.showServiceModal = true; this.newService = '' },
    onCloseServiceModal() { this.showServiceModal = false },
    onConfirmAddService() {
      if (!this.newService.trim()) { uni.showToast({ title: '请输入服务名称', icon: 'none' }); return }
      this.formData.serviceTags.push(this.newService.trim())
      this.showServiceModal = false
    },
    onDeleteService(idx) { this.formData.serviceTags.splice(idx, 1) },
    validateForm() {
      const rules = [
        { field: 'name', msg: '请输入店铺名称' }, { field: 'typeId', msg: '请选择店铺类型' },
        { field: 'phone', msg: '请输入联系电话' }, { field: 'address', msg: '请输入详细地址' },
        { field: 'openTime', msg: '请选择开始时间' }, { field: 'closeTime', msg: '请选择结束时间' }
      ]
      for (const r of rules) {
        if (!this.formData[r.field]) { uni.showToast({ title: r.msg, icon: 'none' }); return false }
      }
      if (this.formData.images.length === 0) { uni.showToast({ title: '请上传至少一张店铺照片', icon: 'none' }); return false }
      return true
    },
    async onSubmit() {
      if (!this.validateForm() || this.submitting) return
      this.loading = true; this.submitting = true
      try {
        const res = await createMerchant(this.formData)
        if (res.success) {
          uni.showToast({ title: '提交成功', icon: 'success' })
          setTimeout(() => uni.navigateBack(), 1500)
        } else {
          uni.showToast({ title: res.errMsg || '提交失败', icon: 'none' })
        }
      } catch (e) {
        uni.showToast({ title: '提交失败，请重试', icon: 'none' })
      } finally { this.loading = false; this.submitting = false }
    }
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; padding: 0 30rpx 120rpx; }
.page-header { padding: 40rpx 0; text-align: center; }
.page-title { display: block; font-size: 40rpx; font-weight: 700; margin-bottom: 12rpx; }
.page-subtitle { font-size: 26rpx; color: #999; }
.form-section { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; padding: 30rpx; margin-bottom: 40rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.form-item { margin-bottom: 40rpx; }
.form-item:last-child { margin-bottom: 0; }
.form-label { display: block; font-size: 28rpx; font-weight: 600; color: #333; margin-bottom: 16rpx; }
.required { color: #FF4D4F; }
.form-input { width: 100%; height: 88rpx; background: #F5F7FA; border-radius: 12rpx; padding: 0 24rpx; font-size: 28rpx; box-sizing: border-box; transition: border-color 0.2s ease, box-shadow 0.2s ease; border: 2rpx solid transparent; }
.form-input:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15), 0 8rpx 30rpx rgba(91,127,255,0.12); }
.form-textarea { width: 100%; min-height: 160rpx; background: #F5F7FA; border-radius: 12rpx; padding: 20rpx 24rpx; font-size: 28rpx; box-sizing: border-box; transition: border-color 0.2s ease, box-shadow 0.2s ease; border: 2rpx solid transparent; }
.form-textarea:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15), 0 8rpx 30rpx rgba(91,127,255,0.12); }
.form-textarea.large { min-height: 200rpx; }
.form-hint { display: block; font-size: 22rpx; color: #999; margin-top: 12rpx; text-align: right; }
.logo-upload { width: 160rpx; height: 160rpx; border-radius: 16rpx; overflow: hidden; background: #F5F7FA; border: 2rpx dashed #D9D9D9; }
.logo-preview { width: 100%; height: 100%; }
.logo-placeholder { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.placeholder-text { font-size: 22rpx; color: #CCC; }
.logo-camera-icon { width: 48rpx; height: 48rpx; margin-bottom: 8rpx; }
.picker-value { display: flex; align-items: center; justify-content: space-between; height: 88rpx; background: #F5F7FA; border-radius: 12rpx; padding: 0 24rpx; font-size: 28rpx; border: 2rpx solid transparent; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.picker-value:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15); }
.time-range { display: flex; align-items: center; }
.time-picker { flex: 1; height: 88rpx; background: #F5F7FA; border-radius: 12rpx; display: flex; align-items: center; justify-content: center; font-size: 28rpx; }
.time-separator { margin: 0 20rpx; color: #999; }
.photos-grid { display: flex; flex-wrap: wrap; gap: 16rpx; }
.photo-item { width: 200rpx; height: 200rpx; border-radius: 12rpx; overflow: hidden; position: relative; }
.photo-image { width: 100%; height: 100%; }
.photo-delete { position: absolute; top: 0; right: 0; width: 40rpx; height: 40rpx; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; border-radius: 0 12rpx 0 12rpx; }
.photo-delete text { font-size: 24rpx; color: #fff; }
.photo-add { width: 200rpx; height: 200rpx; border-radius: 12rpx; background: #F5F7FA; border: 2rpx dashed #D9D9D9; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.add-text { font-size: 22rpx; color: #CCC; }
.services-list { display: flex; flex-wrap: wrap; gap: 16rpx; }
.service-tag { display: flex; align-items: center; gap: 8rpx; padding: 12rpx 20rpx; background: #F0F5FF; border-radius: 8rpx; font-size: 24rpx; color: #5B7FFF; }
.tag-delete { font-size: 28rpx; }
.service-add { padding: 12rpx 20rpx; background: #F5F7FA; border-radius: 8rpx; border: 2rpx dashed #D9D9D9; font-size: 24rpx; color: #999; }
.submit-section { padding: 0 30rpx; }
.submit-btn { width: 100%; height: 100rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 50rpx; border: none; font-size: 32rpx; font-weight: 600; color: #fff; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.4); position: relative; overflow: hidden; }
.submit-btn::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 50%; background: linear-gradient(180deg, rgba(255,255,255,0.15), transparent); border-radius: 50rpx 50rpx 0 0; }
.submit-btn:active { box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.5); transform: scale(0.97); }
.submit-hint { display: block; text-align: center; font-size: 24rpx; color: #999; margin-top: 20rpx; }
.modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 999; }
.modal-content { width: 600rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; overflow: hidden; box-shadow: 0 16rpx 50rpx rgba(91,127,255,0.18); }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 30rpx; border-bottom: 1rpx solid #F0F0F0; }
.modal-title { font-size: 32rpx; font-weight: 600; color: #333; }
.modal-close { font-size: 40rpx; color: #999; }
.modal-input { margin: 30rpx; height: 88rpx; background: #F5F7FA; border-radius: 12rpx; padding: 0 24rpx; font-size: 28rpx; }
.modal-footer { display: flex; border-top: 1rpx solid #F0F0F0; }
.modal-btn { flex: 1; height: 100rpx; display: flex; align-items: center; justify-content: center; font-size: 30rpx; background: transparent; border: none; border-radius: 0; }
.modal-btn.cancel { color: #999; border-right: 1rpx solid #F0F0F0; }
.modal-btn.confirm { color: #5B7FFF; font-weight: 600; }
</style>
