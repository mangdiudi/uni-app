/**
 * password.js — 管理员密码哈希工具（零依赖，Node 内置 crypto scrypt）
 * 存储格式：scrypt$<saltHex>$<hashHex>
 * 兼容策略：未带前缀的旧明文密码在登录校验通过后懒迁移为哈希
 */
const crypto = require('crypto');

const PREFIX = 'scrypt$';

/**
 * 生成密码哈希
 */
function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(plain), salt, 64).toString('hex');
  return `${PREFIX}${salt}$${hash}`;
}

/**
 * 校验密码（兼容明文旧数据）
 * @returns {{ ok: boolean, needsMigration: boolean }}
 */
function verifyPassword(stored, plain) {
  if (!stored) return { ok: false, needsMigration: false };
  if (String(stored).startsWith(PREFIX)) {
    const [, salt, hash] = String(stored).split('$');
    try {
      const candidate = crypto.scryptSync(String(plain), salt, 64);
      const expected = Buffer.from(hash, 'hex');
      return {
        ok: candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected),
        needsMigration: false
      };
    } catch (e) {
      return { ok: false, needsMigration: false };
    }
  }
  // 旧明文：比对成功则标记需要迁移
  return { ok: stored === plain, needsMigration: stored === plain };
}

module.exports = { hashPassword, verifyPassword };
