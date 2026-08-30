import {Modal} from "obsidian";
import React, {useState} from "react";
import {createRoot, Root} from "react-dom/client";
import DustCalendarPlugin from "../../main";
import {NoteType, TemplatePlugin} from "../../base/enum";
import NoteFolder from "./NoteFolder";
import NotePattern from "./NotePattern";
import NoteTemplate from "./NoteTemplate";


function PeriodicNoteSetting({
                                   plugin,
                                   noteType,
                                   title,
                                   onClose,
                               }: {
    plugin: DustCalendarPlugin;
    noteType: NoteType;
    title: string;
    onClose: () => void;
}) {
    const [enabled, setEnabled] = useState(plugin.noteController.getNoteOption(noteType));
    const [useTemplate, setUseTemplate] = useState(plugin.noteController.getUseTemplate(noteType));

    const toggleEnabled = (value: boolean) => {
        plugin.noteController.setNoteOption(noteType, value);
        setEnabled(value);
    };

    const toggleUseTemplate = (value: boolean) => {
        plugin.noteController.setUseTemplate(noteType, value);
        setUseTemplate(value);
    };

    const templatePlugin = plugin.templateController.getTemplatePlugin();
    const templateEnabled = templatePlugin !== TemplatePlugin.NONE && plugin.templateController.isTemplatePluginEnable();

    return (
        <div className="dc-periodic-note-setting">
            <div className="setting-item">
                <div className="setting-item-info">
                    <div className="setting-item-name">{title}</div>
                    <div className="setting-item-description">
                        开启后，可在日历中创建并打开该周期的笔记。
                    </div>
                </div>
                <div className="setting-item-control">
                    <div
                        className={`checkbox-container ${enabled ? "is-enabled" : ""}`}
                        onClick={() => toggleEnabled(!enabled)}
                    >
                        <input type="checkbox" checked={enabled} readOnly/>
                    </div>
                </div>
            </div>

            {enabled && (
                <>
                    <div className="setting-item">
                        <NoteFolder plugin={plugin} noteType={noteType}/>
                    </div>

                    <div className="setting-item">
                        <NotePattern plugin={plugin} noteType={noteType}/>
                    </div>

                    {!templateEnabled ? (
                        <div className="setting-item">
                            <div className="setting-item-info">
                                <div className="setting-item-name">使用模板</div>
                                <div className="setting-item-description">
                                    未启用模板插件，无法为周期笔记配置模板。请先在 Dust Calendar 设置页中选择 Obsidian 或 Templater 模板插件。
                                </div>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="setting-item">
                                <div className="setting-item-info">
                                    <div className="setting-item-name">使用模板</div>
                                    <div className="setting-item-description">
                                        开启后，创建该周期笔记时套用下方指定的模板文件。
                                    </div>
                                </div>
                                <div className="setting-item-control">
                                    <div
                                        className={`checkbox-container ${useTemplate ? "is-enabled" : ""}`}
                                        onClick={() => toggleUseTemplate(!useTemplate)}
                                    >
                                        <input type="checkbox" checked={useTemplate} readOnly/>
                                    </div>
                                </div>
                            </div>

                            {useTemplate && (
                                <div className="setting-item">
                                    <NoteTemplate plugin={plugin} noteType={noteType}/>
                                </div>
                            )}
                        </>
                    )}
                </>
            )}

            <div className="dc-am-footer" style={{marginTop: "1.5em"}}>
                <button className="dc-btn-ghost" onClick={onClose}>返回</button>
            </div>
        </div>
    );
}


export default class PeriodicNoteSettingModal extends Modal {

    private readonly plugin: DustCalendarPlugin;
    private readonly noteType: NoteType;
    private readonly title: string;
    private reactRoot: Root | null = null;

    constructor(plugin: DustCalendarPlugin, noteType: NoteType, title: string) {
        super(plugin.app);
        this.plugin = plugin;
        this.noteType = noteType;
        this.title = title;
    }

    onOpen(): void {
        this.titleEl.setText(`${this.title} · 设置`);
        this.modalEl.addClass("dc-periodic-note-modal");

        this.reactRoot = createRoot(this.contentEl);
        this.reactRoot.render(
            <PeriodicNoteSetting
                plugin={this.plugin}
                noteType={this.noteType}
                title={this.title}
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
