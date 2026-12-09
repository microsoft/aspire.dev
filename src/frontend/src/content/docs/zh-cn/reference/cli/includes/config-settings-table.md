---
title: 配置设置表
---

| 键 | 默认值 | 描述 |
| --- | --- | --- |
| `appHost.language` | — | AppHost 的语言，例如 `typescript/nodejs` 或 `python`。CLI 用它来选择运行 AppHost 的运行时。 |
| `appHost.path` | — | 默认 AppHost 入口点的路径，例如 `apphost.mts`、`Program.cs` 或 AppHost 项目文件，相对于包含 `aspire.config.json` 的目录。请在本地 `aspire.config.json` 文件中设置它；CLI 在全局配置中会忽略它。 |
| `certificates.nssDbPaths` | — | 在 Linux 上用于浏览器证书信任的 NSS 数据库路径。使用平台路径分隔符分隔多个路径。为路径添加 `firefox=` 或 `chromium=` 前缀，可应用该浏览器系列所需的信任设置。此设置优先于上游的 `DOTNET_DEV_CERTS_NSSDB_PATHS` 环境变量。 |
| `channel` | — | 用于解析 Aspire 包的 Aspire 通道，例如 `stable`、`staging` 或 `daily`。`aspire new`、`aspire init` 和 `aspire update` 可以记录它，`aspire add` 在非 C# AppHost 中读取它，`aspire update` 会在你没有传入 `--channel` 时使用它。 |
| `containerTunnel.baseImage` | — | 用于构建[容器隧道](/zh-cn/fundamentals/container-networking/#使用自定义隧道基础映像)代理映像的基础映像。除非该变量已设置，否则 CLI 会将它作为 `ASPIRE_CONTAINER_TUNNEL_BASE_IMAGE` 传递给 AppHost。 |
| `docs.api.sitemapUrl` | `https://aspire.dev/sitemap-0.xml` | `aspire docs api` 使用的 API 参考站点地图。保持未设置可改用内置的 aspire.dev 源。 |
| `docs.llmsTxtUrl` | `https://aspire.dev/llms-full.txt` | `aspire docs` 使用的 `llms.txt` 文档源。保持未设置可改用内置的 aspire.dev 源。 |
| `features.appHostServerV2` | `false` | 为此 AppHost 选择启用预览版的 AppHost Server v2。仅支持 TypeScript AppHost，且不支持 AppHost 服务器调试。请在 AppHost 的本地 `aspire.config.json` 文件中设置它；`aspire config set --global` 会拒绝该键。 |
| `features.defaultWatchEnabled` | `false` | 在运行 Aspire 应用程序时默认启用或禁用监视模式，以便在文件更改时自动重启。 |
| `features.experimentalPolyglotJava` | `false` | 启用或禁用实验性的 Java AppHost 支持。 |
| `features.experimentalPolyglotPython` | `false` | 启用或禁用实验性的 Python AppHost 支持。 |
| `features.experimentalPolyglotRust` | `false` | 启用或禁用实验性的 Rust AppHost 支持。 |
| `features.nugetSignatureVerificationEnabled` | `true` | 启用或禁用为 NuGet 操作默认设置 `DOTNET_NUGET_SIGNATURE_VERIFICATION` 环境变量。在 Linux 上启用时，除非你已将其设为 `false`，否则 CLI 会将该变量设为 `true`。 |
| `features.polyglotIntegrationFilterEnabled` | `false` | 启用或禁用实验性筛选器，它会将非 C# AppHost 中的 `aspire add`、`aspire integration list` 和 `aspire integration search` 限制为带有 `polyglot` NuGet 标记的集成。该筛选器采用失败即关闭的策略，因此对远程源启用它会隐藏所有集成。Azure DevOps Artifacts 源会忽略 `tags:` 查询范围，而 nuget.org 针对该标记不会返回任何第一方集成。只应对本地包源或 hive 启用它，此时 CLI 会从包的 `.nuspec` 文件中读取标记。 |
| `features.showAllTemplates` | `false` | 在 `aspire new` 和 `aspire init` 中显示所有可用模板，包括实验性模板。 |
| `features.showDeprecatedPackages` | `false` | 在 `aspire add` 的搜索结果中显示或隐藏已弃用的包。 |
| `features.stagingChannelEnabled` | `false` | 启用或禁用对 `staging` 通道的访问，以便提前获取预览功能和包。启用后，daily、local 和按 PR 构建的 CLI 也能解析 `staging` 通道。 |
| `features.updateNotificationsEnabled` | `true` | 启用或禁用 Aspire CLI 更新通知。 |
| `overrideStagingFeed` | — | `staging` 通道的源 URL。任何非空值都会让每个 CLI 构建都能解析 `staging` 通道，而有效的 `http` 或 `https` URL 会替换默认的 staging 源。要设置它，请运行 `aspire config set -g overrideStagingFeed <feed-url>`。若没有此设置或 `features.stagingChannelEnabled`，`--channel staging` 只在 `stable` 或 `staging` 的 Aspire CLI 构建上才能解析。daily、local 和按 PR 构建会拒绝它并报告恢复选项。该键不属于已发布的 JSON Schema，因此能识别架构的编辑器会将其标记为未知属性。 |
| `packages.<packageId>` | — | 非 C# AppHost 的承载集成包版本，以包 ID 为键。以 `.csproj` 结尾的值会被视为项目引用。`aspire add` 会添加条目，`aspire update` 会更新其版本。有关详细信息，请参阅[添加并还原集成](/zh-cn/app-host/typescript-apphost/#添加并还原集成)。 |
| `profiles.<name>.applicationUrl` | — | 启动配置文件的应用 URL，例如 `https://localhost:17000;http://localhost:15000`。要了解每种 AppHost 将启动配置文件存储在何处，请参阅 [AppHost 配置](/zh-cn/app-host/configuration/)。 |
| `profiles.<name>.environmentVariables` | — | 启动配置文件的环境变量。 |
| `sdk.version` | 已安装的 CLI 版本 | 非 C# AppHost 的 Aspire SDK 版本，它决定要使用的 `Aspire.Hosting` 包版本。`aspire update` 会更新此值。 |
| `skillSources.<name>` | 已启用内置 Aspire 源 | 由 `aspire agent init` 配置的具名代理插件市场和 OpenCode 技能目录。源会跨全局配置和项目配置合并。将 `skillSources.default.enabled` 设为 `false` 可排除内置源。有关字段和示例，请参阅[配置 AI 代理插件和技能源](/zh-cn/reference/cli/configuration/#配置-ai-代理插件和技能源)。 |

键中的每个 `.` 都对应 `aspire.config.json` 中的一个嵌套对象。例如，`aspire config set appHost.path ./apphost.mts` 会写入 `"appHost": { "path": "./apphost.mts" }`。请将 `<packageId>` 和 `<name>` 之类的占位符替换为你自己的值。

:::caution
`aspire config set` 会把键中的每个 `.` 和 `:` 都视为嵌套分隔符，因此无法写入名称中包含这些字符的键。像 `Aspire.Hosting.Redis` 这样的包 ID 包含点号，因此请使用 `aspire add` 添加包，或手动编辑 `packages` 对象。
:::
