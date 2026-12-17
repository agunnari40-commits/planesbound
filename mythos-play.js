/* Handcrafted mythos play layer. The parchment HUD stays underneath.
 * Words sit on the world as light. Ani is the companion voice.
 * A second press during the peel is kept by the input buffer.
 */
(function () {
  const SAVE_KEY = "planesbound-mythos-v1";
  let active = false;
  let state = null;
  let view = null;
  let audio = null;
  let buf = null;
  let epoch = 0;
  let rootEl = null;
  let draft = [];
  let gears = [0, 0, 0];
  let slotNow = "";

  function core() {
    return window.PlanesboundMythosCore;
  }
  function domains() {
    return window.PlanesboundMythosDomains;
  }

  function ensureDom() {
    if (rootEl) return rootEl;
    const layer = document.getElementById("gameLayer");
    if (!layer) return null;
    rootEl = document.createElement("div");
    rootEl.className = "mythos-root";
    rootEl.hidden = true;
    rootEl.innerHTML =
      '<canvas id="mythosCanvas" aria-label="Mythos roads"></canvas>' +
      '<p class="mythos-kicker" id="mythosKicker"></p>' +
      '<p class="mythos-voice" id="mythosVoice" aria-live="polite"></p>' +
      '<button type="button" class="mythos-rise" id="mythosRise" hidden>Rise</button>' +
      '<button type="button" class="mythos-leave" id="mythosLeave">Leave</button>';
    layer.appendChild(rootEl);
    rootEl.addEventListener("pointerdown", onPointer);
    rootEl.querySelector("#mythosRise").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      act({ type: "ascend" });
    });
    rootEl.querySelector("#mythosLeave").addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      window.PlanesboundGame?.setPlayOpen?.(false);
      deactivate();
    });
    window.addEventListener("keydown", onKey);
    return rootEl;
  }

  function slotFor(s) {
    const row = domains().byId(s.domainId);
    if (s.domainId === "umactilis" && s.phase === "arrive" && s.form !== "quiet") return "womb";
    return row.soundSlot;
  }

  function questionLine(s) {
    if (s.domainId !== "vera" || s.phase !== "shifted") return "";
    const qs = domains().questionSet(s.calendar);
    const q = qs[Math.min(s.progress, qs.length - 1)];
    const bits = q.choices.map((c, i) => (i === 0 ? "Left" : i === 1 ? "Center" : "Far") + ", " + c);
    return q.prompt + " " + bits.join(". ") + ".";
  }

  function sync() {
    if (!rootEl || !state) return;
    rootEl.hidden = !active;
    rootEl.dataset.domain = state.domainId;
    rootEl.dataset.phase = state.phase;
    const row = domains().byId(state.domainId);
    const kicker = rootEl.querySelector("#mythosKicker");
    const voice = rootEl.querySelector("#mythosVoice");
    const rise = rootEl.querySelector("#mythosRise");
    if (kicker) {
      const who = row.guide ? row.guide.name : "Ani, on the lip";
      const domainLabel = state.calendar.silent ? "Giant" : row.canon || row.name;
      kicker.textContent = state.calendar.phrase + "  ·  " + domainLabel + "  ·  " + who;
    }
    if (voice) {
      const q = questionLine(state);
      const last = state.log[state.log.length - 1] || row.ani.arrive;
      const hint = state.hint ? " The room leans toward " + state.hint + "." : "";
      voice.textContent = (q || last) + hint;
    }
    if (rise) rise.hidden = state.phase !== "discovered";
    if (view) view.setState(state);
    const nextSlot = slotFor(state);
    if (audio && audio.followMute) audio.followMute();
    if (audio && nextSlot !== slotNow) {
      slotNow = nextSlot;
      audio.startSlot(nextSlot);
    }
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ domainId: state.domainId, phase: state.phase, ascended: state.ascended }));
    } catch (_) {
      /* private mode */
    }
  }

  function apply(action) {
    if (!state || !core()) return;
    core().step(state, action);
    if (action && (action.type === "travel" || action.type === "ascend" || action.type === "shift")) {
      draft = [];
      gears = [0, 0, 0];
    }
    sync();
  }

  function act(action) {
    const B = window.PlanesboundInputBuffer;
    if (!B) {
      apply(action);
      return;
    }
    if (!buf) buf = B.createBuffer();
    const pushed = B.push(buf, action);
    buf = pushed.buf;
    if (!pushed.run) return;
    apply(pushed.run);
    const stamp = epoch;
    window.setTimeout(() => {
      const Core = window.PlanesboundMythosCore;
      const live = Core && Core.bufferStillLive ? Core.bufferStillLive(active, stamp, epoch) : active && stamp === epoch;
      if (!live || !buf) return;
      const rel = B.release(buf);
      buf = rel.buf;
      if (rel.run) act(rel.run);
    }, 420);
  }

  function mountView() {
    if (view) {
      view.setState(state);
      view.resize();
      return;
    }
    if (!window.PlanesboundMythosScene) {
      window.requestAnimationFrame(mountView);
      return;
    }
    const canvas = document.getElementById("mythosCanvas");
    view = window.PlanesboundMythosScene.createView(canvas);
    view.setState(state);
    window.requestAnimationFrame(() => view && view.resize());
  }

  function begin(name) {
    const C = core();
    if (!C) return;
    active = true;
    state = C.fresh({ now: new Date() });
    state.traveler = name || "Traveler";
    draft = [];
    gears = [0, 0, 0];
    slotNow = "";
    ensureDom();
    if (rootEl) rootEl.hidden = false;
    try {
      window.PlanesboundAudio?.stopMusic?.(true);
    } catch (_) {
      /* voyage bed is optional */
    }
    if (!audio && window.PlanesboundMythosAudio) audio = window.PlanesboundMythosAudio.createAudio();
    window.PlanesboundGame?.setPlayOpen?.(true);
    const start = document.getElementById("gameStart");
    const shell = document.getElementById("gameShell");
    if (start) {
      start.hidden = true;
      start.dataset.open = "false";
    }
    if (shell) {
      shell.hidden = false;
      shell.dataset.open = "true";
    }
    mountView();
    sync();
    if (audio) {
      slotNow = slotFor(state);
      audio.startSlot(slotNow);
    }
  }

  function deactivate() {
    active = false;
    epoch += 1;
    buf = null;
    if (audio) audio.stop();
    slotNow = "";
    if (rootEl) rootEl.hidden = true;
  }

  function onPointer(e) {
    if (!active || !view || e.button != null && e.button !== 0) return;
    if (e.target && e.target.closest && e.target.closest("button")) return;
    const hit = view.pick(e.clientX, e.clientY);
    if (!hit) return;
    e.preventDefault();
    if (hit.type === "shift") {
      const spoken = hit.form === "quiet" ? domains().membraneAction(state) : null;
      act(spoken || { type: "shift", form: hit.form });
      return;
    }
    if (hit.type === "travel") {
      act({ type: "travel", domainId: hit.domainId });
      return;
    }
    if (hit.type === "choice") {
      act({ type: "discover", choice: hit.choice });
      return;
    }
    if (hit.type === "beat") {
      const phase = view.beatPhase();
      const wide = (state.pity || 0) >= 2 ? 0.18 : 0.1;
      const onBeat = phase < wide || phase > 1 - wide;
      const late = !onBeat && (phase < wide + 0.08 || phase > 1 - (wide + 0.08));
      act({ type: "beat", onBeat, late });
      return;
    }
    if (hit.type === "gear") {
      gears[hit.index] = domains().turnGear(hit.index, gears[hit.index]);
      const voice = rootEl.querySelector("#mythosVoice");
      if (voice) voice.textContent = "The wheels read " + gears.join(", ") + ". The axle will take them.";
      return;
    }
    if (hit.type === "axle") {
      act({ type: "discover", gears: gears.slice() });
      return;
    }
    if (hit.type === "token") {
      draft.push(hit.token);
      const sol = domains().solution(state.domainId, state);
      if (sol.kind === "seq" && draft.length >= sol.seq.length) {
        const body = { type: "discover" };
        body[sol.key] = draft.slice();
        draft = [];
        act(body);
      } else if (rootEl) {
        const voice = rootEl.querySelector("#mythosVoice");
        if (voice) voice.textContent = "Held: " + draft.join(", ");
      }
    }
  }

  function onKey(e) {
    if (!active) return;
    if (e.key === "q" || e.key === "Q") {
      e.preventDefault();
      const row = domains().byId(state.domainId);
      act({ type: "shift", form: row.form });
    } else if ((e.key === "r" || e.key === "R") && state.phase === "discovered") {
      e.preventDefault();
      act({ type: "ascend" });
    }
  }

  function onSubmit(ev) {
    const sel = document.getElementById("gameModeSelect");
    if (!sel || sel.value !== "handcrafted_mythos") return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    const name = (document.getElementById("gamePlayerName")?.value || "").trim();
    if (!name) {
      document.getElementById("gamePlayerName")?.focus();
      return;
    }
    begin(name);
  }

  function boot() {
    ensureDom();
    document.getElementById("gameStartForm")?.addEventListener("submit", onSubmit, true);
    window.PlanesboundMythosPlay = {
      isActive: () => active,
      deactivate,
      sync,
      start: begin,
      act,
      step: apply,
      getState: () => state,
      fps: () => (view && view.fps ? view.fps() : 0),
      firstFrameAt: () => (view && view.firstFrameAt ? view.firstFrameAt() : 0),
      followAudio() {
        if (!active || !audio || !audio.followMute) return;
        audio.followMute();
      },
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
