# 贡献指南

感谢您对本项目的关注！我们欢迎任何形式的贡献，包括但不限于：

- Bug 报告
- 功能建议
- 代码贡献
- 文档改进
- 数据补充

## 如何开始

### 1. 环境准备

1. 安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 注册微信小程序账号并开通云开发服务
3. Fork 本项目到您的 GitHub/Gitee 账号

### 2. 开发流程

1. **克隆项目**
   ```bash
   git clone https://github.com/your-username/lanfanqie-volunteer.git
   # 或
   git clone https://gitee.com/your-username/lanfanqie-volunteer.git
   ```

2. **创建分支**
   ```bash
   git checkout -b feature/your-feature-name
   # 或
   git checkout -b fix/your-bug-fix
   ```

3. **进行开发**
   - 在微信开发者工具中导入项目
   - 进行代码修改和测试
   - 确保代码符合项目规范

4. **提交更改**
   ```bash
   git add .
   git commit -m "feat: 添加新功能描述"
   # 或
   git commit -m "fix: 修复某个bug"
   ```

5. **推送分支**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **创建 Pull Request**
   - 在 GitHub/Gitee 上创建 Pull Request
   - 填写详细的描述说明您的更改
   - 等待代码审查

## 代码规范

### JavaScript 规范

1. 使用 ES6+ 语法
2. 使用 `const` 和 `let` 代替 `var`
3. 使用箭头函数
4. 使用模板字符串
5. 使用解构赋值
6. 添加必要的注释

### 云函数规范

1. 每个云函数都应该有完整的错误处理
2. 使用 `try-catch` 捕获异常
3. 返回统一的响应格式：
   ```javascript
   {
     code: 0,        // 0表示成功，-1表示失败
     message: '操作成功',
     data: {}        // 返回数据
   }
   ```

4. 添加详细的日志记录：
   ```javascript
   console.log('[云函数名称] 开始执行...')
   console.error('[云函数名称] 执行失败:', err)
   ```

### 前端规范

1. WXML 使用语义化标签
2. WXSS 使用 rpx 单位
3. JavaScript 使用 async/await 处理异步操作
4. 添加 loading 状态和错误提示

## 提交规范

使用 [Conventional Commits](https://www.conventionalcommits.org/) 规范：

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### 类型说明

- `feat`: 新功能
- `fix`: Bug 修复
- `docs`: 文档更新
- `style`: 代码格式调整（不影响功能）
- `refactor`: 代码重构
- `perf`: 性能优化
- `test`: 测试相关
- `chore`: 构建工具或辅助工具的变动

### 示例

```
feat(query): 添加专业分数线查询功能

- 新增 major_scores 云函数
- 修改查询页面支持两种查询类型
- 添加数据导入工具

Closes #123
```

## 问题报告

### Bug 报告

请使用 [GitHub Issues](https://github.com/your-username/lanfanqie-volunteer/issues) 或 [Gitee Issues](https://gitee.com/your-username/lanfanqie-volunteer/issues) 报告 Bug。

报告 Bug 时，请包含以下信息：

1. **问题描述**：清晰描述问题是什么
2. **重现步骤**：如何重现这个问题
3. **期望行为**：您期望发生什么
4. **实际行为**：实际发生了什么
5. **环境信息**：
   - 微信开发者工具版本
   - 操作系统版本
   - 小程序基础库版本
6. **截图/日志**：如果有相关的截图或日志，请一并提供

### 功能建议

我们欢迎功能建议！请在 Issues 中描述：

1. **功能描述**：您想要什么功能
2. **使用场景**：为什么需要这个功能
3. **实现建议**：如果有实现想法，请分享

## 数据贡献

### 数据来源

我们只接受来自官方渠道的数据：

1. 各省教育考试院官网
2. 教育部阳光高考平台
3. 各高校招生官网
4. 百度高考API

### 数据格式

数据应为 CSV 格式，包含以下字段：

```csv
院校名称,专业名称,省份,年份,最低分,最高分,平均分,最低位次,批次,选科要求
北京大学,计算机科学与技术,北京,2023,680,690,685,100,本科一批,物理
```

### 数据验证

提交数据前，请确保：

1. 数据来源可靠
2. 数据格式正确
3. 数据无重复
4. 数据完整性良好

## 代码审查

所有 Pull Request 都需要经过代码审查。审查内容包括：

1. **代码质量**：是否符合项目规范
2. **功能正确性**：是否正确实现功能
3. **性能影响**：是否影响系统性能
4. **安全性**：是否存在安全隐患
5. **文档更新**：是否需要更新文档

## 行为准则

### 我们的承诺

为了营造一个开放和友好的环境，我们承诺：

1. 尊重所有参与者
2. 接受建设性批评
3. 关注对社区最有利的事情
4. 对其他社区成员表示同理心

### 我们的标准

积极的行为包括：

1. 使用友好和包容的语言
2. 尊重不同的观点和经验
3. 优雅地接受建设性批评
4. 关注对社区最有利的事情
5. 对其他社区成员表示同理心

不可接受的行为包括：

1. 使用性暗示的语言或图像
2. 恶意评论或人身攻击
3. 公开或私下骚扰
4. 未经许可发布他人的私人信息

## 许可证

参与本项目即表示您同意您的贡献将在 [MIT 许可证](LICENSE) 下发布。

## 联系方式

如有任何问题，请通过以下方式联系我们：

1. 项目 Issues
2. 邮箱：your-email@example.com

感谢您的贡献！🎉