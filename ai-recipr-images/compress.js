const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const TARGET_MAX_KB = 50; // 目标：每张 < 50KB
const MAX_DIMENSION = 750; // 手机屏幕宽度足够

async function compressImage(inputPath) {
  const relPath = path.relative(__dirname, inputPath);
  const outputPath = inputPath.replace(/\.png$/i, '.jpg');
  const originalSize = fs.statSync(inputPath).size;

  // 读取并缩放
  const image = sharp(inputPath).resize(MAX_DIMENSION, MAX_DIMENSION, {
    fit: 'inside',
    withoutEnlargement: true
  });

  // 迭代降低质量，直到 < TARGET_MAX_KB 或质量降到 30
  let quality = 72;
  let buffer;
  while (quality >= 30) {
    buffer = await image.clone().jpeg({ quality, progressive: true, mozjpeg: true }).toBuffer();
    if (buffer.length / 1024 <= TARGET_MAX_KB) break;
    quality -= 8;
  }

  fs.writeFileSync(outputPath, buffer);
  const newSize = buffer.length;
  const ratio = ((1 - newSize / originalSize) * 100).toFixed(1);
  console.log(`${relPath}: ${(originalSize/1024).toFixed(1)}KB -> ${(newSize/1024).toFixed(1)}KB (q=${quality}, -${ratio}%)`);
  return { originalSize, newSize };
}

async function main() {
  const dirs = ['.', 'Classification', 'more'];
  let totalOriginal = 0, totalNew = 0;

  for (const dir of dirs) {
    const fullDir = path.join(__dirname, dir);
    const files = fs.readdirSync(fullDir).filter(f => /\.png$/i.test(f));
    for (const file of files) {
      const result = await compressImage(path.join(fullDir, file));
      totalOriginal += result.originalSize;
      totalNew += result.newSize;
    }
  }

  console.log('\n========== 汇总 ==========');
  console.log(`原始总大小: ${(totalOriginal/1024).toFixed(1)} KB`);
  console.log(`压缩后总大小: ${(totalNew/1024).toFixed(1)} KB`);
  console.log(`总体压缩率: ${((1-totalNew/totalOriginal)*100).toFixed(1)}%`);
}

main().catch(console.error);
