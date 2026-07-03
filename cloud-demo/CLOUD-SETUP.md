# Boka - 云开发配置指南

## 一、初始化云开发环境

### 1. 开通云开发
1. 在微信开发者工具中，点击左上角"云开发"按钮
2. 点击"开通"按钮
3. 选择免费的基础版（或按需选择）
4. 设置环境名称（如：Boka-prod）
5. 等待环境创建完成

### 2. 配置环境ID
在 `miniprogram/app.js` 中配置你的云开发环境ID：

```javascript
wx.cloud.init({
  env: 'your-env-id'  // 替换为你的环境ID
})
```

---

## 二、创建数据库集合

在云开发控制台 → 数据库 中，创建以下 **8个集合**：

| 集合名称 | 说明 | 权限设置 |
|---------|------|---------|
| `users` | 用户表 | 仅创建者可读写 |
| `merchants` | 商家表 | 所有用户可读，仅创建者可写 |
| `services` | 服务项目表 | 所有用户可读，仅创建者可写 |
| `staff` | 技师/员工表 | 所有用户可读，仅创建者可写 |
| `bookings` | 预约表 | 仅创建者可读写 |
| `reviews` | 评价表 | 所有用户可读，仅创建者可写 |
| `messages` | 消息通知表 | 仅创建者可读写 |
| `timeSlots` | 时间段配置表 | 所有用户可读，仅创建者可写 |

### 创建集合步骤
1. 进入云开发控制台
2. 点击"数据库"
3. 点击"+"添加集合
4. 输入集合名称
5. 设置数据权限（根据上表）

---

## 三、导入初始数据

### 方法一：通过控制台导入
1. 在数据库页面，点击对应集合
2. 点击"导入"按钮
3. 选择 `database/import/` 目录下的JSON文件
4. 点击"确认导入"

### 方法二：通过云函数导入
部署云函数后，调用 `createCollection` 类型即可自动创建。

### 导入文件对应关系

| 文件 | 导入到集合 |
|-----|----------|
| `users.json` | `users` |
| `merchants.json` | `merchants` |
| `services.json` | `services` |
| `staff.json` | `staff` |

**注意**：导入后需要手动更新 `services` 和 `staff` 集合中的 `merchantId` 字段，将其替换为实际的商家 `_id`。

---

## 四、部署云函数

在微信开发者工具中：

1. 右键点击 `cloudfunctions/quickstartFunctions` 文件夹
2. 选择"上传并部署：云端安装依赖"
3. 等待部署完成

---

## 五、配置数据库安全规则

在云开发控制台 → 数据库 → 选择集合 → 权限设置 中配置：

### 推荐权限配置

```json
// users 集合
{
  "read": "auth.openid == doc._openid",
  "write": "auth.openid == doc._openid"
}

// merchants 集合
{
  "read": true,
  "write": "auth.openid == doc._openid"
}

// bookings 集合
{
  "read": "auth.openid == doc._openid",
  "write": "auth.openid == doc._openid"
}
```

---

## 六、测试数据说明

### 测试商家ID
导入数据后，记录每个商家的 `_id`，用于关联 `services` 和 `staff`：

- 商家1（Studio Hair）：`merchant_id_001` → 替换为实际 `_id`
- 商家2（海底捞）：`merchant_id_002` → 替换为实际 `_id`
- 商家3（华夏良子）：`merchant_id_003` → 替换为实际 `_id`

### 更新关联数据
导入完成后，在数据库控制台执行以下操作：

1. 复制商家1的 `_id`
2. 更新 `services` 集合中 `merchantId` 为 `merchant_id_001` 的记录，将其改为实际ID
3. 更新 `staff` 集合中 `merchantId` 为 `merchant_id_001` 的记录，将其改为实际ID
4. 重复以上步骤处理商家2和商家3

---

## 七、云函数说明

### quickstartFunctions 云函数

| 类型 | 说明 |
|-----|------|
| `getUserInfo` | 获取当前用户信息 |
| `saveUserInfo` | 保存/更新用户信息 |
| `getMerchantList` | 获取商家列表 |
| `getMerchantDetail` | 获取商家详情 |
| `getMerchantServices` | 获取商家服务项目 |
| `getMerchantStaff` | 获取商家技师列表 |
| `getMerchantTimeSlots` | 获取商家可用时间段 |
| `createBooking` | 创建预约 |
| `getUserBookings` | 获取用户预约列表 |
| `updateBookingStatus` | 更新预约状态 |
| `getMerchantBookings` | 获取商家预约列表（商家端） |
| `getMerchantStats` | 获取商家今日统计 |
| `getMessages` | 获取消息列表 |
| `markMessageRead` | 标记消息已读 |

---

## 八、常见问题

### Q1: 云函数调用失败
- 检查云函数是否已部署
- 检查环境ID是否配置正确
- 查看云函数日志排查错误

### Q2: 数据库查询无数据
- 检查集合是否已创建
- 检查数据是否已导入
- 检查数据库权限设置

### Q3: 商家数据加载失败
- 检查 `merchants` 集合是否有数据
- 检查 `merchants` 集合的权限是否设置为"所有用户可读"

---

## 九、下一步开发

阶段一完成后，可以继续开发：

1. **技师/服务管理**：商家端添加技师和管理服务项目
2. **营业时间设置**：商家端配置营业时间
3. **数据统计**：商家端查看经营数据
4. **评价系统**：用户评价商家服务
5. **收藏功能**：用户收藏商家
