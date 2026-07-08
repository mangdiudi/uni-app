/**
 * 数据库种子脚本
 * 导入初始数据（商家类型、示例商家等）
 */
require('dotenv').config();

const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const MerchantType = require('../models/MerchantType');
const Merchant = require('../models/Merchant');
const Service = require('../models/Service');
const Staff = require('../models/Staff');
const Booking = require('../models/Booking');
const Message = require('../models/Message');
const FeatureFlag = require('../models/FeatureFlag');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/boka';

// 商家类型种子数据
const merchantTypeSeeds = [
  { name: '理发店', icon: 'icon-hair', color: '#E84393', status: 'active', sort: 1 },
  { name: '餐饮美食', icon: 'icon-food', color: '#FF7043', status: 'active', sort: 2 },
  { name: '足浴按摩', icon: 'icon-massage', color: '#00B894', status: 'active', sort: 3 },
  { name: '美容美甲', icon: 'icon-beauty', color: '#FD79A8', status: 'active', sort: 4 },
  { name: '健身运动', icon: 'icon-gym', color: '#0984E3', status: 'active', sort: 5 },
  { name: '休闲娱乐', icon: 'icon-fun', color: '#6C5CE7', status: 'active', sort: 6 },
  { name: '亲子教育', icon: 'icon-edu', color: '#6C5CE7', status: 'active', sort: 7 },
  { name: '更多服务', icon: 'icon-more', color: '#6C5CE7', status: 'active', sort: 8 }
];

const seed = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('[Seed] MongoDB 连接成功');

    // 1. 清空数据（谨慎操作）
    await Promise.all([
      MerchantType.deleteMany({}),
      Service.deleteMany({}),
      Staff.deleteMany({})
    ]);
    console.log('[Seed] 已清空旧数据');

    // 2. 导入商家类型
    const types = await MerchantType.insertMany(merchantTypeSeeds);
    console.log(`[Seed] 已导入 ${types.length} 个商家类型`);

    // 3. 确保管理员账号存在
    let admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      admin = await User.create({
        openid: 'admin_openid_001',
        nickName: '管理员',
        avatarUrl: '',
        phone: '',
        role: 'admin'
      });
      console.log('[Seed] 已创建管理员账号');
    } else {
      console.log('[Seed] 管理员账号已存在');
    }

    // 4. 确保示例商家用户
    let merchantUser = await User.findOne({ openid: 'merchant_openid_001' });
    if (!merchantUser) {
      merchantUser = await User.create({
        openid: 'merchant_openid_001',
        nickName: 'Tony设计师',
        avatarUrl: '',
        phone: '13900001111',
        role: 'merchant'
      });
      console.log('[Seed] 已创建示例商家用户');
    }

    // 5. 创建示例商家
    const hairType = types.find(t => t.name === '理发店');
    const foodType = types.find(t => t.name === '餐饮美食');
    const massageType = types.find(t => t.name === '足浴按摩');

    let merchant1 = await Merchant.findOne({ name: 'Studio Hair 潮剪工作室' });
    if (!merchant1) {
      merchant1 = await Merchant.create({
        userId: merchantUser._id,
        name: 'Studio Hair 潮剪工作室',
        typeId: hairType ? hairType._id : null,
        typeName: '理发店',
        phone: '010-12345678',
        address: '朝阳区三里屯太古里北区B1层',
        latitude: 39.9345,
        longitude: 116.4538,
        openTime: '10:00',
        closeTime: '22:00',
        description: 'Studio Hair 潮剪工作室，专业造型设计，让您焕然一新。',
        serviceTags: ['剪发', '烫发', '染发', '护理'],
        status: 'active',
        rating: 4.9,
        reviewCount: 256,
        timeSlots: ['10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00'],
        timeSlotConfig: { maxPerSlot: 3 }
      });
      console.log('[Seed] 已创建示例商家: Studio Hair');
    }

    // 6. 创建示例服务
    const existingServices = await Service.countDocuments({ merchantId: merchant1._id });
    if (existingServices === 0) {
      await Service.insertMany([
        { merchantId: merchant1._id, name: '精剪', price: 68, duration: 30, description: '资深设计师一对一精剪', status: 'active', sort: 1 },
        { merchantId: merchant1._id, name: '烫发', price: 288, duration: 120, description: '韩式纹理烫、空气烫等', status: 'active', sort: 2 },
        { merchantId: merchant1._id, name: '染发', price: 198, duration: 90, description: '进口染剂，色彩持久', status: 'active', sort: 3 },
        { merchantId: merchant1._id, name: '头皮护理', price: 128, duration: 45, description: '深层清洁头皮，滋养发根', status: 'active', sort: 4 }
      ]);
      console.log('[Seed] 已创建示例服务项目');
    }

    // 7. 创建示例技师
    const existingStaff = await Staff.countDocuments({ merchantId: merchant1._id });
    if (existingStaff === 0) {
      await Staff.insertMany([
        { merchantId: merchant1._id, name: 'Tony', title: '首席设计师', description: '10年美发经验', tags: ['首席', '潮流'], status: 'active', rating: 4.9, bookingCount: 328 },
        { merchantId: merchant1._id, name: 'Kevin', title: '资深设计师', description: '8年美发经验', tags: ['资深', '日系'], status: 'active', rating: 4.8, bookingCount: 256 },
        { merchantId: merchant1._id, name: 'Eric', title: '设计师', description: '5年美发经验', tags: ['设计师', '短发'], status: 'active', rating: 4.7, bookingCount: 168 }
      ]);
      console.log('[Seed] 已创建示例技师');
    }

    // 8. 初始化功能开关
    await FeatureFlag.getFlags();
    console.log('[Seed] 功能开关已初始化');

    console.log('\n[Seed] 数据初始化完成!');
    process.exit(0);
  } catch (err) {
    console.error('[Seed] 初始化失败:', err.message);
    console.error(err.stack);
    process.exit(1);
  }
};

seed();
