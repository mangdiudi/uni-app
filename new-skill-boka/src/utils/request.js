/**
 * HTTP 请求封装 - 对齐后端 Express 路由
 */
// 根据平台自动设置 BASE_URL
// H5: 空字符串，通过 vite proxy 转发
// 小程序: 直接请求后端地址
let BASE_URL = ''
// #ifdef MP-WEIXIN
BASE_URL = 'http://124.222.116.54/boka-api'
// #endif

const getToken = () => uni.getStorageSync('token') || ''

const request = (options) => {
  return new Promise((resolve, reject) => {
    const token = getToken()
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.header || {})
      },
      success(res) {
        if (res.statusCode === 401) {
          uni.removeStorageSync('token')
          uni.removeStorageSync('userInfo')
          uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
          setTimeout(() => uni.reLaunch({ url: '/pages/login/login' }), 1500)
          reject(new Error('未授权'))
          return
        }
        const data = res.data
        if (data && data.success === false) {
          reject(new Error(data.errMsg || '请求失败'))
          return
        }
        resolve(data)
      },
      fail(err) {
        console.error('请求失败:', err)
        reject(err)
      }
    })
  })
}

// ========== 认证相关 ==========
export const wxLogin = (code) => request({ url: '/api/auth/wx-login', method: 'POST', data: { code } })
export const devLogin = (data = {}) => request({ url: '/api/auth/dev-login', method: 'POST', data })
export const phoneLogin = (data) => request({ url: '/api/auth/phone-login', method: 'POST', data })
export const refreshToken = () => request({ url: '/api/auth/refresh', method: 'POST' })

// ========== 用户相关 ==========
export const getUserInfo = () => request({ url: '/api/user/profile' })
export const updateUserInfo = (data) => request({ url: '/api/user/profile', method: 'PUT', data })
export const getUserStats = () => request({ url: '/api/user/stats' })

// ========== 商家类型 ==========
export const getMerchantTypes = () => request({ url: '/api/merchant/types' })

// ========== 商家列表 ==========
export const getMerchantList = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/merchant/list?${query}` })
}
export const getMerchantDetail = (merchantId) => request({ url: `/api/merchant/${merchantId}` })
export const getMerchantServices = (merchantId) => request({ url: `/api/merchant/${merchantId}/services` })
export const getMerchantStaff = (merchantId) => request({ url: `/api/merchant/${merchantId}/staff` })
export const getMerchantTimeSlots = (merchantId, date) => request({ url: `/api/merchant/${merchantId}/timeslots?date=${date}` })

// ========== 搜索 ==========
export const searchMerchants = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/merchant/search?${query}` })
}

// ========== 我的商家（管理端） ==========
export const getMyMerchantInfo = () => request({ url: '/api/merchant/manage/my' })
export const createMerchant = (merchantData) => request({ url: '/api/merchant/manage/draft', method: 'POST', data: merchantData })
export const updateMerchantInfo = (merchantId, updateData) => request({ url: `/api/merchant/manage/${merchantId}`, method: 'PUT', data: updateData })

// ========== 服务管理 ==========
export const addService = (merchantId, data) => request({ url: `/api/merchant/manage/${merchantId}/services`, method: 'POST', data })
export const updateService = (serviceId, data) => request({ url: `/api/merchant/manage/services/${serviceId}`, method: 'PUT', data })
export const deleteService = (serviceId) => request({ url: `/api/merchant/manage/services/${serviceId}`, method: 'DELETE' })

// ========== 技师管理 ==========
export const addStaff = (merchantId, data) => request({ url: `/api/merchant/manage/${merchantId}/staff`, method: 'POST', data })
export const updateStaff = (staffId, data) => request({ url: `/api/merchant/manage/staff/${staffId}`, method: 'PUT', data })
export const deleteStaff = (staffId) => request({ url: `/api/merchant/manage/staff/${staffId}`, method: 'DELETE' })

// ========== 预约相关 ==========
export const createBooking = (bookingData) => request({ url: '/api/booking', method: 'POST', data: bookingData })
export const getUserBookings = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/booking/list?${query}` })
}
export const updateBookingStatus = (bookingId, status) => request({ url: `/api/booking/${bookingId}/status`, method: 'PUT', data: { status } })

// ========== 商家预约管理 ==========
export const getMerchantBookings = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/merchant/manage/bookings?${query}` })
}
export const getMerchantStats = () => request({ url: '/api/merchant/manage/stats' })

// ========== 消息相关 ==========
export const getMessages = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/message/list?${query}` })
}
export const getUnreadMessageCount = () => request({ url: '/api/message/unread-count' })
export const markMessageRead = (messageId = 'all') => request({ url: '/api/message/read', method: 'PUT', data: { messageId } })
export const deleteMessage = (messageId) => request({ url: `/api/message/${messageId}`, method: 'DELETE' })

// ========== 功能开关 ==========
export const getFeatureFlags = () => request({ url: '/api/features' })

// ========== 好友相关 ==========
export const getFriendList = () => request({ url: '/api/friend/list' })
export const getFriendRequests = () => request({ url: '/api/friend/requests' })
export const searchUsers = (keyword) => request({ url: `/api/friend/search?keyword=${encodeURIComponent(keyword)}` })
export const sendFriendRequest = (recipientId) => request({ url: '/api/friend/request', method: 'POST', data: { recipientId } })
export const acceptFriendRequest = (requestId) => request({ url: `/api/friend/accept/${requestId}`, method: 'PUT' })
export const rejectFriendRequest = (requestId) => request({ url: `/api/friend/reject/${requestId}`, method: 'PUT' })

// ========== 我被邀请的预约 ==========
export const getInvitedBookings = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/booking/invited?${query}` })
}
export const respondBooking = (bookingId, status) => request({ url: `/api/booking/${bookingId}/respond`, method: 'PUT', data: { status } })
export const deleteBooking = (bookingId) => request({ url: `/api/booking/${bookingId}`, method: 'DELETE' })

// ========== 文件上传 ==========
export const uploadFile = (filePath, formData = {}) => {
  const type = formData.type || 'general'
  return new Promise((resolve, reject) => {
    const token = getToken()
    uni.uploadFile({
      url: BASE_URL + `/api/upload/${type}`,
      filePath,
      name: 'file',
      header: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      success(res) {
        const data = JSON.parse(res.data)
        if (data.success) {
          resolve(data)
        } else {
          reject(new Error(data.errMsg || '上传失败'))
        }
      },
      fail(err) {
        reject(err)
      }
    })
  })
}

// ========== 公开活动（分享拼局） ==========
export const publishActivity = (data) => request({ url: '/api/activity/publish', method: 'POST', data })
export const getActivityDetail = (id) => request({ url: `/api/activity/${id}` })
export const joinActivity = (id) => request({ url: `/api/activity/${id}/join`, method: 'POST' })
export const leaveActivity = (id) => request({ url: `/api/activity/${id}/leave`, method: 'POST' })
export const cancelActivity = (id) => request({ url: `/api/activity/${id}/cancel`, method: 'PUT' })
export const getMyPublishedActivities = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/activity/my/published?${query}` })
}
export const getMyJoinedActivities = (params) => {
  const query = buildQuery(params)
  return request({ url: `/api/activity/my/joined?${query}` })
}

// ========== 工具函数 ==========
const buildQuery = (params) => {
  if (!params) return ''
  return Object.keys(params)
    .filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&')
}
