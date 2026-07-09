<template>
  <view class="page-container">
    <!-- 加载状态 -->
    <view class="loading-container" v-if="loading">
      <view class="loading-spinner"></view>
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 表单内容 -->
    <view class="form-section" v-else>
      <!-- 店铺Logo -->
      <view class="form-item">
        <text class="form-label">店铺Logo</text>
        <view class="logo-upload" @click="onChooseLogo">
          <image v-if="formData.logo" class="logo-preview" :src="formData.logo" mode="aspectFill" />
          <view v-else class="logo-placeholder">
            <image src="/static/icons/icon-camera-gray.svg" class="logo-camera-icon" mode="aspectFit" />
            <text class="placeholder-text">更换Logo</text>
          </view>
        </view>
      </view>

      <!-- 店铺名称 -->
      <view class="form-item">
        <text class="form-label">店铺名称 <text class="required">*</text></text>
        <input class="form-input" placeholder="请输入店铺名称" v-model="formData.name" />
      </view>

      <!-- 店铺类型 -->
      <view class="form-item">
        <text class="form-label">店铺类型 <text class="required">*</text></text>
        <picker mode="selector" :range="typeList" range-key="name" :value="typeIndex" @change="onTypeChange">
          <view class="picker-value">
            <text>{{ typeIndex >= 0 ? typeList[typeIndex].name : '请选择店铺类型' }}</text>
            <view class="chevron-right"></view>
          </view>
        </picker>
      </view>

      <!-- 联系电话 -->
      <view class="form-item">
        <text class="form-label">联系电话</text>
        <input class="form-input" type="number" placeholder="请输入联系电话" v-model="formData.phone" />
      </view>

      <!-- 详细地址 -->
      <view class="form-item">
        <text class="form-label">详细地址</text>
        <textarea class="form-textarea" placeholder="请输入详细地址" v-model="formData.address" />
        <view class="address-actions">
          <view class="map-btn" @click="onChooseLocation">
            <image src="/static/icons/icon-location.svg" class="map-btn-icon" mode="aspectFit" /><text>地图选点</text>
          </view>
        </view>
      </view>

      <!-- 营业时间 -->
      <view class="form-item">
        <text class="form-label">营业时间</text>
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

      <!-- 店铺照片 -->
      <view class="form-item">
        <text class="form-label">店铺照片</text>
        <view class="photos-grid">
          <view class="photo-item" v-for="(img, index) in formData.images" :key="index">
            <image class="photo-image" :src="img" mode="aspectFill" />
            <view class="photo-delete" @click="onDeletePhoto(index)"><text>✕</text></view>
          </view>
          <view class="photo-add" v-if="formData.images.length < 6" @click="onChoosePhotos">
            <text class="add-plus">+</text>
            <text class="add-text">添加照片</text>
          </view>
        </view>
        <text class="form-hint">最多上传6张店铺环境照片</text>
      </view>

      <!-- 店铺介绍 -->
      <view class="form-item">
        <text class="form-label">店铺介绍</text>
        <textarea class="form-textarea large" placeholder="请介绍您的店铺特色、服务理念等" v-model="formData.description" maxlength="500" />
        <text class="form-hint">已有 {{ (formData.description || '').length }}/500 字</text>
      </view>

      <!-- 营业状态 -->
      <view class="form-item" v-if="!isCreate">
        <text class="form-label">营业状态</text>
        <switch :checked="formData.status === 'active'" @change="onStatusChange" color="#5B7FFF" />
        <text class="status-text">{{ formData.status === 'active' ? '营业中' : '已暂停' }}</text>
      </view>
    </view>

    <!-- 保存按钮 -->
    <view class="submit-section">
      <button class="submit-btn" :loading="saving" :disabled="saving" @click="onSave">
        <text>{{ isCreate ? '提交入驻' : '保存修改' }}</text>
      </button>
    </view>
  </view>
</template>

<script>
import { getMerchantTypes, getMyMerchantInfo, createMerchant, updateMerchantInfo, uploadFile } from '@/utils/request'

export default {
  data() {
    return {
      loading: true, saving: false, isCreate: false, merchantId: '',
      typeList: [], typeIndex: -1,
      formData: {
        logo: '', name: '', typeId: '', phone: '', address: '',
        latitude: 0, longitude: 0, openTime: '', closeTime: '',
        images: [], description: '', status: 'active'
      }
    }
  },
  onLoad() { this.loadMerchantTypes().then(() => this.loadMerchantInfo()) },
  methods: {
    async loadMerchantTypes() {
      try {
        const res = await getMerchantTypes()
        if (res.success && res.data) this.typeList = res.data
      } catch (e) {
        this.typeList = [
          { _id: '1', name: '理发店' }, { _id: '2', name: '餐饮美食' },
          { _id: '3', name: '足浴按摩' }, { _id: '4', name: '美容美甲' },
          { _id: '5', name: '健身运动' }, { _id: '6', name: '休闲娱乐' }
        ]
      }
    },
    async loadMerchantInfo() {
      this.loading = true
      try {
        const res = await getMyMerchantInfo()
        if (res.success && res.data) {
          const m = res.data
          this.isCreate = false; this.merchantId = m._id
          this.typeIndex = this.typeList.findIndex(t => t._id === m.typeId)
          this.formData = {
            logo: m.logo || '', name: m.name || '', typeId: m.typeId || '',
            phone: m.phone || '', address: m.address || '',
            latitude: m.latitude || 0, longitude: m.longitude || 0,
            openTime: m.openTime || '', closeTime: m.closeTime || '',
            images: m.images || [], description: m.description || '', status: m.status || 'active'
          }
        } else { this.isCreate = true }
      } catch (e) { this.isCreate = true }
      finally { this.loading = false }
    },
    onTypeChange(e) {
      const index = e.detail.value
      this.typeIndex = index; this.formData.typeId = this.typeList[index]._id
    },
    onChooseLogo() {
      uni.chooseImage({ count: 1, success: (res) => { this.formData.logo = res.tempFilePaths[0] } })
    },
    onChoosePhotos() {
      const remaining = 6 - this.formData.images.length
      if (remaining <= 0) { uni.showToast({ title: '最多上传6张照片', icon: 'none' }); return }
      uni.chooseImage({ count: remaining, success: (res) => { this.formData.images = [...this.formData.images, ...res.tempFilePaths] } })
    },
    onDeletePhoto(index) { const imgs = [...this.formData.images]; imgs.splice(index, 1); this.formData.images = imgs },
    onChooseLocation() {
      uni.chooseLocation({ success: (res) => {
        this.formData.address = res.address + res.name
        this.formData.latitude = res.latitude; this.formData.longitude = res.longitude
      }})
    },
    onOpenTimeChange(e) { this.formData.openTime = e.detail.value },
    onCloseTimeChange(e) { this.formData.closeTime = e.detail.value },
    onStatusChange(e) { this.formData.status = e.detail.value ? 'active' : 'paused' },
    async uploadImage(filePath) {
      if (!filePath || filePath.startsWith('http')) return filePath
      const res = await uploadFile(filePath, { type: 'merchant' })
      return res.data?.url || filePath
    },
    async onSave() {
      if (!this.formData.name) { uni.showToast({ title: '请输入店铺名称', icon: 'none' }); return }
      if (!this.formData.typeId) { uni.showToast({ title: '请选择店铺类型', icon: 'none' }); return }
      this.saving = true
      try {
        let id = this.merchantId
        if (this.isCreate || !id) {
          const draftRes = await createMerchant({ name: this.formData.name, typeId: this.formData.typeId, phone: this.formData.phone, address: this.formData.address })
          if (!draftRes.success) { uni.showToast({ title: draftRes.errMsg || '创建失败', icon: 'none' }); return }
          id = draftRes.data._id; this.merchantId = id; this.isCreate = false
        }
        let logo = this.formData.logo
        if (logo && !logo.startsWith('http')) { const r = await uploadFile(logo, { type: 'merchant', field: 'logo' }); logo = r.data?.url || logo }
        const images = []
        for (const img of this.formData.images) {
          if (img.startsWith('http')) { images.push(img) }
          else { const r = await uploadFile(img, { type: 'merchant', field: 'images' }); images.push(r.data?.url || img) }
        }
        const res = await updateMerchantInfo(id, { ...this.formData, logo, images })
        if (res.success) {
          uni.showToast({ title: this.isCreate ? '创建成功' : '保存成功', icon: 'success' })
          setTimeout(() => uni.navigateBack(), 1500)
        } else { uni.showToast({ title: res.errMsg || '保存失败', icon: 'none' }) }
      } catch (e) { console.error('保存失败:', e); uni.showToast({ title: '保存失败，请重试', icon: 'none' }) }
      finally { this.saving = false }
    }
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; padding: 0 30rpx 120rpx; }
.loading-container { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 60vh; }
.loading-spinner { width: 60rpx; height: 60rpx; border: 4rpx solid #E8E8E8; border-top-color: #5B7FFF; border-radius: 50%; animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.loading-text { font-size: 26rpx; color: #999; margin-top: 20rpx; }
.form-section { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; padding: 30rpx; margin-top: 30rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.form-item { margin-bottom: 40rpx; }
.form-item:last-child { margin-bottom: 0; }
.form-label { display: block; font-size: 28rpx; font-weight: 600; color: #333; margin-bottom: 16rpx; }
.form-input { width: 100%; height: 88rpx; background: #F5F7FA; border-radius: 12rpx; padding: 0 24rpx; font-size: 28rpx; color: #333; box-sizing: border-box; border: 2rpx solid transparent; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.form-input:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15), 0 8rpx 30rpx rgba(91,127,255,0.12); }
.form-textarea { width: 100%; min-height: 160rpx; background: #F5F7FA; border-radius: 12rpx; padding: 20rpx 24rpx; font-size: 28rpx; color: #333; box-sizing: border-box; border: 2rpx solid transparent; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.form-textarea:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15), 0 8rpx 30rpx rgba(91,127,255,0.12); }
.form-textarea.large { min-height: 200rpx; }
.form-hint { display: block; font-size: 22rpx; color: #999; margin-top: 12rpx; text-align: right; }
.logo-upload { width: 160rpx; height: 160rpx; border-radius: 16rpx; overflow: hidden; background: #F5F7FA; border: 2rpx dashed #D9D9D9; }
.logo-preview { width: 100%; height: 100%; }
.logo-placeholder { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.logo-camera-icon { width: 48rpx; height: 48rpx; margin-bottom: 8rpx; }
.placeholder-text { font-size: 22rpx; color: #CCC; }
.time-range { display: flex; align-items: center; }
.time-picker { flex: 1; height: 88rpx; background: #F5F7FA; border-radius: 12rpx; display: flex; align-items: center; justify-content: center; font-size: 28rpx; color: #333; }
.time-separator { margin: 0 20rpx; color: #999; }
.address-actions { display: flex; justify-content: flex-end; margin-top: 12rpx; }
.map-btn { display: flex; align-items: center; gap: 8rpx; padding: 12rpx 20rpx; background: #F5F7FA; border-radius: 8rpx; font-size: 24rpx; color: #5B7FFF; }
.map-btn-icon { width: 32rpx; height: 32rpx; }
.photos-grid { display: flex; flex-wrap: wrap; gap: 16rpx; }
.photo-item { width: 200rpx; height: 200rpx; border-radius: 12rpx; overflow: hidden; position: relative; }
.photo-image { width: 100%; height: 100%; }
.photo-delete { position: absolute; top: 0; right: 0; width: 40rpx; height: 40rpx; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; border-radius: 0 12rpx 0 12rpx; color: #fff; font-size: 24rpx; }
.photo-add { width: 200rpx; height: 200rpx; border-radius: 12rpx; background: #F5F7FA; border: 2rpx dashed #D9D9D9; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.add-plus { font-size: 48rpx; color: #CCC; }
.add-text { font-size: 22rpx; color: #CCC; }
.picker-value { width: 100%; height: 88rpx; background: #F5F7FA; border-radius: 12rpx; padding: 0 24rpx; display: flex; align-items: center; justify-content: space-between; font-size: 28rpx; color: #333; box-sizing: border-box; border: 2rpx solid transparent; transition: border-color 0.2s ease, box-shadow 0.2s ease; }
.picker-value:focus { border-color: #5B7FFF; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.15); }
.required { color: #FF4D4F; }
.status-text { display: inline-block; margin-left: 16rpx; font-size: 28rpx; color: #333; vertical-align: middle; }
.submit-section { position: fixed; bottom: 0; left: 0; right: 0; padding: 30rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border-top: 1rpx solid rgba(255,255,255,0.5); box-shadow: 0 -4rpx 20rpx rgba(91,127,255,0.08); }
.submit-btn { width: 100%; height: 100rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 50rpx; border: none; display: flex; align-items: center; justify-content: center; font-size: 32rpx; font-weight: 600; color: #fff; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.4); position: relative; overflow: hidden; }
.submit-btn::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 50%; background: linear-gradient(180deg, rgba(255,255,255,0.15), transparent); border-radius: 50rpx 50rpx 0 0; }
.submit-btn:active { box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.5); transform: scale(0.97); }
</style>
