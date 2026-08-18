<script>
export default {
  onLaunch() {
    console.log("AI Recipe App launched");
  },
  onShow() {
    const token = uni.getStorageSync("token");
    if (token) {
      // 已登录，可以刷新用户信息
    }
  },
};
</script>

<style lang="scss">
/* ============================================
   厨意AI - Design System v2
   设计方向：Gourmet Golden Kitchen
   灵感：高端美食杂志 × 暖色调金色调色板
   主色：金色（温润、食欲感、高级感）
   强调：暖棕（沉稳、大地色系）
   ============================================ */

/* ---------- Design Tokens ---------- */
/* 注意：微信小程序不支持 :root 选择器，必须使用 page 选择器定义 CSS 变量 */
page {
  /* 色彩系统 - 暖白基底（略加深，与白色卡片形成明显层次） */
  --color-base: #f4f2ec;
  --color-surface: #ffffff;
  --color-surface-alt: #f5f3ee;
  --color-ink: #2d2d2d;
  --color-ink-soft: #555550;
  --color-muted: #6b6a65;
  --color-border: #d8d4c8;
  --color-border-soft: #e0dcd1;

  /* 主色调：金色 */
  --color-primary: #d4af37;
  --color-primary-light: #e8c84e;
  --color-primary-dark: #b8961e;
  --color-primary-soft: #fbf6e3;
  --color-primary-bg: #fdf9ec;

  /* 强调色：暖棕 */
  --color-accent: #b8732e;
  --color-accent-light: #d4924a;
  --color-accent-soft: #fbf3e8;

  /* 橄榄绿（元数据用） */
  --color-olive: #8a9a5b;

  /* 印章红（朱砂）- 签名元素专用 */
  --color-seal: #c0392b;
  --color-seal-dark: #a93226;

  /* 功能色 */
  --color-danger: #c44a3d;
  --color-danger-soft: #fdf0ee;
  --color-success: #8a9a5b;

  /* 字体族 */
  /* 展示字体：中文宋体（衬线），用于菜名/标题，营造杂志编辑感 */
  --font-display: "Songti SC", "Noto Serif SC", "STSong", "SimSun", serif;
  /* 数字字体：紧凑无衬线，用于计时器/卡路里/序号 */
  --font-num: "DIN Alternate", "Bahnschrift", "Helvetica Neue", Arial, sans-serif;

  /* 字号 */
  --font-xs: 22rpx;
  --font-sm: 26rpx;
  --font-base: 28rpx;
  --font-md: 32rpx;
  --font-lg: 36rpx;
  --font-xl: 44rpx;
  --font-2xl: 56rpx;
  --font-3xl: 72rpx;

  /* 字重 */
  --weight-regular: 400;
  --weight-medium: 500;
  --weight-semibold: 600;
  --weight-bold: 700;

  /* 间距 */
  --space-xs: 8rpx;
  --space-sm: 16rpx;
  --space-md: 24rpx;
  --space-lg: 32rpx;
  --space-xl: 48rpx;
  --space-2xl: 64rpx;

  /* 圆角 */
  --radius-sm: 12rpx;
  --radius-md: 20rpx;
  --radius-lg: 28rpx;
  --radius-xl: 40rpx;
  --radius-full: 999rpx;

  /* 阴影 - 更有层次 */
  --shadow-sm: 0 2rpx 12rpx rgba(26, 26, 23, 0.06);
  --shadow-md: 0 6rpx 28rpx rgba(26, 26, 23, 0.09);
  --shadow-lg: 0 12rpx 40rpx rgba(26, 26, 23, 0.12);
  --shadow-primary: 0 8rpx 32rpx rgba(212, 175, 55, 0.22);
  --shadow-accent: 0 8rpx 32rpx rgba(184, 115, 46, 0.18);

  /* 渐变 */
  --gradient-primary: linear-gradient(135deg, #d4af37 0%, #e8c84e 100%);
  --gradient-accent: linear-gradient(135deg, #b8732e 0%, #d4924a 100%);
  --gradient-surface: linear-gradient(180deg, #ffffff 0%, #fafaf7 100%);
  --gradient-dark: linear-gradient(135deg, #2d2d2d 0%, #3d3520 100%);
  --gradient-warm: linear-gradient(135deg, #b8961e 0%, #d4af37 100%);

  /* ---------- 全局重置 ---------- */
  background-color: var(--color-base);
  color: var(--color-ink);
  font-size: var(--font-base);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC",
    "Helvetica Neue", "Microsoft YaHei", sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

view,
text,
scroll-view,
swiper,
swiper-item {
  box-sizing: border-box;
}

/* ---------- 通用工具类 ---------- */

/* 骨架屏 */
.skeleton {
  background: linear-gradient(
    90deg,
    var(--color-surface-alt) 25%,
    var(--color-border-soft) 50%,
    var(--color-surface-alt) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* 右箭头 */
.chevron-right {
  display: inline-block;
  width: 14rpx;
  height: 14rpx;
  border-top: 3rpx solid var(--color-muted);
  border-right: 3rpx solid var(--color-muted);
  transform: rotate(45deg);
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.chevron-right--light {
  border-color: rgba(255, 255, 255, 0.5);
  width: 16rpx;
  height: 16rpx;
}

/* 下箭头（折叠展开） */
.chevron-down {
  display: inline-block;
  width: 14rpx;
  height: 14rpx;
  border-bottom: 3rpx solid var(--color-muted);
  border-right: 3rpx solid var(--color-muted);
  transform: rotate(45deg);
  flex-shrink: 0;
}

/* 卡片基础 */
.card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  border: 1rpx solid var(--color-border-soft);
}

/* 分区标题 */
.section-eyebrow {
  font-size: var(--font-xs);
  font-weight: var(--weight-semibold);
  color: var(--color-accent);
  letter-spacing: 6rpx;
  text-transform: uppercase;
}

.section-title {
  font-size: var(--font-lg);
  font-weight: var(--weight-bold);
  color: var(--color-ink);
  letter-spacing: 2rpx;
}

/* 字体工具类 */
.font-display {
  font-family: var(--font-display);
}

.font-num {
  font-family: var(--font-num);
}

/* ---------- 印章（签名元素） ---------- */
/* 朱砂方印，竖排「厨意」二字，纯 CSS 实现，零图片成本 */
.seal {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56rpx;
  height: 56rpx;
  border: 3rpx solid var(--color-seal);
  border-radius: 10rpx;
  position: relative;
  transform: rotate(-4deg);
  flex-shrink: 0;
  box-sizing: border-box;
}

.seal::after {
  content: "";
  position: absolute;
  top: 3rpx;
  left: 3rpx;
  right: 3rpx;
  bottom: 3rpx;
  border: 1rpx solid var(--color-seal);
  border-radius: 6rpx;
  opacity: 0.45;
}

.seal__text {
  font-family: var(--font-display);
  font-size: 22rpx;
  font-weight: 700;
  color: var(--color-seal);
  writing-mode: vertical-rl;
  letter-spacing: 2rpx;
  line-height: 1;
}

/* 尺寸变体 */
.seal--sm {
  width: 44rpx;
  height: 44rpx;
  border-width: 2rpx;
}

.seal--sm .seal__text {
  font-size: 17rpx;
}

.seal--lg {
  width: 88rpx;
  height: 88rpx;
  border-width: 4rpx;
}

.seal--lg .seal__text {
  font-size: 34rpx;
  letter-spacing: 4rpx;
}

.seal--xl {
  width: 120rpx;
  height: 120rpx;
  border-width: 5rpx;
}

.seal--xl .seal__text {
  font-size: 46rpx;
  letter-spacing: 6rpx;
}

/* 金色变体：用于深色背景（开屏/登录/详情页头图） */
.seal--gold {
  border-color: rgba(232, 200, 78, 0.85);
}

.seal--gold::after {
  border-color: rgba(232, 200, 78, 0.85);
}

.seal--gold .seal__text {
  color: #e8c84e;
}

/* 编辑式金色短横线装饰（排版卡片签名细节） */
.gold-rule {
  width: 40rpx;
  height: 4rpx;
  background: var(--color-primary);
  border-radius: 2rpx;
}

/* ---------- 动画系统 ---------- */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(24rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.92);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes sealIn {
  from {
    opacity: 0;
    transform: scale(0.6) rotate(-14deg);
  }
  to {
    opacity: 1;
    transform: scale(1) rotate(-6deg);
  }
}

@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(40rpx);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

@keyframes breathe {
  0%,
  100% {
    transform: scale(1);
    box-shadow: var(--shadow-primary);
  }
  50% {
    transform: scale(1.012);
    box-shadow: 0 12rpx 40rpx rgba(212, 175, 55, 0.22);
  }
}

@keyframes float {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8rpx);
  }
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

@keyframes dotBounce {
  0%,
  80%,
  100% {
    opacity: 0.2;
    transform: scale(0.7);
  }
  40% {
    opacity: 1;
    transform: scale(1);
  }
}

/* 动画工具类 */
.animate-fade-in-up {
  animation: fadeInUp 0.5s ease-out forwards;
}

.animate-fade-in {
  animation: fadeIn 0.4s ease-out forwards;
}

.animate-scale-in {
  animation: scaleIn 0.4s ease-out forwards;
}

.animate-breathe {
  animation: breathe 3.5s ease-in-out infinite;
}

.animate-float {
  animation: float 3s ease-in-out infinite;
}

/* 交错延迟工具类 */
.delay-1 {
  animation-delay: 0.08s;
}
.delay-2 {
  animation-delay: 0.16s;
}
.delay-3 {
  animation-delay: 0.24s;
}
.delay-4 {
  animation-delay: 0.32s;
}
.delay-5 {
  animation-delay: 0.4s;
}

/* 触摸反馈 */
.tap-scale {
  transition: transform 0.15s ease;
}

.tap-scale:active {
  transform: scale(0.96);
}

/* 安全区域 */
.safe-bottom {
  padding-bottom: env(safe-area-inset-bottom);
}

/* 滚动隐藏滚动条 */
::-webkit-scrollbar {
  display: none;
}
</style>
