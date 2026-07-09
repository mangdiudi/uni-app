<template>
  <view class="page-container">
    <!-- 步骤指示器 -->
    <view class="steps">
      <view class="step completed"><view class="step-dot"><text class="check-icon">✓</text></view><text class="step-text">选择活动</text></view>
      <view class="step-line active"></view>
      <view class="step active"><view class="step-dot"></view><text class="step-text">填写详情</text></view>
      <view class="step-line"></view>
      <view class="step"><view class="step-dot"></view><text class="step-text">邀请/发布</text></view>
      <view class="step-line"></view>
      <view class="step"><view class="step-dot"></view><text class="step-text">完成</text></view>
    </view>

    <!-- 活动类型标签 -->
    <view class="activity-tag animate-fadeIn">
      <image src="/static/icons/icon-friends.svg" class="tag-icon" mode="aspectFit" /><text>{{ activity }}</text>
    </view>

    <!-- 表单 -->
    <view class="form-section animate-fadeIn">
      <view class="form-item">
        <text class="form-label">活动名称</text>
        <input class="form-input" placeholder="例如：周六聚餐" v-model="formData.title" />
      </view>

      <view class="form-item">
        <text class="form-label">选择日期</text>
        <picker mode="date" :value="formData.date" :start="todayStr" @change="onDateChange">
          <view class="picker-row">
            <text :class="['picker-value', !formData.date ? 'placeholder' : '']">{{ formData.date || '请选择日期' }}</text>
            <view class="chevron-right"></view>
          </view>
        </picker>
      </view>

      <view class="form-item">
        <text class="form-label">选择时间</text>
        <picker mode="time" :value="formData.time" @change="onTimeChange">
          <view class="picker-row">
            <text :class="['picker-value', !formData.time ? 'placeholder' : '']">{{ formData.time || '请选择时间' }}</text>
            <view class="chevron-right"></view>
          </view>
        </picker>
      </view>

      <view class="form-item">
        <text class="form-label">活动地点</text>
        <view class="location-picker" @click="onChooseLocation">
          <view class="location-empty" v-if="!formData.locationName">
            <image src="/static/icons/icon-location.svg" class="loc-icon-img" mode="aspectFit" />
            <text class="loc-placeholder">点击选择活动地点</text>
            <view class="chevron-right"></view>
          </view>
          <view class="location-selected" v-else>
            <view class="loc-info">
              <view class="loc-name-row"><image src="/static/icons/icon-location.svg" class="loc-name-icon" mode="aspectFit" /><text class="loc-name">{{ formData.locationName }}</text></view>
              <text class="loc-address" v-if="formData.locationAddress">{{ formData.locationAddress }}</text>
            </view>
            <text class="loc-change">更换</text>
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">费用模式</text>
        <view class="cost-options">
          <view :class="['cost-item', formData.costMode === item.value ? 'selected' : '']"
                v-for="item in costModes" :key="item.value"
                @click="onSelectCostMode(item.value)">
            <image :src="item.value === 'aa' ? '/static/icons/icon-money.svg' : '/static/icons/icon-gift.svg'" class="cost-icon-img" mode="aspectFit" />
            <text>{{ item.label }}</text>
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">参与人数</text>
        <view class="counter">
          <view :class="['counter-btn', formData.maxParticipants <= 2 ? 'disabled' : '']" @click="onParticipantsChange('subtract')">
            <text>－</text>
          </view>
          <text class="counter-value">{{ formData.maxParticipants }}人</text>
          <view :class="['counter-btn', formData.maxParticipants >= 20 ? 'disabled' : '']" @click="onParticipantsChange('add')">
            <text>＋</text>
          </view>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">提醒时间</text>
        <view class="reminder-pickers">
          <picker mode="date" :value="formData.reminderDate" :start="todayStr" @change="onReminderDateChange">
            <view class="picker-row">
              <text :class="['picker-value', !formData.reminderDate ? 'placeholder' : '']">{{ formData.reminderDate || '提醒日期' }}</text>
              <view class="chevron-right"></view>
            </view>
          </picker>
          <picker mode="time" :value="formData.reminderTime" @change="onReminderTimeChange">
            <view class="picker-row">
              <text :class="['picker-value', !formData.reminderTime ? 'placeholder' : '']">{{ formData.reminderTime || '提醒时间' }}</text>
              <view class="chevron-right"></view>
            </view>
          </picker>
        </view>
      </view>

      <view class="form-item">
        <text class="form-label">备注</text>
        <textarea class="form-textarea" placeholder="添加备注信息（选填）" v-model="formData.remark" maxlength="200" />
      </view>
    </view>

    <!-- 底部双按钮 -->
    <view class="bottom-bar safe-area-bottom">
      <button class="btn-secondary" @click="onPublishToGroup">
        <image src="/static/icons/icon-share.svg" class="btn-ico" mode="aspectFit" />
        <text>发布到群</text>
      </button>
      <button class="btn-primary" @click="onNext">
        <image src="/static/icons/icon-friends.svg" class="btn-ico" mode="aspectFit" />
        <text>邀请好友</text>
      </button>
    </view>
  </view>
</template>

<script>
import { buildQuery } from '@/utils/util'
import { publishActivity } from '@/utils/request'
import { requestSubscribe } from '@/utils/subscribe'

export default {
  data() {
    return {
      activity: '',
      activityId: 0,
      formData: {
        title: '', date: '', time: '',
        locationName: '', locationAddress: '', latitude: null, longitude: null,
        costMode: 'aa', maxParticipants: 2, remark: '',
        reminderDate: '', reminderTime: ''
      },
      todayStr: '',
      costModes: [
        { value: 'aa', label: 'AA制' },
        { value: 'treat', label: '我请客' }
      ]
    }
  },
  onLoad(options) {
    this.activity = decodeURIComponent(options.activity || '')
    this.activityId = options.activityId || 0
    const today = new Date()
    this.todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  },
  methods: {
    onDateChange(e) { this.formData.date = e.detail.value },
    onTimeChange(e) { this.formData.time = e.detail.value },
    onReminderDateChange(e) { this.formData.reminderDate = e.detail.value },
    onReminderTimeChange(e) { this.formData.reminderTime = e.detail.value },
    onSelectCostMode(value) { this.formData.costMode = value },
    onParticipantsChange(type) {
      if (type === 'add' && this.formData.maxParticipants < 20) this.formData.maxParticipants++
      else if (type === 'subtract' && this.formData.maxParticipants > 2) this.formData.maxParticipants--
    },
    onChooseLocation() {
      // #ifdef MP-WEIXIN
      uni.chooseLocation({
        success: (res) => {
          this.formData.locationName = res.name || '未命名地点'
          this.formData.locationAddress = res.address || ''
          this.formData.latitude = res.latitude
          this.formData.longitude = res.longitude
        },
        fail: (err) => {
          console.error('chooseLocation fail:', err)
          if (err.errMsg && err.errMsg.indexOf('cancel') !== -1) {
            return
          }
          if (err.errMsg && err.errMsg.indexOf('auth') !== -1) {
            uni.showModal({
              title: '需要位置权限',
              content: '请在设置中开启位置授权，否则无法选择活动地点',
              confirmText: '去设置',
              success: (res) => {
                if (res.confirm) uni.openSetting()
              }
            })
          } else if (err.errMsg && err.errMsg.indexOf('invalid appid') !== -1) {
            uni.showToast({ title: '请先配置小程序AppID', icon: 'none', duration: 3000 })
          } else {
            uni.showToast({ title: '获取位置失败：' + (err.errMsg || '未知错误'), icon: 'none', duration: 3000 })
          }
        }
      })
      // #endif
      // #ifndef MP-WEIXIN
      uni.showModal({
        title: '输入活动地点',
        editable: true,
        placeholderText: '例如：星巴克（xx路店）',
        success: (res) => {
          if (res.confirm && res.content) {
            this.formData.locationName = res.content
            this.formData.locationAddress = ''
            this.formData.latitude = null
            this.formData.longitude = null
          }
        }
      })
      // #endif
    },
    async onPublishToGroup() {
      const { formData, activity } = this
      if (!formData.title.trim()) { uni.showToast({ title: '请输入活动名称', icon: 'none' }); return }
      if (!formData.date) { uni.showToast({ title: '请选择日期', icon: 'none' }); return }
      if (!formData.time) { uni.showToast({ title: '请选择时间', icon: 'none' }); return }
      if (!formData.locationName) { uni.showToast({ title: '请选择活动地点', icon: 'none' }); return }
      uni.showLoading({ title: '发布活动中...' })
      try {
        const res = await publishActivity({
          title: formData.title,
          activityType: activity,
          date: formData.date,
          time: formData.time,
          locationName: formData.locationName,
          locationAddress: formData.locationAddress,
          latitude: formData.latitude,
          longitude: formData.longitude,
          maxParticipants: formData.maxParticipants,
          costMode: formData.costMode,
          remark: formData.remark,
          reminder: formData.reminderDate && formData.reminderTime ? `${formData.reminderDate} ${formData.reminderTime}` : ''
        })
        uni.hideLoading()
        if (res && res.data) {
          await requestSubscribe('booking_result')
          const params = buildQuery({
            activity, title: formData.title, date: formData.date, time: formData.time,
            locationName: formData.locationName, locationAddress: formData.locationAddress,
            latitude: formData.latitude || '', longitude: formData.longitude || '',
            costMode: formData.costMode, friends: '分享到群',
            remark: formData.remark,
            reminder: formData.reminderDate && formData.reminderTime ? `${formData.reminderDate} ${formData.reminderTime}` : '',
            bookingId: String(res.data._id || ''),
            activityId: String(res.data._id || ''),
            mode: 'public'
          })
          uni.redirectTo({ url: `/pages/friend/booking-success/booking-success?${params}` })
        } else {
          uni.showToast({ title: '发布失败，请重试', icon: 'none' })
        }
      } catch (err) {
        uni.hideLoading()
        console.error('发布活动失败:', err)
        uni.showToast({ title: '网络错误，请重试', icon: 'none' })
      }
    },
    onNext() {
      const { formData, activity } = this
      if (!formData.title.trim()) { uni.showToast({ title: '请输入活动名称', icon: 'none' }); return }
      if (!formData.date) { uni.showToast({ title: '请选择日期', icon: 'none' }); return }
      if (!formData.time) { uni.showToast({ title: '请选择时间', icon: 'none' }); return }
      if (!formData.locationName) { uni.showToast({ title: '请选择活动地点', icon: 'none' }); return }
      const reminder = formData.reminderDate && formData.reminderTime
        ? `${formData.reminderDate} ${formData.reminderTime}`
        : ''
      const params = buildQuery({
        activity, title: formData.title, date: formData.date, time: formData.time,
        locationName: formData.locationName, locationAddress: formData.locationAddress,
        latitude: formData.latitude || '', longitude: formData.longitude || '',
        costMode: formData.costMode,
        maxParticipants: formData.maxParticipants, remark: formData.remark, reminder
      })
      uni.navigateTo({ url: `/pages/friend/select-friends/select-friends?${params}` })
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
.activity-tag { display: inline-flex; align-items: center; gap: 8rpx; background: rgba(91,127,255,0.1); color: #5B7FFF; padding: 12rpx 24rpx; border-radius: 20rpx; font-size: 26rpx; font-weight: 500; margin-bottom: 30rpx; }
.tag-icon { width: 28rpx; height: 28rpx; }
.form-section { background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1rpx solid var(--glass-border); border-radius: 24rpx; padding: 24rpx 32rpx; box-shadow: var(--shadow-sm); }
.form-item { padding: 28rpx 0; border-bottom: 1rpx solid #F5F5F5; }
.form-item:last-child { border-bottom: none; }
.form-label { font-size: 28rpx; font-weight: 500; color: #333; margin-bottom: 20rpx; display: block; }
.form-input { width: 100%; height: 80rpx; background: #F8F9FB; border-radius: 12rpx; padding: 0 20rpx; font-size: 28rpx; box-sizing: border-box; border: 2rpx solid transparent; transition: all 0.3s ease; }
.form-input:focus { border-color: #5B7FFF; background: #fff; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.1); }
.picker-row { display: flex; align-items: center; justify-content: space-between; height: 80rpx; background: #F8F9FB; border-radius: 12rpx; padding: 0 20rpx; border: 2rpx solid transparent; transition: all 0.3s ease; }
.picker-row:focus-within { border-color: #5B7FFF; background: #fff; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.1); }
.picker-value { font-size: 28rpx; color: #333; }
.picker-value.placeholder { color: #999; }
.reminder-pickers { display: flex; gap: 20rpx; }
.reminder-pickers picker { flex: 1; }
.location-picker { background: #F8F9FB; border-radius: 16rpx; padding: 24rpx 20rpx; }
.location-empty { display: flex; align-items: center; gap: 12rpx; }
.loc-icon-img { width: 32rpx; height: 32rpx; flex-shrink: 0; }
.loc-placeholder { flex: 1; font-size: 28rpx; color: #999; }
.loc-name-row { display: flex; align-items: center; gap: 8rpx; }
.loc-name-icon { width: 28rpx; height: 28rpx; flex-shrink: 0; }
.location-selected { display: flex; align-items: center; justify-content: space-between; gap: 16rpx; }
.loc-info { flex: 1; display: flex; flex-direction: column; gap: 8rpx; }
.loc-name { font-size: 28rpx; color: #333; font-weight: 500; }
.loc-address { font-size: 24rpx; color: #999; }
.loc-change { font-size: 26rpx; color: #5B7FFF; flex-shrink: 0; }
.cost-options { display: flex; gap: 20rpx; }
.cost-item { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 24rpx; background: #F8F9FB; border-radius: 16rpx; border: 2rpx solid transparent; }
.cost-item.selected { background: rgba(91,127,255,0.1); border-color: #5B7FFF; }
.cost-icon-img { width: 40rpx; height: 40rpx; margin-bottom: 8rpx; }
.cost-item text:last-child { font-size: 26rpx; color: #333; }
.counter { display: flex; align-items: center; gap: 24rpx; }
.counter-btn { width: 64rpx; height: 64rpx; display: flex; align-items: center; justify-content: center; background: #F8F9FB; border-radius: 50%; font-size: 32rpx; }
.counter-btn.disabled { opacity: 0.5; }
.counter-value { font-size: 32rpx; font-weight: 600; color: #333; min-width: 80rpx; text-align: center; }
.form-textarea { width: 100%; min-height: 160rpx; background: #F8F9FB; border-radius: 12rpx; padding: 20rpx; font-size: 28rpx; box-sizing: border-box; border: 2rpx solid transparent; transition: all 0.3s ease; }
.form-textarea:focus { border-color: #5B7FFF; background: #fff; box-shadow: 0 0 0 4rpx rgba(91,127,255,0.1); }
.bottom-bar { position: fixed; bottom: 0; left: 0; right: 0; padding: 24rpx 30rpx; background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-top: 1rpx solid var(--glass-border); box-shadow: 0 -4rpx 20rpx rgba(91,127,255,0.06); display: flex; gap: 20rpx; }
.btn-secondary { flex: 1; height: 96rpx; display: flex; align-items: center; justify-content: center; gap: 8rpx; background: #fff; color: #07C160; border: 2rpx solid #07C160; border-radius: 48rpx; font-size: 30rpx; font-weight: 500; padding: 0; margin: 0; line-height: normal; }
.btn-secondary::after { display: none; }
.btn-primary { flex: 1; height: 96rpx; display: flex; align-items: center; justify-content: center; gap: 8rpx; background: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%); color: #fff; border: none; border-radius: 48rpx; font-size: 30rpx; font-weight: 600; padding: 0; margin: 0; line-height: normal; box-shadow: 0 4rpx 16rpx rgba(91,127,255,0.3); }
.btn-primary::after { display: none; }
.btn-ico { width: 32rpx; height: 32rpx; }
</style>
