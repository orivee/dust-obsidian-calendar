import React, {ChangeEvent, useState} from "react";
import {DateTime} from "luxon";
import DustCalendarPlugin from "../../main";
import {NoteType} from "../../base/enum";


export default function NotePattern({plugin, noteType}: { plugin: DustCalendarPlugin, noteType: NoteType }) {

    const [notePattern, setNotePattern] = useState(plugin.noteController.getNotePattern(noteType));

    const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        setNotePattern(e.target.value);
        plugin.noteController.setNotePattern(noteType, e.target.value);
    };

    const text = DateTime.now().setLocale(navigator.language).toFormat(notePattern);

    const noteFolder = plugin.noteController.getNoteFolder(noteType).trim();
    const fullPath = noteFolder.length > 0 ? noteFolder.concat("/", text) : text;

    return <>
        <div className="setting-item-info">
            <div className="setting-item-name">
                文件命名规则
            </div>
            <div className="setting-item-description">
                <div>请使用&nbsp;<a
                    href="https://moment.github.io/luxon/#/formatting?id=table-of-tokens">luxon语法</a>&nbsp;指定笔记<b>文件名</b>（不含文件夹，文件夹请在「存储文件夹」中设置）。
                </div>
                {notePattern.length === 0
                    ? <div className="d-setting-error">尚未配置文件命名规则，Dust Calendar 将无法为您创建笔记文件。</div>
                    : <div>最终文件路径（基于当前日期）：<b className="d-setting-accent">{fullPath}.md</b></div>
                }
                <div><b>注意：</b>使用单引号可以进行转义，例如：yyyy 'year' MM 'month' dd 'day'
                    格式化结果为 {DateTime.now().setLocale(navigator.language).toFormat("yyyy 'year' MM 'month' dd 'day'")}
                </div>
            </div>
        </div>
        <div className="setting-item-control">
            <input type="text" value={notePattern} spellCheck="false" onChange={onInputChange}
                   placeholder={plugin.noteController.getNotePatternPlaceHolder(noteType)}/>
        </div>
    </>
}