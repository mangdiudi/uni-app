<template>
  <view class="page-container">
    <!-- 标签栏 -->
    <view class="tab-bar animate-fadeIn">
      <view :class="['tab-item', activeTab === item.value ? 'active' : '']"
            v-for="item in tabs" :key="item.value"
            @click="onTabChange(item.value)">
        <text>{{ item.label }}</text>
        <view class="tab-line" v-if="activeTab === item.value"></view>
      </view>
    </view>

    <!-- 加载状态 -->
    <view class="loading-state" v-if="loading && messages.length === 0">
      <view class="skeleton-msg" v-for="n in 4" :key="n">
        <view class="skeleton skeleton-avatar"></view>
        <view class="skeleton-msg-content">
          <view class="skeleton skeleton-msg-title"></view>
          <view class="skeleton skeleton-msg-line"></view>
        </view>
      </view>
    </view>

    <!-- 操作栏 -->
    <view class="action-bar animate-fadeIn" v-if="!loading && filteredMessages.length > 0">
      <text class="message-count">共{{ filteredMessages.length }}条消息{{ unreadCount > 0 ? '，' + unreadCount + '条未读' : '' }}</text>
      <view class="action-btn" v-if="unreadCount > 0" @click="markAllRead">
        <image src="/static/icons/icon-check-circle.svg" mode="aspectFit" class="action-icon-img"></image>
        <text>全部已读</text>
      </view>
    </view>

    <!-- 消息列表 -->
    <view class="message-list animate-fadeIn" v-if="!loading || messages.length > 0">
      <view class="swipe-wrapper" v-for="(item, idx) in filteredMessages" :key="item._id">
        <!-- 删除按钮（右侧露出） -->
        <view class="swipe-delete" @click.stop="onDeleteMessage(item)">
          <text>删除</text>
        </view>
        <!-- 消息主体（可左滑） -->
        <view :class="['message-item staggered-item', item.isRead ? 'read' : 'unread', swipeId === item._id ? 'swiped' : '']"
              :style="{ animationDelay: (idx * 0.06) + 's', transform: swipeId === item._id ? 'translateX(-140rpx)' : 'translateX(0)' }"
              @click="onItemClick(item)"
              @touchstart="onTouchStart($event, item._id)"
              @touchmove="onTouchMove"
              @touchend="onTouchEnd">
          <view class="message-icon">
            <view :class="['icon-circle', item.type]">
              <image :src="item.type === 'booking' ? '/static/icons/icon-calendar.svg' : item.type === 'friend' ? '/static/icons/icon-friends.svg' : '/static/icons/icon-bell.svg'" mode="aspectFit" class="icon-type-img"></image>
            </view>
            <view class="unread-dot" v-if="!item.isRead"></view>
          </view>
          <view class="message-content">
            <view class="message-header">
              <text class="message-title">{{ item.title }}</text>
              <text class="message-time">{{ formatTime(item.createdAt) }}</text>
            </view>
            <text class="message-desc">{{ item.content }}</text>
          </view>
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-if="!loading && filteredMessages.length === 0 && !loadError">
      <image src="/static/icons/icon-inbox.svg" mode="aspectFit" class="empty-icon-img"></image>
      <text class="empty-text">暂无消息</text>
    </view>

    <!-- 网络错误重试 -->
    <view class="error-state" v-if="loadError">
      <image src="/static/icons/icon-warning.svg" mode="aspectFit" class="error-icon-img"></image>
      <text class="error-text">网络加载失败</text>
      <view class="retry-btn" @click="loadMessages"><text>点击重试</text></view>
    </view>
  </view>
</template>

<script>
import { getMessages, markMessageRead, deleteMessage } from '@/utils/request'
import { checkLogin } from '@/utils/guard'

export default {
  data() {
    return {
      activeTab: 'all',
      tabs: [
        { value: 'all', label: '全部' },
        { value: 'booking', label: '预约消息' },
        { value: 'friend', label: '好友动态' },
        { value: 'system', label: '系统通知' }
      ],
      messages: [],
      loading: false,
      loadError: false,
      swipeId: null,
      touchStartX: 0,
      touchStartY: 0,
      touchCurrentId: null
    }
  },
  computed: {
    filteredMessages() {
      if (this.activeTab === 'all') return this.messages
      return this.messages.filter(m => m.type === this.activeTab)
    },
    unreadCount() {
      return this.messages.filter(m => !m.isRead).length
    }
  },
  onShow() { if (!checkLogin()) return; this.loadMessages() },
  onPullDownRefresh() { this.loadMessages(); uni.stopPullDownRefresh() },
  methods: {
    async loadMessages() {
      this.loading = true
      this.loadError = false
      try {
        const res = await getMessages({ type: this.activeTab })
        if (res.success) this.messages = res.data || []
      } catch (e) {
        console.error('加载消息失败:', e)
        this.loadError = true
      } finally { this.loading = false }
    },
    onTabChange(value) { this.activeTab = value; this.loadMessages() },
    async viewMessage(item) {
      if (!item.isRead) {
        await markMessageRead(item._id)
        this.messages = this.messages.map(m => m._id === item._id ? { ...m, isRead: true } : m)
        const app = getApp()
        if (app && app.updateUnreadBadge) app.updateUnreadBadge()
      }
      if (item.type === 'booking') {
        uni.switchTab({ url: '/pages/booking/my-bookings/my-bookings' })
      } else if (item.type === 'friend') {
        uni.showToast({ title: '好友动态详情开发中', icon: 'none' })
      } else {
        uni.showToast({ title: '系统通知详情开发中', icon: 'none' })
      }
    },
    async markAllRead() {
      uni.showLoading({ title: '处理中...' })
      const res = await markMessageRead('all')
      uni.hideLoading()
      if (res && res.success) {
        this.messages = this.messages.map(m => ({ ...m, isRead: true }))
        uni.showToast({ title: '已全部标记为已读', icon: 'success' })
        // 更新 tabBar 角标
        const app = getApp()
        if (app && app.updateUnreadBadge) app.updateUnreadBadge()
      }
    },
    async onDeleteMessage(item) {
      uni.showModal({
        title: '删除消息',
        content: '确定删除这条消息吗？',
        confirmColor: '#FF6B6B',
        success: async (res) => {
          if (res.confirm) {
            try {
              await deleteMessage(item._id)
              this.messages = this.messages.filter(m => m._id !== item._id)
              uni.showToast({ title: '已删除', icon: 'success' })
              const app = getApp()
              if (app && app.updateUnreadBadge) app.updateUnreadBadge()
            } catch (e) {
              uni.showToast({ title: '删除失败', icon: 'none' })
            }
          }
        }
      })
    },
    onItemClick(item) {
      if (this.swipeId === item._id) {
        this.swipeId = null
        return
      }
      this.viewMessage(item)
    },
    onTouchStart(e, id) {
      const touch = e.touches[0]
      this.touchStartX = touch.clientX
      this.touchStartY = touch.clientY
      this.touchCurrentId = id
      // 如果点的是另一条已滑出的消息，先收回去
      if (this.swipeId && this.swipeId !== id) {
        this.swipeId = null
      }
    },
    onTouchMove(e) {
      // 实时滑动时可以做更多效果，这里保持简单
    },
    onTouchEnd(e) {
      if (!this.touchCurrentId) return
      const touch = e.changedTouches[0]
      const dx = touch.clientX - this.touchStartX
      const dy = touch.clientY - this.touchStartY
      // 水平滑动距离 > 垂直滑动距离才触发
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) {
          // 左滑 -> 展开
          this.swipeId = this.touchCurrentId
        } else {
          // 右滑 -> 收起
          this.swipeId = null
        }
      }
      this.touchCurrentId = null
    },
    onSwipeClick(item, e) {
      if (e.index === 0) {
        this.onDeleteMessage(item)
      }
    },
    formatTime(dateStr) {
      if (!dateStr) return ''
      const d = new Date(dateStr)
      const now = new Date()
      const diff = now - d
      if (diff < 60000) return '刚刚'
      if (diff < 3600000) return Math.floor(diff / 60000) + '分钟前'
      if (diff < 86400000) return Math.floor(diff / 3600000) + '小时前'
      if (diff < 172800000) return '昨天'
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${m}-${day}`
    }
  }
}
</script>

<style scoped>
.page-container { min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.06), transparent 50%), #F5F7FA; }
.tab-bar { display: flex; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-bottom: 1rpx solid var(--glass-border); padding: 0 30rpx; box-shadow: var(--shadow-sm); position: sticky; top: 0; z-index: 10; }
.tab-item { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 28rpx 0; position: relative; }
.tab-item text { font-size: 28rpx; color: #666; transition: all 0.3s ease; }
.tab-item.active text { color: #5B7FFF; font-weight: 600; }
.tab-line { position: absolute; bottom: 0; width: 48rpx; height: 6rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 3rpx; box-shadow: 0 0 8rpx rgba(91,127,255,0.4); }
.action-bar { display: flex; align-items: center; justify-content: space-between; padding: 20rpx 30rpx; }
.message-count { font-size: 24rpx; color: #999; }
.action-btn { display: flex; align-items: center; gap: 8rpx; font-size: 24rpx; color: #5B7FFF; }
.action-icon-img { width: 28rpx; height: 28rpx; }
.message-list { padding: 0 30rpx; display: flex; flex-direction: column; gap: 20rpx; }
.swipe-wrapper { position: relative; overflow: hidden; border-radius: 20rpx; }
.swipe-delete { position: absolute; right: 0; top: 0; bottom: 0; width: 140rpx; background: #FF6B6B; display: flex; align-items: center; justify-content: center; border-radius: 20rpx; z-index: 1; }
.swipe-delete text { color: #fff; font-size: 28rpx; }
.message-item { display: flex; padding: 28rpx 24rpx; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.06); transition: transform 0.25s ease; position: relative; z-index: 2; }
.message-item.swiped:active { transform: translateX(-140rpx); }
.message-item:not(.swiped):active { transform: scale(0.99); box-shadow: 0 2rpx 8rpx rgba(91,127,255,0.1); }
.message-item.unread { border-left: 6rpx solid #5B7FFF; background: rgba(91,127,255,0.04); }
.message-icon { position: relative; margin-right: 20rpx; }
.icon-circle { width: 80rpx; height: 80rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 36rpx; }
.icon-type-img { width: 36rpx; height: 36rpx; }
.icon-circle.booking { background: rgba(253,203,110,0.15); }
.icon-circle.friend { background: rgba(91,127,255,0.15); }
.icon-circle.system { background: rgba(153,153,153,0.15); }
.unread-dot { position: absolute; top: 0; right: 0; width: 16rpx; height: 16rpx; background: #FF6B6B; border-radius: 50%; border: 4rpx solid #fff; box-shadow: 0 0 8rpx rgba(255,107,107,0.5); animation: pulse 2s ease-in-out infinite; }
.message-content { flex: 1; }
.message-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8rpx; }
.message-title { font-size: 30rpx; font-weight: 500; color: #333; }
.message-item.read .message-title { color: #666; }
.message-time { font-size: 22rpx; color: #CCC; }
.message-desc { font-size: 26rpx; color: #999; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 160rpx 0; }
.empty-icon-img { width: 120rpx; height: 120rpx; margin-bottom: 24rpx; }
.empty-text { font-size: 28rpx; color: #999; }
.loading-state { display: flex; flex-direction: column; gap: 20rpx; padding: 0 30rpx; }
.skeleton-msg { display: flex; gap: 20rpx; padding: 28rpx 0; border-bottom: 1rpx solid #F5F5F5; }
.skeleton-avatar { width: 80rpx; height: 80rpx; border-radius: 50%; flex-shrink: 0; }
.skeleton-msg-content { flex: 1; display: flex; flex-direction: column; gap: 12rpx; justify-content: center; }
.skeleton-msg-title { width: 50%; height: 28rpx; border-radius: 8rpx; }
.skeleton-msg-line { width: 80%; height: 24rpx; border-radius: 8rpx; }
.error-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 160rpx 0; }
.error-icon-img { width: 80rpx; height: 80rpx; margin-bottom: 16rpx; }
.error-text { font-size: 28rpx; color: #999; margin-bottom: 24rpx; }
.retry-btn { padding: 16rpx 48rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); border-radius: 40rpx; }
.retry-btn text { color: #fff; font-size: 28rpx; }
</style>
