# 约起来 - 社交预约小程序

一款融合社交预约与商家服务的综合性预约平台微信小程序。

## 项目功能

### MVP核心功能

**用户端：**
- 首页展示约好友/约商家入口
- 约好友流程（选择活动→填写详情→选择好友→预约成功）
- 约商家流程（选择类型→商家列表→预约下单→待确认）
- 个人中心
- 我的预约列表
- 消息通知中心

**商家端：**
- 管理首页（今日预约统计）
- 预约列表（支持筛选）
- 预约确认/拒绝操作

## 项目结构

```
appointmentPass/
├── app.js                    # 小程序入口
├── app.json                  # 全局配置
├── app.wxss                  # 全局样式
├── project.config.json       # 项目配置
├── sitemap.json              # 站点地图
├── images/                   # 图片资源
├── utils/                    # 工具函数
│   ├── util.js               # 通用工具
│   └── mock.js               # 模拟数据
├── pages/
│   ├── splash/               # 启动页
│   ├── index/                # 首页
│   ├── login/                # 登录页
│   ├── profile/              # 个人中心
│   ├── friend/               # 约好友流程
│   │   ├── select-activity/  # 选择活动类型
│   │   ├── fill-details/     # 填写活动详情
│   │   ├── select-friends/   # 选择好友
│   │   └── booking-success/  # 预约成功
│   ├── merchant/             # 约商家流程
│   │   ├── select-type/      # 选择商家类型
│   │   ├── merchant-list/    # 商家列表
│   │   ├── booking-form/     # 预约下单
│   │   └── booking-pending/  # 待确认状态
│   ├── merchant-manage/      # 商家管理端
│   │   ├── manage-home/      # 管理首页
│   │   ├── booking-list/     # 预约列表
│   │   └── booking-confirm/  # 预约确认
│   ├── booking/              # 预约相关
│   │   └── my-bookings/      # 我的预约
│   └── messages/             # 消息相关
│       └── message-center/   # 消息中心
```

## 设计风格

### 色彩体系
- 主色调：#5B7FFF（蓝紫色）
- 辅助色：#FF7043（暖橙色）
- 成功色：#00B894（绿色）
- 警告色：#FDCB6E（黄色）

### 设计特点
- 现代简约 + 温暖社交感
- 圆角卡片式设计
- 渐变按钮和背景
- 流畅的动画效果
- 符合微信小程序设计规范

## 开发说明

### 环境要求
- 微信开发者工具
- Node.js（可选，用于构建工具）

### 运行步骤

1. 使用微信开发者工具打开项目
2. 导入 `appointmentPass` 目录
3. 配置 AppID（或使用测试号）
4. 准备图片资源（参考 `images/README.md`）
5. 编译运行

### 图标资源

由于微信小程序不支持自定义字体图标，需要：
1. 从 iconfont.cn 下载所需图标
2. 导出为 PNG 格式
3. 放入 `images/` 目录

详细说明请查看 `images/README.md`

## 待办事项

- [ ] 替换所有图标为实际图片
- [ ] 对接真实后端API
- [ ] 实现微信登录功能
- [ ] 实现微信支付功能
- [ ] 添加地图选点功能
- [ ] 优化动画效果
- [ ] 添加数据统计图表
- [ ] 实现商家入驻流程

## 许可证

MIT License
