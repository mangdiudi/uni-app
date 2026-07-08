const axios = require('axios');
const Subscription = require('../models/Subscription');

// ====== 模板 ID 配置 ======
// 模板编号 29095 / 28772，均在微信公众平台-订阅消息中创建
const TEMPLATE_IDS = {
  // 活动任务通知（模版编号 29095）- 邀请好友时通知被邀请方
  ACTIVITY_NOTICE: 'v2bVLM7TKjlcP0SJ2UAgMEIkbmwXx9pFbWv_XzOa_9w',
  // 预约成功通知（模版编号 28772）- 被邀请方回应后通知发起方
  BOOKING_RESULT: 'NWafAYO8lXMvYuIRcFF7X4zkWM4ok5JlZ4gIGxZC5Io'
};

// ====== access_token 缓存 ======
let cachedAccessToken = null;
let tokenExpireTime = 0;

/**
 * 获取微信 access_token（带缓存，2小时过期）
 */
async function getAccessToken() {
  const now = Date.now();
  if (cachedAccessToken && now < tokenExpireTime - 300000) {
    // 提前5分钟过期，避免边界问题
    return cachedAccessToken;
  }

  const res = await axios.get('https://api.weixin.qq.com/cgi-bin/token', {
    params: {
      grant_type: 'client_credential',
      appid: process.env.WX_APPID,
      secret: process.env.WX_SECRET
    }
  });

  if (res.data.errcode) {
    console.error('[微信] 获取access_token失败:', res.data);
    throw new Error('获取access_token失败: ' + res.data.errmsg);
  }

  cachedAccessToken = res.data.access_token;
  // expires_in 单位秒，默认 7200
  tokenExpireTime = now + (res.data.expires_in || 7200) * 1000;
  console.log('[微信] access_token 刷新成功');
  return cachedAccessToken;
}

/**
 * 发送订阅消息
 * @param {string} openid - 用户的微信 openid
 * @param {string} templateId - 模板 ID
 * @param {object} data - 模板字段数据 { key: { value: 'xxx' } }
 * @param {string} page - 点击跳转的小程序页面路径
 */
async function sendSubscribeMessage(openid, templateId, data, page = 'pages/index/index') {
  try {
    const accessToken = await getAccessToken();
    const res = await axios.post(
      'https://api.weixin.qq.com/cgi-bin/message/subscribe/send?access_token=' + accessToken,
      {
        touser: openid,
        template_id: templateId,
        page,
        data,
        miniprogram_state: 'trial' // developer | trial | formal
      }
    );

    if (res.data.errcode === 0) {
      console.log('[微信] 订阅消息发送成功, openid:', openid.slice(0, 8) + '...');
      return { success: true };
    }

    // 43101: 用户拒绝/未订阅/订阅次数用完
    if (res.data.errcode === 43101) {
      console.log('[微信] 用户未订阅或次数用完, openid:', openid.slice(0, 8) + '...');
      return { success: false, reason: 'not_subscribed' };
    }

    console.error('[微信] 订阅消息发送失败:', res.data);
    return { success: false, reason: res.data.errmsg };
  } catch (err) {
    console.error('[微信] 发送订阅消息异常:', err.message);
    return { success: false, reason: err.message };
  }
}

/**
 * 发送活动邀请通知（通知被邀请方）
 * 模板：活动任务通知（模版编号 29095）
 * 字段映射（与微信后台模板一致）：
 *   thing5  -> 活动名称
 *   time3   -> 时间
 *   thing8  -> 签到地点
 *   thing2  -> 任务描述
 *   thing4  -> 备注
 */
async function sendActivityNotice(user, booking, inviterName) {
  const sub = await Subscription.findOne({
    userId: user._id,
    templateId: TEMPLATE_IDS.ACTIVITY_NOTICE
  });

  if (!sub || sub.availableCount <= 0) {
    console.log('[微信] 用户无可用订阅, 跳过活动通知, user:', user.nickName);
    return { success: false, reason: 'no_subscription' };
  }

  const activityName = (booking.title || booking.activityType || '活动').slice(0, 20);
  const activityTime = `${booking.date} ${booking.time}`;
  const location = (booking.locationName || '待定').slice(0, 20);
  const desc = `${inviterName} 邀请你参加`.slice(0, 20);
  const remark = (booking.remark || '快来确认吧！').slice(0, 20);

  const data = {
    thing5: { value: activityName },
    time3: { value: activityTime },
    thing8: { value: location },
    thing2: { value: desc },
    thing4: { value: remark }
  };

  const result = await sendSubscribeMessage(
    user.openid,
    TEMPLATE_IDS.ACTIVITY_NOTICE,
    data,
    'pages/booking/my-bookings/my-bookings'
  );

  // 发送成功后扣减次数
  if (result.success) {
    await Subscription.updateOne(
      { userId: user._id, templateId: TEMPLATE_IDS.ACTIVITY_NOTICE },
      { $inc: { availableCount: -1, totalSent: 1 } }
    );
  }

  return result;
}

/**
 * 发送预约结果通知（通知发起方）
 * 模板：预约成功通知（模版编号 28772）
 * 字段映射（与微信后台模板一致）：
 *   date6           -> 日期
 *   thing7          -> 地点
 *   thing8          -> 预约项目
 *   name15          -> 预约人姓名
 *   phrase18        -> 预约结果
 */
async function sendBookingResultNotice(user, booking, responderName, statusText) {
  const sub = await Subscription.findOne({
    userId: user._id,
    templateId: TEMPLATE_IDS.BOOKING_RESULT
  });

  if (!sub || sub.availableCount <= 0) {
    console.log('[微信] 用户无可用订阅, 跳过预约结果通知, user:', user.nickName);
    return { success: false, reason: 'no_subscription' };
  }

  const projectName = (booking.title || booking.activityType || '活动').slice(0, 20);
  const location = (booking.locationName || '待定').slice(0, 20);
  const responder = (responderName || '好友').slice(0, 20);
  const result = statusText.slice(0, 5);

  const data = {
    date6: { value: booking.date },
    thing7: { value: location },
    thing8: { value: projectName },
    name15: { value: responder },
    phrase18: { value: result }
  };

  const sendResult = await sendSubscribeMessage(
    user.openid,
    TEMPLATE_IDS.BOOKING_RESULT,
    data,
    'pages/booking/my-bookings/my-bookings'
  );

  if (sendResult.success) {
    await Subscription.updateOne(
      { userId: user._id, templateId: TEMPLATE_IDS.BOOKING_RESULT },
      { $inc: { availableCount: -1, totalSent: 1 } }
    );
  }

  return sendResult;
}

module.exports = {
  TEMPLATE_IDS,
  getAccessToken,
  sendSubscribeMessage,
  sendActivityNotice,
  sendBookingResultNotice
};
