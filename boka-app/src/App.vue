<script>
import { useUserStore } from './stores/user'
import { useFeatureStore } from './stores/features'
import { getUnreadMessageCount } from './utils/request'

export default {
  onLaunch() {
    const userStore = useUserStore()
    const featureStore = useFeatureStore()
    // 从本地缓存恢复登录状态
    const userInfo = uni.getStorageSync('userInfo')
    const token = uni.getStorageSync('token')
    if (userInfo && token) {
      userStore.setUserInfo(userInfo)
      userStore.setToken(token)
      this.updateUnreadBadge()
    }
    // 加载功能开关
    featureStore.loadFlags()
  },
  onShow() {
    const userStore = useUserStore()
    if (userStore.isLoggedIn) {
      this.updateUnreadBadge()
    }
  },
  methods: {
    async updateUnreadBadge() {
      try {
        const res = await getUnreadMessageCount()
        if (res.success) {
          const count = res.data.count
          if (count > 0) {
            uni.setTabBarBadge({ index: 2, text: count > 99 ? '99+' : String(count), fail: () => {} })
          } else {
            uni.removeTabBarBadge({ index: 2, fail: () => {} })
          }
        }
      } catch (e) {
        console.error('获取未读消息数失败:', e)
      }
    }
  }
}
</script>

<style>
/* 全局样式 */
page {
  font-family: 'PingFang SC', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  font-size: 28rpx;
  color: #333333;
  background-color: #F5F7FA;
  line-height: 1.5;
}

/* 颜色变量 */
page {
  --primary-color: #5B7FFF;
  --primary-gradient: linear-gradient(135deg, #5B7FFF 0%, #7C5CFC 100%);
  --secondary-color: #FF7043;
  --success-color: #00B894;
  --warning-color: #FDCB6E;
  --error-color: #FF6B6B;
  --bg-color: #F5F7FA;
  --card-color: #FFFFFF;
  --text-primary: #1A1A2E;
  --text-secondary: #666666;
  --text-placeholder: #999999;
  --border-color: #EEEEEE;
  --shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
  --shadow-hover: 0 8rpx 30rpx rgba(91, 127, 255, 0.2);
}

.container { padding: 30rpx; min-height: 100vh; box-sizing: border-box; }
.card { background-color: var(--card-color); border-radius: 24rpx; padding: 32rpx; margin-bottom: 24rpx; box-shadow: var(--shadow); }

.btn-primary {
  width: 100%; height: 96rpx; background: var(--primary-gradient); color: #ffffff;
  border: none; border-radius: 48rpx; font-size: 32rpx; font-weight: 600;
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(91, 127, 255, 0.35); transition: all 0.3s ease;
}
.btn-primary:active { transform: scale(0.98); box-shadow: 0 4rpx 12rpx rgba(91, 127, 255, 0.25); }

.btn-secondary {
  width: 100%; height: 96rpx; background-color: transparent; color: var(--primary-color);
  border: 2rpx solid var(--primary-color); border-radius: 48rpx; font-size: 32rpx; font-weight: 600;
  display: flex; align-items: center; justify-content: center; transition: all 0.3s ease;
}
.btn-secondary:active { background-color: rgba(91, 127, 255, 0.05); }

.text-primary { color: var(--text-primary); }
.text-secondary { color: var(--text-secondary); }
.text-placeholder { color: var(--text-placeholder); }

.flex { display: flex; }
.flex-center { display: flex; align-items: center; justify-content: center; }
.flex-between { display: flex; align-items: center; justify-content: space-between; }
.flex-column { display: flex; flex-direction: column; }

.tag { display: inline-flex; align-items: center; padding: 8rpx 20rpx; border-radius: 20rpx; font-size: 22rpx; font-weight: 500; }
.tag-warning { background-color: rgba(253, 203, 110, 0.15); color: #E17055; }
.tag-success { background-color: rgba(0, 184, 148, 0.15); color: #00B894; }
.tag-primary { background-color: rgba(91, 127, 255, 0.15); color: var(--primary-color); }
.tag-default { background-color: rgba(153, 153, 153, 0.15); color: #999999; }

@keyframes fadeIn { from { opacity: 0; transform: translateY(20rpx); } to { opacity: 1; transform: translateY(0); } }
@keyframes slideUp { from { opacity: 0; transform: translateY(60rpx); } to { opacity: 1; transform: translateY(0); } }
@keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
.animate-fadeIn { animation: fadeIn 0.4s ease-out; }
.animate-slideUp { animation: slideUp 0.5s ease-out; }

.safe-area-bottom { padding-bottom: env(safe-area-inset-bottom); }
.divider { height: 1rpx; background-color: var(--border-color); margin: 24rpx 0; }

.input {
  width: 100%; height: 88rpx; background-color: #F8F9FB; border: 2rpx solid transparent;
  border-radius: 16rpx; padding: 0 24rpx; font-size: 28rpx; color: var(--text-primary);
  box-sizing: border-box; transition: all 0.3s ease;
}
.input:focus { border-color: var(--primary-color); background-color: #ffffff; box-shadow: 0 0 0 4rpx rgba(91, 127, 255, 0.1); }

/* CSS 绘制的右箭头 chevron */
.chevron-right { display: inline-block; width: 16rpx; height: 16rpx; border-top: 3rpx solid #CCC; border-right: 3rpx solid #CCC; transform: rotate(45deg); flex-shrink: 0; }

.iconfont { font-style: normal; }
.icon-notify::before { content: "\1F514"; font-size: 40rpx; }
.icon-search::before { content: "\1F50D"; font-size: 36rpx; }
.icon-arrow-right::before { content: "\203A"; font-size: 28rpx; }
</style>
