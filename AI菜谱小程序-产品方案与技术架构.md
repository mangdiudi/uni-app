# AI 智能菜谱/饮食规划小程序 —— 产品方案与技术架构

## 一、产品概述

### 1.1 产品定位
一款基于大模型 AI 能力的微信小程序，通过"拍食材出菜谱"和"个性化饮食规划"两大核心功能，帮助用户解决"每天不知道吃什么"的痛点。

### 1.2 目标用户
| 用户群 | 特征 | 核心需求 |
|---|---|---|
| 上班族/年轻人 | 25-40 岁，做饭经验少 | 快速出菜谱、简单好学 |
| 健身/减脂人群 | 关注营养摄入 | 精准热量计算、饮食计划 |
| 家庭主妇/煮夫 | 每天要做饭 | 菜品多样化、不重复 |
| 特殊饮食人群 | 糖尿病、孕期、素食等 | 安全可控的饮食建议 |
| 宝妈群体 | 为孩子/全家做饭 | 营养均衡、儿童友好菜谱 |

### 1.3 产品名称建议
- **拍菜做饭** （直白好记）
- **今天吃啥** （解决核心痛点）
- **AI 小厨** （突出 AI 属性）
- **吃嘛嘛香** （口语化、有趣）

---

## 二、核心功能设计

### 2.1 功能全景图

```
AI 智能菜谱小程序
├── 🍳 核心功能
│   ├── 拍食材出菜谱（拍照识别 → AI 推荐菜谱）
│   ├── AI 饮食规划（生成周/月饮食计划）
│   ├── 智能菜谱搜索（自然语言搜索）
│   └── 营养分析看板（热量/蛋白质/脂肪等）
├── 📖 内容功能
│   ├── 食谱库（分类浏览、热门推荐）
│   ├── 每日推荐（基于季节/天气/热点）
│   └── 做菜视频教程（嵌入或外链）
├── 👤 用户功能
│   ├── 个人中心（收藏/历史/偏好设置）
│   ├── 饮食日记（记录每餐，追踪营养摄入）
│   ├── 家庭成员管理（多人饮食方案）
│   └── 健康档案（身高体重/过敏/忌口/疾病）
└── 💰 商业功能
    ├── 会员订阅
    ├── 食材电商导流
    └── 广告位（信息流）
```

### 2.2 MVP（最小可行产品）功能清单

**第一期上线（5-7 周）：**
1. 微信授权登录
2. 拍食材出菜谱（核心卖点）
3. AI 菜谱搜索（文字输入）
4. 基础营养信息展示
5. 收藏功能
6. 免费次数限制（每日 3 次，签到送 1 次）
7. **过敏原安全过滤机制（必须）**
8. **免责声明与内容安全标识**

> ⚠️ MVP 阶段先不接微信支付，用免费 + 签到留存验证需求，第二期再接支付。

**第二期迭代（+4 周）：**
9. 个性化饮食计划（周计划）
10. 饮食日记与营养追踪
11. 健康档案（忌口/过敏/疾病）
12. 会员订阅体系 + 微信支付对接
13. 流式响应优化（打字机效果）

**第三期增长（+4 周）：**
11. 每日推荐算法
12. 家庭成员管理
13. 食材电商导流
14. 社交分享（生成精美菜谱卡片）

---

## 三、用户流程设计

### 3.1 核心流程：拍食材出菜谱

```
用户打开小程序
    │
    ├── 点击「拍一拍」按钮
    │       │
    │       ├── 拍照 / 从相册选择
    │       │       │
    │       │       └── 上传图片到后端（前端压缩至 500KB 以内）
    │       │               │
    │       │               ├── 1. 调用图像识别（识别食材）
    │       │               ├── 2. 食材同义词归一化（番茄→西红柿）
    │       │               ├── 3. 查询缓存（是否有相同食材组合的菜谱）
    │       │               ├── 4. 命中缓存 → 直接返回
    │       │               └── 5. 未命中 → 调用大模型生成菜谱（流式返回）
    │       │                       │
    │       │                       ├── ⚠️ 过敏原安全校验（生成前 + 生成后双重过滤）
    │       │                       ├── 展示菜谱（菜名 + 食材 + 步骤 + 营养信息）
    │       │                       └── 底部固定免责声明：「AI 生成菜谱仅供参考，特殊人群请遵医嘱」
    │       │
    │       └── 用户可以：收藏 / 换一个 / 查看详情 / 分享 / 举报
    │
    └── 或在搜索框输入
            │
            └── "冰箱里有西红柿和鸡蛋，不想太油腻"
                    │
                    └── AI 理解意图 → 返回匹配菜谱
```

### 3.2 免费/付费转化流程

```
新用户注册 → 赠送 5 次免费 AI 生成
    │
    ├── 免费次数用完 → 弹出引导页
    │       │
    │       ├── 看广告 +1 次（激励视频广告）
    │       ├── 开通会员（9.9 元/月）
    │       └── 单次购买（1 元/次）
    │
    └── 会员用户 → 无限次使用 + 高级功能
```

### 3.3 用户留存策略

```
每日留存机制
├── 每日签到 → 赠送 1 次免费 AI 生成
├── 连续签到 7 天 → 额外赠送 5 次
├── 分享菜谱卡片到朋友圈 → 双方各得 3 次
├── 新菜谱上线推送（订阅消息提醒）
└── 节气/节日主题菜谱推荐（冬至饺子、端午粽子等）

流失召回机制
├── 3 天未活跃 → 推送「今日推荐菜谱」
├── 7 天未活跃 → 推送「签到送次数」活动
└── 30 天未活跃 → 推送「新功能上线」+ 限时免费体验
```

---

## 四、技术架构

### 4.1 整体架构图

> ⚠️ 架构图对应**方案 B（自有服务器）**。方案 A（微信云开发）使用云函数 + MongoDB，架构更简化。

```
┌─────────────────────────────────────────────────┐
│                   微信小程序前端                    │
│            (uni-app + Vue 3)                      │
│  ┌───────────────────────────────────────────┐   │
│  │ 图片压缩 │ 骨架屏 │ 流式渲染(打字机效果)    │   │
│  └───────────────────────────────────────────┘   │
└──────────────────────┬──────────────────────────┘
                       │ HTTPS + SSE 流式返回
                       ▼
┌─────────────────────────────────────────────────┐
│                  API 网关层                        │
│               (Nginx)                             │
│     ┌─────────────────────────────────────┐      │
│     │ 鉴权 │ 限流 │ 日志 │ 路由 │ CORS    │      │
│     └─────────────────────────────────────┘      │
└──────────────────────┬──────────────────────────┘
                       │
          ┌────────────┼────────────┐
          ▼            ▼            ▼
┌──────────────┐ ┌──────────┐ ┌──────────────┐
│  业务服务     │ │ AI 服务   │ │  用户服务     │
│  (菜谱/搜索)  │ │ (生成/识别)│ │  (账号/会员)  │
└──────┬───────┘ └────┬─────┘ └──────┬───────┘
       │              │              │
       │         ┌────┴────┐         │
       │         ▼         ▼         │
       │  ┌──────────┐ ┌────────┐    │
       │  │异步任务队列│ │内容安全 │    │
       │  │(BullMQ)  │ │审核层  │    │
       │  └────┬─────┘ └────────┘    │
       │       │                     │
       ▼       ▼                     ▼
┌─────────────────────────────────────────────────┐
│                   数据层                          │
│  ┌─────────┐  ┌─────────┐  ┌─────────────────┐  │
│  │ MongoDB │  │  Redis  │  │  对象存储(COS)   │  │
│  │业务数据  │  │缓存/队列│  │  图片/静态资源   │  │
│  └─────────┘  └─────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────┐
│                监控与告警层                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────────┐  │
│  │ 错误监控  │  │ 成本告警  │  │ 性能监控     │  │
│  │ (Sentry) │  │(定时任务) │  │(PM2/自定义)  │  │
│  └──────────┘  └──────────┘  └──────────────┘  │
└─────────────────────────────────────────────────┘
```

### 4.2 技术选型

| 层级 | 技术方案 | 理由 |
|---|---|---|
| **前端框架** | **uni-app + Vue 3 + Pinia** | 一套代码多端运行，与已有项目（boka/yaodema）技术栈一致 |
| **状态管理** | Pinia | 轻量直观，已有项目验证可靠 |
| **前端构建** | Vite + @dcloudio/vite-plugin-uni | 开发热更新快，支持条件编译 |
| **UI 组件库** | 自定义组件（参考 yaodema 模式） | 不依赖第三方 UI 库，样式自主可控 |
| **后端框架** | **Node.js + Express + Mongoose** | 与已有项目（boka-server）技术栈一致，复用经验 |
| **数据库** | MongoDB + Mongoose + Redis | Mongoose 提供Schema约束，Redis 做缓存/限流 |
| **文件上传** | Multer | 已有项目验证，配合静态文件服务 |
| **参数校验** | express-validator | 已有项目验证，轻量好用 |
| **对象存储** | 腾讯云 COS / 阿里云 OSS | 存储用户上传图片，按量付费很便宜 |
| **图像识别** | 百度 EasyDL / 腾讯云图像识别 | 识别食材种类，有免费额度 |
| **大模型 API** | **DeepSeek API**（主力）+ 智谱 GLM-Flash（备选） | 性价比最高，中文能力强 |
| **部署** | 腾讯云轻量应用服务器 / 微信云开发 | 初期用微信云开发可免运维 |
| **CDN** | 腾讯云 CDN | 静态资源加速 |
| **流式返回** | SSE (Server-Sent Events) | 大模型生成结果流式推送，减少用户等待感知 |
| **异步队列** | BullMQ (基于 Redis) | 耗时任务异步化（AI 生成/图像识别），支持重试 |
| **内容安全** | 微信内容安全 API + 关键词过滤 | 审核 AI 生成内容，过滤不当食材/烹饪方式 |
| **错误监控** | Sentry / 自建日志收集 | 线上错误实时告警，降低排查成本 |
| **图片压缩** | 前端 wx.compressImage + 后端二次压缩 | 减少带宽与存储成本 |

> **架构一致性说明：**
> - 方案 A（微信云开发）：云函数 + MongoDB + 云存储，无需 Nginx/Redis/BullMQ
> - 方案 B（自有服务器）：Express + Mongoose + MongoDB + Redis + BullMQ + Nginx + COS
> - 两套方案 API 接口保持一致，方便后续迁移

**统一 API 响应格式：**
```json
// 成功
{ "success": true, "data": { ... } }
// 失败
{ "success": false, "errMsg": "错误描述" }
```
> 与已有项目（boka-server）保持一致，前端 request.js 可直接复用封装。

### 4.3 推荐的最小化部署方案（省钱方案）

**方案 A：微信云开发（最省心，适合 MVP）**

```
前端：微信小程序原生 / uni-app
后端：微信云函数（Node.js）
数据库：云开发数据库（MongoDB）
存储：云开发存储
AI 调用：云函数中调用大模型 API

费用：
- 云开发基础版：19.9 元/月（含 5 万次云函数调用）
- AI API 费用：按量付费
- 总计：约 100-200 元/月 即可起步
```

**方案 B：自有服务器（更灵活，与已有项目一致）**

```
前端：uni-app + Vue 3 + Pinia + Vite
后端：Express + Mongoose + Nginx
数据库：MongoDB + Redis
部署：腾讯云轻量应用服务器（2 核 4G，约 100 元/月）

费用：
- 服务器：~100 元/月
- 域名 + SSL：~50 元/年
- AI API 费用：按量付费
- 总计：约 200-400 元/月
```

> 推荐采用方案 B，与已有项目（boka-server）架构完全一致，可复用：
> - JWT 鉴权中间件（auth / optionalAuth / adminOnly）
> - 全局错误处理（errorHandler + asyncHandler）
> - 前端请求封装（request.js 条件编译 + token 管理）
> - Pinia store 模式（user store / feature store）

### 4.4 AI 调用链路设计

```
用户请求
    │
    ▼
┌───────────────────┐
│  请求预处理        │
│  - 用户身份校验    │
│  - 剩余次数检查（Redis 原子递减，防并发超扣）│
│  - 请求参数校验    │
│  - 图片大小/类型校验│
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│  ⚠️ 过敏原预检     │  ← 查用户健康档案
│  - 获取用户过敏原  │
│  - 过敏原注入 Prompt│
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│  缓存查询          │  ← Redis / 数据库
│  - 精确匹配：食材hash│
│  - 模糊匹配：Jaccard│
│  - 热门菜谱预缓存？ │
└─────────┬─────────┘
          │
     ┌────┴────┐
     │         │
   命中       未命中
     │         │
     │         ▼
     │  ┌───────────────────┐
     │  │  模型路由选择       │
     │  │  - 简单查询 → GLM  │  ← 免费/便宜模型
     │  │  - 复杂生成 → DS   │  ← 付费模型
     │  └─────────┬─────────┘
     │            │
     │            ▼
     │  ┌───────────────────┐
     │  │  Prompt 工程       │
     │  │  - 用户偏好注入    │
     │  │  - 忌口/过敏过滤   │
     │  │  - 营养约束添加    │
     │  │  - 结构化输出模板  │
     │  │  - 按需注入(空值不传)│
     │  └─────────┬─────────┘
     │            │
     │            ▼
     │  ┌───────────────────┐
     │  │  结果后处理        │
     │  │  - 解析结构化数据  │
     │  │  - ⚠️ 过敏原二次校验│  ← 防止 AI 忽略指令
     │  │  - 营养数据补全    │
     │  │  - 内容安全审核    │  ← 关键词过滤 + 微信API
     │  │  - 写入缓存       │
     │  │  - 记录 API 成本   │
     │  └─────────┬─────────┘
     │            │
     └─────┬──────┘
           │
           ▼
     流式返回给前端（SSE）
     - 菜名优先返回
     - 详情逐步渲染
     - 前端骨架屏 + 打字机效果
```

### 4.5 核心 Prompt 模板示例

```
你是一个专业的中餐营养师和厨师。请根据以下信息为用户推荐菜谱：

【用户食材】{ingredients}
【饮食偏好】{preferences}
【忌口信息】{allergies}
【健康约束】{health_conditions}
【用餐人数】{servings}
【烹饪难度】{difficulty}

请推荐 3 道菜谱，每道菜包含：
1. 菜名
2. 所需食材及用量
3. 详细烹饪步骤（编号列表）
4. 预估烹饪时间
5. 难度等级（简单/中等/较难）
6. 营养成分估算（热量、蛋白质、脂肪、碳水化合物）
7. 小贴士

请以 JSON 格式输出，结构如下：
{schema}
```

**Prompt 优化策略：**

1. **按需注入**：空值字段不传入 Prompt，减少 token 消耗（如用户未填过敏原则不传 allergies 字段）
2. **System Prompt 缓存**：将不变的角色设定和输出模板放入 system prompt，部分模型（如 DeepSeek）支持缓存降低成本
3. **few-shot 精简**：示例用最简格式，避免冗长示范
4. **过敏原强化指令**：在 Prompt 中用 `【严禁】` 标记过敏原，提高模型遵从率
5. **输出长度控制**：指定「每个步骤不超过 50 字」，避免输出冗长导致 token 浪费

### 4.6 数据库设计（Mongoose Schema）

```javascript
// models/User.js
const userSchema = new mongoose.Schema({
  openid: { type: String, required: true, unique: true, index: true },
  nickName: { type: String, default: '微信用户' },
  avatarUrl: { type: String, default: '' },
  phone: { type: String, default: '' },
  vipLevel: { type: Number, default: 0 },        // 0=免费 1=月度 2=年度
  vipExpireAt: { type: Date, default: null },
  freeCount: { type: Number, default: 5 },        // 剩余免费次数（高频场景用 Redis 原子递减，定时同步回此字段）
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  deletedAt: { type: Date, default: null }        // 软删除
}, { timestamps: true });

// models/UserProfile.js — 用户健康档案
const userProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  height: Number,                                  // 身高 cm
  weight: Number,                                  // 体重 kg
  age: Number,
  gender: { type: Number, enum: [0, 1], default: 0 }, // 0=女 1=男
  allergies: [String],                             // 过敏原 ["花生","海鲜"]
  dietaryRestrictions: [String],                   // 忌口 ["辣","香菜"]
  healthConditions: [String],                      // 健康状况 ["糖尿病"]
  cookingLevel: { type: Number, min: 1, max: 5, default: 1 },
  targetGoal: { type: String, enum: ['减脂', '增肌', '维持', '无'], default: '无' }
}, { timestamps: true });

// models/IngredientAlias.js — 食材同义词表（用于 ingredients_hash 归一化）
const ingredientAliasSchema = new mongoose.Schema({
  aliasName: { type: String, required: true, unique: true },  // 别名：番茄
  canonicalName: { type: String, required: true }              // 标准名：西红柿
}, { timestamps: true });

// models/Recipe.js — 菜谱缓存表
const recipeSchema = new mongoose.Schema({
  ingredientsHash: { type: String, unique: true, index: true },  // 归一化+排序后 MD5
  ingredients: [String],                   // 原始食材列表
  content: {                                // AI 生成的菜谱内容
    dishes: [{
      name: String,
      ingredients: [{ name: String, amount: String }],
      steps: [String],
      cookTime: Number,                     // 分钟
      difficulty: { type: String, enum: ['简单', '中等', '较难'] },
      nutrition: { calories: Number, protein: Number, fat: Number, carbs: Number },
      tips: String
    }]
  },
  source: { type: Number, enum: [0, 1, 2], default: 0 },  // 0=AI生成 1=预置 2=用户投稿
  viewCount: { type: Number, default: 0 },
  likeCount: { type: Number, default: 0 },
  deletedAt: { type: Date, default: null }
}, { timestamps: true });
recipeSchema.index({ viewCount: -1 });     // 热门菜谱排序
recipeSchema.index({ source: 1 });          // 按来源筛选

// hash 计算规则：
// 1. 查 IngredientAlias 集合，将所有食材转为标准名（番茄→西红柿）
// 2. 去重后按字母排序
// 3. 用逗号拼接后 MD5 哈希

// models/Favorite.js — 用户收藏
const favoriteSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true }
}, { timestamps: true });
favoriteSchema.index({ userId: 1, recipeId: 1 }, { unique: true });

// models/DietLog.js — 饮食日记
const dietLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  mealType: { type: Number, enum: [1, 2, 3, 4], required: true },  // 1=早餐 2=午餐 3=晚餐 4=加餐
  mealDate: { type: Date, required: true },
  recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe' },
  customFood: String,
  calories: Number,
  protein: Number,
  fat: Number,
  carbs: Number,
  imageUrl: String
}, { timestamps: true });
dietLogSchema.index({ userId: 1, mealDate: -1 });  // 按用户+日期查询

// models/Order.js — 会员订单
const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orderType: { type: String, enum: ['monthly', 'yearly', 'single'], required: true },
  amount: { type: Number, required: true },
  paymentStatus: { type: Number, enum: [0, 1, 2], default: 0 },  // 0=待支付 1=已支付 2=已退款
  wxTransactionId: String
}, { timestamps: true });
orderSchema.index({ userId: 1, paymentStatus: 1 });

// models/ApiCallLog.js — API 调用日志（成本监控）
const apiCallLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  callType: { type: String, enum: ['recipe_generate', 'image_recognize'] },
  modelName: String,                       // deepseek-v3 / glm-flash
  inputTokens: Number,
  outputTokens: Number,
  cost: Number,                            // 本次调用成本（元）
  cacheHit: { type: Boolean, default: false }
}, { timestamps: true });
apiCallLogSchema.index({ userId: 1, createdAt: -1 });
apiCallLogSchema.index({ createdAt: -1 });

// models/Report.js — 用户举报表（内容安全）
const reportSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recipeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Recipe', required: true },
  reason: String,
  status: { type: Number, enum: [0, 1, 2], default: 0 }  // 0=待处理 1=已处理 2=已驳回
}, { timestamps: true });
reportSchema.index({ recipeId: 1, status: 1 });
```

> **与已有项目（boka-server）的对齐说明：**
> - 所有 Schema 使用 `{ timestamps: true }` 自动管理 createdAt/updatedAt
> - ObjectId 关联使用 `ref` 填充，与 boka-server 的 User/Merchant/Booking 模式一致
> - 索引声明在 Schema 定义中，Mongoose 自动同步到 MongoDB
> - 软删除通过 `deletedAt` 字段实现，查询时过滤 `deletedAt: null`

---

## 五、AI 成本优化方案

### 5.1 三级缓存策略

```
第 1 级：精确匹配缓存（Redis）
  → 食材归一化 + 排序后 hash 完全相同 + 偏好相同 → 直接返回
  → hash 计算：查 ingredient_aliases 表归一化 → 去重 → 排序 → MD5
  → 命中率预估：15-20%

第 2 级：模糊匹配缓存（数据库）
  → 使用 Jaccard 相似度算法计算食材重叠率
  → Jaccard = |A ∩ B| / |A ∪ B|，阈值 ≥ 0.8 时命中
  → 命中后返回相似菜谱，前端提示「为你微调了食材搭配」
  → 可选进阶：用 Embedding 向量化菜谱内容，做语义检索
  → 命中率预估：30-40%

第 3 级：预置热门菜谱库
  → "西红柿炒鸡蛋""红烧肉"等高频菜 → 直接返回
  → TOP 500 热门菜谱预生成并缓存
  → 命中率预估：20-25%

综合缓存命中率：约 60-70%
→ 只有 30-40% 的请求需要真正调用大模型
```

**缓存失效策略：**
- 菜谱缓存 TTL：7 天（避免过期菜谱堆积）
- 用户偏好变化时，精确缓存自动失效
- 热门菜谱库每月人工审核更新一次

### 5.2 模型分级调用

| 场景 | 调用模型 | 单次成本 |
|---|---|---|
| 简单菜谱（2-3 种常见食材） | 智谱 GLM-Flash（免费） | ~0 元 |
| 标准菜谱（多种食材 + 偏好） | DeepSeek-V3 | ~0.01 元 |
| 复杂饮食计划（周计划 + 健康约束） | 通义千问 qwen-plus | ~0.03 元 |

### 5.3 成本控制目标

| 日活用户数 | 日均调用 | 缓存命中后实际 API 调用 | 日均 API 成本 | 月 API 成本 |
|---|---|---|---|---|
| 1,000 | 2,000 | ~700 次 | ~7 元 | **~210 元** |
| 5,000 | 10,000 | ~3,500 次 | ~35 元 | **~1,050 元** |
| 10,000 | 20,000 | ~7,000 次 | ~70 元 | **~2,100 元** |
| 50,000 | 100,000 | ~35,000 次 | ~350 元 | **~10,500 元** |

---

## 六、商业模式与盈利预测

### 6.1 收入来源

```
收入结构
├── 1. 会员订阅（主要收入，占比 ~50%）
│   ├── 免费版：每日 3 次 AI 生成 + 签到送 1 次
│   ├── Pro 月度：6.8 元/月（无限生成 + 饮食计划 + 去广告）
│   └── Pro 年度：48 元/年（约 4 元/月）
├── 2. 广告收入（占比 ~20%）
│   ├── 激励视频广告（看广告换次数）
│   └── Banner 信息流广告（仅免费版展示）
├── 3. 电商导流佣金（占比 ~20%）
│   ├── 食材购买链接（京东/美团等 CPS）
│   └── 厨具/调料推荐
└── 4. 单次付费（占比 ~10%）
    └── 1 元/3 次 AI 生成
```

> **定价策略说明：** 下厨房等竞品完全免费，6.8 元/月定价降低决策门槛。免费版每日 3 次足够轻度用户体验，付费核心卖点是「无限生成 + 个性化饮食计划 + 去广告」。

### 6.2 盈利预测（保守估计）

| 阶段 | 时间 | DAU | 月收入 | 月成本 | 月利润 |
|---|---|---|---|---|---|
| 冷启动 | 1-3 月 | 500 | 300 元 | 300 元 | 0 元 |
| 增长期 | 4-6 月 | 3,000 | 3,000 元 | 1,500 元 | 1,500 元 |
| 稳定期 | 7-12 月 | 10,000 | 12,000 元 | 5,000 元 | 7,000 元 |
| 扩张期 | 12-18 月 | 50,000 | 60,000 元 | 25,000 元 | 35,000 元 |

> 假设付费转化率 3%（工具类小程序行业平均），ARPU 12 元/月。广告收入按 DAU 10% 看激励视频、每次 0.3 元估算。

---

## 七、开发排期计划

### 7.1 里程碑规划（独立开发者，兼职投入）

```
第 1-2 周：技术验证 + 原型
├── 注册小程序账号，完成认证
├── 搭建 uni-app 项目框架
├── 对接 DeepSeek API，验证菜谱生成效果
├── 调试图像识别 API（食材识别准确率）
├── 搭建后端项目骨架 + 数据库
└── 产出：可演示的 Demo

第 3-5 周：核心功能开发
├── 前端页面开发（首页/拍照/搜索/结果页/个人中心）
├── 后端 API 开发（菜谱生成/搜索/收藏/用户）
├── 缓存系统搭建（精确 + 模糊匹配）
├── 过敏原安全过滤层实现
├── SSE 流式返回对接
└── 产出：核心功能可用

第 6 周：测试 + 内容安全
├── 核心 API 自动化测试（菜谱生成/搜索/收藏）
├── 真机测试（iOS + Android）
├── 内容安全审核机制验证
├── Bug 修复与性能优化
└── 产出：测试通过版本

第 7-8 周：完善 + 上线
├── UI 细节打磨
├── 免费次数 + 签到逻辑实现
├── 隐私政策 + 用户授权流程
├── 数据埋点接入
├── 提交微信审核（预留 1-2 周审核 buffer）
└── 产出：正式上线 v1.0

第 9-12 周：二期迭代
├── 会员体系 + 微信支付对接
├── 饮食计划功能
├── 饮食日记与营养追踪
├── 健康档案管理
└── 产出：v2.0 上线

第 13-16 周：增长与运营
├── 每日推荐算法
├── 社交分享功能
├── 电商导流接入
├── SEO 与推广
└── 产出：v3.0 + 开始盈利
```

### 7.2 开发工具与环境

| 工具 | 用途 |
|---|---|
| VS Code / HBuilderX | uni-app 开发 IDE |
| 微信开发者工具 | 小程序调试与预览 |
| Postman / Apifox | API 测试 |
| Navicat / DBeaver | 数据库管理 |
| Git + GitHub/Gitee | 版本控制 |
| Figma / 蓝湖 | UI 设计（可选） |
| Sentry | 线上错误监控 |
| GitHub Actions | CI/CD 自动部署（可选） |

---

## 八、风险与应对

| 风险 | 影响 | 应对策略 |
|---|---|---|
| AI 生成菜谱质量不稳定 | 用户体验差 | 人工审核热门菜谱 + Prompt 持续优化 + 用户反馈机制 |
| 食材识别准确率低 | 核心功能不好用 | 多模型对比 + 允许用户手动修正 + 积累训练数据 |
| 大模型 API 成本超预期 | 亏损 | 严格缓存 + 频率限制 + 成本监控告警（日超限自动降级模型）|
| **过敏原安全风险** | **用户人身安全** | **生成前 + 生成后双重过滤 + 醒目警告 + 免责声明** |
| **个人信息保护合规** | **法律风险** | **隐私政策 + 敏感信息加密存储 + 数据导出/删除功能** |
| **AI 生成内容安全** | **平台违规** | **关键词过滤 + 微信内容安全 API + 用户举报机制** |
| 微信审核不通过 | 延迟上线 | 提前了解审核规范，AI 生成内容需标识；预留 1-2 周审核 buffer |
| 竞品模仿 | 失去先发优势 | 快速迭代 + 积累用户数据壁垒 + 做深垂直场景 |
| 用户增长缓慢 | 回本周期长 | 小红书/抖音内容营销 + 裂变机制 + SEO 优化 |
| 大模型 API 服务不稳定 | 功能不可用 | 多模型备选（DeepSeek → GLM → 通义）+ 降级提示 |
| 高并发数据库压力 | 响应慢/宕机 | Redis 缓存 + 读写分离 + 连接池优化 |

---

## 九、运营推广策略

### 9.1 冷启动（0-1000 用户）
- 在小红书/抖音发"AI 帮你做饭"类内容引流
- 微信朋友圈首发推广
- 美食社群/妈妈群精准投放

### 9.2 增长期（1000-10000 用户）
- 裂变机制：分享给好友各得 3 次免费机会
- 生成精美菜谱卡片，鼓励用户分享到朋友圈
- 与美食 KOL 合作推广

### 9.3 稳定期（10000+ 用户）
- 微信搜一搜 SEO 优化
- 接入微信"AI 应用成长计划"获取官方流量
- 节日/节气主题营销（冬至饺子、端午粽子等）

---

## 十、页面设计简报（供 frontend-design 技能使用）

> 本节是给 `frontend-design` 技能的设计简报（brief），定义设计方向和约束。
> 具体的色彩 hex 值、字体选择、组件样式由 frontend-design 技能发挥。

### 10.1 产品调性与设计方向

- **产品主题**：AI 智能菜谱——“拍食材出菜谱” + 个性化饮食规划
- **目标用户**：25-40 岁上班族、健身人群、家庭主妇
- **核心交互**：拍照/输入食材 → AI 实时生成菜谱 → 查看步骤与营养
- **设计调性**：简约、高级、有质感。不是花哨的工具 App，而是贴近生活的智能厨房助手

### 10.2 设计原则（交给 frontend-design 技能发挥的方向）

以下是设计方向指引，不限定具体布局方式，由 frontend-design 技能根据产品特性自由发挥：

1. **简约至上**
   - 信息层次清晰，一眼看到核心操作入口
   - 留白克制但不空洞，避免信息过载
   - 不需要的花哨装饰一律去掉

2. **高级质感**
   - 色彩克制：主色 + 中性色为主，强调色用得少而精准
   - 字体有层次：标题有重量感，正文可读性好，辅助信息弱化
   - 阴影/边框/圆角细节统一，不突兑

3. **恰到好处的动效**
   - 页面切换有过渡感，不做多余弹跳
   - AI 生成过程有「正在思考」的仪式感（流式渲染 / 骨架屏 / 微动画）
   - 交互反馈即时但不夸张（按钮按压 / 卡片点击 / 列表滑动）

4. **符合使用场景**
   - 用户可能在厨房操作，页面元素要足够大、易点击
   - 烹饪步骤页要能单手滑动查看，步骤之间清晰分隔
   - 营养信息要一眼可读，不需要深入研究

5. **AI 产品特质**
   - 让用户感受到「AI 在为你服务」，不是冷冰冰的数据库查询
   - 生成结果要有「为你定制」的专属感
   - 空状态/加载状态也要有设计感，不能是粗糙的转圈

### 10.3 硬约束（必须遵守）

| 约束 | 说明 | 原因 |
|---|---|---|
| **禁止 Emoji** | 所有图标使用 SVG 图标或 CSS 绘制，不得使用 Unicode emoji | 已有项目统一策略，保证视觉一致性 |
| **禁止 Unicode 箭头** | 导航箭头用 CSS chevron 类（`.chevron-right`）绘制，不用 `>` `›` `→` 符号 | 已有项目统一策略 |
| **浅色主题** | 背景使用浅色系，白色卡片 + 柔和阴影 | 用户偏好，已有项目验证 |
| **SCSS 变量管理** | 所有颜色/间距/字号用 SCSS 变量（design tokens），不硬编码 | 便于主题调整与一致性维护 |
| **CSS 绘制简单图标** | 简单图标（搜索、箭头、对勾等）用 CSS 伪元素绘制，复杂图标用 SVG 文件 | 减少 HTTP 请求，保证清晰度 |

### 10.4 各页面功能需求（不限定布局方式）

> 以下定义每个页面需要完成什么任务，具体怎么布局由 frontend-design 技能决定。

**首页**
- 核心入口：拍照识菜谱（最突出，用户第一眼要看到）
- 次要入口：文字搜索菜谱
- 内容发现：今日推荐菜谱（让用户没拍照也能浏览）
- 分类浏览：家常菜/减脂餐/快手菜/儿童餐
- TabBar：首页 / 搜索 / 收藏 / 我的

**拍照识别页**
- 拍照/相册选择入口
- 识别过程状态反馈（不能是空白等待）
- 食材确认（用户可手动增删识别结果）
- 生成结果展示（流式渲染，有仪式感）

**菜谱详情页**
- 菜名 + 视觉主图（激发食欲）
- 关键信息：难度/烹饪时间（一眼可读）
- 过敏原警告（如有，必须醒目，不可遗漏）
- 食材清单 + 用量（方便备菜）
- 烹饪步骤（编号清晰，可勾选进度，方便边做边看）
- 营养成分（热量 + 三大营养素，可视化但不喧宾夺主）
- 操作栏：收藏 / 分享 / 换一个
- 免责声明（底部固定，不遮挡内容）

**搜索页**
- 搜索框（支持自然语言输入）
- 历史搜索 + 热门搜索（空状态时展示）
- 搜索结果（菜谱卡片列表）

**个人中心**
- 用户信息（头像/昵称/会员状态/剩余次数）
- 签到入口（每日签到送次数）
- 功能入口（收藏/历史/饮食日记/健康档案）
- 设置（偏好/隐私/关于）

### 10.5 交互要点

- **流式生成体验**：菜名先出现，步骤逐条渲染，配合打字机效果，让 AI 生成有仪式感
- **骨架屏**：所有异步加载页面用骨架屏占位，禁止全屏白屏
- **下拉刷新**：首页支持下拉刷新推荐菜谱
- **上拉加载**：菜谱列表无限滚动加载
- **分享卡片**：生成 1:1 精美菜谱卡片图，含菜名 + 头图 + 小程序码
- **过敏原提示**：菜谱中含过敏食材时，食材名标红 + 顶部警告横幅
- **手势操作**：菜谱卡片左滑删除（收藏列表），长按弹出操作菜单
- **烹饪模式**：步骤页可进入「烹饪模式」（大字 + 大按钮 + 自动保持屏幕常亮）

### 10.6 交付给 frontend-design 技能的检查清单

当使用 frontend-design 技能生成页面样式时，需确认：
- [ ] 无任何 Unicode emoji 字符
- [ ] 所有箭头使用 CSS chevron 或 SVG
- [ ] 使用 SCSS 变量定义 design tokens
- [ ] 浅色主题背景
- [ ] 整体风格简约、高级，有质感
- [ ] 动效克制但有质感（不过度弹跳/闪烁）
- [ ] 骨架屏覆盖所有异步加载场景
- [ ] TabBar 图标使用 PNG/SVG（不用 emoji）
- [ ] 过敏原警告有明确的视觉区分（红色系）
- [ ] 烹饪步骤可单手操作查看

---

## 十一、开发方式与工程规范

### 11.1 开发模式

```
开发模式：独立开发者 + 兼职投入
├── 前后端并行开发，优先联调核心链路
├── 采用「功能切片」模式，每个切片可独立测试
├── 每周一个可演示版本（Friday Demo）
└── 借助 AI 辅助编码提效
```

### 11.2 项目结构（与已有项目一致）

```
前端项目结构（参考 new-skill-boka / yaodema-frontend）
├── src/
│   ├── pages/           # 页面目录（按功能分模块）
│   │   ├── home/        # 首页
│   │   ├── camera/      # 拍照识别
│   │   ├── recipe/      # 菜谱详情
│   │   ├── search/      # 搜索
│   │   └── profile/     # 个人中心
│   ├── stores/          # Pinia 状态管理
│   │   ├── user.js      # 用户状态（token + userInfo）
│   │   └── recipe.js    # 菜谱状态（收藏/历史）
│   ├── utils/
│   │   ├── request.js   # HTTP 请求封装（条件编译 + token）
│   │   └── util.js      # 工具函数
│   ├── static/          # 静态资源（图标 PNG/SVG）
│   ├── App.vue          # 全局样式 + 生命周期
│   ├── main.js          # 入口（createSSRApp + Pinia）
│   ├── pages.json       # 页面路由 + TabBar 配置
│   └── manifest.json    # uni-app 应用配置
├── vite.config.js       # Vite 配置（proxy 代理 /api → localhost:3000）
└── package.json

后端项目结构（参考 boka-server）
├── src/
│   ├── models/          # Mongoose Schema
│   │   ├── User.js
│   │   ├── Recipe.js
│   │   └── ...
│   ├── routes/          # Express 路由
│   │   ├── auth.js      # /api/auth/*
│   │   ├── recipe.js    # /api/recipe/*
│   │   └── ...
│   ├── middleware/
│   │   ├── auth.js      # JWT 鉴权（auth / optionalAuth / adminOnly）
│   │   └── errorHandler.js  # 全局错误处理 + asyncHandler
│   ├── utils/           # 工具函数
│   ├── app.js           # Express 入口
│   └── scripts/
│       └── seed.js      # 数据初始化脚本
├── uploads/             # 上传文件目录
├── .env                 # 环境变量
└── package.json
```

### 11.3 前端请求封装模式（复用 boka 项目）

```javascript
// utils/request.js — 条件编译 + token 管理
let BASE_URL = ''
// #ifdef MP-WEIXIN
BASE_URL = 'https://your-server.com/api'  // 小程序直连后端
// #endif
// H5 通过 vite proxy 转发，BASE_URL 为空

const request = (options) => {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync('token')
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      success(res) {
        if (res.statusCode === 401) {
          uni.removeStorageSync('token')
          uni.reLaunch({ url: '/pages/login/login' })
          reject(new Error('未授权'))
          return
        }
        const data = res.data
        if (data && data.success === false) {
          reject(new Error(data.errMsg || '请求失败'))
          return
        }
        resolve(data)
      },
      fail: reject
    })
  })
}
```

### 11.4 后端中间件模式（复用 boka-server）

```javascript
// middleware/auth.js — JWT 鉴权（三种模式）
// auth:         必须登录，否则 401
// optionalAuth: 有 token 就解析，没有也放行
// adminOnly:    必须管理员

// middleware/errorHandler.js — 全局错误处理
// 自动处理 Mongoose ValidationError / 重复键 / CastError
// asyncHandler 包装器自动捕获 async 路由错误
```

### 11.5 代码规范

| 规范项 | 要求 |
|---|---|
| **代码风格** | 前端 ESLint + Prettier，后端 ESLint |
| **命名规范** | 变量 camelCase，组件 PascalCase，CSS 类 kebab-case |
| **注释规范** | 公共函数写 JSDoc，复杂逻辑写实现思路 |
| **Git 规范** | feat/fix/docs/refactor 前缀，每个功能一个分支 |
| **API 设计** | RESTful 风格，统一返回 `{ success, errMsg, data }` |
| **错误处理** | asyncHandler 自动捕获，errorHandler 统一处理 |
| **Model 设计** | `{ timestamps: true }` 自动管理时间，索引声明在 Schema 中 |

### 11.6 测试策略

| 测试类型 | 范围 | 工具 |
|---|---|---|
| **单元测试** | 工具函数、数据转换、hash 计算 | Jest / Vitest |
| **API 测试** | 核心接口（生成/搜索/收藏/用户）| Jest + Supertest |
| **前端组件测试** | 关键交互组件 | @vue/test-utils |
| **真机测试** | iOS + Android 各 1 台 | 微信开发者工具 + 真机预览 |
| **回归测试** | 每次发版前核心链路走查 | 手动测试清单 |

> MVP 阶段不追求高覆盖率，重点测试：食材 hash 计算、过敏原过滤、缓存命中逻辑、次数扣减。

### 11.7 CI/CD 流程

```
代码提交 → GitHub
    │
    ├── Push to dev → 自动部署到测试环境
    ├── Push to main → 自动部署到生产环境
    └── PR 合并前 → 自动跑 lint + 测试

部署方式：
├── 方案 A（云开发）：wx-cli 命令行上传云函数
└── 方案 B（自有服务器）：GitHub Actions → SSH 部署 → PM2 重启
```

### 11.8 数据埋点设计

| 事件名 | 触发时机 | 关键参数 |
|---|---|---|
| `recipe_generate` | AI 生成菜谱 |食材数量/是否命中缓存/生成耗时/模型名 |
| `recipe_view` | 查看菜谱详情 | recipe_id/source |
| `recipe_favorite` | 收藏菜谱 | recipe_id |
| `recipe_share` | 分享菜谱 | recipe_id/share_target |
| `search` | 搜索菜谱 | keyword/result_count |
| `image_recognize` | 拍照识别 | success/accuracy/耗时 |
| `pay_click` | 点击付费 | plan_type/current_count |
| `checkin` | 每日签到 | day_streak |

> 埋点工具：微信小程序自带 `wx.reportAnalytics` 或接入神策/友盟。

### 11.9 安全规范

| 安全项 | 措施 |
|---|---|
| **API 密钥** | 存储在后端环境变量，严禁前端硬编码；定期轮换 |
| **用户身份** | openid 校验 + JWT token，有效期 7 天 |
| **接口限流** | 单用户每分钟最多 5 次 AI 生成，全局 QPS 限制 |
| **图片上传** | 校验文件类型（jpg/png）+ 大小限制（500KB）+ 内容安全检测 |
| **NoSQL 注入** | 使用 Mongoose 类型转换，禁止直接拼接查询条件 |
| **敏感数据** | 手机号/健康信息加密存储（AES-256），传输全 HTTPS |
| **依赖安全** | 定期 `npm audit` 扫描漏洞 |

---

## 十二、总结

| 维度 | 评估 |
|---|---|
| 市场需求 | ★★★★★ 高频刚需，"不知道吃什么"是全民痛点 |
| 技术可行性 | ★★★★★ 大模型能力已成熟，独立开发者完全可驾驭 |
| 开发成本 | ★★★★☆ MVP 7-8 周（含测试 + 审核 buffer），初期投入 200-400 元/月 |
| 安全合规 | ★★★★☆ 已补充过敏原防护、隐私合规、内容安全三重保障 |
| 盈利潜力 | ★★★★☆ 1 万 DAU 预估月入 1.2 万（3% 转化率保守估算）|
| 竞争强度 | ★★★☆☆ 赛道有竞品但无头部产品，仍有差异化空间 |
| 综合推荐 | **★★★★★ 强烈推荐** |

> **本次优化要点回顾：**
> - P0：过敏原双重过滤 + 隐私合规 + 流式响应
> - P1：模糊缓存算法明确（Jaccard）+ 数据库索引 + MVP 砍支付
> - P2：监控告警 + 异步队列 + 留存策略 + 测试 CI/CD
> - 技术栈对齐：MySQL→MongoDB+Mongoose，与已有项目（boka-server）一致
> - 数据库重写：SQL 建表→Mongoose Schema，API 格式统一为 `{ success, errMsg, data }`
> - 第十章重写为设计简报：定义设计原则（简约/高级/有质感）+ 页面功能需求，不限定具体布局，交给 frontend-design 技能发挥
> - 第十一章补充实际工程模式：项目结构 + request.js 封装 + 中间件模式，可直接复用 boka 项目代码
