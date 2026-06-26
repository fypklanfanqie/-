# 专业分数线数据导入工具

## 概述

本工具用于将专业分数线数据导入到微信小程序的云开发数据库中。

## 数据要求

### 数据格式

支持CSV格式，文件编码为UTF-8。

### 必需字段

| 字段名 | 说明 | 示例 |
|--------|------|------|
| 院校名称 | 学校全称 | 北京大学 |
| 专业名称 | 专业全称 | 计算机科学与技术 |
| 省份 | 招生省份 | 北京 |
| 年份 | 录取年份 | 2023 |
| 最低分 | 最低录取分数线 | 680 |

### 可选字段

| 字段名 | 说明 | 示例 |
|--------|------|------|
| 最高分 | 最高录取分数线 | 690 |
| 平均分 | 平均录取分数线 | 685 |
| 最低位次 | 最低录取位次 | 100 |
| 批次 | 录取批次 | 本科一批 |
| 选科要求 | 选科要求 | 物理 |
| 招生计划 | 招生计划人数 | 10 |
| 实际录取 | 实际录取人数 | 10 |

## 使用方法

### 1. 准备数据文件

将你的数据保存为CSV格式，放在 `data/` 目录下。

示例文件：`sample_data.csv`

### 2. 修改配置

编辑 `import_major_scores.js` 文件中的 `CONFIG` 对象：

```javascript
const CONFIG = {
  // 数据文件路径
  dataFile: './data/your_data.csv',
  
  // 输出文件路径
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
    // ... 其他字段映射
  }
};
```

### 3. 运行导入工具

```bash
cd tools
node import_major_scores.js
```

### 4. 导入数据到云函数

工具会生成两个文件：
- `output/major_scores_import.json` - 处理后的数据
- `output/import_code.js` - 云函数导入代码

#### 方法一：使用云函数控制台

1. 在微信开发者工具中打开云函数控制台
2. 创建或使用现有的 `major_scores` 云函数
3. 将 `import_code.js` 中的代码复制到云函数中
4. 部署并执行云函数

#### 方法二：使用云函数API

在小程序前端调用云函数：

```javascript
wx.cloud.callFunction({
  name: 'major_scores',
  data: {
    action: 'batchImport',
    dataList: yourDataArray
  }
}).then(res => {
  console.log('导入结果:', res.result)
})
```

## 数据库结构

数据存储在 `major_admission_scores` 集合中，包含以下字段：

```javascript
{
  _id: '自动生成',
  university: '院校名称',
  major: '专业名称',
  province: '省份',
  year: 2023,
  minScore: 680,
  maxScore: 690,
  avgScore: 685,
  minRank: 100,
  batch: '本科一批',
  subjectRequirement: '物理',
  planCount: 10,
  actualCount: 10,
  dataSource: 'import',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z'
}
```

## 数据来源建议

### 1. 官方渠道

- 各省教育考试院官网
- 教育部阳光高考平台
- 各高校招生官网

### 2. 数据格式转换

如果数据来源格式不同，可以修改 `fieldMapping` 配置。

### 3. 数据清洗

建议在导入前进行数据清洗：
- 统一院校名称（去除空格、统一简称）
- 统一专业名称（使用教育部标准专业名称）
- 验证数据完整性

## 注意事项

1. **数据量限制**：云函数单次调用有数据量限制，建议分批导入
2. **数据去重**：工具会自动检查重复数据，避免重复导入
3. **数据更新**：已存在的数据会被更新，不会创建重复记录
4. **编码格式**：CSV文件必须使用UTF-8编码

## 故障排除

### 问题：导入失败

检查：
1. 数据文件路径是否正确
2. CSV文件编码是否为UTF-8
3. 字段映射是否正确
4. 云函数是否已部署

### 问题：数据不完整

检查：
1. 必需字段是否都有值
2. 数据类型是否正确（数字字段不能有非数字字符）
3. 年份是否为2023、2024、2025

### 问题：查询速度慢

建议：
1. 为常用查询字段创建数据库索引
2. 使用分页查询，避免一次性加载大量数据
3. 对于频繁查询的数据，考虑使用缓存

## 扩展功能

### 添加新字段

1. 在云函数中修改数据结构
2. 更新字段映射
3. 重新导入数据

### 添加数据验证

在 `transformData` 函数中添加数据验证逻辑：

```javascript
// 验证分数范围
if (transformed.minScore < 0 || transformed.minScore > 750) {
  throw new Error(`分数超出范围: ${transformed.minScore}`);
}
```

### 添加数据统计

在云函数中添加统计功能：
- 各省份数据覆盖率
- 各年份数据完整性
- 数据质量报告