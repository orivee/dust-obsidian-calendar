import {requestUrl, RequestUrlParam} from "obsidian";
import DustCalendarPlugin from "../main";
import {ApiSourceConfig, HolidayInfo, TiaoxiuApiConfig, WeatherApiConfig, WeatherInfo} from "../entity/ApiSetting";

// ─── 解析器沙箱 ───

/**
 * 安全执行用户编写的解析器代码
 *
 * @param parserSource 用户 JS 源码，可使用 res 变量访问接口返回
 * @param res 接口返回的 JSON 对象
 * @returns 解析结果，异常时返回 null
 */
export function executeParser<T>(parserSource: string, res: unknown): T | null {
    try {
        const fn = new Function('res', `"use strict"; ${parserSource}`);
        return fn(res) as T;
    } catch (e) {
        console.error('[Dust Calendar] 解析器执行失败:', e);
        return null;
    }
}

// ─── 缓存条目 ───

interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

// ─── API 数据控制器 ───

/**
 * 统一管理调休、天气的外部数据源
 *
 * 职责：拉取 → 解析 → 缓存 → 归一化 → 提供给视图
 * 降级策略：任一环节失败 → 返回 null，绝不让日历崩溃
 */
export class ApiDataController {

    private readonly plugin: DustCalendarPlugin;

    /** 调休缓存：key = `${year}` → Map<`${month}-${day}`, HolidayInfo> */
    private holidayCache: Map<string, CacheEntry<Map<string, HolidayInfo>>> = new Map();

    /** 天气缓存：key = `${year}-${month}-${day}` → WeatherInfo */
    private weatherCache: Map<string, CacheEntry<WeatherInfo>> = new Map();

    constructor(plugin: DustCalendarPlugin) {
        this.plugin = plugin;
        this.loadHolidayCacheFromSetting();
        this.loadWeatherCacheFromSetting();
    }

    /**
     * 从插件设置中恢复持久化的天气缓存
     */
    private loadWeatherCacheFromSetting(): void {
        const cache = this.plugin.database.setting.weatherCache ?? {};
        const ttlDays = this.plugin.database.setting.weatherApi?.cacheTtlDays ?? 1;
        for (const [dayKey, entry] of Object.entries(cache)) {
            if (!entry || this.isRawCacheExpired(entry, ttlDays)) continue;
            this.weatherCache.set(dayKey, {data: entry.data, timestamp: entry.timestamp});
        }
    }

    /**
     * 从插件设置中恢复持久化的调休缓存
     */
    private loadHolidayCacheFromSetting(): void {
        const cache = this.plugin.database.setting.tiaoxiuCache ?? {};
        const ttlDays = this.plugin.database.setting.tiaoxiuApi?.cacheTtlDays ?? 365;
        for (const [year, entry] of Object.entries(cache)) {
            if (!entry || this.isRawCacheExpired(entry, ttlDays)) continue;
            const map = new Map<string, HolidayInfo>();
            for (const [dayKey, info] of Object.entries(entry.data)) {
                map.set(dayKey, info);
            }
            this.holidayCache.set(year, {data: map, timestamp: entry.timestamp});
        }
    }

    // ─── 调休 ───

    /**
     * 查询某天的调休信息
     *
     * @returns HolidayInfo 或 null（无调休数据 / 未启用）
     */
    async getHoliday(year: number, month: number, day: number): Promise<HolidayInfo | null> {
        const yearData = await this.getYearHolidayMap(year);
        if (!yearData) return null;
        return yearData.get(`${month}-${day}`) ?? null;
    }

    /**
     * 获取指定年份的整年调休映射（优先缓存，只触发一次网络请求）
     */
    async getYearHolidayMap(year: number): Promise<Map<string, HolidayInfo> | null> {
        const config = this.plugin.database.setting.tiaoxiuApi;
        if (!config.enabled) return null;

        const yearKey = String(year);

        // 检查内存缓存
        const cached = this.holidayCache.get(yearKey);
        if (cached && !this.isCacheExpired(cached, config.cacheTtlDays)) {
            return cached.data;
        }

        // 拉取整年数据（内部只发一次请求）
        const yearData = await this.fetchYearHoliday(config, year);
        if (yearData) {
            this.setYearHolidayCache(year, yearData);
            return yearData;
        }

        return null;
    }

    /**
     * 拉取指定年份的调休数据，返回 Map
     */
    private async fetchYearHoliday(config: TiaoxiuApiConfig, year: number): Promise<Map<string, HolidayInfo> | null> {
        const url = this.interpolateUrl(config.endpoint, {year: String(year)});
        if (!url) return null;

        try {
            const response = await this.fetchJson(url, config.headers);
            if (!response) return null;

            const result = new Map<string, HolidayInfo>();

            // 接口通常返回 { code:0, holiday:{ "0101":{holiday:true,name:"元旦",...}, ... } }
            // 用户解析器处理每个日期条目
            const holidayMap = response.holiday ?? response;
            if (typeof holidayMap !== 'object' || holidayMap === null) return null;

            for (const [dateStr, entry] of Object.entries(holidayMap)) {
                const parsed = executeParser<HolidayInfo>(config.parser, entry);
                if (!parsed) continue;

                // dateStr 可能是 "0101" (MMdd) 或 "2024-01-01" 格式
                let month: string, day: string;
                if (dateStr.length === 4 && /^\d{4}$/.test(dateStr)) {
                    month = String(parseInt(dateStr.substring(0, 2), 10));
                    day = String(parseInt(dateStr.substring(2, 4), 10));
                } else if (dateStr.includes('-')) {
                    const parts = dateStr.split('-');
                    month = String(parseInt(parts[1], 10));
                    day = String(parseInt(parts[2], 10));
                } else {
                    continue;
                }

                result.set(`${month}-${day}`, parsed);
            }

            return result;
        } catch (e) {
            const status = (e as any)?.status;
            if (status === 429) {
                console.error(`[Dust Calendar] 拉取 ${year} 年调休数据失败: 接口限流（429），请稍后再试`);
            } else {
                console.error('[Dust Calendar] 拉取调休数据失败:', e);
            }
            return null;
        }
    }

    /**
     * 写入内存缓存并持久化到插件设置
     */
    private setYearHolidayCache(year: number, data: Map<string, HolidayInfo>): void {
        const yearKey = String(year);
        const timestamp = Date.now();
        this.holidayCache.set(yearKey, {data, timestamp});

        const serializable: Record<string, HolidayInfo> = {};
        for (const [key, value] of data.entries()) {
            serializable[key] = value;
        }

        if (!this.plugin.database.setting.tiaoxiuCache) {
            this.plugin.database.setting.tiaoxiuCache = {};
        }
        this.plugin.database.setting.tiaoxiuCache[yearKey] = {data: serializable, timestamp};

        // 异步落盘，不阻塞渲染
        this.plugin.database.saveSetting().catch((err) => {
            console.error('[Dust Calendar] 持久化调休缓存失败:', err);
        });
    }

    // ─── 天气 ───

    /**
     * 查询某天的天气信息
     *
     * @returns WeatherInfo 或 null（无天气数据 / 未启用）
     */
    async getWeather(year: number, month: number, day: number): Promise<WeatherInfo | null> {
        const config = this.plugin.database.setting.weatherApi;
        if (!config.enabled) return null;

        const cacheKey = `${year}-${month}-${day}`;

        // 检查缓存
        const cached = this.weatherCache.get(cacheKey);
        if (cached && !this.isCacheExpired(cached, config.cacheTtlDays)) {
            return cached.data;
        }

        // 拉取
        const weather = await this.fetchDayWeather(config, year, month, day);
        if (weather) {
            this.setWeatherCache(cacheKey, weather);
            return weather;
        }

        return null;
    }

    /**
     * 写入内存缓存并持久化到插件设置
     */
    private setWeatherCache(dayKey: string, data: WeatherInfo): void {
        const timestamp = Date.now();
        this.weatherCache.set(dayKey, {data, timestamp});

        if (!this.plugin.database.setting.weatherCache) {
            this.plugin.database.setting.weatherCache = {};
        }
        this.plugin.database.setting.weatherCache[dayKey] = {data, timestamp};

        // 异步落盘，不阻塞渲染
        this.plugin.database.saveSetting().catch((err) => {
            console.error('[Dust Calendar] 持久化天气缓存失败:', err);
        });
    }

    /**
     * 拉取单日天气数据
     * @param throwOnError 为 true 时把请求异常抛出（供测试连接显示真实错误）
     */
    private async fetchDayWeather(config: WeatherApiConfig, year: number, month: number, day: number, throwOnError = false): Promise<WeatherInfo | null> {
        const url = this.interpolateUrl(config.endpoint, {
            year: String(year),
            // 多数天气接口要求 YYYY-MM-DD / yyyyMMdd 补零格式（如 Open-Meteo、和风历史天气）
            month: String(month).padStart(2, '0'),
            day: String(day).padStart(2, '0'),
            location: config.location,
            key: config.apiKey,
        });
        if (!url) return null;

        // 构建完整 URL（含 Host 替换）
        let fullUrl = url;
        if (config.apiHost) {
            try {
                const parsed = new URL(url);
                parsed.hostname = config.apiHost;
                fullUrl = parsed.toString();
            } catch {
                // 忽略，使用原始 URL
            }
        }

        try {
            const response = await this.fetchJson(fullUrl, config.headers);
            if (!response) return null;

            return executeParser<WeatherInfo>(config.parser, response);
        } catch (e) {
            const status = (e as any)?.status;
            if (status === 429) {
                console.error('[Dust Calendar] 拉取天气数据失败: 接口限流（429），请稍后再试');
            } else {
                console.error('[Dust Calendar] 拉取天气数据失败:', e);
            }
            if (throwOnError) throw e;
            return null;
        }
    }

    // ─── 测试连接（设置界面用） ───

    /**
     * 测试调休 API 连接
     *
     * @returns { success, message, count? }
     */
    async testTiaoxiuConnection(configOverride?: TiaoxiuApiConfig): Promise<{ success: boolean; message: string; count?: number }> {
        const config = configOverride ?? this.plugin.database.setting.tiaoxiuApi;
        const year = new Date().getFullYear();

        // 测试连接复用 getYearHolidayMap，确保缓存、持久化路径一致
        const yearData = await this.getYearHolidayMapWithConfig(config, year);
        if (!yearData) {
            // 若未启用则给出明确提示
            if (!config.enabled) {
                return {success: false, message: '调休数据源未启用'};
            }
            return {success: false, message: '接口无响应或解析失败（可能是限流/网络问题）'};
        }

        return {success: true, message: `${year} 已缓存`, count: yearData.size};
    }

    /**
     * 使用指定配置获取某年调休映射（供测试连接使用，不依赖全局 enabled）
     */
    private async getYearHolidayMapWithConfig(config: TiaoxiuApiConfig, year: number): Promise<Map<string, HolidayInfo> | null> {
        const yearKey = String(year);

        // 复用内存缓存
        const cached = this.holidayCache.get(yearKey);
        if (cached && !this.isCacheExpired(cached, config.cacheTtlDays)) {
            return cached.data;
        }

        const yearData = await this.fetchYearHoliday(config, year);
        if (yearData) {
            this.setYearHolidayCache(year, yearData);
            return yearData;
        }
        return null;
    }

    /**
     * 测试天气 API 连接
     */
    async testWeatherConnection(configOverride?: WeatherApiConfig): Promise<{ success: boolean; message: string }> {
        const config = configOverride ?? this.plugin.database.setting.weatherApi;
        if (!config.enabled) {
            return {success: false, message: '天气数据源未启用'};
        }
        if (!config.endpoint) {
            return {success: false, message: 'Endpoint 为空，请先填写接口地址'};
        }
        const now = new Date();
        try {
            const weather = await this.fetchDayWeather(config, now.getFullYear(), now.getMonth() + 1, now.getDate(), true);
            if (weather) {
                return {success: true, message: `成功: ${weather.text}`};
            }
            return {success: false, message: '解析失败（接口返回了，但解析器未产出 {icon,text}，请检查解析器）'};
        } catch (e) {
            const status = (e as any)?.status;
            if (status === 429) {
                return {success: false, message: '请求失败: 接口限流（429），请稍后再试'};
            }
            return {success: false, message: `请求失败: ${(e as Error).message || e}`};
        }
    }

    // ─── 内部工具 ───

    /**
     * 占位符替换
     */
    private interpolateUrl(template: string, params: Record<string, string>): string {
        if (!template) return '';
        return template.replace(/\{(\w+)\}/g, (_, key) => params[key] ?? '');
    }

    /**
     * 使用 Obsidian requestUrl 发起请求（自动处理 CORS）
     * @param throwOnError 为 true 时把异常抛出（供测试连接使用），否则静默返回 null（供降级逻辑使用）
     */
    private async fetchJson(url: string, headers: Record<string, string>, throwOnError = false): Promise<any | null> {
        try {
            const requestParams: RequestUrlParam = {
                url,
                method: 'GET',
                headers: headers && Object.keys(headers).length > 0 ? headers : undefined,
            };
            const response = await requestUrl(requestParams);
            return response.json;
        } catch (e) {
            console.error('[Dust Calendar] HTTP 请求失败:', url, e);
            if (throwOnError) throw e;
            return null;
        }
    }

    /**
     * 判断缓存是否过期
     */
    private isCacheExpired<T>(entry: CacheEntry<T>, ttlDays: number): boolean {
        return Date.now() - entry.timestamp > ttlDays * 24 * 60 * 60 * 1000;
    }

    /**
     * 判断持久化缓存条目是否过期
     */
    private isRawCacheExpired(entry: { timestamp: number }, ttlDays: number): boolean {
        return Date.now() - entry.timestamp > ttlDays * 24 * 60 * 60 * 1000;
    }

    /**
     * 清除所有缓存（内存 + 持久化）
     */
    clearCache(): void {
        this.holidayCache.clear();
        this.weatherCache.clear();
        if (this.plugin.database.setting.tiaoxiuCache) {
            this.plugin.database.setting.tiaoxiuCache = {};
            this.plugin.database.saveSetting().catch((err) => {
                console.error('[Dust Calendar] 清除调休缓存失败:', err);
            });
        }
        if (this.plugin.database.setting.weatherCache) {
            this.plugin.database.setting.weatherCache = {};
            this.plugin.database.saveSetting().catch((err) => {
                console.error('[Dust Calendar] 清除天气缓存失败:', err);
            });
        }
    }
}
