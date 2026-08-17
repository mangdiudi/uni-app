# 厨意 AI 小程序 - 图片生成提示词

> 参考风格：`static/images/more/` 下现有菜品图
> 风格特征：俯拍或微斜角度、简洁背景、自然光、无水印、方形构图、真实美食摄影
> 设计系统：Gourmet Golden Kitchen（暖金色调）

---

## 通用要求（所有图片）

- **尺寸**：1024×1024px（1:1 方形），生成后压缩至 ≤100KB
- **无水印**：提示词中明确要求无文字、无水印、无品牌标识
- **风格**：真实美食摄影，不要插画/卡通/3D 渲染
- **构图**：俯拍或 45° 微斜角度，主体居中，留白适当

---

## 一、分类兜底图（4 张）

用于菜谱卡片无图时的分类通用图。

### 1. 荤菜 - `meat-dish.jpg`

**提示词：**
```
俯拍视角，一道中式土豆炖排骨，盛放在浅绿色双耳陶瓷碗中，排骨色泽红亮，土豆块金黄，表面有少许汤汁和香菜点缀。背景为白色大理石台面，旁边散落几片新鲜香菜叶。自然光照射，真实美食摄影风格，画面干净清晰，无文字，无水印，无品牌标识。
```

**英文（备用）：**
```
Top-down view, Chinese potato stewed pork ribs served in a light green ceramic bowl with handles, glossy red-brown ribs, golden potato chunks, garnished with cilantro and light sauce. White marble background with fresh cilantro leaves scattered around. Natural lighting, realistic food photography, clean and clear composition, no text, no watermark, no brand logo.
```

---

### 2. 素菜 - `vegetable-dish.jpg`

**提示词：**
```
俯拍视角，蒜蓉炒西兰花，盛放在白色圆形陶瓷盘中，西兰花翠绿饱满，表面有金黄色蒜蓉点缀，少许红椒丝提色。背景为浅米色亚麻布，旁边散落几瓣大蒜。自然光照射，真实美食摄影风格，画面清新健康，无文字，无水印，无品牌标识。
```

**英文（备用）：**
```
Top-down view, garlic stir-fried broccoli served on a white round ceramic plate, emerald green broccoli florets, golden minced garlic on top, a few red pepper strips for color. Light beige linen background with scattered garlic cloves nearby. Natural lighting, realistic food photography, fresh and healthy tone, no text, no watermark, no brand logo.
```

---

### 3. 汤羹 - `soup-dish.jpg`

**提示词：**
```
俯拍视角，一碗紫菜蛋花汤，盛放在白色陶瓷碗中，汤色清亮，表面漂浮细碎蛋花和紫菜片，点缀少许葱花和香油。背景为浅灰色石纹台面，旁边放一把陶瓷汤勺。自然光照射，真实美食摄影风格，画面清淡温暖，无文字，无水印，无品牌标识。
```

**英文（备用）：**
```
Top-down view, a bowl of seaweed egg drop soup served in a white ceramic bowl, clear broth with delicate egg flowers and seaweed pieces floating on top, garnished with chopped green onions and a drizzle of sesame oil. Light gray stone background with a ceramic soup spoon nearby. Natural lighting, realistic food photography, light and warm tone, no text, no watermark, no brand logo.
```

---

### 4. 凉菜 - `cold-dish.jpg`

**提示词：**
```
俯拍视角，一份新鲜蔬菜沙拉，盛放在浅木色大碗中，包含生菜、紫甘蓝、小番茄、黄瓜片、玉米粒，表面淋少许油醋汁，点缀几片薄荷叶。背景为白色大理石台面，旁边放一把木勺。自然光照射，真实美食摄影风格，画面清爽健康，无文字，无水印，无品牌标识。
```

**英文（备用）：**
```
Top-down view, a fresh vegetable salad served in a light wooden bowl, containing lettuce, purple cabbage, cherry tomatoes, cucumber slices, corn kernels, drizzled with vinaigrette, garnished with mint leaves. White marble background with a wooden spoon nearby. Natural lighting, realistic food photography, fresh and healthy tone, no text, no watermark, no brand logo.
```

---

## 二、首页 Hero 背景图（2 张）

用于首页"拍冰箱"和"说想法"卡片的背景图，需要叠加半透明遮罩保证文字可读性。

### 5. 拍冰箱 - `hero-fridge.jpg`

**提示词：**
```
俯拍视角，打开的冰箱内部，整齐摆放着新鲜食材：翠绿的蔬菜、鲜红的番茄、金黄的柠檬、白色鸡蛋、透明保鲜盒装的肉类。冰箱内灯光明亮，食材色彩鲜艳。画面干净有序，色调偏冷白但食材色彩丰富。真实摄影风格，无文字，无水印，无品牌标识。尺寸 1024×1024px。
```

**英文（备用）：**
```
Top-down view, open refrigerator interior, neatly organized with fresh ingredients: emerald green vegetables, bright red tomatoes, golden lemons, white eggs, transparent containers with meat. Bright refrigerator lighting, vibrant ingredient colors. Clean and organized composition, cool white tone but rich ingredient colors. Realistic photography, no text, no watermark, no brand logo. Size 1024×1024px.
```

---

### 6. 说想法 - `hero-idea.jpg`

**提示词：**
```
俯拍视角，木质桌面上摆放着几道家常菜：一碗米饭、一盘炒菜、一碗汤，暖黄色灯光从上方照射，背景有模糊的厨房用具和调料瓶。画面温暖有烟火气，色调偏暖棕和金黄。真实摄影风格，无文字，无水印，无品牌标识。尺寸 1024×1024px。
```

**英文（备用）：**
```
Top-down view, wooden table with a few home-cooked dishes: a bowl of rice, a plate of stir-fry, a bowl of soup, warm yellow lighting from above, blurred kitchen utensils and spice bottles in the background. Warm and homey atmosphere, warm brown and golden color tone. Realistic photography, no text, no watermark, no brand logo. Size 1024×1024px.
```

---

## 使用建议

1. **生成工具**：即梦 AI / Midjourney / Stable Diffusion
2. **后期处理**：
   - 压缩至 ≤100KB（TinyPNG / Squoosh）
   - 分类图裁剪为 400×400px
   - Hero 图裁剪为 750×420px（16:9）或保持方形
3. **部署**：上传至 CDN 或服务器 `/uploads/` 目录，不要打包进小程序（避免主包超限）
4. **关联**：在 Recipe.json 中为对应菜品添加 `image` 字段，或在卡片组件中按 `dishType` 匹配兜底图
