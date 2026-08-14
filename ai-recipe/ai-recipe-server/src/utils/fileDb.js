/**
 * fileDb.js — 基于 JSON 文件的轻量数据库，替代 MongoDB
 * 支持 Mongoose 风格的链式查询 API + 文档实例方法
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// ========== 嵌套取值（单个值，用于排序等） ==========
function getNestedValue(obj, dotPath) {
  return dotPath.split('.').reduce((acc, key) => {
    if (acc == null) return undefined;
    const idx = parseInt(key);
    if (!isNaN(idx) && Array.isArray(acc)) return acc[idx];
    return acc[key];
  }, obj);
}

// ========== 嵌套取值（所有值，用于数组字段匹配） ==========
function getNestedValues(obj, dotPath) {
  const keys = dotPath.split('.');
  let current = [obj];
  for (const key of keys) {
    const next = [];
    for (const item of current) {
      if (item == null) continue;
      if (Array.isArray(item)) {
        const idx = parseInt(key);
        if (!isNaN(idx)) {
          if (item[idx] !== undefined) next.push(item[idx]);
        } else {
          for (const el of item) {
            if (el != null && typeof el === 'object' && key in el) next.push(el[key]);
            else if (typeof el !== 'object') next.push(el);
          }
        }
      } else if (typeof item === 'object' && key in item) {
        next.push(item[key]);
      }
    }
    current = next;
  }
  return current;
}

// ========== 查询匹配 ==========
function matchValue(docVal, condition) {
  // MongoDB 行为：{ field: null } 匹配 null 和缺失字段 (undefined)
  if (condition === null) return docVal === null || docVal === undefined;
  if (condition === undefined) return docVal === undefined;
  if (condition instanceof Date) return new Date(docVal).getTime() === condition.getTime();
  if (typeof condition === 'object' && !Array.isArray(condition)) {
    for (const op in condition) {
      switch (op) {
        case '$in':
          if (!Array.isArray(condition[op])) return false;
          return Array.isArray(docVal)
            ? docVal.some(v => condition[op].includes(v))
            : condition[op].includes(docVal);
        case '$nin': return !condition[op].includes(docVal);
        case '$regex': return new RegExp(condition[op], condition.$options || '').test(docVal || '');
        case '$exists': return condition[op] ? (docVal !== undefined && docVal !== null) : (docVal === undefined || docVal === null);
        case '$ne': return docVal !== condition[op];
        case '$gt': return docVal > condition[op];
        case '$gte': return docVal >= condition[op];
        case '$lt': return docVal < condition[op];
        case '$lte': return docVal <= condition[op];
        default: return false;
      }
    }
    return true;
  }
  if (docVal && docVal._id) return String(docVal._id) === String(condition);
  return docVal === condition;
}

function matchDoc(doc, query) {
  if (!query) return true;
  for (const key in query) {
    if (key === '$or') {
      // $or: 任意一个条件匹配即可
      if (!Array.isArray(query.$or)) return false;
      const orMatched = query.$or.some(subQuery => matchDoc(doc, subQuery));
      if (!orMatched) return false;
    } else if (key.includes('.')) {
      // 支持数组字段遍历（如 content.dishes.name）
      const values = getNestedValues(doc, key);
      const matched = values.length > 0 && values.some(v => matchValue(v, query[key]));
      if (!matched) return false;
    } else {
      if (!matchValue(doc[key], query[key])) return false;
    }
  }
  return true;
}

// ========== 文档实例包装器 ==========
function wrapDoc(doc, model) {
  if (!doc) return null;
  doc.save = function() {
    doc.updatedAt = new Date().toISOString();
    // 在 model.data 中找到原文档并更新
    const idx = model.data.findIndex(d => String(d._id) === String(doc._id));
    if (idx !== -1) {
      Object.keys(doc).forEach(key => {
        if (typeof doc[key] !== 'function') {
          model.data[idx][key] = doc[key];
        }
      });
    }
    model._save();
    return Promise.resolve(doc);
  };
  doc.get = function(key) { return doc[key]; };
  doc.set = function(key, val) { doc[key] = val; return doc; };
  return doc;
}

// ========== 链式查询 ==========
class Query {
  constructor(model, query) {
    this.model = model;
    this.query = query || {};
    this._sort = null;
    this._skip = 0;
    this._limit = 0;
    this._populateOpt = null;
  }
  sort(s) { this._sort = s; return this; }
  skip(n) { this._skip = n; return this; }
  limit(n) { this._limit = n; return this; }
  populate(opt) { this._populateOpt = opt; return this; }

  exec() {
    let results = this.model.data.filter(doc => matchDoc(doc, this.query));

    if (this._sort) {
      results.sort((a, b) => {
        for (const key in this._sort) {
          const order = this._sort[key];
          let aVal = key.includes('.') ? getNestedValue(a, key) : a[key];
          let bVal = key.includes('.') ? getNestedValue(b, key) : b[key];
          if (aVal == null) aVal = 0;
          if (bVal == null) bVal = 0;
          // 对齐 Mongoose 语义：1=升序，-1=降序
          if (aVal < bVal) return -order;
          if (aVal > bVal) return order;
        }
        return 0;
      });
    }

    if (this._skip) results = results.slice(this._skip);
    if (this._limit) results = results.slice(0, this._limit);

    // Populate: 用字段名推断模型名 (recipeId → Recipe)
    if (this._populateOpt) {
      const refField = this._populateOpt.path;
      const refMatch = this._populateOpt.match;
      const refModelName = refField.replace(/Id$/, '').replace(/^\w/, c => c.toUpperCase());
      const refModel = fileModels[refModelName];
      if (refModel) {
        results = results.map(doc => {
          const refId = doc[refField];
          if (!refId) return { ...doc, [refField]: null };
          let refDoc = refModel.data.find(d => String(d._id) === String(refId));
          if (refDoc && refMatch && !matchDoc(refDoc, refMatch)) refDoc = null;
          return { ...doc, [refField]: refDoc ? { ...refDoc } : null };
        });
      }
    }

    return results.map(d => wrapDoc({ ...d }, this.model));
  }

  then(resolve, reject) {
    try { resolve(this.exec()); } catch (e) { reject(e); }
  }
}

// ========== 文件模型 ==========
class FileModel {
  constructor(name, schema) {
    this.name = name;
    this.schema = schema || {};
    this.filePath = path.join(DATA_DIR, `${name}.json`);
    this.data = this._load();
    this._idCounter = this._calcCounter();
  }

  _load() {
    try { return JSON.parse(fs.readFileSync(this.filePath, 'utf-8')); }
    catch { return []; }
  }

  _save() {
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  _calcCounter() {
    let max = 0;
    for (const doc of this.data) {
      const id = parseInt(String(doc._id).replace(/\D/g, '')) || 0;
      if (id > max) max = id;
    }
    return max + 1;
  }

  _genId() { return String(this._idCounter++); }

  // 查询
  find(query) { return new Query(this, query); }

  findOne(query) {
    const doc = this.data.find(d => matchDoc(d, query || {}));
    if (!doc) return Promise.resolve(null);
    return Promise.resolve(wrapDoc({ ...doc }, this));
  }

  findById(id) {
    const doc = this.data.find(d => String(d._id) === String(id));
    if (!doc) return Promise.resolve(null);
    return Promise.resolve(wrapDoc({ ...doc }, this));
  }

  countDocuments(query) {
    return Promise.resolve(this.data.filter(d => matchDoc(d, query || {})).length);
  }

  // 创建
  create(doc) {
    const newDoc = { ...doc, _id: this._genId() };
    if (!newDoc.createdAt) newDoc.createdAt = new Date().toISOString();
    newDoc.updatedAt = new Date().toISOString();
    if (this.schema.defaults) {
      for (const key in this.schema.defaults) {
        if (newDoc[key] === undefined) newDoc[key] = this.schema.defaults[key];
      }
    }
    this.data.push(newDoc);
    this._save();
    return Promise.resolve(wrapDoc(newDoc, this));
  }

  insertMany(docs) {
    const created = docs.map(doc => {
      const newDoc = { ...doc, _id: this._genId() };
      if (!newDoc.createdAt) newDoc.createdAt = new Date().toISOString();
      newDoc.updatedAt = new Date().toISOString();
      if (this.schema.defaults) {
        for (const key in this.schema.defaults) {
          if (newDoc[key] === undefined) newDoc[key] = this.schema.defaults[key];
        }
      }
      this.data.push(newDoc);
      return newDoc;
    });
    this._save();
    return Promise.resolve(created);
  }

  // 更新
  findByIdAndUpdate(id, update, opts = {}) {
    const idx = this.data.findIndex(d => String(d._id) === String(id));
    if (idx === -1) {
      if (opts.upsert) return this.create({ ...update, _id: id });
      return Promise.resolve(null);
    }
    if (update.$inc) {
      for (const key in update.$inc) this.data[idx][key] = (this.data[idx][key] || 0) + update.$inc[key];
      delete update.$inc;
    }
    Object.assign(this.data[idx], update);
    this.data[idx].updatedAt = new Date().toISOString();
    this._save();
    return Promise.resolve(opts.new !== false ? { ...this.data[idx] } : null);
  }

  findOneAndUpdate(query, update, opts = {}) {
    const idx = this.data.findIndex(d => matchDoc(d, query || {}));
    if (idx === -1) {
      if (opts.upsert) {
        const newDoc = { ...query, ...update, _id: this._genId() };
        if (!newDoc.createdAt) newDoc.createdAt = new Date().toISOString();
        newDoc.updatedAt = new Date().toISOString();
        this.data.push(newDoc);
        this._save();
        return Promise.resolve(newDoc);
      }
      return Promise.resolve(null);
    }
    Object.assign(this.data[idx], update);
    this.data[idx].updatedAt = new Date().toISOString();
    this._save();
    return Promise.resolve(opts.new !== false ? { ...this.data[idx] } : null);
  }

  // 删除
  deleteOne(query) {
    const idx = this.data.findIndex(d => matchDoc(d, query || {}));
    if (idx !== -1) { this.data.splice(idx, 1); this._save(); }
    return Promise.resolve({ deletedCount: idx !== -1 ? 1 : 0 });
  }

  deleteMany(query) {
    const before = this.data.length;
    this.data = this.data.filter(d => !matchDoc(d, query || {}));
    const deleted = before - this.data.length;
    if (deleted > 0) this._save();
    return Promise.resolve({ deletedCount: deleted });
  }
}

// ========== 注册表 ==========
const fileModels = {};

function createModel(name, schema) {
  const model = new FileModel(name, schema);
  fileModels[name] = model;
  return model;
}

// ========== 种子数据 ==========
function seedData() {
  const Recipe = fileModels['Recipe'];
  const IngredientAlias = fileModels['IngredientAlias'];
  const Category = fileModels['Category'];
  const User = fileModels['User'];

  // 1. 默认分类（小程序只展示前 4 个，第 5 个默认停用）
  let defaultCategories = [];
  if (Category && Category.data.length === 0) {
    defaultCategories = [
      { name: '家常菜', icon: '🍲', sort: 1, enabled: true },
      { name: '快手菜', icon: '⚡', sort: 2, enabled: true },
      { name: '减脂餐', icon: '🥗', sort: 3, enabled: true },
      { name: '儿童餐', icon: '👶', sort: 4, enabled: true },
      { name: '硬菜大餐', icon: '🍖', sort: 5, enabled: false }
    ];
    Category.insertMany(defaultCategories);
    console.log('[FileDB] 导入默认分类:', defaultCategories.length, '条');
  } else if (Category) {
    defaultCategories = Category.data;
  }

  // 2. 预置菜谱（关联分类）
  if (Recipe && Recipe.data.length === 0) {
    const presetRecipes = require('./seed-data');

    // 给预置菜谱打上分类（按食材特征简单匹配）
    if (defaultCategories.length > 0) {
      const findCatId = (name) => {
        const c = defaultCategories.find(c => c.name === name);
        return c ? c._id : '';
      };
      const homeId = findCatId('家常菜');
      const quickId = findCatId('快手菜');
      const dietId = findCatId('减脂餐');

      // 番茄炒蛋、番茄蛋汤 → 家常 + 快手
      if (presetRecipes[0]) {
        presetRecipes[0].categoryId = homeId || quickId;
        presetRecipes[0].isFeatured = true;
      }
      // 土豆炖排骨 → 家常
      if (presetRecipes[1]) {
        presetRecipes[1].categoryId = homeId;
        presetRecipes[1].isFeatured = true;
      }
      // 西兰花炒鸡胸肉 → 减脂
      if (presetRecipes[2]) {
        presetRecipes[2].categoryId = dietId;
        presetRecipes[2].isFeatured = true;
      }
      // 麻婆豆腐 → 家常
      if (presetRecipes[3]) {
        presetRecipes[3].categoryId = homeId;
        presetRecipes[3].isFeatured = true;
      }
    }

    Recipe.insertMany(presetRecipes);
    console.log('[FileDB] 导入预置菜谱:', presetRecipes.length, '条');
  }

  // 2.1 回填已有菜谱缺失的 categoryId（按菜名/食材特征匹配）
  if (Recipe && Category && Category.data.length > 0) {
    const findCatId = (name) => {
      const c = Category.data.find(c => c.name === name);
      return c ? c._id : '';
    };
    const homeId = findCatId('家常菜');
    const quickId = findCatId('快手菜');
    const dietId = findCatId('减脂餐');
    const hardId = findCatId('硬菜大餐');
    const kidId = findCatId('儿童餐');

    // 菜名关键词 → 分类映射
    const rules = [
      { keywords: ['龙虾', '螃蟹', '蟹', '牛肉', '排骨', '大餐', '硬菜'], catId: hardId },
      { keywords: ['鸡胸肉', '西兰花', '减脂', '沙拉', '低卡', '轻食'], catId: dietId },
      { keywords: ['麻婆豆腐', '番茄炒蛋', '土豆炖', '宫保', '家常'], catId: homeId },
      { keywords: ['快手', '炒饭', '炒面', '简餐', '15分钟'], catId: quickId },
      { keywords: ['儿童', '宝宝', '蒸蛋', '肉饼', '丸子'], catId: kidId }
    ];

    let updated = 0;
    Recipe.data.forEach(recipe => {
      if (recipe.categoryId) return; // 已有分类跳过
      const dishName = (recipe.content?.dishes?.[0]?.name || '').trim();
      const ings = (recipe.ingredients || []).join(' ');
      const text = dishName + ' ' + ings;
      for (const rule of rules) {
        if (rule.catId && rule.keywords.some(k => text.includes(k))) {
          recipe.categoryId = rule.catId;
          updated++;
          break;
        }
      }
    });
    if (updated > 0) {
      Recipe._save();
      console.log('[FileDB] 回填菜谱分类:', updated, '条');
    }
  }

  // 2.2 给预置菜谱（source=1）补充 isFeatured=true（仅对未设置过的菜谱）
  if (Recipe) {
    let featuredUpdated = 0;
    Recipe.data.forEach(recipe => {
      if (recipe.source === 1 && recipe.isFeatured === undefined) {
        recipe.isFeatured = true;
        featuredUpdated++;
      }
    });
    if (featuredUpdated > 0) {
      Recipe._save();
      console.log('[FileDB] 标记预置菜谱为精选:', featuredUpdated, '条');
    }
  }

  // 2.3 确保第 5 个分类（硬菜大餐）默认停用（仅对未设置过 enabled 的分类）
  if (Category) {
    let catUpdated = 0;
    Category.data.forEach(cat => {
      if (cat.name === '硬菜大餐' && cat.sort === 5 && cat.enabled === true) {
        // 仅在首次升级时停用，已手动启用的保持
        if (!cat._featuredMigrated) {
          cat.enabled = false;
          cat._featuredMigrated = true;
          catUpdated++;
        }
      }
    });
    if (catUpdated > 0) {
      Category._save();
      console.log('[FileDB] 停用第5个分类（硬菜大餐）:', catUpdated, '条');
    }
  }

  // 3. 食材同义词
  if (IngredientAlias && IngredientAlias.data.length === 0) {
    const aliases = [
      { aliasName: '西红柿', canonicalName: '番茄' },
      { aliasName: '土豆', canonicalName: '马铃薯' },
      { aliasName: '洋芋', canonicalName: '马铃薯' },
      { aliasName: '地瓜', canonicalName: '红薯' },
      { aliasName: '大白菜', canonicalName: '白菜' },
      { aliasName: '小葱', canonicalName: '葱' },
      { aliasName: '香葱', canonicalName: '葱' },
      { aliasName: '大葱', canonicalName: '葱' }
    ];
    IngredientAlias.insertMany(aliases);
    console.log('[FileDB] 导入食材同义词:', aliases.length, '条');
  }

  // 4. 默认管理员账号
  if (User) {
    const adminExists = User.data.find(u => u.role === 'admin' || u.role === 'super_admin');
    if (!adminExists) {
      User.create({
        openid: 'admin_root',
        nickName: '超级管理员',
        username: 'admin',
        password: 'admin123',
        role: 'super_admin',
        vipLevel: 3,
        freeCount: 9999
      });
      console.log('[FileDB] 创建默认管理员账号: admin / admin123');
    }
  }

  // 5. 食材营养库种子数据
  // 显式 require 确保模型已注册到 fileModels
  require('../models/Ingredient');
  const Ingredient = fileModels['Ingredient'];
  if (Ingredient && Ingredient.data.length === 0) {
    try {
      const { presetIngredients } = require('./seed-ingredients');
      Ingredient.insertMany(presetIngredients);
      console.log('[FileDB] 导入食材营养库:', presetIngredients.length, '条');
    } catch (err) {
      console.warn('[FileDB] 食材营养库导入失败:', err.message);
    }
  }
}

module.exports = { createModel, fileModels, seedData };
