# 开源指南

本指南将帮助您将 lanfanqie-volunteer 项目开源到 Gitee 和 GitHub。

## 准备工作

### 1. 项目文件检查

确保以下文件已创建：
- [x] `README.md` - 项目说明文档
- [x] `LICENSE` - 开源许可证（MIT）
- [x] `CONTRIBUTING.md` - 贡献指南
- [x] `.gitignore` - Git 忽略文件
- [x] `.github/ISSUE_TEMPLATE/` - Issue 模板
- [x] `.github/pull_request_template.md` - PR 模板

### 2. 敏感信息检查

在开源前，请确保以下敏感信息已处理：
- [x] 云开发环境ID（已包含在代码中，这是公开的）
- [x] 管理员密码（建议在开源前更改或移除）
- [x] 个人隐私信息
- [x] API 密钥（本项目使用云开发，无需额外API密钥）

## 开源到 GitHub

### 1. 创建 GitHub 仓库

1. 登录 [GitHub](https://github.com/)
2. 点击右上角的 "+" 按钮，选择 "New repository"
3. 填写仓库信息：
   - **Repository name**: `lanfanqie-volunteer`
   - **Description**: `高考志愿查询小程序 - 基于微信小程序云开发的高考志愿查询系统`
   - **Visibility**: 选择 "Public"
   - **Initialize this repository with**: 不要勾选任何选项（我们已有本地仓库）
4. 点击 "Create repository"

### 2. 推送代码到 GitHub

在项目目录中执行以下命令：

```bash
# 初始化 Git 仓库（如果还没有）
git init

# 添加所有文件
git add .

# 提交
git commit -m "feat: 初始开源版本"

# 添加远程仓库
git remote add origin https://github.com/your-username/lanfanqie-volunteer.git

# 推送到 GitHub
git push -u origin main
```

### 3. 配置 GitHub 仓库

1. **设置仓库描述和主题**
   - 在仓库页面点击 "About" 部分的齿轮图标
   - 添加描述：`高考志愿查询小程序 - 基于微信小程序云开发的高考志愿查询系统`
   - 添加主题：`wechat-miniprogram`, `gaokao`, `cloud-base`, `volunteer`

2. **启用 GitHub Pages（可选）**
   - 如果需要项目主页，可以在 Settings > Pages 中配置

3. **设置分支保护（可选）**
   - 在 Settings > Branches 中设置分支保护规则

## 开源到 Gitee

### 1. 创建 Gitee 仓库

1. 登录 [Gitee](https://gitee.com/)
2. 点击右上角的 "+" 按钮，选择 "新建仓库"
3. 填写仓库信息：
   - **仓库名称**: `lanfanqie-volunteer`
   - **仓库介绍**: `高考志愿查询小程序 - 基于微信小程序云开发的高考志愿查询系统`
   - **是否开源**: 选择 "公开"
   - **初始化仓库**: 不要勾选任何选项（我们已有本地仓库）
4. 点击 "创建"

### 2. 推送代码到 Gitee

```bash
# 添加 Gitee 远程仓库
git remote add gitee https://gitee.com/your-username/lanfanqie-volunteer.git

# 推送到 Gitee
git push -u gitee main
```

### 3. 配置 Gitee 仓库

1. **设置仓库属性**
   - 在仓库页面点击 "管理" > "基本设置"
   - 添加仓库描述
   - 设置开源许可证为 MIT

2. **启用 Gitee Pages（可选）**
   - 在 "服务" > "Gitee Pages" 中配置

## 同时维护 GitHub 和 Gitee

### 1. 同时推送代码

```bash
# 推送到 GitHub
git push origin main

# 推送到 Gitee
git push gitee main
```

### 2. 设置别名（可选）

可以创建一个别名同时推送到两个仓库：

```bash
# 添加同时推送的远程仓库
git remote add all https://github.com/your-username/lanfanqie-volunteer.git
git remote set-url --add --push all https://github.com/your-username/lanfanqie-volunteer.git
git remote set-url --add --push all https://gitee.com/your-username/lanfanqie-volunteer.git

# 使用别名推送
git push all main
```

## 项目优化建议

### 1. 完善文档

- [ ] 添加项目截图到 README.md
- [ ] 创建详细的使用教程
- [ ] 添加 API 文档

### 2. 代码优化

- [ ] 添加单元测试
- [ ] 优化代码结构
- [ ] 添加代码注释

### 3. 社区建设

- [ ] 设置 Issue 模板
- [ ] 设置 PR 模板
- [ ] 创建贡献指南
- [ ] 设置行为准则

## 推广建议

### 1. 社交媒体

- 在微信公众号发布项目介绍
- 在知乎、CSDN 等技术社区分享
- 在微博、Twitter 等平台推广

### 2. 技术社区

- 在 V2EX、SegmentFault 等社区发帖
- 参与相关技术讨论
- 回答用户问题

### 3. 项目合作

- 与其他开源项目合作
- 参与技术会议和活动
- 寻找项目维护者

## 常见问题

### 1. 如何更新 README.md 中的截图？

1. 使用微信开发者工具运行项目
2. 截取关键页面的截图
3. 将截图保存到 `images/` 目录
4. 在 README.md 中引用截图：
   ```markdown
   ![查询页面](images/query-page.png)
   ```

### 2. 如何处理用户反馈？

1. 定期检查 GitHub/Gitee Issues
2. 及时回复用户问题
3. 分类处理 Bug 报告和功能建议
4. 定期发布更新版本

### 3. 如何吸引更多贡献者？

1. 完善项目文档
2. 添加 "good first issue" 标签
3. 积极回应 Pull Request
4. 在社区推广项目

## 下一步

1. **完善项目功能**
   - 修复已知问题
   - 添加新功能
   - 优化性能

2. **建立社区**
   - 设置讨论区
   - 创建交流群
   - 定期发布更新

3. **持续维护**
   - 定期更新依赖
   - 修复安全问题
   - 响应用户反馈

## 联系方式

如有任何问题，请通过以下方式联系：
- GitHub Issues: [项目地址](https://github.com/your-username/lanfanqie-volunteer/issues)
- Gitee Issues: [项目地址](https://gitee.com/your-username/lanfanqie-volunteer/issues)

祝您的开源项目成功！🎉