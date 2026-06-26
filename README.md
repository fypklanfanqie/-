# 高考志愿查询小程序 - lanfanqie志愿网

<div align="center">

![微信小程序](https://img.shields.io/badge/微信小程序-原生开发-green)
![云开发](https://img.shields.io/badge/微信云开发-CloudBase-blue)
![License](https://img.shields.io/badge/License-MIT-yellow)
![Status](https://img.shields.io/badge/Status-开发中-orange)

**一个基于微信小程序云开发的高考志愿查询系统，提供2023-2025年真实录取数据的条件检索功能。**

[项目简介](#项目简介) • [功能特点](#功能特点) • [快速开始](#快速开始) • [已知问题](#已知问题) • [贡献指南](#贡献指南)

</div>

## 项目简介

本项目是一个开源的高考志愿查询小程序，旨在为高考考生和家长提供便捷的录取数据查询服务。项目基于微信小程序原生开发，使用微信云开发（CloudBase）作为后端服务，实现了多条件组合查询、数据排序、分页展示等功能。

**⚠️ 项目状态：开发中**

本项目目前仍在积极开发和完善中，部分功能可能不稳定或存在已知问题。我们欢迎社区贡献者参与项目开发，共同完善这个工具。

## 功能特点

### 核心功能

- **多条件查询**：支持按省份、年份、院校、专业、批次、分数范围、位次范围等条件组合查询
- **数据排序**：支持按分数或位次升序/降序排列
- **分页展示**：支持分页查询，每页显示50条记录
- **模糊查询**：院校和专业名称支持模糊匹配
- **数据来源标注**：每条数据都标注来源，确保数据可信度

### 数据覆盖

- **时间范围**：2023年、2024年、2025年三年录取数据
- **院校覆盖**：全国所有本科院校
- **专业覆盖**：各院校所有招生专业
- **省份覆盖**：全国31个省份的录取数据

### 技术特点

- **云函数封装**：所有数据操作封装在云函数中，前端不直接操作数据库
- **自动数据采集**：支持从百度高考API自动抓取全国高校录取数据
- **断点续传**：数据采集支持中断后继续，避免重复工作
- **数据完整性标识**：前端显示"数据待补充"标签，提示数据完整性

## 技术栈

- **前端**：微信小程序原生开发（WXML + WXSS + JavaScript）
- **后端**：微信云开发（CloudBase）
- **数据库**：云数据库（文档型）
- **云函数**：Node.js
- **数据采集**：Python + requests + BeautifulSoup

## 快速开始

### 1. 环境准备

1. 注册微信小程序账号（[微信公众平台](https://mp.weixin.qq.com/)）
2. 下载并安装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
3. 开通云开发服务

### 2. 项目导入

1. 克隆项目到本地：
   ```bash
   git clone https://github.com/your-username/lanfanqie-volunteer.git
   # 或
   git clone https://gitee.com/your-username/lanfanqie-volunteer.git
   ```

2. 在微信开发者工具中导入项目

### 3. 配置云开发环境

1. 打开 `app.js` 文件
2. 修改云开发环境ID：
   ```javascript
   wx.cloud.init({
     env: 'your-cloud-env-id', // 替换为你的云开发环境ID
     traceUser: true
   })
   ```

### 4. 部署云函数

在微信开发者工具中，右键点击以下云函数文件夹，选择"上传并部署：云端安装依赖"：

- `cloudfunctions/admission/`
- `cloudfunctions/major_scores/`
- `cloudfunctions/fetchUniversityList/`
- `cloudfunctions/fetchSchoolScores/`
- `cloudfunctions/triggerFetchAll/`
- `cloudfunctions/initDatabase/`
- `cloudfunctions/importData/`

### 5. 初始化数据库

1. 调用 `initDatabase` 云函数初始化数据库
2. 在云开发控制台手动创建索引：
   - `admission_scores` 集合的复合索引：`university + major + province + year`（唯一索引）
   - `admission_scores` 集合的复合索引：`province + year`
   - `admission_scores` 集合的单字段索引：`university`

### 6. 启动数据采集

1. 调用 `triggerFetchAll` 云函数，action 参数为 'start'
2. 系统会自动获取全国本科院校列表并逐个抓取录取数据
3. 查看抓取进度：调用 `triggerFetchAll` 云函数，action 参数为 'status'

## 项目结构

```
lanfanqie-volunteer/
├── cloudfunctions/          # 云函数目录
│   ├── admission/          # 录取数据查询云函数
│   ├── major_scores/       # 专业分数线云函数
│   ├── fetchUniversityList/ # 院校列表抓取云函数
│   ├── fetchSchoolScores/  # 录取分数抓取云函数
│   ├── triggerFetchAll/    # 全量抓取触发云函数
│   ├── initDatabase/       # 数据库初始化云函数
│   └── importData/         # 数据导入云函数
├── pages/                  # 页面目录
│   ├── index/             # 首页
│   ├── query/             # 查询页面
│   ├── flow/              # 填报流程
│   ├── pathway/           # 升学途径
│   ├── mine/              # 个人中心
│   └── admin/             # 管理页面
├── components/            # 自定义组件
├── data/                  # 数据目录
├── tools/                 # 工具脚本
├── images/                # 图片资源
├── utils/                 # 工具函数
├── app.js                 # 应用入口
├── app.json              # 应用配置
├── app.wxss              # 全局样式
├── project.config.json   # 项目配置
└── README.md             # 项目说明文档
```

## 已知问题

### 1. 云端数据库调用问题

**问题描述**：部分用户反馈云端数据库无法正常调用，可能表现为：
- 云函数调用超时
- 数据库查询返回空结果
- 数据库连接失败

**可能原因**：
1. 云开发环境ID未正确配置
2. 云函数未正确部署
3. 数据库权限设置问题
4. 网络连接问题

**解决方案**：
1. 检查 `app.js` 中的云开发环境ID是否正确
2. 确保所有云函数已正确部署
3. 在云开发控制台检查数据库权限设置
4. 检查网络连接，确保可以正常访问微信云服务

### 2. 数据采集限制

**问题描述**：自动数据采集功能可能受到以下限制：
- 请求频率限制（百度高考API）
- 数据量限制（云函数单次调用限制）
- 网络不稳定导致采集失败

**解决方案**：
1. 调整请求间隔（建议2-3秒）
2. 分批导入数据，每批不超过100条
3. 使用断点续传功能，中断后可继续采集

### 3. 性能优化

**问题描述**：当数据量较大时，查询可能较慢。

**解决方案**：
1. 为常用查询字段创建数据库索引
2. 使用分页查询，避免一次性加载大量数据
3. 对于频繁查询的数据，考虑使用缓存

## 数据来源说明

**重要提醒**：所有录取数据必须使用2023、2024、2025年真实数据，数据来源限于：

1. 百度高考API (https://gaokao.baidu.com)
2. 各省教育考试院官方公告
3. 阳光高考网 (https://gaokao.chsi.com.cn)
4. 学校招生官网

**严禁编造任何分数或位次数据！**

## 免责声明

1. 本系统提供的数据仅供参考，最终填报请以各省教育考试院官方发布为准
2. 数据来源已尽可能标注，如有错误欢迎反馈
3. 各省份录取分数和位次存在差异，请以您所在省份数据为准
4. 建议同时参考阳光高考网查询历年数据

## 贡献指南

我们欢迎任何形式的贡献！请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 了解如何参与项目开发。

### 如何贡献

1. Fork 本项目
2. 创建你的特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交你的更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开一个 Pull Request

### 贡献类型

- **Bug 修复**：修复已知问题
- **功能开发**：添加新功能
- **文档完善**：改进项目文档
- **数据补充**：补充缺失的录取数据
- **性能优化**：提高系统性能
- **UI/UX 改进**：改善用户体验

## 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件

## 联系方式

如有问题或建议，请通过以下方式联系：

1. 微信小程序反馈功能
2. 项目Issues
3. 邮箱：your-email@example.com

## 更新日志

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

---

<div align="center">

**如果这个项目对你有帮助，请给我们一个 ⭐️**

</div>