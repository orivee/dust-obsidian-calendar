import {MouseEvent, useContext, useEffect, useState} from "react";
import {DateTime} from "luxon";
import {updateSelectedItem, useCalendarDispatch, useCalendarState} from "../calendarState";
import SelectedItem from "../../entity/SelectedItem";
import DayListOfMonthView from "../../entity/DayListOfMonthView";
import {NoteType, SelectedItemType, WeekEnum} from "../../base/enum";
import {PluginContext} from "../context";
import {range} from "../../util/util";
import StatisticLabel from "./StatisticLabel";
import {HolidayInfo, WeatherInfo} from "../../entity/ApiSetting";
import DayItem from "./MonthDayItem";

export {renderZone} from "./MonthDayItem";

const WEEKDAYS: WeekEnum[] = [
    WeekEnum.MONDAY,
    WeekEnum.TUESDAY,
    WeekEnum.WEDNESDAY,
    WeekEnum.THURSDAY,
    WeekEnum.FRIDAY,
    WeekEnum.SATURDAY,
    WeekEnum.SUNDAY,
];

/** 天气仅在今天、明天、后天这 3 天显示，其余日期一律不显示 */
function isWeatherVisibleDay(day: DateTime): boolean {
    const diff = day.startOf('day').diff(DateTime.now().startOf('day'), 'days').days;
    return diff >= 0 && diff <= 2;
}

function WeekIndexItem({targetDay}: { targetDay: DateTime }) {
    let dispatch = useCalendarDispatch();
    let {selectedItem} = useCalendarState();
    const plugin = useContext(PluginContext)!;

    let newSelectItem = new SelectedItem();
    newSelectItem.type = SelectedItemType.WEEK_INDEX_ITEM;
    newSelectItem.date = targetDay;

    const onClickCallback = (e: MouseEvent<HTMLDivElement>) => {
        if (e.detail === 1) {
            dispatch(updateSelectedItem(newSelectItem));
        }
    };

    let itemStyle = "month-view-week-index-item d-unselected-item";
    if (selectedItem.type === SelectedItemType.WEEK_INDEX_ITEM && selectedItem.date.weekNumber === targetDay.weekNumber) {
        itemStyle = "month-view-week-index-item d-selected-item";
    }

    return <div className={itemStyle} onClick={onClickCallback}
                onDoubleClick={() => plugin.noteController.openNoteBySelectedItem(newSelectItem)}>
        <div>{targetDay.weekNumber}</div>
        <StatisticLabel date={DateTime.local(targetDay.year, targetDay.month, targetDay.day)}
                        noteType={NoteType.WEEKLY}/>
    </div>;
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
    const days = WEEKDAYS.map((weekday) => dayListOfMonthView.getDayByWeek(weekIndex, weekday));
    const getHoliday = (day: DateTime) => holidayMap.get(`${day.year}-${day.month}-${day.day}`) ?? null;
    // 只有今天/明天/后天才会取天气，其余日期格不显示天气
    const getWeatherInfo = (day: DateTime) =>
        isWeatherVisibleDay(day) ? (weatherMap.get(`${day.year}-${day.month}-${day.day}`) ?? null) : null;

    return <div className='calendar-view-row'>
        <WeekIndexItem targetDay={days[0]}/>
        {days.map((day) => (
            <DayItem
                key={`${day.year}-${day.month}-${day.day}`}
                targetDay={day}
                dayListOfMonthView={dayListOfMonthView}
                holidayInfo={getHoliday(day)}
                weatherInfo={getWeatherInfo(day)}
            />
        ))}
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
