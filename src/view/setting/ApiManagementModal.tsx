import {Modal} from "obsidian";
import React, {useState} from "react";
import {createRoot, Root} from "react-dom/client";
import DustCalendarPlugin from "../../main";
import {TiaoxiuApiConfig, WeatherApiConfig, WEATHER_PARSER_PRESETS} from "../../entity/ApiSetting";


// ─── 类型 ───

type ApiView = 'list' | 'tiaoxiu' | 'weather';


// ─── 调休编辑表单 ───

function TiaoxiuForm({
                         config,
                         plugin,
                         onChange,
                     }: {
    config: TiaoxiuApiConfig;
    plugin: DustCalendarPlugin;
    onChange: (config: TiaoxiuApiConfig) => void;
}) {
    const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
    const [testing, setTesting] = useState(false);

    const update = (partial: Partial<TiaoxiuApiConfig>) => {
        onChange({...config, ...partial});
    };

    const testConnection = async () => {
        setTesting(true);
        setTestResult(null);
        // 直接用当前表单配置测试，不改动已保存的全局 setting
        const result = await plugin.apiDataController.testTiaoxiuConnection(config);
        setTestResult(result);
        setTesting(false);
    };

    const parseHeaders = (text: string): Record<string, string> => {
        const headers: Record<string, string> = {};
        for (const line of text.split('\n')) {
            const colonIndex = line.indexOf(':');
            if (colonIndex > 0) {
                headers[line.substring(0, colonIndex).trim()] = line.substring(colonIndex + 1).trim();
            }
        }
        return headers;
    };

    const headersText = Object.entries(config.headers)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');

    return (
        <div className="dc-api-form">
            <div className="dc-api-row">
                <span className="dc-api-label">Endpoint</span>
                <input
                    type="text"
                    className="dc-api-input dc-api-input-wide"
                    value={config.endpoint}
                    onChange={e => update({endpoint: e.target.value})}
                    placeholder="https://api.example.com/holiday/year/{year}/"
                />
            </div>
            <div className="dc-api-desc">支持占位符：<code>{'{year}'}</code> 年、<code>{'{month}'}</code> 月、<code>{'{day}'}</code> 日。</div>

            <div className="dc-api-row">
                <span className="dc-api-label">请求头 / Key</span>
                <textarea
                    className="dc-api-textarea dc-api-textarea-sm"
                    value={headersText}
                    onChange={e => update({headers: parseHeaders(e.target.value)})}
                    placeholder="可选，如 Authorization: Bearer …"
                />
            </div>
            <div className="dc-api-desc">无需 Key 的接口留空。</div>

            <div className="dc-api-block">
                <span className="dc-api-block-title">解析器（将接口返回映射为内部字段）</span>
                <textarea
                    className="dc-api-textarea dc-api-parser"
                    value={config.parser}
                    onChange={e => update({parser: e.target.value})}
                />
                <div className="dc-api-desc">
                    用 JS 编写；入参 <code>res</code> = 接口返回 JSON；需 <code>return</code> 归一化结构：<code>{'{ type, name? }'}</code>，type ∈ work | rest | holiday。异常时回退空。
                </div>
            </div>

            <div className="dc-api-row">
                <span className="dc-api-label">测试连接</span>
                <div className="dc-api-ctrl">
                    <button className="dc-btn" onClick={testConnection} disabled={testing}>
                        {testing ? '测试中…' : '测试'}
                    </button>
                    {testResult && (
                        <span className={`dc-pill ${testResult.success ? 'dc-pill-ok' : ''}`}>
                            {testResult.success ? '✓' : '✗'} {testResult.message}
                        </span>
                    )}
                </div>
            </div>
            <div className="dc-api-desc">拉取当年数据验证 Endpoint 与解析器，结果缓存至本地。</div>

            <div className="dc-api-row">
                <span className="dc-api-label">调休显示方式</span>
                <div className="dc-api-ctrl">
                    <select
                        value={config.displayMode ?? 'tint'}
                        onChange={e => update({displayMode: e.target.value as TiaoxiuApiConfig['displayMode']})}
                    >
                        <option value="badge">班/休 角标</option>
                        <option value="tint">半透明底色（推荐）</option>
                        <option value="flag">右上角三角旗</option>
                    </select>
                </div>
            </div>
            <div className="dc-api-desc">
                「半透明底色」给该日标一层红/绿底（上班红、休息/法定假日绿）；「右上角三角旗」在格子右上角放小旗；「班/休 角标」沿用旧样式小字。
            </div>

            {config.displayMode === 'tint' && (
                <>
                    <div className="dc-api-row">
                        <span className="dc-api-label">底色不透明度</span>
                        <div className="dc-api-ctrl">
                            <input
                                type="range"
                                min={1}
                                max={100}
                                value={config.tintOpacity ?? 15}
                                onChange={e => update({tintOpacity: Number(e.target.value)})}
                            />
                            <span className="dc-opacity-val">{config.tintOpacity ?? 15}%</span>
                        </div>
                    </div>
                    <div className="dc-api-desc">数值越大底色越明显；1-100 可调。</div>
                </>
            )}

            <div className="dc-api-row dc-api-row-top">
                <span className="dc-api-label">调休角标颜色</span>
                <div className="dc-api-ctrl">
                    <label className="dc-color-label">
                        上班（班）
                        <input
                            type="color"
                            value={config.workColor}
                            onChange={e => update({workColor: e.target.value})}
                        />
                    </label>
                    <label className="dc-color-label">
                        休息（休）
                        <input
                            type="color"
                            value={config.restColor}
                            onChange={e => update({restColor: e.target.value})}
                        />
                    </label>
                </div>
            </div>
            <div className="dc-api-desc">
                角标模式下为「班/休」小字颜色；边框模式下为红/绿边框色。
            </div>
        </div>
    );
}


// ─── 天气编辑表单 ───

function WeatherForm({
                         config,
                         plugin,
                         onChange,
                     }: {
    config: WeatherApiConfig;
    plugin: DustCalendarPlugin;
    onChange: (config: WeatherApiConfig) => void;
}) {
    const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
    const [testing, setTesting] = useState(false);

    const update = (partial: Partial<WeatherApiConfig>) => {
        onChange({...config, ...partial});
    };

    // ─── 解析器预设 ───

    const detectPreset = (parser: string, endpoint: string): string => {
        const hit = WEATHER_PARSER_PRESETS.find(p =>
            p.parser === parser && (p.endpoint === undefined || p.endpoint === endpoint)
        );
        return hit ? hit.key : 'custom';
    };
    const [parserPreset, setParserPreset] = useState<string>(() => detectPreset(config.parser, config.endpoint));

    const applyParserPreset = (key: string) => {
        setParserPreset(key);
        if (key === 'custom') return;
        const preset = WEATHER_PARSER_PRESETS.find(p => p.key === key);
        if (!preset) return;
        const partial: Partial<WeatherApiConfig> = {parser: preset.parser};
        if (preset.endpoint) partial.endpoint = preset.endpoint;
        update(partial);
    };

    // ─── 请求头解析 ───

    const parseHeaders = (text: string): Record<string, string> => {
        const headers: Record<string, string> = {};
        for (const line of text.split('\n')) {
            const colonIndex = line.indexOf(':');
            if (colonIndex > 0) {
                headers[line.substring(0, colonIndex).trim()] = line.substring(colonIndex + 1).trim();
            }
        }
        return headers;
    };

    const headersText = Object.entries(config.headers)
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');

    const testConnection = async () => {
        setTesting(true);
        setTestResult(null);
        // 直接用当前表单配置测试，不改动已保存的全局 setting
        const result = await plugin.apiDataController.testWeatherConnection(config);
        setTestResult(result);
        setTesting(false);
    };

    return (
        <div className="dc-api-form">
            <div className="dc-api-row">
                <span className="dc-api-label">Endpoint</span>
                <input
                    type="text"
                    className="dc-api-input dc-api-input-wide"
                    value={config.endpoint}
                    onChange={e => update({endpoint: e.target.value})}
                    placeholder="https://api.open-meteo.com/v1/forecast?latitude=39.9&longitude=116.4&daily=weather_code&start_date={year}-{month}-{day}&end_date={year}-{month}-{day}"
                />
            </div>
            <div className="dc-api-desc">
                支持占位符：<code>{'{year}'}</code> 年、<code>{'{month}'}</code> 月（自动补零）、<code>{'{day}'}</code> 日（自动补零）、<code>{'{location}'}</code>、<code>{'{key}'}</code>。
            </div>

            <div className="dc-api-row">
                <span className="dc-api-label">城市 / 经纬度</span>
                <input
                    type="text"
                    className="dc-api-input"
                    value={config.location}
                    onChange={e => update({location: e.target.value})}
                    placeholder="101010100（北京）或 经度,纬度"
                />
            </div>
            <div className="dc-api-desc">Open-Meteo 把经纬度写死在 Endpoint 里即可，此处留空；和风用 LocationID；高德用城市 adcode。</div>

            <div className="dc-api-row">
                <span className="dc-api-label">API Host</span>
                <input
                    type="text"
                    className="dc-api-input dc-api-input-wide"
                    value={config.apiHost}
                    onChange={e => update({apiHost: e.target.value})}
                    placeholder="你的专属域名.devapi.qweatherapi.com"
                />
            </div>
            <div className="dc-api-desc">和风天气必须使用账号专属 Host；Open-Meteo 等无需专属域的接口留空。</div>

            <div className="dc-api-row">
                <span className="dc-api-label">API Key</span>
                <input
                    type="password"
                    className="dc-api-input"
                    value={config.apiKey}
                    onChange={e => update({apiKey: e.target.value})}
                    placeholder="sk-xxxxxxxxxxxx"
                />
            </div>
            <div className="dc-api-desc">明文存储于本地插件数据中，仅本机可读。Open-Meteo 无需 Key，留空。</div>

            <div className="dc-api-row">
                <span className="dc-api-label">请求头 / Key</span>
                <textarea
                    className="dc-api-textarea dc-api-textarea-sm"
                    value={headersText}
                    onChange={e => update({headers: parseHeaders(e.target.value)})}
                    placeholder="和风用 X-QW-Api-Key: 你的Key；JWT 用 Authorization: Bearer …"
                />
            </div>
            <div className="dc-api-desc">用于请求头鉴权的接口；和风若已在 Endpoint 用 key= 传参，此处留空。</div>

            <div className="dc-api-block">
                <span className="dc-api-block-title">解析器预设</span>
                <select
                    className="dc-api-select"
                    value={parserPreset}
                    onChange={e => applyParserPreset(e.target.value)}
                >
                    {WEATHER_PARSER_PRESETS.map(p => (
                        <option key={p.key} value={p.key}>{p.name}</option>
                    ))}
                    <option value="custom">自定义（手动编辑）</option>
                </select>
                <div className="dc-api-desc">选择预设会同时填充 Endpoint 与解析器（不同模型预设的 Endpoint 不同），选完仍可手动修改。</div>
            </div>

            <div className="dc-api-block">
                <span className="dc-api-block-title">解析器（将接口返回映射为内部字段）</span>
                <textarea
                    className="dc-api-textarea dc-api-parser"
                    value={config.parser}
                    onChange={e => {
                        setParserPreset('custom');
                        update({parser: e.target.value});
                    }}
                />
                <div className="dc-api-desc">
                    用 JS 编写；入参 <code>res</code> = 接口返回 JSON；需 <code>return</code> 归一化结构：<code>{'{ icon, text }'}</code>。异常时回退空。
                </div>
            </div>

            <div className="dc-api-row">
                <span className="dc-api-label">测试连接</span>
                <div className="dc-api-ctrl">
                    <button className="dc-btn" onClick={testConnection} disabled={testing}>
                        {testing ? '测试中…' : '测试'}
                    </button>
                    {testResult && (
                        <span className={`dc-pill ${testResult.success ? 'dc-pill-ok' : ''}`}>
                            {testResult.success ? '✓' : '✗'} {testResult.message}
                        </span>
                    )}
                </div>
            </div>

            <div className="dc-api-row">
                <span className="dc-api-label">天气图标样式</span>
                <div className="dc-api-ctrl">
                    <select
                        value={config.iconStyle}
                        onChange={e => update({iconStyle: e.target.value as WeatherApiConfig['iconStyle']})}
                    >
                        <option value="emoji">彩色 Emoji</option>
                        <option value="mono">单色线条</option>
                        <option value="text">纯文字</option>
                    </select>
                </div>
            </div>
            <div className="dc-api-desc">日历中天气图标的呈现风格（仅图标、无温度）。</div>
        </div>
    );
}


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
