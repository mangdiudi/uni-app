const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event) => {
  const { userInfo } = event
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  const existing = await db.collection('users').where({ _openid: openid }).get()

  if (existing.data.length > 0) {
    await db.collection('users').where({ _openid: openid }).update({
      data: {
        nickName: userInfo.nickName || existing.data[0].nickName,
        avatarUrl: userInfo.avatarUrl || existing.data[0].avatarUrl,
        updatedAt: new Date()
      }
    })
    return { code: 0, data: existing.data[0], openid }
  }

  const result = await db.collection('users').add({
    data: {
      _openid: openid,
      nickName: userInfo.nickName || '微信用户',
      avatarUrl: userInfo.avatarUrl || '',
      phone: '',
      gender: 0,
      role: 'user',
      createdAt: new Date()
    }
  })

  return { code: 0, data: { _id: result._id, ...userInfo }, openid }
}