import React from "react";
import {DateTime} from "luxon";
import DustCalendarPlugin from "../../main";
import {DayItemFooterEntity} from "../../entity/DayItemFooterEntity";
import {
    DAY_ZONE_NAMES,
    DAY_ZONES,
    DayZone,
    DisplayLayout,
    DisplayScope,
    DisplaySource,
    HeaderLayout,
    sourceName,
} from "../../entity/DisplayLayout";
import {renderZone} from "../calendar_view/MonthDayItem";
import {WeatherInfo} from "../../entity/ApiSetting";
import {range} from "../../util/util";

// 预览用日期（当前月，用于月度预览与锚点预览）
const PREVIEW_DATE = DateTime.now();
const PREVIEW_YEAR = PREVIEW_DATE.year;
const PREVIEW_MONTH = PREVIEW_DATE.month;
const PREVIEW_DAY = PREVIEW_DATE.day;

// 月度预览用占位天气（没有真实天气数据，仅示意位置）
const MOCK_WEATHER: WeatherInfo = {icon: '☀️', text: '晴'};

const WEEK_HEADERS = ['周', '一', '二', '三', '四', '五', '六', '日'];

export const SCOPES: { key: DisplayScope; name: string }[] = [
    {key: 'day', name: '日格子'},
    {key: 'month', name: '月头'},
    {key: 'quarter', name: '季头'},
    {key: 'year', name: '年头'},
];

/** 天气仅在今天、明天、后天这 3 天显示（与真实日历一致） */
function isWeatherVisibleDay(day: DateTime): boolean {
    const diff = day.startOf('day').diff(DateTime.now().startOf('day'), 'days').days;
    return diff >= 0 && diff <= 2;
}

/** 信息源预览值（天气用占位图标，万年历用当天真实值） */
export function previewValue(source: DisplaySource): string {
    if (source === 'weather') return MOCK_WEATHER.icon;
    const almanac = new DayItemFooterEntity(DateTime.local(PREVIEW_YEAR, PREVIEW_MONTH, PREVIEW_DAY)).almanac;
    return (almanac[source as keyof typeof almanac] as string) || sourceName(source);
}

function ChipValue({source, fontSize}: { source: DisplaySource; fontSize?: number }) {
    return <span className="dc-zone-chip-val" style={{fontSize: (fontSize ?? 9)}}>{previewValue(source)}</span>;
}

export function DayPreview({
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

export function HeaderPreview({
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

export function MonthPreview({plugin, layout}: {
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
