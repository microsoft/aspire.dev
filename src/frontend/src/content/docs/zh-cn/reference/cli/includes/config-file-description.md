---
title: 配置文件说明
---

从 Aspire 13.2 开始，Aspire 更倾向于使用带根的 `aspire.config.json` 文件进行项目范围内的配置。CLI 也可以读写用户范围内的全局默认值。

- **项目范围内的配置**

  项目范围内的设置位于带根的 `aspire.config.json` 文件中，它取代了较早的 `.aspire/settings.json` 模型。

- **全局配置**

  可以使用 `aspire config set --global ...` 设置用户范围内的默认值。当两者都存在时，项目范围内的设置会覆盖全局值。`appHost.path` 等项目特定值必须在本地 `aspire.config.json` 中配置。
