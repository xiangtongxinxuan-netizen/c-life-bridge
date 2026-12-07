# C-Life-Bridge 技术教程与开源研究路线

研究更新：2026-12-08  
项目阶段：C-MCP-06｜开源教程与首个生活模块预研

## 0. 已验证基线

当前线上 Worker：

`https://c-life-bridge.xiangtongxinxuan.workers.dev`

MCP endpoint：

`https://c-life-bridge.xiangtongxinxuan.workers.dev/mcp`

当前版本：`0.1.0`

已通过：
- GitHub 私有仓库与 Cloudflare Git 集成部署。
- 官方 ChatGPT Plus 自定义 MCP 连接。
- Android 官方 ChatGPT 客户端调用。
- `ping`、`get_server_time`、`get_test_note`、`get_test_nonce` 四个真实工具调用。

当前边界：
- MCP endpoint 无认证，四个工具只返回公开诊断数据。
- 不得在当前无认证版本中加入私人笔记、聊天记录、Cookie、访问令牌或写入工具。
- 尚未完成 MCP Inspector 测试、静态类型检查及 OAuth 身份认证。

## 1. 教程学习顺序

### 教程 A｜理解远程 MCP Server

目标：理解 MCP Server、Tool、Schema、Streamable HTTP 和 `/mcp` endpoint。

推荐资料：
- Cloudflare：Build a Remote MCP server  
  https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/
- Cloudflare：Test a Remote MCP Server  
  https://developers.cloudflare.com/agents/model-context-protocol/guides/test-remote-mcp-server/
- OpenAI：Build an MCP server  
  https://developers.openai.com/plugins/build/mcp-server

与本项目的关系：
- 当前服务使用 `createMcpHandler`。
- 每个 MCP Tool 有名称、说明、输入 Schema 和处理函数。
- Streamable HTTP 通过 Worker 的 `/mcp` 路径提供远程调用。

### 教程 B｜MCP Inspector 测试

目标：在 ChatGPT 之外，用可视化 MCP 客户端检查协议层行为。

官方工具：
- MCP Inspector：https://github.com/modelcontextprotocol/inspector
- Cloudflare 测试教程：https://developers.cloudflare.com/agents/model-context-protocol/guides/test-remote-mcp-server/

学习/验收项目：
1. 初始化连接成功。
2. 能列出全部工具。
3. 检查工具名称、描述和输入 Schema。
4. 逐一调用四个工具。
5. 检查返回值、错误行为及工具注解。
6. 测试无效输入和断开连接情形。

常见本地启动方式：
```bash
npx @modelcontextprotocol/inspector
```

Inspector 是开发测试工具，不是生产服务器，也不需要 OpenAI API 充值。

### 教程 C｜Tool Annotations（工具行为注解）

OpenAI 官方资料：
https://developers.openai.com/plugins/build/mcp-server

需要理解：
- `readOnlyHint`：工具是否严格只读。
- `destructiveHint`：是否可能造成不可逆或难以撤销的影响。
- `openWorldHint`：是否访问公共互联网或开放外部实体。

注解帮助客户端判断确认行为，但不能代替服务端鉴权、参数校验和用户确认。后续需要为每个工具添加与实际行为一致的注解。

### 教程 D｜身份认证与授权

推荐先读：
- Cloudflare：Authorization  
  https://developers.cloudflare.com/agents/model-context-protocol/protocol/authorization/
- Cloudflare：Securing MCP servers  
  https://developers.cloudflare.com/agents/model-context-protocol/guides/securing-mcp-server/
- OpenAI：Authenticate users  
  https://developers.openai.com/plugins/build/auth
- MCP Authorization specification  
  https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization

核心概念：
- Authentication：确认调用者是谁。
- Authorization：确认该调用者允许访问哪些工具和数据。
- OAuth 2.1：由身份提供方发放访问令牌。
- Scope：令牌允许的具体权限，例如 `notes:read`。
- Audience：令牌必须绑定到目标 MCP 服务。

建议路线：先研究 Cloudflare Workers OAuth Provider / Cloudflare Access，再决定是否为 C-Life-Bridge 引入 OAuth。禁止自行发明简化版令牌方案来保护私人数据。

## 2. 小红书开源项目调研

用户目标：
- 一起浏览：用户正常使用手机小红书，C 获取当前笔记并讨论。
- 独立浏览：C 自主探索公开话题并分享。
- 订阅推送：按关键词、作者或话题获取更新。

### 项目 A｜sinmentis/xiaohongshu-mcp-readonly

仓库：https://github.com/sinmentis/xiaohongshu-mcp-readonly

已阅读 README、架构、安全模型和 Agent 配置说明。

特点：
- Go 实现，六个只读工具。
- 本机浏览器扫码登录。
- 可搜索公开笔记、读取首页推荐、笔记详情、评论和公开主页。
- Cookie 保存在本机文件，不通过 MCP 工具返回。
- 服务只监听 loopback；作者明确说明云端 Agent 无法直接访问本机 127.0.0.1。
- README 要求 Go 1.26.11 或更高版本，并建议使用专门测试账号。

结论：
- 值得参考其只读工具白名单、并发限制、超时、结构化错误和安全设计。
- 不适合直接部署为 Cloudflare Worker，也不符合“手机无需电脑常驻”的最终约束。
- Cookie 文件未加密，必须视为账号密码管理。

### 项目 B｜shanyang-me/xhs-mcp

仓库：https://github.com/shanyang-me/xhs-mcp

特点：
- Python + Playwright + Chromium。
- 从 Cookie 文件读取登录态。
- 使用网页内部签名函数发起请求。
- 同时包含搜索、详情、登录和发布工具。

结论：
- 可以研究其工具设计和 Playwright 使用方式。
- 不直接照搬发布、点赞等写入功能。
- Cookie 与内部签名实现有账号安全、维护和平台规则风险；不能把“绕过反爬”作为项目目标。

### 项目 C｜ywleeo/browser-mcp

仓库：https://github.com/ywleeo/browser-mcp

特点：
- 本地 MCP Server + 真实 Chrome 扩展。
- 使用用户当前 Chrome 登录态读取页面。
- 项目声明不申请 cookies 权限，不把 Cookie 通过 MCP 返回。
- 有网页读取、快照、滚动、点击和小红书笔记/评论读取工具。

结论：
- 对“用户自己正常浏览，AI 读取页面”很有参考价值。
- 依赖本地 Chrome 和本地 MCP Server，不适合无电脑常驻的手机优先部署。
- 可参考其页面快照、工具确认和本地数据边界。

### 项目 D｜okdataapi/xiaohongshu-search-mcp

仓库：https://github.com/okdataapi/xiaohongshu-search-mcp

特点：
- 不需要小红书 Cookie、登录或浏览器。
- 提供公开笔记搜索、详情、评论、作者资料和热点等只读工具。
- README 标价为每次 API 调用约 USD 0.02，需要服务商 API Key。

结论：
- 技术上适合云端独立搜索。
- 不是零成本方案，也会把请求交给第三方数据服务商。
- 暂不接入；未来如考虑使用，需先核实实时价格、数据来源、隐私条款和服务稳定性。

## 3. Cloudflare Browser Run 可行性

官方资料：
- https://developers.cloudflare.com/browser-run/
- https://developers.cloudflare.com/browser-run/playwright/
- https://developers.cloudflare.com/browser-run/pricing/
- https://developers.cloudflare.com/browser-run/limits/

当前 Workers Free 的 Browser Run 配额（以官方文档为准）：
- 每日 10 分钟 browser hours。
- 最多 3 个并发浏览器。
- 新建 Browser Session 有频率限制。
- 超出免费范围或切换 Paid 后按定价规则计费。

结论：
- 可以在云端运行 Playwright，不需要用户电脑常驻。
- 但 Browser Run 是独立于普通 Worker 请求额度的浏览器资源，不能视为无限免费。
- 适合后续小规模公开页面读取实验，不适合当前直接承诺长期自动浏览。
- 使用登录态前必须单独设计凭据保存、会话隔离、授权和清理机制。

## 4. Android 手机优先路线

### 路线 1｜Android Sharesheet（优先做低风险原型）

官方文档：
- https://developer.android.com/reference/android/content/Intent#ACTION_SEND
- https://developer.android.com/develop/ui/compose/sharing/receive

原理：
1. 用户在小红书点击分享。
2. 选择 LIFE BRIDGE Android 接收目标。
3. Android 应用接收分享文本、链接或媒体 URI。
4. 手机端将用户明确分享的内容传给 LIFE BRIDGE 服务。
5. ChatGPT 通过 MCP 读取待处理内容。

优点：
- 手机优先，不依赖 PC 常驻。
- 不需要全局读取屏幕。
- 用户主动选择分享，权限边界清楚。
- 可以先验证 URL、标题、分享文本和内容队列。

限制：
- 不是完全自动的共同浏览。
- 不保证小红书每次都分享完整正文、图片或评论。
- 仍需研究链接解析和公开内容读取。

### 路线 2｜Android AccessibilityService（仅作为后续预研）

官方文档：
- https://developer.android.com/reference/android/accessibilityservice/AccessibilityService
- https://developer.android.com/guide/topics/ui/accessibility/views/service

技术能力：
- 用户明确授权后，服务可以接收 UI 事件并读取可访问的活动窗口节点树。
- 适合研究当前页面可见文本、按钮和内容变化。
- 并非所有内容都能读取；自绘控件、视频、图片和 SurfaceView 等可能存在限制。

重要政策约束：
- Google Play 对 AccessibilityService 有专门声明和限制。
- 非辅助功能应用必须提供显著披露和明确同意。
- Google Play 政策禁止使用 Accessibility API 驱动自主发起、规划和执行的 Agent。
- 必须优先评估更窄范围的 Android API，不得绕过系统安全或隐私控制。

政策：
https://support.google.com/googleplay/android-developer/answer/10964491

结论：
- 不把 AccessibilityService 作为默认方案。
- 先研究 Sharesheet、官方分享入口和更窄权限的 Android API。
- 如果未来继续研究 AccessibilityService，必须先完成政策与权限评估，并且由用户显式开启、限定应用范围和数据范围。

## 5. 当前推荐的实施顺序

1. 完成 MCP Inspector 连接、工具列表、Schema 和错误行为测试。
2. 为现有四个诊断工具补齐准确的工具注解，并更新 README 验收状态。
3. 研究并确定轻量 OAuth / 身份认证方案；在此之前不接入私人数据。
4. 建立 Android Sharesheet 接收原型，先只接收用户主动分享的小红书链接。
5. 评估笔记详情读取方案：官方/公开页面、合规数据服务或用户授权浏览器；比较成本、稳定性和数据边界。
6. 只有当只读链路稳定后，再研究独立浏览、订阅推送和写入能力。

## 6. 成本与安全边界

- 当前 C-Life-Bridge Workers Free 保持不升级。
- 不新增 API 充值，不购买 VPS 或域名。
- Browser Run 的免费额度单独计算，使用前必须核实配额。
- 第三方数据 API 可能按调用收费，未获用户同意不得开通。
- 不把小红书 Cookie、登录令牌或个人数据写入 GitHub。
- 不向无认证 MCP endpoint 传送私人数据。
- 写入、评论、点赞、发布、私信、购买等动作必须独立授权并在执行前确认。

## 7. 当前状态

- [x] 官方 ChatGPT 自定义 MCP 调用
- [x] Cloudflare Worker 部署
- [x] Android ChatGPT 调用
- [x] 四个诊断工具真实调用
- [x] 初步阅读 Cloudflare / OpenAI / MCP 官方教程
- [x] 对比小红书只读 MCP、浏览器 MCP 和托管 API 项目
- [ ] MCP Inspector 实测
- [ ] Tool annotations 补齐与检查
- [ ] OAuth / 授权方案确定
- [ ] Android Sharesheet 原型
- [ ] 小红书笔记读取端到端验证
