/**
 * 专业分数线数据导入工具
 * 使用方法：
 * 1. 准备数据文件（CSV或JSON格式）
 * 2. 修改下面的配置
 * 3. 运行脚本：node import_major_scores.js
 */

const fs = require('fs');
const path = require('path');

// 配置信息
const CONFIG = {
  // 数据文件路径
  dataFile: './data/major_scores_2023_2025.csv',
  
  // 输出文件路径（用于云函数导入）
  outputFile: './output/major_scores_import.json',
  
  // 批量导入大小
  batchSize: 100,
  
  // 数据字段映射（根据你的CSV文件调整）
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
    '选科要求': 'subjectRequirement',
    '招生计划': 'planCount',
    '实际录取': 'actualCount'
  }
};

/**
 * 解析CSV文件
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
function transformData(rawData) {
  return rawData.map(row => {
    const transformed = {};
    
    // 应用字段映射
    for (const [csvField, dbField] of Object.entries(CONFIG.fieldMapping)) {
      if (row[csvField] !== undefined) {
        transformed[dbField] = row[csvField];
      }
    }
    
    // 数据类型转换
    if (transformed.year) transformed.year = parseInt(transformed.year);
    if (transformed.minScore) transformed.minScore = parseFloat(transformed.minScore);
    if (transformed.maxScore) transformed.maxScore = parseFloat(transformed.maxScore);
    if (transformed.avgScore) transformed.avgScore = parseFloat(transformed.avgScore);
    if (transformed.minRank) transformed.minRank = parseInt(transformed.minRank);
    if (transformed.planCount) transformed.planCount = parseInt(transformed.planCount);
    if (transformed.actualCount) transformed.actualCount = parseInt(transformed.actualCount);
    
    // 添加元数据
    transformed.dataSource = 'import';
    transformed.importedAt = new Date().toISOString();
    
    return transformed;
  });
}

/**
 * 分批处理数据
 */
function batchData(data, batchSize) {
  const batches = [];
  for (let i = 0; i < data.length; i += batchSize) {
    batches.push(data.slice(i, i + batchSize));
  }
  return batches;
}

/**
 * 生成云函数导入代码
 */
function generateImportCode(batches) {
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
      const existing = await db.collection('major_admission_scores')
        .where({
          university: data.university,
          major: data.major,
          province: data.province,
          year: data.year
        })
        .get()

      if (existing.data.length > 0) {
        // 更新
        await db.collection('major_admission_scores')
          .doc(existing.data[0]._id)
          .update({
            data: {
              ...data,
              updatedAt: db.serverDate()
            }
          })
      } else {
        // 新增
        await db.collection('major_admission_scores')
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
  console.log('开始导入专业分数线数据...')
  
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
    console.log('开始处理专业分数线数据...');
    
    // 检查数据文件是否存在
    if (!fs.existsSync(CONFIG.dataFile)) {
      console.error(`数据文件不存在: ${CONFIG.dataFile}`);
      console.log('请准备包含以下字段的CSV文件:');
      console.log('院校名称,专业名称,省份,年份,最低分,最高分,平均分,最低位次,批次,选科要求,招生计划,实际录取');
      return;
    }
    
    // 读取并解析CSV文件
    console.log('读取数据文件...');
    const rawData = await parseCSV(CONFIG.dataFile);
    console.log(`读取到 ${rawData.length} 条原始数据`);
    
    // 转换数据格式
    console.log('转换数据格式...');
    const transformedData = transformData(rawData);
    console.log(`转换完成，有效数据 ${transformedData.length} 条`);
    
    // 分批处理
    console.log('分批处理数据...');
    const batches = batchData(transformedData, CONFIG.batchSize);
    console.log(`分为 ${batches.length} 个批次，每批 ${CONFIG.batchSize} 条`);
    
    // 创建输出目录
    const outputDir = path.dirname(CONFIG.outputFile);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    // 保存处理后的数据
    console.log('保存处理后的数据...');
    fs.writeFileSync(CONFIG.outputFile, JSON.stringify(transformedData, null, 2));
    console.log(`数据已保存到: ${CONFIG.outputFile}`);
    
    // 生成导入代码
    console.log('生成导入代码...');
    const importCode = generateImportCode(batches);
    const importCodeFile = path.join(outputDir, 'import_code.js');
    fs.writeFileSync(importCodeFile, importCode);
    console.log(`导入代码已保存到: ${importCodeFile}`);
    
    console.log('\n处理完成！');
    console.log('下一步操作:');
    console.log('1. 在微信开发者工具中打开云函数控制台');
    console.log('2. 创建新的云函数或使用现有的major_scores云函数');
    console.log('3. 将生成的导入代码复制到云函数中执行');
    console.log('4. 或者使用云函数的batchImport接口批量导入数据');
    
  } catch (err) {
    console.error('处理失败:', err);
  }
}

// 运行主函数
main();