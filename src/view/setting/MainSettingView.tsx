import React, {useState} from "react";
import {FontSizeChangeMode} from "../../base/enum";
import DustCalendarPlugin from "../../main";
import AlmanacManagementModal from "./AlmanacManagementModal";
import ApiManagementModal from "./ApiManagementModal";
import DotUpperLimitSelect from "./DotUpperLimitSelect";
import FontSizeChangeModeSelect from "./FontSizeChangeModeSelect";
import ImmutableFontSizeSlider from "./ImmutableFontSizeSlider";
import PeriodicNotesSettingModal from "./PeriodicNotesSettingModal";
import QuarterNameModeSelect from "./QuarterNameModeSelect";
import TemplatePluginSelect from "./TemplatePluginSelect";
import TodoAnnotationModeSelect from "./TodoAnnotationModeSelect";
import WordsPerDotInput from "./WordsPerDotInput";

function ToggleSettingItem({
                               name,
                               description,
                               checked,
                               onToggle,
                           }: {
    name: string;
    description: string;
    checked: boolean;
    onToggle: (next: boolean) => void;
}) {
    return (
        <div className="setting-item">
            <div className="setting-item-info">
                <div className="setting-item-name">{name}</div>
                <div className="setting-item-description">{description}</div>
            </div>
            <div className="setting-item-control">
                <div
                    className={`checkbox-container ${checked ? "is-enabled" : ""}`}
                    onClick={() => onToggle(!checked)}
                >
                    <input type="checkbox" checked={checked} readOnly/>
                </div>
            </div>
        </div>
    );
}

function ActionSettingItem({
                               name,
                               description,
                               buttonText,
                               onClick,
                           }: {
    name: string;
    description: string;
    buttonText: string;
    onClick: () => void;
}) {
    return (
        <div className="setting-item">
            <div className="setting-item-info">
                <div className="setting-item-name">{name}</div>
                <div className="setting-item-description">{description}</div>
            </div>
            <div className="setting-item-control">
                <button className="mod-cta" onClick={onClick}>{buttonText}</button>
            </div>
        </div>
    );
}

export default function MainSettingView({plugin}: { plugin: DustCalendarPlugin }) {
    const [, setRefreshTick] = useState(0);
    const refresh = () => setRefreshTick((t) => t + 1);

    const fontSizeChangeMode = plugin.database.setting.fontSizeChangeMode;
    const showWordCount = plugin.noteStatisticController.getShowWordCount();
    const shouldConfirm = plugin.noteController.getShouldConfirmBeforeCreatingNote();

    return <>
        <div className="setting-item">
            <FontSizeChangeModeSelect plugin={plugin} onChange={refresh}/>
        </div>
        {fontSizeChangeMode === FontSizeChangeMode.IMMUTABLE && (
            <div className="setting-item">
                <ImmutableFontSizeSlider plugin={plugin}/>
            </div>
        )}
        <div className="setting-item">
            <QuarterNameModeSelect plugin={plugin}/>
        </div>

        <ToggleSettingItem
            name="显示字数统计"
            description="在日历界面中用圆点显示笔记字数统计；关闭后将隐藏字数圆点。"
            checked={showWordCount}
            onToggle={(value) => {
                plugin.noteStatisticController.setShowWordCount(value);
                refresh();
            }}
        />
        {showWordCount && <>
            <div className="setting-item">
                <WordsPerDotInput plugin={plugin}/>
            </div>
            <div className="setting-item">
                <DotUpperLimitSelect plugin={plugin}/>
            </div>
        </>}

        <div className="setting-item">
            <TodoAnnotationModeSelect plugin={plugin}/>
        </div>

        <ToggleSettingItem
            name="创建新笔记之前是否需要确认"
            description="关闭后不再弹窗提示创建新笔记的信息。"
            checked={shouldConfirm}
            onToggle={(value) => {
                plugin.noteController.setShouldConfirmBeforeCreatingNote(value);
                refresh();
            }}
        />

        <div className="setting-item">
            <TemplatePluginSelect plugin={plugin} onChange={refresh}/>
        </div>

        <ActionSettingItem
            name="周期笔记"
            description="为日 / 周 / 月 / 季 / 年笔记分别配置存储文件夹与模板。"
            buttonText="设置"
            onClick={() => new PeriodicNotesSettingModal(plugin).open()}
        />

        <div className="dc-setting-divider"/>

        <ActionSettingItem
            name="日历显示"
            description="统一管理万年历与天气信息在日历中的排版：日格子（九宫格锚点）与年/季/月头部，均可拖拽摆放。"
            buttonText="管理"
            onClick={() => new AlmanacManagementModal(plugin).open()}
        />

        <div className="dc-setting-divider"/>

        <ActionSettingItem
            name="API 管理"
            description="统一管理调休、天气的外部数据源接口。每个接口由你自行编写解析器（无预设下拉）。"
            buttonText="管理"
            onClick={() => new ApiManagementModal(plugin).open()}
        />

        <div className="dc-setting-note">
            所有配置随 Obsidian 插件数据（data.json）持久化存储。<br/>
            缓存策略：调休按年份缓存，天气按天缓存。
        </div>
    </>;
}
