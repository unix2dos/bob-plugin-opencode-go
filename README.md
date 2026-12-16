# Bob 翻译助手 · 适用于 OpenCode Go

在 Mac 上划词或截图后，直接在 [Bob](https://bobtranslate.com/) 中查看流式译文。可以同时设置快译和精译，也可以单独使用一项。

**[下载 v1.1.1 安装包](https://github.com/unix2dos/bob-plugin-opencode-go/releases/download/v1.1.1/OpenCode-Go-1.1.1.bobplugin)**　·　[版本记录](https://github.com/unix2dos/bob-plugin-opencode-go/releases)　·　[报告问题](https://github.com/unix2dos/bob-plugin-opencode-go/issues)

需要 macOS、Bob 1.21.0 或更高版本，以及你自己的 OpenCode Go API Key。安装后无需运行本地代理或 Node.js。此项目由社区独立开发，与 Bob、OpenCode 和 Anomaly 均无官方关联。

## 首次使用

1. 下载上面的 `.bobplugin` 文件，双击安装。也可以在 Bob 的「插件列表」中点「安装插件」。
2. 打开「设置 → 翻译 → 服务 → 文本翻译」，点击 **＋**，从「插件」分组选择 **OpenCode Go**。
3. 输入自己的 API Key，选择模型、翻译模式和推理强度。点「验证」，看到成功提示后点「保存」。验证会用当前模型试译一句英文，消耗少量 Go 额度。
4. 选中一段文字，按 Bob 的划词翻译快捷键，默认为 `⌥ D`。截图翻译使用 Bob 配置的文字识别服务。

升级时双击新版本安装包，选择「替换」即可。v1.1.1 需手动下载安装更新。

## 建议配置

| 用途 | 翻译模型 | 翻译模式 | 推理强度 |
| --- | --- | --- | --- |
| ⚡ Go 快译 · 查词和日常阅读 | Claude Haiku 5.5 | 快速翻译 | 自动 |
| 🎯 Go 精译 · 长句和技术文档 | Grok 4.7 | 精准翻译 | 自动 |

要同时查看两份译文，可把同一个插件添加两次，分别设置名称和选项。每项启用的服务都会单独消耗额度。偶尔才用的服务可以[钉到语言切换栏](https://bobtranslate.com/guide/quickstart/translate.html)，按需点击。

### 三个选项怎么选

- **翻译模型**决定由哪个模型处理原文。另有 GPT-6 Luna、DeepSeek V4.1 Flash、Gemini 4 Argon 和自定义模型入口。自定义时填写 [Go 模型目录](https://opencode.ai/inference/go/v1/models) 中的文本模型 ID，例如 `grok-4.7`。
- **翻译模式**决定向模型提出哪些要求。快速模式直接给出自然译文。精准模式强调检查上下文、否定、条件、单位和术语。技术模式侧重保留代码、命令和占位符。自定义提示词可以使用 `$sourceLang` 和 `$targetLang`，原文会单独传给模型。
- **推理强度**控制模型的推理档位。提高档位可能增加等待时间和额度消耗。自动档按模型与模式预设，不会根据句子难度变化。GPT-6 Luna 快译请求关闭推理，其他预设使用低档，自定义的未知模型沿用服务端默认值。

## 隐私与兼容性

插件把原文、翻译指令和所选模型通过 HTTPS 直接发往 `opencode.ai`，使用 Bob 的遮蔽输入框读取密钥，通过授权请求头发送。插件不自行记录密钥和原文。Bob 的本地翻译历史和模型提供商的数据留存规则各自生效。提交问题时请隐藏密钥、个人配置和敏感原文。

[OpenCode Go](https://opencode.ai/docs/console/go/) 主要面向编程助手。通用翻译的持续可用性取决于服务商，请遵守[使用条款](https://opencode.ai/legal/terms-of-service)。每次独立翻译使用新的会话标识，插件标明自身身份。请求失败时不会切换模型或自动重试。

| 遇到的问题 | 建议操作 |
| --- | --- |
| 不能选择推理档位或请求参数错误 | 改回「自动」，核对模型 ID 和账号可用范围 |
| HTTP 401 或 403 | 检查密钥、Go 订阅状态和模型访问权限 |
| HTTP 429 | 检查 Go 额度和请求频率，稍后再试 |
| 长文超时或译文截断 | 分段翻译，或选用低推理档位 |

## 测试和构建

使用 Node.js 20 或更新版本以及 macOS 自带的 zip、unzip、shasum。在项目根目录执行以下命令，测试无需真实密钥。

```sh
node --test test/plugin.test.cjs
sh build.sh
```

构建产物位于 `dist/`，仅包含 `info.json`、`main.js`、`icon.png` 和 `NOTICE.txt`。Haiku 快译与 Grok 精译已在 Bob 1.22.0 验证，其他预设及自定义模型仅做过离线测试。

## 图标与来源

图标取自 [OpenCode 桌面客户端](https://github.com/anomalyco/opencode/blob/dev/packages/desktop/apps/desktop/assets/icon-prod/128x128%402x.png)，用于标识所连接的服务。来源和上游许可见 [NOTICE.txt](plugin/NOTICE.txt)。OpenCode 名称及图标归 Anomaly 所有。
