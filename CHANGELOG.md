# 更新日志

## [Unreleased]

## [2.1.1] - 2026-12-24

### 修复

- 修复月历和设置预览中节气、节日或天气显示在日期上方时，个别日期下移的问题。同一周的周数、日期、农历和统计圆点分别对齐。整周没有顶部信息时不留空行。
- 选中日期后，农历、干支等文字跟随主题的选中文字颜色，提高可读性。

按周对齐需要支持 CSS `subgrid` 的浏览器内核。旧版内核保留原有布局。升级无需更改设置。

[Unreleased]: https://github.com/orivee/dust-obsidian-calendar/compare/2.1.1...HEAD
[2.1.1]: https://github.com/orivee/dust-obsidian-calendar/compare/2.1.0...2.1.1
