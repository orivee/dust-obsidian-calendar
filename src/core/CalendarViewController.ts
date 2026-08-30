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
    private requestCounter: number;                             // 请求刷新的次数
    private lastRequestTime: number;                            // 上次请求时间

    constructor(plugin: DustCalendarPlugin) {
        this.plugin = plugin;
        this.requestCounter = 0;
        this.lastRequestTime = 0;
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

        // 检查该类型的视图是否存在，如果不存在，则创建
        let leaf: WorkspaceLeaf | null = null;
        const leaves = workspace.getLeavesOfType(VIEW_TYPE_CALENDAR);
        if (leaves.length > 0) {
            leaf = leaves[0];
            (leaf.view as CalendarView).flush();
        }
    }

    /**
     * 请求刷新
     * 如果某个地方调用了请求刷新函数，就表示它需要刷新日历界面，但处于性能考虑，并不需要立即刷新
     * 默认情况下，该函数会在调用1秒之后刷新界面，在此期间，如果该函数再次被调用，那么刷新时间会继续向后顺延1秒
     */
    public requestFlush(): void {
        this.requestCounter = this.requestCounter + 1;
        this.lastRequestTime = performance.now();
        setTimeout(() => {
            if (this.requestCounter <= 0) {
                return;
            }
            const now = performance.now();
            if (now - this.lastRequestTime < 990) {
                return;
            }
            this.requestCounter = 0;
            this.forceFlush();
        }, 1000);
    }

}
