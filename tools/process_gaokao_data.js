/**
 * 高考数据处理脚本
 * 将不同格式的高考数据文件统一转换为JSON格式，准备导入云数据库
 */

const fs = require('fs');
const path = require('path');

// 配置信息
const CONFIG = {
  // 数据源目录
  dataDir: 'D:/高考数据',
  
  // 输出目录
  outputDir: './output/gaokao_data',
  
  // 支持的文件格式
  supportedFormats: ['.csv', '.xlsx', '.xls', '.pdf'],
  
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
    '河北': '河北',
    '江苏': '江苏',
    '辽宁': '辽宁',
    '山东': '山东',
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
 * 读取Excel文件（需要安装xlsx库）
 */
async function parseExcel(filePath) {
  try {
    // 动态导入xlsx库
    const XLSX = require('xlsx');
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    return data;
  } catch (err) {
    console.error(`读取Excel文件失败 ${filePath}:`, err.message);
    return [];
  }
}

/**
 * 读取PDF文件（需要安装pdf-parse库）
 */
async function parsePDF(filePath) {
  try {
    // 动态导入pdf-parse库
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    
    // 简单的文本解析（假设表格格式）
    const lines = data.text.split('\n').filter(line => line.trim());
    const results = [];
    
    // 跳过标题行，解析数据行
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const fields = line.split(/\s+/).filter(field => field.trim());
      
      if (fields.length >= 8) {
        results.push({
          '院校名称': fields[0],
          '专业名称': fields[1],
          '省份': fields[2],
          '年份': fields[3],
          '最低分': fields[4],
          '最高分': fields[5],
          '平均分': fields[6],
          '最低位次': fields[7],
          '批次': fields[8] || '普通本科批',
          '选科要求': fields[9] || ''
        });
      }
    }
    
    return results;
  } catch (err) {
    console.error(`读取PDF文件失败 ${filePath}:`, err.message);
    return [];
  }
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
 * 处理单个文件
 */
async function processFile(filePath, province) {
  const ext = path.extname(filePath).toLowerCase();
  let rawData = [];
  
  console.log(`处理文件: ${filePath}`);
  
  switch (ext) {
    case '.csv':
      rawData = await parseCSV(filePath);
      break;
    case '.xlsx':
    case '.xls':
      rawData = await parseExcel(filePath);
      break;
    case '.pdf':
      rawData = await parsePDF(filePath);
      break;
    default:
      console.log(`不支持的文件格式: ${ext}`);
      return [];
  }
  
  console.log(`  读取到 ${rawData.length} 条原始数据`);
  
  const transformedData = transformData(rawData, province);
  console.log(`  转换后有效数据 ${transformedData.length} 条`);
  
  return transformedData;
}

/**
 * 处理省份目录
 */
async function processProvinceDir(provinceDir) {
  const provinceName = path.basename(provinceDir);
  const province = CONFIG.provinceMapping[provinceName] || provinceName;
  
  console.log(`\n处理省份: ${provinceName}`);
  
  const files = fs.readdirSync(provinceDir);
  let allData = [];
  
  for (const file of files) {
    const filePath = path.join(provinceDir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isFile()) {
      const ext = path.extname(file).toLowerCase();
      if (CONFIG.supportedFormats.includes(ext)) {
        const data = await processFile(filePath, province);
        allData = allData.concat(data);
      }
    } else if (stat.isDirectory()) {
      // 处理子目录（如辽宁/2024_history/）
      const subFiles = fs.readdirSync(filePath);
      for (const subFile of subFiles) {
        const subFilePath = path.join(filePath, subFile);
        const subStat = fs.statSync(subFilePath);
        if (subStat.isFile()) {
          const ext = path.extname(subFile).toLowerCase();
          if (CONFIG.supportedFormats.includes(ext)) {
            const data = await processFile(subFilePath, province);
            allData = allData.concat(data);
          }
        }
      }
    }
  }
  
  return allData;
}

/**
 * 主函数
 */
async function main() {
  try {
    console.log('开始处理高考数据...');
    
    // 创建输出目录
    if (!fs.existsSync(CONFIG.outputDir)) {
      fs.mkdirSync(CONFIG.outputDir, { recursive: true });
    }
    
    // 获取所有省份目录
    const entries = fs.readdirSync(CONFIG.dataDir);
    const provinceDirs = entries.filter(entry => {
      const fullPath = path.join(CONFIG.dataDir, entry);
      return fs.statSync(fullPath).isDirectory();
    });
    
    console.log(`找到 ${provinceDirs.length} 个省份目录`);
    
    let allData = [];
    
    // 处理每个省份
    for (const provinceDir of provinceDirs) {
      const fullPath = path.join(CONFIG.dataDir, provinceDir);
      const data = await processProvinceDir(fullPath);
      allData = allData.concat(data);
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
    
    console.log('\n数据处理完成！');
    console.log('下一步: 使用云函数导入数据到云端数据库');
    
  } catch (err) {
    console.error('处理失败:', err);
  }
}

// 运行主函数
main();