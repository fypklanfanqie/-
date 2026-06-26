# lanfanqie志愿网 小程序 Bug 修复报告

## 修复概述

本次共发现并修复了 **7 个 Bug**（加上后续补充的空值检查修复），涵盖算法逻辑、年份数据、参数处理、错误防护等多个方面。

---

## Bug 1: 算法引擎缺少 2025 年数据支持

**文件**: `utils/algorithm.js`  
**问题**: `AVAILABLE_YEARS` 和 `YEAR_WEIGHTS` 仅包含 2022-2024 年，无法处理 2025 年数据  
**影响**: 算法无法使用 2025 年最新录取数据进行推荐计算  
**修复**: 
- 添加 `'2025': 0.40` 到 `YEAR_WEIGHTS`
- 更新 `AVAILABLE_YEARS` 为 `['2025', '2024', '2023', '2022']`
- 重新分配权重：2025(40%), 2024(30%), 2023(20%), 2022(10%)

---

## Bug 2: 对比功能缺少 2025 年选项

**文件**: `pages/index/index.js`  
**问题**: `compareYearKeys` 仅包含 `['2022', '2023', '2024']`  
**影响**: 院校对比功能无法显示 2025 年数据  
**修复**: 更新为 `['2022', '2023', '2024', '2025']`

---

## Bug 3: 云函数调用缺少 null 检查

**文件**: `pages/query/query.js`  
**问题**: `loadProvinces()` 和 `loadStats()` 函数直接访问 `res.result.code`，未检查 `res.result` 是否存在  
**影响**: 云函数失败或返回空结果时会导致 TypeError 崩溃  
**修复**: 在访问 `res.result.code` 前添加 `res.result &&` 检查

---

## Bug 4: 选科要求筛选参数未处理

**文件**: `cloudfunctions/major_scores/index.js`  
**问题**: `queryMajorScores()` 函数未接收和处理 `subjectRequirement` 参数  
**影响**: 查询页面的选科要求筛选功能完全无效  
**修复**: 
- 在参数解构中添加 `subjectRequirement`
- 添加选科要求的模糊查询条件

---

## Bug 5: 冲/稳/保分类逻辑重叠

**文件**: `utils/algorithm.js`  
**问题**: `reclassifyByRank()` 函数中，冲、稳、保三个分类存在重叠：
- 冲：`compositeRank < userRank`
- 稳：`compositeRank >= userRank * 0.8 && compositeRank <= userRank * 1.2`
- 保：`compositeRank > userRank`

导致同一所学校可能被同时归入多个梯度  
**影响**: 梯度分配不准确，推荐结果混乱  
**修复**: 调整分类逻辑使三个区间互不重叠：
- 冲：`compositeRank < userRank * 0.8`
- 稳：`compositeRank >= userRank * 0.8 && compositeRank <= userRank * 1.2`
- 保：`compositeRank > userRank * 1.2`

---

## Bug 6: Supabase 配置缺失

**文件**: `app.js`, `utils/supabase.js`  
**问题**: `CONFIG` 中缺少 `SUPABASE_URL` 和 `SUPABASE_ANON_KEY`，导致 Supabase 静默回退到 mock 模式  
**影响**: 所有依赖 Supabase 的功能（如数据上传、赞赏记录查询）无法正常工作  
**修复**: 在 `app.js` 的 `CONFIG` 中添加注释说明如何配置 Supabase

---

## Bug 7: 院校排名数据查询约束不明确

**文件**: `cloudfunctions/admission/index.js`  
**问题**: `getUniversityRankData()` 查询 `major: '院校整体录取'`，但缺乏对数据标记格式的说明  
**影响**: 如果数据库中的标记格式不一致，查询将返回空结果，且无明确错误提示  
**修复**: 
- 添加常量 `MAJOR_MARK = '院校整体录取'`
- 添加详细的注释说明数据标记约束
- 添加空结果警告日志

---

## Bug 3 补充: admin.js 和 query.js 大量空值检查缺失

**文件**: `pages/admin/admin.js`, `pages/query/query.js`  
**问题**: 多处直接访问 `res.result.code` 未检查 `res.result` 是否存在，包括：
- admin.js: `checkDatabaseStatus()`、`importFromCloudStorage()`、`importFileWithChunks()` (两处)、`importDataBatch()`、`clearDatabase()`、`testQuery()` 共 7 处
- query.js: `onSearch()` 1 处

**影响**: 云函数失败或网络异常时会导致 TypeError 崩溃  
**修复**: 统一添加 `res.result &&` 空值检查，错误消息使用三元表达式提供安全回退

---

## 修复文件清单

| 文件路径 | 修复内容 |
|---------|---------|
| `utils/algorithm.js` | Bug 1: 添加 2025 年数据支持<br>Bug 5: 修复冲/稳/保重叠逻辑 |
| `pages/index/index.js` | Bug 2: 更新对比年份键 |
| `pages/query/query.js` | Bug 3: 添加 null 检查 (2处) |
| `pages/admin/admin.js` | Bug 3 补充: 添加 null 检查 (7处) |
| `cloudfunctions/major_scores/index.js` | Bug 4: 添加选科参数处理 |
| `app.js` | Bug 6: 添加 Supabase 配置说明 |
| `cloudfunctions/admission/index.js` | Bug 7: 改进数据查询约束说明 |

---

## 测试建议

1. **年份测试**: 确认 2025 年数据在推荐结果中正确显示
2. **对比测试**: 测试院校对比功能是否包含 2025 年数据列
3. **查询测试**: 测试专业查询页面的选科要求筛选功能
4. **梯度测试**: 验证冲/稳/保分类不再出现重叠
5. **容错测试**: 测试云函数失败时页面不会崩溃

---

## 总结

本次修复涵盖了算法逻辑、数据处理、错误防护等多个层面，显著提升了小程序的稳定性和功能性。所有修复均已完成，未引入新的 lint 错误。