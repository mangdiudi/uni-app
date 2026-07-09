/**
 * 微信订阅消息工具
 * 在关键操作时请求用户授权订阅，后端据此发送通知
 */

// 模板 ID（与后端 wxSubscribe.js 保持一致）
const TMPL_ACTIVITY_NOTICE = 'v2bVLM7TKjIcp0SJ2UAgMEIkbmwXx9pFbWv_XzOa_9w'
const TMPL_BOOKING_RESULT = 'NWafAYO8lXMvYuIRcFF7X4zkWM4ok5JlZ4gIGxZC5Io'

/**
 * 请求订阅消息授权
 * @param {string} templateType - 'activity' | 'booking_result'
 * @returns {Promise<boolean>} 用户是否同意
 */
export function requestSubscribe(templateType) {
  const tmplId = templateType === 'activity' ? TMPL_ACTIVITY_NOTICE : TMPL_BOOKING_RESULT

  return new Promise((resolve) => {
    // #ifdef MP-WEIXIN
    uni.requestSubscribeMessage({
      tmplIds: [tmplId],
      success: (res) => {
        const accepted = res[tmplId] === 'accept'
        // 上报给后端记录
        reportSubscribe(templateType, accepted)
        console.log('[订阅] 模板:', templateType, '结果:', accepted ? '已授权' : '未授权')
        resolve(accepted)
      },
      fail: (err) => {
        console.log('[订阅] 请求失败:', err.errMsg || err)
        resolve(false)
      }
    })
    // #endif

    // #ifndef MP-WEIXIN
    resolve(false)
    // #endif
  })
}

/**
 * 上报订阅结果给后端
 */
async function reportSubscribe(templateType, accepted) {
  try {
    const token = uni.getStorageSync('token') || ''
    uni.request({
      url: getBaseUrl() + '/api/message/subscribe',
      method: 'POST',
      data: { templateType, accepted },
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      success: (res) => {
        if (res.data && res.data.success) {
          console.log('[订阅] 后端记录成功')
        }
      },
      fail: () => {
        console.log('[订阅] 后端记录失败（不影响主流程）')
      }
    })
  } catch (e) {
    console.log('[订阅] 上报异常:', e)
  }
}

function getBaseUrl() {
  let BASE_URL = ''
  // #ifdef MP-WEIXIN
  BASE_URL = 'http://124.222.116.54/boka-api'
  // #endif
  return BASE_URL
}
