import { VENT, facingFromYaw } from './combat.js';
import { ARCH, COPY, FIRE, PATHS, PLACES, POOL, STAIR, VENTS, WHITE_ROOM, heightAt } from './level.js';
import { FLOORS, FURNISHINGS, LIGHTS, WALLS } from './room-style.js';

const MAP = 360;
const MAP_SPAN = 150;

export function createHud(root) {
  const q = (sel) => root.querySelector(sel);
  const title = q('#title');
  const ending = q('#ending');
  const hud = q('#hud');
  const caption = q('#caption');
  const letterbox = q('#letterbox');
  const fade = q('#fade');
  const objectiveTitle = q('#objective h2');
  const objectiveDetail = q('#objective .detail');
  const seals = [...q('#seals').children];
  const banner = q('#banner');
  const bannerKicker = q('#banner .kicker');
  const bannerName = q('#banner h2');
  const bannerLine = q('#banner p');
  const lesson = q('#lesson');
  const prompt = q('#prompt');
  const channel = q('#channel');
  const channelFill = q('#channel .fill');
  const channelLabel = q('#channel span');
  const vitalLabel = q('#vital-label');
  const healNote = q('#heal-note');
  const pips = q('#pips');
  const pipNodes = [];
  for (let i = 0; i < 5; i += 1) {
    const pip = document.createElement('i');
    pips.appendChild(pip);
    pipNodes.push(pip);
  }
  const center = q('#center-note');
  const journal = q('#journal');
  const journalList = q('#journal ol');
  const furnish = q('#furnish');
  const furnishOpen = q('#furnish-open');
  const furnishReset = q('#furnish-reset');
  const furnishClose = q('#furnish-close');
  const skins = q('#skins');
  const skinsOpen = q('#skins-open');
  const skinsClose = q('#skins-close');
  const skinsPrev = q('#skins-prev');
  const skinsNext = q('#skins-next');
  const skinsList = q('#skins-list');
  const skinsName = q('#skins-name');
  const skinsNote = q('#skins-note');
  const skinsCount = q('#skins-count');
  const furnishGroups = {
    wall: { host: furnish.querySelector('[data-kind="wall"]'), items: WALLS },
    floor: { host: furnish.querySelector('[data-kind="floor"]'), items: FLOORS },
    furnish: { host: furnish.querySelector('[data-kind="furnish"]'), items: FURNISHINGS },
    light: { host: furnish.querySelector('[data-kind="light"]'), items: LIGHTS },
  };
  const ledger = q('#ledger');
  const map = q('#map');
  const ctx = map.getContext('2d');
  const sound = q('#sound');
  const plate = bakeChart();

  function showBanner(kicker, name, line) {
    banner.hidden = false;
    banner.classList.remove('show');
    bannerKicker.textContent = kicker;
    bannerName.textContent = name;
    bannerLine.textContent = line;
    requestAnimationFrame(() => banner.classList.add('show'));
  }

  return {
    setPhase(phase) {
      title.hidden = phase !== 'title';
      hud.hidden = phase === 'title' || phase === 'ending';
      ending.hidden = phase !== 'ending';
      caption.hidden = phase !== 'intro';
      letterbox.classList.toggle('on', phase === 'intro' || phase === 'ending');
      if (phase !== 'ending') ending.classList.remove('ready');
      if (phase !== 'play') {
        furnish.hidden = true;
        furnishOpen.hidden = true;
        skins.hidden = true;
        skinsOpen.hidden = true;
      }
    },
    setFade(on) {
      fade.classList.toggle('on', on);
    },
    setEndingReady(on) {
      ending.classList.toggle('ready', on);
    },
    setCaption(text) {
      caption.textContent = text;
    },
    setObjective(titleText, detail) {
      objectiveTitle.textContent = titleText;
      objectiveDetail.textContent = detail;
    },
    setSeals(charted) {
      for (const seal of seals) seal.classList.toggle('done', charted.has(seal.dataset.id));
    },
    showBanner,
    hideBanner() {
      banner.classList.remove('show');
    },
    setLesson(text) {
      lesson.hidden = !text;
      lesson.textContent = text || '';
    },
    setPrompt(text) {
      prompt.hidden = !text;
      prompt.textContent = text || '';
    },
    setChannel(visible, ratio, label) {
      channel.hidden = !visible;
      channelFill.style.transform = `scaleX(${Math.max(0, Math.min(1, ratio))})`;
      channelLabel.textContent = label;
    },
    setHealth(current, label, healing) {
      vitalLabel.textContent = label;
      pipNodes.forEach((pip, index) => {
        pip.classList.toggle('on', index < current);
      });
      healNote.hidden = !healing;
      healNote.textContent = healing ? COPY.healLabel : '';
    },
    setVignette(amount) {
      q('#vignette').style.opacity = String(amount);
    },
    setCenter(text) {
      center.hidden = !text;
      center.textContent = text || '';
    },
    setJournal(open, entries) {
      journal.hidden = !open;
      journalList.replaceChildren();
      if (!entries.length) {
        const empty = document.createElement('li');
        empty.textContent = 'No places entered yet.';
        journalList.appendChild(empty);
        return;
      }
      for (const entry of entries) {
        const item = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = entry.name;
        item.append(name, ` — ${entry.epithet}`);
        journalList.appendChild(item);
      }
    },
    setLedger(entries) {
      ledger.replaceChildren();
      for (const entry of entries) {
        const item = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = entry.name;
        const line = document.createElement('span');
        line.textContent = entry.epithet;
        item.append(name, line);
        ledger.appendChild(item);
      }
    },
    setSound(muted) {
      sound.hidden = !muted;
    },
    setFurnishButton(visible) {
      furnishOpen.hidden = !visible;
    },
    setFurnish(open, style) {
      furnish.hidden = !open;
      if (!open || !style) return;
      for (const [kind, group] of Object.entries(furnishGroups)) {
        if (!group.host.childElementCount) {
          for (const item of group.items) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.kind = kind;
            button.dataset.id = item.id;
            if (item.swatch) {
              const swatch = document.createElement('i');
              swatch.className = 'furnish-swatch';
              swatch.style.background = item.swatch;
              button.append(swatch);
            }
            button.append(item.name);
            if (item.note) button.title = item.note;
            group.host.appendChild(button);
          }
        }
        for (const button of group.host.children) {
          button.setAttribute('aria-pressed', button.dataset.id === style[kind] ? 'true' : 'false');
        }
      }
    },
    setSkinsButton(visible) {
      skinsOpen.hidden = !visible;
    },
    setSkins(open, catalog, currentId) {
      skins.hidden = !open;
      if (!open || !catalog) return;
      const current = catalog.find((item) => item.id === currentId) || catalog[0];
      skinsName.textContent = current.name;
      skinsNote.textContent = current.unlockableLater
        ? `${current.note} Marked for a later unlock.`
        : current.note;
      skinsCount.textContent = `${catalog.findIndex((item) => item.id === current.id) + 1} of ${catalog.length}`;
      if (!skinsList.childElementCount) {
        for (const item of catalog) {
          const button = document.createElement('button');
          button.type = 'button';
          button.dataset.id = item.id;
          button.textContent = item.name;
          skinsList.appendChild(button);
        }
      }
      for (const button of skinsList.children) {
        button.setAttribute('aria-pressed', button.dataset.id === current.id ? 'true' : 'false');
      }
    },
    bindSkins({ onOpen, onClose, onPrev, onNext, onPick }) {
      skinsOpen.addEventListener('click', onOpen);
      skinsClose.addEventListener('click', onClose);
      skinsPrev.addEventListener('click', onPrev);
      skinsNext.addEventListener('click', onNext);
      skinsList.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-id]');
        if (!button) return;
        onPick(button.dataset.id);
      });
    },
    bindFurnish({ onOpen, onClose, onReset, onPick }) {
      furnishOpen.addEventListener('click', onOpen);
      furnishClose.addEventListener('click', onClose);
      furnishReset.addEventListener('click', onReset);
      furnish.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-kind]');
        if (!button) return;
        onPick(button.dataset.kind, button.dataset.id);
      });
    },
    drawMap(state) {
      const { player, charted, wisps, yaw, complete } = state;
      ctx.clearRect(0, 0, MAP, MAP);
      ctx.save();
      ctx.beginPath();
      ctx.arc(180, 180, 168, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(plate, 0, 0);
      ctx.strokeStyle = 'rgba(92, 64, 36, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(180, 180, 158, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#8a3d28';
      ctx.font = '600 15px Palatino, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('N', 180, 26);
      ctx.beginPath();
      ctx.moveTo(180, 30);
      ctx.lineTo(174, 40);
      ctx.lineTo(186, 40);
      ctx.closePath();
      ctx.fill();

      for (const vent of VENTS) {
        ctx.beginPath();
        ctx.strokeStyle = '#c4552a';
        ctx.lineWidth = 2;
        ctx.arc(mx(vent.x), my(vent.z), (VENT.radius * 320) / MAP_SPAN, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#1f6d62';
      for (const wisp of wisps) {
        if (wisp.dead) continue;
        ctx.beginPath();
        ctx.arc(mx(wisp.x), my(wisp.z), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const place of PLACES) {
        const on = charted.has(place.id);
        ctx.save();
        ctx.translate(mx(place.x), my(place.z));
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = on ? hex(place.tint) : 'transparent';
        ctx.strokeStyle = hex(place.tint);
        ctx.lineWidth = 3;
        ctx.strokeRect(-7, -7, 14, 14);
        if (on) ctx.fillRect(-7, -7, 14, 14);
        ctx.restore();
      }
      ctx.strokeStyle = complete ? '#c4552a' : '#241c16';
      ctx.lineWidth = complete ? 4 : 2;
      ctx.strokeRect(mx(ARCH.x) - 7, my(ARCH.z) - 3, 14, 8);

      const roomX = mx(WHITE_ROOM.x - WHITE_ROOM.halfX);
      const roomZ = my(WHITE_ROOM.z - WHITE_ROOM.halfZ);
      const roomW = mx(WHITE_ROOM.x + WHITE_ROOM.halfX) - roomX;
      const roomH = my(WHITE_ROOM.z + WHITE_ROOM.halfZ) - roomZ;
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = '#241c16';
      ctx.lineWidth = 2;
      ctx.fillRect(roomX, roomZ, roomW, roomH);
      ctx.strokeRect(roomX, roomZ, roomW, roomH);
      ctx.beginPath();
      ctx.moveTo(mx(STAIR.x), my(STAIR.zTop));
      ctx.lineTo(mx(STAIR.x), my(STAIR.zBottom));
      ctx.stroke();

      ctx.fillStyle = '#c4552a';
      ctx.beginPath();
      ctx.arc(mx(FIRE.x), my(FIRE.z), 3.5, 0, Math.PI * 2);
      ctx.fill();

      const face = facingFromYaw(yaw);
      ctx.save();
      ctx.translate(mx(player.x), my(player.z));
      ctx.rotate(Math.atan2(face.z, face.x));
      ctx.fillStyle = '#241c16';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-7, 5);
      ctx.lineTo(-7, -5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();
    },
  };
}

function mx(x) {
  return 180 + (x * 320) / MAP_SPAN;
}

function my(z) {
  return 180 + (z * 320) / MAP_SPAN;
}

function hex(value) {
  return `#${value.toString(16).padStart(6, '0')}`;
}

function bakeChart() {
  const plate = document.createElement('canvas');
  plate.width = MAP;
  plate.height = MAP;
  const g = plate.getContext('2d');
  g.fillStyle = '#efe2cc';
  g.fillRect(0, 0, MAP, MAP);
  const step = 3;
  for (let py = 0; py < MAP; py += step) {
    for (let px = 0; px < MAP; px += step) {
      const x = ((px - 180) * MAP_SPAN) / 320;
      const z = ((py - 180) * MAP_SPAN) / 320;
      const h = heightAt(x, z);
      let color = '#d7c4a4';
      if (h < -0.2) color = '#3e6670';
      else if (h < 0.35) color = '#8d7b66';
      else if (h > 2.4) color = '#ece3d2';
      else if ((px + py) % 9 === 0) color = '#cbb892';
      g.fillStyle = color;
      g.fillRect(px, py, step, step);
    }
  }
  g.strokeStyle = 'rgba(90, 70, 48, 0.45)';
  g.lineWidth = 3;
  g.lineCap = 'round';
  for (const path of PATHS) {
    g.beginPath();
    g.moveTo(mx(path.a.x), my(path.a.z));
    g.lineTo(mx(path.b.x), my(path.b.z));
    g.stroke();
  }
  g.fillStyle = '#1d4c56';
  g.beginPath();
  g.arc(mx(POOL.x), my(POOL.z), (POOL.radius * 320) / MAP_SPAN, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(36, 28, 22, 0.2)';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(180, 180, 132, 0, Math.PI * 2);
  g.stroke();
  return plate;
}

