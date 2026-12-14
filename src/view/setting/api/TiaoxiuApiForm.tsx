import React, {useState} from "react";
import DustCalendarPlugin from "../../../main";
import {TiaoxiuApiConfig} from "../../../entity/ApiSetting";
import {formatHeaders, parseHeaders} from "./apiFormUtils";

export default function TiaoxiuForm({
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

    const headersText = formatHeaders(config.headers);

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
