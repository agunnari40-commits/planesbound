"use strict";

(function () {
  const Cal = window.PlanesboundBlitzCalendar;
  const Art = window.PlanesboundBlitzArt;
  if (!Cal || !Art) return;

  const WALK_MS = 5200;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function readDate() {
    const raw = new URLSearchParams(location.search).get("date");
    const m = raw && /^(\d{1,4})-(\d{2})-(\d{2})$/.exec(raw);
    if (m) return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
    return new Date();
  }

  const gd = Cal.toGameDate(readDate());
  const $ = (id) => document.getElementById(id);

  function nextLeapYear(from) {
    let y = from;
    while (!Cal.isLeap(y)) y += 1;
    return y;
  }

  function paintPlaques() {
    if (gd.kind === "month") {
      $("todayMonth").textContent = gd.monthName;
      $("todayDay").textContent = String(gd.day);
      $("todayOrdinal").textContent = `${Cal.ordinalMonth(gd.month)} of thirteen`;
      $("todayDoy").textContent = `${gd.dayOfYear} of ${Cal.MONTH_DAYS}`;
      $("todayDomain").textContent = gd.domain;
      $("todayLine").textContent =
        `“The year opens on Umactilis/Custom 1. I have walked ${gd.dayOfYear} of ${Cal.MONTH_DAYS} month days.”`;
    } else if (gd.kind === "reset") {
      $("todayMonth").textContent = "Year Day";
      $("todayDay").textContent = "";
      $("todayOrdinal").textContent = "outside the months";
      $("todayDoy").textContent = "quiet";
      $("todayDomain").textContent = "none";
      $("todayLine").textContent = `“Year Day of Year ${gd.year}. No domain. The wheel holds quiet.”`;
    } else {
      $("todayMonth").textContent = "Leap Day";
      $("todayDay").textContent = "";
      $("todayOrdinal").textContent = "outside the months";
      $("todayDoy").textContent = "between February 19 and February 20";
      $("todayDomain").textContent = "none";
      $("todayLine").textContent = "“Leap Day sits outside the months. No domain. The wheel holds quiet.”";
    }
    $("todayYear").textContent = `Year ${gd.year}`;

    const L = Cal.LEDGER;
    $("ledgerYear").textContent = String(L.throughYear);
    $("ledgerSpan").textContent = L.spanDays.toLocaleString("en-US");
    $("ledgerReset").textContent = L.resetDays.toLocaleString("en-US");
    $("ledgerLeap").textContent = L.leapDays.toLocaleString("en-US");
  }

  function paintFolio() {
    const year = gd.year;
    const leapInYear = Cal.isLeap(year + 1);
    const anchor = Cal.ANCHORS[0];
    $("folioYear").textContent = String(year);
    $("folioSpan").textContent =
      `The year opens on Umactilis/Custom 1. ${Cal.yearLength(year)} days. Umactilis is month one.`;

    const list = $("months");
    list.replaceChildren();
    Cal.MONTHS.forEach((name, i) => {
      const month = i + 1;
      const li = document.createElement("li");
      li.className = "month";
      if (gd.kind === "month" && gd.month === month) li.dataset.current = "true";
      if (month === 1) li.dataset.first = "true";

      const head = document.createElement("header");
      head.innerHTML =
        `<span class="month-num">${["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII"][i]}</span>` +
        `<h3>${name}</h3>` +
        `<p>${Cal.DOMAINS[i]}</p>`;
      li.append(head);

      const grid = document.createElement("div");
      grid.className = "days";
      grid.setAttribute("role", "list");
      for (let day = 1; day <= Cal.DAYS_PER_MONTH; day += 1) {
        const cell = document.createElement("span");
        cell.className = "day";
        cell.setAttribute("role", "listitem");
        cell.textContent = String(day);
        const label = [`${name} ${day}`];
        if (gd.kind === "month") {
          const idx = (month - 1) * Cal.DAYS_PER_MONTH + day;
          if (idx < gd.dayOfYear) cell.dataset.past = "true";
          if (idx === gd.dayOfYear) {
            cell.dataset.today = "true";
            label.push("today");
          }
        }
        if (month === anchor.game.month && day === anchor.game.day) {
          cell.dataset.anchor = "true";
          cell.title = "Alex’s birthday · August 4";
          label.push("Alex’s birthday");
        }
        if (leapInYear && month === 9 && day === 19) {
          cell.dataset.leapAfter = "true";
          label.push("leap day follows, outside the months");
        }
        cell.setAttribute("aria-label", label.join(", "));
        grid.append(cell);
      }
      li.append(grid);
      if (month === 1) {
        const note = document.createElement("p");
        note.className = "month-note";
        note.textContent = "Month one. The year opens on Umactilis/Custom 1.";
        li.append(note);
      } else if (month === 3) {
        const note = document.createElement("p");
        note.className = "month-note";
        note.textContent = "August 4 · Alex’s birthday every year";
        li.append(note);
      } else if (month === 9 && leapInYear) {
        const note = document.createElement("p");
        note.className = "month-note";
        note.textContent = "Leap Day follows February 19. It sits outside the month.";
        li.append(note);
      }
      list.append(li);
    });

    const nextLeap = nextLeapYear(year + 1);
    const outside = $("outside");
    outside.innerHTML =
      `<article class="tablet tablet-reset"${gd.kind === "reset" ? ' data-today="true"' : ""}>` +
      `<span class="tablet-seal" aria-hidden="true"></span>` +
      `<div><h4>Year Day</h4>` +
      `<p>Year Day closes Year ${year}. It belongs to no month. The next morning is Umactilis/Custom 1.</p></div></article>` +
      `<article class="tablet tablet-leap"${gd.kind === "leap" ? ' data-today="true"' : ""}>` +
      `<span class="tablet-gem" aria-hidden="true"></span>` +
      `<div><h4>Leap Day</h4>` +
      (leapInYear
        ? `<p>Year ${year} carries Leap Day. It falls between February 19 and February 20 and sits outside the months. No domain.</p>`
        : `<p>Year ${year} has no Leap Day. The next falls in Year ${nextLeap - 1}, between February 19 and February 20, outside the months.</p>`) +
      `</div></article>`;
  }

  const canvas = $("calWheel");
  const ctx = canvas.getContext("2d");
  let size = 0;
  let dpr = 1;
  let started = performance.now();
  let raf = 0;

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    size = Math.max(260, Math.floor(Math.min(box.width, window.innerHeight * 0.8, 860)));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(size * dpr);
    canvas.height = Math.floor(size * dpr);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduced) draw(performance.now());
  }

  function draw(now) {
    const t = (now - started) / 1000;
    ctx.clearRect(0, 0, size, size);
    Art.drawAstrolabe(ctx, {
      cx: size / 2,
      cy: size / 2,
      r: size * 0.335,
      t,
      gameDate: gd,
      walk: reduced ? 1 : Math.min(1, (now - started) / WALK_MS),
      labels: "arc",
      centerText: true,
      reduced,
      wispSize: size * 0.13,
    });
  }

  function loop(now) {
    draw(now);
    raf = requestAnimationFrame(loop);
  }

  paintPlaques();
  paintFolio();
  const img = Art.loadWisp();
  img.addEventListener("load", () => reduced && draw(performance.now()));
  resize();
  new ResizeObserver(resize).observe(canvas.parentElement);
  if (document.fonts?.ready) document.fonts.ready.then(() => reduced && draw(performance.now()));
  if (!reduced) {
    started = performance.now();
    raf = requestAnimationFrame(loop);
  }
  window.PlanesboundReckoning = { gameDate: gd, stop: () => cancelAnimationFrame(raf) };
})();
