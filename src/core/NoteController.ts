import {MarkdownView, TAbstractFile, TFile, WorkspaceLeaf} from "obsidian";
import {DateTime} from "luxon";
import {NoteType, SelectedItemType} from "../base/enum";
import SelectedItem from "../entity/SelectedItem";
import Path from "../util/Path";
import PathUtil from "../util/PathUtil";
import ConfirmCreatingNoteModal from "../view/modal/ConfirmCreatingNoteModal";
import DustCalendarPlugin from "../main";


/**
 * 封装笔记操作
 */
export default class NoteController {

    public readonly plugin: DustCalendarPlugin;
    private noteType: NoteType;

    constructor(plugin: DustCalendarPlugin) {
        this.plugin = plugin;
        this.noteType = NoteType.DAILY;
    }

    public getNoteOption(noteType: NoteType): boolean {

        if (noteType === NoteType.DAILY) {
            return this.plugin.database.setting.dailyNoteOption;
        }
        else if (noteType === NoteType.WEEKLY) {
            return this.plugin.database.setting.weeklyNoteOption;
        }
        else if (noteType === NoteType.MONTHLY) {
            return this.plugin.database.setting.monthlyNoteOption;
        }
        else if (noteType === NoteType.QUARTERLY) {
            return this.plugin.database.setting.quarterlyNoteOption;
        }
        else if (noteType === NoteType.YEARLY) {
            return this.plugin.database.setting.yearlyNoteOption;
        }

        return false;
    }

    public setNoteOption(noteType: NoteType, noteOption: boolean): void {
        if (noteType === NoteType.DAILY) {
            this.plugin.database.setting.dailyNoteOption = noteOption;
        }
        else if (noteType === NoteType.WEEKLY) {
            this.plugin.database.setting.weeklyNoteOption = noteOption;
        }
        else if (noteType === NoteType.MONTHLY) {
            this.plugin.database.setting.monthlyNoteOption = noteOption;
        }
        else if (noteType === NoteType.QUARTERLY) {
            this.plugin.database.setting.quarterlyNoteOption = noteOption;
        }
        else if (noteType === NoteType.YEARLY) {
            this.plugin.database.setting.yearlyNoteOption = noteOption;
        }
    }

    public getNotePattern(noteType: NoteType): string {

        let noteOption: boolean = false;
        let notePattern: string = "";
        const {setting} = this.plugin.database;

        if (noteType === NoteType.DAILY) {
            noteOption = setting.dailyNoteOption;
            notePattern = setting.dailyNotePattern;
        }
        else if (noteType === NoteType.WEEKLY) {
            noteOption = setting.weeklyNoteOption;
            notePattern = setting.weeklyNotePattern;
        }
        else if (noteType === NoteType.MONTHLY) {
            noteOption = setting.monthlyNoteOption;
            notePattern = setting.monthlyNotePattern;
        }
        else if (noteType === NoteType.QUARTERLY) {
            noteOption = setting.quarterlyNoteOption;
            notePattern = setting.quarterlyNotePattern;
        }
        else if (noteType === NoteType.YEARLY) {
            noteOption = setting.yearlyNoteOption;
            notePattern = setting.yearlyNotePattern;
        }

        if (!noteOption || notePattern.length === 0) {
            return "";
        }

        return notePattern;
    }

    public setNotePattern(noteType: NoteType, notePattern: string): void {
        if (noteType === NoteType.DAILY) {
            this.plugin.database.setting.dailyNotePattern = notePattern;
        }
        else if (noteType === NoteType.WEEKLY) {
            this.plugin.database.setting.weeklyNotePattern = notePattern;
        }
        else if (noteType === NoteType.MONTHLY) {
            this.plugin.database.setting.monthlyNotePattern = notePattern;
        }
        else if (noteType === NoteType.QUARTERLY) {
            this.plugin.database.setting.quarterlyNotePattern = notePattern;
        }
        else if (noteType === NoteType.YEARLY) {
            this.plugin.database.setting.yearlyNotePattern = notePattern;
        }
    }

    public getNoteFolder(noteType: NoteType): string {
        if (noteType === NoteType.DAILY) {
            return this.plugin.database.setting.dailyNoteFolder;
        }
        else if (noteType === NoteType.WEEKLY) {
            return this.plugin.database.setting.weeklyNoteFolder;
        }
        else if (noteType === NoteType.MONTHLY) {
            return this.plugin.database.setting.monthlyNoteFolder;
        }
        else if (noteType === NoteType.QUARTERLY) {
            return this.plugin.database.setting.quarterlyNoteFolder;
        }
        else if (noteType === NoteType.YEARLY) {
            return this.plugin.database.setting.yearlyNoteFolder;
        }
        return "";
    }

    public setNoteFolder(noteType: NoteType, noteFolder: string): void {
        if (noteType === NoteType.DAILY) {
            this.plugin.database.setting.dailyNoteFolder = noteFolder;
        }
        else if (noteType === NoteType.WEEKLY) {
            this.plugin.database.setting.weeklyNoteFolder = noteFolder;
        }
        else if (noteType === NoteType.MONTHLY) {
            this.plugin.database.setting.monthlyNoteFolder = noteFolder;
        }
        else if (noteType === NoteType.QUARTERLY) {
            this.plugin.database.setting.quarterlyNoteFolder = noteFolder;
        }
        else if (noteType === NoteType.YEARLY) {
            this.plugin.database.setting.yearlyNoteFolder = noteFolder;
        }
    }

    public getUseTemplate(noteType: NoteType): boolean {
        if (noteType === NoteType.DAILY) {
            return this.plugin.database.setting.dailyUseTemplate;
        }
        else if (noteType === NoteType.WEEKLY) {
            return this.plugin.database.setting.weeklyUseTemplate;
        }
        else if (noteType === NoteType.MONTHLY) {
            return this.plugin.database.setting.monthlyUseTemplate;
        }
        else if (noteType === NoteType.QUARTERLY) {
            return this.plugin.database.setting.quarterlyUseTemplate;
        }
        else if (noteType === NoteType.YEARLY) {
            return this.plugin.database.setting.yearlyUseTemplate;
        }
        return false;
    }

    public setUseTemplate(noteType: NoteType, useTemplate: boolean): void {
        if (noteType === NoteType.DAILY) {
            this.plugin.database.setting.dailyUseTemplate = useTemplate;
        }
        else if (noteType === NoteType.WEEKLY) {
            this.plugin.database.setting.weeklyUseTemplate = useTemplate;
        }
        else if (noteType === NoteType.MONTHLY) {
            this.plugin.database.setting.monthlyUseTemplate = useTemplate;
        }
        else if (noteType === NoteType.QUARTERLY) {
            this.plugin.database.setting.quarterlyUseTemplate = useTemplate;
        }
        else if (noteType === NoteType.YEARLY) {
            this.plugin.database.setting.yearlyUseTemplate = useTemplate;
        }
    }

    public getShouldConfirmBeforeCreatingNote(): boolean {
        return this.plugin.database.setting.shouldConfirmBeforeCreatingNote;
    }

    public setShouldConfirmBeforeCreatingNote(shouldConfirmBeforeCreatingNote: boolean): void {
        this.plugin.database.setting.shouldConfirmBeforeCreatingNote = shouldConfirmBeforeCreatingNote;
    }

    public getNotePatternPlaceHolder(noteType: NoteType): string {

        if (noteType === NoteType.DAILY) {
            return "yyyy-MM-dd";
        }
        else if (noteType === NoteType.WEEKLY) {
            return "yyyy-WW";
        }
        else if (noteType === NoteType.MONTHLY) {
            return "yyyy-MM";
        }
        else if (noteType === NoteType.QUARTERLY) {
            return "yyyy-qq";
        }
        else if (noteType === NoteType.YEARLY) {
            return "yyyy";
        }

        return "";
    }

    public hasNote(date: DateTime, noteType: NoteType): boolean {
        const noteFilename = this.getNoteFilename(date, noteType);
        if (noteFilename === null) {
            return false;
        }
        const abstractFile = this.plugin.app.vault.getAbstractFileByPath(noteFilename);
        return abstractFile instanceof TFile;
    }

    public getNoteFilename(date: DateTime, noteType: NoteType): string | null {
        const notePattern: string | null = this.getNotePattern(noteType);
        if (notePattern.length === 0) {
            return null;
        }
        const folder: string = this.getNoteFolder(noteType).trim();
        const base: string = folder.length > 0 ? folder.concat("/", notePattern) : notePattern;
        return date.setLocale(navigator.language).toFormat(base).concat(".md");
    }

    public openNoteBySelectedItem(selectedItem: SelectedItem): void {
        if (selectedItem.type === SelectedItemType.DAY_ITEM) {
            this.openNoteByNoteType(selectedItem.date, NoteType.DAILY);
        }
        else if (selectedItem.type === SelectedItemType.WEEK_INDEX_ITEM) {
            this.openNoteByNoteType(selectedItem.date, NoteType.WEEKLY)
        }
        else if (selectedItem.type === SelectedItemType.MONTH_ITEM) {
            this.openNoteByNoteType(selectedItem.date, NoteType.MONTHLY)
        }
        else if (selectedItem.type === SelectedItemType.QUARTER_ITEM) {
            this.openNoteByNoteType(selectedItem.date, NoteType.QUARTERLY)
        }
        else if (selectedItem.type === SelectedItemType.YEAR_ITEM) {
            this.openNoteByNoteType(selectedItem.date, NoteType.YEARLY)
        }
    }

    public openNoteByNoteType(date: DateTime, noteType: NoteType): void {
        const noteFilename = this.getNoteFilename(date, noteType);
        if (noteFilename === null) {
            return;
        }
        this.noteType = noteType;
        this.openNoteByFilename(new Path(noteFilename));
    }

    public openNoteByFilename(filename: Path): void {
        const vault = this.plugin.app.vault;
        const file = vault.getAbstractFileByPath(filename.string);
        if (file !== null) {
            this.openNoteTabView(file as TFile);
            return;
        }

        // 检查新建笔记时是否需要弹窗
        if (this.plugin.database.setting.shouldConfirmBeforeCreatingNote) {
            const modal = new ConfirmCreatingNoteModal(filename, this.plugin);
            modal.open();
        }
        else {
            setTimeout(() => this.createNote(filename), 0);
        }
    }

    public async createNote(filename: Path): Promise<void> {
        const abstractFile: TAbstractFile = await PathUtil.create(filename, this.plugin.app.vault);
        await this.openNoteTabView(abstractFile as TFile);
        // 仅在该周期笔记开启「使用模板」时才套用模板
        if (this.getUseTemplate(this.noteType)) {
            await this.plugin.templateController.insertTemplate(this.noteType);
        }
        // 新建文件之后，需要更新统计信息
        this.plugin.noteStatisticController.addTaskByFile(abstractFile);
    }

    private async openNoteTabView(tFile: TFile): Promise<void> {
        const workspace = this.plugin.app.workspace;
        // 寻找已打开的标签页（兼容 Obsidian 延迟加载的 DeferredView）
        let targetLeaf: WorkspaceLeaf | null = null;
        for (const leaf of workspace.getLeavesOfType("markdown")) {
            const viewFile = (leaf.view as MarkdownView | undefined)?.file;
            const stateFile = leaf.getViewState()?.state?.file;
            if (viewFile?.path === tFile.path || stateFile === tFile.path) {
                targetLeaf = leaf;
                break;
            }
        }

        if (targetLeaf === null) {
            // 使用标准 API 获取新标签页，由 Obsidian 自动创建视图
            targetLeaf = workspace.getLeaf("tab");
            // 等待文件在编辑器中加载完成，确保编辑器就绪后再插入模板
            await targetLeaf.openFile(tFile);
        } else if ((targetLeaf.view as MarkdownView | undefined)?.file?.path !== tFile.path) {
            // 若命中延迟加载视图，确保文件加载完成
            await targetLeaf.openFile(tFile);
        }
        workspace.revealLeaf(targetLeaf);
        // 移动焦点到笔记编辑区域
        workspace.setActiveLeaf(targetLeaf, {focus: true});
    }

}

