<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="install-to-central：从 GitHub 安装或卸载技能到中央仓库，自动同步 Junction 软链到多端智能体并刷新 HTML 看板与 GitHub">
</p>

<p align="center">
  让 AI Agent 自动完成技能的 <strong>GitHub 安装 / 本地卸载 → 5 端 Junction 软链同步 → HTML 看板与文档刷新 → 精准 Git 提交推送</strong> 全链路闭环。
</p>

---

## 核心安装与卸载闭环

Antigravity 直接读取中央技能仓库（`~/.agents/skills`），其余 5 个客户端（Claude / Codex / Reasonix / WorkBuddy / 豆包）通过 NTFS Junction 软链保持实时一致。

| 阶段 | 安装技能（Install） | 卸载技能（Uninstall） |
| :--- | :--- | :--- |
| **1. 仓库变更** | 从 GitHub 仓库或子目录浅克隆并复制到 `~/.agents/skills/<name>`，移除嵌套 `.git` | 从 `~/.agents/skills` 移除目标技能目录（`git rm -rf` 或删除目录） |
| **2. 元数据与文档** | 登记 `.skill-lock.json`，更新中央 `README.md` 与 `AI skill命令速查.md` 计数 | 清理 `.skill-lock.json`、中央 `README.md`、速查表及插件清单对应记录 |
| **3. 软链与 HTML 同步** | 运行 `sync-skills.ps1` 为 5 个客户端创建 Junction，并刷新 `skills-manager.html` 分类 | 运行 `sync-skills.ps1` 自动清理失效 Junction，并刷新 `skills-manager.html`（`-1 removed`） |
| **4. 精准 Git 推送** | 仅 `git add README.md <name>` 提交并推送到 GitHub（禁止 `git add -A`） | 仅暂存 `README.md` 与被删目录，提交 `🗑️ 移除技能` 并推送到 GitHub |

---

## 安装方式

### PowerShell（Windows）

```powershell
# 1. 克隆到中央技能仓库
git clone https://github.com/dqtx760/install-to-central.git "$env:USERPROFILE\.agents\skills\install-to-central"

# 2. 复制同步脚本到 ~/.agents/（若尚未部署）
Copy-Item "$env:USERPROFILE\.agents\skills\install-to-central\scripts\*" "$env:USERPROFILE\.agents\" -Force

# 3. 执行同步（创建 5 端 Junction 软链并更新 skills-manager.html）
powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\.agents\sync-skills.ps1"
```

### Bash / WSL / macOS

```bash
# 方式一：通过 skills CLI 全局安装
npx skills add https://github.com/dqtx760/install-to-central --global

# 方式二：手动克隆到通用 Agent Skills 目录
git clone https://github.com/dqtx760/install-to-central.git ~/.agents/skills/install-to-central
```

---

## 仓库结构

```text
install-to-central/
├── SKILL.md                        # 核心技能指令（安装 & 卸载全链路闭环）
├── README.md                       # 项目说明文档
├── scripts/
│   ├── sync-skills.ps1             # 5 端 Junction 软链同步 & 失效链接自动清理脚本
│   └── update-skills-html.mjs      # 扫描中央仓库与 .skill-lock.json 并刷新 skills-manager.html
└── assets/
    └── readme/
        ├── hero.svg                # 项目原生架构 Hero 图
        └── wechat-qr.webp          # 公众号二维码
```

## 👨‍💻 关于我

**大强同学（Derek Zhao）**
AI 工具与工作流实践者 · GitHub 开源项目作者

我在 Windows、AI Agent、Obsidian 和个人网站这些真实场景里，
把能跑通的工具、Skill 和流程，整理成可复用的开源项目与交付方案。

- 文章与工具：[dqtx.cc](https://www.dqtx.cc/) · [os.dqtx.cc](https://os.dqtx.cc/) · [blog.dqtx.cc](https://blog.dqtx.cc/)
- 关注更新：[B 站](https://space.bilibili.com/491358682/upload/video) · [YouTube](https://www.youtube.com/@dqtx760/videos) · [即刻](https://web.okjike.com/u/24236868-c3e9-49ef-ab93-93a60e1a25db) · [CSDN](https://blog.csdn.net/2402_82616859?type=blog)
- 公众号：微信搜索「大强同学」

![](./assets/readme/wechat-qr.webp)

卡在安装、配置、报错，或想把 AI 接进自己的工作流，可以直接找我。
