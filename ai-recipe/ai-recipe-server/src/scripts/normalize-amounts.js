/**
 * 存量数据修复：统一 Recipe.json 中所有食材用量为「公制为主 + 家常等价括号」
 * 规则与生成链路同口径（normalizeAmount）：
 *   - "1汤匙" → "15ml（1汤匙）"（液态调料转 ml，其余转 g）
 *   - "适量"(盐) → "3g（约1/2茶匙）" 等按食材名默认值
 *   - 已是 g/ml 主单位或数量单位（2个/3根）→ 原样保留
 *
 * 用法（本地执行）：npm run normalize-amounts
 * 执行后将 data/Recipe.json 上传服务器并重启 node
 */
const fs = require('fs');
const path = require('path');
const { normalizeAmount } = require('../utils/nutritionCalc');

const FILE = path.join(__dirname, '../../data/Recipe.json');

function main() {
  const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
  const list = Array.isArray(raw) ? raw : (raw.data || []);

  let total = 0;
  let changed = 0;
  const samples = [];

  for (const recipe of list) {
    for (const dish of recipe.content?.dishes || []) {
      for (const ing of dish.ingredients || []) {
        total++;
        const next = normalizeAmount(ing.name, ing.amount);
        if (next !== ing.amount) {
          if (samples.length < 15) samples.push(`${dish.name} | ${ing.name}: "${ing.amount}" → "${next}"`);
          ing.amount = next;
          changed++;
        }
      }
    }
  }

  // 与 fileDb 写盘格式一致（2 空格缩进）
  fs.writeFileSync(FILE, JSON.stringify(raw, null, 2), 'utf-8');

  console.log(`[normalize-amounts] 扫描 ${list.length} 份菜谱 / ${total} 条食材，归一化 ${changed} 条`);
  if (samples.length) {
    console.log('示例：');
    samples.forEach(s => console.log('  ' + s));
  }
  console.log('完成。请将 data/Recipe.json 上传服务器并重启 node。');
}

main();
