/**
 * CSV数据处理脚本
 * 处理浙江和安徽的CSV文件，生成云函数导入代码
 */

const fs = require('fs');
const path = require('path');

// 配置信息
const CONFIG = {
  // 数据源目录
  dataDir: 'D:/高考数据',
  
  // 输出目录
  outputDir: './output/gaokao_data',
  
  // 字段映射（中文 -> 英文）
  fieldMapping: {
    '院校名称': 'university',
    '专业名称': 'major',
    '省份': 'province',
    '年份': 'year',
    '最低分': 'minScore',
    '最高分': 'maxScore',
    '平均分': 'avgScore',
    '最低位次': 'minRank',
    '批次': 'batch',
    '选科要求': 'subjectRequirement'
  },
  
  // 省份映射（文件夹名 -> 标准省份名）
  provinceMapping: {
    '安徽': '安徽',
    '浙江': '浙江'
  }
};

/**
 * 读取CSV文件
 */
function parseCSV(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
    let buffer = '';
    let headers = null;
    
    stream.on('data', (chunk) => {
      buffer += chunk;
      const lines = buffer.split('\n');
      buffer = lines.pop(); // 保留不完整的行
      
      for (const line of lines) {
        if (!line.trim()) continue;
        
        // 简单的CSV解析（处理逗号分隔和引号）
        const fields = parseCSVLine(line);
        
        if (!headers) {
          headers = fields;
          continue;
        }
        
        if (fields.length === headers.length) {
          const row = {};
          headers.forEach((header, index) => {
            row[header.trim()] = fields[index].trim();
          });
          results.push(row);
        }
      }
    });
    
    stream.on('end', () => {
      // 处理最后一行
      if (buffer.trim() && headers) {
        const fields = parseCSVLine(buffer);
        if (fields.length === headers.length) {
          const row = {};
          headers.forEach((header, index) => {
            row[header.trim()] = fields[index].trim();
          });
          results.push(row);
        }
      }
      resolve(results);
    });
    
    stream.on('error', reject);
  });
}

/**
 * 解析CSV行（处理引号内的逗号）
 */
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  
  result.push(current);
  return result;
}

/**
 * 转换数据格式
 */
function transformData(rawData, province) {
  return rawData.map(row => {
    const transformed = {};
    
    // 应用字段映射
    for (const [csvField, dbField] of Object.entries(CONFIG.fieldMapping)) {
      if (row[csvField] !== undefined) {
        transformed[dbField] = row[csvField];
      }
    }
    
    // 确保省份字段正确
    if (!transformed.province) {
      transformed.province = province;
    }
    
    // 数据类型转换
    if (transformed.year) transformed.year = parseInt(transformed.year);
    if (transformed.minScore) transformed.minScore = parseFloat(transformed.minScore);
    if (transformed.maxScore) transformed.maxScore = parseFloat(transformed.maxScore);
    if (transformed.avgScore) transformed.avgScore = parseFloat(transformed.avgScore);
    if (transformed.minRank) transformed.minRank = parseInt(transformed.minRank);
    
    // 添加元数据
    transformed.dataSource = 'import';
    transformed.importedAt = new Date().toISOString();
    transformed.updateTime = new Date().toISOString().slice(0, 10);
    
    return transformed;
  }).filter(item => item.university && item.major && item.year);
}

/**
 * 生成云函数导入代码
 */
function generateImportCode(data, batchSize = 100) {
  const batches = [];
  for (let i = 0; i < data.length; i += batchSize) {
    batches.push(data.slice(i, i + batchSize));
  }
  
  let code = `// 自动生成的导入代码
// 使用方法：在微信开发者工具的云函数控制台中执行

const cloud = require('wx-server-sdk')
cloud.init({
  env: 'lanfanqie-d8go1l51d56f44d20'
})

const db = cloud.database()

async function importBatch(batchData) {
  const results = {
    success: 0,
    failed: 0,
    errors: []
  }

  for (const data of batchData) {
    try {
      // 检查是否已存在
      const existing = await db.collection('admission_scores')
        .where({
          university: data.university,
          major: data.major,
          province: data.province,
          year: data.year
        })
        .get()

      if (existing.data.length > 0) {
        // 更新
        await db.collection('admission_scores')
          .doc(existing.data[0]._id)
          .update({
            data: {
              ...data,
              updatedAt: db.serverDate()
            }
          })
      } else {
        // 新增
        await db.collection('admission_scores')
          .add({
            data: {
              ...data,
              createdAt: db.serverDate(),
              updatedAt: db.serverDate()
            }
          })
      }
      results.success++
    } catch (err) {
      results.failed++
      results.errors.push(\`\${data.university}-\${data.major}: \${err.message}\`)
    }
  }

  return results
}

// 导入数据
async function importAll() {
  console.log('开始导入高考数据...')
  
`;

  batches.forEach((batch, index) => {
    code += `
  // 批次 ${index + 1}
  console.log('导入批次 ${index + 1}/${batches.length}...')
  const batch${index + 1} = ${JSON.stringify(batch, null, 2)}
  const result${index + 1} = await importBatch(batch${index + 1})
  console.log('批次 ${index + 1} 结果:', result${index + 1})
`;
  });

  code += `
  console.log('所有批次导入完成')
}

importAll().catch(console.error)
`;

  return code;
}

/**
 * 主函数
 */
async function main() {
  try {
    console.log('开始处理CSV数据...');
    
    // 创建输出目录
    if (!fs.existsSync(CONFIG.outputDir)) {
      fs.mkdirSync(CONFIG.outputDir, { recursive: true });
    }
    
    let allData = [];
    
    // 处理浙江数据
    const zhejiangFile = path.join(CONFIG.dataDir, '浙江/浙江省2023-2025年本科批次投档分数线.csv');
    if (fs.existsSync(zhejiangFile)) {
      console.log('处理浙江数据...');
      const zhejiangRaw = await parseCSV(zhejiangFile);
      const zhejiangData = transformData(zhejiangRaw, '浙江');
      console.log(`  浙江数据: ${zhejiangData.length} 条`);
      allData = allData.concat(zhejiangData);
    }
    
    // 处理安徽数据
    const anhuiFile = path.join(CONFIG.dataDir, '安徽/安徽省本科批次投档线数据.csv');
    if (fs.existsSync(anhuiFile)) {
      console.log('处理安徽数据...');
      const anhuiRaw = await parseCSV(anhuiFile);
      const anhuiData = transformData(anhuiRaw, '安徽');
      console.log(`  安徽数据: ${anhuiData.length} 条`);
      allData = allData.concat(anhuiData);
    }
    
    console.log(`\n总共处理 ${allData.length} 条数据`);
    
    // 保存处理后的数据
    const outputFile = path.join(CONFIG.outputDir, 'gaokao_data.json');
    fs.writeFileSync(outputFile, JSON.stringify(allData, null, 2));
    console.log(`数据已保存到: ${outputFile}`);
    
    // 按省份统计
    const stats = {};
    allData.forEach(item => {
      const province = item.province || '未知';
      stats[province] = (stats[province] || 0) + 1;
    });
    
    console.log('\n按省份统计:');
    Object.entries(stats).forEach(([province, count]) => {
      console.log(`  ${province}: ${count} 条`);
    });
    
    // 按年份统计
    const yearStats = {};
    allData.forEach(item => {
      const year = item.year || '未知';
      yearStats[year] = (yearStats[year] || 0) + 1;
    });
    
    console.log('\n按年份统计:');
    Object.entries(yearStats).sort().forEach(([year, count]) => {
      console.log(`  ${year}: ${count} 条`);
    });
    
    // 生成导入代码
    console.log('\n生成导入代码...');
    const importCode = generateImportCode(allData);
    const importCodeFile = path.join(CONFIG.outputDir, 'import_gaokao_data.js');
    fs.writeFileSync(importCodeFile, importCode);
    console.log(`导入代码已保存到: ${importCodeFile}`);
    
    console.log('\n数据处理完成！');
    console.log('下一步操作:');
    console.log('1. 在微信开发者工具中打开云函数控制台');
    console.log('2. 创建新的云函数或使用现有的importData云函数');
    console.log('3. 将生成的导入代码复制到云函数中执行');
    console.log('4. 或者使用云函数的import接口批量导入数据');
    
  } catch (err) {
    console.error('处理失败:', err);
  }
}

// 运行主函数
main();