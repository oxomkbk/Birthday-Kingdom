<div align="center">

# 生日王国 · Birthday Kingdom

**星辰为你闪耀 · 一座只为你而存在的 3D 生日世界**

用 Three.js 实时生成的一座生日王国：25 米五层蛋糕、宫殿、樱花花园、月光湖、摩天轮、盛典大厅、1400 盏天灯与 60,000 发烟花。可以走进去、飞起来、坐摩天轮、拍照、许愿，或播放一段约 3 分钟的生日仪式。

![Three.js](https://img.shields.io/badge/Three.js-r187-black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF)
![WebGL2](https://img.shields.io/badge/WebGL-2.0-red)
![MIT](https://img.shields.io/badge/license-MIT-green)
![Local First](https://img.shields.io/badge/local--first-photos%20%26%20wishes-blue)
![Node](https://img.shields.io/badge/Node.js-20.19%2B-339933)

[中文](#中文) · [English](#english)

<sub>by <a href="https://github.com/oxomkbk">@oxomkbk</a></sub>

</div>

<p align="center">
  <a href="screenshot/01-birthday-kingdom.jpg"><img src="screenshot/01-birthday-kingdom.jpg" alt="生日王国全景 / Birthday Kingdom" width="100%"></a>
</p>

<p align="center"><sub><b>生日王国全景</b> — 烟花、天灯、热气球与宫殿<br>Birthday Kingdom — fireworks, lanterns, balloons and the palace</sub></p>

---

# 中文

> 这不是一张生日贺卡，而是一座可以走进去的生日王国。
> 所有场景、灯光、烟花、天灯与交互都在浏览器里实时生成；照片、心愿与贺卡只保存在你的设备上。

## ✨ 亮点

- **电影级生日仪式** — 17 幕、约 3 分钟的完整体验：点亮蜡烛 → 许愿 → 吹蜡烛（可选用麦克风）→ 切蛋糕 → 金色涟漪 → 万物绽放 → 烟花盛典 → 名字写进星空 → 万盏天灯 → 最后的祝福 → 回忆幻灯片；可随时跳过、无限重播。
- **可探索的 3D 王国** — 宫殿、盛典大厅、樱花花园、月光湖、摩天轮、旋转木马、观光列车、山谷过山车、热气球、天鹅船；支持第一 / 第三人称、奔跑、跳跃、飞行与场景互动。
- **25 米五层生日蛋糕** — 奶油、糖霜、皇冠与烛光；可以亲手点蜡烛、许愿、吹灭、切开并收集蛋糕切片。
- **个性化邀请** — 名字、标题、日期、年龄、欢迎语、蛋糕文字、许愿提示、烟花文字、最终祝福、生日祝福、三封信、朋友的祝福、回忆标题、隐藏惊喜、12 份礼物与主题色，全部可改。
- **回忆相册** — 上传照片、写标题与日期、电影式幻灯片、回忆画廊；拍照模式支持视野、曝光、景深、滤镜、文字、相框与最高 3× 分辨率。
- **许愿、礼物与收集** — 私密心愿化作天灯与心愿星；12 份魔法礼物、12 颗记忆之星、6 把金色钥匙、8 个集字、3 个宝箱与多项成就；还有接礼物、戳气球、投掷、星星、泡泡等小游戏。
- **控制中心与世界地图** — 11 个标签页、实时小地图、进度环、画质 / 音频 / 按键设置与 F3 性能诊断；`1`–`0` 快速切页。
- **本地优先** — 没有后端，照片与心愿使用 IndexedDB / localStorage 保存在本机；可上传自定义背景音乐；同一地址再次打开会保留进度。
- **性能** — 静态网格合批、自适应分辨率、5 档画质（智能 / 流畅 / 高清 / 极致 / 电影）与 GPU 计时；1400 盏天灯与 60,000 发烟花在 GPU 上实时运行。

## 📸 截图

<p align="center"><sub>实机截图，包含 HUD 与控制中心。<br>Captured from the running app, including the HUD and Control Center.</sub></p>

<table>
  <tr>
    <td width="50%">
      <a href="screenshot/02-birthday-welcome.jpg"><img src="screenshot/02-birthday-welcome.jpg" alt="生日欢迎" width="100%"></a>
      <br><sub><b>生日欢迎</b> — 写下名字，进入只为你存在的世界<br>Welcome — enter a world made only for you</sub>
    </td>
    <td width="50%">
      <a href="screenshot/03-palace-blossom.jpg"><img src="screenshot/03-palace-blossom.jpg" alt="樱花宫殿" width="100%"></a>
      <br><sub><b>樱花宫殿</b> — 灯火、花瓣与烟花<br>Palace in Blossom — lights, petals and fireworks</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <a href="screenshot/04-lantern-lake.jpg"><img src="screenshot/04-lantern-lake.jpg" alt="月光湖天灯" width="100%"></a>
      <br><sub><b>月光湖天灯</b> — 湖面倒影与漫天灯火<br>Lantern Lake — reflections and a sky of lanterns</sub>
    </td>
    <td width="50%">
      <a href="screenshot/05-grand-hall.jpg"><img src="screenshot/05-grand-hall.jpg" alt="盛典大厅" width="100%"></a>
      <br><sub><b>盛典大厅</b> — 水晶吊灯与金色长廊<br>Grand Hall — chandeliers and gilded colonnades</sub>
    </td>
  </tr>
</table>

## 🚀 快速开始

环境：**Node.js 20.19+ / 22.12+**，支持 **WebGL2** 的现代浏览器。首次进入会实时生成整座王国，请等待进度条走完；建议佩戴耳机。

### 方式一：双击启动器（推荐）

双击 **`启动生日王国.cmd`**：

- 首次运行会自动 `npm install`；如果 `dist/` 不存在会自动构建。
- 在 `http://127.0.0.1:5188/` 打开；请保持命令行窗口开启，按 `Ctrl+C` 停止。
- 固定使用 5188 端口，这样浏览器里的照片、心愿与进度能持续保留。

### 方式二：开发模式

```bash
npm install
npm run dev
```

打开终端提示的地址（Vite 默认 `http://localhost:5173/`）。

生产构建与预览：

```bash
npm run build
npm run preview
```

> 修改 `public/birthday.config.json` 后，使用启动器预览时需要重新 `npm run build`；直接在网页「个性化设置」里改则即时生效（保存在本机）。

## 🎮 操作

| 操作 | 按键 / 输入 |
| :--- | :--- |
| 锁定视角 / 环顾 | 点击画面 · 移动鼠标 |
| 移动 | `W` `A` `S` `D` |
| 奔跑 / 飞行加速 | `Shift` |
| 跳跃 / 飞行上升 | `Space` |
| 飞行下降 | `C` |
| 起飞 / 降落 | `O` |
| 互动 / 起身 / 下车 | `E` |
| 切换第一 / 第三人称 | `V` |
| 控制中心 | `Tab`（`1`–`0` 切换标签页） |
| 世界地图 | `M` |
| 拍照模式 | `P`（拍照时 `Q` 快门） |
| 步行时电影漫游 | `C` |
| 隐藏界面 | `H` |
| 性能诊断 | `F3` |
| 关闭 / 释放鼠标 | `Esc` |

## 🎀 个性化

- **网页内**：控制中心 →「个性化设置」，改名字、祝福、信件、主题色等；支持导入 / 导出配置。
- **配置文件**：`public/birthday.config.json`，字段包括 `name`、`title`、`date`、`age`、`welcome`、`subtitle`、`cakeText`、`wishPrompt`、`fireworksText`、`finalText`、`blessings`、`letters`、`friendsWishes`、`memoryTitles`、`hiddenSurprise`、`gifts`、`accent`、`accent2`。
- **照片**：回忆相册 → 添加照片；支持标题、日期、幻灯片与回忆画廊。
- **背景音乐**：个性化设置 → 音频，上传自己的音乐（仅保存在本机）。
- **画质**：控制中心 → 画面；5 档预设，可调渲染比例、曝光、阴影、反射、Bloom 等。

> 默认寿星名是 `泥嚎糕手`，请在 `public/birthday.config.json` 或网页「个性化设置」中改成你想祝福的人。

## 📁 项目结构

| 文件 | 职责 |
| :--- | :--- |
| `index.html` | 页面入口、加载屏与欢迎卡 |
| `src/main.js` | 启动入口 |
| `src/core/App.js` | 世界构建、渲染循环、开场与电影巡游、模块编排 |
| `src/core/Config.js` | 个性化配置、默认文案、导入 / 导出 |
| `src/core/Storage.js` | IndexedDB / localStorage 本地存档 |
| `src/ui/UI.js` | HUD、控制中心、地图、相册、设置、拍照面板 |
| `src/world/` | 宫殿、蛋糕、大厅、花园、公园、月光湖、烟花、天灯等场景模块 |
| `src/systems/` | 玩家、相机导演、生日仪式、回忆、小游戏、音频、粒子、物理、进度 |
| `public/birthday.config.json` | 寿星信息与祝福文字 |
| `dist/` | 预构建产物，启动器直接预览 |
| `screenshot/` | README 截图与原始截图 |
| `启动生日王国.cmd` | Windows 一键启动器（自动安装依赖 / 构建 / 预览） |
| `package.json` / `vite.config.js` | Three.js r187 + Vite 8 |

## 🔒 隐私与说明

- 照片、心愿、贺卡与进度只保存在当前浏览器（IndexedDB / localStorage），不会上传服务器。
- 清除浏览器站点数据会丢失存档；建议固定使用 `http://127.0.0.1:5188/`。
- 麦克风吹蜡烛是可选功能，只有在你开启并授权后才会使用麦克风。
- 页面使用 Google Fonts；首次加载若网络不可用会回退到系统字体，不影响场景。
- 首次加载会实时生成城市与粒子，低配设备请在「画面」中选择「流畅」或「高清」。

## 📄 许可证

代码以 **MIT License** 开源，详见 [LICENSE](LICENSE)。截图、照片与第三方字体归各自作者所有。

---

# English

**Birthday Kingdom — an immersive, local-first 3D birthday world built with Three.js.**

A 25 m five-tier cake, a palace, a cherry-blossom garden, a moonlit lake, a Ferris wheel, a grand hall, 1,400 sky lanterns and 60,000 fireworks — all generated in real time in the browser. Walk through it, fly, ride the attractions, take photos, make a wish, or play a three-minute cinematic birthday ceremony.

## Highlights

- **Cinematic birthday ceremony** — 17 acts in about three minutes: light the candles → make a wish → blow them out (optional microphone) → cut the cake → golden ripple → bloom → fireworks → your name in the stars → thousands of lanterns → final blessing → memory slideshow. Skippable and replayable.
- **Explorable 3D kingdom** — palace, grand hall, cherry garden, moon lake, Ferris wheel, carousel, sightseeing train, mountain coaster, hot-air balloon and swan boat; first / third person, sprint, jump, flight and interactions.
- **25 m five-tier cake** — cream, frosting, crown and candlelight; light, wish, blow, cut and collect cake slices.
- **Personal invitation** — name, title, date, age, welcome text, cake text, wish prompt, fireworks text, final blessing, blessings, three letters, friends' wishes, memory titles, hidden surprise, 12 gifts and accent colors.
- **Memory album** — upload photos, captions and dates, cinematic slideshow, memory gallery; photo mode with FOV, exposure, depth of field, filters, text, frames and up to 3× resolution.
- **Wishes, gifts and collection** — private wishes become lanterns and wish stars; 12 gift-pavilion presents, 12 memory stars, 6 golden keys, 8 letters, 3 chests and achievements; plus balloon pop, gift catch and other mini-games.
- **Control center and world map** — 11 tabs, live minimap, progress rings, quality / audio / key settings and an F3 diagnostics panel.
- **Local-first** — no backend; photos and wishes live in IndexedDB / localStorage. Upload your own background music if you like. Reopening the same address keeps your progress.
- **Performance** — static batching, adaptive resolution, five quality presets (smart / smooth / HD / ultra / cinematic) and GPU timing.

## Quick Start

Requires **Node.js 20.19+ / 22.12+** and a **WebGL2** browser.

**Option A — double-click `启动生日王国.cmd`.** It installs dependencies on first run, builds if `dist/` is missing, and serves `http://127.0.0.1:5188/`. Keep the window open; press `Ctrl+C` to stop. The fixed port keeps local photos, wishes and progress available.

**Option B — development mode:**

```bash
npm install
npm run dev
```

Open the URL printed by Vite. Production build / preview:

```bash
npm run build
npm run preview
```

## Controls

| Action | Input |
| :--- | :--- |
| Lock view / look | Click the scene · move the mouse |
| Move | `W` `A` `S` `D` |
| Sprint / flight boost | `Shift` |
| Jump / ascend | `Space` |
| Descend while flying | `C` |
| Take off / land | `O` |
| Interact / stand / exit vehicle | `E` |
| First / third person | `V` |
| Control center | `Tab` (`1`–`0` switch tabs) |
| World map | `M` |
| Photo mode | `P` (`Q` to capture) |
| Cinematic tour while walking | `C` |
| Hide UI | `H` |
| Diagnostics | `F3` |
| Close / release mouse | `Esc` |

## Personalize

- In the app: Control Center → **Personalize**; import / export supported.
- In the repo: `public/birthday.config.json` (`name`, `title`, `date`, `age`, `welcome`, `subtitle`, `cakeText`, `wishPrompt`, `fireworksText`, `finalText`, `blessings`, `letters`, `friendsWishes`, `memoryTitles`, `hiddenSurprise`, `gifts`, `accent`, `accent2`).
- Photos: Memory Album → Add photos. Music: Personalize → Audio.
- Rebuild (`npm run build`) after editing the JSON when using the preview launcher; in-app changes apply immediately and stay local.

## Privacy

Photos, wishes, cards and progress never leave the browser. Clearing site data removes them; use the same `http://127.0.0.1:5188/` origin to keep saves. The microphone is optional and only used for blowing out candles after you enable it. Google Fonts are optional; the scene falls back to system fonts offline.

## License

Code is released under the **MIT License**; see [LICENSE](LICENSE). Screenshots, photos and third-party fonts remain the property of their respective authors.
