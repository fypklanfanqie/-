# 更新日志

## [1.1.0] - 2024-01-01

### 新增功能

#### 专业分数线查询
- 新增专业分数线查询功能，支持查询2023-2025年全国各大学各专业的录取分数线
- 新增查询类型选择器，用户可在"专业分数线"和"院校整体录取"之间切换
- 支持按省份、年份、院校、专业等条件查询
- 支持按分数范围、位次范围筛选
- 支持结果排序（按分数或位次升序/降序）

#### 数据管理
- 新增 `major_scores` 云函数，用于管理专业分数线数据
- 新增 `major_admission_scores` 数据库集合，存储专业分数线数据
- 支持单条数据导入和批量数据导入
- 提供数据导入工具，支持CSV格式数据导入

#### 文档和工具
- 新增专业分数线功能说明文档
- 新增数据导入工具使用说明
- 新增测试脚本，帮助验证功能

### 技术改进

#### 云函数优化
- 优化 `getUniversityRankData` 函数，使用分页查询避免数据截断
- 优化 `getStats` 函数，使用并行查询减少等待时间
- 增加云函数超时时间和内存配置

#### 前端优化
- 优化查询页面界面，添加查询类型选择
- 增加超时处理和重试机制
- 改进错误处理和用户提示

### 文件变更

#### 新增文件
- `cloudfunctions/major_scores/index.js` - 专业分数线云函数
- `cloudfunctions/major_scores/config.json` - 云函数配置
- `cloudfunctions/major_scores/package.json` - 云函数依赖
- `tools/import_major_scores.js` - 数据导入工具
- `tools/data/sample_data.csv` - 示例数据文件
- `tools/README.md` - 工具使用说明
- `tools/test_major_scores.js` - 测试脚本
- `docs/major_scores_feature.md` - 功能说明文档
- `CHANGELOG.md` - 更新日志

#### 修改文件
- `pages/query/query.js` - 添加查询类型切换逻辑
- `pages/query/query.wxml` - 添加查询类型选择界面
- `pages/query/query.wxss` - 添加查询类型选择样式
- `cloudfunctions/admission/index.js` - 优化云函数性能
- `cloudfunctions/admission/config.json` - 增加超时和内存配置

### 数据库结构

#### 新增集合：`major_admission_scores`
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

### 部署说明

1. **部署云函数**：
   - 在微信开发者工具中，右键点击 `cloudfunctions/major_scores` 文件夹
   - 选择"上传并部署：云端安装依赖"
   - 等待部署完成

2. **导入数据**：
   - 准备CSV格式的数据文件
   - 运行导入工具：`node tools/import_major_scores.js`
   - 将生成的导入代码复制到云函数中执行

3. **测试功能**：
   - 打开小程序，进入查询页面
   - 选择"专业分数线"查询类型
   - 测试查询功能

### 注意事项

1. **数据量限制**：云函数单次调用有数据量限制，建议分批导入数据
2. **数据一致性**：工具会自动检查重复数据，避免重复导入
3. **性能优化**：为常用查询字段创建数据库索引，提高查询性能
4. **用户体验**：查询时显示加载状态，查询失败时提供友好提示

## [1.0.0] - 2024-01-01

### 初始版本
- 基础查询功能
- 院校整体录取数据查询
- 省份、年份、院校、专业筛选
- 分页和排序功能
- 数据统计展示