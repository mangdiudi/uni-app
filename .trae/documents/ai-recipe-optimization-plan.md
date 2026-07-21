# 智味 AI 菜谱项目三端优化方案

## Context（背景）

当前项目分三端：`ai-recipe-app`（小程序）、`ai-recipe-server`（Express 后端）、`ai-recipe-admin`（Element Plus 后台）。用户反馈 6 类问题：

1. **登录授权位置错位**：头像/昵称授权目前在「我的」页面，应前移到登录页一键登录时完成
2. **菜谱生成提示词不够专业**：现有 prompt 存在数量矛盾（标题写 3 道菜、原则写 2 道菜）、营养估算粗糙、步骤描述笼统
3. **菜谱详情页需要联动优化**：提示词升级后页面展现需匹配
4. **营养数值不符合逻辑**：AI 估算的 calories/protein/fat/carbs 偏离真实值，需基于食材库实时计算
5. **缺少食材营养库**：需整理网络营养数据落库，后台提供增删改查
6. **其他可优化点**：nutrition 进度条硬编码宽度、profile 页冗余授权逻辑等

目标：让登录流程更顺、菜谱更专业可信、营养数据有据可查、后台可维护食材库。

## 关键决策（已与用户确认）

- **营养数据存储**：采用「实时计算覆盖显示」。详情页加载时调用新接口计算，不修改 DB 已存数据。新老菜谱均受益，食材库更新后自动反映。
- **登录授权**：头像/昵称为「选填」。用户不填也可直接登录，后端用默认头像 + 「微信用户」兜底。

---

## 实施方案

### 一、登录页授权前移（小程序 + 后端）

**后端 `ai-recipe-server/src/routes/auth.js`**
- `POST /api/auth/wx-login` 接收可选 `nickName`、`avatarUrl` 参数
- 新建用户时若提供了 nickName/avatarUrl 则写入；已存在用户若传了新值也更新（避免覆盖空值）
- `POST /api/auth/dev-login` 同步支持

**小程序 `ai-recipe-app/src/pages/login/login.vue`**
- 在「微信一键登录」按钮上方新增：
  - `<button open-type="chooseAvatar" @chooseavatar="onChooseAvatar">` 头像选择按钮（圆形预览）
  - `<input type="nickname" v-model="nickName">` 昵称输入框
- 两个控件均为选填，用户可直接点登录跳过
- 登录时把 `nickName`、`avatarUrl`（chooseAvatar 返回的临时路径需先上传到服务器）传给 `wxLogin`
- 参考 `ai-recipe-app/src/pages/profile/profile.vue:25-67` 现有的 chooseAvatar/nickname 模式（迁移过来）

**小程序 `ai-recipe-app/src/stores/user.js`**
- `loginWithWx` 增加参数 `(profile = {})`，把 `nickName`/`avatarUrl` 传给 `wxLogin`
- `wxLogin` API 签名改为 `wxLogin(code, profile)`

**小程序 `ai-recipe-app/src/utils/request.js`**
- `wxLogin` 改为 `(code, profile = {}) => request({ url: '/api/auth/wx-login', method: 'POST', data: { code, ...profile } })`

**小程序 `ai-recipe-app/src/pages/profile/profile.vue`**
- 头像区改为只读展示（移除 `open-type="chooseAvatar"`，改为 `<image>` 直接展示）
- 昵称改为只读 `<text>`（移除 `type="nickname"` input）
- 移除 `onChooseAvatar`、`onNicknameInput` 方法
- 新增「编辑资料」入口（可选，跳回登录页或弹窗编辑）—— 暂不做，保持只读

**头像上传处理**
- chooseAvatar 返回的是微信临时文件路径，需先 `uni.uploadFile` 到 `/api/upload/general` 拿到 URL，再传给 wx-login
- 若用户未选头像，传空字符串，后端用默认值

---

### 二、菜谱生成提示词优化（后端）

**文件 `ai-recipe-server/src/utils/ai.js`**

重写 `buildRecipePrompt` 函数（当前 `ai.js:77-134`），主要改进：

1. **修复数量矛盾**：标题与原则统一为 3 道菜
2. **角色与场景明确**：在 system prompt 中强化「中式烹饪 + 注册营养师」双角色
3. **食材克数精确化**：要求按用餐人数份量计算，主食材标注具体克数（如「番茄 200g（约 2 个中等）」），调味料用标准化计量（1 茶匙=5g、1 汤匙=15ml、少许=2g）
4. **步骤描述专业化**：每步必须包含「动作 + 火候 + 时间 + 状态判断」（如「中火翻炒 2 分钟至番茄出汁软烂」）
5. **营养字段精度提升**：calories 按整道菜总热量计算，protein/fat/carbs 单位 g，要求基于食材实际克数估算
6. **健康约束映射**：把健康条件转为具体烹饪约束（如「高血压」→「盐量减半，控制在 3g 以内」、「糖尿病」→「低 GI，避免加糖」）
7. **难度字段定义**：简单（≤15 分钟、≤5 步）、中等（15-30 分钟）、复杂（>30 分钟）
8. **新增字段**：每道菜增加 `cuisine`（菜系，如川/粤/家常）、`suitableFor`（适宜人群数组，如「减脂期」「儿童」）

**system prompt 同步优化**（`ai.js:166-174`）：
- 明确「不输出任何 markdown 包裹、不输出 JSON 外文字」
- 加入营养估算的指导原则（蛋白质 4kcal/g、脂肪 9kcal/g、碳水 4kcal/g）

**兜底数据 `generateFallbackRecipe`（`ai.js:315-400`）**：
- 同步补充 `cuisine`、`suitableFor` 字段，保持结构一致

---

### 三、菜谱详情页优化（小程序）

**文件 `ai-recipe-app/src/pages/recipe/detail.vue`**

1. **营养数据实时计算**：
   - `fetchDetail` 拿到 recipe 后，遍历 `currentDish.ingredients`，调用新接口 `POST /api/recipe/calculate-nutrition` 计算每道菜的真实营养值
   - 用计算结果覆盖 `currentDish.nutrition` 显示
   - 切换 dish 时重新计算（或一次性算好所有 dish 缓存到本地变量）

2. **营养可视化升级**（当前 `detail.vue:120-172`）：
   - 修复进度条硬编码 width（当前 `width: 45%/30%/55%` 是写死的）
   - 改为按三大宏量营养素热量占比计算：蛋白质% = protein*4 / calories、脂肪% = fat*9 / calories、碳水% = carbs*4 / calories
   - 新增「热量来源分布」环形图（或堆叠条），直观显示 P/F/C 占比
   - 新增「人均摄入」提示（calories / servings）

3. **步骤展示增强**：
   - 步骤数前加火候图标（🔥大火/中火/小火）
   - 若步骤含时间信息，单独高亮显示

4. **新增「适宜人群」展示**（基于 `suitableFor` 字段）：
   - 在小贴士上方加一行 tag

5. **新增「菜系」标签**（基于 `cuisine` 字段）：
   - 显示在菜名旁边

---

### 四、营养计算后端接口（后端）

**新增文件 `ai-recipe-server/src/models/Ingredient.js`**
```js
const { createModel } = require('../utils/fileDb');
module.exports = createModel('Ingredient', {
  defaults: {
    name: '',           // 食材标准名（如「番茄」）
    aliases: [],        // 别名数组（如 ['西红柿']）
    category: '',       // 分类：vegetable/meat/egg/bean/dairy/grain/seasoning/other
    ediblePart: 100,    // 可食部分占比 %
    nutrition: {        // 每 100g 可食部分的营养
      calories: 0,      // kcal
      protein: 0,       // g
      fat: 0,           // g
      carbs: 0,         // g
      fiber: 0,         // g (可选)
      sodium: 0         // mg (可选)
    },
    unit: 'g',          // 默认单位
    deletedAt: null
  }
});
```

**新增文件 `ai-recipe-server/src/utils/nutritionCalc.js`**
- `parseAmount(amountStr)`：解析「200g」「1勺」「适量」「2个」→ 返回克数
  - 规则：含数字+g/ml 直接取；「勺」→15g；「茶匙」→5g；「个/只」按食材默认单重映射；「适量/少许」→ 该食材默认用量 50g
- `calcDishNutrition(ingredients)`：遍历食材，查 Ingredient 库（含别名匹配），按克数 * 营养值 / 100 累加
- 找不到的食材记录到日志，营养值不计入（不报错）

**修改 `ai-recipe-server/src/routes/recipe.js`**
- 新增 `POST /api/recipe/calculate-nutrition`：
  - body: `{ dishes: [{ ingredients: [{ name, amount }] }] }` 或 `{ ingredients: [{ name, amount }] }`
  - 返回每道菜的累计 nutrition + 命中的食材列表 + 未命中的食材列表
  - 使用 `optionalAuth`（详情页未登录也能调用）

**修改 `ai-recipe-server/src/app.js`**
- `seedData` 中新增 Ingredient 种子数据导入（见第五部分）

---

### 五、食材营养数据整理 + 后台 CRUD

**网络数据整理**
- 通过 WebSearch 查询中国食物成分表（中国疾控中心营养所发布）的常见食材每 100g 营养数据
- 整理 ~60-80 种中式烹饪常用食材，覆盖：蔬菜、肉类、蛋类、豆制品、水产、谷物、调味料
- 数据源优先级：中国食物成分表 > 美国 USDA > 薄荷健康

**种子数据 `ai-recipe-server/src/utils/seed-data.js` 扩展或新增 `seed-ingredients.js`**
- 导出 `presetIngredients` 数组
- 在 `fileDb.js seedData()` 中调用 `Ingredient.insertMany(presetIngredients)`
- 数据示例：
```json
{ "name": "番茄", "aliases": ["西红柿"], "category": "vegetable", "ediblePart": 97, "nutrition": { "calories": 19, "protein": 0.9, "fat": 0.2, "carbs": 4.0 } }
```

**后端 admin 路由 `ai-recipe-server/src/routes/admin.js` 新增**：
- `GET /api/admin/ingredients` 分页列表（支持 keyword + category 筛选）
- `POST /api/admin/ingredients` 新增
- `PUT /api/admin/ingredients/:id` 更新
- `DELETE /api/admin/ingredients/:id` 删除（软删除）

**后台 admin 前端**：

新增 `ai-recipe-admin/src/views/IngredientList.vue`（参考 `CategoryList.vue` 模式）：
- el-table 列：食材名、别名、分类、热量/100g、蛋白质、脂肪、碳水、可食部、操作
- 顶部工具条：关键词搜索 + 分类筛选 + 新增按钮
- 编辑弹窗：el-form 含 name/aliases（el-select multiple tags 模式）/category（el-select）/ediblePart/nutrition 各字段
- 删除二次确认（ElMessageBox）

修改 `ai-recipe-admin/src/main.js`：
- 新增路由 `{ path: '/ingredients', name: 'Ingredients', component: () => import('./views/IngredientList.vue') }`

修改 `ai-recipe-admin/src/App.vue`：
- 侧边栏新增菜单项（放在「分类管理」下方）：
  ```html
  <el-menu-item index="/ingredients">
    <el-icon><Apple /></el-icon>
    <template #title>食材营养库</template>
  </el-menu-item>
  ```
- titleMap 新增 `'/ingredients': '食材营养库'`

修改 `ai-recipe-admin/src/api/request.js`：
- 新增 `getAdminIngredients`、`createAdminIngredient`、`updateAdminIngredient`、`deleteAdminIngredient`

---

### 六、其他优化

1. **profile.vue 简化**（已在第一部分说明）：移除授权逻辑，改为只读展示
2. **detail.vue 进度条修复**（已在第三部分说明）：按真实比例计算
3. **camera.vue 结果页**：当前展示 `dish.nutrition?.calories`，新增 `cuisine` 标签显示
4. **ai.js 健康约束映射**：新增 `healthConditionMap`，如：
   ```js
   const healthConditionMap = {
     '高血压': '盐量减半（≤3g/人），避免高钠调味料如蚝油、酱油减量',
     '糖尿病': '低 GI 食材优先，避免加糖，控制碳水总量',
     '高血脂': '少油烹饪，避免油炸，优先清蒸/水煮',
     '痛风': '避免高嘌呤食材（动物内脏、海鲜、浓汤）'
   };
   ```
5. **errorHandler 中间件**：检查是否有未捕获的 Ingredient 模型引用错误（admin.js dashboard 引用了未 import 的 `Favorite`，见 `admin.js:33`，需补 import 或移除）—— 这是一个现有 bug，顺手修复

---

## 待修改/新增文件清单

### 后端 `ai-recipe-server`
| 文件 | 类型 | 改动 |
|------|------|------|
| `src/utils/ai.js` | 修改 | 重写 buildRecipePrompt、优化 system prompt、补充兜底数据字段、新增 healthConditionMap |
| `src/models/Ingredient.js` | 新增 | 食材营养模型 |
| `src/utils/nutritionCalc.js` | 新增 | amount 解析 + 营养计算工具 |
| `src/utils/seed-ingredients.js` | 新增 | 60-80 种食材种子数据 |
| `src/utils/fileDb.js` | 修改 | seedData 中导入 Ingredient 种子数据 |
| `src/routes/recipe.js` | 修改 | 新增 `/calculate-nutrition` 接口 |
| `src/routes/auth.js` | 修改 | wx-login/dev-login 支持 nickName/avatarUrl |
| `src/routes/admin.js` | 修改 | 新增 ingredients CRUD + 修复 Favorite 未 import bug |

### 小程序 `ai-recipe-app`
| 文件 | 类型 | 改动 |
|------|------|------|
| `src/pages/login/login.vue` | 修改 | 新增头像/昵称授权 UI（选填）+ 上传逻辑 |
| `src/pages/profile/profile.vue` | 修改 | 改为只读展示，移除授权逻辑 |
| `src/pages/recipe/detail.vue` | 修改 | 营养实时计算 + 可视化升级 + 适宜人群/菜系 |
| `src/stores/user.js` | 修改 | loginWithWx 接收 profile 参数 |
| `src/utils/request.js` | 修改 | wxLogin 签名扩展 |
| `src/pages/camera/camera.vue` | 修改 | 结果页加 cuisine 标签 |

### 后台 `ai-recipe-admin`
| 文件 | 类型 | 改动 |
|------|------|------|
| `src/views/IngredientList.vue` | 新增 | 食材营养库管理页面 |
| `src/main.js` | 修改 | 新增路由 |
| `src/App.vue` | 修改 | 侧边栏新增菜单项 + titleMap |
| `src/api/request.js` | 修改 | 新增 ingredient CRUD API |

---

## 实施顺序

1. **后端基础设施**：新建 Ingredient 模型 + 营养计算工具 + 种子数据（含网络查询）
2. **后端接口**：recipe 计算接口 + admin ingredients CRUD + auth 接口适配 + 修复 admin.js Favorite bug
3. **后端提示词**：重写 ai.js buildRecipePrompt + system prompt + 兜底数据
4. **后台前端**：IngredientList.vue + 路由 + 菜单 + API
5. **小程序登录**：login.vue 重构 + user store + request.js + profile.vue 简化
6. **小程序详情页**：detail.vue 营养实时计算 + UI 升级
7. **小程序其他**：camera.vue 结果页优化

---

## 验证方式

1. **后端启动**：`cd ai-recipe-server && npm start`，确认 seedData 导入食材库日志正常
2. **营养计算接口**：用 curl/Postman 调用 `POST /api/recipe/calculate-nutrition`，传入 `[{ name: '番茄', amount: '200g' }, { name: '鸡蛋', amount: '2个' }]`，验证返回合理数值
3. **后台食材库**：浏览器打开 admin，侧边栏「食材营养库」可见，能增删改查
4. **小程序登录**：微信开发者工具中，登录页可选头像/昵称，点登录后 profile 页正确展示
5. **菜谱详情**：生成新菜谱后进入详情页，营养数值基于食材库计算（与 AI 值可能不同），进度条按比例显示
6. **提示词验证**：生成菜谱时观察后端日志，确认返回 JSON 含 cuisine/suitableFor 字段，步骤含火候时间
