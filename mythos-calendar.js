/* Planesbound mythos calendar.
 * Game Day 1 is 1 July AD 33, the first morning of Umactilis.
 * Thirteen months, twenty eight days each. Umactilis is month 1.
 * July through June are months 2 through 13. June is month 13.
 * The days past 364 are the cross: Giant, and silent.
 * The year turns on 1 July. 17 December 2026 is Year 1994, December 2.
 * The owner phrase uses the game month and that game day:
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
  const CROSS = { domainId: "dreama", domainName: "Giant", silent: true };

  function parts(date) {
    const d = date instanceof Date ? date : new Date(date);
    return {
      y: d.getFullYear(),
      m: d.getMonth(),
      day: d.getDate(),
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
    const silent = offset >= 364;
    if (silent) {
      monthIndex = -1;
      day = offset - 363;
    } else {
      monthIndex = Math.floor(offset / MONTH_DAYS);
      day = (offset % MONTH_DAYS) + 1;
    }
    const month = silent ? null : MONTHS[monthIndex];
    const year = openYear - 33 + 1;
    const civil = CIVIL[p.m];
    const domainName = silent ? CROSS.domainName : month.domainName;
    const domainId = silent ? CROSS.domainId : month.id;
    return {
      era: ERA,
      year,
      monthIndex,
      monthId: silent ? "cross" : month.id,
      monthName: silent ? null : month.name,
      domainName,
      epithet: silent ? "The Cross" : month.epithet,
      day,
      silent,
      offset,
      civilMonth: civil,
      civilDay: p.day,
      phrase: silent ? "Year " + year + ", the cross" : "Year " + year + ", " + month.name + " " + day,
      domainId,
    };
  }

  const api = {
    ERA,
    MONTH_DAYS,
    MONTHS,
    CROSS,
    CIVIL,
    reckon,
  };

  root.PlanesboundMythosCalendar = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
