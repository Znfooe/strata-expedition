# 本地流程

## 第四版
用户指定五个入口改为按点击切换，取代原有整站连续滚动。三幕相机只在 Journey 内滚动；展厅按单件路由进入。各独立模块不再拼接成单页。标签为 Editorial / Asymmetric、Mask / Clip Transition、Easing / Spring、Immersive / Art-directed。不添加图像资产。跨作品裁切用 520ms，使画面、方向性标题及序号完成一次空间交接；展品内的选择反馈控制在 150–400ms，减少动效改用淡变。

开发前重新清点本地和项目级 Skills，候选按 [评估表](skills.csv) 的任务、输入输出及工作流维度复核，沿用第三版评分（imagegen 0）。调用 frontend-design 97、redesign-existing-projects 98 和 design-taste-frontend 88 保留原视觉并重整层级，motion-web 100 处理跨页与作品交接，ui-ux-pro-max 86 检查窄屏，playwright 76 查看开发静帧，tdd 67 因可先固化路由、手势和异常边界而采用。作品内部选择动效的开发协作者调用 motion-web 93 设计遮罩、microinteractions-motion 80 处理连击时序、playwright 73 独立验证遮罩样例；未执行站点集成测试。

旧构建 33b4727 未合并，独立测试原始记录在 E:/Vibe/strata-b-qa/v3/report-33b4727.md，其中 T59 针对跨整站长页的长帧，旧结论不作豁免或继承。B 在 E:/Vibe/strata-b-qa/v4/plan-v4.md 单独登记 S01–S60，针对路由、单件进出及回退重新测试，C 独立审核。开发 CI 证据按实际提交号写入 reports/。无新增依赖、推送或上线操作。

## 第三版
在新增需求前重新清点用户与项目 Skills，按 skills.csv 中的三维评分复用候选，未变的评分沿用。与前版差异：不使用 imagegen（仅程序化绘制，改评 0 分）。采用 frontend-design 97、taste-skill 88、redesign-existing-projects 98 设计差异化展览，motion-web 100 处理连续可中断飞行，ui-ux-pro-max 86 检查布局，playwright 76 开发静帧，tdd 67 用于先写飞行控制测例。独立渲染模块开发还采用 algorithmic-art（32/24/26=82，纤维拓扑与确定性几何）。标签：Experimental / Asymmetric，Easing / Spring、Liquid、RGB Split，Immersive / Art-directed。自动飞行与点云形变时长由可读性和连续穿越距离决定，可手动接管，并尊重减少动效。

开发 A 在本地 feature/flight 分支，自测外由 B 独立跑浏览器，C 在生产构建复测后决定是否放行。基线 c4df729 于 2026-12-27 完成独立测试、审核与本地合并；对应日志在 reports/c4df729。图像素材清单仅记录先前版本，第三版不产生新图像资产。

排版边界：界面统一使用标题、分题/选项、正文、标注四级字号，字重归一为 500、550、780；字号随视口自适应。用户要求不同作品的构图差异明显，展品内的引力扭字、百叶切字、翻牌字、环形路径字等按几何图形绘制，并非导航与正文的额外字号级别。故障回退以单件作品为界，GL 编译或链接异常时在新画布重试 2D，避免阻断目录揭幕和页面帧循环。

## 第二版
再次清点本地技能，沿用下表与开发侧 7 项调用；新增 redesign-existing-projects（任务 40 / IO 29 / 流程 29，98），仅扩展原技术栈。开发角色的 GLSL 专项协作者单独交付 orbits.frag，采用 algorithmic-art（76，噪声与程序化绘制）和 playwright（71，着色器静帧单独自测）。未赋予集成与审核权。测试 B 和审核 C 独立复核，保留 5aeff4b 版本包。沿用本地字体、JS 和既有依赖。仅接收机和手记三种图谱使用 2D Canvas，星球使用独立的 WebGL 着色器。

交互参考：阅读 Awwwards 的 [PortalGL](https://www.awwwards.com/sites/portalgl) 与 [Shopify Live Globe](https://www.awwwards.com/sites/shopify-live-globe-2026) 作品介绍，关注 DOM 与三维场景同步、可操控空间中的数据展示。未复制网站源码、商标或作品素材，也不依赖这两个项目。为适配连续滚动需求，取消旧版固定延时后的强制翻页。

自检先读用户级 .workbuddy/skills 的 97 个目录和宿主列表，项目没有 .workbuddy/skills。评分依据为任务匹配 40、输入输出 30、工作流耦合 30，详见 [评估表](skills.csv)。开发 A 采用以下技能：

- frontend-design：让视觉主体承担叙事，控制屏幕层级。
- motion-web：手势物理、ScrollTrigger 与减少动效。
- design-taste-frontend：非对称画面、留白与排版，采用 9 / 9 / 3 的变化度、运动、密度。为遵守轻量部署约束，使用原生 JS，而非通用默认 React；交互时间线选用户指定的 GSAP。
- ui-ux-pro-max：本地 search.py 查询 immersive cinematic gallery storytelling，取触控、焦点与可读性规则。不采用通用转化页或跳切建议。
- imagegen：生成及重绘图片。未使用外部图像 API 或付费图库。
- tdd：采用公开接口的行为测试方法；先验证运动接口缺失的失败，再实现。其余单测围绕适配器隔离，不替代独立浏览器测试。
- playwright：通过项目内 playwright-core 驱动已有浏览器，仅用于开发阶段静帧排版，未进行自身集成验收。

B 与 C 都以独立、无会话继承的上下文启动。平台基础系统规则强制共享，无法建立三套不同的基础系统指令；三方角色任务、会话和变量隔离。B 在项目外保存用例和集成证据，不修改开发代码；C 只读审核。每次提交后重新执行静态检查、单测、生产构建，再将构建交给 B，C 核对后才能合并。本地日志在 reports，非发布包内容。
