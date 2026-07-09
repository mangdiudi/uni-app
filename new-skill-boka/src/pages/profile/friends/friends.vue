<template>
  <view class="page-container">
    <!-- Tab 切换 -->
    <view class="tab-bar">
      <view :class="['tab-item', activeTab === 'friends' ? 'active' : '']" @click="activeTab = 'friends'">
        <text>好友列表</text>
      </view>
      <view :class="['tab-item', activeTab === 'search' ? 'active' : '']" @click="activeTab = 'search'">
        <text>添加好友</text>
      </view>
      <view :class="['tab-item', activeTab === 'requests' ? 'active' : '']" @click="activeTab = 'requests'">
        <text>请求<text class="badge" v-if="requestCount > 0">{{ requestCount }}</text></text>
      </view>
    </view>

    <!-- 好友列表 -->
    <view v-if="activeTab === 'friends'">
      <view class="friend-list" v-if="friends.length > 0">
        <view class="friend-item staggered-item" v-for="(item, idx) in friends" :key="item._id"
              :style="{ animationDelay: (idx * 0.05) + 's' }">
          <view class="friend-avatar">
            <image :src="item.avatarUrl || '/static/avatar-default.png'" mode="aspectFill"></image>
          </view>
          <text class="friend-name">{{ item.nickName }}</text>
        </view>
      </view>
      <view class="empty-state" v-else>
        <image src="/static/icons/icon-friends.svg" class="empty-icon-img" mode="aspectFit" />
        <text class="empty-text">还没有好友</text>
        <text class="empty-tip">去「添加好友」搜索添加吧</text>
      </view>
    </view>

    <!-- 搜索用户 -->
    <view v-if="activeTab === 'search'">
      <view class="search-box">
        <image src="/static/icons/icon-search.svg" class="search-icon-img" mode="aspectFit" />
        <input class="search-input" placeholder="输入昵称搜索用户" v-model="searchKeyword"
               @confirm="onSearch" confirm-type="search" />
        <view class="search-btn" @click="onSearch"><text>搜索</text></view>
      </view>
      <view class="search-results" v-if="searchResults.length > 0">
        <view class="friend-item staggered-item" v-for="(item, idx) in searchResults" :key="item._id"
              :style="{ animationDelay: (idx * 0.05) + 's' }">
          <view class="friend-avatar">
            <image :src="item.avatarUrl || '/static/avatar-default.png'" mode="aspectFill"></image>
          </view>
          <text class="friend-name">{{ item.nickName }}</text>
          <view class="add-btn" @click="onSendRequest(item._id)"><text>添加</text></view>
        </view>
      </view>
      <view class="empty-state" v-if="searched && searchResults.length === 0">
        <image src="/static/icons/icon-search.svg" class="empty-icon-img" mode="aspectFit" />
        <text class="empty-text">未找到相关用户</text>
      </view>
      <view class="search-tip" v-if="!searched">
        <text>输入对方昵称即可搜索添加好友</text>
      </view>
    </view>

    <!-- 好友请求 -->
    <view v-if="activeTab === 'requests'">
      <view class="request-list" v-if="requests.length > 0">
        <view class="request-item staggered-item" v-for="(item, idx) in requests" :key="item._id"
              :style="{ animationDelay: (idx * 0.05) + 's' }">
          <view class="friend-avatar">
            <image :src="item.from.avatarUrl || '/static/avatar-default.png'" mode="aspectFill"></image>
          </view>
          <view class="request-info">
            <text class="friend-name">{{ item.from.nickName }}</text>
            <text class="request-time">{{ formatTime(item.createdAt) }}</text>
          </view>
          <view class="request-actions">
            <view class="accept-btn" @click="onAccept(item._id)"><text>接受</text></view>
            <view class="reject-btn" @click="onReject(item._id)"><text>拒绝</text></view>
          </view>
        </view>
      </view>
      <view class="empty-state" v-else>
        <image src="/static/icons/icon-inbox.svg" class="empty-icon-img" mode="aspectFit" />
        <text class="empty-text">暂无好友请求</text>
      </view>
    </view>
  </view>
</template>

<script>
import { getFriendList, getFriendRequests, searchUsers, sendFriendRequest, acceptFriendRequest, rejectFriendRequest } from '@/utils/request'
import { checkLogin } from '@/utils/guard'

export default {
  data() {
    return {
      activeTab: 'friends',
      friends: [],
      requests: [],
      requestCount: 0,
      searchKeyword: '',
      searchResults: [],
      searched: false
    }
  },
  onShow() {
    if (!checkLogin()) return
    this.loadFriends()
    this.loadRequests()
  },
  methods: {
    async loadFriends() {
      try {
        const res = await getFriendList()
        if (res.success) this.friends = res.data
      } catch (e) { console.error('加载好友列表失败:', e) }
    },
    async loadRequests() {
      try {
        const res = await getFriendRequests()
        if (res.success) {
          this.requests = res.data
          this.requestCount = res.data.length
        }
      } catch (e) { console.error('加载好友请求失败:', e) }
    },
    async onSearch() {
      if (!this.searchKeyword.trim()) {
        uni.showToast({ title: '请输入昵称', icon: 'none' })
        return
      }
      try {
        const res = await searchUsers(this.searchKeyword.trim())
        if (res.success) {
          this.searchResults = res.data
          this.searched = true
        }
      } catch (e) { console.error('搜索失败:', e) }
    },
    async onSendRequest(userId) {
      try {
        const res = await sendFriendRequest(userId)
        if (res.success) {
          uni.showToast({ title: '请求已发送', icon: 'success' })
          this.searchResults = this.searchResults.filter(u => u._id !== userId)
        }
      } catch (e) {
        uni.showToast({ title: e.message || '发送失败', icon: 'none' })
      }
    },
    async onAccept(id) {
      console.log('[好友] 接受请求, id:', id)
      try {
        const res = await acceptFriendRequest(id)
        console.log('[好友] 接受结果:', JSON.stringify(res))
        if (res.success) {
          uni.showToast({ title: '已添加好友', icon: 'success' })
          this.requests = this.requests.filter(r => r._id !== id)
          this.requestCount = this.requests.length
          this.loadFriends()
        } else {
          uni.showToast({ title: res.errMsg || '操作失败', icon: 'none' })
        }
      } catch (e) {
        console.error('[好友] 接受失败:', e)
        uni.showToast({ title: e.message || '操作失败', icon: 'none' })
      }
    },
    async onReject(id) {
      console.log('[好友] 拒绝请求, id:', id)
      try {
        const res = await rejectFriendRequest(id)
        console.log('[好友] 拒绝结果:', JSON.stringify(res))
        if (res.success) {
          this.requests = this.requests.filter(r => r._id !== id)
          this.requestCount = this.requests.length
        } else {
          uni.showToast({ title: res.errMsg || '操作失败', icon: 'none' })
        }
      } catch (e) {
        console.error('[好友] 拒绝失败:', e)
        uni.showToast({ title: e.message || '操作失败', icon: 'none' })
      }
    },
    formatTime(dateStr) {
      if (!dateStr) return ''
      const d = new Date(dateStr)
      const now = new Date()
      const diff = now - d
      if (diff < 60000) return '刚刚'
      if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
      if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
      return `${d.getMonth() + 1}/${d.getDate()}`
    }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), radial-gradient(circle at 80% 90%, rgba(124,92,252,0.06), transparent 50%), #F5F7FA; }
.tab-bar { display: flex; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; padding: 8rpx; margin-bottom: 30rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.tab-item { flex: 1; text-align: center; padding: 20rpx 0; font-size: 28rpx; color: #666; border-radius: 16rpx; position: relative; transition: all 0.25s ease; }
.tab-item.active { background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; font-weight: 500; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.3); }
.badge { display: inline-block; min-width: 32rpx; height: 32rpx; line-height: 32rpx; padding: 0 8rpx; background: #FF6B6B; color: #fff; font-size: 20rpx; border-radius: 16rpx; margin-left: 4rpx; }
.friend-list, .search-results, .request-list { background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 20rpx; overflow: hidden; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.friend-item { display: flex; align-items: center; padding: 24rpx 32rpx; border-bottom: 1rpx solid #F5F5F5; }
.friend-item:last-child { border-bottom: none; }
.friend-avatar { width: 88rpx; height: 88rpx; border-radius: 50%; overflow: hidden; margin-right: 24rpx; flex-shrink: 0; }
.friend-avatar image { width: 100%; height: 100%; }
.friend-name { flex: 1; font-size: 30rpx; color: #333; }
.request-info { flex: 1; display: flex; flex-direction: column; gap: 8rpx; }
.request-time { font-size: 22rpx; color: #999; }
.request-actions { display: flex; gap: 16rpx; }
.accept-btn { padding: 12rpx 28rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; font-size: 24rpx; border-radius: 24rpx; }
.reject-btn { padding: 12rpx 28rpx; background: #F5F5F5; color: #666; font-size: 24rpx; border-radius: 24rpx; }
.add-btn { padding: 12rpx 28rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; font-size: 24rpx; border-radius: 24rpx; }
.search-box { display: flex; align-items: center; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 40rpx; padding: 0 28rpx; height: 80rpx; margin-bottom: 24rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); gap: 16rpx; }
.search-input { flex: 1; height: 80rpx; font-size: 28rpx; }
.search-btn { padding: 12rpx 24rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; font-size: 26rpx; border-radius: 24rpx; }
.empty-state { display: flex; flex-direction: column; align-items: center; padding: 120rpx 0; background: rgba(255,255,255,0.72); backdrop-filter: blur(20px); border: 1rpx solid rgba(255,255,255,0.5); border-radius: 24rpx; box-shadow: 0 8rpx 30rpx rgba(91,127,255,0.12); }
.empty-icon-img { width: 100rpx; height: 100rpx; margin-bottom: 24rpx; }
.search-icon-img { width: 32rpx; height: 32rpx; flex-shrink: 0; }
.empty-text { font-size: 28rpx; color: #999; margin-bottom: 8rpx; }
.empty-tip { font-size: 24rpx; color: #ccc; }
.search-tip { text-align: center; padding: 80rpx 0; font-size: 26rpx; color: #999; }
</style>
