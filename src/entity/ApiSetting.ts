/** 单日调休归一化结构 */
export interface HolidayInfo {
    /** work = 调休上班, rest = 普通休息, holiday = 法定假日 */
    type: 'work' | 'rest' | 'holiday';
    /** 假日名称（如「中秋节」），非假日时为空 */
    name?: string;
}

/**
 * 单日天气归一化结构
 */
export interface WeatherInfo {
    /** 天气图标（emoji 或文字） */
    icon: string;
    /** 天气描述文字 */
    text: string;
}

/**
 * 外部 API 数据源配置（调休 / 天气通用）
 */
export interface ApiSourceConfig {
    enabled: boolean;
    /** 接口地址，支持 {year} / {month} / {day} / {location} / {key} 占位符 */
    endpoint: string;
    /** 请求头（用于鉴权，Key 类字段留空即可） */
    headers: Record<string, string>;
    /** 用户编写的解析器源码 */
    parser: string;
    /** 缓存有效期（天） */
    cacheTtlDays: number;
    /** 请求失败时是否回退到空数据 */
    fallbackToLocal: boolean;
}

/**
 * 调休数据源扩展配置
 */
export interface TiaoxiuApiConfig extends ApiSourceConfig {
    /** 上班角标颜色（默认红） */
    workColor: string;
    /** 休息角标颜色（默认绿） */
    restColor: string;
    /**
     * 调休显示方式：
     * - 'badge' = 班/休 角标文字
     * - 'tint'  = 红绿半透明底色把该日标一层（上班红、休息/法定假日绿，默认）
     * - 'flag'  = 右上角小三角旗（上班红、休息/法定假日绿）
     */
    displayMode: 'badge' | 'tint' | 'flag';
    /** 半透明底色的不透明度（1-100，仅 tint 模式生效） */
    tintOpacity: number;
}

/**
 * 天气数据源扩展配置
 */
export interface WeatherApiConfig extends ApiSourceConfig {
    /** 城市 ID 或经纬度 */
    location: string;
    /** API 专属 Host（和风天气等需要） */
    apiHost: string;
    /** API Key */
    apiKey: string;
    /** 图标样式 */
    iconStyle: 'emoji' | 'mono' | 'text';
}

/**
 * 调休 API 默认配置
 */
export const DEFAULT_TIAXIU_CONFIG: TiaoxiuApiConfig = {
    enabled: false,
    endpoint: 'https://api.jiejiariapi.com/v1/holidays/{year}',
    headers: {},
    parser: `// 入参 res = 单个日期条目（jiejiariapi 返回 { date, name, isOffDay }）\n// 该接口只返回特殊日：isOffDay:true=休(法定假日)，isOffDay:false=班(调休补班)\n// 需 return 归一化结构：{ type:'work'|'rest'|'holiday', name? }；返回 null 表示不显示角标\nif (res.isOffDay === true) return { type: 'holiday', name: res.name };\nif (res.isOffDay === false) return { type: 'work', name: res.name };\nreturn null;`,
    cacheTtlDays: 365,
    fallbackToLocal: true,
    workColor: '#f44747',
    restColor: '#4ec9b0',
    displayMode: 'tint',
    tintOpacity: 15,
};

/**
 * 天气 API 默认配置
 */
export const DEFAULT_WEATHER_CONFIG: WeatherApiConfig = {
    enabled: false,
    endpoint: '',
    headers: {},
    parser: `// 入参 res = Open-Meteo 单日响应（daily.weather_code 为 WMO 码数组）\n// 需 return 归一化结构：{ icon, text }；未知码返回 null 表示不显示\nconst code = res.daily?.weather_code?.[0];\nconst map = {\n  0:['晴','☀️'], 1:['多云','🌤️'], 2:['多云','⛅'], 3:['阴','☁️'],\n  45:['雾','🌫️'], 48:['雾','🌫️'], 51:['小雨','🌦️'], 53:['小雨','🌦️'], 55:['小雨','🌦️'], 56:['小雨','🌧️'], 57:['小雨','🌧️'],\n  61:['小雨','🌧️'], 63:['中雨','🌧️'], 65:['大雨','🌧️'], 66:['小雨','🌧️'], 67:['小雨','🌧️'],\n  71:['雪','❄️'], 73:['雪','❄️'], 75:['雪','❄️'], 77:['雪','❄️'],\n  80:['阵雨','🌦️'], 81:['阵雨','🌦️'], 82:['阵雨','⛈️'], 85:['雪','❄️'], 86:['雪','❄️'],\n  95:['雷暴','⛈️'], 96:['雷暴','⛈️'], 99:['雷暴','⛈️']\n};\nconst m = map[code];\nreturn m ? { icon: m[1], text: m[0] } : null;`,
    cacheTtlDays: 1,
    fallbackToLocal: true,
    location: '',
    apiHost: '',
    apiKey: '',
    iconStyle: 'emoji',
};

/**
 * 天气解析器预设（设置界面下拉框选择后填充解析器，可选同时填充 Endpoint）
 */
export interface WeatherParserPreset {
    key: string;
    name: string;
    parser: string;
    /** 选择该预设时一并填充的 Endpoint（用于切换不同 Open-Meteo 模型） */
    endpoint?: string;
}

export const WEATHER_PARSER_PRESETS: WeatherParserPreset[] = [
    {
        key: 'open-meteo',
        name: 'Open-Meteo（默认模型）',
        endpoint: 'https://api.open-meteo.com/v1/forecast?latitude=30.18&longitude=120.26&daily=weather_code&start_date={year}-{month}-{day}&end_date={year}-{month}-{day}&timezone=Asia%2FShanghai',
        parser: `// 入参 res = Open-Meteo 单日响应（daily.weather_code 为 WMO 码数组）\n// 需 return 归一化结构：{ icon, text }；未知码返回 null 表示不显示\nconst code = res.daily?.weather_code?.[0];\nconst map = {\n  0:['晴','☀️'], 1:['多云','🌤️'], 2:['多云','⛅'], 3:['阴','☁️'],\n  45:['雾','🌫️'], 48:['雾','🌫️'], 51:['小雨','🌦️'], 53:['小雨','🌦️'], 55:['小雨','🌦️'], 56:['小雨','🌧️'], 57:['小雨','🌧️'],\n  61:['小雨','🌧️'], 63:['中雨','🌧️'], 65:['大雨','🌧️'], 66:['小雨','🌧️'], 67:['小雨','🌧️'],\n  71:['雪','❄️'], 73:['雪','❄️'], 75:['雪','❄️'], 77:['雪','❄️'],\n  80:['阵雨','🌦️'], 81:['阵雨','🌦️'], 82:['阵雨','⛈️'], 85:['雪','❄️'], 86:['雪','❄️'],\n  95:['雷暴','⛈️'], 96:['雷暴','⛈️'], 99:['雷暴','⛈️']\n};\nconst m = map[code];\nreturn m ? { icon: m[1], text: m[0] } : null;`,
    },
    {
        key: 'open-meteo-cn',
        name: 'Open-Meteo - 中国模型（CMA）',
        endpoint: 'https://api.open-meteo.com/v1/forecast?latitude=30.18&longitude=120.26&daily=weather_code&start_date={year}-{month}-{day}&end_date={year}-{month}-{day}&timezone=Asia%2FShanghai&models=cma_grapes_global',
        parser: `// 入参 res = Open-Meteo 单日响应（daily.weather_code 为 WMO 码数组）\n// 需 return 归一化结构：{ icon, text }；未知码返回 null 表示不显示\nconst code = res.daily?.weather_code?.[0];\nconst map = {\n  0:['晴','☀️'], 1:['多云','🌤️'], 2:['多云','⛅'], 3:['阴','☁️'],\n  45:['雾','🌫️'], 48:['雾','🌫️'], 51:['小雨','🌦️'], 53:['小雨','🌦️'], 55:['小雨','🌦️'], 56:['小雨','🌧️'], 57:['小雨','🌧️'],\n  61:['小雨','🌧️'], 63:['中雨','🌧️'], 65:['大雨','🌧️'], 66:['小雨','🌧️'], 67:['小雨','🌧️'],\n  71:['雪','❄️'], 73:['雪','❄️'], 75:['雪','❄️'], 77:['雪','❄️'],\n  80:['阵雨','🌦️'], 81:['阵雨','🌦️'], 82:['阵雨','⛈️'], 85:['雪','❄️'], 86:['雪','❄️'],\n  95:['雷暴','⛈️'], 96:['雷暴','⛈️'], 99:['雷暴','⛈️']\n};\nconst m = map[code];\nreturn m ? { icon: m[1], text: m[0] } : null;`,
    },
];

/**
 * 同行连接符默认值
 */
export const DEFAULT_ALMANAC_SEPARATOR = ' · ';

/**
 * 万年历字段字号上限（不超过日期数字字号 15px）
 */
export const ALMANAC_FONT_SIZE_MAX = 15;

/**
 * 万年历字段字号下限
 */
export const ALMANAC_FONT_SIZE_MIN = 6;
