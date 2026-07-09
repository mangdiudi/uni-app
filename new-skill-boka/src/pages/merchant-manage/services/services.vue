<template>
  <view class="page-container">
    <!-- 顶部操作栏 -->
    <view class="header-bar">
      <text class="header-title">服务项目 ({{ services.length }})</text>
      <view class="add-btn" @click="onAddService"><text>新增服务</text></view>
    </view>

    <!-- 加载状态 -->
    <view class="loading-container" v-if="loading">
      <view class="loading-spinner"></view>
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-else-if="services.length === 0">
      <image src="/static/icons/icon-inbox.svg" class="empty-icon-img" mode="aspectFit" />
      <text class="empty-text">暂无服务项目</text>
      <text class="empty-hint">点击上方按钮添加服务</text>
    </view>

    <!-- 服务列表 -->
    <view class="service-list" v-else>
      <view class="service-item staggered-item" v-for="(item, idx) in services" :key="item._id"
            :style="{ animationDelay: (idx * 0.06) + 's' }">
        <view class="service-content" @click="onEditService(item._id)">
          <view class="service-image">
            <image v-if="item.image" :src="item.image" mode="aspectFill" />
            <view v-else class="image-placeholder"><image src="/static/icons/icon-image.svg" class="placeholder-icon" mode="aspectFit" /></view>
          </view>
          <view class="service-info">
            <text class="service-name">{{ item.name }}</text>
            <text class="service-desc" v-if="item.description">{{ item.description }}</text>
            <view class="service-meta">
              <text class="service-price">¥{{ item.price || '0' }}</text>
              <text class="service-duration" v-if="item.duration">{{ item.duration }}分钟</text>
            </view>
          </view>
          <view :class="['service-status', item.status === 'active' ? 'active' : 'inactive']">
            <text>{{ item.status === 'active' ? '上架' : '下架' }}</text>
          </view>
        </view>
        <view class="service-actions">
          <view class="action-btn" @click="onToggleStatus(item._id, item.status)">
            <text>{{ item.status === 'active' ? '下架' : '上架' }}</text>
          </view>
          <view class="action-btn" @click="onEditService(item._id)"><image src="/static/icons/icon-edit.svg" class="action-icon" mode="aspectFit" /><text>编辑</text></view>
          <view class="action-btn delete" @click="onDeleteService(item._id, item.name)"><image src="/static/icons/icon-trash.svg" class="action-icon" mode="aspectFit" /><text>删除</text></view>
        </view>
      </view>
    </view>

    <!-- 编辑弹窗 -->
    <view class="modal-mask" v-if="showModal" @click="onCloseModal">
      <view class="modal-content" @click.stop>
        <view class="modal-header">
          <text class="modal-title">{{ editingId ? '编辑服务' : '新增服务' }}</text>
          <text class="modal-close" @click="onCloseModal">×</text>
        </view>
        <scroll-view class="modal-body" scroll-y>
          <view class="form-item">
            <text class="form-label">服务图片</text>
            <view class="image-upload" @click="onChooseImage">
              <image v-if="formData.image" class="preview-image" :src="formData.image" mode="aspectFill" />
              <view v-else class="upload-placeholder"><image src="/static/icons/icon-camera-gray.svg" class="upload-icon" mode="aspectFit" /><text>上传图片</text></view>
            </view>
          </view>
          <view class="form-item">
            <text class="form-label">服务名称 *</text>
            <input class="form-input" placeholder="请输入服务名称" v-model="formData.name" />
          </view>
          <view class="form-item">
            <text class="form-label">价格 (元) *</text>
            <input class="form-input" type="digit" placeholder="请输入价格" v-model="formData.price" />
          </view>
          <view class="form-item">
            <text class="form-label">时长 (分钟)</text>
            <input class="form-input" type="number" placeholder="请输入服务时长" v-model="formData.duration" />
          </view>
          <view class="form-item">
            <text class="form-label">服务描述</text>
            <textarea class="form-textarea" placeholder="请输入服务描述" v-model="formData.description" />
          </view>
        </scroll-view>
        <view class="modal-footer">
          <button class="modal-btn cancel" @click="onCloseModal">取消</button>
          <button class="modal-btn confirm" :loading="saving" @click="onSaveService">保存</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getMyMerchantInfo, getMerchantServices, addService, updateService, deleteService, uploadFile } from '@/utils/request'

export default {
  data() {
    return {
      loading: true, saving: false, services: [], showModal: false, editingId: '',
      formData: { image: '', name: '', price: '', duration: '', description: '' }
    }
  },
  onLoad() { this.loadServices() },
  onShow() { this.loadServices() },
  methods: {
    async loadServices() {
      this.loading = true
      try {
        const merchantRes = await getMyMerchantInfo()
        if (!merchantRes.success || !merchantRes.data) { uni.showToast({ title: '未找到商家信息', icon: 'none' }); return }
        const res = await getMerchantServices(merchantRes.data._id)
        if (res.success) this.services = res.data || []
      } catch (e) { console.error('加载服务列表失败:', e); uni.showToast({ title: '加载失败', icon: 'none' }) }
      finally { this.loading = false }
    },
    onAddService() {
      this.editingId = ''; this.formData = { image: '', name: '', price: '', duration: '', description: '' }; this.showModal = true
    },
    onEditService(id) {
      const s = this.services.find(x => x._id === id)
      if (s) { this.editingId = id; this.formData = { image: s.image || '', name: s.name || '', price: s.price || '', duration: s.duration || '', description: s.description || '' }; this.showModal = true }
    },
    onCloseModal() { this.showModal = false },
    onChooseImage() { uni.chooseImage({ count: 1, success: (res) => { this.formData.image = res.tempFilePaths[0] } }) },
    async onSaveService() {
      if (!this.formData.name) { uni.showToast({ title: '请输入服务名称', icon: 'none' }); return }
      if (!this.formData.price) { uni.showToast({ title: '请输入服务价格', icon: 'none' }); return }
      this.saving = true
      try {
        const merchantRes = await getMyMerchantInfo()
        if (!merchantRes.success || !merchantRes.data) { uni.showToast({ title: '未找到商家信息', icon: 'none' }); return }
        const merchantId = merchantRes.data._id
        let image = this.formData.image
        if (image && !image.startsWith('http')) { const r = await uploadFile(image, { type: 'service', merchantId }); image = r.data?.url || image }
        const serviceData = { merchantId, ...this.formData, image, price: parseFloat(this.formData.price), duration: this.formData.duration ? parseInt(this.formData.duration) : 0 }
        let res
        if (this.editingId) res = await updateService(this.editingId, serviceData)
        else res = await addService(serviceData)
        if (res.success) { uni.showToast({ title: '保存成功', icon: 'success' }); this.showModal = false; this.loadServices() }
        else uni.showToast({ title: res.errMsg || '保存失败', icon: 'none' })
      } catch (e) { console.error('保存服务失败:', e); uni.showToast({ title: '保存失败', icon: 'none' }) }
      finally { this.saving = false }
    },
    async onToggleStatus(id, status) {
      const newStatus = status === 'active' ? 'inactive' : 'active'
      try {
        const res = await updateService(id, { status: newStatus })
        if (res.success) { uni.showToast({ title: newStatus === 'active' ? '已上架' : '已下架', icon: 'success' }); this.loadServices() }
      } catch (e) { console.error('更新状态失败:', e) }
    },
    onDeleteService(id, name) {
      uni.showModal({ title: '确认删除', content: `确定要删除服务"${name}"吗？`, success: async (res) => {
        if (res.confirm) {
          try { const result = await deleteService(id); if (result.success) { uni.showToast({ title: '删除成功', icon: 'success' }); this.loadServices() } }
          catch (e) { console.error('删除服务失败:', e) }
        }
      }})
    }
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; }
.header-bar { display: flex; align-items: center; justify-content: space-between; padding: 30rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border-bottom: 1rpx solid rgba(255,255,255,0.5); }
.header-title { font-size: 32rpx; font-weight: 600; color: #333; }
.add-btn { display: flex; align-items: center; gap: 8rpx; padding: 16rpx 24rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 32rpx; font-size: 26rpx; color: #fff; }
.loading-container { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 400rpx; }
.loading-spinner { width: 60rpx; height: 60rpx; border: 4rpx solid #E8E8E8; border-top-color: #5B7FFF; border-radius: 50%; animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.loading-text { font-size: 26rpx; color: #999; margin-top: 20rpx; }
.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 400rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; margin: 20rpx 30rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.empty-icon-img { width: 120rpx; height: 120rpx; margin-bottom: 20rpx; }
.empty-text { font-size: 30rpx; color: #999; margin-bottom: 12rpx; }
.empty-hint { font-size: 24rpx; color: #CCC; }
.service-list { padding: 20rpx 30rpx; }
.service-item { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 16rpx; margin-bottom: 20rpx; overflow: hidden; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.service-content { display: flex; align-items: center; padding: 24rpx; }
.service-image { width: 120rpx; height: 120rpx; border-radius: 12rpx; overflow: hidden; margin-right: 24rpx; flex-shrink: 0; }
.service-image image { width: 100%; height: 100%; }
.image-placeholder { width: 100%; height: 100%; background: #F5F7FA; display: flex; align-items: center; justify-content: center; }
.placeholder-icon { width: 48rpx; height: 48rpx; }
.service-info { flex: 1; min-width: 0; }
.service-name { display: block; font-size: 30rpx; font-weight: 600; color: #333; margin-bottom: 8rpx; }
.service-desc { display: block; font-size: 24rpx; color: #999; margin-bottom: 12rpx; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.service-meta { display: flex; align-items: center; gap: 16rpx; }
.service-price { font-size: 32rpx; font-weight: 700; color: #FF4D4F; }
.service-duration { font-size: 22rpx; color: #999; padding: 4rpx 12rpx; background: #F5F7FA; border-radius: 4rpx; }
.service-status { padding: 8rpx 16rpx; border-radius: 6rpx; font-size: 22rpx; margin-left: 16rpx; }
.service-status.active { background: #F0FFF0; color: #52C41A; }
.service-status.inactive { background: #FFF7E6; color: #FAAD14; }
.service-actions { display: flex; border-top: 1rpx solid #F5F5F5; }
.action-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8rpx; padding: 20rpx 0; font-size: 24rpx; color: #666; }
.action-btn.delete { color: #FF4D4F; }
.action-btn:not(:last-child) { border-right: 1rpx solid #F5F5F5; }
.modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 999; }
.modal-content { width: 650rpx; max-height: 80vh; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 16rpx 50rpx rgba(91,127,255,0.18); }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 30rpx; border-bottom: 1rpx solid #F0F0F0; }
.modal-title { font-size: 32rpx; font-weight: 600; color: #333; }
.modal-close { font-size: 40rpx; color: #999; line-height: 1; }
.modal-body { flex: 1; padding: 30rpx; max-height: 60vh; }
.modal-footer { display: flex; border-top: 1rpx solid #F0F0F0; }
.modal-btn { flex: 1; height: 100rpx; display: flex; align-items: center; justify-content: center; font-size: 30rpx; border-radius: 0; background: transparent; }
.modal-btn.cancel { color: #999; border-right: 1rpx solid #F0F0F0; }
.modal-btn.confirm { color: #5B7FFF; font-weight: 600; }
.form-item { margin-bottom: 30rpx; }
.form-item:last-child { margin-bottom: 0; }
.form-label { display: block; font-size: 26rpx; font-weight: 600; color: #333; margin-bottom: 12rpx; }
.form-input { width: 100%; height: 80rpx; background: #F5F7FA; border-radius: 12rpx; padding: 0 20rpx; font-size: 28rpx; color: #333; box-sizing: border-box; }
.form-textarea { width: 100%; min-height: 160rpx; background: #F5F7FA; border-radius: 12rpx; padding: 16rpx 20rpx; font-size: 28rpx; color: #333; box-sizing: border-box; }
.image-upload { width: 200rpx; height: 200rpx; border-radius: 12rpx; overflow: hidden; background: #F5F7FA; border: 2rpx dashed #D9D9D9; }
.preview-image { width: 100%; height: 100%; }
.upload-placeholder { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #CCC; }
.upload-icon { width: 48rpx; height: 48rpx; margin-bottom: 8rpx; }
.action-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.upload-placeholder text { font-size: 22rpx; color: #CCC; }
</style>
