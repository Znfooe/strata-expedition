# STRATA

[在线体验](https://strata-expedition-eta.vercel.app/) · [本地运行](#本地运行) · [MIT + NO CLAUDE（MITNC-1.0）](LICENSE)

STRATA 7 是一个分为五个独立视图的交互远征站。除展厅外四个模块共 15 项（3 个景观、3 个天体、6 篇手记、3 段传输），展厅 13 件作品共 51 项（12 × 4 个观测条目、3 种点云形态），合计 66 项。按可选择的内容计，不把过场、动效层、缩放档位或按钮计作内容。未新增静态画作或外部运行时服务。

## 玩法

顶部导航或 Index 进入对应模块，不再通过纵向滚动穿越不同模块。导航和目录顺序为 Journey → Exhibits → Atlas → Field notes → Receiver，地址依次为 `#/journey`、`#/exhibits/signals`、`#/atlas`、`#/field-notes`、`#/receiver`，刷新或前进、后退可定位到模块或单件展品。首次打开 `#/exhibits` 进入第一件；离开展厅再点击顶部 Exhibits 则回到刚才那一件。手机窄屏使用 Index。

1. Journey：Play flight 沿原滚动路径自动穿过 Whiteout 冰晶隧道与 Freefall 引力涡旋，Pause / Resume 暂停或继续，手动滚动接管。可水平拖拽，或沿底部时间尺来回寻帧，不自动吸附。Spectral view 切换光谱，Read field note 阅读手记。减少动效时关闭自动飞行，渐变换幕。
2. Exhibits：从顶部直达展厅，或开 Index 选任一幕。按顺序是波形记忆、地壳切片、液态金属、引力排字、未寄出的信、食相仪、空间航道、微观培养皿、机械翻牌、光学碎片、双频地平线、日光百叶及 Echoes。各幕有独立交互和文本；Echoes 按住画布散开、横拖旋转、松手聚合，也可用 Disperse / Reassemble 按钮。
3. Atlas：切换 Aurelia、Nivalis、Umbra，看由程序实时着色的风暴、冰裂纹与吸积盘。拖动旋转，± 调整 0.6 至 1.4 倍；聚焦星球后也可以用方向键。无 WebGL 时回退风景局部示意。
4. Field notes：点击任一张照片或曲线图，原图从当前位置放大为主图，标题和正文依次展开。桌面沿原列扩展，竖屏在顶部展开。左右键翻页，Esc 或 Close 收回到最初的卡片，保留列表滚动位置；放大过程中也能反向收回。手记里的三个频点用于最后的接收器。
5. Receiver：拖动调谐标尺或点 Seek signal 解锁三条消息和接收器下方的最终日志。仅当前页面计数，无需麦克风权限。

### 滚轮与展厅交互

Journey 镜头和展厅的滚轮灵敏度为原来的 50%。同一设备上，原来能走完全程的滚动量现在只推进一半。没有拉长转场时间；自动飞行、拖动、键盘、触屏和普通页面阅读保持原速。

- 第 03 件 Liquid core（#/exhibits/alloy）：向下滚动从 Quicksilver 依次过渡到 Bismuth、Magma、Verdigris。点选材质后可从该阶段继续滚动。
- 第 08 件 Living archive（#/exhibits/culture）：向下滚动依次进入 Spore、Colony、Bloom、Drift，也可点选或反向回看。显微镜中细胞从 1 个到 2 个、7 个、23 个，读数与选中态同步。
- 第 10 件 Fracture lab（#/exhibits/prism）：滚动或拖动进度尺，让 305 个三角切面绕着留白聚成原创歌者侧影 Aftervoice，反向滚动可拆开。四种材质共用同一组终点，换色保留拼合进度。
- 第 13 件 Echoes（#/exhibits/echoes）：向下滚动依次展示 Knot、Throat、Iris，末尾不会自动跳回第一件。点云仍可旋转、打散和重聚。
- **换展品或切阶段**：短屏先正常读到边缘。常规滚轮同向两格切一次，细小输入累积到 88px，单次最多计 44px。未满一步时，换向、切换操作或停顿超过 1 秒会清除积累。触发后，同一串惯性输入（间隔不超过 175ms）不会连跳。
- **拼合碎片**：按滚动距离连续推进，起步门槛 44px，全程 960px，单次最多计 160px。端点动画完成后，下一次独立操作才可换展品。
- 上下键、Page Up / Page Down 或纵滑仍可推进；左右键、下栏导航和空白区横滑可跳过。回访保留进度，刷新重置。
- src/wheel.js 统一滚轮单位和灵敏度；src/reels.js 管理局部播放和换站边界；src/culture.js 实时模拟分裂、出芽与漂移；src/portrait.js 直接绘制原创几何网格，无肖像贴图。

## 本地运行

本地使用 Node 24，依赖只装入项目。PowerShell 示例：

```powershell
$env:npm_config_cache = 'E:\Vibe\.npm-cache'
npm ci
npm run dev
```

首次预载会等待图像解码、字体和首帧，慢资源 9 秒后放行。Journey 内用滚轮、竖向滑动、方向键、底部刻度尺或箭头换幕；按住画面横拖，松手后有惯性与回弹。在 Index 选择章节，Esc 关闭。Sound 默认为关，开启后用 Web Audio 实时模拟风与海浪，不依赖音乐或外部服务。

展厅一次显示一件作品。底部箭头循环前后换件，13 段进度尺可直接定位；方向键、Home / End、Page Up / Page Down、空白区横滑也可浏览。纵向先阅读本件内容，首尾不自动跳转。交互画布优先处理自己的方向键。点作品内部选项可切换观测内容。

## 构建、验证、部署

- 依次执行 `npm run lint`、`npm run typecheck`、`npm audit`、`npm test`、`npm run build`，最后 `npm run preview` 预览静态构建。覆盖分母为 src 下全部 JS，GLSL 在独立浏览器测试验证，不计入 JS 行覆盖。
- [Vercel 正式站](https://strata-expedition-eta.vercel.app/) 使用现有 Hobby 项目。通过插件发布本地验证过的 `dist` 内容与仅含响应头的 `vercel.json`，不在云端二次构建。无 API、Serverless、数据库、外部字体、运行时 CDN、跟踪器或环境变量，不添加付费服务。
- 运行时静态文件仅为构建后的 HTML、JS、CSS、字体、WebP、图标及许可证。调整实时全景请编辑 src/terrain.glsl；替换 public 中同名素材仅影响归档、预览图或降级。手工复制部署包只需 dist 的内容。
- `npm run build` 会将根目录的 `LICENSE` 复制为 `dist/strata-license.txt`。发布时请保留它和随包的第三方许可。仅运行 `vite build` 会跳过这一步。
- 本地验证记录保存在 `reports/`，不随源码或部署包发布。

## 分层与视觉

- 视觉基调：Asymmetric / Editorial，Immersive / Art-directed。纸灰 #dce1e7、岩黑 #101318、信号橙 #ff6419、白 #fff；Geist 可变字体与 IBM Plex Mono 本地提供。图形标志为定制山脊。箭头和鼠标采用 Tabler Outline 路径，许可证随包；菜单线与反馈用 CSS。避免引入外部图标服务。
- src/motion.js：角速度、阻尼弹簧、速度衰减与取景。src/input.js：指针捕获与跟随。src/scroll.js：ScrollTrigger 钉住舞台，原生滚动是相机、转场、标题和刻度尺的共同进度源。
- src/render.js、src/terrain.glsl 与 src/world.frag：双遍 WebGL。先用确定性噪声在离屏帧缓冲渲染山脊、冰海、沙丘、行者和三种天体，再以视差镜头、光谱、速度色散和 src/passage.glsl 的两个极坐标隧道合成。WebGL 首屏不上传照片。保留原有 WebP 供索引、手记、社交封面及无 WebGL 降级。连续滚动每次镜头推进不超过 0.035 幕，跨区和首尾选择在遮罩下重定位。
- src/routes.js、src/routes.css：五路哈希导航、记录历史、展厅翻页和方向遮罩。仅在 Journey 开启滚动钉住；展品换场先预绘来件，再裁切揭幕并收回上一件。src/selection.js 在作品内部按内容使用波形、百叶、光圈等遮罩；WebGL 展品保留自身的连续形变。
- src/exhibits.js、src/phenomena.js 调度当前展品的实时画面，src/prints.js 绘制波形、航道和液体降级效果，src/alloy.frag 用距离场渲染液滴，src/sculpture.js 以同一组 63,360 个顶点在三种拓扑间映射，无 WebGL 时降采样至 12,288 个点。
- src/atlas.js 与 src/orbits.frag：正常渲染仅输入算法生成的 256² 噪声查找表和姿态参数，不采样照片。src/instruments.js 绘制三种动态曲线及调谐地形。src/archive.js 保存原创虚构手记和观测参数，不是天文测量数据。
- src/logbook.js 维护原位图片、翻页及焦点，src/unfold.js 通过 Web Animations 联动图片尺寸、裁切和排版。原生 dialog 保持焦点隔离，Field notes 不切路由、不执行全屏遮罩。减少动效时改为 160ms 淡变，Journey 的 Read field note 入口保持原行为。
- src/main.js：预加载、字幕、目录、遮罩、焦点与音效；src/audio.js 合成两层带通风噪。Mask / Clip Transition 为 370ms，滚动时长随用户手势，非手势跨幕推进给足镜头移动时间。系统减少动效时关闭镜头、色散、惯性、自定义光标及 CSS 位移动画，保留淡变。
- [美术提示词](docs/artwork.md) · [技能和流程](docs/workflow.md)

## 许可

STRATA 由 Znfooe 以 [MIT + NO CLAUDE（MITNC-1.0）](LICENSE) 公开源码。采用的是[明确点名 Anthropic 的 1.0 冻结版](https://github.com/the-shop/mitnc/releases/tag/v1.0)，不是标准 MIT 或 OSI 开源许可。

- **排除对象**：不向 Anthropic, PBC、协议定义的关联方、代表其行事的人员及为其利益运作的系统授予使用权，包括抓取、模型训练和评估。
- **其他用户**：可按协议使用、修改、分发和商用。独立用户可为自己的非 Anthropic 用途选择工具，这不授予 Anthropic 留存或训练等权利。再分发时须保留版权及许可声明，衍生作品仍受第 2 条约束。
- **第三方内容**：上述许可只适用于 Znfooe 有权授权的部分。[Geist](public/geist-license.txt)、[IBM Plex Mono](public/ibm-plex-mono-license.txt)、[Tabler Icons](public/tabler-license.txt)、[GSAP 与 ScrollTrigger](https://gsap.com/standard-license/) 等仍适用各自的许可。
