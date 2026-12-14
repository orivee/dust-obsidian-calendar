import {WorkspaceLeaf} from 'obsidian';
import DustCalendarPlugin from "../main";
import {CalendarView, VIEW_TYPE_CALENDAR} from "../view/CalendarView";
import {DisplayLayout, DisplayScope, DayLayout, HeaderLayout, DisplaySource} from "../entity/DisplayLayout";


/**
 * 有很多逻辑都需要刷新日历界面，为避免刷新过快，带来了性能方面的影响
 * 所有的刷新请求都需要交给 CalendarViewController 处理，由它来控制刷新的频率
 */
export class CalendarViewController {

    public readonly plugin: DustCalendarPlugin;
    private flushTimer: ReturnType<typeof setTimeout> | null;

    constructor(plugin: DustCalendarPlugin) {
        this.plugin = plugin;
        this.flushTimer = null;
    }

    // ─── 日历显示布局访问 ───

    public getDisplayLayout(): DisplayLayout {
        return this.plugin.database.setting.displayLayout;
    }

    public setDisplayLayout(layout: DisplayLayout): void {
        this.plugin.database.setting.displayLayout = layout;
    }

    public getDayLayout(): DayLayout {
        return this.plugin.database.setting.displayLayout.day;
    }

    /** 获取指定头部容器（年/季/月）的头部布局 */
    public getHeaderLayout(scope: Exclude<DisplayScope, 'day'>): HeaderLayout {
        return this.plugin.database.setting.displayLayout[scope];
    }

    /** 取某容器某锚区内已启用的信息源列表 */
    public getEnabledSourcesInZone(scope: DisplayScope, zone: string): DisplaySource[] {
        const layout = this.plugin.database.setting.displayLayout;
        if (scope === 'day') {
            const items = layout.day.zones[zone as keyof DayLayout['zones']] ?? [];
            return items.filter(i => i.enabled).map(i => i.source as DisplaySource);
        }
        const header = layout[scope];
        const items = header[zone as 'before' | 'after'] ?? [];
        return items.filter(i => i.enabled).map(i => i.source as DisplaySource);
    }

    public getAlmanacSeparator(): string {
        return this.plugin.database.setting.almanacSeparator;
    }

    public setAlmanacSeparator(separator: string): void {
        this.plugin.database.setting.almanacSeparator = separator;
    }

    // ─── 刷新控制 ───

    /**
     * 立即刷新
     */
    public forceFlush(): void {
        const {workspace} = this.plugin.app;

        const leaves = workspace.getLeavesOfType(VIEW_TYPE_CALENDAR);
        if (leaves.length > 0) {
            const view = leaves[0].view;
            if (view instanceof CalendarView) {
                view.flush();
            }
        }
    }

    /**
     * 请求刷新
     * 默认情况下，该函数会在调用 1 秒之后刷新界面，在此期间如果再次被调用，则重置防抖计时器
     */
    public requestFlush(): void {
        if (this.flushTimer !== null) {
            clearTimeout(this.flushTimer);
        }
        this.flushTimer = setTimeout(() => {
            this.flushTimer = null;
            this.forceFlush();
        }, 1000);
    }

    public dispose(): void {
        if (this.flushTimer !== null) {
            clearTimeout(this.flushTimer);
            this.flushTimer = null;
        }
    }

}
