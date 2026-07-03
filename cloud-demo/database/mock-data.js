// /**
//  * 云数据库集合模拟数据
//  *
//  * 使用方法：
//  * 1. 在云开发控制台创建以下集合：users, merchants, merchantTypes, services, staff, bookings, messages
//  * 2. 设置集合权限为"所有用户可读，仅创建者可读写"（或根据需要调整）
//  * 3. 将下方各集合的数据复制到云开发控制台的"导入"功能中导入
//  *
//  * 注意：_id 字段由云数据库自动生成，导入时不需要提供 _id
//  *       _openid 字段由云数据库安全规则自动注入，导入时也不需要提供
//  *       以下数据中已移除 _id 和 _openid 字段，可直接导入
//  */

// // ========== merchantTypes 集合 ==========
// const merchantTypes = [
//   {
//     name: "理发店",
//     icon: "icon-hair",
//     color: "#E84393",
//     status: "active",
//     sort: 1
//   },
//   {
//     name: "餐饮美食",
//     icon: "icon-food",
//     color: "#FF7043",
//     status: "active",
//     sort: 2
//   },
//   {
//     name: "足浴按摩",
//     icon: "icon-massage",
//     color: "#00B894",
//     status: "active",
//     sort: 3
//   },
//   {
//     name: "美容美甲",
//     icon: "icon-beauty",
//     color: "#FD79A8",
//     status: "active",
//     sort: 4
//   },
//   {
//     name: "健身运动",
//     icon: "icon-gym",
//     color: "#0984E3",
//     status: "active",
//     sort: 5
//   },
//   {
//     name: "休闲娱乐",
//     icon: "icon-fun",
//     color: "#6C5CE7",
//     status: "active",
//     sort: 6
//   }
// ]

// // ========== users 集合 ==========
// const users = [
//   {
//     _openid: "user_openid_001",
//     nickName: "张三",
//     avatarUrl: "/images/avatar-1.png",
//     phone: "13800001111",
//     gender: 1,
//     role: "user",
//     createdAt: new Date("2026-05-01T10:00:00Z"),
//     updatedAt: new Date("2026-05-01T10:00:00Z")
//   },
//   {
//     _openid: "user_openid_002",
//     nickName: "李四",
//     avatarUrl: "/images/avatar-2.png",
//     phone: "13800002222",
//     gender: 0,
//     role: "user",
//     createdAt: new Date("2026-05-02T14:30:00Z"),
//     updatedAt: new Date("2026-05-02T14:30:00Z")
//   },
//   {
//     _openid: "user_openid_003",
//     nickName: "王五",
//     avatarUrl: "/images/avatar-3.png",
//     phone: "13800003333",
//     gender: 1,
//     role: "user",
//     createdAt: new Date("2026-05-03T09:15:00Z"),
//     updatedAt: new Date("2026-05-03T09:15:00Z")
//   },
//   {
//     _openid: "merchant_openid_001",
//     nickName: "Tony设计师",
//     avatarUrl: "/images/staff-1.png",
//     phone: "13900001111",
//     gender: 1,
//     role: "merchant",
//     createdAt: new Date("2026-04-20T08:00:00Z"),
//     updatedAt: new Date("2026-04-20T08:00:00Z")
//   },
//   {
//     _openid: "merchant_openid_002",
//     nickName: "海底捞店长",
//     avatarUrl: "/images/staff-2.png",
//     phone: "13900002222",
//     gender: 1,
//     role: "merchant",
//     createdAt: new Date("2026-04-21T08:00:00Z"),
//     updatedAt: new Date("2026-04-21T08:00:00Z")
//   },
//   {
//     _openid: "merchant_openid_003",
//     nickName: "华夏良子经理",
//     avatarUrl: "/images/staff-3.png",
//     phone: "13900003333",
//     gender: 0,
//     role: "merchant",
//     createdAt: new Date("2026-04-22T08:00:00Z"),
//     updatedAt: new Date("2026-04-22T08:00:00Z")
//   }
// ]

// // ========== merchants 集合 ==========
// const merchants = [
//   {
//     _openid: "merchant_openid_001",
//     name: "Studio Hair 潮剪工作室",
//     typeId: "", // 导入时需要替换为 merchantTypes 中"理发店"的 _id
//     typeName: "理发店",
//     phone: "010-12345678",
//     address: "朝阳区三里屯太古里北区B1层",
//     latitude: 39.9345,
//     longitude: 116.4538,
//     openTime: "10:00",
//     closeTime: "22:00",
//     logo: "/images/merchant-1.png",
//     images: ["/images/merchant-1.png"],
//     description: "Studio Hair 潮剪工作室，专业造型设计，让您焕然一新。拥有多年经验的设计师团队，提供剪发、烫发、染发、护理等一站式美发服务。",
//     serviceTags: ["剪发", "烫发", "染发", "护理"],
//     status: "active",
//     rating: 4.9,
//     reviewCount: 256,
//     timeSlots: ["10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"],
//     timeSlotConfig: { maxPerSlot: 3 },
//     createdAt: new Date("2026-04-20T09:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   },
//   {
//     _openid: "merchant_openid_002",
//     name: "海底捞火锅（国贸店）",
//     typeId: "", // 导入时需要替换为 merchantTypes 中"餐饮美食"的 _id
//     typeName: "餐饮美食",
//     phone: "010-87654321",
//     address: "朝阳区建国门外大街1号国贸商城B1层",
//     latitude: 39.9088,
//     longitude: 116.4609,
//     openTime: "11:00",
//     closeTime: "07:00",
//     logo: "/images/merchant-2.png",
//     images: ["/images/merchant-2.png"],
//     description: "海底捞火锅，以优质服务著称，提供多种锅底和新鲜食材，是朋友聚会、家庭聚餐的理想选择。",
//     serviceTags: ["堂食", "外带", "包间"],
//     status: "active",
//     rating: 4.8,
//     reviewCount: 1024,
//     timeSlots: ["11:00", "11:30", "12:00", "12:30", "13:00", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"],
//     timeSlotConfig: { maxPerSlot: 10 },
//     createdAt: new Date("2026-04-21T09:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   },
//   {
//     _openid: "merchant_openid_003",
//     name: "华夏良子足道",
//     typeId: "", // 导入时需要替换为 merchantTypes 中"足浴按摩"的 _id
//     typeName: "足浴按摩",
//     phone: "010-11223344",
//     address: "朝阳区东三环中路7号财富中心A座3层",
//     latitude: 39.9123,
//     longitude: 116.4625,
//     openTime: "10:00",
//     closeTime: "02:00",
//     logo: "/images/merchant-3.png",
//     images: ["/images/merchant-3.png"],
//     description: "华夏良子足道，环境优雅，技师专业，提供足底按摩、全身SPA、泰式按摩等多种放松身心的服务。",
//     serviceTags: ["足底按摩", "全身SPA", "泰式按摩", "精油开背"],
//     status: "active",
//     rating: 4.7,
//     reviewCount: 512,
//     timeSlots: ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00", "22:00", "23:00", "00:00", "01:00"],
//     timeSlotConfig: { maxPerSlot: 5 },
//     createdAt: new Date("2026-04-22T09:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   },
//   {
//     _openid: "merchant_openid_001",
//     name: "Beauty Nail 美甲工作室",
//     typeId: "", // 导入时需要替换为 merchantTypes 中"美容美甲"的 _id
//     typeName: "美容美甲",
//     phone: "010-55667788",
//     address: "朝阳区工体北路8号院三里屯SOHO2号楼",
//     latitude: 39.9336,
//     longitude: 116.4535,
//     openTime: "10:00",
//     closeTime: "21:00",
//     logo: "",
//     images: [],
//     description: "专业美甲美睫服务，日式美甲，自然美睫，让您指尖绽放美丽。",
//     serviceTags: ["美甲", "美睫", "手部护理"],
//     status: "draft",
//     rating: 0,
//     reviewCount: 0,
//     timeSlots: ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"],
//     timeSlotConfig: { maxPerSlot: 2 },
//     createdAt: new Date("2026-05-10T10:00:00Z"),
//     updatedAt: new Date("2026-05-10T10:00:00Z")
//   }
// ]

// // ========== services 集合 ==========
// // 注意：merchantId 字段需要替换为对应 merchants 集合中记录的 _id
// const services = [
//   // Studio Hair 的服务
//   {
//     merchantId: "", // 替换为 Studio Hair 的 _id
//     name: "精剪",
//     image: "/images/service-1.png",
//     price: 68,
//     duration: 30,
//     description: "资深设计师一对一精剪，根据脸型设计专属发型",
//     status: "active",
//     sort: 1,
//     createdAt: new Date("2026-04-20T09:30:00Z"),
//     updatedAt: new Date("2026-04-20T09:30:00Z")
//   },
//   {
//     merchantId: "",
//     name: "烫发",
//     image: "/images/service-2.png",
//     price: 288,
//     duration: 120,
//     description: "韩式纹理烫、空气烫等多种烫发方式可选",
//     status: "active",
//     sort: 2,
//     createdAt: new Date("2026-04-20T09:30:00Z"),
//     updatedAt: new Date("2026-04-20T09:30:00Z")
//   },
//   {
//     merchantId: "",
//     name: "染发",
//     image: "/images/service-3.png",
//     price: 198,
//     duration: 90,
//     description: "进口染剂，色彩持久，不伤发质",
//     status: "active",
//     sort: 3,
//     createdAt: new Date("2026-04-20T09:30:00Z"),
//     updatedAt: new Date("2026-04-20T09:30:00Z")
//   },
//   {
//     merchantId: "",
//     name: "头皮护理",
//     image: "",
//     price: 128,
//     duration: 45,
//     description: "深层清洁头皮，滋养发根，改善头皮环境",
//     status: "active",
//     sort: 4,
//     createdAt: new Date("2026-04-20T09:30:00Z"),
//     updatedAt: new Date("2026-04-20T09:30:00Z")
//   },
//   // 海底捞的服务（菜品）
//   {
//     merchantId: "",
//     name: "堂食",
//     image: "",
//     price: 120,
//     duration: 90,
//     description: "到店享用，多种锅底和菜品可选",
//     status: "active",
//     sort: 1,
//     createdAt: new Date("2026-04-21T09:30:00Z"),
//     updatedAt: new Date("2026-04-21T09:30:00Z")
//   },
//   {
//     merchantId: "",
//     name: "外带",
//     image: "",
//     price: 100,
//     duration: 15,
//     description: "火锅外带套餐，美味带回家",
//     status: "active",
//     sort: 2,
//     createdAt: new Date("2026-04-21T09:30:00Z"),
//     updatedAt: new Date("2026-04-21T09:30:00Z")
//   },
//   // 华夏良子的服务
//   {
//     merchantId: "",
//     name: "足底按摩",
//     image: "",
//     price: 128,
//     duration: 60,
//     description: "专业足底按摩，缓解疲劳，促进血液循环",
//     status: "active",
//     sort: 1,
//     createdAt: new Date("2026-04-22T09:30:00Z"),
//     updatedAt: new Date("2026-04-22T09:30:00Z")
//   },
//   {
//     merchantId: "",
//     name: "全身SPA",
//     image: "",
//     price: 298,
//     duration: 90,
//     description: "全身精油SPA，放松身心，焕发活力",
//     status: "active",
//     sort: 2,
//     createdAt: new Date("2026-04-22T09:30:00Z"),
//     updatedAt: new Date("2026-04-22T09:30:00Z")
//   },
//   {
//     merchantId: "",
//     name: "泰式按摩",
//     image: "",
//     price: 258,
//     duration: 75,
//     description: "正宗泰式按摩，拉伸筋骨，疏通经络",
//     status: "active",
//     sort: 3,
//     createdAt: new Date("2026-04-22T09:30:00Z"),
//     updatedAt: new Date("2026-04-22T09:30:00Z")
//   },
//   {
//     merchantId: "",
//     name: "精油开背",
//     image: "",
//     price: 198,
//     duration: 60,
//     description: "精油开背按摩，舒缓肩颈疲劳",
//     status: "active",
//     sort: 4,
//     createdAt: new Date("2026-04-22T09:30:00Z"),
//     updatedAt: new Date("2026-04-22T09:30:00Z")
//   }
// ]

// // ========== staff 集合 ==========
// const staff = [
//   // Studio Hair 的技师
//   {
//     merchantId: "", // 替换为 Studio Hair 的 _id
//     name: "Tony",
//     title: "首席设计师",
//     phone: "13700001111",
//     image: "/images/staff-1.png",
//     description: "10年美发经验，擅长各类潮流发型设计",
//     tags: ["首席", "潮流", "烫染专家"],
//     status: "active",
//     rating: 4.9,
//     bookingCount: 328,
//     createdAt: new Date("2026-04-20T10:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   },
//   {
//     merchantId: "",
//     name: "Kevin",
//     title: "资深设计师",
//     phone: "13700002222",
//     image: "/images/staff-2.png",
//     description: "8年美发经验，日系风格达人",
//     tags: ["资深", "日系", "剪发"],
//     status: "active",
//     rating: 4.8,
//     bookingCount: 256,
//     createdAt: new Date("2026-04-20T10:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   },
//   {
//     merchantId: "",
//     name: "Eric",
//     title: "设计师",
//     phone: "13700003333",
//     image: "/images/staff-3.png",
//     description: "5年美发经验，擅长短发造型",
//     tags: ["设计师", "短发"],
//     status: "active",
//     rating: 4.7,
//     bookingCount: 168,
//     createdAt: new Date("2026-04-20T10:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   },
//   // 华夏良子的技师
//   {
//     merchantId: "", // 替换为华夏良子的 _id
//     name: "技师01号",
//     title: "高级技师",
//     phone: "13700004444",
//     image: "/images/staff-4.png",
//     description: "12年按摩经验，中医推拿资格认证",
//     tags: ["高级", "中医推拿", "足疗"],
//     status: "active",
//     rating: 4.9,
//     bookingCount: 412,
//     createdAt: new Date("2026-04-22T10:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   },
//   {
//     merchantId: "",
//     name: "技师08号",
//     title: "资深技师",
//     phone: "13700005555",
//     image: "/images/staff-5.png",
//     description: "8年SPA经验，擅长精油开背",
//     tags: ["资深", "SPA", "精油"],
//     status: "active",
//     rating: 4.8,
//     bookingCount: 289,
//     createdAt: new Date("2026-04-22T10:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   },
//   {
//     merchantId: "",
//     name: "技师15号",
//     title: "技师",
//     phone: "13700006666",
//     image: "/images/staff-6.png",
//     description: "3年按摩经验，手法轻柔舒适",
//     tags: ["技师", "泰式按摩"],
//     status: "active",
//     rating: 4.6,
//     bookingCount: 98,
//     createdAt: new Date("2026-04-22T10:00:00Z"),
//     updatedAt: new Date("2026-05-10T08:00:00Z")
//   }
// ]

// // ========== bookings 集合 ==========
// const bookings = [
//   {
//     _openid: "user_openid_001",
//     merchantId: "", // 替换为 Studio Hair 的 _id
//     merchantName: "Studio Hair 潮剪工作室",
//     type: "merchant",
//     title: "精剪",
//     serviceName: "精剪",
//     staffName: "Tony",
//     date: "2026-05-15",
//     time: "14:30",
//     status: "confirmed",
//     statusText: "已确认",
//     createdAt: new Date("2026-05-11T09:20:00Z"),
//     updatedAt: new Date("2026-05-11T10:00:00Z")
//   },
//   {
//     _openid: "user_openid_002",
//     merchantId: "", // 替换为华夏良子的 _id
//     merchantName: "华夏良子足道",
//     type: "merchant",
//     title: "全身SPA",
//     serviceName: "全身SPA",
//     staffName: "技师08号",
//     date: "2026-05-18",
//     time: "20:00",
//     status: "pending",
//     statusText: "待确认",
//     createdAt: new Date("2026-05-12T16:45:00Z"),
//     updatedAt: new Date("2026-05-12T16:45:00Z")
//   },
//   {
//     _openid: "user_openid_001",
//     merchantId: "", // 替换为海底捞的 _id
//     merchantName: "海底捞火锅（国贸店）",
//     type: "merchant",
//     title: "堂食",
//     serviceName: "堂食",
//     staffName: "",
//     date: "2026-05-14",
//     time: "18:00",
//     status: "completed",
//     statusText: "已完成",
//     createdAt: new Date("2026-05-10T14:30:00Z"),
//     updatedAt: new Date("2026-05-14T19:30:00Z")
//   },
//   {
//     _openid: "user_openid_003",
//     merchantId: "", // 替换为 Studio Hair 的 _id
//     merchantName: "Studio Hair 潮剪工作室",
//     type: "merchant",
//     title: "烫发",
//     serviceName: "烫发",
//     staffName: "Kevin",
//     date: "2026-05-16",
//     time: "10:00",
//     status: "pending",
//     statusText: "待确认",
//     createdAt: new Date("2026-05-13T08:30:00Z"),
//     updatedAt: new Date("2026-05-13T08:30:00Z")
//   },
//   {
//     _openid: "user_openid_002",
//     type: "friend",
//     title: "和小明约火锅",
//     merchantId: "",
//     merchantName: "海底捞火锅（国贸店）",
//     date: "2026-05-12",
//     time: "18:30",
//     status: "confirmed",
//     statusText: "已确认",
//     participants: [
//       { name: "我", avatar: "/images/avatar-me.png" },
//       { name: "小明", avatar: "/images/avatar-1.png" }
//     ],
//     createdAt: new Date("2026-05-10T14:30:00Z"),
//     updatedAt: new Date("2026-05-10T15:00:00Z")
//   }
// ]

// // ========== messages 集合 ==========
// const messages = [
//   {
//     _openid: "merchant_openid_001",
//     type: "booking",
//     title: "新预约提醒",
//     content: "您有一个新的预约，请及时处理",
//     isRead: false,
//     relatedId: "", // 替换为对应 booking 的 _id
//     createdAt: new Date("2026-05-11T09:20:00Z")
//   },
//   {
//     _openid: "user_openid_001",
//     type: "booking",
//     title: "预约确认",
//     content: "您预约的"Studio Hair 潮剪工作室"已被商家确认",
//     isRead: true,
//     relatedId: "",
//     createdAt: new Date("2026-05-11T10:00:00Z")
//   },
//   {
//     _openid: "user_openid_002",
//     type: "booking",
//     title: "预约提醒",
//     content: "您明天20:00在"华夏良子足道"有一个预约",
//     isRead: false,
//     relatedId: "",
//     createdAt: new Date("2026-05-13T09:00:00Z")
//   },
//   {
//     _openid: "user_openid_003",
//     type: "booking",
//     title: "预约确认",
//     content: "您预约的"Studio Hair 潮剪工作室"已被商家确认",
//     isRead: false,
//     relatedId: "",
//     createdAt: new Date("2026-05-13T10:00:00Z")
//   },
//   {
//     _openid: "user_openid_001",
//     type: "system",
//     title: "系统通知",
//     content: "欢迎使用云预约小程序，享受便捷的预约服务！",
//     isRead: true,
//     relatedId: "",
//     createdAt: new Date("2026-05-01T10:00:00Z")
//   }
// ]

// // ========== 导出 ==========
// module.exports = {
//   merchantTypes,
//   users,
//   merchants,
//   services,
//   staff,
//   bookings,
//   messages
// }

// /**
//  * 导入说明：
//  *
//  * 1. merchantTypes 集合（6条）
//  *    - 直接导入即可
//  *
//  * 2. users 集合（6条）
//  *    - _openid 字段保留，用于模拟不同用户的场景
//  *
//  * 3. merchants 集合（4条）
//  *    - typeId 字段需要替换为 merchantTypes 导入后生成的 _id
//  *    - 建议导入顺序：merchantTypes → merchants
//  *
//  * 4. services 集合（10条）
//  *    - merchantId 字段需要替换为 merchants 导入后生成的 _id
//  *    - 建议导入顺序：merchants → services
//  *
//  * 5. staff 集合（6条）
//  *    - merchantId 字段需要替换为 merchants 导入后生成的 _id
//  *    - 建议导入顺序：merchants → staff
//  *
//  * 6. bookings 集合（5条）
//  *    - merchantId 字段需要替换为 merchants 导入后生成的 _id
//  *    - relatedId（messages 中）需要替换为 bookings 导入后生成的 _id
//  *    - 建议导入顺序：merchants → bookings → messages
//  *
//  * 7. messages 集合（5条）
//  *    - relatedId 字段需要替换为 bookings 导入后生成的 _id
//  *    - 建议导入顺序：bookings → messages
//  *
//  * 推荐导入顺序：
//  *    merchantTypes → users → merchants → services → staff → bookings → messages
//  *
//  * 导入方式：
//  *    云开发控制台 → 数据库 → 选择集合 → 导入 → 选择 JSON 文件
//  *    每个集合单独导入，JSON 文件格式为数组
//  */
