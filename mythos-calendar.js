/* Planesbound mythos calendar.
 * Game Day 1 is 1 July AD 33, the first morning of Umactilis.
 * Thirteen months, twenty eight days each. The days past 364 are Zero,
 * the silent extra breath of the cross (one day, or two when the civil
 * span includes a leap day).
 * The year turns on 1 July. 17 December 2026 is Year 1994, Vera 2.
 * The owner phrase uses the civil month and that game day:
 * "Year 1994, December 2".
 * The era counted by the keepers is 47600.
 */
(function (root) {
  "use strict";

  const ERA = 47600;
  const MONTH_DAYS = 28;
  const CIVIL = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const MONTHS = [
    { id: "umactilis", name: "Umactilis", epithet: "Womb Cipher" },
    { id: "solmaris", name: "Solmaris", epithet: "Unlit Sun" },
    { id: "thraen", name: "Thraen", epithet: "Thorns" },
    { id: "voynich", name: "Voynich", epithet: "The Unreadable" },
    { id: "astralis", name: "Astralis", epithet: "Sea Between" },
    { id: "khaos", name: "Khaos", epithet: "The Star" },
    { id: "vera", name: "Vera", epithet: "True Voice" },
    { id: "ixcore", name: "Ixcore", epithet: "Machine Heart" },
    { id: "myrthos", name: "Myrthos", epithet: "Found Memory" },
    { id: "dreama", name: "Dreama", epithet: "Sleep Walk" },
    { id: "hortus", name: "Hortus", epithet: "The Garden" },
    { id: "skelos", name: "Skelos", epithet: "The Skeleton" },
    { id: "zero", name: "Zero", epithet: "The Silence" },
  ];

  function parts(date) {
    const d = date instanceof Date ? date : new Date(date);
    return {
      y: d.getUTCFullYear(),
      m: d.getUTCMonth(),
      day: d.getUTCDate(),
    };
  }

  function reckon(date) {
    const p = parts(date || new Date());
    const openYear = p.m < 6 ? p.y - 1 : p.y;
    const start = Date.UTC(openYear, 6, 1);
    const now = Date.UTC(p.y, p.m, p.day);
    const offset = Math.round((now - start) / 86400000);
    let monthIndex;
    let day;
    if (offset >= 364) {
      monthIndex = 12;
      day = offset - 363;
    } else {
      monthIndex = Math.floor(offset / MONTH_DAYS);
      day = (offset % MONTH_DAYS) + 1;
    }
    const month = MONTHS[monthIndex];
    const year = openYear - 33 + 1;
    const civil = CIVIL[p.m];
    return {
      era: ERA,
      year,
      monthIndex,
      monthId: month.id,
      monthName: month.name,
      epithet: month.epithet,
      day,
      silent: offset >= 364,
      offset,
      civilMonth: civil,
      civilDay: p.day,
      phrase: "Year " + year + ", " + civil + " " + day,
      domainId: month.id === "zero" ? "umactilis" : month.id,
    };
  }

  const api = {
    ERA,
    MONTH_DAYS,
    MONTHS,
    CIVIL,
    reckon,
  };

  root.PlanesboundMythosCalendar = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
