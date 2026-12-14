import {PluginSettingTab, Setting} from "obsidian";
import {createRoot} from "react-dom/client";
import {FontSizeChangeMode} from "../../base/enum";
import DustCalendarPlugin from "../../main";
import ImmutableFontSizeSlider from "./ImmutableFontSizeSlider";
import FontSizeChangeModeSelect from "./FontSizeChangeModeSelect";
import QuarterNameModeSelect from "./QuarterNameModeSelect";
import TemplatePluginSelect from "./TemplatePluginSelect";
import DotUpperLimitSelect from "./DotUpperLimitSelect";
import PeriodicNotesSettingModal from "./PeriodicNotesSettingModal";
import TodoAnnotationModeSelect from "./TodoAnnotationModeSelect";
import WordsPerDotInput from "./WordsPerDotInput";
import AlmanacManagementModal from "./AlmanacManagementModal";
import ApiManagementModal from "./ApiManagementModal";


export default class MainSettingTab extends PluginSettingTab {

    private plugin: DustCalendarPlugin;

    constructor(plugin: DustCalendarPlugin) {
        super(plugin.app, plugin);
        this.plugin = plugin;
    }

    display(): any {
        const {containerEl} = this;
        containerEl.empty();

        // 现有设置项（已删除「是否显示农历信息」和「是否显示调休信息」两个总开关）
        this.displayFontSizeChangeModeSelect();
        this.displayImmutableFontSizeSlider();
        this.displayQuarterNameModeSelect();
        this.displayShowWordCountToggle();
        this.displayWordsPerDotInput();
        this.displayDotUpperLimitSelect();
        this.displayTodoAnnotationModeSelect();
        this.displayShouldConfirmBeforeCreatingNoteToggle();
        this.displayTemplatePluginSelect();

        // 周期笔记：将每日 / 每周 / 每月 / 季度 / 年度笔记归为一个设置分组
        this.displayPeriodicNotesSection();

        // 分割线
        this.displayDivider();

        // 日历显示排版管理
        this.displayAlmanacManagement();

        // 分割线
        this.displayDivider();

        // API 管理
        this.displayApiManagement();

        // 底部说明
        this.displayFooterNote();
    }

    async hide(): Promise<any> {
        await this.plugin.database.saveSetting();
        this.plugin.calendarViewController.forceFlush();
        return super.hide();
    }

    // ─── 现有设置项 ───

    private displayFontSizeChangeModeSelect(): void {
        const {containerEl} = this;
        let settingComponent = new Setting(containerEl);
        const root = createRoot(settingComponent.settingEl);
        root.render(
            <FontSizeChangeModeSelect plugin={this.plugin}/>
        );
    }

    private displayImmutableFontSizeSlider(): void {
        if (this.plugin.database.setting.fontSizeChangeMode !== FontSizeChangeMode.IMMUTABLE) {
            return;
        }
        const {containerEl} = this;
        let settingComponent = new Setting(containerEl);
        const root = createRoot(settingComponent.settingEl);
        root.render(
            <ImmutableFontSizeSlider plugin={this.plugin}/>
        );
    }

    private displayQuarterNameModeSelect(): void {
        const {containerEl} = this;
        let settingComponent = new Setting(containerEl);
        const root = createRoot(settingComponent.settingEl);
        root.render(
            <QuarterNameModeSelect plugin={this.plugin}/>
        );
    }

    private displayShowWordCountToggle(): void {
        const {containerEl} = this;
        let element = new Setting(containerEl);
        element.setName("显示字数统计").setDesc("在日历界面中用圆点显示笔记字数统计；关闭后将隐藏字数圆点。");
        element.addToggle(toggle => {
            toggle.setValue(this.plugin.noteStatisticController.getShowWordCount());
            toggle.onChange(async (value) => {
                this.plugin.noteStatisticController.setShowWordCount(value);
                this.display();
            });
        });
    }

    private displayWordsPerDotInput(): void {
        if (!this.plugin.noteStatisticController.getShowWordCount()) {
            return;
        }
        const {containerEl} = this;
        let settingComponent = new Setting(containerEl);
        const root = createRoot(settingComponent.settingEl);
        root.render(
            <WordsPerDotInput plugin={this.plugin}/>
        );
    }

    private displayDotUpperLimitSelect(): void {
        if (!this.plugin.noteStatisticController.getShowWordCount()) {
            return;
        }
        const {containerEl} = this;
        let settingComponent = new Setting(containerEl);
        const root = createRoot(settingComponent.settingEl);
        root.render(
            <DotUpperLimitSelect plugin={this.plugin}/>
        );
    }

    private displayTodoAnnotationModeSelect(): void {
        const {containerEl} = this;
        let settingComponent = new Setting(containerEl);
        const root = createRoot(settingComponent.settingEl);
        root.render(
            <TodoAnnotationModeSelect plugin={this.plugin}/>
        );
    }

    private displayShouldConfirmBeforeCreatingNoteToggle(): void {
        const {containerEl} = this;
        let element = new Setting(containerEl);
        element.setName("创建新笔记之前是否需要确认").setDesc("关闭后不再弹窗提示创建新笔记的信息。");
        element.addToggle(toggle => {
            toggle.setValue(this.plugin.noteController.getShouldConfirmBeforeCreatingNote());
            toggle.onChange(async (value) => {
                this.plugin.noteController.setShouldConfirmBeforeCreatingNote(value);
            });
        });
    }

    private displayTemplatePluginSelect(): void {
        const {containerEl} = this;
        let settingComponent = new Setting(containerEl);
        const root = createRoot(settingComponent.settingEl);
        root.render(
            <TemplatePluginSelect plugin={this.plugin}/>
        );
    }

    // ─── 周期笔记分组 ───

    private displayPeriodicNotesSection(): void {
        const {containerEl} = this;

        let element = new Setting(containerEl);
        element.setName("周期笔记")
            .setDesc("为日 / 周 / 月 / 季 / 年笔记分别配置存储文件夹与模板。");
        element.addButton(button => {
            button.setButtonText("设置").setCta().onClick(() => {
                new PeriodicNotesSettingModal(this.plugin).open();
            });
        });
    }

    // ─── 新增：日历显示排版管理 ───

    private displayDivider(): void {
        const {containerEl} = this;
        containerEl.createDiv({cls: 'dc-setting-divider'});
    }

    private displayAlmanacManagement(): void {
        const {containerEl} = this;
        let element = new Setting(containerEl);
        element.setName("日历显示")
            .setDesc("统一管理万年历与天气信息在日历中的排版：日格子（九宫格锚点）与年/季/月头部，均可拖拽摆放。");
        element.addButton(button => {
            button.setButtonText("管理").setCta().onClick(() => {
                new AlmanacManagementModal(this.plugin).open();
            });
        });
    }

    // ─── 新增：API 管理 ───

    private displayApiManagement(): void {
        const {containerEl} = this;
        let element = new Setting(containerEl);
        element.setName("API 管理")
            .setDesc("统一管理调休、天气的外部数据源接口。每个接口由你自行编写解析器（无预设下拉）。");
        element.addButton(button => {
            button.setButtonText("管理").setCta().onClick(() => {
                new ApiManagementModal(this.plugin).open();
            });
        });
    }

    private displayFooterNote(): void {
        const {containerEl} = this;
        const note = containerEl.createDiv({cls: 'dc-setting-note'});
        note.innerHTML = '所有配置随 Obsidian 插件数据（data.json）持久化存储。<br>缓存策略：调休按年份缓存，天气按天缓存。';
    }
}
