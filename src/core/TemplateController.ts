import {TAbstractFile} from 'obsidian';
import {NoteType, TemplatePlugin} from "../base/enum";
import Path from "../util/Path";
import PathUtil from "../util/PathUtil";
import DustCalendarPlugin from "../main";
import TemplateUtil from "../util/TemplateUtil";
import ObsidianTemplateUtil from "../util/ObsidianTemplateUtil";
import TemplaterUtil from "../util/TemplaterUtil";


/**
 * 封装模板操作
 */
export default class TemplateController {

    public readonly plugin: DustCalendarPlugin;
    public templateUtil: TemplateUtil;

    constructor(plugin: DustCalendarPlugin) {
        this.plugin = plugin;
        this.templateUtil = new TemplateUtil(this.plugin);
    }

    public getTemplatePlugin(): TemplatePlugin {
        return this.plugin.database.setting.templatePlugin;
    }

    public isTemplatePluginEnable(): boolean {
        return this.templateUtil.isEnable();
    }

    public updateTemplatePlugin(templatePlugin: TemplatePlugin): void {
        this.plugin.database.setting.templatePlugin = templatePlugin;
        if (templatePlugin === TemplatePlugin.OBSIDIAN) {
            this.templateUtil = new ObsidianTemplateUtil(this.plugin);
        }
        else if (templatePlugin === TemplatePlugin.TEMPLATER) {
            this.templateUtil = new TemplaterUtil(this.plugin);
        }
        else {
            this.templateUtil = new TemplateUtil(this.plugin);
        }
    }

    public hasTemplateFolder(): boolean {
        const folder = this.templateUtil.getTemplateFolder();
        return folder.string.length !== 0 && PathUtil.exists(folder, this.plugin.app.vault);
    }

    public getTemplateFolder(): Path {
        return this.templateUtil.getTemplateFolder();
    }

    public getTemplateFilename(noteType: NoteType): string | null {

        if (this.plugin.database.setting.templatePlugin === TemplatePlugin.NONE) {
            return null;
        }

        if (noteType === NoteType.DAILY) {
            return this.plugin.database.setting.dailyTemplateFilename;
        }
        else if (noteType === NoteType.WEEKLY) {
            return this.plugin.database.setting.weeklyTemplateFilename;
        }
        else if (noteType === NoteType.MONTHLY) {
            return this.plugin.database.setting.monthlyTemplateFilename;
        }
        else if (noteType === NoteType.QUARTERLY) {
            return this.plugin.database.setting.quarterlyTemplateFilename;
        }
        else if (noteType === NoteType.YEARLY) {
            return this.plugin.database.setting.yearlyTemplateFilename;
        }

        return null;
    }

    public setTemplateFilename(noteType: NoteType, templateFilename: string): void {
        if (this.plugin.database.setting.templatePlugin === TemplatePlugin.NONE) {
            return;
        }

        if (noteType === NoteType.DAILY) {
            this.plugin.database.setting.dailyTemplateFilename = templateFilename;
        }
        else if (noteType === NoteType.WEEKLY) {
            this.plugin.database.setting.weeklyTemplateFilename = templateFilename;
        }
        else if (noteType === NoteType.MONTHLY) {
            this.plugin.database.setting.monthlyTemplateFilename = templateFilename;
        }
        else if (noteType === NoteType.QUARTERLY) {
            this.plugin.database.setting.quarterlyTemplateFilename = templateFilename;
        }
        else if (noteType === NoteType.YEARLY) {
            this.plugin.database.setting.yearlyTemplateFilename = templateFilename;
        }
    }

    public hasTemplateFile(filename: string): boolean {
        return this.getTemplateFileByFilename(filename) !== null;
    }

    public async insertTemplate(noteType: NoteType): Promise<void> {

        if (!this.templateUtil.isEnable()) {
            return;
        }

        const templateFile = this.getTemplateFileByNoteType(noteType);
        if (templateFile === null) {
            return;
        }

        await this.notify(this, templateFile);
    }

    public async notify(templateController: TemplateController, templateFile: TAbstractFile): Promise<void> {
        // 循环等待新创建的文件编辑器完全就绪，再插入模板
        // Obsidian 1.7.2+ 默认延迟加载标签页，activeEditor 存在但其 file/editor 可能尚未就绪
        const editor = templateController.plugin.app.workspace.activeEditor;
        if (editor && editor.file && editor.editor) {
            await templateController.insertTemplateImpl(templateFile);
        }
        else {
            setTimeout(() => templateController.notify(templateController, templateFile), 100);
        }
    }

    // 真正执行模板插入的函数
    public async insertTemplateImpl(templateFile: TAbstractFile): Promise<void> {
        await this.templateUtil.insertTemplateImpl(templateFile);
    }

    public getTemplateFileByFilename(filename: string): TAbstractFile | null {
        const folder = this.getTemplateFolder();
        if (folder.string.length === 0 || !PathUtil.exists(folder, this.plugin.app.vault)) {
            return null;
        }

        return this.getTemplateFileImpl(folder, new Path(filename));
    }

    private getTemplateFileByNoteType(noteType: NoteType): TAbstractFile | null {

        const folder = this.getTemplateFolder();
        if (folder.string.length === 0 || !PathUtil.exists(folder, this.plugin.app.vault)) {
            return null;
        }

        const {setting} = this.plugin.database;
        if (noteType === NoteType.DAILY) {
            return this.getTemplateFileImpl(folder, new Path(setting.dailyTemplateFilename));
        }
        else if (noteType === NoteType.WEEKLY) {
            return this.getTemplateFileImpl(folder, new Path(setting.weeklyTemplateFilename));
        }
        else if (noteType === NoteType.MONTHLY) {
            return this.getTemplateFileImpl(folder, new Path(setting.monthlyTemplateFilename));
        }
        else if (noteType === NoteType.QUARTERLY) {
            return this.getTemplateFileImpl(folder, new Path(setting.quarterlyTemplateFilename));
        }
        else if (noteType === NoteType.YEARLY) {
            return this.getTemplateFileImpl(folder, new Path(setting.yearlyTemplateFilename));
        }

        return null;
    }

    private getTemplateFileImpl(folder: Path, pureFilename: Path): TAbstractFile | null {
        // 补全文件后缀名
        let newFilenameStr = pureFilename.string;
        if (pureFilename.extension.string.length === 0) {
            newFilenameStr = newFilenameStr.concat(".md");
        }
        let newFilename = new Path(newFilenameStr);

        // 先按「模板文件夹根目录下直属文件」精确匹配
        const fullPath = folder.append(newFilename);
        const directHit = this.plugin.app.vault.getAbstractFileByPath(fullPath.string);
        if (directHit !== null) {
            return directHit;
        }

        // 模板可能放在模板文件夹的子目录中（如 模板库/通用场景/template-日记.md）。
        // 对 .md 用纯文件名匹配；对其他类型文件用「文件名.扩展名」匹配。
        const desiredName = pureFilename.extension.string.length === 0
            ? newFilename.string
            : pureFilename.string;
        const candidates = this.plugin.app.vault.getFiles()
            .filter((f) => f.path.startsWith(folder.string + "/") && !f.path.startsWith(folder.string + "//"))
            .filter((f) => (pureFilename.extension.string.length === 0 ? f.basename === pureFilename.string : f.name === desiredName));
        if (candidates.length === 0) {
            return null;
        }
        // 多个同名文件时优先取层级最浅的
        candidates.sort((a, b) => a.path.length - b.path.length);
        return candidates[0];
    }
}
