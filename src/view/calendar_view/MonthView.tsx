import {MouseEvent, useContext, useEffect, useState} from "react";
import {DateTime} from "luxon";
import {useAppDispatch, useAppSelector} from "../redux/hooks";
import {selectSelectedItem, updateSelectedItem} from "../redux/selectedItemSlice";
import SelectedItem from "../../entity/SelectedItem";
import {AlmanacData, DayItemFooterEntity} from "../../entity/DayItemFooterEntity";
import DayListOfMonthView from "../../entity/DayListOfMonthView";
import {AlmanacFieldKey, NoteType, SelectedItemType, WeekEnum} from "../../base/enum";
import {PluginContext} from "../context";
import {range} from "../../util/util";
import StatisticLabel from "./StatisticLabel";
import {HolidayInfo, WeatherInfo} from "../../entity/ApiSetting";
import {DayLayout, DAY_ZONES, DayZone} from "../../entity/DisplayLayout";


// ─── 日格内信息渲染工具（按 3x3 锚点区展示） ───

const WEATHER_SOURCE = 'weather' as const;

/** 天气仅在今天、明天、后天这 3 天显示，其余日期一律不显示 */
function isWeatherVisibleDay(day: DateTime): boolean {
    const diff = day.startOf('day').diff(DateTime.now().startOf('day'), 'days').days;
    return diff >= 0 && diff <= 2;
}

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


// ─── 日格 Body：日期数字（左上锚点）+ 调休角标 ───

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


// ─── 日格信息区：按 上/中/下 三带横排（各带内多个锚点信息横向排列） ───

const DAY_BANDS: { key: string; cls: string; zones: DayZone[] }[] = [
    {key: 'top', cls: 'dc-band-top', zones: ['tl', 'tc', 'tr']},
    {key: 'mid', cls: 'dc-band-mid', zones: ['lc', 'rc']},
    {key: 'bot', cls: 'dc-band-bot', zones: ['bl', 'bc', 'br']},
];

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


// ─── 单个日期格 ───

function DayItem({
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
    const dispatch = useAppDispatch();
    const selectedItem = useAppSelector(selectSelectedItem);
    const plugin = useContext(PluginContext)!;

    const newSelectItem = new SelectedItem();
    newSelectItem.type = SelectedItemType.DAY_ITEM;
    newSelectItem.date = targetDay;

    const onClickCallback = (e: MouseEvent<HTMLDivElement>) => {
        if (e.detail === 1) {
            dispatch(updateSelectedItem(newSelectItem));
        }
    }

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

function WeekIndexItem({targetDay}: { targetDay: DateTime }) {
    let dispatch = useAppDispatch();
    let selectedItem = useAppSelector(selectSelectedItem);
    const plugin = useContext(PluginContext)!;

    let newSelectItem = new SelectedItem();
    newSelectItem.type = SelectedItemType.WEEK_INDEX_ITEM;
    newSelectItem.date = targetDay;

    const onClickCallback = (e: MouseEvent<HTMLDivElement>) => {
        if (e.detail === 1) {
            dispatch(updateSelectedItem(newSelectItem));
        }
    }

    let itemStyle = "month-view-week-index-item d-unselected-item";
    if (selectedItem.type === SelectedItemType.WEEK_INDEX_ITEM && selectedItem.date.weekNumber === targetDay.weekNumber) {
        itemStyle = "month-view-week-index-item d-selected-item";
    }

    return <div className={itemStyle} onClick={onClickCallback}
                onDoubleClick={() => plugin.noteController.openNoteBySelectedItem(newSelectItem)}>
        <div>{targetDay.weekNumber}</div>
        <StatisticLabel date={DateTime.local(targetDay.year, targetDay.month, targetDay.day)}
                        noteType={NoteType.WEEKLY}/>
    </div>
}


function MonthViewRow({
                           dayListOfMonthView,
                           weekIndex,
                           holidayMap,
                           weatherMap,
                       }: {
    dayListOfMonthView: DayListOfMonthView;
    weekIndex: number;
    holidayMap: Map<string, HolidayInfo>;
    weatherMap: Map<string, WeatherInfo>;
}) {

    let monday = dayListOfMonthView.getDayByWeek(weekIndex, WeekEnum.MONDAY);
    let tuesday = dayListOfMonthView.getDayByWeek(weekIndex, WeekEnum.TUESDAY);
    let wednesday = dayListOfMonthView.getDayByWeek(weekIndex, WeekEnum.WEDNESDAY);
    let thursday = dayListOfMonthView.getDayByWeek(weekIndex, WeekEnum.THURSDAY);
    let friday = dayListOfMonthView.getDayByWeek(weekIndex, WeekEnum.FRIDAY);
    let saturday = dayListOfMonthView.getDayByWeek(weekIndex, WeekEnum.SATURDAY);
    let sunday = dayListOfMonthView.getDayByWeek(weekIndex, WeekEnum.SUNDAY);

    const getHoliday = (day: DateTime) => holidayMap.get(`${day.year}-${day.month}-${day.day}`) ?? null;
    // 只有今天/明天/后天才会取天气，其余日期格不显示天气
    const getWeatherInfo = (day: DateTime) =>
        isWeatherVisibleDay(day) ? (weatherMap.get(`${day.year}-${day.month}-${day.day}`) ?? null) : null;

    return <div className='calendar-view-row'>
        <WeekIndexItem targetDay={monday}/>
        <DayItem targetDay={monday} dayListOfMonthView={dayListOfMonthView} holidayInfo={getHoliday(monday)} weatherInfo={getWeatherInfo(monday)}/>
        <DayItem targetDay={tuesday} dayListOfMonthView={dayListOfMonthView} holidayInfo={getHoliday(tuesday)} weatherInfo={getWeatherInfo(tuesday)}/>
        <DayItem targetDay={wednesday} dayListOfMonthView={dayListOfMonthView} holidayInfo={getHoliday(wednesday)} weatherInfo={getWeatherInfo(wednesday)}/>
        <DayItem targetDay={thursday} dayListOfMonthView={dayListOfMonthView} holidayInfo={getHoliday(thursday)} weatherInfo={getWeatherInfo(thursday)}/>
        <DayItem targetDay={friday} dayListOfMonthView={dayListOfMonthView} holidayInfo={getHoliday(friday)} weatherInfo={getWeatherInfo(friday)}/>
        <DayItem targetDay={saturday} dayListOfMonthView={dayListOfMonthView} holidayInfo={getHoliday(saturday)} weatherInfo={getWeatherInfo(saturday)}/>
        <DayItem targetDay={sunday} dayListOfMonthView={dayListOfMonthView} holidayInfo={getHoliday(sunday)} weatherInfo={getWeatherInfo(sunday)}/>
    </div>;
}

function MonthViewHeader() {
    return <div className='month-view-header'>
        <div className="month-view-header-item">周</div>
        <div className="month-view-header-item">一</div>
        <div className="month-view-header-item">二</div>
        <div className="month-view-header-item">三</div>
        <div className="month-view-header-item">四</div>
        <div className="month-view-header-item">五</div>
        <div className="month-view-header-item">六</div>
        <div className="month-view-header-item">日</div>
    </div>;
}

export default function MonthView({dayListOfMonthView}: { dayListOfMonthView: DayListOfMonthView }) {

    const plugin = useContext(PluginContext)!;
    const [holidayMap, setHolidayMap] = useState<Map<string, HolidayInfo>>(new Map());
    const [weatherMap, setWeatherMap] = useState<Map<string, WeatherInfo>>(new Map());

    // 异步加载调休数据（当年份变化时重新拉取）
    useEffect(() => {
        let cancelled = false;

        const loadHolidays = async () => {
            const config = plugin.database.setting.tiaoxiuApi;
            if (!config.enabled) {
                if (!cancelled) setHolidayMap(new Map());
                return;
            }

            const year = dayListOfMonthView.year;
            const yearData = await plugin.apiDataController.getYearHolidayMap(year);
            if (cancelled) return;

            const newMap = new Map<string, HolidayInfo>();
            if (yearData) {
                for (const [monthDay, info] of yearData.entries()) {
                    newMap.set(`${year}-${monthDay}`, info);
                }
            }
            setHolidayMap(newMap);
        };

        loadHolidays();
        return () => {
            cancelled = true;
        };
    }, [dayListOfMonthView.year, plugin.database.setting.tiaoxiuApi.enabled]);

    // 异步加载天气数据（月视图 change 时重新拉取当月所有可见日格）
    useEffect(() => {
        let cancelled = false;

        const loadWeather = async () => {
            const config = plugin.database.setting.weatherApi;
            if (!config.enabled) {
                if (!cancelled) setWeatherMap(new Map());
                return;
            }

            const newMap = new Map<string, WeatherInfo>();
            const total = dayListOfMonthView.totalDaysOfCurrentMonthView;
            await Promise.all(range(0, total).map(async (i) => {
                const d = dayListOfMonthView.getDayByIndex(i);
                const info = await plugin.apiDataController.getWeather(d.year, d.month, d.day);
                if (info) {
                    newMap.set(`${d.year}-${d.month}-${d.day}`, info);
                }
            }));

            if (cancelled) return;
            setWeatherMap(newMap);
        };

        loadWeather();
        return () => {
            cancelled = true;
        };
    }, [dayListOfMonthView.year, dayListOfMonthView.month, plugin.database.setting.weatherApi.enabled]);

    let totalWeeks: number = dayListOfMonthView.totalWeeks;

    return <div className="calendar-view-body">
        <MonthViewHeader/>
        {
            range(0, totalWeeks).map((v) => {
                return <MonthViewRow
                    dayListOfMonthView={dayListOfMonthView}
                    weekIndex={v}
                    holidayMap={holidayMap}
                    weatherMap={weatherMap}
                    key={v}
                />;
            })
        }
    </div>;
}
