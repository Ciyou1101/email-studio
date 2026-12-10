# Email Studio

[English](README.md)

供内部团队使用的多品牌邮件设计工具，结合精选完整模板、可视化编辑和 AI 辅助。用户从成熟设计出发，在真实源码上改造，再自行编辑内容和布局，最后导出邮件 HTML 与配图。

## 当前状态

**规划与仓库初始化阶段。** 当前包含已讨论的产品范围、模板收录标准、候选来源清单和开发路线。编辑器、AI 接入、模板导入与邮件导出验证尚未实现。

第一版目标为跨行业、跨用途的 **40–60 套精选模板**，需要有明显的版式差异。这是筛选目标，不是已交付或已验证数量。当前已导入模板：**0**。来源文件数量不计为可编辑模板数量。

## 目标使用流程

1. 提供品牌官网或现有素材，说明邮件目的。
2. 查看少量适合且有完整源码的模板，由助手推荐其中一套。
3. 使用已确认事实和品牌素材，在选定模板源码上改造。
4. 直接编辑文字、图片、按钮、区块与列，也可让 AI 修改选中部分。
5. 查看桌面和手机效果，补齐链接，导出 HTML 和配图。

手动编辑与 AI 编辑必须操作同一份有版本记录的文档。确认稿与最终导出使用相同的内容及布局来源。

## 项目文档

| 文档 | 简体中文 | English |
| --- | --- | --- |
| 产品范围 | [产品范围](docs/zh-CN/product-scope.md) | [Scope](docs/en/product-scope.md) |
| 模板收录标准 | [收录标准](docs/zh-CN/template-curation.md) | [Curation](docs/en/template-curation.md) |
| 开发路线 | [开发路线](docs/zh-CN/roadmap.md) | [Roadmap](docs/en/roadmap.md) |
| 开发与 Agent 规则 | [中文对照](docs/zh-CN/agent-guidance.md) | [AGENTS.md](AGENTS.md) |

模板目录见 [catalog/index.json](catalog/index.json)，候选来源单独保存在 [catalog/sources.json](catalog/sources.json)。

## 仓库职责

原有 [emailhtml_helper](https://github.com/Ciyou1101/emailhtml_helper) 保留为研究资料档案。经过筛选的源码和必要规则将按来源及许可要求迁入本仓库。未来应用使用本仓库的资源运行，避免同时依赖两个在线仓库。

第一版供内部使用。公开注册、邮件发送及数据分析属于后续范围。编辑器技术在导入、编辑与导出验证后选定。第三方代码、图片、字体和编辑器的使用范围分别核实，不能根据仓库可见性推定许可。

涉及行为变更时同步更新中英文用户与开发文档，明确区分计划、已实现和已验证状态。
