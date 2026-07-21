# AI 菜谱小程序端优化实施计划（剩余收尾阶段）

## Summary

本计划是「ai-recipe 项目 6 点优化需求」的收尾阶段。前期已完成全部后端工作（营养计算接口、食材营养库种子数据、wx-login 支持 nickName/avatarUrl、AI 提示词重写）和全部后台管理端工作（IngredientList.vue 食材库管理页面 + 路由 + 菜单 + API）。本阶段仅剩小程序端 5 个文件的修改 + 后端启动验证。

**用户决策（已在前期会话确认）**：
- 营养数据采用「实时计算覆盖显示」，不修改 DB
- 登录页头像/昵称授权为「选填，可跳过」

## Current State Analysis

### 已落地（无需改动）
- 后端：`nutritionCalc.js` / `seed-ingredients.js`(~190 条食材) / `Ingredient.js` 模型 / `recipe.js` 新增 `/calculate-nutrition` 接口 / `auth.js` wx-login 接受 nickName/avatarUrl / `fileDb.js` seedData 导入食材库 / `ai.js` buildRecipePrompt 重写含 healthConditionMap+cuisine/suitableFor 字段
- 后台：`IngredientList.vue` / `main.js` /ingredients 路由 / `App.vue` 菜单项 / `request.js` 4 个食材 CRUD API

### 待修改（5 个文件）
1. `ai-recipe-app/src/utils/request.js` — `wxLogin(code)` 签名过简，无 `calculateNutrition` API
2. `ai-recipe-app/src/stores/user.js` — `loginWithWx()` 不接受 profile 参数
3. `ai-recipe-app/src/pages/login/login.vue` — 仅"微信一键登录"按钮，无头像/昵称授权 UI
4. `ai-recipe-app/src/pages/profile/profile.vue` — 头像/昵称使用 `chooseAvatar`/`type="nickname"` 组件（违反"登录页授权"决策）
5. `ai-recipe-app/src/pages/recipe/detail.vue` — 营养进度条 width 硬编码 45%/30%/55%，未调用 `/calculate-nutrition`，无菜系/适宜人群展示
6. `ai-recipe-app/src/pages/camera/camera.vue` — 结果页 result-dish 不显示 cuisine 标签

## Proposed Changes

### 1. `ai-recipe-app/src/utils/request.js`
**Why**: wxLogin 需携带登录时授权的头像/昵称；详情页需调用营养计算接口。

**What**:
- 修改第 53 行 `wxLogin` 签名：
  ```js
  export const wxLogin = (code, profile = {}) => request({
    url: '/api/auth/wx-login',
    method: 'POST',
    data: { code, ...profile }
  })
  ```
- 在「菜谱相关」区块（第 64 行后）新增：
  ```js
  export const calculateNutrition = (data) => request({
    url: '/api/recipe/calculate-nutrition',
    method: 'POST',
    data
  })
  ```

### 2. `ai-recipe-app/src/stores/user.js`
**Why**: store 是 login.vue 与 request.js 之间的中间层，需透传 profile。

**What**:
- 修改第 21 行 `loginWithWx` 签名为 `loginWithWx = async (profile = {}) => {`
- 第 42 行 `res = await wxLogin(code)` 改为 `res = await wxLogin(code, profile)`
- 第 45 行 `res = await devLogin({ nickName: '微信用户' })` 改为 `res = await devLogin({ nickName: profile.nickName || '微信用户' })`（保留 dev 兜底也带昵称）
- return 对象无变化（loginWithWx 已对外暴露）

### 3. `ai-recipe-app/src/pages/login/login.vue`
**Why**: 用户决策"微信获取头像和昵称应在登录页一键登录时授权获取"。

**What**:
- **template**：在 `login__illustration` 与 `login__actions` 之间新增「可选头像/昵称」授权区块：
  ```html
  <view class="login__profile">
    <button class="login__avatar-btn" open-type="chooseAvatar" @chooseavatar="onChooseAvatar">
      <image v-if="avatarUrl" class="login__avatar-img" :src="avatarUrl" mode="aspectFill"></image>
      <view v-else class="login__avatar-placeholder">
        <text class="login__avatar-placeholder-text">选填</text>
      </view>
    </button>
    <input
      class="login__nickname-input"
      type="nickname"
      v-model="nickName"
      placeholder="点击授权昵称（选填）"
    />
  </view>
  ```
- **data**：新增 `nickName: ''`、`avatarUrl: ''`（chooseAvatar 返回的临时路径）、`uploadedAvatar: ''`（上传后服务器 URL）
- **methods**：
  - `onChooseAvatar(e)` — 保存 `e.detail.avatarUrl` 到 `this.avatarUrl`
  - `handleWxLogin()` — 改为先上传头像（若有），再调用 `loginWithWx({ nickName, avatarUrl: uploadedAvatar })`：
    ```js
    async handleWxLogin() {
      this.loading = true
      try {
        let profile = {}
        if (this.nickName) profile.nickName = this.nickName
        if (this.avatarUrl) {
          try {
            const upRes = await uploadFile(this.avatarUrl)
            profile.avatarUrl = upRes.data?.url || ''
          } catch (e) {
            console.warn('头像上传失败，跳过头像:', e.message)
          }
        }
        await this.userStore.loginWithWx(profile)
        uni.switchTab({ url: '/pages/home/home' })
      } catch (err) {
        uni.showToast({ title: '登录失败：' + err.message, icon: 'none' })
      } finally {
        this.loading = false
      }
    }
    ```
- **import**：从 `../../utils/request` 引入 `uploadFile`
- **移除**：`handleDevLogin` 方法（项目约束：登录页只保留微信一键登录）
- **style**：新增 `.login__profile` / `.login__avatar-btn` / `.login__avatar-img` / `.login__avatar-placeholder` / `.login__nickname-input` 样式，沿用 var(--color-*) 设计令牌

### 4. `ai-recipe-app/src/pages/profile/profile.vue`
**Why**: 头像/昵称已前移到登录页授权，"我的"页面应改为只读展示。

**What**:
- **template**：用户卡片区域整体替换：
  ```html
  <view v-else class="user-card">
    <!-- 头像：只读展示 -->
    <view class="user-card__avatar-wrap">
      <image
        v-if="userStore.userInfo?.avatarUrl"
        class="user-card__avatar-img"
        :src="userStore.userInfo.avatarUrl"
        mode="aspectFill"
      ></image>
      <view v-else class="user-card__avatar" :style="{ background: 'var(--color-primary)' }">
        <text class="user-card__avatar-text">{{ userStore.userInfo?.nickName?.charAt(0) || 'U' }}</text>
      </view>
    </view>
    <!-- 昵称：只读展示 -->
    <view class="user-card__info">
      <text class="user-card__name">{{ userStore.userInfo?.nickName || '微信用户' }}</text>
      <view class="user-card__tags">...</view>
    </view>
  </view>
  ```
- **data**：移除 `nickName: ''`
- **methods**：移除 `onChooseAvatar`、`onNicknameInput`
- **onShow**：移除 `this.nickName = ...` 初始化
- **style**：移除 `&__name-input` / `&__avatar-btn` 样式，保留 `&__name` / `&__avatar-img`

### 5. `ai-recipe-app/src/pages/recipe/detail.vue`
**Why**: 营养数值不合理（硬编码进度条）+ 后端已就绪计算接口 + AI 提示词已新增 cuisine/suitableFor 字段需展示。

**What**:
- **import**：从 `../../utils/request` 新增 `calculateNutrition`
- **data**：新增 `nutritionMap: {}`（key 为 dishIndex，value 为后端返回的 nutrition 对象）
- **computed** 新增：
  - `displayNutrition` — 优先返回 `nutritionMap[activeDishIndex]`，回退到 `currentDish.nutrition`：
    ```js
    displayNutrition() {
      const calc = this.nutritionMap[this.activeDishIndex]
      if (calc && calc.calories > 0) return calc
      return this.currentDish?.nutrition || {}
    }
    ```
  - `nutritionRatios` — 按 P×4 + F×9 + C×4 计算占比（用于进度条 width）：
    ```js
    nutritionRatios() {
      const n = this.displayNutrition
      const p = Number(n.protein) || 0
      const f = Number(n.fat) || 0
      const c = Number(n.carbs) || 0
      const total = p * 4 + f * 9 + c * 4
      if (total <= 0) return { protein: 0, fat: 0, carbs: 0 }
      return {
        protein: Math.round(p * 4 / total * 100),
        fat: Math.round(f * 9 / total * 100),
        carbs: Math.round(c * 4 / total * 100)
      }
    }
    ```
  - `recipeCuisine` — 返回 `recipe.content.cuisine || ''`（菜系）
  - `recipeSuitableFor` — 返回 `recipe.content.suitableFor || []`（适宜人群数组）
- **template** 修改：
  - 头图区下方（dish-tabs 之前）新增「菜系 + 适宜人群」标签条：
    ```html
    <view class="dish-tags" v-if="recipeCuisine || recipeSuitableFor.length">
      <view class="dish-tags__item dish-tags__item--cuisine" v-if="recipeCuisine">
        <text class="dish-tags__text">{{ recipeCuisine }}系</text>
      </view>
      <view class="dish-tags__item" v-for="(s, i) in recipeSuitableFor" :key="i">
        <text class="dish-tags__text">{{ s }}</text>
      </view>
    </view>
    ```
  - 营养成分区所有 `currentDish.nutrition?.xxx` 替换为 `displayNutrition.xxx`
  - 进度条 width 由硬编码改为 `:style="{ width: nutritionRatios.protein + '%' }"` 等
- **methods** 新增 `fetchNutrition()`：
  ```js
  async fetchNutrition() {
    try {
      const dishes = this.recipe.content.dishes.map(d => ({
        ingredients: (d.ingredients || []).map(i => ({ name: i.name, amount: i.amount }))
      }))
      const res = await calculateNutrition({ dishes })
      const map = {}
      ;(res.data?.dishes || []).forEach((r, i) => { map[i] = r.nutrition })
      this.nutritionMap = map
    } catch (e) {
      console.warn('营养计算失败，使用 AI 估算值:', e.message)
    }
  }
  ```
- **fetchDetail**：在 `this.recipe = res.data` 后调用 `this.fetchNutrition()`
- **style**：新增 `.dish-tags` / `.dish-tags__item` / `.dish-tags__item--cuisine` 样式（pill 形态，菜系用 primary 色，适宜人群用 accent 色）

### 6. `ai-recipe-app/src/pages/camera/camera.vue`
**Why**: AI 已返回 cuisine 字段，结果页应展示给用户作为菜谱风格标识。

**What**:
- **template**：在 `result-dish__body` 内、`result-dish__name` 之后、`result-dish__meta` 之前新增：
  ```html
  <view class="result-dish__cuisine" v-if="dish.cuisine">
    <text class="result-dish__cuisine-text">{{ dish.cuisine }}系</text>
  </view>
  ```
- **style**：新增 `.result-dish__cuisine`（小 pill 标签）样式：
  ```scss
  &__cuisine {
    align-self: flex-start;
    padding: 4rpx 16rpx;
    background: var(--color-primary-soft);
    border-radius: var(--radius-full);
    margin-top: 4rpx;

    &-text {
      font-size: 20rpx;
      color: var(--color-primary);
      font-weight: var(--weight-medium);
    }
  }
  ```

## Verification Steps

1. **启动后端**：`cd ai-recipe/ai-recipe-server && npm run dev`，观察日志输出 `[FileDB] 导入食材营养库: XXX 条`，确认种子数据导入成功
2. **接口冒烟**：
   - `curl -X POST http://localhost:3000/api/recipe/calculate-nutrition -H "Content-Type: application/json" -d '{"ingredients":[{"name":"番茄","amount":"200g"},{"name":"鸡蛋","amount":"2个"}]}'` — 应返回含 calories/protein/fat/carbs 的对象
   - 后台访问 `http://localhost:5173/ingredients` 查看食材库管理页是否正常显示
3. **小程序端**（在微信开发者工具中）：
   - 登录页：点击头像按钮应弹出微信头像选择器；昵称输入框应弹出微信昵称授权；点击「微信一键登录」后跳转首页；点击登录按钮直接跳过授权也能成功
   - 「我的」页面：头像/昵称应为只读展示（无任何按钮/input 边框）
   - 菜谱详情页：营养数值应基于食材库实时计算；进度条宽度按 P/F/C 热量占比动态变化；菜系/适宜人群标签条显示在 dish-tabs 上方
   - 拍照识别结果页：每道菜名下方应有「XX系」小标签（如菜谱含 cuisine 字段）

## Assumptions & Decisions

- 头像上传沿用现有 `/api/upload/general` 接口（已在 `uploadFile` 函数中封装），返回 `{ success, data: { url } }` 结构
- `uploadFile` 失败时不阻塞登录流程，仅警告并跳过头像（保证用户体验）
- 营养计算接口失败时降级使用 AI 估算的原 nutrition 字段，不阻塞详情页加载
- 营养计算请求在 fetchDetail 完成后异步发起，不阻塞页面渲染（先显示 AI 估算值，再覆盖为计算值）
- 适宜人群 `suitableFor` 字段在 AI 提示词中已要求为数组格式（如 `["减脂人群","高蛋白需求"]`）
- 后端 `/calculate-nutrition` 接口已就绪，支持 `{ dishes: [{ingredients:[{name, amount}]}] }` 入参格式
- 微信小程序 `open-type="chooseAvatar"` 返回的是临时文件路径，必须通过 `uni.uploadFile` 上传到服务器后才能持久化（已在 `uploadFile` 中封装）
- 登录页 `handleDevLogin` 方法移除是项目硬约束（"登录页只保留微信一键登录按钮"），即便选填授权也不引入"体验登录"