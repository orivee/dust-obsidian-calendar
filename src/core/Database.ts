import DustCalendarPlugin from "../main";
import PluginSetting from "../entity/PluginSetting";
import {DisplayItem, createDefaultDisplayLayout} from "../entity/DisplayLayout";
import {normalizeSettings} from "../settings/settingsSchema";


/**
 * 类似于底层数据库，不允许界面直接读写，只能通过 controller 间接控制
 */
export default class Database {

    public readonly plugin: DustCalendarPlugin;
    public setting: PluginSetting;

    constructor(plugin: DustCalendarPlugin) {
        this.plugin = plugin;
        this.setting = new PluginSetting();
    }

    public async loadSetting(): Promise<void> {
        // 经纯层 schema 归一化（深度合并默认值 + 结构补全），与 CLI 同源
        this.setting = normalizeSettings(await this.plugin.loadData());
        this.migratePeriodicNotePaths();
        this.migrateDisplayLayout();
    }

    /**
     * 旧版「万年历管理」用 almanacFields（层级+方位）配置显示；
     * 新版统一为 displayLayout（容器 scope + 锚点 zone）。此处把存在的旧配置一次性迁移。
     */
    private migrateDisplayLayout(): void {
        const s = this.setting as any;
        // 调休新旧字段：border(边框) → tint(半透明底色)，避免破坏旧设置
        if (s.tiaoxiuApi && s.tiaoxiuApi.displayMode === 'border') {
            s.tiaoxiuApi.displayMode = 'tint';
        }

        // 已迁移过或没有旧配置则跳过
        if (s.displayLayout || !Array.isArray(s.almanacFields)) {
            return;
        }

        const layout = createDefaultDisplayLayout();
        for (const f of s.almanacFields) {
            if (!f || typeof f.source !== 'string') continue;
            const item: DisplayItem = {source: f.key, enabled: f.enabled, fontSize: f.fontSize};
            if (f.level === 'year') {
                const side = f.position === 'left' ? 'before' : 'after';
                layout.year[side].push(item);
            } else if (f.level === 'month') {
                const side = f.position === 'left' ? 'before' : 'after';
                layout.month[side].push(item);
            } else {
                const zone = f.position === 'up' ? 'tc' : (f.position === 'left' ? 'lc' : 'bc');
                layout.day.zones[zone].push(item);
            }
        }
        // 旧配置里无天气占位，若天气接口已启用则放到右上角
        if (s.weatherApi && s.weatherApi.enabled) {
            layout.day.zones.tr.push({source: 'weather', enabled: true});
        }

        s.displayLayout = layout;
        delete s.almanacFields;
    }

    /**
     * 旧版本中「文件命名规则」同时承载了文件夹与文件名（如 "日记/yyyy-MM-dd"）。
     * 1.5 起文件夹拆分为独立字段，这里做一次迁移：若命名规则含 "/" 且存储文件夹为空，
     * 则把父路径移入对应的存储文件夹字段，余下部分作为文件名命名规则。
     */
    private migratePeriodicNotePaths(): void {
        const groups: Array<{ pattern: string; folder: string }> = [
            {pattern: "dailyNotePattern", folder: "dailyNoteFolder"},
            {pattern: "weeklyNotePattern", folder: "weeklyNoteFolder"},
            {pattern: "monthlyNotePattern", folder: "monthlyNoteFolder"},
            {pattern: "quarterlyNotePattern", folder: "quarterlyNoteFolder"},
            {pattern: "yearlyNotePattern", folder: "yearlyNoteFolder"},
        ];
        for (const {pattern, folder} of groups) {
            const patternValue = (this.setting as any)[pattern] as string;
            const folderValue = (this.setting as any)[folder] as string;
            if (typeof patternValue === "string" && patternValue.includes("/")
                && (folderValue === undefined || folderValue.length === 0)) {
                const index = patternValue.lastIndexOf("/");
                (this.setting as any)[folder] = patternValue.substring(0, index);
                (this.setting as any)[pattern] = patternValue.substring(index + 1);
            }
        }
    }

    public async saveSetting(): Promise<void> {
        await this.plugin.saveData(this.setting);
    }
}