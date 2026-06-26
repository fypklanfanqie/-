# 云函数开发说明

## 云函数列表

本项目包含以下云函数：

### 1. admission - 录取数据查询
- **功能**：查询录取数据、获取省份列表、院校列表、专业列表、统计信息
- **使用方式**：前端调用，支持多种查询条件

### 2. fetchUniversityList - 院校列表抓取
- **功能**：从百度高考API获取全国本科院校列表
- **数据来源**：百度高考API (https://gaokao.baidu.com)
- **使用方式**：后台运行，自动抓取院校信息

### 3. fetchSchoolScores - 录取分数抓取
- **功能**：根据院校ID抓取该校在全国所有省份、所有专业的历史录取分数
- **数据来源**：百度高考API
- **使用方式**：后台运行，自动抓取录取数据

### 4. triggerFetchAll - 全量抓取触发
- **功能**：串联fetchUniversityList和fetchSchoolScores，实现一键启动全量抓取
- **使用方式**：手动触发，支持分批执行

### 5. initDatabase - 数据库初始化
- **功能**：初始化数据库集合和索引
- **使用方式**：首次部署时运行

### 6. importData - 数据导入
- **功能**：批量导入录取数据
- **使用方式**：手动导入示例数据

## 部署说明

### 1. 环境准备
1. 在微信公众平台开通云开发
2. 获取云开发环境ID
3. 修改 `app.js` 中的 `env` 参数为实际环境ID

### 2. 部署云函数
1. 在微信开发者工具中，右键点击每个云函数文件夹
2. 选择"上传并部署：云端安装依赖"
3. 等待部署完成

### 3. 初始化数据库
1. 调用 `initDatabase` 云函数
2. 在云开发控制台手动创建索引：
   - `admission_scores` 集合的复合索引：`university + major + province + year`（唯一索引）
   - `admission_scores` 集合的复合索引：`province + year`
   - `admission_scores` 集合的单字段索引：`university`

## 数据采集流程

### 一键启动全量抓取
1. 调用 `triggerFetchAll` 云函数，action 参数为 'start'
2. 系统会自动：
   - 获取全国本科院校列表
   - 逐个抓取每个院校的录取数据
   - 记录抓取进度，支持断点续传

### 查看抓取进度
调用 `triggerFetchAll` 云函数，action 参数为 'status'

### 重置抓取进度
调用 `triggerFetchAll` 云函数，action 参数为 'reset'

## 数据结构

### admission_scores 集合
```json
{
  "_id": "自动生成",
  "year": 2024,
  "province": "湖南",
  "university": "北京大学",
  "major": "计算机科学与技术",
  "subjectRequirement": "物理",
  "batch": "本科批",
  "minScore": 678,
  "minRank": 345,
  "dataSource": "百度高考",
  "updateTime": "2025-07-20",
  "isComplete": true,
  "lastFetchTime": "2025-07-20T10:00:00.000Z"
}
```

### university_list 集合
```json
{
  "_id": "自动生成",
  "name": "北京大学",
  "schoolId": "baidu_123",
  "province": "北京",
  "city": "北京市",
  "schoolType": "综合类",
  "nature": "公办",
  "tags": ["双一流", "985", "211"],
  "source": "百度高考",
  "fetchComplete": true,
  "lastFetchTime": "2025-07-20T10:00:00.000Z",
  "createdAt": "2025-07-20T09:00:00.000Z",
  "updatedAt": "2025-07-20T10:00:00.000Z"
}
```

## 注意事项

1. **请求频率控制**：所有抓取云函数都设置了请求间隔（2-3秒），防止被封
2. **断点续传**：每成功抓取一条记录就立即写入数据库，下次运行可跳过已存在的记录
3. **错误处理**：如果某个页面解析失败，会记录错误并跳过，继续处理下一个
4. **数据验证**：只保存有效的数据记录，空值或异常数据会被过滤

## 手动数据导入

如果需要手动导入示例数据，可以调用 `importData` 云函数：

```javascript
// 调用示例
wx.cloud.callFunction({
  name: 'importData',
  data: {
    action: 'import',
    data: [
      {
        year: 2024,
        province: '湖南',
        university: '北京大学',
        major: '计算机科学与技术',
        subjectRequirement: '物理',
        batch: '本科批',
        minScore: 678,
        minRank: 345,
        dataSource: '湖南省教育考试院',
        updateTime: '2025-07-20'
      }
      // ... 更多数据
    ]
  }
})
```

## 故障排除

### 云函数调用失败
1. 检查云函数是否已正确部署
2. 检查云开发环境ID是否正确
3. 查看云函数日志获取详细错误信息

### 数据抓取失败
1. 检查网络连接
2. 查看云函数日志，确认错误原因
3. 如果是API限制，可以调整请求间隔

### 前端查询无结果
1. 确认数据库中已有数据
2. 检查查询条件是否正确
3. 确认云函数调用成功

## 更新日志

### v1.0.0 (2025-07-20)
- 初始版本发布
- 实现基础查询功能
- 添加数据采集功能