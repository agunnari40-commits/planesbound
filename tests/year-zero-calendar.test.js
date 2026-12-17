"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const Blitz = require("../blitz-calendar");
const Planes = require("../planesbound-calendar");
const Music = require("../domain-music");
const Mythos = require("../mythos-calendar");
const Vistas = require("../vistas-rules");
const Board = require("../calendar-board");
const Shift = require("../shift-systems");

const DOMAINS = [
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

function mythosDate(year, month, day) {
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(12, 0, 0, 0);
  return date;
}

function expectMonth(label, civil, year, monthName, day, domain) {
  const blitz = Blitz.toGameDate(civil);
  assert.equal(blitz.kind, "month", label + " blitz kind");
  assert.equal(blitz.year, year, label + " blitz year");
  assert.equal(blitz.monthName, monthName, label + " blitz month");
  assert.equal(blitz.day, day, label + " blitz day");
  assert.equal(blitz.domain, domain, label + " blitz domain");

  const planes = Planes.toGameDate(civil);
  assert.equal(planes.year, year, label + " planes year");
  assert.equal(planes.monthName, monthName, label + " planes month");
  assert.equal(planes.day, day, label + " planes day");
  assert.equal(planes.domain, domain, label + " planes domain");

  const music = Music.reckon(civil);
  assert.equal(music.year, year, label + " music year");
  assert.equal(music.monthName, monthName, label + " music month");
  assert.equal(music.day, day, label + " music day");
  assert.equal(music.domain, domain, label + " music domain");

  const myth = Mythos.reckon(mythosDate(civil.year, civil.month, civil.day));
  assert.equal(myth.year, year, label + " mythos year");
  assert.equal(myth.monthName, monthName, label + " mythos month");
  assert.equal(myth.day, day, label + " mythos day");
  assert.equal(myth.domainName, domain, label + " mythos domain");
  assert.equal(myth.silent, false, label + " mythos quiet");

  const vista = Vistas.epochFromGregorian(civil.year, civil.month, civil.day);
  assert.equal(vista.year, year, label + " vista year");
  assert.equal(vista.monthName, monthName, label + " vista month");
  assert.equal(vista.day, day, label + " vista day");
  assert.equal(vista.domain, domain, label + " vista domain");

  const board = Board.reckon(civil);
  assert.equal(board.year, year, label + " board year");
  assert.equal(board.monthName, monthName, label + " board month");
  assert.equal(board.day, day, label + " board day");
  assert.equal(Board.shownDomain({ monthIndex: board.month - 1 }), domain, label + " board domain");

  const shift = Shift.metronome(civil);
  assert.equal(shift.year, year, label + " shift year");
  assert.equal(shift.monthName, monthName, label + " shift month");
  assert.equal(shift.day, day, label + " shift day");
  assert.equal(shift.domain, domain, label + " shift domain");
  assert.equal(shift.choir, Shift.CHOIR[monthName], label + " shift choir");
}

function expectOutside(label, civil, year, kind) {
  const blitz = Blitz.toGameDate(civil);
  assert.equal(blitz.kind, kind, label + " blitz");
  assert.equal(blitz.year, year, label + " blitz year");
  assert.equal(blitz.domain, null, label + " blitz domain");

  const planes = Planes.toGameDate(civil);
  assert.equal(planes.kind, kind, label + " planes");
  assert.equal(planes.year, year, label + " planes year");
  assert.equal(planes.domain, null, label + " planes domain");

  const music = Music.reckon(civil);
  assert.equal(music.kind, kind, label + " music");
  assert.equal(music.year, year, label + " music year");
  assert.equal(music.domain, null, label + " music domain");

  const myth = Mythos.reckon(mythosDate(civil.year, civil.month, civil.day));
  assert.equal(myth.year, year, label + " mythos year");
  assert.equal(myth.domainName, null, label + " mythos domain");
  assert.equal(myth.silent, true, label + " mythos quiet");
  assert.equal(myth.monthId, kind === "leap" ? "leap" : "yearday", label + " mythos id");

  const vista = Vistas.epochFromGregorian(civil.year, civil.month, civil.day);
  assert.equal(vista.kind, kind, label + " vista");
  assert.equal(vista.year, year, label + " vista year");
  assert.equal(vista.domain, null, label + " vista domain");
  const quiet = Vistas.mix(Vistas.create("flame", { date: civil }));
  assert.equal(quiet.silence, true, label + " vista quiet");
  assert.equal(quiet.heartbeat, 0, label + " vista beat");

  const board = Board.reckon(civil);
  assert.equal(board.kind, kind, label + " board");
  assert.equal(board.year, year, label + " board year");

  const shift = Shift.metronome(civil);
  assert.equal(shift.year, year, label + " shift year");
  assert.equal(shift.domain, null, label + " shift domain");
  assert.equal(shift.choir, null, label + " shift choir");
  assert.equal(shift.monthName, kind === "leap" ? "Leap Day" : "Year Day", label + " shift name");
}

describe("locked Year 0 calendar", () => {
  it("keeps the thirteen domains on the thirteen month positions", () => {
    assert.deepEqual(Blitz.DOMAINS, DOMAINS);
    assert.deepEqual(Planes.DOMAINS, DOMAINS);
    assert.deepEqual(Board.DOMAIN_NAMES, DOMAINS);
    assert.equal(Shift.CHOIR.December, "positive");
    assert.equal(Shift.CHOIR.February, "ethereal");
    assert.notEqual(Shift.CHOIR.December, "dragon");
  });

  it("holds the owner spot checks", () => {
    expectMonth("17 Dec 2026", { year: 2026, month: 12, day: 17 }, 2026, "December", 2, "Elemental");
    expectMonth("29 Aug 1988", { year: 1988, month: 8, day: 29 }, 1988, "August", 4, "Fiend");
    expectMonth("6 Jul 2013", { year: 2013, month: 7, day: 6 }, 2013, "Umactilis", 6, "Custom");
    expectOutside("30 Jun 2027", { year: 2027, month: 6, day: 30 }, 2026, "reset");
    expectMonth("1 Jul 2027", { year: 2027, month: 7, day: 1 }, 2027, "Umactilis", 1, "Custom");
    expectOutside("29 Feb 2028", { year: 2028, month: 2, day: 29 }, 2027, "leap");
  });

  it("holds the month edges, including leap placement", () => {
    const edges = [
      [{ year: 2026, month: 7, day: 28 }, 2026, "Umactilis", 28, "Custom"],
      [{ year: 2026, month: 7, day: 29 }, 2026, "July", 1, "Archfey"],
      [{ year: 2026, month: 8, day: 25 }, 2026, "July", 28, "Archfey"],
      [{ year: 2026, month: 8, day: 26 }, 2026, "August", 1, "Fiend"],
      [{ year: 2026, month: 9, day: 22 }, 2026, "August", 28, "Fiend"],
      [{ year: 2026, month: 9, day: 23 }, 2026, "September", 1, "Celestial"],
      [{ year: 2026, month: 10, day: 20 }, 2026, "September", 28, "Celestial"],
      [{ year: 2026, month: 10, day: 21 }, 2026, "October", 1, "Undead"],
      [{ year: 2026, month: 11, day: 17 }, 2026, "October", 28, "Undead"],
      [{ year: 2026, month: 11, day: 18 }, 2026, "November", 1, "Aberration"],
      [{ year: 2026, month: 12, day: 15 }, 2026, "November", 28, "Aberration"],
      [{ year: 2026, month: 12, day: 16 }, 2026, "December", 1, "Elemental"],
      [{ year: 2027, month: 1, day: 12 }, 2026, "December", 28, "Elemental"],
      [{ year: 2027, month: 1, day: 13 }, 2026, "January", 1, "Construct"],
      [{ year: 2027, month: 2, day: 9 }, 2026, "January", 28, "Construct"],
      [{ year: 2027, month: 2, day: 10 }, 2026, "February", 1, "Dragon"],
      [{ year: 2027, month: 2, day: 28 }, 2026, "February", 19, "Dragon"],
      [{ year: 2027, month: 3, day: 1 }, 2026, "February", 20, "Dragon"],
      [{ year: 2028, month: 2, day: 28 }, 2027, "February", 19, "Dragon"],
      [{ year: 2028, month: 3, day: 1 }, 2027, "February", 20, "Dragon"],
      [{ year: 2027, month: 3, day: 9 }, 2026, "February", 28, "Dragon"],
      [{ year: 2027, month: 3, day: 10 }, 2026, "March", 1, "Giant"],
      [{ year: 2027, month: 4, day: 6 }, 2026, "March", 28, "Giant"],
      [{ year: 2027, month: 4, day: 7 }, 2026, "April", 1, "Monstrosity"],
      [{ year: 2027, month: 5, day: 4 }, 2026, "April", 28, "Monstrosity"],
      [{ year: 2027, month: 5, day: 5 }, 2026, "May", 1, "Outsider"],
      [{ year: 2027, month: 6, day: 1 }, 2026, "May", 28, "Outsider"],
      [{ year: 2027, month: 6, day: 2 }, 2026, "June", 1, "Alien"],
      [{ year: 2027, month: 6, day: 29 }, 2026, "June", 28, "Alien"],
    ];
    for (const [civil, year, monthName, day, domain] of edges) {
      expectMonth(civil.year + "-" + civil.month + "-" + civil.day, civil, year, monthName, day, domain);
    }
  });

  it("opens Year 0 on Umactilis 1 and does not send day 364 to a cross", () => {
    expectMonth("Year 0", { year: 0, month: 7, day: 1 }, 0, "Umactilis", 1, "Custom");
    const phrase = Blitz.formatGameDate(Blitz.toGameDate({ year: 2026, month: 12, day: 17 }));
    assert.equal(phrase, "Year 2026, December 2, Elemental");
    assert.equal(Blitz.formatGameDate(Blitz.toGameDate({ year: 2027, month: 6, day: 30 })), "Year Day, Year 2026");
    assert.equal(Blitz.formatGameDate(Blitz.toGameDate({ year: 2028, month: 2, day: 29 })), "Leap Day, Year 2027");
    const sources = [
      Blitz.formatGameDate(Blitz.toGameDate({ year: 2027, month: 6, day: 30 })),
      Mythos.reckon(mythosDate(2027, 6, 30)).phrase,
    ];
    for (const line of sources) assert.equal(/cross/i.test(line), false);
  });
});
