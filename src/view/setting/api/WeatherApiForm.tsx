import React, {useState} from "react";
import DustCalendarPlugin from "../../../main";
import {WEATHER_PARSER_PRESETS, WeatherApiConfig} from "../../../entity/ApiSetting";
import {formatHeaders, parseHeaders} from "./apiFormUtils";

export default function WeatherForm({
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

    const headersText = formatHeaders(config.headers);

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
