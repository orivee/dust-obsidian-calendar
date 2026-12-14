import React, {MouseEvent, useContext} from "react";
import {DateTime} from "luxon";
import {updateSelectedItem, useCalendarDispatch, useCalendarState} from "../calendarState";
import SelectedItem from "../../entity/SelectedItem";
import {AlmanacData, DayItemFooterEntity} from "../../entity/DayItemFooterEntity";
import DayListOfMonthView from "../../entity/DayListOfMonthView";
import {AlmanacFieldKey, NoteType, SelectedItemType} from "../../base/enum";
import {PluginContext} from "../context";
import StatisticLabel from "./StatisticLabel";
import {HolidayInfo, WeatherInfo} from "../../entity/ApiSetting";
import {DayLayout, DayZone} from "../../entity/DisplayLayout";

const WEATHER_SOURCE = 'weather' as const;

const DAY_BANDS: { key: string; cls: string; zones: DayZone[] }[] = [
    {key: 'top', cls: 'dc-band-top', zones: ['tl', 'tc', 'tr']},
    {key: 'mid', cls: 'dc-band-mid', zones: ['lc', 'rc']},
    {key: 'bot', cls: 'dc-band-bot', zones: ['bl', 'bc', 'br']},
];

/** 将 #rrggbb / #rgb 颜色转为带 alpha 的 rgba 字符串 */
function rgbaFromHex(hex: string, alpha: number): string {
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    if (Number.isNaN(n) || h.length !== 6) return `rgba(0, 0, 0, ${alpha})`;
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** 渲染单个锚区内已启用的信息为一行内联 spans（真实日历与设置面板月度预览共用） */
export function renderZone(
    zone: DayZone,
    layout: DayLayout,
    almanac: AlmanacData,
    weather: WeatherInfo | null,
    iconStyle: string
): string {
    const items = (layout.zones[zone] ?? []).filter(i => i.enabled);
    if (items.length === 0) return '';

    const parts: string[] = [];
    for (const it of items) {
        const isWeather = it.source === WEATHER_SOURCE;
        let val: string | undefined;
        if (isWeather) {
            if (!weather) continue;
            val = iconStyle === 'text' ? weather.text : weather.icon;
        } else {
            val = almanac[it.source as keyof AlmanacData] as string | undefined;
        }
        if (!val || val.length === 0) continue;

        const isSpecial = !isWeather && (it.source === AlmanacFieldKey.FESTIVAL || it.source === AlmanacFieldKey.SOLAR_TERM);
        const cls = isSpecial ? 'dc-zone-item dc-zone-special' : 'dc-zone-item';
        const size = it.fontSize ?? (isWeather ? 12 : 9);
        parts.push(`<span class="${cls}" style="font-size:${size}px">${val}</span>`);
    }
    return parts.join('');
}

function DayItemBody({
                         targetDay,
                         dayListOfMonthView,
                         isSelected,
                         holidayInfo,
                         displayMode,
                     }: {
    targetDay: DateTime;
    dayListOfMonthView: DayListOfMonthView;
    isSelected: boolean;
    holidayInfo: HolidayInfo | null;
    displayMode: 'badge' | 'tint' | 'flag';
}) {
    const today = DateTime.now();

    let style = "dc-day-num d-normal-font";
    if (isSelected) {
        style = style.concat(" month-view-today-selected");
    } else if (targetDay.month !== dayListOfMonthView.month) {
        style = style.concat(" month-view-other-month");
    } else if (targetDay.hasSame(today, 'year') && targetDay.hasSame(today, 'month') && targetDay.hasSame(today, 'day')) {
        style = style.concat(" month-view-today");
    }

    // 调休角标（班/休字）—— 仅角标模式显示
    let superscript = <></>;
    if (holidayInfo && displayMode === 'badge') {
        let textStyle = "d-script-font";
        if (targetDay.month !== dayListOfMonthView.month) {
            textStyle = textStyle.concat(" month-view-other-month");
        }
        if (!isSelected) {
            if (holidayInfo.type === 'work') {
                textStyle = textStyle.concat(" month-view-work");
            } else {
                textStyle = textStyle.concat(" month-view-rest");
            }
        }
        const text = holidayInfo.type === 'work' ? '班' : '休';
        superscript = <sup className={textStyle}>{text}</sup>;
    }

    return <div className={style}>
        {targetDay.day}
        {superscript}
    </div>;
}

/**
 * 渲染若干「带」。顶部带（top）单独渲染在日期数字上方，
 * 这样把天气放到右上角时，它真实出现在日格右上方、日期之上而非压到日期下方。
 */
function DayItemZones({
                          targetDay,
                          dayListOfMonthView,
                          isSelected,
                          weather,
                          which,
                      }: {
    targetDay: DateTime;
    dayListOfMonthView: DayListOfMonthView;
    isSelected: boolean;
    weather: WeatherInfo | null;
    which: 'top' | 'lower';
}) {
    const plugin = useContext(PluginContext)!;
    const layout = plugin.calendarViewController.getDayLayout();
    const iconStyle = plugin.database.setting.weatherApi.iconStyle ?? 'emoji';

    const almanac = new DayItemFooterEntity(targetDay).almanac;

    const zoneCls = (zone: DayZone) => {
        let c = `dc-day-zone dc-day-zone-${zone}`;
        if (isSelected) {
            c = c.concat(" month-view-today-selected");
        } else if (targetDay.month !== dayListOfMonthView.month) {
            c = c.concat(" month-view-other-month");
        }
        return c;
    };

    const render = (zone: DayZone) => {
        const html = renderZone(zone, layout, almanac, weather, iconStyle);
        if (!html) return null;
        return <div key={zone} className={zoneCls(zone)} dangerouslySetInnerHTML={{__html: html}}/>;
    };

    const bands = which === 'top' ? DAY_BANDS.slice(0, 1) : DAY_BANDS.slice(1);

    // 某带若无任何信息则不渲染，避免占用空间
    return (
        <>
            {bands.map(({key, cls, zones}) => {
                const children = zones.map(render);
                return children.some(c => c) ? <div key={key} className={`dc-day-band ${cls}`}>{children}</div> : null;
            })}
        </>
    );
}

export default function DayItem({
                                    targetDay,
                                    dayListOfMonthView,
                                    holidayInfo,
                                    weatherInfo,
                                }: {
    targetDay: DateTime;
    dayListOfMonthView: DayListOfMonthView;
    holidayInfo: HolidayInfo | null;
    weatherInfo: WeatherInfo | null;
}) {
    const dispatch = useCalendarDispatch();
    const {selectedItem} = useCalendarState();
    const plugin = useContext(PluginContext)!;

    const newSelectItem = new SelectedItem();
    newSelectItem.type = SelectedItemType.DAY_ITEM;
    newSelectItem.date = targetDay;

    const onClickCallback = (e: MouseEvent<HTMLDivElement>) => {
        if (e.detail === 1) {
            dispatch(updateSelectedItem(newSelectItem));
        }
    };

    let bodyStyle = "month-view-day-item d-unselected-item";
    const isSelected: boolean = selectedItem.type === SelectedItemType.DAY_ITEM && selectedItem.date.year === targetDay.year && selectedItem.date.month === targetDay.month && selectedItem.date.day === targetDay.day;
    if (isSelected) {
        bodyStyle = "month-view-day-item d-selected-item";
    }

    // 调休显示：tint(半透明底色) / flag(角旗) / badge(角标)
    const txConfig = plugin.database.setting.tiaoxiuApi;
    const displayMode = txConfig.displayMode ?? 'tint';
    const hasColor = !!holidayInfo && (displayMode === 'tint' || displayMode === 'flag');
    let tintStyle: React.CSSProperties | undefined;
    let flagStyle: React.CSSProperties | undefined;
    let txTitle: string | undefined;
    if (hasColor) {
        const color = holidayInfo!.type === 'work'
            ? (txConfig.workColor ?? '#f44747')
            : (txConfig.restColor ?? '#4ec9b0');
        const alpha = ((txConfig.tintOpacity ?? 15) / 100);
        tintStyle = {background: rgbaFromHex(color, alpha)};
        flagStyle = {'--tx-color': color} as React.CSSProperties;
        txTitle = holidayInfo!.type === 'work' ? '调休上班' : (holidayInfo!.type === 'holiday' ? '法定假日' : '调休休息');
    }

    const hasFlag = holidayInfo && displayMode === 'flag';
    // 选中日以紫色高亮为主，不再叠加调休半透明底色，避免被覆盖
    const isTint = holidayInfo && displayMode === 'tint' && !isSelected;

    return <div className={bodyStyle + (isTint ? ' dc-tx-tint' : '')}
                style={isTint ? tintStyle : undefined}
                title={txTitle}
                onClick={onClickCallback}
                onDoubleClick={() => plugin.noteController.openNoteBySelectedItem(newSelectItem)}>
        <DayItemZones targetDay={targetDay} dayListOfMonthView={dayListOfMonthView} isSelected={isSelected}
                      weather={weatherInfo} which="top"/>
        <DayItemBody targetDay={targetDay} dayListOfMonthView={dayListOfMonthView} isSelected={isSelected}
                     holidayInfo={holidayInfo} displayMode={displayMode}/>
        <DayItemZones targetDay={targetDay} dayListOfMonthView={dayListOfMonthView} isSelected={isSelected}
                      weather={weatherInfo} which="lower"/>
        {hasFlag && holidayInfo && (
            <span className="dc-tx-flag" style={flagStyle}
                  title={txTitle}>{holidayInfo.type === 'work' ? '班' : '休'}</span>
        )}
        <StatisticLabel date={DateTime.local(targetDay.year, targetDay.month, targetDay.day)}
                        noteType={NoteType.DAILY}/>
    </div>;
}
