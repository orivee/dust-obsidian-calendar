# Dust Calendar

[![最新版本](https://img.shields.io/github/v/release/orivee/dust-obsidian-calendar)](https://github.com/orivee/dust-obsidian-calendar/releases/latest)
[![下载次数](https://img.shields.io/github/downloads/orivee/dust-obsidian-calendar/total)](https://github.com/orivee/dust-obsidian-calendar/releases)

Dust Calendar 是一款 Obsidian 日历插件。在侧边栏查看公历、农历和节气，双击日期打开日记，双击周数打开周记。日历上的圆点和圆孔可以标出笔记字数和未完成的待办。

[下载最新版](https://github.com/orivee/dust-obsidian-calendar/releases/latest) · [更新日志](CHANGELOG.md) · [配置周期笔记](#配置周期笔记) · [自定义日历](#自定义日历)

## 安装与升级

需要 Obsidian 1.5.12 或更高版本。要安装本仓库维护的版本，请使用下方的发布文件。

1. 在 [最新发布页](https://github.com/orivee/dust-obsidian-calendar/releases/latest) 的 **Assets** 中下载 `main.js`、`manifest.json` 和 `styles.css`。无需下载源码压缩包。
2. 在笔记库中创建 `.obsidian/plugins/dust-calendar/` 目录，将三个文件直接放进去。如果你自定义了 Obsidian 配置目录，请用它替换 `.obsidian`。
3. 重新加载 Obsidian，在 **设置 → 第三方插件** 中启用 **Dust Calendar**。
4. 如果侧边栏未显示日历，在命令面板运行 **Dust Calendar: 打开日历视图**。

**升级已有安装**时，先停用插件，替换上述三个文件，再启用插件。保留目录里的 `data.json`，它包含你的设置和缓存。

## 配置周期笔记

在 **设置 → Dust Calendar → 周期笔记 → 设置** 中，分别开启需要的笔记类型。首次安装时，五种周期笔记默认关闭。

以日记为例，打开 **每日笔记 → 设置**，启用每日笔记，将「存储文件夹」填为 `日记`，将「文件命名规则」填为 `yyyy-MM-dd`。双击月历中的 2026 年 12 月 24 日，插件就会打开 `日记/2026-12-24.md`。文件尚不存在时，默认会先询问是否创建。

| 笔记类型 | 在日历中双击 | 文件命名规则示例 | 以 2026 年 12 月 24 日为例 |
| --- | --- | --- | --- |
| 每日笔记 | 月视图中的日期 | `yyyy-MM-dd` | `2026-12-24.md` |
| 每周笔记 | 月视图左侧的周数 | `kkkk-'W'WW` | `2026-W52.md` |
| 每月笔记 | 顶部月份或年视图中的月份 | `yyyy-MM` | `2026-12.md` |
| 季度笔记 | 顶部季度或年视图中的季度 | `yyyy-'Q'q` | `2026-Q4.md` |
| 年度笔记 | 顶部年份 | `yyyy` | `2026.md` |

- **文件路径**由存储文件夹和文件名组成。文件夹相对于笔记库根目录，留空时直接保存到根目录。文件名使用 [Luxon 日期格式](https://moment.github.io/luxon/#/formatting?id=table-of-tokens)，无需填写 `.md`。周记示例用 `kkkk` 搭配周数 `WW`，避免跨年时周数与年份不匹配。
- **模板**可按周期单独设置。先启用 Obsidian 核心插件「模板」或 [Templater](https://github.com/SilentVoid13/Templater)，在 Dust Calendar 设置中选择对应插件，再为需要的周期开启「使用模板」并指定模板文件。
- **快捷操作**可在命令面板搜索 `Dust Calendar: 打开/创建`，直接打开今天、本周、本月、本季度或本年度的笔记。

## 浏览日历

- 点击顶部的「月」或「年」切换月视图与年视图。将鼠标移到年份、季度或月份上，点击两侧箭头切换时间。触屏设备上箭头常显。
- 点击「今」回到当前选中类型对应的时间。例如，选中周数时回到本周，选中日期时回到今天。
- 单击选中日期、周数、月份或季度，双击打开对应的笔记。笔记已打开时，插件会切换到已有标签页。

### 字数与待办

默认情况下，已有笔记显示一个实心圆点，每满 200 字再增加一个，最多显示 3 个。可以在插件设置中调整字数间隔和圆点上限，或关闭「显示字数统计」。

「待办标注方式」可选不标注、颜色标注或圆孔标注。颜色标注会改变字数圆点的颜色。如果只想看哪些笔记还有待办，可以关闭字数统计，选择「圆孔标注」。

## 自定义日历

打开 **设置 → Dust Calendar → 日历显示 → 管理**，从「信息池」拖动字段到目标位置。触屏设备上先点选字段，再点目标位置。用 `−` 和 `+` 调整字号，用 `×` 移除字段，预览后点击「保存」。

| 显示区域 | 可放置的信息 |
| --- | --- |
| 日格子 | 农历日、日干支、星座、节气、节日、天气。中央固定显示公历日期 |
| 月头 | 农历月 |
| 季头 | 年干支 |
| 年头 | 年干支、生肖 |

例如，把「节气」放在右上角，把「农历日」和「日干支」放在下方中间。遇到大雪、冬至等节气时，同一周的日期和周数仍会对齐。整周都没有顶部信息时，不会留出空行。

从 [2.1.1](https://github.com/orivee/dust-obsidian-calendar/releases/tag/2.1.1) 起，选中日期后，农历、干支等文字与日期数字使用相同的主题文字颜色。按周对齐需要支持 CSS `subgrid` 的浏览器内核，旧版内核保留原有布局。

在插件设置首页还可以选择固定字号、跟随 Obsidian 或跟随侧边栏宽度调整字号，季度名称可选数字或春夏秋冬。

### 调休与天气

农历、干支、节气和节日由插件在本地计算。调休和天气需要外部数据源，默认关闭。在 **设置 → Dust Calendar** 中点击「API 管理」旁的「管理」，即可分别编辑、测试、保存并启用数据源。

- **调休**可以用「班／休」角标、半透明底色或右上角旗标显示。调休数据按年缓存。
- **天气**可以选择 Open-Meteo 预设或自定义接口。使用预设时，请把接口地址中的 `latitude` 和 `longitude` 改为目标地点的纬度和经度。还需要在「日历显示」中把「天气」放入日格子。月历只显示今天、明天和后天的天气。

> 接口密钥和请求头会随设置保存在插件目录的 `data.json` 中。分享配置或提交笔记库前，请先移除其中的凭据。

## 从源码构建

安装 Node.js 和 npm 后，在仓库根目录运行以下命令。

```bash
npm ci --replace-registry-host=always
npm run build
```

安装命令使用当前 npm 配置的仓库下载锁定版本的依赖。构建会先执行 TypeScript 类型检查，再将 `main.js`、`manifest.json` 和 `styles.css` 输出到 `dist/`。按上面的安装步骤复制这三个文件即可。

## 项目来源与许可

本项目基于 [a-nano-dust/dust-obsidian-calendar](https://github.com/a-nano-dust/dust-obsidian-calendar) 继续开发，由 [orivee](https://github.com/orivee/dust-obsidian-calendar) 维护。感谢原作者和此前维护者 wanguliu 的贡献。项目采用 [MIT 许可证](LICENSE)。
