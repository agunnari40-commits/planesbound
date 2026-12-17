"use strict";

/**
 * Blitz calendar reckoning (locked art-division spec, see docs/blitz-calendar-spec.md in the Project store).
 *
 * Thirteen months of 28 days. The year opens on Umactilis/Custom 1.
 * Year Day and Leap Day sit outside the months and have no domain.
 * A game year carries the civil year of the Umactilis 1 it opens on. Year 0 is the first.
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
  var DOMAINS = [
    "Custom",
    "Archfey",
    "Fiend",
    "Celestial",
    "Undead",
    "Aberration",
    "Elemental",
    "Construct",
    "Dragon",
    "Giant",
    "Monstrosity",
    "Outsider",
    "Alien",
  ];
  var MONTH_DAYS = DAYS_PER_MONTH * MONTHS.length;
  var DAY_MS = 86400000;

  var RESET = { month: 6, day: 30 };
  var LEAP = { month: 2, day: 29 };

  /** Locked ledger: Umactilis 1 of Year 0 through the last civil day of 2026. */
  var LEDGER = { throughYear: 2026, spanDays: 740165, resetDays: 2026, leapDays: 491 };

  var ANCHORS = [
    {
      id: "alex-birthday",
      label: "Alex\u2019s birthday",
      gregorian: { month: 8, day: 29 },
      game: { month: 3, day: 4 },
    },
  ];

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

  /** The game year a Gregorian date belongs to: years open on July 1. */
  function gameYearOf(year, month) {
    return month >= 7 ? year : year - 1;
  }

  /** Accepts a Date (read in local time) or { year, month, day }. */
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
    var year = gameYearOf(g.year, g.month);
    var base = { year: year, gregorian: g, domain: null };

    if (g.month === RESET.month && g.day === RESET.day) {
      return Object.assign(base, { kind: "reset", month: null, monthName: null, day: null, dayOfYear: null, domain: null });
    }
    if (g.month === LEAP.month && g.day === LEAP.day) {
      return Object.assign(base, { kind: "leap", month: null, monthName: null, day: null, dayOfYear: null, domain: null });
    }

    var offset = utcDays(g.year, g.month, g.day) - utcDays(year, 7, 1);
    if (isLeap(year + 1) && (g.month > 2 && g.month < 7)) offset -= 1;
    var month = Math.floor(offset / DAYS_PER_MONTH) + 1;
    var day = (offset % DAYS_PER_MONTH) + 1;
    return Object.assign(base, {
      kind: "month",
      month: month,
      monthName: MONTHS[month - 1],
      day: day,
      dayOfYear: offset + 1,
      domain: DOMAINS[month - 1],
    });
  }

  /** Gregorian date for a game month/day in a game year. */
  function toGregorian(gameYear, month, day) {
    var offset = (month - 1) * DAYS_PER_MONTH + (day - 1);
    var start = utcDays(gameYear, 7, 1);
    var leapAt = isLeap(gameYear + 1) ? utcDays(gameYear + 1, 2, 29) - start : Infinity;
    if (offset >= leapAt) offset += 1;
    return gregorianFromUtcDays(start + offset);
  }

  /** Days in a game year: 364 month days, the reset day, and Feb 29 when it falls inside. */
  function yearLength(gameYear) {
    return MONTH_DAYS + 1 + (isLeap(gameYear + 1) ? 1 : 0);
  }

  /** Counts from Umactilis 1 of Year 0 through the last civil day of a year, inclusive. */
  function ledgerThrough(gregorianYear) {
    var spanDays = utcDays(gregorianYear, 12, 31) - utcDays(0, 7, 1) + 1;
    var leapDays = 0;
    for (var y = 1; y <= gregorianYear; y += 1) if (isLeap(y)) leapDays += 1;
    return { throughYear: gregorianYear, spanDays: spanDays, resetDays: gregorianYear, leapDays: leapDays };
  }

  /** 0..1 position on the 364 day wheel; reset and leap days take the seam before Umactilis. */
  function wheelFraction(gameDate) {
    if (gameDate.kind !== "month") return 0;
    return (gameDate.dayOfYear - 1) / MONTH_DAYS;
  }

  function formatGameDate(gameDate) {
    if (gameDate.kind === "reset") return "Year Day, Year " + gameDate.year;
    if (gameDate.kind === "leap") return "Leap Day, Year " + gameDate.year;
    var domain = gameDate.domain ? ", " + gameDate.domain : "";
    return "Year " + gameDate.year + ", " + gameDate.monthName + " " + gameDate.day + domain;
  }

  function ordinalMonth(month) {
    var words = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen"];
    return "month " + words[month - 1];
  }

  var api = {
    DAYS_PER_MONTH: DAYS_PER_MONTH,
    MONTHS: MONTHS,
    DOMAINS: DOMAINS,
    MONTH_DAYS: MONTH_DAYS,
    RESET: RESET,
    LEAP: LEAP,
    LEDGER: LEDGER,
    ANCHORS: ANCHORS,
    isLeap: isLeap,
    toGameDate: toGameDate,
    toGregorian: toGregorian,
    yearLength: yearLength,
    ledgerThrough: ledgerThrough,
    wheelFraction: wheelFraction,
    formatGameDate: formatGameDate,
    ordinalMonth: ordinalMonth,
  };

  if (typeof module === "object" && module.exports) module.exports = api;
  var root = typeof globalThis !== "undefined" ? globalThis : window;
  root.PlanesboundBlitzCalendar = api;
})();
