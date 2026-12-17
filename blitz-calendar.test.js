"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Cal = require("./blitz-calendar.js");

const g = (year, month, day) => ({ year, month, day });

describe("Blitz calendar skeleton", () => {
  it("has thirteen months of 28 days with Umactilis first and June last", () => {
    assert.equal(Cal.MONTHS.length, 13);
    assert.equal(Cal.DAYS_PER_MONTH, 28);
    assert.equal(Cal.MONTH_DAYS, 364);
    assert.equal(Cal.MONTHS[0], "Umactilis");
    assert.equal(Cal.MONTHS[1], "July");
    assert.equal(Cal.MONTHS[12], "June");
  });

  it("opens the year on July 1 as Umactilis 1, never on January 1", () => {
    const d = Cal.toGameDate(g(2026, 7, 1));
    assert.equal(d.kind, "month");
    assert.equal(d.monthName, "Umactilis");
    assert.equal(d.day, 1);
    assert.equal(d.year, 2026);
    const jan = Cal.toGameDate(g(2027, 1, 1));
    assert.notEqual(jan.dayOfYear, 1);
    assert.equal(jan.year, 2026);
  });

  it("makes June 30 the reset day that closes the old year", () => {
    const d = Cal.toGameDate(g(2027, 6, 30));
    assert.equal(d.kind, "reset");
    assert.equal(d.year, 2026);
    const last = Cal.toGameDate(g(2027, 6, 29));
    assert.equal(last.monthName, "June");
    assert.equal(last.day, 28);
  });

  it("keeps Feb 29 outside the months", () => {
    const leap = Cal.toGameDate(g(2028, 2, 29));
    assert.equal(leap.kind, "leap");
    assert.equal(leap.year, 2027);
    const before = Cal.toGameDate(g(2028, 2, 28));
    const after = Cal.toGameDate(g(2028, 3, 1));
    assert.equal(after.dayOfYear - before.dayOfYear, 1);
    assert.equal(Cal.toGameDate(g(2028, 6, 29)).day, 28);
    assert.equal(Cal.yearLength(2027), 366);
    assert.equal(Cal.yearLength(2026), 365);
  });

  it("lands Alex's birthday (Aug 29) on August 4 every game year", () => {
    for (let year = 1990; year <= 2060; year += 1) {
      const d = Cal.toGameDate(g(year, 8, 29));
      assert.equal(d.monthName, "August", `year ${year}`);
      assert.equal(d.day, 4, `year ${year}`);
    }
  });

  it("reads Dec 5, 2026 as November 18, year 2026", () => {
    const d = Cal.toGameDate(g(2026, 12, 5));
    assert.equal(d.monthName, "November");
    assert.equal(d.month, 6);
    assert.equal(d.day, 18);
    assert.equal(d.year, 2026);
    assert.equal(Cal.formatGameDate(d), "Year 2026, November 18, Aberration");
  });

  it("round trips every month day back to its Gregorian date", () => {
    for (const year of [2025, 2026, 2027, 2099, 2100]) {
      for (let m = 1; m <= 13; m += 1) {
        for (let day = 1; day <= 28; day += 1) {
          const back = Cal.toGameDate(Cal.toGregorian(year, m, day));
          assert.equal(back.kind, "month");
          assert.equal(back.year, year);
          assert.equal(back.month, m);
          assert.equal(back.day, day);
        }
      }
    }
  });

  it("reproduces the locked ledger: 739,800 days, 2,025 year days, 491 leap days", () => {
    const ledger = Cal.ledgerThrough(Cal.LEDGER.throughYear);
    assert.equal(ledger.spanDays, 739800);
    assert.equal(ledger.resetDays, 2025);
    assert.equal(ledger.leapDays, 491);
    assert.deepEqual(ledger, Cal.LEDGER);
  });
});
