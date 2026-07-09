<template>
  <view class="page-container">
    <!-- 步骤指示器 -->
    <view class="steps">
      <view class="step completed"><view class="step-dot"><text class="check-icon">✓</text></view><text class="step-text">选择活动</text></view>
      <view class="step-line active"></view>
      <view class="step completed"><view class="step-dot"><text class="check-icon">✓</text></view><text class="step-text">填写详情</text></view>
      <view class="step-line active"></view>
      <view class="step active"><view class="step-dot"></view><text class="step-text">选择好友</text></view>
      <view class="step-line"></view>
      <view class="step"><view class="step-dot"></view><text class="step-text">完成</text></view>
    </view>

    <!-- 已选好友预览 -->
    <view class="selected-preview animate-fadeIn" v-if="selectedFriends.length > 0">
      <text class="preview-label">已选择 {{ selectedFriends.length }} 位好友</text>
      <scroll-view scroll-x class="selected-scroll">
        <view class="selected-list">
          <view class="selected-avatar" v-for="item in selectedFriends" :key="item.id">
            <image :src="item.avatar" mode="aspectFill"></image>
            <view class="remove-btn" @click="onSelectFriend(item.id)">
              <text>✕</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 搜索框 -->
    <view class="search-box animate-fadeIn">
      <image src="/static/icons/icon-search.svg" class="search-icon-img" mode="aspectFit" />
      <input class="search-input" placeholder="搜索好友" v-model="searchKey" @input="onSearch" />
    </view>

    <!-- 好友列表 -->
    <view class="friend-list animate-fadeIn">
      <view :class="['friend-item staggered-item', item.isSelected ? 'selected' : '']"
            v-for="(item, idx) in filteredFriends" :key="item.id"
            :style="{ animationDelay: (idx * 0.05) + 's' }"
            @click="onSelectFriend(item.id)">
        <view class="friend-avatar">
          <image :src="item.avatar" mode="aspectFill"></image>
          <view class="check-mark" v-if="item.isSelected">
            <text>✓</text>
          </view>
        </view>
        <view class="friend-info">
          <text class="friend-name">{{ item.name }}</text>
        </view>
        <view :class="['checkbox', item.isSelected ? 'checked' : '']">
          <text v-if="item.isSelected">✓</text>
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view class="empty-state" v-if="!loadingFriends && filteredFriends.length === 0">
      <image src="/static/icons/icon-friends.svg" class="empty-icon-img" mode="aspectFit" />
      <text class="empty-text" v-if="allFriends.length === 0">还没有好友，去添加好友吧</text>
      <text class="empty-text" v-else>没有找到相关好友</text>
      <button class="empty-btn" v-if="allFriends.length === 0" @click="goAddFriend">添加好友</button>
    </view>

    <view class="loading-state" v-if="loadingFriends">
      <text class="loading-text">加载好友列表...</text>
    </view>

    <!-- 确认按钮 -->
    <view class="bottom-bar safe-area-bottom">
      <button class="btn-secondary skip-btn" @click="onSkipToPublish">发布到群</button>
      <button class="btn-primary" @click="onConfirm">
        确认预约 ({{ selectedFriends.length }}/{{ maxParticipants - 1 }})
      </button>
    </view>
  </view>
</template>

<script>
import { getFriendList } from '@/utils/request'
import { buildQuery } from '@/utils/util'
import { createBooking, publishActivity } from '@/utils/request'
import { requestSubscribe } from '@/utils/subscribe'

export default {
  data() {
    return {
      activity: '', title: '', date: '', time: '',
      locationName: '', locationAddress: '', latitude: null, longitude: null,
      costMode: '', maxParticipants: 2, remark: '', reminder: '',
      allFriends: [], filteredFriends: [], selectedFriends: [], searchKey: '', loadingFriends: true
    }
  },
  onLoad(options) {
    const dec = (v) => { try { return decodeURIComponent(v || '') } catch { return v || '' } }
    this.activity = dec(options.activity)
    this.title = dec(options.title)
    this.date = dec(options.date)
    this.time = dec(options.time)
    this.locationName = dec(options.locationName)
    this.locationAddress = dec(options.locationAddress)
    this.latitude = parseFloat(options.latitude) || null
    this.longitude = parseFloat(options.longitude) || null
    this.costMode = dec(options.costMode) || 'aa'
    this.maxParticipants = parseInt(options.maxParticipants) || 2
    this.remark = dec(options.remark)
    this.reminder = dec(options.reminder)
    this.allFriends = []
    this.filteredFriends = []
    this.loadFriends()
  },
  methods: {
    async loadFriends() {
      try {
        const res = await getFriendList()
        if (res.success && res.data) {
          this.allFriends = res.data.map(f => ({
            ...f,
            id: f._id,
            name: f.nickName || f.name || '未设置昵称',
            avatar: f.avatarUrl || f.avatar || '/static/avatar-default.png',
            isSelected: false
          }))
          this.filteredFriends = [...this.allFriends]
        }
      } catch (e) {
        console.error('加载好友列表失败:', e)
      } finally {
        this.loadingFriends = false
      }
    },
    onSearch() {
      const key = this.searchKey.toLowerCase()
      this.filteredFriends = this.allFriends
        .filter(f => (f.name || '').toLowerCase().includes(key))
        .map(f => ({ ...f, isSelected: this.selectedFriends.some(s => s.id === f.id) }))
    },
    onSelectFriend(id) {
      const friend = this.allFriends.find(f => f.id === id)
      if (!friend) return
      const isSelected = this.selectedFriends.some(f => f.id === id)
      if (isSelected) {
        this.selectedFriends = this.selectedFriends.filter(f => f.id !== id)
      } else {
        if (this.selectedFriends.length >= this.maxParticipants - 1) {
          uni.showToast({ title: `最多选择${this.maxParticipants - 1}位好友`, icon: 'none' })
          return
        }
        this.selectedFriends.push(friend)
      }
      this.allFriends = this.allFriends.map(f => ({
        ...f, isSelected: this.selectedFriends.some(s => s.id === f.id)
      }))
      this.onSearch()
    },
    async onConfirm() {
      if (this.selectedFriends.length === 0) {
        uni.showToast({ title: '请至少选择一位好友', icon: 'none' })
        return
      }
      uni.showLoading({ title: '创建预约中...' })
      try {
        const res = await createBooking({
          type: 'friend',
          title: this.title,
          date: this.date,
          time: this.time,
          activityType: this.activity,
          activityIcon: '/static/icons/icon-friends.svg',
          participants: this.selectedFriends.map(f => ({
            userId: f.id,
            name: f.name,
            avatar: f.avatar
          })),
          locationName: this.locationName,
          locationAddress: this.locationAddress,
          latitude: this.latitude,
          longitude: this.longitude,
          remark: this.remark,
          costMode: this.costMode,
          reminder: this.reminder
        })
        uni.hideLoading()
        if (res && res.data) {
          // 请求订阅「预约成功通知」- 发起方订阅，以便被邀请方回应时收到微信通知
          await requestSubscribe('booking_result')
          const params = buildQuery({
            activity: this.activity, title: this.title, date: this.date, time: this.time,
            locationName: this.locationName, locationAddress: this.locationAddress,
            latitude: this.latitude || '', longitude: this.longitude || '',
            costMode: this.costMode,
            friends: this.selectedFriends.map(f => f.name).join(','),
            remark: this.remark, reminder: this.reminder,
            bookingId: String(res.data._id || '')
          })
          uni.redirectTo({ url: `/pages/friend/booking-success/booking-success?${params}` })
        } else {
          uni.showToast({ title: '创建失败，请重试', icon: 'none' })
        }
      } catch (err) {
        uni.hideLoading()
        console.error('创建预约失败:', err)
        uni.showToast({ title: '网络错误，请重试', icon: 'none' })
      }
    },
    goAddFriend() { uni.navigateTo({ url: '/pages/profile/friends/friends' }) },
    async onSkipToPublish() {
      uni.showLoading({ title: '发布中...' })
      try {
        const res = await publishActivity({
          title: this.title,
          activityType: this.activity,
          date: this.date,
          time: this.time,
          locationName: this.locationName,
          locationAddress: this.locationAddress,
          latitude: this.latitude,
          longitude: this.longitude,
          maxParticipants: this.maxParticipants,
          costMode: this.costMode,
          remark: this.remark,
          reminder: this.reminder
        })
        uni.hideLoading()
        if (res && res.data) {
          await requestSubscribe('booking_result')
          const params = buildQuery({
            activity: this.activity, title: this.title, date: this.date, time: this.time,
            locationName: this.locationName, locationAddress: this.locationAddress,
            latitude: this.latitude || '', longitude: this.longitude || '',
            costMode: this.costMode, friends: '分享到群',
            remark: this.remark, reminder: this.reminder,
            bookingId: String(res.data._id || ''),
            activityId: String(res.data._id || ''),
            mode: 'public'
          })
          uni.redirectTo({ url: `/pages/friend/booking-success/booking-success?${params}` })
        }
      } catch (err) {
        uni.hideLoading()
        uni.showToast({ title: '发布失败，请重试', icon: 'none' })
      }
    }
  }
}
</script>

<style scoped>
.page-container { padding: 30rpx; padding-bottom: 180rpx; min-height: 100vh; background: radial-gradient(circle at 20% 10%, rgba(91,127,255,0.08), transparent 50%), #F5F7FA; }
.steps { display: flex; align-items: center; justify-content: center; margin-bottom: 40rpx; padding: 24rpx 0; }
.step { display: flex; flex-direction: column; align-items: center; }
.step-dot { width: 24rpx; height: 24rpx; border-radius: 50%; background: #D0D0D0; margin-bottom: 12rpx; display: flex; align-items: center; justify-content: center; }
.step.active .step-dot { background: #5B7FFF; box-shadow: 0 0 0 8rpx rgba(91,127,255,0.2), 0 0 16rpx rgba(91,127,255,0.4); }
.step.completed .step-dot { background: #00B894; }
.check-icon { font-size: 16rpx; color: #fff; }
.step-text { font-size: 22rpx; color: #999; }
.step.active .step-text { color: #5B7FFF; font-weight: 500; }
.step.completed .step-text { color: #00B894; }
.step-line { width: 50rpx; height: 4rpx; background: #D0D0D0; margin: 0 6rpx; margin-bottom: 32rpx; border-radius: 4rpx; }
.step-line.active { background: linear-gradient(90deg, #5B7FFF, #7C5CFC); }
.selected-preview { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; padding: 24rpx; margin-bottom: 24rpx; box-shadow: var(--shadow-sm); }
.preview-label { font-size: 26rpx; color: #666; margin-bottom: 16rpx; display: block; }
.selected-scroll { white-space: nowrap; }
.selected-list { display: inline-flex; gap: 20rpx; }
.selected-avatar { width: 88rpx; height: 88rpx; border-radius: 50%; overflow: hidden; position: relative; flex-shrink: 0; }
.selected-avatar image { width: 100%; height: 100%; }
.remove-btn { position: absolute; top: -8rpx; right: -8rpx; width: 32rpx; height: 32rpx; background: #FF6B6B; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 4rpx solid #fff; }
.remove-btn text { font-size: 16rpx; color: #fff; }
.search-box { display: flex; align-items: center; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 40rpx; padding: 0 28rpx; height: 80rpx; margin-bottom: 24rpx; box-shadow: var(--shadow-sm); gap: 16rpx; }
.search-input { flex: 1; height: 80rpx; font-size: 28rpx; }
.friend-list { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 20rpx; overflow: hidden; box-shadow: var(--shadow-sm); }
.friend-item { display: flex; align-items: center; padding: 24rpx 32rpx; border-bottom: 1rpx solid #F5F5F5; }
.friend-item:last-child { border-bottom: none; }
.friend-item.selected { background: rgba(91,127,255,0.05); }
.friend-avatar { width: 96rpx; height: 96rpx; border-radius: 50%; overflow: hidden; margin-right: 24rpx; position: relative; }
.friend-avatar image { width: 100%; height: 100%; }
.check-mark { position: absolute; bottom: 0; right: 0; width: 32rpx; height: 32rpx; background: #5B7FFF; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 4rpx solid #fff; }
.check-mark text { font-size: 16rpx; color: #fff; }
.friend-info { flex: 1; }
.friend-name { font-size: 30rpx; color: #333; }
.checkbox { width: 48rpx; height: 48rpx; border: 2rpx solid #D0D0D0; border-radius: 50%; display: flex; align-items: center; justify-content: center; }
.checkbox.checked { background: #5B7FFF; border-color: #5B7FFF; }
.checkbox text { font-size: 24rpx; color: #fff; }
.empty-state { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 120rpx 0; }
.empty-icon-img { width: 120rpx; height: 120rpx; margin-bottom: 24rpx; }
.search-icon-img { width: 32rpx; height: 32rpx; flex-shrink: 0; }
.empty-text { font-size: 28rpx; color: #999; margin-bottom: 24rpx; }
.empty-btn { width: 240rpx; height: 80rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 40rpx; font-size: 28rpx; font-weight: 600; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.3); }
.loading-state { display: flex; align-items: center; justify-content: center; padding: 80rpx 0; }
.loading-text { font-size: 28rpx; color: #999; }
.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 24rpx 30rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1rpx solid var(--glass-border); box-shadow: 0 -4rpx 20rpx rgba(91,127,255,0.06); display: flex; gap: 20rpx; }
.skip-btn { flex: 1; height: 96rpx; display: flex; align-items: center; justify-content: center; background: #fff; color: #07C160; border: 2rpx solid #07C160; border-radius: 48rpx; font-size: 30rpx; font-weight: 500; padding: 0; margin: 0; line-height: normal; }
.skip-btn::after { display: none; }
</style>
