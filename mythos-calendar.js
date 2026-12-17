/* Planesbound mythos calendar.
 * Thirteen months, twenty eight days each. Umactilis is month 1.
 * July through June are months 2 through 13. June is month 13.
 * Year 0 begins on Umactilis 1. A game year takes the civil year of that opening.
 * Year Day and Leap Day sit outside the months, with no domain, and stay quiet.
 * 17 December 2026 is Year 2026, December 2, Elemental.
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
    { id: "umactilis", name: "Umactilis", domainName: "Custom", epithet: "Womb Cipher" },
    { id: "solmaris", name: "July", domainName: "Archfey", epithet: "Unlit Sun" },
    { id: "thraen", name: "August", domainName: "Fiend", epithet: "Thorns" },
    { id: "voynich", name: "September", domainName: "Celestial", epithet: "The Unreadable" },
    { id: "astralis", name: "October", domainName: "Undead", epithet: "Sea Between" },
    { id: "khaos", name: "November", domainName: "Aberration", epithet: "The Star" },
    { id: "vera", name: "December", domainName: "Elemental", epithet: "True Voice" },
    { id: "ixcore", name: "January", domainName: "Construct", epithet: "Machine Heart" },
    { id: "myrthos", name: "February", domainName: "Dragon", epithet: "Found Memory" },
    { id: "dreama", name: "March", domainName: "Giant", epithet: "Sleep Walk" },
    { id: "hortus", name: "April", domainName: "Monstrosity", epithet: "The Garden" },
    { id: "skelos", name: "May", domainName: "Outsider", epithet: "The Skeleton" },
    { id: "vyrn", name: "June", domainName: "Alien", epithet: "The Heart" },
  ];
  function isLeap(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function utcDays(year, month, day) {
    const d = new Date(Date.UTC(2000, month - 1, day));
    d.setUTCFullYear(year);
    return Math.round(d.getTime() / 86400000);
  }

  function parts(date) {
    const d = date instanceof Date ? date : new Date(date);
    return {
      y: d.getFullYear(),
      m: d.getMonth(),
      day: d.getDate(),
    };
  }

  function quietDay(year, kind, civil, civilDay) {
    const label = kind === "leap" ? "Leap Day" : "Year Day";
    return {
      era: ERA,
      year,
      monthIndex: -1,
      monthId: kind,
      monthName: null,
      domainName: null,
      epithet: null,
      day: null,
      silent: true,
      quiet: true,
      kind,
      offset: null,
      civilMonth: civil,
      civilDay,
      phrase: "Year " + year + ", " + label,
      domainId: null,
    };
  }

  function reckon(date) {
    const p = parts(date || new Date());
    const openYear = p.m < 6 ? p.y - 1 : p.y;
    const year = openYear;
    const civil = CIVIL[p.m];
    if (p.m === 5 && p.day === 30) return quietDay(year, "yearday", civil, p.day);
    if (p.m === 1 && p.day === 29) return quietDay(year, "leap", civil, p.day);
    let offset = utcDays(p.y, p.m + 1, p.day) - utcDays(openYear, 7, 1);
    if (isLeap(openYear + 1) && p.m > 1 && p.m < 6) offset -= 1;
    const monthIndex = Math.floor(offset / MONTH_DAYS);
    const day = (offset % MONTH_DAYS) + 1;
    const month = MONTHS[monthIndex];
    return {
      era: ERA,
      year,
      monthIndex,
      monthId: month.id,
      monthName: month.name,
      domainName: month.domainName,
      epithet: month.epithet,
      day,
      silent: false,
      quiet: false,
      kind: "month",
      offset,
      civilMonth: civil,
      civilDay: p.day,
      phrase: "Year " + year + ", " + month.name + " " + day + ", " + month.domainName,
      domainId: month.id,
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
