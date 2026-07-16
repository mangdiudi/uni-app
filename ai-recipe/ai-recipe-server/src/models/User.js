const { createModel } = require('../utils/fileDb');

module.exports = createModel('User', {
  defaults: {
    nickName: '微信用户',
    avatarUrl: '',
    phone: '',
    // 账号密码（仅管理员使用，普通用户不用）
    username: '',
    password: '',
    vipLevel: 0,
    freeCount: 5,
    role: 'user', // 'user' | 'admin' | 'super_admin'
    deletedAt: null
  }
});
