# claude-si

Claude 用户级配置的版本化仓库。手工维护，用 Git 记录每次配置变化。

本仓库只做**声明与内容**的版本化，不托管会话、缓存与运行时状态。

> 当前状态：`.claude/` 镜像已就位；`mcp.json` 与 `tools/apply-mcp.js` 仅为规划，**尚未创建**。本文档先定义约定，脚本落地后再补运行说明。

---

## 1. 仓库定位

镜像 `%USERPROFILE%\.claude`（本机 `C:\Users\caixi\.claude`）中由人主动维护的部分，外加一份 MCP 服务器清单（规划中）。

目的：让配置的每一次变化在 `git diff` 里可见、可回溯，而不是散落在 `~/.claude.json` 这种混合了状态的运行文件里。

---

## 2. 目录结构

```text
F:\claude-si\
  .claude\                # 镜像 ~/.claude
    CLAUDE.md             # 全局指令
    settings.json         # 用户级设置
    rules\                # 规则文件（14 个）
    agents\               # 子代理定义（2 个）
    skills\               # 技能目录（8 个）
    hooks\                # hook 脚本（3 个）
  mcp.json                # [规划中] MCP 服务器清单，唯一源
  tools\
    apply-mcp.js          # [规划中] 把 mcp.json 合并进 ~/.claude.json
  README.md               # 本文件
```

---

## 3. 入库边界

| 内容 | 真实位置 | 本仓库位置 | 入库 |
|---|---|---|---|
| 全局指令 | `~/.claude/CLAUDE.md` | `.claude/CLAUDE.md` | 是 |
| 用户级设置 | `~/.claude/settings.json` | `.claude/settings.json` | 是 |
| 用户级规则 | `~/.claude/rules/*.md` | `.claude/rules/` | 是 |
| 子代理 | `~/.claude/agents/*.md` | `.claude/agents/` | 是 |
| 技能 | `~/.claude/skills/` | `.claude/skills/` | 是 |
| Hooks | `~/.claude/hooks/*.js` | `.claude/hooks/` | 是 |
| MCP 清单 | `~/.claude.json` → `mcpServers` | `mcp.json` | 是（规划中） |
| 本地设置覆盖 | `~/.claude/settings.local.json` | — | 否，可能含本地敏感值 |
| 会话与项目记录 | `~/.claude/sessions/`、`projects/` | — | 否，每次会话都在变 |
| 运行时备份 | `~/.claude/backups/` | — | 否，体积大且频繁变化 |
| 整个 `~/.claude.json` | `~/.claude.json` | — | 否，含 machineID、userID、usage 计数、项目信任记录 |

判断标准只有一条：**由人主动维护、变化代表一次真实决策的，入库；每次会话自动变动的，不入库。**

---

## 4. MCP 配置

### 4.1 为什么 MCP 不在 `.claude` 目录里

真实的 home 布局是：

```text
C:\Users\caixi\
  .claude\          # 目录
  .claude.json      # 与目录同级的文件，MCP 在它的顶层 mcpServers
```

镜像 `.claude` 目录，天然不包含 `.claude.json`。这不是遗漏，是目录结构决定的——**MCP 从来就不在 `~/.claude` 里面**。

### 4.2 本机的 MCP 载体（实测）

| 载体 | 管哪个界面 | 现状 |
|---|---|---|
| `C:\Users\caixi\.claude.json` → `mcpServers` | Code tab / CLI | 四个 server，当前会话实际加载 |
| `%LOCALAPPDATA%\Claude-3p\claude_desktop_config.json` → `mcpServers` | 桌面 app 的聊天侧（`deploymentMode: 3p`） | 同样的四个 server，与上一处内容一致 |
| `%APPDATA%\Claude\claude_desktop_config.json` | 另一套标准 Claude Desktop 安装 | 空，仅含 preferences |

### 4.3 本仓库的约定

- **唯一源**：`mcp.json`，格式与 Claude 项目级 `.mcp.json` 同构。

```json
{
  "mcpServers": {
    "chrome-devtools":  { "type": "stdio", "command": "npx", "args": ["chrome-devtools-mcp@latest", "--autoConnect"] },
    "context7":         { "type": "stdio", "command": "npx", "args": ["-y", "@upstash/context7-mcp"] },
    "sequentialthinking": { "type": "stdio", "command": "npx", "args": ["-y", "@modelcontextprotocol/server-sequential-thinking"] },
    "rea":              { "type": "stdio", "command": "npx", "args": ["-y", "rea-agents@6.4.0", "mcp"] }
  }
}
```

- **分发目标：只同步 Code 侧**，即 `~/.claude.json` 的 `mcpServers`。
- Desktop 侧（`Claude-3p\claude_desktop_config.json`）**不纳入本仓库维护**。原因是该文件由 app 自己读写，外部写入是否被覆盖、是否热加载均未验证；保持现状、避免误伤。
- `mcp.json` 与 `.claude` 目录**同级**，不放目录内部：它要喂的目标在目录之外，放进去会造成错误的归属暗示。
- 脚本只替换 `mcpServers` 这一个键，`projects`、`machineID`、`usage` 等其他键一律保留。

### 4.4 维护流程（脚本落地后）

1. 编辑 `mcp.json`（增删改 server）；
2. 运行 `node tools/apply-mcp.js --dry-run`，核对将要写入的差异；
3. 运行 `node tools/apply-mcp.js`，脚本自动备份目标文件后写入；
4. 新开会话或重启 Code tab，MCP 重新加载生效。

反向核对：`node tools/apply-mcp.js --export` 可从 `~/.claude.json` 抽回 `mcpServers` 到 `mcp.json`，用于确认「仓库记录」与「运行时实际」是否一致。

---

## 5. 与 zcode-si 的关系

`F:\zcode-si` 是同一套配置在 ZCode 侧的镜像，两者结构平行、命名不同：

| | ZCode 侧 | 本仓库（Claude 侧） |
|---|---|---|
| 全局指令 | `AGENTS.md` | `.claude/CLAUDE.md` |
| 设置 | 分散在 `cli/config.json` 等 | `.claude/settings.json` |
| MCP | `cli/config.json` → `mcp.servers` | `mcp.json` → `mcpServers` |
| 规则/技能/代理/Hooks | 同名目录 | 同名目录 |

内容同源，键名与文件名不同，这就是「每次同步都要适配」的来源。两侧是否合并为单一源，属于后续议题，不在本仓库当前约定内。

---

## 6. 注意事项

1. **Hooks 的绝对路径**：`settings.json` 里的 hook 命令写死为 `C:/Users/caixi/.claude/hooks/*.js`。换机器或改配置目录时，这三处必须同步修改，否则 hook 会静默失效。
2. **插件与 marketplace 是外部依赖**：`settings.json` 的 `extraKnownMarketplaces` 指向 `F:\claude-usages-toolbar` 与两个 GitHub 源，`enabledPlugins` 引用插件。仓库只记录「启用了什么」，插件本体不在仓库内。
3. **`.claude.json` 正在被实时写入**：Code tab 运行期间引擎持续写该文件（可观察 `.claude/backups/` 不断新增）。脚本写入前必须备份，且只改 `mcpServers`，避免与引擎写入冲突。
4. **备份不入库**：`*.bak`、`*.bak-*`、`backups/` 一律排除在 Git 之外。
5. **本地覆盖不入库**：`~/.claude/settings.local.json` 可能含本机专有值，不纳入版本控制。
6. **`.claude/CLAUDE.md` 的副本可能滞后**：镜像副本的时间为 2026-12-22，若之后真实文件有更新，首次提交前应全量刷新，避免 Git 的初始基线记录的是一份旧快照。

---

## 7. 未验证 / 待办

- [ ] `Claude-3p\claude_desktop_config.json` 的外部写入行为（热加载、被 app 覆盖）未验证 → 因此不纳入维护。
- [ ] Settings → Developer → Local MCP servers 面板显示「No servers added」，与文件内已有四个 server 相矛盾，未定位（可能为截取时点早于写入，或需重启 app）。
- [ ] `.gitignore` 尚未创建。
- [ ] Git 仓库尚未初始化（`git init`）。
- [ ] 首次提交前建议先刷新 `.claude/CLAUDE.md` 等文件的镜像副本。