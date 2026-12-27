# STRATA

STRATA 2：登顶 Ascent、潮涌 Surge、暗影 Umbra 是开篇。接下来可探索天体图鉴、六篇手记与信号接收机。主景不含实心红日。文字、界面、GLSL 和原始场景分离，后续录制可以保留或隐藏界面。

## 玩法

1. Journey：鼠标横拖，滚轮连续推进或拖动底部时间尺；没有强制吸附，停在过渡中也能反向。Spectral view 切换等高伪色扫描，Read field note 打开当幕手记。第三幕左下角可进入图鉴。
2. Atlas：切换 Aurelia、Nivalis、Umbra，看由程序实时着色的风暴、冰裂纹与吸积盘。拖动旋转，± 调整 0.6 至 1.4 倍；聚焦星球后也可以用方向键。无 WebGL 时回退风景局部示意。
3. Field notes：打开任一条目，左右键翻页，Esc 关闭。三篇远征影像与三篇动态曲线研究交错展开。手记里的三个频点用于最后的接收器。
4. Receiver：拖动调谐标尺，或点 Seek signal 查找。信号改变等幅线山脊与实时滤波噪声，解锁三条文字消息后，在页脚读到最终日志。只在当前页面计数，不读取麦克风，不请求外部音频。

## 本地运行

本地使用 Node 24，依赖只装入项目。PowerShell 示例：

```powershell
$env:npm_config_cache = 'E:\Vibe\.npm-cache'
npm ci
npm run dev
```

首次预载会等待图像解码、字体和首帧，慢资源 9 秒后放行。滚轮、竖向滑动、方向键、底部刻度尺或箭头均可换幕。按住画面横拖，松手后有惯性与回弹。在 Index 选择章节，Esc 关闭。Sound 默认为关，开启后用 Web Audio 实时模拟风与海浪，不依赖音乐或外部服务。

## 构建、验证、部署

- 依次执行 `npm run lint`、`npm run typecheck`、`npm audit`、`npm test`、`npm run build`，最后 `npm run preview` 预览静态构建。覆盖分母为 src 下全部 JS，GLSL 在独立浏览器测试验证，不计入 JS 行覆盖。
- Vite 输出为 `dist`。Vercel 项目根目录选此目录，框架 Vite、构建 `npm run build`、输出 `dist`。无 API、Serverless、数据库、外部字体、运行时 CDN、跟踪器或环境变量。详见 [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite) 和 [Hobby 额度](https://vercel.com/docs/plans/hobby)。只有本地构建，没有推送、部署或开通服务。
- 运行时静态文件仅为构建后的 HTML、JS、CSS、字体、WebP、图标及许可证。若想换图，替换 public 中同名素材，并校准 GLSL 的 focus 和地平线。手工复制部署包只需 dist 的内容。
- 上一个已审核版本 5aeff4b。回退时可在独立目录检出该提交重新构建或切回对应静态包。不要将本地证据目录 reports 推送到公共仓库。

## 分层与视觉

- 视觉基调：Asymmetric / Editorial，Immersive / Art-directed。纸灰 #dce1e7、岩黑 #101318、信号橙 #ff6419、白 #fff；Geist 可变字体与 IBM Plex Mono 本地提供。图形标志为定制山脊。箭头和鼠标采用 Tabler Outline 路径，许可证随包；菜单线与反馈用 CSS。避免引入外部图标服务。
- src/motion.js：角速度、阻尼弹簧、速度衰减与取景。src/input.js：指针捕获与跟随。src/scroll.js：ScrollTrigger 钉住舞台，原生滚动是相机、转场、标题和刻度尺的共同进度源。
- src/render.js 和 src/world.frag：全屏 WebGL 三角形；基于 2D 风景底片重投影的 2.5D 镜头，不是完整建模。通过针孔射线、球面投影与近景深度差实现视差、水平旋转。色散根据移动速度衰减为零，滚动按曲面波前换景。画布上限约 210 万像素，WebGL 不可用时走静态叠化。统一的连续进度每绘制帧最多变化 0.035 幕，目录选取与跨首尾操作仅在遮罩下重定位。
- src/atlas.js 与 src/orbits.frag：正常渲染仅输入算法生成的 256² 噪声查找表和姿态参数，不采样照片。src/instruments.js 绘制三种动态曲线及调谐地形。src/archive.js 保存原创虚构手记和观测参数，不是天文测量数据。
- src/main.js：预加载、字幕、目录、遮罩、焦点与音效；src/audio.js 合成两层带通风噪。Mask / Clip Transition 为 370ms，滚动时长随用户手势，非手势跨幕推进给足镜头移动时间。系统减少动效时关闭镜头、色散、惯性、自定义光标及 CSS 位移动画，保留淡变。
- [美术提示词](docs/artwork.md) · [技能和流程](docs/workflow.md)
