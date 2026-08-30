import {Modal, Setting} from "obsidian";
import React, {useState} from "react";
import {createRoot, Root} from "react-dom/client";
import DustCalendarPlugin from "../../main";
import {NoteType} from "../../base/enum";
import PeriodicNoteSettingModal from "./PeriodicNoteSettingModal";


const NOTE_ITEMS: { noteType: NoteType; title: string }[] = [
    {noteType: NoteType.DAILY, title: "每日笔记"},
    {noteType: NoteType.WEEKLY, title: "每周笔记"},
    {noteType: NoteType.MONTHLY, title: "每月笔记"},
    {noteType: NoteType.QUARTERLY, title: "季度笔记"},
    {noteType: NoteType.YEARLY, title: "年度笔记"},
];


function PeriodicNotesList({plugin, onClose}: { plugin: DustCalendarPlugin; onClose: () => void }) {
    const [tick, setTick] = useState(0);

    const toggleOption = (noteType: NoteType, value: boolean) => {
        plugin.noteController.setNoteOption(noteType, value);
        setTick(t => t + 1);
    };

    const openNoteSetting = (noteType: NoteType, title: string) => {
        new PeriodicNoteSettingModal(plugin, noteType, title).open();
    };

    return (
        <div className="dc-periodic-notes-list">
            {NOTE_ITEMS.map(({noteType, title}) => {
                const enabled = plugin.noteController.getNoteOption(noteType);
                return (
                    <div className="setting-item" key={noteType}>
                        <div className="setting-item-info">
                            <div className="setting-item-name">{title}</div>
                            <div className="setting-item-description">
                                {enabled ? "已开启，可在日历中创建并打开该周期的笔记。" : "未开启。"}
                            </div>
                        </div>
                        <div className="setting-item-control">
                            <div
                                className={`checkbox-container ${enabled ? "is-enabled" : ""}`}
                                onClick={() => toggleOption(noteType, !enabled)}
                            >
                                <input type="checkbox" checked={enabled} readOnly/>
                            </div>
                            <button
                                className="mod-cta"
                                style={{marginLeft: "0.75em"}}
                                onClick={() => openNoteSetting(noteType, title)}
                            >
                                设置
                            </button>
                        </div>
                    </div>
                );
            })}
            <div className="dc-am-footer" style={{marginTop: "1.5em"}}>
                <button className="dc-btn-ghost" onClick={onClose}>关闭</button>
            </div>
        </div>
    );
}


export default class PeriodicNotesSettingModal extends Modal {

    private readonly plugin: DustCalendarPlugin;
    private reactRoot: Root | null = null;

    constructor(plugin: DustCalendarPlugin) {
        super(plugin.app);
        this.plugin = plugin;
    }

    onOpen(): void {
        this.titleEl.setText("周期笔记");
        this.modalEl.addClass("dc-periodic-notes-modal");

        this.reactRoot = createRoot(this.contentEl);
        this.reactRoot.render(
            <PeriodicNotesList
                plugin={this.plugin}
                onClose={() => this.close()}
            />
        );
    }

    async onClose(): Promise<void> {
        if (this.reactRoot) {
            this.reactRoot.unmount();
            this.reactRoot = null;
        }
        await this.plugin.database.saveSetting();
        this.plugin.calendarViewController.forceFlush();
    }
}
