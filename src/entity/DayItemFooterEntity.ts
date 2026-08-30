import {DateTime} from "luxon";
import {Solar} from "lunar-typescript";
import {AlmanacFieldKey} from "../base/enum";

/**
 * 万年历结构化数据：包含某天所有万年历字段的原始值
 *
 * 由 DayItemFooterEntity 计算，各字段的显示位置与字号由 displayLayout 决定。
 */
export interface AlmanacData {
    /** 农历日（如「初一」「廿九」） */
    [AlmanacFieldKey.LUNAR_DAY]: string;
    /** 农历月（如「八月」），不含「农」标 */
    [AlmanacFieldKey.LUNAR_MONTH]: string;
    /** 年干支（如「甲辰」），以春节为界 */
    [AlmanacFieldKey.GAN_ZHI]: string;
    /** 日干支（如「戊辰」） */
    [AlmanacFieldKey.GAN_ZHI_DAY]: string;
    /** 生肖（如「龙」） */
    [AlmanacFieldKey.ZODIAC]: string;
    /** 星座（如「处女」） */
    [AlmanacFieldKey.CONSTELLATION]: string;
    /** 节气（当日有节气时返回值，否则空字符串） */
    [AlmanacFieldKey.SOLAR_TERM]: string;
    /** 节日（当日有节日时返回值，否则空字符串） */
    [AlmanacFieldKey.FESTIVAL]: string;
    /** 是否为农历月初一（用于渲染层决定是否显示月份） */
    isMonthFirstDay: boolean;
}

/**
 * 万年历数据实体
 *
 * 用 lunar-typescript 本地计算指定日期的全部万年历字段。
 * 纯计算、零网络、零缓存。
 */
export class DayItemFooterEntity {

    /** 结构化万年历数据 */
    readonly almanac: AlmanacData;

    constructor(date: DateTime) {
        const solar = Solar.fromYmd(date.year, date.month, date.day);
        const lunar = solar.getLunar();

        // 节日：取第一个，超过 2 字截断
        const festivals = lunar.getFestivals();
        let festival = '';
        if (festivals.length > 0) {
            festival = festivals[0];
            if (festival.length >= 3) {
                festival = festival.substring(0, 2);
            }
        }

        // 节气：当日有节气才返回
        const solarTerm = lunar.getJieQi();

        // 农历月 & 日
        const lunarMonthChinese = lunar.getMonthInChinese();
        const lunarDay = lunar.getDayInChinese();
        const isMonthFirstDay = lunar.getDay() === 1;

        this.almanac = {
            [AlmanacFieldKey.LUNAR_DAY]: lunarDay,
            [AlmanacFieldKey.LUNAR_MONTH]: lunarMonthChinese + '月',
            [AlmanacFieldKey.GAN_ZHI]: lunar.getYearInGanZhi(),
            [AlmanacFieldKey.GAN_ZHI_DAY]: lunar.getDayInGanZhi(),
            [AlmanacFieldKey.ZODIAC]: lunar.getYearShengXiao(),
            [AlmanacFieldKey.CONSTELLATION]: solar.getXingZuo(),
            [AlmanacFieldKey.SOLAR_TERM]: solarTerm,
            [AlmanacFieldKey.FESTIVAL]: festival,
            isMonthFirstDay,
        };
    }
}
