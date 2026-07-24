/**
 * dedup-recipes.js — 清理语义重复的菜谱
 * 1. "鸡蛋炒番茄"(id:34) vs "番茄炒蛋"(preset_15) → 保留番茄炒蛋，删除鸡蛋炒番茄
 * 2. "番茄蛋花汤" 出现两次 → 保留 preset_15 的版本（食材更全），删除 preset_33 的版本
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '../../data/Recipe.json');

function main() {
  const recipes = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
  let removed = 0;

  // 1. 从 id:34 中删除 "鸡蛋炒番茄"（和 "番茄炒蛋" 重复）
  const r34 = recipes.find(r => r._id === '34' || r._id === 34);
  if (r34 && r34.content?.dishes) {
    const before = r34.content.dishes.length;
    r34.content.dishes = r34.content.dishes.filter(d => d.name !== '鸡蛋炒番茄');
    if (r34.content.dishes.length < before) {
      removed += (before - r34.content.dishes.length);
      console.log(`[删除] id:34 "鸡蛋炒番茄" (与 "番茄炒蛋" 重复)`);
    }
  }

  // 2. 从 preset_33 中删除重复的 "番茄蛋花汤"（preset_15 的版本食材更全）
  const r33 = recipes.find(r => String(r._id) === 'preset_1784709270372_33');
  if (r33 && r33.content?.dishes) {
    const before = r33.content.dishes.length;
    r33.content.dishes = r33.content.dishes.filter(d => d.name !== '番茄蛋花汤');
    if (r33.content.dishes.length < before) {
      removed += (before - r33.content.dishes.length);
      console.log(`[删除] preset_33 "番茄蛋花汤" (与 preset_15 的版本重复)`);
    }
  }

  if (removed > 0) {
    fs.writeFileSync(DATA_PATH, JSON.stringify(recipes, null, 2), 'utf-8');
    console.log(`\n共删除 ${removed} 道重复菜，已保存`);
  } else {
    console.log('未发现需要删除的重复项');
  }
}

main();
