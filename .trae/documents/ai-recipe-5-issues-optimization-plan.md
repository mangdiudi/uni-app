# AI 菜谱小程序 - 5 个问题优化方案

## 问题概览

| # | 问题 | 影响范围 |
|---|------|----------|
| 1 | 识别食材后生成的菜谱只有 2 条，希望至少 3 条 | 后端 ai.js、recipe.js |
| 2 | 详情页切换菜谱时，头部菜名和内容没改变 | 小程序 detail.vue |
| 3 | 健康档案应在生成菜谱前填写，菜谱应根据健康档案生成 | 小程序 camera.vue、health-profile.vue；后端 ai.js、recipe.js |
| 4 | 菜谱详情的"食材"和"烹饪步骤"展示过于简单不专业 | 小程序 detail.vue |
| 5 | 其他问题 | 多处 |

---

## Issue 1：菜谱数量至少 3 条

### 根因
- `ai-recipe-server/src/utils/ai.js` 第 91 行提示词已要求"推荐 3 道菜谱"
- **但兜底函数 `generateFallbackRecipe`（第 366-457 行）在 `ingredients.length < 3` 时只生成 2 道菜**，第 3 道凉拌菜仅在 `ingredients.length >= 3` 时才追加
- AI 模型偶尔不严格遵守 3 道要求，可能返回 2 道；后端无校验

### 修复方案
1. **改写 `generateFallbackRecipe`**：始终生成 3 道菜
   - 食材 < 3 种时，第 3 道改为"蛋花汤"或"简易炒饭"等通用菜式（使用主食材+蛋/米饭基础辅料）
   - 食材 ≥ 3 种时保留原凉拌菜逻辑
2. **强化 AI 提示词**：在输出要求中加粗强调"**必须返回恰好 3 道菜**"，并在 JSON 结构示例前加一行"⚠️ dishes 数组长度必须 === 3"
3. **后端兜底校验**：`ai-recipe-server/src/routes/recipe.js` 第 95-103 行调用 AI 后，若 `aiResult.result.dishes.length < 3`，自动补充兜底菜到 3 道（避免 AI 偶发返回不足）

---

## Issue 2：详情页切换菜谱头部不变

### 根因（精确定位）
`ai-recipe-app/src/pages/recipe/detail.vue`：
- **第 32-46 行头图区**：菜名、烹饪时间、难度、热量均绑定 `firstDish` 而非 `currentDish`
  ```html
  <text class="detail__hero-name">{{ firstDish?.name || "未知菜谱" }}</text>
  <text class="detail__hero-meta-item">{{ firstDish?.cookTime || 0 }} 分钟</text>
  ...
  ```
- **第 306-315 行 `recipeCuisine` / `recipeSuitableFor`**：使用 `this.recipe?.content?.cuisine` 和 `this.recipe?.content?.suitableFor`（这是整个菜谱包的字段，而 AI 实际把 cuisine/suitableFor 放在每道 dish 内部）

### 修复方案
1. 头图区 4 处 `firstDish` → `currentDish`（菜名、时间、难度、热量）
2. `recipeCuisine` 改为 `this.currentDish?.cuisine || ""`
3. `recipeSuitableFor` 改为读 `this.currentDish?.suitableFor`
4. `onShareAppMessage` 中的 `firstDish?.name` 也改为 `currentDish?.name`（分享当前查看的菜）

---

## Issue 3：健康档案流程优化

### 现状
- **后端已就绪**：`recipe.js` 第 56-65 行 `/generate` 路由已自动从 UserProfile 读取 `allergies`、`healthConditions`、`dietaryRestrictions` 并传给 AI（`ai.js` 第 89-110 行已使用 `healthConditionMap` 8 种健康约束映射）
- **小程序前端缺失**：
  - `health-profile.vue` 只采集了身高/体重/年龄/性别/目标/过敏原，**没有采集 `healthConditions`**（高血压/糖尿病/高血脂/痛风/孕期/儿童 等）
  - `targetGoal`（减脂/增肌/维持）未自动映射到 `healthConditions`，导致 AI 收不到健康约束
  - `camera.vue` 生成菜谱前不检查健康档案是否已填写

### 修复方案

#### 3.1 增强 `health-profile.vue`
- 新增"健康状况"区块（多选 chip）：高血压、糖尿病、高血脂、痛风、减脂、增肌、孕期、儿童
- 保存时同步写入 `healthConditions` 字段（后端 `PUT /api/user/health-profile` 已支持）
- 若用户选择"减脂"目标，自动勾选"减脂"健康状况；选"增肌"自动勾选"增肌"（双向联动）

#### 3.2 `camera.vue` 生成前引导
- 在 `generateRecipe()` 方法开头：
  1. 调用 `getHealthProfile()` 获取档案
  2. 若档案"未完善"（判定标准：`height/weight/age` 全为空 AND `allergies` 为空 AND `healthConditions` 为空），弹出 `uni.showModal` 询问"是否先填写健康档案？菜谱将根据您的健康状况个性化定制"
  3. 用户选"去填写"→ `uni.navigateTo` 到 health-profile 页；选"跳过"→ 继续生成
  4. 已填写则直接生成，并在结果页顶部显示"✅ 已根据你的健康档案定制"徽章（若有 healthConditions 或 allergies）
- 用 `uni.setStorageSync('healthProfileChecked', true)` 记忆用户选择，避免每次都弹窗（首次提示后不再强制）

#### 3.3 结果页徽章
- `camera.vue` result 步骤新增"健康定制"徽章（当 `healthConditions.length > 0 || allergies.length > 0` 时显示）

---

## Issue 4：食材和步骤展示专业化

### 现状（detail.vue 第 98-135 行）
```html
<!-- 食材：只有名称 + 用量 -->
<view class="ingredient-item">
  <text class="ingredient-item__name">{{ ing.name }}</text>
  <text class="ingredient-item__amount">{{ ing.amount }}</text>
</view>
<!-- 步骤：只有编号 + 文本 -->
<view class="step-item">
  <view class="step-item__num">{{ index + 1 }}</view>
  <text class="step-item__text">{{ step }}</text>
</view>
```

### 修复方案

#### 4.1 食材清单增强
- **按主料/辅料分组**：自动识别辅料（盐/糖/油/酱油/醋/淀粉/料酒/生抽/老抽/蚝油/香油/蒜末/姜片/葱花/清水/胡椒粉/花椒/八角 等关键词），其余归主料
- **每组带标题**：`🥩 主料` / `🧂 调料`
- **每项左侧加 emoji 图标**（复用 camera.vue `getTagEmoji` 函数，提到 utils 共享）
- **右侧用量加底色徽章**：背景 `var(--color-primary-soft)`，圆角

#### 4.2 烹饪步骤增强
- 解析每步文本，提取 3 类标签（用正则）：
  - **火候**：大火/中火/小火/微火 → 彩色标签（红/橙/绿/灰）
  - **时间**：\d+ 分钟/\d+ 秒 → 时间标签（带 ⏱ 图标）
  - **状态**：至.*?[，。]?（如"至金黄"、"至断生"、"至浓稠"）→ 状态徽章
- 步骤展示结构调整：
  ```
  [大号编号圆]  [🔥大火]  [⏱2分钟]
  完整步骤文本
  └ 状态：至出汁软烂
  ```
- 编号圆改为金色渐变 + 阴影，更精致
- 步骤之间用虚线连接（时间轴效果）

#### 4.3 共享工具函数
- 新建 `ai-recipe-app/src/utils/recipe-helpers.js`，导出：
  - `getIngredientEmoji(name)` - 食材 emoji
  - `isAuxiliaryIngredient(name)` - 判断是否辅料
  - `groupIngredients(ingredients)` - 分组返回 `{ main: [], auxiliary: [] }`
  - `parseStepTags(stepText)` - 解析返回 `{ heat, time, status }`

---

## Issue 5：其他问题检查

### 已发现并修复的问题
1. **缓存命中无提示**：`camera.vue` 生成结果时不显示"缓存命中"，用户不知道是否新鲜生成
   - 修复：result 步骤顶部加"✨ AI 新鲜生成"或"⚡ 秒出（缓存命中）"徽章（基于 `res.data.cacheHit`）
2. **detail.vue 切换菜谱时营养计算不刷新**：`fetchNutrition` 只在 `fetchDetail` 时调用一次（计算所有菜品），切换时 `displayNutrition` 通过 `nutritionMap[activeDishIndex]` 切换，逻辑正确——但若 fetchNutrition 失败，切换后无降级提示
   - 修复：fetchNutrition 失败时给 `nutritionMap` 设置默认空对象，避免显示 0
3. **detail.vue 切换菜谱滚动位置不变**：用户切到第 2 道菜时，页面仍停留在底部营养成分位置，体验差
   - 修复：`activeDishIndex` watch 时 `uni.pageScrollTo({ scrollTop: 0, duration: 300 })`
4. **camera.vue 生成失败后无重试**：直接 toast 失败，用户需重新点
   - 修复：失败时保留 `step = 'confirm'`，用户可重试（当前已是这样，但 toast 文案需优化，加入"请重试"提示）
5. **health-profile.vue 保存后 store 未更新**：保存健康档案后 `allergies` 写入本地 storage，但 user store 无感知
   - 修复：保存成功后调用 `userStore.refreshUserInfo()`，并将 allergies 同步到 store（或保持 storage 方案，detail.vue 已从 storage 读取，OK）
6. **profile.vue 健康档案入口 hint 只显示过敏原数量**：未反映"已完善"状态
   - 修复：hint 改为显示"已完善"或"未设置"（基于 height/weight/age 是否有值）

### 不修改的项
- 后端营养计算接口（已正常工作）
- 食材营养库管理（已正常工作）
- 登录流程（已正常工作）

---

## 实施顺序

1. **Issue 2**（最简单，纯前端 bug 修复，立即见效）
2. **Issue 1**（后端 ai.js + recipe.js，确保生成 3 道菜）
3. **Issue 4**（前端 detail.vue + 新建 utils，UI 增强）
4. **Issue 3**（前端 camera.vue + health-profile.vue + profile.vue，流程优化）
5. **Issue 5**（多处小修复）

---

## 涉及文件清单

### 后端（ai-recipe-server）
- `src/utils/ai.js` - 修改 `generateFallbackRecipe`、强化提示词
- `src/routes/recipe.js` - 添加 dishes 数量兜底校验

### 小程序（ai-recipe-app）
- `src/pages/recipe/detail.vue` - 修复切换 bug + 食材/步骤 UI 增强 + 滚动重置
- `src/pages/camera/camera.vue` - 健康档案引导 + 缓存/健康徽章
- `src/pages/profile/health-profile.vue` - 新增健康状况选择
- `src/pages/profile/profile.vue` - 健康档案入口 hint 优化
- `src/utils/recipe-helpers.js` - **新建**：食材分组、