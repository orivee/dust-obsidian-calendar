import {Modal} from "obsidian";
import React, {useState} from "react";
import {createRoot, Root} from "react-dom/client";
import DustCalendarPlugin from "../../main";
import {TiaoxiuApiConfig, WeatherApiConfig} from "../../entity/ApiSetting";
import TiaoxiuForm from "./api/TiaoxiuApiForm";
import WeatherForm from "./api/WeatherApiForm";


// ─── 类型 ───

type ApiView = 'list' | 'tiaoxiu' | 'weather';


// ─── API 列表（第一级） ───

function ApiList({
                     tiaoxiu,
                     weather,
                     onEdit,
                     onToggleTiaoxiu,
                     onToggleWeather,
                 }: {
    tiaoxiu: TiaoxiuApiConfig;
    weather: WeatherApiConfig;
    onEdit: (view: ApiView) => void;
    onToggleTiaoxiu: (enabled: boolean) => void;
    onToggleWeather: (enabled: boolean) => void;
}) {
    return (
        <div className="dc-api-list">
            <div className="dc-api-entry">
                <div className="dc-api-entry-icon">🔄</div>
                <div className="dc-api-entry-meta">
                    <div className="dc-api-entry-title">调休数据源</div>
                    <div className="dc-api-entry-desc">
                        {tiaoxiu.endpoint ? 'Endpoint 已配置' : '未配置'}
                    </div>
                </div>
                <span
                    className={`dc-am-tg ${tiaoxiu.enabled ? 'on' : ''}`}
                    onClick={() => onToggleTiaoxiu(!tiaoxiu.enabled)}
                    title="是否启用"
                />
                <button className="dc-btn" onClick={() => onEdit('tiaoxiu')}>编辑</button>
            </div>

            <div className="dc-api-entry">
                <div className="dc-api-entry-icon">🌤</div>
                <div className="dc-api-entry-meta">
                    <div className="dc-api-entry-title">天气数据源</div>
                    <div className="dc-api-entry-desc">
                        {weather.endpoint ? 'Endpoint 已配置' : '未配置'}
                    </div>
                </div>
                <span
                    className={`dc-am-tg ${weather.enabled ? 'on' : ''}`}
                    onClick={() => onToggleWeather(!weather.enabled)}
                    title="是否启用"
                />
                <button className="dc-btn" onClick={() => onEdit('weather')}>编辑</button>
            </div>
        </div>
    );
}


// ─── 主内容（管理两级切换） ───

function ApiManager({
                        plugin,
                        onSave,
                        onCancel,
                    }: {
    plugin: DustCalendarPlugin;
    onSave: () => void;
    onCancel: () => void;
}) {
    const [view, setView] = useState<ApiView>('list');
    const [tiaoxiu, setTiaoxiu] = useState<TiaoxiuApiConfig>({
        ...plugin.database.setting.tiaoxiuApi,
        headers: {...plugin.database.setting.tiaoxiuApi.headers},
    });
    const [weather, setWeather] = useState<WeatherApiConfig>({
        ...plugin.database.setting.weatherApi,
        headers: {...plugin.database.setting.weatherApi.headers},
    });

    const handleSave = async () => {
        plugin.database.setting.tiaoxiuApi = tiaoxiu;
        plugin.database.setting.weatherApi = weather;
        await plugin.database.saveSetting();
        plugin.calendarViewController.forceFlush();
        onSave();
    };

    // 列表开关：立即写入并持久化，无需额外点「保存」
    const applyToggleTiaoxiu = async (next: TiaoxiuApiConfig) => {
        setTiaoxiu(next);
        plugin.database.setting.tiaoxiuApi = next;
        await plugin.database.saveSetting();
        plugin.calendarViewController.forceFlush();
    };
    const applyToggleWeather = async (next: WeatherApiConfig) => {
        setWeather(next);
        plugin.database.setting.weatherApi = next;
        await plugin.database.saveSetting();
        plugin.calendarViewController.forceFlush();
    };

    if (view === 'list') {
        return (
            <div className="dc-api-manager">
                <ApiList
                    tiaoxiu={tiaoxiu}
                    weather={weather}
                    onEdit={setView}
                    onToggleTiaoxiu={async (enabled) => applyToggleTiaoxiu({...tiaoxiu, enabled})}
                    onToggleWeather={async (enabled) => applyToggleWeather({...weather, enabled})}
                />
                <div className="dc-am-footer">
                    <button className="dc-btn-ghost" onClick={onCancel}>关闭</button>
                    <button className="dc-btn-primary" onClick={handleSave}>保存</button>
                </div>
            </div>
        );
    }

    return (
        <div className="dc-api-manager">
            <div className="dc-api-edit-header">
                <button className="dc-btn-back" onClick={() => setView('list')}>← 返回</button>
                <span className="dc-api-edit-title">
                    {view === 'tiaoxiu' ? '调休数据源' : '天气数据源'}
                </span>
            </div>
            {view === 'tiaoxiu' && (
                <TiaoxiuForm config={tiaoxiu} plugin={plugin} onChange={setTiaoxiu}/>
            )}
            {view === 'weather' && (
                <WeatherForm config={weather} plugin={plugin} onChange={setWeather}/>
            )}
            <div className="dc-am-footer">
                <button className="dc-btn-ghost" onClick={() => setView('list')}>取消</button>
                <button className="dc-btn-primary" onClick={handleSave}>保存</button>
            </div>
        </div>
    );
}


// ─── Modal 壳 ───

export default class ApiManagementModal extends Modal {

    private readonly plugin: DustCalendarPlugin;
    private reactRoot: Root | null = null;

    constructor(plugin: DustCalendarPlugin) {
        super(plugin.app);
        this.plugin = plugin;
    }

    onOpen(): void {
        this.titleEl.setText('API 管理');
        this.modalEl.addClass('dc-api-modal');

        this.reactRoot = createRoot(this.contentEl);
        this.reactRoot.render(
            <ApiManager
                plugin={this.plugin}
                onSave={() => this.close()}
                onCancel={() => this.close()}
            />
        );
    }

    async onClose(): Promise<void> {
        if (this.reactRoot) {
            this.reactRoot.unmount();
            this.reactRoot = null;
        }
    }
}
