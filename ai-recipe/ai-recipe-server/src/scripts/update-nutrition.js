/**
 * update-nutrition.js — 为现有菜谱预计算营养值并存储
 * 运行: node src/scripts/update-nutrition.js
 *
 * 读取所有菜谱，对每道菜的 ingredients 调用食材库计算营养值，
 * 覆盖原有 nutrition 字段后写回 Recipe.json。
 */
require('dotenv').config();
const path = require('path');
const Recipe = require('../models/Recipe');
const { calcDishNutrition } = require('../utils/nutritionCalc');

async function main() {
  console.log('[NutritionUpdate] 开始读取菜谱...');
  const allRecipes = await Recipe.find({ deletedAt: null });
  console.log(`[NutritionUpdate] 共读取 ${allRecipes.length} 条菜谱`);

  let updatedDishes = 0;
  let failedDishes = 0;
  let skippedDishes = 0;

  for (const recipe of allRecipes) {
    const dishes = recipe.content?.dishes || [];
    let recipeModified = false;

    for (let i = 0; i < dishes.length; i++) {
      const dish = dishes[i];
      const ingredients = dish.ingredients || [];

      if (ingredients.length === 0) {
        skippedDishes++;
        continue;
      }

      try {
        const result = await calcDishNutrition(ingredients);
        if (result.nutrition && result.nutrition.calories > 0) {
          const oldCal = dish.nutrition?.calories || 0;
          dish.nutrition = result.nutrition;
          recipeModified = true;
          updatedDishes++;
          console.log(`  [${recipe._id}] ${dish.name}: ${oldCal}kcal → ${result.nutrition.calories}kcal (命中 ${result.matched.length}/${ingredients.length} 食材)`);
          if (result.missing.length > 0) {
            console.log(`    未匹配食材: ${result.missing.join(', ')}`);
          }
        } else {
          skippedDishes++;
          console.log(`  [${recipe._id}] ${dish.name}: 计算结果为0，跳过`);
        }
      } catch (e) {
        failedDishes++;
        console.error(`  [${recipe._id}] ${dish.name}: 计算失败 - ${e.message}`);
      }
    }

    if (recipeModified) {
      await recipe.save();
    }
  }

  console.log('\n========== 完成 ==========');
  console.log(`更新: ${updatedDishes} 道菜`);
  console.log(`跳过: ${skippedDishes} 道菜`);
  console.log(`失败: ${failedDishes} 道菜`);
}

main().catch(console.error);
