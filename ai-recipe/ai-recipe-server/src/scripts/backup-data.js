/**
 * backup-data.js — data/ 目录自动备份
 * 用法：
 *   手动：npm run backup
 *   自动：app.js 启动后每 24 小时执行一次
 * 策略：每次备份生成 data/backup/YYYY-MM-DD_HHmm/ 快照，仅保留最近 7 份
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../data');
const BACKUP_ROOT = path.join(DATA_DIR, 'backup');
const KEEP_COUNT = 7;

function pad(n) { return String(n).padStart(2, '0'); }

function runBackup() {
  if (!fs.existsSync(DATA_DIR)) {
    console.warn('[Backup] data 目录不存在，跳过备份');
    return null;
  }

  const now = new Date();
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
  const targetDir = path.join(BACKUP_ROOT, stamp);
  fs.mkdirSync(targetDir, { recursive: true });

  // 只备份顶层 JSON 数据文件（不递归备份 backup 目录本身）
  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.json'));
  for (const f of files) {
    fs.copyFileSync(path.join(DATA_DIR, f), path.join(targetDir, f));
  }

  // 清理旧备份：按目录名（时间戳）排序，仅保留最近 KEEP_COUNT 份
  const backups = fs.readdirSync(BACKUP_ROOT)
    .filter(name => fs.statSync(path.join(BACKUP_ROOT, name)).isDirectory())
    .sort();
  while (backups.length > KEEP_COUNT) {
    const oldest = backups.shift();
    const oldestDir = path.join(BACKUP_ROOT, oldest);
    for (const f of fs.readdirSync(oldestDir)) {
      fs.unlinkSync(path.join(oldestDir, f));
    }
    fs.rmdirSync(oldestDir);
  }

  console.log(`[Backup] 完成：${files.length} 个文件 → data/backup/${stamp}（保留最近 ${KEEP_COUNT} 份）`);
  return targetDir;
}

// 直接执行：npm run backup
if (require.main === module) {
  runBackup();
}

module.exports = { runBackup };
