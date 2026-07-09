<template>
  <view class="page-container">
    <!-- 顶部操作栏 -->
    <view class="header-bar">
      <text class="header-title">技师团队 ({{ staffList.length }})</text>
      <view class="add-btn" @click="onAddStaff"><text>添加技师</text></view>
    </view>

    <!-- 加载状态 -->
    <view class="loading-container" v-if="loading">
      <view class="loading-spinner"></view>
      <text class="loading-text">加载中...</text>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-else-if="staffList.length === 0">
      <image src="/static/icons/icon-friends.svg" class="empty-icon-img" mode="aspectFit" />
      <text class="empty-text">暂无技师</text>
      <text class="empty-hint">点击上方按钮添加技师</text>
    </view>

    <!-- 技师列表 -->
    <view class="staff-list" v-else>
      <view class="staff-item staggered-item" v-for="(item, idx) in staffList" :key="item._id"
            :style="{ animationDelay: (idx * 0.06) + 's' }">
        <view class="staff-content" @click="onEditStaff(item._id)">
          <view class="staff-avatar">
            <image v-if="item.image" :src="item.image" mode="aspectFill" />
            <view v-else class="avatar-placeholder"></view>
          </view>
          <view class="staff-info">
            <view class="staff-header">
              <text class="staff-name">{{ item.name }}</text>
              <view :class="['staff-status', item.status === 'active' ? 'active' : 'inactive']">
                <text>{{ item.status === 'active' ? '在职' : '离职' }}</text>
              </view>
            </view>
            <text class="staff-title" v-if="item.title">{{ item.title }}</text>
            <view class="staff-meta">
              <view class="meta-item" v-if="item.rating"><text>★ {{ item.rating }}</text></view>
              <view class="meta-item"><text>预约 {{ item.bookingCount || 0 }}</text></view>
            </view>
            <view class="staff-tags" v-if="item.tags && item.tags.length > 0">
              <text class="tag" v-for="tag in item.tags" :key="tag">{{ tag }}</text>
            </view>
          </view>
        </view>
        <view class="staff-actions">
          <view class="action-btn" @click="onToggleStatus(item._id, item.status)">
            <text>{{ item.status === 'active' ? '离职' : '复职' }}</text>
          </view>
          <view class="action-btn" @click="onEditStaff(item._id)"><image src="/static/icons/icon-edit.svg" class="action-icon" mode="aspectFit" /><text>编辑</text></view>
          <view class="action-btn delete" @click="onDeleteStaff(item._id, item.name)"><image src="/static/icons/icon-trash.svg" class="action-icon" mode="aspectFit" /><text>删除</text></view>
        </view>
      </view>
    </view>

    <!-- 编辑弹窗 -->
    <view class="modal-mask" v-if="showModal" @click="onCloseModal">
      <view class="modal-content" @click.stop>
        <view class="modal-header">
          <text class="modal-title">{{ editingId ? '编辑技师' : '添加技师' }}</text>
          <text class="modal-close" @click="onCloseModal">×</text>
        </view>
        <scroll-view class="modal-body" scroll-y>
          <view class="form-item">
            <text class="form-label">头像</text>
            <view class="avatar-upload" @click="onChooseAvatar">
              <image v-if="formData.image" class="preview-avatar" :src="formData.image" mode="aspectFill" />
              <view v-else class="upload-placeholder"><image src="/static/icons/icon-camera-gray.svg" class="upload-icon" mode="aspectFit" /><text>上传头像</text></view>
            </view>
          </view>
          <view class="form-item">
            <text class="form-label">姓名 *</text>
            <input class="form-input" placeholder="请输入技师姓名" v-model="formData.name" />
          </view>
          <view class="form-item">
            <text class="form-label">职位</text>
            <input class="form-input" placeholder="如：高级技师、店长" v-model="formData.title" />
          </view>
          <view class="form-item">
            <text class="form-label">联系电话</text>
            <input class="form-input" type="number" placeholder="请输入联系电话" v-model="formData.phone" />
          </view>
          <view class="form-item">
            <text class="form-label">个人简介</text>
            <textarea class="form-textarea" placeholder="介绍技师的专长和经验" v-model="formData.description" />
          </view>
          <view class="form-item">
            <text class="form-label">技能标签</text>
            <view class="tags-container">
              <view class="tag-item" v-for="(tag, index) in formData.tags" :key="index">
                <text>{{ tag }}</text>
                <text class="tag-delete" @click="onDeleteTag(index)">×</text>
              </view>
              <view class="tag-add" @click="onAddTag"><text>添加标签</text></view>
            </view>
          </view>
        </scroll-view>
        <view class="modal-footer">
          <button class="modal-btn cancel" @click="onCloseModal">取消</button>
          <button class="modal-btn confirm" :loading="saving" @click="onSaveStaff">保存</button>
        </view>
      </view>
    </view>

    <!-- 标签弹窗 -->
    <view class="tag-modal-mask" v-if="showTagModal" @click="onCloseTagModal">
      <view class="tag-modal-content" @click.stop>
        <text class="tag-modal-title">添加标签</text>
        <input class="tag-modal-input" placeholder="请输入标签" v-model="newTag" />
        <view class="tag-modal-footer">
          <button class="tag-modal-btn" @click="onCloseTagModal">取消</button>
          <button class="tag-modal-btn primary" @click="onConfirmAddTag">确定</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getMyMerchantInfo, getMerchantStaff, addStaff, updateStaff, deleteStaff, uploadFile } from '@/utils/request'

export default {
  data() {
    return {
      loading: true, saving: false, staffList: [], showModal: false, showTagModal: false,
      editingId: '', newTag: '',
      formData: { image: '', name: '', title: '', phone: '', description: '', tags: [] }
    }
  },
  onLoad() { this.loadStaffList() },
  onShow() { this.loadStaffList() },
  methods: {
    async loadStaffList() {
      this.loading = true
      try {
        const merchantRes = await getMyMerchantInfo()
        if (!merchantRes.success || !merchantRes.data) { uni.showToast({ title: '未找到商家信息', icon: 'none' }); return }
        const res = await getMerchantStaff(merchantRes.data._id)
        if (res.success) this.staffList = res.data || []
      } catch (e) { console.error('加载技师列表失败:', e); uni.showToast({ title: '加载失败', icon: 'none' }) }
      finally { this.loading = false }
    },
    onAddStaff() {
      this.editingId = ''; this.formData = { image: '', name: '', title: '', phone: '', description: '', tags: [] }; this.showModal = true
    },
    onEditStaff(id) {
      const s = this.staffList.find(x => x._id === id)
      if (s) { this.editingId = id; this.formData = { image: s.image || '', name: s.name || '', title: s.title || '', phone: s.phone || '', description: s.description || '', tags: s.tags || [] }; this.showModal = true }
    },
    onCloseModal() { this.showModal = false },
    onChooseAvatar() { uni.chooseImage({ count: 1, success: (res) => { this.formData.image = res.tempFilePaths[0] } }) },
    onAddTag() { this.showTagModal = true; this.newTag = '' },
    onCloseTagModal() { this.showTagModal = false },
    onConfirmAddTag() {
      if (!this.newTag.trim()) { uni.showToast({ title: '请输入标签', icon: 'none' }); return }
      if (this.formData.tags.includes(this.newTag.trim())) { uni.showToast({ title: '标签已存在', icon: 'none' }); return }
      this.formData.tags = [...this.formData.tags, this.newTag.trim()]; this.showTagModal = false
    },
    onDeleteTag(index) { const tags = [...this.formData.tags]; tags.splice(index, 1); this.formData.tags = tags },
    async onSaveStaff() {
      if (!this.formData.name) { uni.showToast({ title: '请输入技师姓名', icon: 'none' }); return }
      this.saving = true
      try {
        const merchantRes = await getMyMerchantInfo()
        if (!merchantRes.success || !merchantRes.data) { uni.showToast({ title: '未找到商家信息', icon: 'none' }); return }
        const merchantId = merchantRes.data._id
        let image = this.formData.image
        if (image && !image.startsWith('http')) { const r = await uploadFile(image, { type: 'staff', merchantId }); image = r.data?.url || image }
        const staffData = { merchantId, ...this.formData, image }
        let res
        if (this.editingId) res = await updateStaff(this.editingId, staffData)
        else res = await addStaff(staffData)
        if (res.success) { uni.showToast({ title: '保存成功', icon: 'success' }); this.showModal = false; this.loadStaffList() }
        else uni.showToast({ title: res.errMsg || '保存失败', icon: 'none' })
      } catch (e) { console.error('保存技师失败:', e); uni.showToast({ title: '保存失败', icon: 'none' }) }
      finally { this.saving = false }
    },
    onToggleStatus(id, status) {
      const newStatus = status === 'active' ? 'inactive' : 'active'
      const action = newStatus === 'active' ? '复职' : '离职'
      uni.showModal({ title: '确认操作', content: `确定要将该技师设置为${action}吗？`, success: async (res) => {
        if (res.confirm) {
          try { const result = await updateStaff(id, { status: newStatus }); if (result.success) { uni.showToast({ title: `已${action}`, icon: 'success' }); this.loadStaffList() } }
          catch (e) { console.error('更新状态失败:', e) }
        }
      }})
    },
    onDeleteStaff(id, name) {
      uni.showModal({ title: '确认删除', content: `确定要删除技师"${name}"吗？此操作不可恢复。`, success: async (res) => {
        if (res.confirm) {
          try { const result = await deleteStaff(id); if (result.success) { uni.showToast({ title: '删除成功', icon: 'success' }); this.loadStaffList() } }
          catch (e) { console.error('删除技师失败:', e) }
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
.staff-list { padding: 20rpx 30rpx; }
.staff-item { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 16rpx; margin-bottom: 20rpx; overflow: hidden; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.staff-content { display: flex; padding: 24rpx; }
.staff-avatar { width: 120rpx; height: 120rpx; border-radius: 50%; overflow: hidden; margin-right: 24rpx; flex-shrink: 0; }
.staff-avatar image { width: 100%; height: 100%; }
.avatar-placeholder { width: 100%; height: 100%; background: #F5F7FA; display: flex; align-items: center; justify-content: center; }
.staff-info { flex: 1; min-width: 0; }
.staff-header { display: flex; align-items: center; margin-bottom: 8rpx; }
.staff-name { font-size: 30rpx; font-weight: 600; color: #333; margin-right: 12rpx; }
.staff-status { padding: 4rpx 12rpx; border-radius: 4rpx; font-size: 20rpx; }
.staff-status.active { background: #F0FFF0; color: #52C41A; }
.staff-status.inactive { background: #FFF7E6; color: #FAAD14; }
.staff-title { display: block; font-size: 24rpx; color: #999; margin-bottom: 12rpx; }
.staff-meta { display: flex; align-items: center; gap: 20rpx; margin-bottom: 12rpx; }
.meta-item { display: flex; align-items: center; gap: 4rpx; font-size: 22rpx; color: #999; }
.staff-tags { display: flex; flex-wrap: wrap; gap: 8rpx; }
.tag { padding: 4rpx 12rpx; background: #F0F5FF; border-radius: 4rpx; font-size: 20rpx; color: #5B7FFF; }
.staff-actions { display: flex; border-top: 1rpx solid #F5F5F5; }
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
.avatar-upload { width: 160rpx; height: 160rpx; border-radius: 50%; overflow: hidden; background: #F5F7FA; border: 2rpx dashed #D9D9D9; }
.preview-avatar { width: 100%; height: 100%; }
.upload-placeholder { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #CCC; }
.upload-icon { width: 48rpx; height: 48rpx; margin-bottom: 8rpx; }
.action-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.upload-placeholder text { font-size: 20rpx; color: #CCC; }
.tags-container { display: flex; flex-wrap: wrap; gap: 12rpx; }
.tag-item { display: flex; align-items: center; gap: 8rpx; padding: 10rpx 16rpx; background: #F0F5FF; border-radius: 8rpx; font-size: 24rpx; color: #5B7FFF; }
.tag-delete { font-size: 28rpx; line-height: 1; }
.tag-add { display: flex; align-items: center; gap: 6rpx; padding: 10rpx 16rpx; background: #F5F7FA; border-radius: 8rpx; border: 2rpx dashed #D9D9D9; font-size: 24rpx; color: #999; }
.tag-modal-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.tag-modal-content { width: 500rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; padding: 40rpx; box-shadow: 0 16rpx 50rpx rgba(91,127,255,0.18); }
.tag-modal-title { display: block; font-size: 32rpx; font-weight: 600; color: #333; margin-bottom: 30rpx; text-align: center; }
.tag-modal-input { width: 100%; height: 80rpx; background: #F5F7FA; border-radius: 12rpx; padding: 0 20rpx; font-size: 28rpx; margin-bottom: 30rpx; box-sizing: border-box; }
.tag-modal-footer { display: flex; gap: 20rpx; }
.tag-modal-btn { flex: 1; height: 80rpx; display: flex; align-items: center; justify-content: center; background: #F5F7FA; border-radius: 12rpx; font-size: 28rpx; color: #666; }
.tag-modal-btn.primary { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; }
</style>
