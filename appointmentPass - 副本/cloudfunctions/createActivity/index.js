const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event) => {
  const { activity, title, date, time, location, costMode, maxParticipants, remark, reminder, friends } = event
  const wxContext = cloud.getWXContext()

  const result = await db.collection('activities').add({
    data: {
      creatorId: wxContext.OPENID,
      activityType: activity,
      title,
      date,
      time,
      location,
      costMode,
      maxParticipants: parseInt(maxParticipants) || 2,
      remark,
      reminder: parseInt(reminder) || 30,
      friends: friends || [],
      status: 'confirmed',
      createdAt: new Date()
    }
  })

  await db.collection('messages').add({
    data: {
      userId: wxContext.OPENID,
      type: 'friend',
      title: '活动创建成功',
      content: `「${title}」活动已创建，记得通知好友哦`,
      isRead: false,
      createdAt: new Date()
    }
  })

  return { code: 0, data: { _id: result._id } }
}