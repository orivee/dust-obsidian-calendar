import {PluginSettingTab} from "obsidian";
import {createRoot, Root} from "react-dom/client";
import DustCalendarPlugin from "../../main";
import MainSettingView from "./MainSettingView";


export default class MainSettingTab extends PluginSettingTab {

    private plugin: DustCalendarPlugin;
    private root: Root | null = null;

    constructor(plugin: DustCalendarPlugin) {
        super(plugin.app, plugin);
        this.plugin = plugin;
    }

    display(): any {
        const {containerEl} = this;
        this.root?.unmount();
        containerEl.empty();
        this.root = createRoot(containerEl);
        this.root.render(<MainSettingView plugin={this.plugin}/>);
    }

    async hide(): Promise<any> {
        this.root?.unmount();
        this.root = null;
        await this.plugin.database.saveSetting();
        this.plugin.calendarViewController.forceFlush();
        return super.hide();
    }
}
