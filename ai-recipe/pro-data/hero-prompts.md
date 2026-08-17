# 厨意 AI 小程序 - Hero 背景图提示词

> 用途：首页"拍冰箱"和"说想法"卡片背景图
> 参考风格：`static/images/more/` 下现有菜品图（俯拍、简洁背景、自然光、真实摄影）
> 设计系统：Gourmet Golden Kitchen（暖金色调）

---

## 通用要求（所有图片）

- **尺寸**：1024×1024px（1:1 方形），生成后压缩至 ≤100KB
- **无水印**：提示词中明确要求无文字、无水印、无品牌标识
- **风格**：真实美食摄影，不要插画/卡通/3D 渲染
- **构图**：俯拍或 45° 微斜角度，主体居中，留白适当
- **用途**：作为卡片背景图，需要叠加半透明遮罩保证文字可读性

---

## 1. 拍冰箱 - `hero-fridge.jpg`

**提示词：**
```
俯拍视角，一台高端嵌入式冰箱内部，不锈钢内胆，LED 冷光照明，透明玻璃隔板上整齐摆放着新鲜食材：翠绿的有机蔬菜、鲜红的樱桃番茄、金黄的柠檬、白色鸡蛋。画面前景有一只手举着手机正在拍摄冰箱内的食材，手机屏幕微微发光，只露出手和手机，不露人脸。画面干净极简，色调偏冷白但食材色彩鲜艳饱满。真实摄影风格，无文字，无水印，无品牌标识。尺寸 1024×1024px。
```

**英文（备用）：**
```
Top-down view, a premium built-in refrigerator interior, stainless steel lining, LED cool lighting, fresh ingredients neatly arranged on transparent glass shelves: organic emerald green vegetables, bright red cherry tomatoes, golden lemons, white eggs. In the foreground, a hand holding a smartphone photographing the ingredients inside, phone screen slightly glowing, only hand and phone visible, no face. Clean and minimalist composition, cool white tone with vibrant ingredient colors. Realistic photography, no text, no watermark, no brand logo. Size 1024×1024px.
```

---

## 2. 说想法 - `hero-idea.jpg`

**提示词：**
```
俯拍视角，浅灰色大理石餐桌，桌面中央有一个半透明的思考气泡框（漫画风格），气泡框内展示着几道精致家常菜的缩略图：一碗米饭、一盘炒菜、一碗汤。气泡框外桌面上摆放着真实的餐具和调料瓶，暖黄色吊灯从上方柔和照射。画面温暖有品质感，色调偏暖棕和金黄，浅景深。真实摄影风格，无文字，无水印，无品牌标识。尺寸 1024×1024px。
```

**英文（备用）：**
```
Top-down view, light gray marble dining table, in the center a translucent thought bubble (comic style) containing thumbnail images of a few refined home-cooked dishes: a bowl of rice, a plate of stir-fry, a bowl of soup. Outside the bubble, real tableware and spice bottles on the table, warm yellow pendant light softly illuminating from above. Warm and premium atmosphere, warm brown and golden color tone, shallow depth of field. Realistic photography, no text, no watermark, no brand logo. Size 1024×1024px.
```

---

## 使用建议

1. **生成工具**：即梦 AI / Midjourney / Stable Diffusion
2. **后期处理**：
   - 压缩至 ≤100KB（TinyPNG / Squoosh）
   - 裁剪为 750×420px（16:9）或保持方形
3. **部署**：上传至 CDN 或图床（如路过图床），获取 HTTPS 直链
4. **前端使用**：在首页组件中作为背景图，叠加半透明黑色遮罩（opacity 0.3-0.5）保证文字可读性
