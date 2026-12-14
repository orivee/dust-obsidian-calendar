import PluginSetting from "../entity/PluginSetting";

/**
 * 将持久化读取的原始设置与默认值合并归一化，补全缺失字段。
 */
export function normalizeSettings(raw: unknown): PluginSetting {
    const defaults = new PluginSetting();
    if (!raw || typeof raw !== "object") {
        return defaults;
    }

    const src = raw as Record<string, any>;
    const merged: PluginSetting = Object.assign(defaults, src);

    if (!src.displayLayout && Array.isArray(src.almanacFields)) {
        delete (merged as any).displayLayout;
    }

    merged.tiaoxiuApi = Object.assign({}, defaults.tiaoxiuApi, src.tiaoxiuApi, {
        headers: Object.assign({}, defaults.tiaoxiuApi.headers, src.tiaoxiuApi?.headers),
    });
    merged.weatherApi = Object.assign({}, defaults.weatherApi, src.weatherApi, {
        headers: Object.assign({}, defaults.weatherApi.headers, src.weatherApi?.headers),
    });
    merged.tiaoxiuCache = src.tiaoxiuCache && typeof src.tiaoxiuCache === "object" ? src.tiaoxiuCache : {};
    merged.weatherCache = src.weatherCache && typeof src.weatherCache === "object" ? src.weatherCache : {};

    return merged;
}
