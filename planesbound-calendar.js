"use strict";

/**
 * Planesbound reckoning.
 * Thirteen months of 28 days. The year opens on 1 July AD 33, the first day of Umactilis.
 * June 30 is the reset day. Feb 29 is the leap day. Both sit outside the months.
 * The displayed year is the count of openings since that July, so 17 Dec 2026 is Year 1994, December 2.
 */
(function () {
  var DAYS_PER_MONTH = 28;
  var MONTHS = [
    "Umactilis",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
  ];
  var MONTH_DAYS = DAYS_PER_MONTH * MONTHS.length;
  var DAY_MS = 86400000;
  var EPOCH_YEAR = 33;
  var RESET = { month: 6, day: 30 };
  var LEAP = { month: 2, day: 29 };

  function isLeap(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function utcDays(year, month, day) {
    var d = new Date(Date.UTC(2000, month - 1, day));
    d.setUTCFullYear(year);
    return Math.round(d.getTime() / DAY_MS);
  }

  function gregorianFromUtcDays(days) {
    var d = new Date(days * DAY_MS);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
  }

  function julyYearOf(year, month) {
    return month >= 7 ? year : year - 1;
  }

  function readGregorian(input) {
    if (input instanceof Date) {
      return { year: input.getFullYear(), month: input.getMonth() + 1, day: input.getDate() };
    }
    if (input && typeof input === "object") {
      return { year: Number(input.year), month: Number(input.month), day: Number(input.day) };
    }
    return readGregorian(new Date());
  }

  function toGameDate(input) {
    var g = readGregorian(input);
    var julyYear = julyYearOf(g.year, g.month);
    var year = julyYear - (EPOCH_YEAR - 1);
    var base = { year: year, julyYear: julyYear, gregorian: g, epoch: "1 July AD 33" };

    if (g.month === RESET.month && g.day === RESET.day) {
      return Object.assign(base, { kind: "reset", month: null, monthName: null, day: null, dayOfYear: null });
    }
    if (g.month === LEAP.month && g.day === LEAP.day) {
      return Object.assign(base, { kind: "leap", month: null, monthName: null, day: null, dayOfYear: null });
    }

    var offset = utcDays(g.year, g.month, g.day) - utcDays(julyYear, 7, 1);
    if (isLeap(julyYear + 1) && g.month > 2 && g.month < 7) offset -= 1;
    var month = Math.floor(offset / DAYS_PER_MONTH) + 1;
    var day = (offset % DAYS_PER_MONTH) + 1;
    return Object.assign(base, {
      kind: "month",
      month: month,
      monthName: MONTHS[month - 1],
      day: day,
      dayOfYear: offset + 1,
    });
  }

  function toGregorian(gameYear, month, day) {
    var julyYear = gameYear + (EPOCH_YEAR - 1);
    var offset = (month - 1) * DAYS_PER_MONTH + (day - 1);
    var start = utcDays(julyYear, 7, 1);
    var leapAt = isLeap(julyYear + 1) ? utcDays(julyYear + 1, 2, 29) - start : Infinity;
    if (offset >= leapAt) offset += 1;
    return gregorianFromUtcDays(start + offset);
  }

  var api = {
    DAYS_PER_MONTH: DAYS_PER_MONTH,
    MONTHS: MONTHS,
    MONTH_DAYS: MONTH_DAYS,
    EPOCH_YEAR: EPOCH_YEAR,
    RESET: RESET,
    LEAP: LEAP,
    isLeap: isLeap,
    toGameDate: toGameDate,
    toGregorian: toGregorian,
  };

  var root = typeof globalThis !== "undefined" ? globalThis : window;
  root.PlanesboundCalendar = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})();
