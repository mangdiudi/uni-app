const db = wx.cloud.database()
const _ = db.command
const app = getApp()

// ==================== 用户 ====================

function getUser(openid) {
  return db.collection('users').where({ _openid: openid }).get()
    .then(res => res.data[0] || null)
}

function saveUser(userInfo) {
  return db.collection('users').add({
    data: {
      nickName: userInfo.nickName || '微信用户',
      avatarUrl: userInfo.avatarUrl || '',
      phone: userInfo.phone || '',
      gender: userInfo.gender || 0,
      role: 'user',
      createdAt: new Date()
    }
  })
}

function updateUser(openid, data) {
  return db.collection('users').where({ _openid: openid }).update({ data })
}

// ==================== 活动类型 ====================

function getActivityTypes() {
  return db.collection('activity_types').orderBy('sort', 'asc').get()
    .then(res => res.data)
}

// ==================== 商家类型 ====================

function getMerchantTypes() {
  return db.collection('merchant_types').orderBy('sort', 'asc').get()
    .then(res => res.data)
}

// ==================== 商家 ====================

function getMerchants(typeName, sortType) {
  let query = db.collection('merchants')
  if (typeName) {
    query = query.where({ type: typeName })
  }
  return query.get().then(res => {
    let list = res.data
    switch (sortType) {
      case 'rating':
        list.sort((a, b) => b.rating - a.rating)
        break
      case 'distance':
        list.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance))
        break
      case 'price':
        list.sort((a, b) => {
          const pa = parseInt((a.price || '0').replace(/[^0-9]/g, ''))
          const pb = parseInt((b.price || '0').replace(/[^0-9]/g, ''))
          return pa - pb
        })
        break
      default:
        list.sort((a, b) => b.rating * (b.reviewCount || 0) - a.rating * (a.reviewCount || 0))
    }
    return list
  })
}

function getHotMerchants(limit = 3) {
  return db.collection('merchants')
    .orderBy('rating', 'desc')
    .limit(limit)
    .get()
    .then(res => res.data)
}

function getMerchantById(id) {
  return db.collection('merchants').doc(id).get()
    .then(res => res.data)
}

// ==================== 预约 ====================

function getBookings(userId, status) {
  let query = db.collection('bookings').where({ userId })
  if (status && status !== 'all') {
    query = query.where({ status })
  }
  return query.orderBy('createdAt', 'desc').get()
    .then(res => res.data)
}

function createBooking(data) {
  return db.collection('bookings').add({
    data: {
      ...data,
      status: 'pending',
      createdAt: new Date()
    }
  })
}

function updateBookingStatus(id, status) {
  return db.collection('bookings').doc(id).update({
    data: { status }
  })
}

function cancelBooking(id) {
  return db.collection('bookings').doc(id).update({
    data: { status: 'cancelled' }
  })
}

// 商家管理端：获取某商家的预约列表
function getMerchantBookings(merchantId, status) {
  let query = db.collection('bookings').where({ merchantId, type: 'merchant' })
  if (status && status !== 'all') {
    query = query.where({ status })
  }
  return query.orderBy('createdAt', 'desc').get()
    .then(res => res.data)
}

function getAllMerchantBookings(status) {
  let query = db.collection('bookings').where({ type: 'merchant' })
  if (status && status !== 'all') {
    query = query.where({ status })
  }
  return query.orderBy('createdAt', 'desc').get()
    .then(res => res.data)
}

// ==================== 活动（约好友） ====================

function createActivity(data) {
  return db.collection('activities').add({
    data: {
      ...data,
      status: 'confirmed',
      createdAt: new Date()
    }
  })
}

function getActivities(userId, status) {
  let query = db.collection('activities').where({ creatorId: userId })
  if (status && status !== 'all') {
    query = query.where({ status })
  }
  return query.orderBy('createdAt', 'desc').get()
    .then(res => res.data)
}

// ==================== 消息 ====================

function getMessages(userId, type) {
  let query = db.collection('messages').where({ userId })
  if (type && type !== 'all') {
    query = query.where({ type })
  }
  return query.orderBy('createdAt', 'desc').get()
    .then(res => res.data)
}

function markMessageRead(id) {
  return db.collection('messages').doc(id).update({
    data: { isRead: true }
  })
}

function markAllMessagesRead(userId) {
  return db.collection('messages').where({ userId, isRead: false }).update({
    data: { isRead: true }
  })
}

function clearMessages(userId) {
  return db.collection('messages').where({ userId }).remove()
}

// ==================== 好友 ====================

function getFriends(userId) {
  return db.collection('friends').where({ userId }).get()
    .then(res => res.data)
}

// ==================== 云函数调用 ====================

function callFunction(name, data) {
  return wx.cloud.callFunction({ name, data }).then(res => res.result)
}

module.exports = {
  getUser,
  saveUser,
  updateUser,
  getActivityTypes,
  getMerchantTypes,
  getMerchants,
  getHotMerchants,
  getMerchantById,
  getBookings,
  createBooking,
  updateBookingStatus,
  cancelBooking,
  getMerchantBookings,
  getAllMerchantBookings,
  createActivity,
  getActivities,
  getMessages,
  markMessageRead,
  markAllMessagesRead,
  clearMessages,
  getFriends,
  callFunction
}