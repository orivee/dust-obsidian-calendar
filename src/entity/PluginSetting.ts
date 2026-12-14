import {FontSizeChangeMode, QuarterNameMode, TemplatePlugin, TodoAnnotationMode} from "../base/enum";
import {
    ApiSourceConfig,
    DEFAULT_ALMANAC_SEPARATOR,
    DEFAULT_TIAXIU_CONFIG,
    DEFAULT_WEATHER_CONFIG,
    HolidayInfo,
    TiaoxiuApiConfig,
    WeatherApiConfig,
    WeatherInfo
} from "./ApiSetting";
import {createDefaultDisplayLayout, DisplayLayout} from "./DisplayLayout";

export default class PluginSetting {

    fontSizeChangeMode: FontSizeChangeMode;                 // 字体大小调整方式
    immutableFontSizeFactor: number;                        // 固定字体的大小

    quarterNameMode: QuarterNameMode;                       // 季度命名方式

    showWordCount: boolean;                                 // 是否显示字数统计
    wordsPerDot: number;                                    // 多少字一个点
    dotUpperLimit: number;                                  // 最多几个点
    todoAnnotationMode: TodoAnnotationMode;                 // 待办呈现方式：不展示、颜色标注、圆孔标注

    shouldConfirmBeforeCreatingNote: boolean;               // 创建新笔记之前是否需要确认
    templatePlugin: TemplatePlugin;                         // 模板插件

    dailyNoteOption: boolean;                               // 每日笔记开关
    dailyNotePattern: string;                               // 每日笔记文件名命名规则（不含文件夹）
    dailyNoteFolder: string;                                // 每日笔记存储文件夹（相对仓库根目录）
    dailyUseTemplate: boolean;                              // 每日笔记是否使用模板
    dailyTemplateFilename: string;                          // 每日笔记模板文件名称

    weeklyNoteOption: boolean;                              // 每周笔记开关
    weeklyNotePattern: string;                              // 每周笔记文件名命名规则（不含文件夹）
    weeklyNoteFolder: string;                               // 每周笔记存储文件夹（相对仓库根目录）
    weeklyUseTemplate: boolean;                             // 每周笔记是否使用模板
    weeklyTemplateFilename: string;                         // 每周笔记模板文件名称

    monthlyNoteOption: boolean;                             // 每月笔记开关
    monthlyNotePattern: string;                             // 每月笔记文件名命名规则（不含文件夹）
    monthlyNoteFolder: string;                              // 每月笔记存储文件夹（相对仓库根目录）
    monthlyUseTemplate: boolean;                            // 每月笔记是否使用模板
    monthlyTemplateFilename: string;                        // 每月笔记模板文件名称

    quarterlyNoteOption: boolean;                           // 季度笔记开关
    quarterlyNotePattern: string;                           // 季度笔记文件名命名规则（不含文件夹）
    quarterlyNoteFolder: string;                            // 季度笔记存储文件夹（相对仓库根目录）
    quarterlyUseTemplate: boolean;                          // 季度笔记是否使用模板
    quarterlyTemplateFilename: string;                      // 季度笔记模板文件名称

    yearlyNoteOption: boolean;                              // 年度笔记开关
    yearlyNotePattern: string;                              // 年度笔记文件名命名规则（不含文件夹）
    yearlyNoteFolder: string;                               // 年度笔记存储文件夹（相对仓库根目录）
    yearlyUseTemplate: boolean;                             // 年度笔记是否使用模板
    yearlyTemplateFilename: string;                         // 年度笔记模板文件名称

    /** 日历显示布局：按容器(年/季/月/日格子) + 锚点 组织可显示信息 */
    displayLayout: DisplayLayout;
    /** 同区多字段连接符（头部横向拼接用） */
    almanacSeparator: string;

    /** 调休数据源配置 */
    tiaoxiuApi: TiaoxiuApiConfig;
    /** 天气数据源配置 */
    weatherApi: WeatherApiConfig;

    /** 调休缓存：key = year，value = { data: { [month-day]: HolidayInfo }, timestamp: ms } */
    tiaoxiuCache: Record<string, { data: Record<string, HolidayInfo>; timestamp: number }>;

    /** 天气缓存：key = `${year}-${month}-${day}`，value = { data: WeatherInfo, timestamp: ms } */
    weatherCache: Record<string, { data: WeatherInfo; timestamp: number }>;

    constructor() {

        this.fontSizeChangeMode = FontSizeChangeMode.IMMUTABLE;
        this.immutableFontSizeFactor = 1;

        this.quarterNameMode = QuarterNameMode.NUMBER;

        this.showWordCount = true;
        this.wordsPerDot = 200;
        this.dotUpperLimit = 3;
        this.todoAnnotationMode = TodoAnnotationMode.HOLE;

        this.shouldConfirmBeforeCreatingNote = true;
        this.templatePlugin = TemplatePlugin.NONE;

        this.dailyNoteOption = false;
        this.dailyNotePattern = "";
        this.dailyNoteFolder = "";
        this.dailyUseTemplate = false;
        this.dailyTemplateFilename = "";

        this.weeklyNoteOption = false;
        this.weeklyNotePattern = "";
        this.weeklyNoteFolder = "";
        this.weeklyUseTemplate = false;
        this.weeklyTemplateFilename = "";

        this.monthlyNoteOption = false;
        this.monthlyNotePattern = "";
        this.monthlyNoteFolder = "";
        this.monthlyUseTemplate = false;
        this.monthlyTemplateFilename = "";

        this.quarterlyNoteOption = false;
        this.quarterlyNotePattern = "";
        this.quarterlyNoteFolder = "";
        this.quarterlyUseTemplate = false;
        this.quarterlyTemplateFilename = "";

        this.yearlyNoteOption = false;
        this.yearlyNotePattern = "";
        this.yearlyNoteFolder = "";
        this.yearlyUseTemplate = false;
        this.yearlyTemplateFilename = "";

        // 日历显示布局 & API 管理
        this.displayLayout = createDefaultDisplayLayout();
        this.almanacSeparator = DEFAULT_ALMANAC_SEPARATOR;
        this.tiaoxiuApi = {...DEFAULT_TIAXIU_CONFIG, headers: {...DEFAULT_TIAXIU_CONFIG.headers}};
        this.weatherApi = {...DEFAULT_WEATHER_CONFIG, headers: {...DEFAULT_WEATHER_CONFIG.headers}};

        // 调休缓存持久化
        this.tiaoxiuCache = {};
        // 天气缓存持久化
        this.weatherCache = {};
    }

}
