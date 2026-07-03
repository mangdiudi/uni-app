const cloud = require("wx-server-sdk");
cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();
const _ = db.command;

// ========== 用户相关 ==========

// 手机号解密（用 code 换取手机号）
const getPhoneNumber = async (event, wxContext) => {
  const { code } = event;
  if (!code) {
    return { success: false, errMsg: "缺少手机号授权code" };
  }
  try {
    const res = await cloud.openapi.phonenumber.getPhoneNumber({
      code: code
    });
    if (res.phoneInfo) {
      return { success: true, data: { phoneNumber: res.phoneInfo.phoneNumber } };
    }
    return { success: false, errMsg: "获取手机号失败" };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取用户信息
const getUserInfo = async (event, wxContext) => {
  const openid = wxContext.OPENID;
  try {
    const res = await db.collection("users").where({ _openid: openid }).get();
    if (res.data.length > 0) {
      return { success: true, data: res.data[0] };
    }
    return { success: true, data: null };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 保存/更新用户信息
const saveUserInfo = async (event, wxContext) => {
  const openid = wxContext.OPENID;
  const { userInfo } = event;
  try {
    const res = await db.collection("users").where({ _openid: openid }).get();
    if (res.data.length > 0) {
      await db.collection("users").where({ _openid: openid }).update({
        data: {
          ...userInfo,
          updatedAt: db.serverDate()
        }
      });
    } else {
      await db.collection("users").add({
        data: {
          _openid: openid,
          ...userInfo,
          role: "user",
          createdAt: db.serverDate(),
          updatedAt: db.serverDate()
        }
      });
    }
    return { success: true };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// ========== 服务相关 ==========

// 添加服务
const addService = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { merchantId, ...serviceData } = event

  try {
    // 验证商家归属
    const merchant = await db.collection("merchants").doc(merchantId).get()
    if (!merchant.data || merchant.data._openid !== openid) {
      return { success: false, errMsg: "无权操作" }
    }

    const res = await db.collection("services").add({
      data: {
        merchantId,
        ...serviceData,
        status: "active",
        sort: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    })

    return { success: true, data: { _id: res._id } }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 更新服务
const updateService = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { serviceId, ...updateData } = event

  try {
    // 验证服务归属
    const service = await db.collection("services").doc(serviceId).get()
    if (!service.data) {
      return { success: false, errMsg: "服务不存在" }
    }

    const merchant = await db.collection("merchants").doc(service.data.merchantId).get()
    if (!merchant.data || merchant.data._openid !== openid) {
      return { success: false, errMsg: "无权操作" }
    }

    // 移除不可更新的字段
    delete updateData.serviceId
    delete updateData.merchantId
    delete updateData.createdAt

    await db.collection("services").doc(serviceId).update({
      data: {
        ...updateData,
        updatedAt: db.serverDate()
      }
    })

    return { success: true }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 删除服务
const deleteService = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { serviceId } = event

  try {
    // 验证服务归属
    const service = await db.collection("services").doc(serviceId).get()
    if (!service.data) {
      return { success: false, errMsg: "服务不存在" }
    }

    const merchant = await db.collection("merchants").doc(service.data.merchantId).get()
    if (!merchant.data || merchant.data._openid !== openid) {
      return { success: false, errMsg: "无权操作" }
    }

    await db.collection("services").doc(serviceId).remove()
    return { success: true }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// ========== 技师相关 ==========

// 添加技师
const addStaff = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { merchantId, ...staffData } = event

  try {
    // 验证商家归属
    const merchant = await db.collection("merchants").doc(merchantId).get()
    if (!merchant.data || merchant.data._openid !== openid) {
      return { success: false, errMsg: "无权操作" }
    }

    const res = await db.collection("staff").add({
      data: {
        merchantId,
        ...staffData,
        status: "active",
        rating: 5.0,
        bookingCount: 0,
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    })

    return { success: true, data: { _id: res._id } }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 更新技师
const updateStaff = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { staffId, ...updateData } = event

  try {
    // 验证技师归属
    const staff = await db.collection("staff").doc(staffId).get()
    if (!staff.data) {
      return { success: false, errMsg: "技师不存在" }
    }

    const merchant = await db.collection("merchants").doc(staff.data.merchantId).get()
    if (!merchant.data || merchant.data._openid !== openid) {
      return { success: false, errMsg: "无权操作" }
    }

    // 移除不可更新的字段
    delete updateData.staffId
    delete updateData.merchantId
    delete updateData.rating
    delete updateData.bookingCount
    delete updateData.createdAt

    await db.collection("staff").doc(staffId).update({
      data: {
        ...updateData,
        updatedAt: db.serverDate()
      }
    })

    return { success: true }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 删除技师
const deleteStaff = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { staffId } = event

  try {
    // 验证技师归属
    const staff = await db.collection("staff").doc(staffId).get()
    if (!staff.data) {
      return { success: false, errMsg: "技师不存在" }
    }

    const merchant = await db.collection("merchants").doc(staff.data.merchantId).get()
    if (!merchant.data || merchant.data._openid !== openid) {
      return { success: false, errMsg: "无权操作" }
    }

    await db.collection("staff").doc(staffId).remove()
    return { success: true }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// ========== 商家相关 ==========

// 获取商家类型列表
const getMerchantTypes = async (event) => {
  try {
    const res = await db.collection("merchantTypes")
      .where({ status: "active" })
      .orderBy("sort", "asc")
      .get()
    return { success: true, data: res.data }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 商家入驻申请 - 分步提交
// 第一步：创建草稿记录，返回 _id
const createMerchantDraft = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { basicInfo } = event

  try {
    // 检查是否已申请
    const existing = await db.collection("merchants")
      .where({ _openid: openid })
      .get()

    if (existing.data.length > 0) {
      // 如果已有草稿或待审核记录，更新它
      if (existing.data[0].status === "draft") {
        await db.collection("merchants").doc(existing.data[0]._id).update({
          data: {
            ...basicInfo,
            updatedAt: db.serverDate()
          }
        })
        return { success: true, data: { _id: existing.data[0]._id } }
      }
      return { success: false, errMsg: "您已提交过入驻申请" }
    }

    // 创建草稿记录
    const res = await db.collection("merchants").add({
      data: {
        _openid: openid,
        ...basicInfo,
        status: "draft",
        logo: "",
        images: [],
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    })

    return { success: true, data: { _id: res._id } }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 第二步：更新商家记录（上传图片后调用）
const updateMerchantEntry = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { merchantId, logo, images, serviceTags } = event

  try {
    // 验证归属
    const merchant = await db.collection("merchants").doc(merchantId).get()
    if (!merchant.data || merchant.data._openid !== openid) {
      return { success: false, errMsg: "无权操作" }
    }

    // 更新记录，状态改为待审核
    await db.collection("merchants").doc(merchantId).update({
      data: {
        logo: logo || "",
        images: images || [],
        serviceTags: serviceTags || [],
        status: "pending",
        updatedAt: db.serverDate()
      }
    })

    return { success: true }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 兼容旧接口
const applyMerchant = async (event, wxContext) => {
  return await createMerchantDraft(event, wxContext)
}

// 获取我的商家信息
const getMyMerchantInfo = async (event, wxContext) => {
  const openid = wxContext.OPENID
  try {
    const res = await db.collection("merchants")
      .where({ _openid: openid })
      .get()

    if (res.data.length > 0) {
      return { success: true, data: res.data[0] }
    }
    return { success: true, data: null }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 更新商家信息
const updateMerchantInfo = async (event, wxContext) => {
  const openid = wxContext.OPENID
  const { merchantId, ...updateData } = event

  try {
    // 验证商家归属
    const merchant = await db.collection("merchants").doc(merchantId).get()
    if (!merchant.data || merchant.data._openid !== openid) {
      return { success: false, errMsg: "无权修改该商家信息" }
    }

    // 移除不可更新的字段
    delete updateData.merchantId
    delete updateData._openid
    delete updateData.createdAt

    await db.collection("merchants").doc(merchantId).update({
      data: {
        ...updateData,
        updatedAt: db.serverDate()
      }
    })

    return { success: true }
  } catch (e) {
    return { success: false, errMsg: e.message }
  }
}

// 获取商家列表
const getMerchantList = async (event) => {
  const { typeId, keyword, page = 1, pageSize = 10 } = event;
  try {
    let query = db.collection("merchants").where({ status: "active" });

    if (typeId) {
      query = db.collection("merchants").where({ status: "active", typeId: typeId });
    }

    const countRes = await query.count();
    const total = countRes.total;

    const res = await query
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .orderBy("rating", "desc")
      .get();

    return {
      success: true,
      data: res.data,
      total,
      page,
      pageSize
    };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取商家详情
const getMerchantDetail = async (event) => {
  const { merchantId } = event;
  try {
    const res = await db.collection("merchants").doc(merchantId).get();
    return { success: true, data: res.data };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取商家的服务项目
const getMerchantServices = async (event) => {
  const { merchantId } = event;
  try {
    const res = await db.collection("services")
      .where({ merchantId, status: "active" })
      .orderBy("sort", "asc")
      .get();
    return { success: true, data: res.data };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取商家的技师列表
const getMerchantStaff = async (event) => {
  const { merchantId } = event;
  try {
    const res = await db.collection("staff")
      .where({ merchantId, status: "active" })
      .orderBy("rating", "desc")
      .get();
    return { success: true, data: res.data };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取商家可用时间段
const getMerchantTimeSlots = async (event) => {
  const { merchantId, date } = event;
  try {
    // 获取商家配置
    const merchantRes = await db.collection("merchants").doc(merchantId).get();
    const merchant = merchantRes.data;

    // 获取该日期已预约的时间段
    const bookingsRes = await db.collection("bookings")
      .where({
        merchantId,
        date,
        status: _.in(["pending", "confirmed"])
      })
      .get();

    // 统计每个时间段的预约数
    const bookedSlots = {};
    bookingsRes.data.forEach(booking => {
      bookedSlots[booking.time] = (bookedSlots[booking.time] || 0) + 1;
    });

    // 生成时间段
    const timeSlots = merchant.timeSlots || [];
    const result = timeSlots.map(time => ({
      time,
      max: merchant.timeSlotConfig?.maxPerSlot || 5,
      booked: bookedSlots[time] || 0,
      available: (merchant.timeSlotConfig?.maxPerSlot || 5) - (bookedSlots[time] || 0)
    }));

    return { success: true, data: result };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// ========== 预约相关 ==========

// 创建预约
const createBooking = async (event, wxContext) => {
  const openid = wxContext.OPENID;
  const { bookingData } = event;
  try {
    const res = await db.collection("bookings").add({
      data: {
        _openid: openid,
        ...bookingData,
        status: "pending",
        statusText: "待确认",
        createdAt: db.serverDate(),
        updatedAt: db.serverDate()
      }
    });

    // 如果是商家预约，发送通知给商家
    if (bookingData.type === "merchant" && bookingData.merchantId) {
      try {
        const merchantRes = await db.collection("merchants").doc(bookingData.merchantId).get()
        if (merchantRes.data && merchantRes.data._openid) {
          await db.collection("messages").add({
            data: {
              _openid: merchantRes.data._openid,
              type: "booking",
              title: "新预约提醒",
              content: `您有一个新的预约，请及时处理`,
              isRead: false,
              relatedId: res._id,
              createdAt: db.serverDate()
            }
          })
        }
      } catch (msgErr) {
        console.error("发送商家通知失败:", msgErr)
      }
    }

    return { success: true, data: { _id: res._id } };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取用户预约列表
const getUserBookings = async (event, wxContext) => {
  const openid = wxContext.OPENID;
  const { status, page = 1, pageSize = 10 } = event;
  try {
    let query = db.collection("bookings").where({ _openid: openid });

    if (status && status !== "all") {
      query = db.collection("bookings").where({ _openid: openid, status });
    }

    const countRes = await query.count();
    const total = countRes.total;

    const res = await query
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .orderBy("createdAt", "desc")
      .get();

    return { success: true, data: res.data, total };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 更新预约状态
const updateBookingStatus = async (event, wxContext) => {
  const { bookingId, status } = event;
  try {
    let statusText = "";
    switch (status) {
      case "confirmed": statusText = "已确认"; break;
      case "completed": statusText = "已完成"; break;
      case "cancelled": statusText = "已取消"; break;
      default: statusText = "待确认";
    }

    await db.collection("bookings").doc(bookingId).update({
      data: {
        status,
        statusText,
        updatedAt: db.serverDate()
      }
    });

    // 发送通知给用户
    const bookingRes = await db.collection("bookings").doc(bookingId).get();
    const booking = bookingRes.data;

    await db.collection("messages").add({
      data: {
        _openid: booking._openid,
        type: "booking",
        title: `预约${statusText}`,
        content: `您的预约已${statusText}`,
        isRead: false,
        relatedId: bookingId,
        createdAt: db.serverDate()
      }
    });

    return { success: true };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取商家预约列表（商家端）
const getMerchantBookings = async (event, wxContext) => {
  const openid = wxContext.OPENID;
  const { status, page = 1, pageSize = 10 } = event;
  try {
    // 先获取商家信息
    const merchantRes = await db.collection("merchants").where({ _openid: openid }).get();
    if (merchantRes.data.length === 0) {
      return { success: false, errMsg: "未找到商家信息" };
    }
    const merchantId = merchantRes.data[0]._id;

    let query = db.collection("bookings").where({ merchantId });

    if (status && status !== "all") {
      query = db.collection("bookings").where({ merchantId, status });
    }

    const countRes = await query.count();
    const total = countRes.total;

    const res = await query
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .orderBy("createdAt", "desc")
      .get();

    return { success: true, data: res.data, total };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取商家今日统计
const getMerchantStats = async (event, wxContext) => {
  const openid = wxContext.OPENID;
  try {
    const merchantRes = await db.collection("merchants").where({ _openid: openid }).get();
    if (merchantRes.data.length === 0) {
      return { success: false, errMsg: "未找到商家信息" };
    }
    const merchantId = merchantRes.data[0]._id;

    // 获取今日日期
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    // 查询今日预约
    const todayBookings = await db.collection("bookings")
      .where({
        merchantId,
        date: todayStr
      })
      .get();

    const stats = {
      todayTotal: todayBookings.data.length,
      pending: todayBookings.data.filter(b => b.status === "pending").length,
      confirmed: todayBookings.data.filter(b => b.status === "confirmed").length,
      completed: todayBookings.data.filter(b => b.status === "completed").length
    };

    return { success: true, data: stats };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// ========== 搜索相关 ==========

// 搜索商家（支持关键词搜索商家名称、服务标签、地址）
const searchMerchants = async (event) => {
  const { keyword, page = 1, pageSize = 10 } = event;
  try {
    if (!keyword || !keyword.trim()) {
      return { success: true, data: [], total: 0 };
    }

    const trimKeyword = keyword.trim();
    // 使用正则匹配商家名称、地址、服务标签
    const regex = db.RegExp({
      regexp: trimKeyword,
      options: 'i'
    });

    let query = db.collection("merchants").where(
      _.or([
        { name: regex },
        { address: regex },
        { serviceTags: regex }
      ])
    ).where({ status: "active" });

    const countRes = await query.count();
    const total = countRes.total;

    const res = await query
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .orderBy("rating", "desc")
      .get();

    return { success: true, data: res.data, total, page, pageSize };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// ========== 消息相关 ==========

// 获取未读消息数量
const getUnreadMessageCount = async (event, wxContext) => {
  const openid = wxContext.OPENID;
  try {
    const res = await db.collection("messages")
      .where({ _openid: openid, isRead: false })
      .count();
    return { success: true, data: { count: res.total } };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 获取用户消息列表
const getMessages = async (event, wxContext) => {
  const openid = wxContext.OPENID;
  const { type, page = 1, pageSize = 20 } = event;
  try {
    let query = db.collection("messages").where({ _openid: openid });

    if (type && type !== "all") {
      query = db.collection("messages").where({ _openid: openid, type });
    }

    const res = await query
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .orderBy("createdAt", "desc")
      .get();

    return { success: true, data: res.data };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 标记消息已读
const markMessageRead = async (event, wxContext) => {
  const { messageId } = event;
  try {
    if (messageId === "all") {
      await db.collection("messages")
        .where({ _openid: wxContext.OPENID, isRead: false })
        .update({ data: { isRead: true } });
    } else {
      await db.collection("messages").doc(messageId).update({
        data: { isRead: true }
      });
    }
    return { success: true };
  } catch (e) {
    return { success: false, errMsg: e.message };
  }
};

// 云函数入口函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();

  switch (event.type) {
    // 用户
    case "getPhoneNumber":
      return await getPhoneNumber(event, wxContext);
    case "getUserInfo":
      return await getUserInfo(event, wxContext);
    case "saveUserInfo":
      return await saveUserInfo(event, wxContext);

    // 服务
    case "addService":
      return await addService(event, wxContext);
    case "updateService":
      return await updateService(event, wxContext);
    case "deleteService":
      return await deleteService(event, wxContext);

    // 技师
    case "addStaff":
      return await addStaff(event, wxContext);
    case "updateStaff":
      return await updateStaff(event, wxContext);
    case "deleteStaff":
      return await deleteStaff(event, wxContext);

    // 商家
    case "getMerchantTypes":
      return await getMerchantTypes(event);
    case "createMerchantDraft":
      return await createMerchantDraft(event, wxContext);
    case "updateMerchantEntry":
      return await updateMerchantEntry(event, wxContext);
    case "applyMerchant":
      return await applyMerchant(event, wxContext);
    case "getMyMerchantInfo":
      return await getMyMerchantInfo(event, wxContext);
    case "updateMerchantInfo":
      return await updateMerchantInfo(event, wxContext);
    case "getMerchantList":
      return await getMerchantList(event);
    case "getMerchantDetail":
      return await getMerchantDetail(event);
    case "getMerchantServices":
      return await getMerchantServices(event);
    case "getMerchantStaff":
      return await getMerchantStaff(event);
    case "getMerchantTimeSlots":
      return await getMerchantTimeSlots(event);
    case "getMerchantBookings":
      return await getMerchantBookings(event, wxContext);
    case "getMerchantStats":
      return await getMerchantStats(event, wxContext);

    // 预约
    case "createBooking":
      return await createBooking(event, wxContext);
    case "getUserBookings":
      return await getUserBookings(event, wxContext);
    case "updateBookingStatus":
      return await updateBookingStatus(event, wxContext);

    // 搜索
    case "searchMerchants":
      return await searchMerchants(event);

    // 消息
    case "getUnreadMessageCount":
      return await getUnreadMessageCount(event, wxContext);
    case "getMessages":
      return await getMessages(event, wxContext);
    case "markMessageRead":
      return await markMessageRead(event, wxContext);

    default:
      return { success: false, errMsg: "未知的操作类型" };
  }
};
