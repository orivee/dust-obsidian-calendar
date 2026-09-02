import {useContext, useState} from 'react';
import {useAppDispatch, useAppSelector} from "../redux/hooks";
import {selectSelectedItem, updateSelectedItem} from "../redux/selectedItemSlice";
import {selectCalendarViewType, updateCalendarViewType} from "../redux/calendarViewType";
import {DateTime} from "luxon";
import {ChevronLeft, ChevronRight} from 'lucide-react';
import SelectedItem from "../../entity/SelectedItem";
import {CalendarViewType, NoteType, SelectedItemType} from "../../base/enum";
import {PluginContext} from "../context";
import StatisticLabel from "./StatisticLabel";
import {DayItemFooterEntity} from "../../entity/DayItemFooterEntity";
import {HeaderZone} from "../../entity/DisplayLayout";

/** 触屏设备无 hover，箭头常显；桌面保留 hover 显隐 */
function useArrowsVisible(): boolean {
    const [visible] = useState(() => !(window.matchMedia?.('(hover: hover)').matches ?? true));
    return visible;
}

/**
 * 按配置渲染某容器(年/季/月)的头部侧位信息（before 标题前 / after 标题后）
 */
function HeaderAlmanacSide({date, scope, side}: {
    date: DateTime;
    scope: 'year' | 'quarter' | 'month';
    side: HeaderZone;
}) {
    const plugin = useContext(PluginContext)!;
    const layout = plugin.calendarViewController.getHeaderLayout(scope);
    const items = (layout[side] ?? []).filter(i => i.enabled);
    if (items.length === 0) return null;

    const entity = new DayItemFooterEntity(date);
    const almanac = entity.almanac;
    const separator = plugin.calendarViewController.getAlmanacSeparator();

    const parts: string[] = [];
    for (const it of items) {
        const val = almanac[it.source as keyof typeof almanac];
        if (!val) continue;
        let text = val;
        if (it.source === 'lunarMonth') text = `${val}(农)`;
        const cls = (it.source === 'festival' || it.source === 'solarTerm')
            ? 'dc-header-almanac-item dc-zone-special'
            : 'dc-header-almanac-item';
        parts.push(`<span class="${cls}" style="font-size:${it.fontSize ?? 9}px">${text}</span>`);
    }
    if (parts.length === 0) return null;

    const sep = `<span class="dc-header-almanac-sep">${separator}</span>`;
    return (
        <span
            className="dc-header-almanac"
            dangerouslySetInnerHTML={{__html: parts.join(sep)}}
        />
    );
}

function YearItem() {

    const arrowsAlwaysVisible = useArrowsVisible();
    const [hidden, setHidden] = useState(true);
    const dispatch = useAppDispatch();
    const selectedItem = useAppSelector(selectSelectedItem);
    const selectedDate = selectedItem.date;
    const plugin = useContext(PluginContext)!;

    const toLastYear = () => {
        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = selectedItem.type;
        newSelectedItem.date = selectedDate.minus({years: 1});
        dispatch(updateSelectedItem(newSelectedItem));
    }

    const toNextYear = () => {
        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = selectedItem.type;
        newSelectedItem.date = selectedDate.plus({years: 1});
        dispatch(updateSelectedItem(newSelectedItem));
    }

    const arrowVisibility = arrowsAlwaysVisible || !hidden;

    return <div className="calendar-header-block-year">
        <div className="calendar-header-body-year" onMouseEnter={() => setHidden(false)}
             onMouseLeave={() => setHidden(true)}>
            <ChevronLeft className="d-icon" style={{visibility: arrowVisibility ? 'visible' : 'hidden'}} onClick={toLastYear}/>
            <div className="calendar-header-content-year"
                 onDoubleClick={() => plugin.noteController.openNoteByNoteType(DateTime.local(selectedDate.year), NoteType.YEARLY)}>
                <HeaderAlmanacSide date={selectedDate} scope="year" side="before"/>
                <span>{selectedDate.year}年</span>
                <HeaderAlmanacSide date={selectedDate} scope="year" side="after"/>
            </div>
            <ChevronRight className="d-icon" style={{visibility: arrowVisibility ? 'visible' : 'hidden'}} onClick={toNextYear}/>
        </div>
        <StatisticLabel date={DateTime.local(selectedDate.year)} noteType={NoteType.YEARLY}/>
    </div>
}

function MonthItem() {

    const arrowsAlwaysVisible = useArrowsVisible();
    const [hidden, setHidden] = useState(true);
    const dispatch = useAppDispatch();
    const selectedItem = useAppSelector(selectSelectedItem);
    const selectedDate = selectedItem.date;
    const plugin = useContext(PluginContext)!;

    const toLastMonth = () => {
        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = selectedItem.type;
        newSelectedItem.date = selectedDate.minus({months: 1});
        dispatch(updateSelectedItem(newSelectedItem));
    }

    const toNextMonth = () => {
        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = selectedItem.type;
        newSelectedItem.date = selectedDate.plus({months: 1});
        dispatch(updateSelectedItem(newSelectedItem));
    }

    const arrowVisibility = arrowsAlwaysVisible || !hidden;

    return <div className="calendar-header-block-month">
        <div className="calendar-header-body-month" onMouseEnter={() => setHidden(false)}
             onMouseLeave={() => setHidden(true)}>
            <ChevronLeft className="d-icon" style={{visibility: arrowVisibility ? 'visible' : 'hidden'}} onClick={toLastMonth}/>
            <div className="calendar-header-content-month"
                 onDoubleClick={() => plugin.noteController.openNoteByNoteType(DateTime.local(selectedDate.year, selectedDate.month), NoteType.MONTHLY)}>
                <HeaderAlmanacSide date={selectedDate} scope="month" side="before"/>
                <span>{selectedDate.month}月</span>
                <HeaderAlmanacSide date={selectedDate} scope="month" side="after"/>
            </div>
            <ChevronRight className="d-icon" style={{visibility: arrowVisibility ? 'visible' : 'hidden'}} onClick={toNextMonth}/>
        </div>
        <StatisticLabel date={DateTime.local(selectedDate.year, selectedDate.month)} noteType={NoteType.MONTHLY}/>
    </div>
}

function QuarterItem() {

    const arrowsAlwaysVisible = useArrowsVisible();
    const [hidden, setHidden] = useState(true);
    const dispatch = useAppDispatch();
    const selectedItem = useAppSelector(selectSelectedItem);
    const selectedDate = selectedItem.date;
    const plugin = useContext(PluginContext)!;

    const toLastQuarter = () => {
        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = selectedItem.type;
        newSelectedItem.date = selectedDate.minus({months: 3});
        dispatch(updateSelectedItem(newSelectedItem));
    }

    const toNextQuarter = () => {
        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = selectedItem.type;
        newSelectedItem.date = selectedDate.plus({months: 3});
        dispatch(updateSelectedItem(newSelectedItem));
    }

    const arrowVisibility = arrowsAlwaysVisible || !hidden;

    return <div className="calendar-header-block-quarter">
        <div className="calendar-header-body-quarter" onMouseEnter={() => setHidden(false)}
             onMouseLeave={() => setHidden(true)}>
            <ChevronLeft className="d-icon" style={{visibility: arrowVisibility ? 'visible' : 'hidden'}}
                         onClick={toLastQuarter}/>
            <div className="calendar-header-content-quarter"
                 onDoubleClick={() => plugin.noteController.openNoteByNoteType(DateTime.local(selectedDate.year, selectedDate.quarter * 3 - 2), NoteType.QUARTERLY)}>
                <HeaderAlmanacSide date={selectedDate} scope="quarter" side="before"/>
                <div>{plugin.viewController.parseQuarterName(selectedDate.quarter)}</div>
                <HeaderAlmanacSide date={selectedDate} scope="quarter" side="after"/>
            </div>
            <ChevronRight className="d-icon" style={{visibility: arrowVisibility ? 'visible' : 'hidden'}}
                          onClick={toNextQuarter}/>
        </div>
        <StatisticLabel date={DateTime.local(selectedDate.year, selectedDate.quarter * 3 - 2)}
                        noteType={NoteType.QUARTERLY}/>
    </div>
}

function TodayItem() {

    const dispatch = useAppDispatch();
    const selectedItem = useAppSelector(selectSelectedItem);
    const selectedType = selectedItem.type;
    const selectedDate = selectedItem.date;

    const today = DateTime.now();

    let isSelected: boolean = false;
    if (selectedType === SelectedItemType.DAY_ITEM) {
        isSelected = selectedDate.year === today.year && selectedDate.month === today.month && selectedDate.day === today.day;
    }
    else if (selectedType === SelectedItemType.WEEK_INDEX_ITEM) {
        isSelected = selectedDate.year === today.year && selectedDate.weekNumber === today.weekNumber;
    }
    else if (selectedType === SelectedItemType.MONTH_ITEM) {
        isSelected = selectedDate.year === today.year && selectedDate.month === today.month;
    }
    else if (selectedType === SelectedItemType.QUARTER_ITEM) {
        isSelected = selectedDate.year === today.year && selectedDate.quarter === today.quarter;
    }
    else if (selectedType === SelectedItemType.YEAR_ITEM) {
        isSelected = selectedDate.year === today.year;
    }

    const clickCallback = () => {
        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = selectedItem.type;
        newSelectedItem.date = today;
        dispatch(updateSelectedItem(newSelectedItem));
    }

    if (isSelected) {
        return <div className="today-label d-selected-item">今</div>
    }
    else {
        return <div className="today-label d-unselected-item" onClick={clickCallback}>今</div>
    }
}

function ViewSelector() {

    const dispatch = useAppDispatch();
    const calendarViewType = useAppSelector(selectCalendarViewType);
    const selectedItem = useAppSelector(selectSelectedItem);

    const clickMonthCallback = () => {
        dispatch(updateCalendarViewType(CalendarViewType.YEAR));

        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = SelectedItemType.MONTH_ITEM
        newSelectedItem.date = selectedItem.date;
        dispatch(updateSelectedItem(newSelectedItem));
    }

    const clickYearCallback = () => {
        dispatch(updateCalendarViewType(CalendarViewType.MONTH));

        const newSelectedItem = new SelectedItem();
        newSelectedItem.type = SelectedItemType.DAY_ITEM
        newSelectedItem.date = selectedItem.date;
        dispatch(updateSelectedItem(newSelectedItem));
    }

    if (calendarViewType === CalendarViewType.MONTH) {
        return <div className="view-selector-label d-unselected-item" onClick={clickMonthCallback}>月</div>
    }
    else {
        return <div className="view-selector-label d-unselected-item" onClick={clickYearCallback}>年</div>
    }

}

export default function CalendarViewHeader() {
    return <div className="d-header-font calendar-header-container">
        <div className="calendar-header-row">
            <YearItem/>
            <QuarterItem/>
        </div>
        <div className="calendar-header-row">
            <MonthItem/>
            <div className="calendar-header-block-label">
                <TodayItem/>
                <ViewSelector/>
            </div>
        </div>
    </div>
}
