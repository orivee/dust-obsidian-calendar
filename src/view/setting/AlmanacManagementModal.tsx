import {Modal} from "obsidian";
import React, {useCallback, useMemo, useRef, useState} from "react";
import {createRoot, Root} from "react-dom/client";
import DustCalendarPlugin from "../../main";
import {DateTime} from "luxon";
import {DayItemFooterEntity} from "../../entity/DayItemFooterEntity";
import {
    DisplayItem,
    DisplayLayout,
    DisplayScope,
    DisplaySource,
    DISPLAY_SOURCES,
    DAY_ZONES,
    DAY_ZONE_NAMES,
    DayZone,
    HeaderLayout,
    sourceName,
} from "../../entity/DisplayLayout";
import {renderZone} from "../calendar_view/MonthView";
import {WeatherInfo} from "../../entity/ApiSetting";
import {range} from "../../util/util";


// 预览用日期（当前月，用于月度预览与锚点预览）
const PREVIEW_DATE = DateTime.now();
const PREVIEW_YEAR = PREVIEW_DATE.year;
const PREVIEW_MONTH = PREVIEW_DATE.month;
const PREVIEW_DAY = PREVIEW_DATE.day;

// 月度预览用占位天气（没有真实天气数据，仅示意位置）
const MOCK_WEATHER: WeatherInfo = {icon: '☀️', text: '晴'};

/** 天气仅在今天、明天、后天这 3 天显示（与真实日历一致） */
function isWeatherVisibleDay(day: DateTime): boolean {
    const diff = day.startOf('day').diff(DateTime.now().startOf('day'), 'days').days;
    return diff >= 0 && diff <= 2;
}

const WEEK_HEADERS = ['周', '一', '二', '三', '四', '五', '六', '日'];

const SCOPES: { key: DisplayScope; name: string }[] = [
    {key: 'day', name: '日格子'},
    {key: 'month', name: '月头'},
    {key: 'quarter', name: '季头'},
    {key: 'year', name: '年头'},
];

function deepClone(layout: DisplayLayout): DisplayLayout {
    return JSON.parse(JSON.stringify(layout));
}

/** 某容器允许放置的信息源 */
function scopeSources(scope: DisplayScope): DisplaySource[] {
    return DISPLAY_SOURCES.filter(m => m.scopes.includes(scope)).map(m => m.source);
}

// 信息源预览值（天气用占位图标，万年历用当天真实值）
function previewValue(source: DisplaySource): string {
    if (source === 'weather') return MOCK_WEATHER.icon;
    const almanac = new DayItemFooterEntity(DateTime.local(PREVIEW_YEAR, PREVIEW_MONTH, PREVIEW_DAY)).almanac;
    return (almanac[source as keyof typeof almanac] as string) || sourceName(source);
}

/** 某锚区内 items 数组（日格为 zones，头部分 before/after），供读写复用 */
function zoneItems(layout: DisplayLayout, scope: DisplayScope, zone: string): DisplayItem[] {
    return scope === 'day'
        ? layout.day.zones[zone as keyof typeof layout.day.zones]
        : (layout[scope as 'month' | 'quarter' | 'year'] as HeaderLayout)[zone as 'before' | 'after'];
}


function AlmanacManager({
                            plugin,
                            onSave,
                            onCancel,
                        }: {
    plugin: DustCalendarPlugin;
    onSave: (layout: DisplayLayout) => void;
    onCancel: () => void;
}) {
    const [layout, setLayout] = useState<DisplayLayout>(() => deepClone(plugin.database.setting.displayLayout));
    const [tab, setTab] = useState<DisplayScope>('day');
    const dragSource = useRef<DisplaySource | null>(null);
    // 触屏设备（pointer: coarse）自动启用「点击式放置」：点选 chip → 点目标锚点放置
    const isTouch = useMemo(() => window.matchMedia?.('(pointer: coarse)').matches ?? false, []);
    const [clickSource, setClickSource] = useState<DisplaySource | null>(null);

    const patchLayout = useCallback((fn: (next: DisplayLayout) => void) => {
        setLayout(prev => {
            const next = deepClone(prev);
            fn(next);
            return next;
        });
    }, []);

    const setItem = (scope: DisplayScope) => (zone: string) => (index: number, item: DisplayItem | null) => {
        patchLayout(next => {
            const items = zoneItems(next, scope, zone);
            if (index < 0) {
                if (item && !items.some(i => i.source === item.source)) items.push(item);
            } else if (item === null) {
                items.splice(index, 1);
            }
        });
    };

    // 放置逻辑（拖放与点击共用）：scope 决定容器，zone 决定锚点；日格中心格保留给日期数字
    const place = useCallback((scope: DisplayScope, zone: string, source: DisplaySource | null) => {
        if (!source) return;
        if (scope === 'day' && zone === 'c') return;
        if (!scopeSources(scope).includes(source)) return;
        setItem(scope)(zone)(-1, {source, enabled: true});
        setClickSource(null);
    }, [setItem]);

    // chip 起始拖拽
    const onPaletteDragStart = (source: DisplaySource) => () => {
        dragSource.current = source;
    };

    // 拖放落点
    const makeZoneDrop = (scope: DisplayScope) => (zone: string) => (e: React.DragEvent) => {
        e.preventDefault();
        const src = dragSource.current;
        dragSource.current = null;
        place(scope, zone, src);
    };

    // 点击式放置落点（仅触屏启用；桌面保留拖拽）
    const makeZoneClick = (scope: DisplayScope) => (zone: string) => () => {
        if (!isTouch) return;
        place(scope, zone, clickSource);
    };

    // 点选/取消点选信息 chip
    const toggleClickSource = (source: DisplaySource) => () => {
        if (!isTouch) return;
        setClickSource(prev => (prev === source ? null : source));
    };

    // 移除某锚点里 index 位置的显示项
    const remove = (scope: DisplayScope) => (zone: string) => (index: number) => () => {
        setItem(scope)(zone)(index, null);
    };

    // 调整某显示项字号（±1px，6~15 上限）
    const setItemFont = (scope: DisplayScope) => (zone: string) => (index: number) => (delta: number) => () => {
        patchLayout(next => {
            const it = zoneItems(next, scope, zone)[index];
            if (!it) return;
            const cur = it.fontSize ?? 9;
            it.fontSize = Math.min(15, Math.max(6, cur + delta));
        });
    };

    return (
        <div className="dc-almanac-manager">
            <div className="dc-am-tip">
                从「信息池」把信息 chip 拖到对应位置即可显示；已放置的 chip 点 <b>×</b> 移除，点 <b>−/+</b> 调节字号。
                日格中心格固定为日期数字，不可放内容。
                {isTouch && <span>触屏设备：先点选信息 chip，再点目标位置放置。</span>}
            </div>

            {/* 页签 */}
            <div className="dc-am-tabs">
                {SCOPES.map(s => (
                    <button
                        key={s.key}
                        className={`dc-am-tab ${tab === s.key ? 'on' : ''}`}
                        onClick={() => setTab(s.key)}
                    >{s.name}</button>
                ))}
            </div>

            {/* 信息池 + 锚点/侧位编辑 */}
            <div className="dc-am-body">
                <div className="dc-am-pool dc-am-panel">
                    <div className="dc-am-panel-title">信息池</div>
                    <div className="dc-am-pool-chips">
                        {scopeSources(tab).map(src => (
                            <span key={src}
                                  className={`dc-am-chip ${clickSource === src ? 'dc-am-chip-selected' : ''}`}
                                  draggable
                                  onDragStart={onPaletteDragStart(src)}
                                  onClick={toggleClickSource(src)}
                                  title="拖到右侧对应位置">{sourceName(src)}</span>
                        ))}
                    </div>
                </div>

                <div className="dc-am-preview dc-am-panel">
                    {tab === 'day' ? (
                        <DayPreview layout={layout}
                                    makeZoneDrop={makeZoneDrop('day')}
                                    onZoneClick={makeZoneClick('day')}
                                    remove={remove('day')}
                                    setItemFont={setItemFont('day')}/>
                    ) : (
                        <HeaderPreview scope={tab} layout={layout}
                                       makeZoneDrop={makeZoneDrop(tab)}
                                       onZoneClick={makeZoneClick(tab)}
                                       remove={remove(tab)}
                                       setItemFont={setItemFont(tab)}/>
                    )}
                </div>
            </div>

            {/* 月度预览：与真实日历同一渲染逻辑 */}
            <MonthPreview plugin={plugin} layout={layout}/>

            <div className="dc-am-footer">
                <button className="dc-btn-ghost" onClick={onCancel}>取消</button>
                <button className="dc-btn-primary" onClick={() => onSave(layout)}>保存</button>
            </div>
        </div>
    );
}


// ───────────────────────── 日格子锚点编辑器 ─────────────────────────

function DayPreview({
                        layout,
                        makeZoneDrop,
                        onZoneClick,
                        remove,
                        setItemFont,
                    }: {
    layout: DisplayLayout;
    makeZoneDrop: (zone: string) => (e: React.DragEvent) => void;
    onZoneClick: (zone: string) => () => void;
    remove: (zone: string) => (index: number) => () => void;
    setItemFont: (zone: string) => (index: number) => (delta: number) => () => void;
}) {
    return (
        <div className="dc-live-preview">
            <div className="dc-lp-title">日格子 · 九宫格锚点（中心格为日期专属）</div>
            <div className="dc-grid3">
                {DAY_ZONES.map(zone => {
                    const isCenter = zone === 'c';
                    if (isCenter) {
                        return (
                            <div key={zone} className="dc-zone-slot dc-center-date">
                                <span className="dc-zone-date">{PREVIEW_DAY}</span>
                                <span className="dc-zone-tag">居中日期</span>
                            </div>
                        );
                    }
                    const items = layout.day.zones[zone] ?? [];
                    return (
                        <div key={zone} className={`dc-zone-slot dc-zone-slot-${zone}`}
                             onDragOver={e => e.preventDefault()}
                             onDrop={makeZoneDrop(zone)}
                             onClick={onZoneClick(zone)}>
                            <span className="dc-zone-tag">{DAY_ZONE_NAMES[zone]}</span>
                            {items.map((it, i) => (
                                <span key={i} className="dc-zone-chip-view">
                                    <ChipValue source={it.source} fontSize={it.fontSize}/>
                                    <span className="dc-fs-stepper">
                                        <button className="dc-fs-btn" title="缩小"
                                                onClick={setItemFont(zone)(i)(-1)}>−</button>
                                        <span className="dc-fs-val">{it.fontSize ?? 9}</span>
                                        <button className="dc-fs-btn" title="放大"
                                                onClick={setItemFont(zone)(i)(1)}>+</button>
                                    </span>
                                    <button className="dc-zone-chip-x" onClick={remove(zone)(i)}>×</button>
                                </span>
                            ))}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function ChipValue({source, fontSize}: { source: DisplaySource; fontSize?: number }) {
    return <span className="dc-zone-chip-val" style={{fontSize: (fontSize ?? 9)}}>{previewValue(source)}</span>;
}


// ───────────────────────── 头部（年/季/月）侧位编辑器 ─────────────────────────

function HeaderPreview({
                           scope,
                           layout,
                           makeZoneDrop,
                           onZoneClick,
                           remove,
                           setItemFont,
                       }: {
    scope: DisplayScope;
    layout: DisplayLayout;
    makeZoneDrop: (zone: string) => (e: React.DragEvent) => void;
    onZoneClick: (zone: string) => () => void;
    remove: (zone: string) => (index: number) => () => void;
    setItemFont: (zone: string) => (index: number) => (delta: number) => () => void;
}) {
    const header = layout[scope] as HeaderLayout;
    const tTitle = scope === 'year' ? `${PREVIEW_YEAR}年` : scope === 'month' ? `${PREVIEW_MONTH}月` : `${Math.floor((PREVIEW_MONTH - 1) / 3) + 1}季`;

    const renderSide = (zone: 'before' | 'after', label: string) => (
        <div className="dc-h-side" onDragOver={e => e.preventDefault()}
             onDrop={makeZoneDrop(zone)}
             onClick={onZoneClick(zone)}>
            <span className="dc-zone-tag">{label}</span>
            {header[zone].map((it, i) => (
                <span key={i} className="dc-zone-chip-view">
                    <ChipValue source={it.source} fontSize={it.fontSize}/>
                    <span className="dc-fs-stepper">
                        <button className="dc-fs-btn" onClick={setItemFont(zone)(i)(-1)}>−</button>
                        <span className="dc-fs-val">{it.fontSize ?? 9}</span>
                        <button className="dc-fs-btn" onClick={setItemFont(zone)(i)(1)}>+</button>
                    </span>
                    <button className="dc-zone-chip-x" onClick={remove(zone)(i)}>×</button>
                </span>
            ))}
        </div>
    );

    return (
        <div className="dc-live-preview">
            <div className="dc-lp-title">{SCOPES.find(s => s.key === scope)?.name} · 标题前/后</div>
            <div className="dc-h-row">
                {renderSide('before', '标题前')}
                <span className="dc-h-title">{tTitle}</span>
                {renderSide('after', '标题后')}
            </div>
        </div>
    );
}


// ───────────────────────── 月度日历预览（与真实日历同一渲染） ─────────────────────────

function PreviewCell({day, layout, iconStyle}: {
    day: DateTime;
    layout: DisplayLayout;
    iconStyle: string;
}) {
    const almanac = new DayItemFooterEntity(day).almanac;
    const isCurrentMonth = day.month === PREVIEW_MONTH && day.year === PREVIEW_YEAR;
    const isToday = day.hasSame(DateTime.now(), 'day');

    let cellCls = 'month-view-day-item d-unselected-item';
    if (!isCurrentMonth) cellCls += ' month-view-other-month';

    let numCls = 'dc-day-num d-normal-font';
    if (isToday) numCls += ' month-view-today';

    const render = (zone: DayZone) => {
        // 与真实日历一致：天气只在今天/明天/后天显示
        const weather = isWeatherVisibleDay(day) ? MOCK_WEATHER : null;
        const html = renderZone(zone, layout.day, almanac, weather, iconStyle);
        if (!html) return null;
        return <div key={zone} className={`dc-day-zone dc-day-zone-${zone}`}
                    dangerouslySetInnerHTML={{__html: html}}/>;
    };
    const band = (cls: string, zones: DayZone[]) => {
        const children = zones.map(render);
        return children.some(c => c) ? <div className={`dc-day-band ${cls}`}>{children}</div> : null;
    };

    return (
        <div className={cellCls}>
            {band('dc-band-top', ['tl', 'tc', 'tr'])}
            <div className={numCls}>{day.day}</div>
            {band('dc-band-mid', ['lc', 'rc'])}
            {band('dc-band-bot', ['bl', 'bc', 'br'])}
        </div>
    );
}

function MonthPreview({plugin, layout}: {
    plugin: DustCalendarPlugin;
    layout: DisplayLayout;
}) {
    const iconStyle = plugin.database.setting.weatherApi.iconStyle ?? 'emoji';

    const first = DateTime.local(PREVIEW_YEAR, PREVIEW_MONTH, 1);
    const monday = first.minus({days: first.weekday - 1}); // Luxon weekday：周一=1
    const days = range(0, 42).map(i => monday.plus({days: i}));
    const rows = range(0, 6).map(r => days.slice(r * 7, r * 7 + 7));

    return (
        <div className="dc-preview-month">
            <div className="dc-lp-title">每月日历预览（保存后即以上述排版呈现）</div>
            <div className="calendar-view-body">
                <div className="month-view-header">
                    {WEEK_HEADERS.map(h => <div key={h} className="month-view-header-item">{h}</div>)}
                </div>
                {rows.map((rowDays, ri) => (
                    <div className="calendar-view-row" key={ri}>
                        <div className="month-view-week-index-item d-unselected-item">
                            <div>{rowDays[0].weekNumber}</div>
                        </div>
                        {rowDays.map(d => (
                            <PreviewCell key={d.toISODate()} day={d} layout={layout} iconStyle={iconStyle}/>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}


// ─── Modal 壳 ───

export default class AlmanacManagementModal extends Modal {

    private readonly plugin: DustCalendarPlugin;
    private reactRoot: Root | null = null;

    constructor(plugin: DustCalendarPlugin) {
        super(plugin.app);
        this.plugin = plugin;
    }

    onOpen(): void {
        this.titleEl.setText('日历显示 · 信息排版管理');
        this.modalEl.addClass('dc-almanac-modal');

        this.reactRoot = createRoot(this.contentEl);
        this.reactRoot.render(
            <AlmanacManager
                plugin={this.plugin}
                onSave={(layout) => {
                    this.plugin.calendarViewController.setDisplayLayout(layout);
                    this.plugin.calendarViewController.forceFlush();
                    this.close();
                }}
                onCancel={() => this.close()}
            />
        );
    }

    async onClose(): Promise<void> {
        if (this.reactRoot) {
            this.reactRoot.unmount();
            this.reactRoot = null;
        }
    }
}