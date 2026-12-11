# Email Studio

[English](README.md)

## 当前设计流程

主入口现用于整理并保存设计需求与偏好，完整 AI 设计生成待模型接入；此入口不交付规则填充的邮件。模板库仍可手动编辑。见[当前流程与剩余功能](docs/zh-CN/assistant-workflow.md)。本说明取代下方旧版填稿与促销工作台的入口描述。

## 网站版

本分支构建带官网读取后台的私有网站，访问者登录网址后使用，无需安装本地工具。访问范围、模型授权与浏览器本地存储的边界见[部署说明](docs/zh-CN/hosting.md)。

供内部团队使用的多品牌邮件设计工具，结合精选完整模板、可视化编辑和 AI 辅助。用户从成熟设计出发，在真实源码上改造，再自行编辑内容和布局，最后导出邮件 HTML 与配图。

## 当前状态

**少量信息生成初稿的本地原型。** 模板库与基于 GrapesJS 的编辑器已可在本地运行。首批导入来自两个 MIT 项目的 40 套完整源码示意模板，并单独保留原始 HTML。已实现文字／图片／按钮样式编辑、区块排序、撤销重做、IndexedDB 草稿、保存版本、手机预览、HTML／ZIP 导出和项目备份／导入。实际执行的 Chromium 流程及逐模板结果见 [validation/browser-report.json](validation/browser-report.json)。

新建邮件时提供品牌、目的与已确认活动内容，本地推荐三套源码设计，未配置模型也能规则填稿。本地开发服务已实现静态官网读取、品牌档案复用、文字槽位模型改写与选区修改建议；实际模型调用需配置服务端，尚未使用真实凭据验证。团队同步、共享部署、内部登录及真实收件测试仍待完成，详见[流程与模型配置](docs/zh-CN/assistant-workflow.md)。草稿仅保存在当前浏览器，更换设备／浏览器或清理存储前请导出项目 JSON 备份。

第一版目标为跨行业、跨用途的 **40–60 套精选模板**。当前已导入源码示意模板：**40**。本批用于编辑流程验证，不代表已完成整个精选目标或真实邮箱验收；每套模板的证据独立记录。

## 离线文件与完整应用

下载的单个 HTML 文件支持离线编辑和规则填稿，不会启动官网／模型服务。请下载[完整项目 ZIP](https://github.com/Ciyou1101/email-studio/archive/refs/heads/main.zip)，解压后在 Mac 安装 Node.js 并运行 `Start-Email-Studio.command`。脚本会在需要时安装依赖并打开本地应用，请保持终端开启。若 macOS 无法直接打开脚本，可在该目录运行 `bash Start-Email-Studio.command`。读取官网不需要模型密钥，AI 文案仍需单独配置模型。`npm run dev` 和 `npm run preview` 均提供本地接口。

## 本地运行

使用 Node.js 22.12 或更新版本（本次使用 Node.js 24 测试）。

```bash
npm ci
npm run dev
```

打开 Vite 输出的本地地址。开发服务默认仅监听 127.0.0.1，不会因此建立公开或团队共享服务。

```bash
npm test
npm run catalog:check
npm run build
npm run test:browser
```

浏览器测试会自行启动并关闭本地服务。Linux 使用已安装的 `@sparticuz/chromium`；其他系统先运行 `npx playwright install chromium`，Linux 也可通过 `CHROMIUM_EXECUTABLE_PATH` 指定运行程序。

`npm run build:standalone` 会生成 `../Email-Studio-Internal-Preview.html`，内嵌应用、模板、照片及许可声明。下载后用桌面浏览器打开即可试用，规则填稿可离线使用，AI 与官网读取需要配置后的本地服务。项目 JSON 可在试用文件和正常应用间转移草稿；此版本不提供团队共享存储。

可选重建模板：先执行 `python -m pip install -r requirements-curation.txt`，再执行 `python scripts/import_templates.py`。脚本保留原始文件，重新生成示意改编稿，并仅在原始源码与适配稿哈希均匹配时保留验证状态；输出变化时会重置适配证据，需重新验证。

## 加载或保存异常时

模板库与草稿、单个预览独立加载。旧页面阻止数据库升级或浏览器存储不可用时，会明确提示仅在当前标签页保留，仍可编辑和导出项目。关闭旧版页面后点击**重试本地保存**，可以保存临时编辑并读取已有草稿，无需清除浏览器数据。关闭临时标签页前请导出项目 JSON。回归结果见[加载报告](validation/loading-report.json)，可运行 `npm run test:loading` 验证升级阻塞、存储受限与预览超时。

## 导出后发送前

初始模板均含示例文案，包括示意优惠、姓名等事实；需替换为当前活动的已确认内容。ZIP 包含相对路径图片及许可／来源记录。请上传图片到 HTTPS 托管，替换图片与按钮／退订变量，再导入实际发送平台并进行真实收件测试。浏览器导出不等于兼容性认证。部分长模板可能超过 100 KB 审查预算，使用前应删减内容。原始字体层级及兼容分支会在编辑器支持范围内保留，修改后仍需平台与收件测试。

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
| 初稿流程与模型配置 | [流程与配置](docs/zh-CN/assistant-workflow.md) | [Workflow](docs/en/assistant-workflow.md) |
| 产品范围 | [产品范围](docs/zh-CN/product-scope.md) | [Scope](docs/en/product-scope.md) |
| 模板收录标准 | [收录标准](docs/zh-CN/template-curation.md) | [Curation](docs/en/template-curation.md) |
| 开发路线 | [开发路线](docs/zh-CN/roadmap.md) | [Roadmap](docs/en/roadmap.md) |
| 开发与 Agent 规则 | [中文对照](docs/zh-CN/agent-guidance.md) | [AGENTS.md](AGENTS.md) |

模板目录见 [catalog/index.json](catalog/index.json)，候选来源单独保存在 [catalog/sources.json](catalog/sources.json)。

## 仓库职责

原有 [emailhtml_helper](https://github.com/Ciyou1101/emailhtml_helper) 保留为研究资料档案。经过筛选的源码和必要规则将按来源及许可要求迁入本仓库。未来应用使用本仓库的资源运行，避免同时依赖两个在线仓库。

第一版供内部使用。公开注册、邮件发送及数据分析属于后续范围。当前编辑原型采用 GrapesJS，详见[实现说明](docs/zh-CN/implementation-notes.md)。第三方代码、图片、字体和编辑器的使用范围分别核实，不能根据仓库可见性推定许可。

涉及行为变更时同步更新中英文用户与开发文档，明确区分计划、已实现和已验证状态。

## 增强编辑体验验证版

三套源码模板新增区块／内容大纲、画布拖动手柄、绑定目标的换图预览及响应式分栏切换。从模板库的“试用增强编辑体验”进入。[操作说明与适用范围](docs/zh-CN/editor-trial.md)。

## 促销邮件工作台

填写品牌和真实优惠即可开始，按需添加商品卡、价格与链接。本次升级已有一套许可模板，提供可复用模块，不调用模型。[使用与来源说明](docs/zh-CN/promotion-template.md)。
