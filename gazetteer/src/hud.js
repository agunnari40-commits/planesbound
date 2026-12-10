import { VENT, facingFromYaw } from './combat.js';
import { ARCH, COPY, FIRE, PLACES, STAIR, VENTS, WHITE_ROOM } from './level.js';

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
  const ledger = q('#ledger');
  const map = q('#map');
  const ctx = map.getContext('2d');
  const sound = q('#sound');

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
    drawMap(state) {
      const { player, charted, wisps, yaw, complete } = state;
      ctx.clearRect(0, 0, MAP, MAP);
      ctx.save();
      ctx.beginPath();
      ctx.arc(180, 180, 168, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#e7dcc6';
      ctx.fillRect(0, 0, MAP, MAP);
      ctx.fillStyle = '#7f9088';
      ctx.beginPath();
      ctx.arc(180, 180, 150, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(36,28,22,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(180, 180, 132, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#8a3d28';
      ctx.font = '600 16px Palatino, Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('N', 180, 28);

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

