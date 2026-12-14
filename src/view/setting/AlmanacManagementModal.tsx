import {Modal} from "obsidian";
import React, {useCallback, useMemo, useRef, useState} from "react";
import {createRoot, Root} from "react-dom/client";
import DustCalendarPlugin from "../../main";
import {
    DisplayItem,
    DisplayLayout,
    DisplayScope,
    DisplaySource,
    DISPLAY_SOURCES,
    HeaderLayout,
    sourceName,
} from "../../entity/DisplayLayout";
import {DayPreview, HeaderPreview, MonthPreview, previewValue, SCOPES} from "./AlmanacPreview";


function deepClone(layout: DisplayLayout): DisplayLayout {
    return JSON.parse(JSON.stringify(layout));
}

/** 某容器允许放置的信息源 */
function scopeSources(scope: DisplayScope): DisplaySource[] {
    return DISPLAY_SOURCES.filter(m => m.scopes.includes(scope)).map(m => m.source);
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