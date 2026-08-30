import {AlmanacFieldKey} from "../base/enum";

/**
 * 日历显示布局：把可显示的信息（万年历字段 + 天气）按「容器 scope + 锚点 zone」
 * 组织到一个结构化布局里，替代旧的「层级 + 方位」模型。
 *
 * scope 对应界面上的容器：
 *   - day     日格子（月视图的每个日期格）
 *   - month   月头（头部月份信息块）
 *   - quarter 季头（头部季度信息块）
 *   - year    年头（头部年份信息块）
 *
 * day 用 3x3 九宫格锚点（可指到四角）；header 用标题前/后两个侧位。
 */

export type DisplayScope = 'day' | 'month' | 'quarter' | 'year';

/** 可显示的信息来源：8 个万年历字段 + 天气 */
export type DisplaySource = AlmanacFieldKey | 'weather';

export const DAY_ZONES = ['tl', 'tc', 'tr', 'lc', 'c', 'rc', 'bl', 'bc', 'br'] as const;
export type DayZone = typeof DAY_ZONES[number];

export type HeaderZone = 'before' | 'after';

export interface DisplayItem {
    source: DisplaySource;
    enabled: boolean;
    /** 可选字号覆盖；未设置时按容器默认字号 */
    fontSize?: number;
}

export interface DayLayout {
    zones: Record<DayZone, DisplayItem[]>;
}

export interface HeaderLayout {
    before: DisplayItem[];
    after: DisplayItem[];
}

export interface DisplayLayout {
    day: DayLayout;
    month: HeaderLayout;
    quarter: HeaderLayout;
    year: HeaderLayout;
}

/** 区域中文名（设置面板用） */
export const DAY_ZONE_NAMES: Record<DayZone, string> = {
    tl: '左上', tc: '上中', tr: '右上',
    lc: '左中', c: '中央', rc: '右中',
    bl: '左下', bc: '下中', br: '右下',
};

export interface DisplaySourceMeta {
    source: DisplaySource;
    name: string;
    /** 该来源允许放置的容器 */
    scopes: DisplayScope[];
}

export const DISPLAY_SOURCES: DisplaySourceMeta[] = [
    {source: AlmanacFieldKey.LUNAR_DAY, name: '农历日', scopes: ['day']},
    {source: AlmanacFieldKey.LUNAR_MONTH, name: '农历月', scopes: ['month']},
    {source: AlmanacFieldKey.GAN_ZHI, name: '年干支', scopes: ['year', 'quarter']},
    {source: AlmanacFieldKey.GAN_ZHI_DAY, name: '日干支', scopes: ['day']},
    {source: AlmanacFieldKey.ZODIAC, name: '生肖', scopes: ['year', 'quarter']},
    {source: AlmanacFieldKey.CONSTELLATION, name: '星座', scopes: ['day']},
    {source: AlmanacFieldKey.SOLAR_TERM, name: '节气', scopes: ['day']},
    {source: AlmanacFieldKey.FESTIVAL, name: '节日', scopes: ['day']},
    {source: 'weather', name: '天气', scopes: ['day']},
];

export function sourceName(source: DisplaySource): string {
    return DISPLAY_SOURCES.find(m => m.source === source)?.name ?? source;
}

function item(source: DisplaySource, fontSize?: number): DisplayItem {
    return {source, enabled: true, fontSize};
}

/** 默认布局：与旧默认配置对等的效果 */
export function createDefaultDisplayLayout(): DisplayLayout {
    return {
        day: {
            zones: {
                tl: [],
                tc: [],
                tr: [],
                lc: [],
                c: [],
                rc: [],
                bl: [item(AlmanacFieldKey.LUNAR_DAY)],
                bc: [item(AlmanacFieldKey.FESTIVAL), item(AlmanacFieldKey.SOLAR_TERM)],
                br: [],
            },
        },
        month: {
            before: [],
            after: [item(AlmanacFieldKey.LUNAR_MONTH)],
        },
        quarter: {
            before: [],
            after: [item(AlmanacFieldKey.ZODIAC)],
        },
        year: {
            before: [],
            after: [item(AlmanacFieldKey.GAN_ZHI), item(AlmanacFieldKey.ZODIAC)],
        },
    };
}