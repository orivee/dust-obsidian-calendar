import React, {ChangeEvent, useState} from "react";
import DustCalendarPlugin from "../../main";
import {NoteType} from "../../base/enum";


export default function NoteFolder({plugin, noteType}: { plugin: DustCalendarPlugin, noteType: NoteType }) {

    const [noteFolder, setNoteFolder] = useState(plugin.noteController.getNoteFolder(noteType));

    const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        setNoteFolder(e.target.value);
        plugin.noteController.setNoteFolder(noteType, e.target.value);
    };

    return <>
        <div className="setting-item-info">
            <div className="setting-item-name">
                存储文件夹
            </div>
            <div className="setting-item-description">
                指定该周期笔记存放的文件夹（相对仓库根目录）。留空则直接存放在仓库根目录。
            </div>
        </div>
        <div className="setting-item-control">
            <input type="text" value={noteFolder} spellCheck="false" onChange={onInputChange}
                   placeholder="例如：日记 / Journal / 笔记/周期"/>
        </div>
    </>
}
