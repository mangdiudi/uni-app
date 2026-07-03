/**
 * 云数据库操作工具类
 */

// 调用云函数
const callFunction = async (type, data = {}) => {
  try {
    const res = await wx.cloud.callFunction({
      name: "quickstartFunctions",
      data: { type, ...data }
    });
    return res.result;
  } catch (e) {
    console.error("云函数调用失败:", e);
    return { success: false, errMsg: e.message || "网络错误" };
  }
};

// ========== 用户相关 ==========

/**
 * 手机号解密
 */
const getPhoneNumber = async (code) => {
  return await callFunction("getPhoneNumber", { code });
};

/**
 * 获取用户信息
 */
const getUserInfo = async () => {
  return await callFunction("getUserInfo");
};

/**
 * 保存用户信息
 */
const saveUserInfo = async (userInfo) => {
  return await callFunction("saveUserInfo", { userInfo });
};

// ========== 商家相关 ==========

/**
 * 获取商家类型列表
 */
const getMerchantTypes = async () => {
  return await callFunction("getMerchantTypes");
};

/**
 * 商家入驻申请
 */
const applyMerchant = async (merchantData) => {
  return await callFunction("applyMerchant", { merchantData });
};

/**
 * 创建商家草稿（入驻第一步）
 */
const createMerchantDraft = async (basicInfo) => {
  return await callFunction("createMerchantDraft", { basicInfo });
};

/**
 * 更新商家入驻信息（入驻第二步）
 */
const updateMerchantEntry = async (updateData) => {
  return await callFunction("updateMerchantEntry", updateData);
};

/**
 * 获取我的商家信息
 */
const getMyMerchantInfo = async () => {
  return await callFunction("getMyMerchantInfo");
};

/**
 * 更新商家信息
 */
const updateMerchantInfo = async (updateData) => {
  return await callFunction("updateMerchantInfo", updateData);
};

/**
 * 获取商家列表
 */
const getMerchantList = async (params = {}) => {
  return await callFunction("getMerchantList", params);
};

/**
 * 获取商家详情
 */
const getMerchantDetail = async (merchantId) => {
  return await callFunction("getMerchantDetail", { merchantId });
};

/**
 * 获取商家服务项目
 */
const getMerchantServices = async (merchantId) => {
  return await callFunction("getMerchantServices", { merchantId });
};

/**
 * 获取商家技师列表
 */
const getMerchantStaff = async (merchantId) => {
  return await callFunction("getMerchantStaff", { merchantId });
};

/**
 * 获取商家可用时间段
 */
const getMerchantTimeSlots = async (merchantId, date) => {
  return await callFunction("getMerchantTimeSlots", { merchantId, date });
};

/**
 * 获取商家预约列表（商家端）
 */
const getMerchantBookings = async (params = {}) => {
  return await callFunction("getMerchantBookings", params);
};

/**
 * 获取商家今日统计
 */
const getMerchantStats = async () => {
  return await callFunction("getMerchantStats");
};

// ========== 预约相关 ==========

/**
 * 创建预约
 */
const createBooking = async (bookingData) => {
  return await callFunction("createBooking", { bookingData });
};

/**
 * 获取用户预约列表
 */
const getUserBookings = async (params = {}) => {
  return await callFunction("getUserBookings", params);
};

/**
 * 更新预约状态
 */
const updateBookingStatus = async (bookingId, status) => {
  return await callFunction("updateBookingStatus", { bookingId, status });
};

// ========== 搜索相关 ==========

/**
 * 搜索商家
 */
const searchMerchants = async (params = {}) => {
  return await callFunction("searchMerchants", params);
};

// ========== 消息相关 ==========

/**
 * 获取未读消息数量
 */
const getUnreadMessageCount = async () => {
  return await callFunction("getUnreadMessageCount");
};

/**
 * 获取消息列表
 */
const getMessages = async (params = {}) => {
  return await callFunction("getMessages", params);
};

/**
 * 标记消息已读
 */
const markMessageRead = async (messageId = "all") => {
  return await callFunction("markMessageRead", { messageId });
};

module.exports = {
  callFunction,
  getPhoneNumber,
  getUserInfo,
  saveUserInfo,
  getMerchantTypes,
  applyMerchant,
  getMyMerchantInfo,
  updateMerchantInfo,
  getMerchantList,
  getMerchantDetail,
  getMerchantServices,
  getMerchantStaff,
  getMerchantTimeSlots,
  getMerchantBookings,
  getMerchantStats,
  createMerchantDraft,
  updateMerchantEntry,
  createBooking,
  getUserBookings,
  updateBookingStatus,
  searchMerchants,
  getUnreadMessageCount,
  getMessages,
  markMessageRead
};
