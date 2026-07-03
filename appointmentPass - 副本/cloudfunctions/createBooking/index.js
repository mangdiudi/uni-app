const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event) => {
  const { userId, merchantId, merchantName, serviceName, servicePrice, staffName, date, time, phone, remark } = event
  const wxContext = cloud.getWXContext()

  const result = await db.collection('bookings').add({
    data: {
      userId: userId || wxContext.OPENID,
      type: 'merchant',
      merchantId,
      merchantName,
      serviceName,
      servicePrice,
      staffName,
      date,
      time,
      phone,
      remark,
      status: 'pending',
      createdAt: new Date()
    }
  })

  await db.collection('messages').add({
    data: {
      userId: userId || wxContext.OPENID,
      type: 'booking',
      title: '预约已提交',
      content: `您在「${merchantName}」预约的「${serviceName}」已提交，等待商家确认`,
      isRead: false,
      createdAt: new Date()
    }
  })

  return { code: 0, data: { _id: result._id } }
}