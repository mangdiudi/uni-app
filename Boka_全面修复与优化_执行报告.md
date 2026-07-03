# Boka 全面修复与优化方案 - 执行报告

## 问题诊断

经过审查，发现 **12 处前端 API 调用与后端路由不匹配**（这是 404 的根本原因）：

| 前端 request.js 调用 | 后端实际路由 | 状态 |
|---|---|---|
| `GET /api/booking/my` | `GET /api/booking/list` | 404 |
| `PUT /api/user/info` | `PUT /api/user/profile` | 404 |
| `GET /api/user/info` | `GET /api/user/profile` | 404 |
| `GET /api/message?type=...` | `GET /api/message/list?type=...` | 404 |
| `PUT /api/message/:id/read` | `PUT /api/message/read` (body) | 404 |
| `GET /api/merchant/my` | `GET /api/merchant/manage/my` | 404 |
| `POST /api/merchant` | `POST /api/merchant/manage/draft` | 404 |
| `PUT /api/merchant/:id` | `PUT /api/merchant/manage/:id` | 404 |
| `POST /api/merchant/services` | `POST /api/merchant/manage/:id/services` | 404 |
| `POST /api/merchant/staff` | `POST /api/merchant/manage/:id/staff` | 404 |
| `GET /api/merchant/bookings` | `GET /api/merchant/manage/bookings` | 404 |
| `GET /api/merchant/stats` | `GET /api/merchant/manage/stats` | 404 |
| `GET /api/merchant/:id/time-slots` | `GET /api/merchant/:id/timeslots` | 404 |

---

## Task 1: 修复 request.js API 路由映射（最关键） ✅ 已完成

**修改文件：**
- `boka-app/src/utils/request.js` — 完整重写，修复所有 12 个 API 路由映射
- `boka-app/src/pages/login/login.vue` — 修复 `updateUserInfo` 的响应处理方式

**具体修改：**
- `getUserInfo` → `GET /api/user/profile`
- `updateUserInfo` → `PUT /api/user/profile`（body 直接传字段，不是包裹在 `userInfo` 里）
- `getUserBookings` → `GET /api/booking/list`
- `getMessages` → `GET /api/message/list`
- `markMessageRead` → `PUT /api/message/read`（body: `{ messageId }`）
- 所有商家管理接口 → 对齐到 `/api/merchant/manage/...` 路径
- `getMerchantTimeSlots` → `GET /api/merchant/:id/timeslots`（无横线）
- `uploadFile` 的 `formData.type` 改为 URL 路径参数 `/api/upload/:type`
- 新增 `getUserStats` 导出
- `login.vue` 修复 `updateUserInfo` 响应处理（后端返回扁平字段，不是嵌套对象）

---

## Task 2: 商家模块功能开关（保留 UI + 点击提示“暂未开通”） ✅ 已完成

**修改文件：**
- `boka-server/.env` — 设置 `MERCHANT_ENABLED=false`
- `boka-server/src/app.js` — 启动时读取 `.env` 中的 `MERCHANT_ENABLED` 并写入 FeatureFlag
- `boka-app/src/pages/index/index.vue` — 保留商家模块所有 UI，点击时提示“商家功能暂未开通”
- `boka-app/src/pages/profile/profile.vue` — 保留商家管理入口，点击时提示“商家功能暂未开通”
- `boka-app/src/pages/index/search/search.vue` — 保留搜索页 UI，搜索时提示“商家功能暂未开通”

**实现方式：**
- 商家模块的 UI 样式全部保留可见，不做 `v-if` 隐藏
- 所有商家相关的点击事件统一提示“商家功能暂未开通”（`uni.showToast`）
- 首页“约商家”卡片、服务分类、热门推荐均正常显示
- 个人中心“商家管理”入口正常显示
- 搜索页正常显示，点击搜索时弹出提示
- 当后续 `MERCHANT_ENABLED=true` 时，所有功能自动恢复

---

## Task 3: 完善登录与导航守卫 ✅ 已完成

**修改文件：**
- `boka-app/src/pages/splash/splash.vue` — 登录状态检查，未登录跳 login，已登录跳 index
- `boka-app/src/utils/guard.js` — **新增**路由守卫工具函数 `checkLogin()`
- `boka-app/src/pages/booking/my-bookings/my-bookings.vue` — 集成 `checkLogin` 守卫
- `boka-app/src/pages/messages/message-center/message-center.vue` — 集成 `checkLogin` 守卫
- `boka-app/src/pages/friend/select-activity/select-activity.vue` — 集成 `checkLogin` 守卫

**guard.js 核心逻辑：**
```javascript
export const checkLogin = () => {
  const token = uni.getStorageSync('token')
  if (!token) {
    uni.navigateTo({ url: '/pages/login/login' })
    return false
  }
  return true
}
```

---

## Task 4: 完善好友预约完整流程 ✅ 已完成

**修改文件：**
- `boka-app/src/pages/friend/select-friends/select-friends.vue` — 调用 `createBooking()` API
- `boka-app/src/pages/friend/booking-success/booking-success.vue` — 使用真实预约 ID

**问题发现：** 之前好友预约流程（fill-details → select-friends → booking-success）从未调用后端 API 创建预约，只是在 URL 中传递参数并显示假的成功页面（`bookingId` 为 `'BK' + Date.now()`）。

**修复方案：**
1. `select-friends.vue` 的 `onConfirm()` 方法改为 `async`，先调用 `createBooking({ type: 'friend', title, date, time, activityType, participants, remark })` 创建预约
2. 调用成功后将真实的 `bookingId`（来自 `res.data._id`）传递给 booking-success 页面
3. `booking-success.vue` 优先使用 URL 参数中的真实 `bookingId`，仅在无参数时回退到假 ID
4. 添加了加载提示（`uni.showLoading`）和错误处理

---

## Task 5: 完善个人中心功能 ✅ 已完成

**修改文件：**
- `boka-app/src/pages/profile/profile-edit/profile-edit.vue` — **新增**编辑资料页面
- `boka-app/src/pages/profile/settings/settings.vue` — **新增**设置页面
- `boka-app/src/pages.json` — 注册两个新页面路由
- `boka-app/src/pages/profile/profile.vue` — 用户卡片点击跳转编辑资料页

**编辑资料页功能：**
- 点击头像可更换（调用 `chooseImage` + `uploadFile`）
- 修改昵称、性别、手机号
- 调用 `updateUserInfo` 保存到后端
- 保存成功后同步更新 Pinia store

**设置页功能：**
- 清除缓存（保留 token 和 userInfo）
- 关于我们（弹窗显示版本信息）
- 意见反馈（待开发提示）
- 退出登录

**首页通知铃铛：** 已在 `index.vue` 中实现，点击跳转消息中心

---

## Task 6: 消息与体验优化 ✅ 已完成

**修改文件：**
- `boka-app/src/pages/messages/message-center/message-center.vue` — 时间字段修复 + UX 优化
- `boka-app/src/pages/booking/my-bookings/my-bookings.vue` — 加载状态 + 错误重试

**具体修改：**

1. **消息时间字段修复：** `item.time`（不存在的字段）→ `formatTime(item.createdAt)`，显示为"刚刚"、"X分钟前"、"X小时前"、"昨天"、"MM-DD"等人性化格式

2. **加载状态：** 首次加载时显示"加载中..."提示

3. **空状态优化：** 无数据时显示友好的空状态图标和文案

4. **网络错误重试：** 加载失败时显示"网络加载失败"和"点击重试"按钮

5. **预约列表日期格式化：** `item.createdAt` 原始 ISO 字符串 → `MM-DD HH:mm` 格式

6. **App.vue 未读消息角标：** 已有实现（登录后 `onShow` 自动刷新角标）

---

## Task 7: 后端补充与修复 ✅ 已完成

**修改文件：**
- `boka-server/src/routes/user.js` — 头像 URL 拼接完整地址
- `boka-server/src/scripts/seed.js` — 验证通过

**具体修改：**

1. **种子数据脚本：** 运行成功，创建了 8 个商家类型、管理员账号、示例商家用户、示例商家（含服务和技师数据）

2. **头像 URL 完整地址：** `GET /api/user/profile` 返回时自动将相对路径（如 `/uploads/avatar/xxx.jpg`）拼接为完整 URL（如 `http://localhost:3000/uploads/avatar/xxx.jpg`），确保小程序端可正常加载

3. **统计数据接口：** `GET /api/user/stats` 已验证返回 `{ bookingCount, friendCount, favoriteCount }`

---

## 修改文件汇总

| 文件路径 | 操作 | 所属任务 |
|---|---|---|
| `boka-app/src/utils/request.js` | 重写 | Task 1 |
| `boka-app/src/pages/login/login.vue` | 修改 | Task 1 |
| `boka-server/.env` | 修改 | Task 2 |
| `boka-server/src/app.js` | 修改 | Task 2 |
| `boka-app/src/pages/index/index.vue` | 修改 | Task 2 |
| `boka-app/src/pages/profile/profile.vue` | 修改 | Task 2, 5 |
| `boka-app/src/pages/index/search/search.vue` | 修改 | Task 2 |
| `boka-app/src/pages/splash/splash.vue` | 修改 | Task 3 |
| `boka-app/src/utils/guard.js` | **新增** | Task 3 |
| `boka-app/src/pages/booking/my-bookings/my-bookings.vue` | 修改 | Task 3, 6 |
| `boka-app/src/pages/messages/message-center/message-center.vue` | 修改 | Task 3, 6 |
| `boka-app/src/pages/friend/select-activity/select-activity.vue` | 修改 | Task 3 |
| `boka-app/src/pages/friend/select-friends/select-friends.vue` | 修改 | Task 4 |
| `boka-app/src/pages/friend/booking-success/booking-success.vue` | 修改 | Task 4 |
| `boka-app/src/pages/profile/profile-edit/profile-edit.vue` | **新增** | Task 5 |
| `boka-app/src/pages/profile/settings/settings.vue` | **新增** | Task 5 |
| `boka-app/src/pages.json` | 修改 | Task 5 |
| `boka-server/src/routes/user.js` | 修改 | Task 7 |

---

## 当前项目状态

- ✅ 所有 API 404 问题已修复（12 个路由映射全部对齐）
- ✅ 商家模块已正确关闭（保留 UI，点击提示“暂未开通”）
- ✅ 登录守卫已集成（未登录自动跳转）
- ✅ 好友预约流程已跑通（实际调用后端 API）
- ✅ 个人中心已完善（编辑资料 + 设置页）
- ✅ 消息和体验已优化（时间格式化 + 加载/空/错误状态）
- ✅ 后端种子数据已导入（商家类型 + 示例数据）
- ✅ H5 构建验证通过
- ✅ 种子脚本运行成功
