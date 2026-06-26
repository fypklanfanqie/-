# 高考志愿查询小程序 - 数据采集指南

## 概述

本指南将帮助您完成全国高校录取数据的自动采集，确保数据库覆盖中国所有大学。

## 一、数据采集功能

### 1. 已实现的云函数

#### 1.1 `fetchUniversityList` - 院校列表抓取
- **功能**：从百度高考API获取全国本科院校列表
- **数据来源**：百度高考API (https://gaokao.baidu.com)
- **输出**：院校名称、院校ID、省份、城市、学校类型等
- **存储**：`university_list` 集合

#### 1.2 `fetchSchoolScores` - 录取分数抓取
- **功能**：根据院校ID抓取该校在全国所有省份、所有专业的历史录取分数
- **数据来源**：百度高考API
- **输出**：年份、省份、院校、专业、批次、最低分、最低位次
- **存储**：`admission_scores` 集合

#### 1.3 `triggerFetchAll` - 全量抓取触发
- **功能**：串联上述两个云函数，实现"一键启动全量抓取"
- **特点**：支持分批执行，每次处理3-5所院校
- **断点续传**：记录抓取进度，下次运行可继续

#### 1.4 `initDatabase` - 数据库初始化
- **功能**：初始化数据库集合和索引
- **作用**：首次部署时运行，确保数据结构正确

### 2. 数据结构

#### 2.1 `admission_scores` 集合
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

#### 2.2 `university_list` 集合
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

## 二、部署步骤

### 1. 环境准备
1. 在微信公众平台开通云开发
2. 获取云开发环境ID
3. 修改 `app.js` 中的 `env` 参数为实际环境ID

### 2. 部署云函数
1. 在微信开发者工具中，右键点击每个云函数文件夹
2. 选择"上传并部署：云端安装依赖"
3. 等待部署完成

**需要部署的云函数：**
- `admission`
- `fetchUniversityList`
- `fetchSchoolScores`
- `triggerFetchAll`
- `initDatabase`
- `importData`

### 3. 初始化数据库
1. 调用 `initDatabase` 云函数
2. 在云开发控制台手动创建索引：
   - `admission_scores` 集合的复合索引：`university + major + province + year`（唯一索引）
   - `admission_scores` 集合的复合索引：`province + year`
   - `admission_scores` 集合的单字段索引：`university`

## 三、启动数据采集

### 1. 一键启动全量抓取
```javascript
// 调用 triggerFetchAll 云函数
wx.cloud.callFunction({
  name: 'triggerFetchAll',
  data: {
    action: 'start'
  },
  success: res => {
    console.log('抓取结果:', res.result)
  },
  fail: err => {
    console.error('抓取失败:', err)
  }
})
```

### 2. 查看抓取进度
```javascript
// 调用 triggerFetchAll 云函数查看状态
wx.cloud.callFunction({
  name: 'triggerFetchAll',
  data: {
    action: 'status'
  },
  success: res => {
    console.log('抓取状态:', res.result)
  },
  fail: err => {
    console.error('获取状态失败:', err)
  }
})
```

### 3. 重置抓取进度
```javascript
// 调用 triggerFetchAll 云函数重置进度
wx.cloud.callFunction({
  name: 'triggerFetchAll',
  data: {
    action: 'reset'
  },
  success: res => {
    console.log('重置结果:', res.result)
  },
  fail: err => {
    console.error('重置失败:', err)
  }
})
```

## 四、数据采集流程

### 1. 自动采集流程
1. **院校列表抓取**：从百度高考API获取全国本科院校列表
2. **录取数据抓取**：遍历每个院校，抓取在全国所有省份、所有专业的录取数据
3. **数据存储**：严格按照 `admission_scores` 集合格式存储
4. **进度记录**：每成功抓取一条记录就立即写入数据库

### 2. 技术特点
- **请求频率控制**：所有抓取云函数都设置了请求间隔（2-3秒），防止被封
- **断点续传**：每成功抓取一条记录就立即写入数据库，下次运行可跳过已存在的记录
- **错误处理**：如果某个页面解析失败，会记录错误并跳过，继续处理下一个
- **数据验证**：只保存有效的数据记录，空值或异常数据会被过滤

### 3. 抓取状态
- **院校总数**：全国本科院校数量
- **已完成**：已成功抓取录取数据的院校数量
- **待处理**：尚未抓取的院校数量
- **数据总量**：已抓取的录取数据记录总数

## 五、前端功能

### 1. 数据查询
- 支持多条件组合查询
- 支持模糊查询和范围筛选
- 支持分页和排序

### 2. 数据展示
- 院校和专业信息
- 录取分数和位次
- 数据来源标注
- 更新时间显示
- **数据完整性标识**：显示"数据待补充"标签

### 3. 数据待补充标签
- 当 `isComplete` 为 `false` 或 `minRank` 为空时显示
- 提醒用户该数据可能不完整
- 颜色：黄色背景，深黄色文字

## 六、注意事项

### 1. 数据来源
**重要提醒**：所有录取数据必须使用2023、2024、2025年真实数据，数据来源限于：
1. 百度高考API (https://gaokao.baidu.com)
2. 各省教育考试院官方公告
3. 阳光高考网 (https://gaokao.chsi.com.cn)
4. 学校招生官网

**严禁编造任何分数或位次数据！**

### 2. 请求频率
- 所有抓取云函数都设置了请求间隔（2-3秒）
- 防止被目标网站封禁
- 如果遇到封禁，可以调整请求间隔

### 3. 错误处理
- 如果某个页面解析失败，会记录错误并跳过
- 继续处理下一个院校，不能中断整个任务
- 在云函数日志中输出当前正在抓取的院校名称和进度

### 4. 数据验证
- 只保存有效的数据记录
- 空值或异常数据会被过滤
- 确保数据格式正确

## 七、故障排除

### 1. 云函数调用失败
1. 检查云函数是否已正确部署
2. 检查云开发环境ID是否正确
3. 查看云函数日志获取详细错误信息

### 2. 数据抓取失败
1. 检查网络连接
2. 查看云函数日志，确认错误原因
3. 如果是API限制，可以调整请求间隔

### 3. 前端查询无结果
1. 确认数据库中已有数据
2. 检查查询条件是否正确
3. 确认云函数调用成功

## 八、更新日志

### v1.1.0 (2026-05-27)
- 新增自动数据采集功能
- 实现从百度高考API抓取全国高校录取数据
- 添加数据完整性标识（数据待补充标签）
- 新增数据库初始化云函数
- 更新项目结构和文档

### v1.0.0 (2026-05-27)
- 初始版本发布
- 实现基础查询功能
- 创建云函数架构
- 完成前端页面开发