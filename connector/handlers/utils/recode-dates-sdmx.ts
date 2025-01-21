// Based on
//  SDMX:
//   org.siemac.metamac.core.common.util.SdmxTimeUtils
//   org.siemac.metamac.core.common.constants.shared.SDMXCommonRegExpV2_1
//   org.siemac.metamac.core.common.constants.shared.XsdDataTypesRegExp

const START = "^";
const END = "$";
const GROUP_LEFT = "(";
const GROUP_RIGHT = ")";

// SDMX
const REPORTING_YEAR_PERIOD_INDICATOR = "A";
const REPORTING_SEMESTER_PERIOD_INDICATOR = "S";
const REPORTING_TRIMESTER_PERIOD_INDICATOR = "T";
const REPORTING_QUARTER_PERIOD_INDICATOR = "Q";
const REPORTING_MONTH_PERIOD_INDICATOR = "M";
const REPORTING_WEEK_PERIOD_INDICATOR = "W";
const REPORTING_DAY_PERIOD_INDICATOR = "D";

const REPORTING_YEAR = "(\\d{4})";
const REPORTING_YEAR_TYPE = REPORTING_YEAR + "-(" + REPORTING_YEAR_PERIOD_INDICATOR + ")(1).*";
const REPORTING_SEMESTER_TYPE = REPORTING_YEAR + "-(" + REPORTING_SEMESTER_PERIOD_INDICATOR + ")([1-2]).*";
const REPORTING_TRIMESTER_TYPE = REPORTING_YEAR + "-(" + REPORTING_TRIMESTER_PERIOD_INDICATOR + ")([1-3]).*";
const REPORTING_QUARTER_TYPE = REPORTING_YEAR + "-(" + REPORTING_QUARTER_PERIOD_INDICATOR + ")([1-4]).*";
const REPORTING_MONTH_TYPE = REPORTING_YEAR + "-(" + REPORTING_MONTH_PERIOD_INDICATOR + ")(0[1-9]|1[0-2]).*";
const REPORTING_WEEK_TYPE = REPORTING_YEAR + "-(" + REPORTING_WEEK_PERIOD_INDICATOR + ")(0[1-9]|[1-4][0-9]|5[0-3]).*";
const REPORTING_DAY_TYPE =
  REPORTING_YEAR + "-(" + REPORTING_DAY_PERIOD_INDICATOR + ")(0[0-9][1-9]|[1-2][0-9][0-9]|3[0-5][0-9]|36[0-6]).*";

const REPORTING_TIME_PERIOD_TYPE =
  GROUP_LEFT +
  REPORTING_YEAR_TYPE +
  GROUP_RIGHT +
  "|" +
  GROUP_LEFT +
  REPORTING_SEMESTER_TYPE +
  GROUP_RIGHT +
  "|" +
  GROUP_LEFT +
  REPORTING_TRIMESTER_TYPE +
  GROUP_RIGHT +
  "|" +
  GROUP_LEFT +
  REPORTING_QUARTER_TYPE +
  GROUP_RIGHT +
  "|" +
  GROUP_LEFT +
  REPORTING_MONTH_TYPE +
  GROUP_RIGHT +
  "|" +
  GROUP_LEFT +
  REPORTING_WEEK_TYPE +
  GROUP_RIGHT +
  "|" +
  GROUP_LEFT +
  REPORTING_DAY_TYPE +
  GROUP_RIGHT;
const PATTERN_REPORTING_TIME_PERIOD = START + REPORTING_TIME_PERIOD_TYPE + END;
const PATTERN_REPORTING_YEAR_TYPE = START + REPORTING_YEAR_TYPE + END;
const PATTERN_REPORTING_SEMESTER_TYPE = START + REPORTING_SEMESTER_TYPE + END;
const PATTERN_REPORTING_TRIMESTER_TYPE = START + REPORTING_TRIMESTER_TYPE + END;
const PATTERN_REPORTING_QUARTER_TYPE = START + REPORTING_QUARTER_TYPE + END;
const PATTERN_REPORTING_MONTH_TYPE = START + REPORTING_MONTH_TYPE + END;
const PATTERN_REPORTING_WEEK_TYPE = START + REPORTING_WEEK_TYPE + END;
const PATTERN_REPORTING_DAY_TYPE = START + REPORTING_DAY_TYPE + END;

const DATE_TIME =
  "(-?(?:[1-9][0-9]*)?[0-9]{4})-(1[0-2]|0[1-9])-(3[0-1]|0[1-9]|[1-2][0-9])" +
  "T(2[0-3]|[0-1][0-9]):([0-5][0-9]):([0-5][0-9])(\\.[0-9]+)?(Z|[+-](?:2[0-3]|[0-1][0-9]):[0-5][0-9])?";
const PATTERN_DATE_TIME = START + DATE_TIME + END;

const G_YEAR = "(-?\\d{4})(Z|[+|-]([0-1]\\d|2[0-4])\\:([0-5]\\d))?";
const G_YEAR_MONTH = "(-?\\d{4})-(1[0-2]{1}|0\\d{1})(Z|([+|-]([0-1]\\d|2[0-4])\\:([0-5]\\d)))?";
const DATE = "(-?\\d{4})-(1[0-2]|0[1-9])-(3[0-1]|0[1-9]|[1-2][0-9])(Z|[+-](?:2[0-3]|[0-1][0-9]):[0-5][0-9])?";
const GREGORIAN_TIME_PERIOD_TYPE =
  GROUP_LEFT +
  G_YEAR +
  GROUP_RIGHT +
  "|" +
  GROUP_LEFT +
  G_YEAR_MONTH +
  GROUP_RIGHT +
  "|" +
  GROUP_LEFT +
  DATE +
  GROUP_RIGHT;
const PATTERN_GREGORIAN_TIME_PERIOD_TYPE = START + GREGORIAN_TIME_PERIOD_TYPE + END;

const TIME_RANGE_TYPE_1 = ".+/P.*T(\\d+H)?(\\d+M)?(\\d+(.\\d+)?S)?";
const TIME_RANGE_TYPE_2 = ".+/P[^T]+";
const TIME_RANGE_TYPE =
  GROUP_LEFT + TIME_RANGE_TYPE_1 + GROUP_RIGHT + "|" + GROUP_LEFT + TIME_RANGE_TYPE_2 + GROUP_RIGHT;

const PATTERN_TIME_RANGE = START + TIME_RANGE_TYPE + END;

export function calculateDateSdmx(time: unknown): string | null {
  if (!time || typeof time !== "string") {
    return null;
  }
  if (isTimeRange(time)) {
    return calculateTimeRangePeriod(time);
  } else if (isReportingTimePeriod(time)) {
    return calculateReportingPeriod(time);
  } else if (isDateTime(time)) {
    return calculateDateTime(time);
  } else if (isGregorianTimePeriod(time)) {
    return calculateGregorianTimePeriod(time);
  }
  return null;
}

function isTimeRange(time: string): RegExpMatchArray | null {
  return time.match(new RegExp(PATTERN_TIME_RANGE));
}

function isReportingTimePeriod(time: string): RegExpMatchArray | null {
  return time.match(new RegExp(PATTERN_REPORTING_TIME_PERIOD));
}

function isDateTime(time: string): RegExpMatchArray | null {
  return time.match(new RegExp(PATTERN_DATE_TIME));
}

function isGregorianTimePeriod(time: string): RegExpMatchArray | null {
  return time.match(new RegExp(PATTERN_GREGORIAN_TIME_PERIOD_TYPE));
}

/**
 * TIME RANGE
 * 2013-07-24/P1M
 * 2013-07-24T13:21:52.519+01:00/P1M
 */
function calculateTimeRangePeriod(time) {
  const split = time.split("/");
  let date = split[0];
  if (date.indexOf("T") != -1) {
    date = date.split("T")[0];
  }
  date = date.split("-");
  return date[2] + "-" + date[1] + "-" + date[0];
}

/**
 * REPORTING TIME PERIOD
 * 2000-A1
 * 2000-S1
 * 2000-T3
 * 2000-Q4
 * 2000-M12
 * 2000-W52
 * 2000-D353
 */
function calculateReportingPeriod(time: string): string | null {
  const reportingYear = time.match(new RegExp(PATTERN_REPORTING_YEAR_TYPE));
  if (reportingYear) {
    return "01-01-" + reportingYear?.[1];
  }

  const reportingSemester = time.match(new RegExp(PATTERN_REPORTING_SEMESTER_TYPE));
  if (reportingSemester) {
    const year = reportingSemester[1];
    const month = (Number(reportingSemester[3]) - 1) * 6;
    return "01-" + (month + 1) + "-" + year;
  }

  const reportingTrimester = time.match(new RegExp(PATTERN_REPORTING_TRIMESTER_TYPE));
  if (reportingTrimester) {
    const year = reportingTrimester?.[1];
    const month = (Number(reportingTrimester[3]) - 1) * 4;
    return "01-" + (month + 1) + "-" + year;
  }

  const reportingQuarter = time.match(new RegExp(PATTERN_REPORTING_QUARTER_TYPE));
  if (reportingQuarter) {
    const year = reportingQuarter?.[1];
    const month = (Number(reportingQuarter[3]) - 1) * 3;
    return "01-" + (month + 1) + "-" + year;
  }

  const reportingMonth = time.match(new RegExp(PATTERN_REPORTING_MONTH_TYPE));
  if (reportingMonth) {
    const year = reportingMonth?.[1];
    const month = reportingMonth[3];
    return "01-" + month + "-" + year;
  }

  const reportingWeek = time.match(new RegExp(PATTERN_REPORTING_WEEK_TYPE));
  if (reportingWeek) {
    const year = Number(reportingWeek?.[1]);
    const day = (Number(reportingWeek[3]) - 1) * 7;
    const firstWeekDay = new Date(year, 0, day + 1);
    const firstMonday = firstWeekDay;

    if (firstWeekDay.getDay() <= 4) {
      // ISO year starts on Thursday
      firstMonday.setDate(firstWeekDay.getDate() - (firstWeekDay.getDay() - 1));
    } else {
      firstMonday.setDate(firstWeekDay.getDate() - (firstWeekDay.getDay() - 1) + 7);
    }

    return firstMonday.getDate() + "-" + (firstMonday.getMonth() + 1) + "-" + firstMonday.getFullYear();
  }

  const reportingDay = time.match(new RegExp(PATTERN_REPORTING_DAY_TYPE));
  if (reportingDay) {
    const year = Number(reportingDay[1]);
    const day = Number(reportingDay[3]);
    const date = new Date(year, 0, day);
    return date.getDate() + "-" + (date.getMonth() + 1) + "-" + year;
  }

  return null;
}

/**
 * DATETIME
 * 2013-07-24T13:21:52.519+01:00 > 2013-07-24 13:21:52.519
 * 2013-07-24 > 24-07-2013
 * https://help.tableau.com/current/api/webdataconnector/en-us/docs/wdc_ref_date_formats.html
 */
function calculateDateTime(maybeDatetime: string): string | null {
  if (maybeDatetime.indexOf("T") != -1) {
    const [date, time] = maybeDatetime.split("T");
    return date + " " + time.split("+")[0];
  }
  const date = maybeDatetime.split("-");
  return date[2] + "-" + date[1] + "-" + date[0];
}

/**
 * GREGORIAN TIME
 * 2000
 * 2000-01
 * 2000-01-31
 */
function calculateGregorianTimePeriod(time: string): string | null {
  const timeArray = time.split("-");
  switch (timeArray.length) {
    case 1:
      return "01-01-" + timeArray[0];
    case 2:
      return "01-" + timeArray[1] + "-" + timeArray[0];
    case 3:
      return timeArray[2] + "-" + timeArray[1] + "-" + timeArray[0];
    default:
      return null;
  }
}
