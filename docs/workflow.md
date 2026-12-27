# 本地流程

## 第七版
Field notes 的三张照片、三幅实时曲线采用 Shared Element Transition：原位置保留尺寸，移动同一个媒体节点，根据缩略图位置、悬停比例、视差及页眉裁切衔接阅读版式。840ms 展开、620ms 收回的时间用于跨列宽和屏高的空间追踪，以及让题头和正文依次可读；提前关闭直接倒放，减动时 160ms 淡变。回位目标固定为最初入口，阅读中翻页不改路由。标签：Editorial / Asymmetric、Easing、Immersive。无新图片、依赖或服务。

开发前清点 97 个用户候选，项目级目录不存在，按任务、输入输出、耦合度评分见 reports/skills-v7.csv。调用 redesign-existing-projects 98、frontend-design 97、design-taste-frontend 88 保持图文层级；motion-web 100 设计可逆的开合节奏；ui-ux-pro-max 86 对照移动和键盘；playwright 76 只用于开发期隔离组件的尺寸和静帧；tdd 67 用于可观测的开合、翻篇和减动边界，沿用项目已有 logbook 接口和独立预登记流程。imagegen 0。正式站使用 Vercel deployments-cicd 100、verification 77，核对原项目、域名和发布文件，分数沿用 reports/9c83da5/vercel-skills.csv。

A 提交后按 SHA 保存静态、单元、覆盖率和构建清单；B 在 E:/Vibe/strata-b-qa/v7/plan-v7.md 预登记 F01–F24，留样 dc6ff57；C 独立审阅代码和测试证据。按用户确认，审核通过后仅更新现有正式站，不推送 GitHub。

9489399 未单独发布：C 复读 F13 逐帧证据时发现 Esc 中断后存在悬停比例突变与连续 Esc 提前关闭问题。交接时先保持起点比例再交回 CSS；在 keydown 阶段拦截重复 Esc；推迟 Close 和题头显现以免与导航重叠。重新提交并以真实媒体矩形、可见性而非仅占位尺寸复测，保留首轮不通过记录。

## 第六版
第 03 件 Liquid core 和第 13 件 Echoes 接入第 08 件的分阶段滚动。滚轮、纵滑、方向键、点选共用选中状态，着色器与降级绘制均由同一段 380ms 缓动驱动；减少动效时直接定位，保留文字淡变。到末阶段时提示反向回看，边界等待形变完成和新手势。保留横拖惯性、按住散开和底栏直接跳转，不改变其余展品的滚动模式。标签：Editorial / Asymmetric、Easing、Liquid、Immersive。无新增依赖和美术资产。

开发前按 [三维适配表](skills.csv) 复核 97 个用户级候选及宿主补充项，项目级目录不存在。沿用 frontend-design 97、design-taste-frontend 88、redesign-existing-projects 98 保留展厅版式，motion-web 100 处理滚动与形变，ui-ux-pro-max 86 对照移动端触控，playwright 76 仅检查隔离组件静帧，tdd 67 用于先锁定阶段边界与中间值（4 例先失败再通过）。不调用 imagegen（0）。沿用 Vercel 发布适配表 reports/9c83da5/vercel-skills.csv，deployments-cicd 100 用于同项目发布，verification 77 用于静态包和正式域名验证。

开发 A 提交后留存静态检查、单测、构建和清单于 reports/提交号/。独立测试 B 在 E:/Vibe/strata-b-qa/v6/plan-v6.md 预登记 24 组用例并保留 9c83da5 基线，审核 C 独立复核实现与测试。按用户确认，放行后仅更新现有 Vercel 正式站，不推送 GitHub。

## 第五版
按两次反馈调整展厅。移除 Lost stars、Interference、Ink weather 的内容、交互、渲染和入口；13 件作品 51 个选项，已移除链接与其他未知路径一样归到 Journey。保留无关的显微镜末阶段 Drift。只在第 08 件与第 10 件使用局部滚动；不在各次进度变化中添加历史记录。四阶段以 380ms 演进，肖像 320ms 追随进度，减少动效立即到目标状态，保留文本淡变。原截图无角色素材，中间稿使用具象原创短发歌手。收到后续反馈后重新清点 Skills，沿用本节评分，将 Exhibits 移到导航及目录的第二位。已查阅 Piapro 官方角色介绍，无角色原图输入，不采样外部图像。最终改为原创负空间侧影 Aftervoice，以 305 个网格切面环绕留白。沿用 Editorial / Asymmetric、Immersive / Art-directed；主要交互为 Easing、Particle Effect、Path Follow。

开发前按 [三维适配表](skills.csv) 重查 97 个本地候选及宿主补充项，项目级目录不存在。沿用 frontend-design 97、design-taste-frontend 88、redesign-existing-projects 98 保持版式并改造进度区，motion-web 100 调整手势和缓动，ui-ux-pro-max 86 对照触控与窄屏，playwright 76 在隔离组件检查静帧，tdd 67 因适合先锁定输入边界而调用。algorithmic-art 82（32/24/26）用于确定性三角网格；不调用 imagegen（0）。显微镜开发协作者调用 algorithmic-art 89、motion-web 83、playwright 73 制作种子几何和独立渲染静帧。开发 A 自测限定为模块和单元测试，测试 B 在 E:/Vibe/strata-b-qa/v5/plan-v5.md 预登记 S01–S72，审核 C 独立只读。上一个本地放行版本 9f11fc6 留样于该测试目录。bda4f9c 的 S59 首入峰值与 S69 滑杆手势穿透问题不作豁免，按独立对照证据改用简化的翻牌面、软件绘制晶体和独立触控边界，新提交重新验证。证据按实际提交号存放在 reports/，不上传。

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
