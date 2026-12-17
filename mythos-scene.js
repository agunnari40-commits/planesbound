import * as THREE from "three";

const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function mat(color, emissive, intensity, rough) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: emissive || color,
    emissiveIntensity: intensity == null ? 0.35 : intensity,
    roughness: rough == null ? 0.78 : rough,
    metalness: 0.06,
    flatShading: true,
  });
}

function basic(color, opacity) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity: opacity == null ? 1 : opacity,
    depthWrite: opacity == null || opacity > 0.9,
  });
}

function tag(mesh, hit, hits) {
  mesh.userData.hit = hit;
  hits.push(mesh);
  return mesh;
}

function starOfChaos(scale, material) {
  const g = new THREE.Group();
  for (let i = 0; i < 8; i += 1) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06 * scale, 1.15 * scale, 0.06 * scale), material);
    arm.position.y = 0.55 * scale;
    const pivot = new THREE.Group();
    pivot.rotation.z = (i * Math.PI) / 4;
    pivot.add(arm);
    g.add(pivot);
  }
  return g;
}

function wispMesh(form) {
  const g = new THREE.Group();
  const glow = mat("#f6e2a8", "#ffd27a", 1.4, 0.4);
  if (form === "quiet") {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat("#d9d3c6", "#eee6d8", 0.25)));
  } else if (form === "touch") {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), glow));
    for (let i = 0; i < 6; i += 1) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 0.04), glow);
      f.position.set(Math.cos((i / 6) * Math.PI * 2) * 0.2, 0, Math.sin((i / 6) * Math.PI * 2) * 0.2);
      g.add(f);
    }
  } else if (form === "thorn") {
    g.add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 6), mat("#b7d6b0", "#d7f2c8", 0.8)));
  } else if (form === "ear") {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8), glow);
    e.scale.set(1.5, 0.45, 0.7);
    g.add(e);
  } else if (form === "anchor") {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), mat("#d5e6f5", "#9ec4e8", 0.7)));
  } else if (form === "star") {
    g.add(starOfChaos(0.45, glow));
  } else if (form === "mirror") {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glow);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat("#f6e7b2", "#fff", 0.9));
    b.position.x = 0.38;
    g.add(a, b);
  } else if (form === "gear") {
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 6, 10), mat("#e0a15a", "#ffb089", 0.8)));
  } else if (form === "memory") {
    for (let i = 0; i < 4; i += 1) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - i * 0.03, 0.22 - i * 0.03, 0.05, 8), mat("#f0d0c8", "#fff", 0.5));
      d.position.y = i * 0.08;
      g.add(d);
    }
  } else if (form === "dream") {
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), basic("#f7e1a8", 0.35)));
  } else if (form === "root") {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.9, 6), mat("#d7f2c8", "#9d8", 0.6));
    c.rotation.x = Math.PI;
    g.add(c);
  } else if (form === "bone") {
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 6), mat("#f4efe6", "#fff", 0.4)));
  } else if (form === "scale") {
    for (let i = 0; i < 5; i += 1) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.22), mat("#ffb089", "#c45a2c", 0.9));
      s.position.set(0, i * 0.06, i * 0.05);
      s.rotation.y = i * 0.4;
      g.add(s);
    }
  } else {
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), glow));
  }
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 6), basic("#fff6e6", 0.4));
  shell.name = "shell";
  g.add(shell);
  return g;
}

function buildUmactilis(state, hits) {
  const g = new THREE.Group();
  const stone = mat("#d9d3c6", "#eee6d8", 0.15, 0.9);
  const roadX = new THREE.Mesh(new THREE.BoxGeometry(28, 0.18, 2.4), stone);
  const roadZ = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 28), stone);
  g.add(roadX, roadZ);
  const ring = new THREE.Group();
  const order = window.PlanesboundMythosDomains.ORDER;
  order.forEach((id, i) => {
    const awake = state.calendar.domainId === id || (id === "umactilis" && state.calendar.silent);
    const stoneM = mat(awake ? "#f6e7b2" : "#8a93a3", awake ? "#ffd27a" : "#222", awake ? 1.3 : 0.05);
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(awake ? 0.38 : 0.26, 0), stoneM);
    const a = (i / order.length) * Math.PI * 2;
    s.position.set(Math.cos(a) * 4.2, 1.4, Math.sin(a) * 4.2);
    tag(s, { type: "travel", domainId: id }, hits);
    ring.add(s);
  });
  g.add(ring);
  const membrane = new THREE.Mesh(new THREE.SphereGeometry(3.2, 18, 12), basic("#f7f1e4", 0.22));
  membrane.name = "membrane";
  tag(membrane, { type: "shift", form: "quiet" }, hits);
  g.add(membrane);
  const truth = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), mat("#f6e7b2", "#fff6e0", 1.4));
  truth.position.set(0, 1.15, -1.4);
  truth.visible = false;
  tag(truth, { type: "truth" }, hits);
  g.add(truth);
  g.add(starOfChaos(1.2, mat("#8a93a3", "#d9d3c6", 0.2)));
  let peelAt = null;
  return {
    group: g,
    update(t, s) {
      const peeled = s.form === "quiet" || s.phase !== "arrive";
      if (!peeled) {
        peelAt = null;
        membrane.visible = true;
        membrane.scale.setScalar(1);
        membrane.material.opacity = 0.28;
        truth.visible = false;
      } else {
        if (peelAt == null) peelAt = t;
        const k = Math.min(1, (t - peelAt) / 0.8);
        membrane.scale.setScalar(1 + k * 0.45);
        membrane.material.opacity = 0.28 * (1 - k);
        membrane.visible = k < 1;
        truth.visible = k >= 1 && s.phase !== "discovered" && s.phase !== "ascended";
      }
      ring.rotation.y = REDUCED ? 0 : t * 0.05;
    },
    place(camera, t, s) {
      const peeled = s.form === "quiet" || s.phase !== "arrive";
      const rise = s.phase === "ascended" ? 3.5 : 0;
      camera.position.set(0.2, 1.55 + rise, peeled ? 7.5 : 5.2);
      camera.lookAt(0, 1.2 + rise * 0.2, peeled ? -6 : 0);
    },
  };
}

function buildSolmaris(state, hits) {
  const g = new THREE.Group();
  const towns = ["kettlecross", "saltwick", "lowbraid", "tallowmoor", "fenspire", "drumrest", "haskeep", "owlgate", "brindle_ford", "coldharrow"];
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), mat("#140e09", "#1a0e08", 0.05));
  g.add(sun);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(9, 24), mat("#1a120c", "#3a2414", 0.15));
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -1.2;
  g.add(sea);
  const reliefs = [];
  towns.forEach((id, i) => {
    const a = (i / towns.length) * Math.PI * 2;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45 + (i % 3) * 0.25, 0.35), mat("#3a2414", "#e7b15a", 0.15));
    box.position.set(Math.cos(a) * 6.2, -0.4, Math.sin(a) * 6.2);
    box.lookAt(0, -0.4, 0);
    tag(box, { type: "token", token: id }, hits);
    reliefs.push(box);
    g.add(box);
  });
  const vestra = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 6), mat("#e7b15a", "#ffd27a", 1.5));
  vestra.position.set(2.2, 0.2, 1.4);
  vestra.rotation.x = Math.PI;
  g.add(vestra);
  return {
    group: g,
    update(t) {
      sun.rotation.y = t * 0.15;
      const melody = ["coldharrow", "kettlecross", "owlgate", "drumrest"];
      reliefs.forEach((box) => {
        const rank = melody.indexOf(box.userData.hit.token);
        const speed = rank >= 0 ? 0.4 + rank * 0.45 : 2.6;
        box.material.emissiveIntensity = 0.15 + Math.abs(Math.sin(t * speed)) * 0.9;
      });
      vestra.position.y = 0.15 + Math.sin(t * 2) * 0.05;
    },
    place(camera, t, s) {
      const rise = s.phase === "ascended" ? 4 : 0;
      camera.position.set(3.2, 1.1 + rise, 4.4);
      camera.lookAt(0, rise * 0.3, 0);
    },
  };
}

function buildThraen(hits) {
  const g = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(10, 18), mat("#102016", "#0c1610", 0.1));
  ground.rotation.x = -Math.PI / 2;
  g.add(ground);
  for (let i = 0; i < 18; i += 1) {
    const thorn = new THREE.Mesh(new THREE.ConeGeometry(0.18 + (i % 3) * 0.08, 2.4 + (i % 4), 5), mat("#1d3a28", "#b7d6b0", 0.25));
    const a = (i / 18) * Math.PI * 2;
    thorn.position.set(Math.cos(a) * (2 + (i % 5)), 3.2, Math.sin(a) * (2 + (i % 5)));
    thorn.rotation.x = Math.PI;
    g.add(thorn);
  }
  ["red", "second", "rain"].forEach((id, i) => {
    const gate = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.08, 6, 8), mat("#b7d6b0", "#d7f2c8", 0.5 + i * 0.2));
    gate.position.set(-2.2 + i * 2.2, 1.1, -1.5);
    tag(gate, { type: "token", token: id }, hits);
    g.add(gate);
  });
  return {
    group: g,
    update(t) {
      g.rotation.y = Math.sin(t * 0.1) * 0.04;
    },
    place(camera, t, s) {
      const rise = s.phase === "ascended" ? 5 : 0;
      camera.position.set(0.4, 0.7 + rise, 5.5);
      camera.lookAt(0, 3.4, -1);
    },
  };
}

function glyphTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#2a1c12";
  x.fillRect(0, 0, 128, 256);
  x.strokeStyle = "#e6d2a4";
  x.lineWidth = 2;
  for (let i = 0; i < 18; i += 1) {
    x.beginPath();
    x.moveTo(20 + (i * 13) % 80, 20 + i * 12);
    x.bezierCurveTo(40, 30 + i * 9, 90, 10 + i * 11, 100, 40 + i * 10);
    x.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function buildVoynich(hits) {
  const g = new THREE.Group();
  const tex = glyphTexture();
  const slabMat = new THREE.MeshStandardMaterial({ map: tex, color: "#e6d2a4", roughness: 0.85, flatShading: true });
  for (let i = 0; i < 5; i += 1) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 0.12), slabMat);
    slab.position.set(-3 + i * 1.5, 1.2, -2.2 - (i % 2));
    slab.rotation.y = (i - 2) * 0.18;
    g.add(slab);
  }
  [3, 5, 2].forEach((n, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45 + n * 0.08, 0.05, 6, 14), mat("#e6d2a4", "#fff1cf", 0.4));
    ring.position.set(-1.4 + i * 1.4, 1.3, 1.2);
    ring.rotation.x = Math.PI / 2;
    tag(ring, { type: "token", token: n }, hits);
    ring.userData.spin = 0.4 + n * 0.25;
    g.add(ring);
  });
  return {
    group: g,
    update(t) {
      g.children.forEach((ch) => {
        if (ch.userData.spin) ch.rotation.z = t * ch.userData.spin;
      });
    },
    place(camera, t, s) {
      camera.position.set(0.2, 1.5 + (s.phase === "ascended" ? 2.4 : 0), 4.2);
      camera.lookAt(0, 1.3, -0.4);
    },
  };
}

function buildAstralis(hits) {
  const g = new THREE.Group();
  const bits = [
    ["umactilis", "#e6e1d6"],
    ["solmaris", "#e7b15a"],
    ["thraen", "#b7d6b0"],
    ["voynich", "#e6d2a4"],
    ["astralis", "#d5e6f5"],
  ];
  const pieces = [];
  bits.forEach((b, i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), mat(b[1], b[1], 0.7));
    m.userData.base = new THREE.Vector3(-2 + i * 1.1, 0.4 + (i % 2), -1 + i * 0.2);
    tag(m, { type: "token", token: b[0] }, hits);
    pieces.push(m);
    g.add(m);
  });
  const stars = new THREE.BufferGeometry();
  const pos = new Float32Array(180 * 3);
  for (let i = 0; i < pos.length; i += 1) pos[i] = (Math.random() - 0.5) * 40;
  stars.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.add(new THREE.Points(stars, new THREE.PointsMaterial({ color: "#d5e6f5", size: 0.06 })));
  return {
    group: g,
    update(t, s) {
      const anchored = s.form === "anchor" || s.ascended.indexOf("solmaris") >= 0;
      const drift = anchored ? 0.15 : 0.85;
      pieces.forEach((m, i) => {
        m.position.copy(m.userData.base);
        m.position.y += Math.sin(t * drift + i) * (anchored ? 0.15 : 0.7);
        m.position.x += Math.cos(t * drift * 0.7 + i) * (anchored ? 0.05 : 0.45);
        m.rotation.y = t * 0.3;
      });
    },
    place(camera, t, s) {
      const roll = s.form === "anchor" ? 0 : Math.sin(t * 0.2) * 0.35;
      camera.position.set(0, 1.2 + (s.phase === "ascended" ? 3 : 0), 6);
      camera.lookAt(0, 0.6, 0);
      camera.rotation.z = roll;
    },
  };
}

function buildKhaos(hits) {
  const g = new THREE.Group();
  const forms = ["ember", "touch", "thorn", "ear", "anchor", "star", "mirror", "scale"];
  const colors = ["#f6e2a8", "#e7b15a", "#b7d6b0", "#e6d2a4", "#d5e6f5", "#f2e2ff", "#f6e7b2", "#ffb089"];
  forms.forEach((form, i) => {
    const a = (i / 8) * Math.PI * 2;
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.6, 5), mat(colors[i], colors[i], 0.8));
    arrow.position.set(Math.cos(a) * 3.1, 1.2, Math.sin(a) * 3.1);
    arrow.lookAt(0, 1.2, 0);
    arrow.rotateX(Math.PI / 2);
    tag(arrow, { type: "shift", form }, hits);
    g.add(arrow);
  });
  g.add(starOfChaos(2.4, mat("#f2e2ff", "#c45a2c", 0.4)));
  return {
    group: g,
    update(t) {
      g.rotation.y = t * 0.12;
    },
    place(camera, t, s) {
      camera.position.set(1.2, 2.4 + (s.phase === "ascended" ? 3 : 0), 6.5);
      camera.lookAt(0, 1.1, 0);
    },
  };
}

function buildVera(hits) {
  const g = new THREE.Group();
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.2, 24), mat("#1c140c", "#f6e7b2", 0.25));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.02;
  g.add(water);
  const twin = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), mat("#f6e7b2", "#fff", 1.1));
  twin.position.set(0, 0.7, -0.8);
  g.add(twin);
  for (let i = 0; i < 7; i += 1) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1 + (i % 3) * 0.2, 0.16), mat("#cbb892", "#f6e7b2", 0.2));
    const a = Math.PI * 0.15 + (i / 7) * Math.PI * 0.7;
    st.position.set(Math.cos(a) * 3.6, 0.6, Math.sin(a) * 3.6 - 1);
    g.add(st);
  }
  for (let i = 0; i < 3; i += 1) {
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat("#f6e7b2", "#ffd27a", 1.2));
    flame.position.set(-0.7 + i * 0.7, 0.35, 1.5);
    tag(flame, { type: "choice", choice: i }, hits);
    g.add(flame);
  }
  const sigil = starOfChaos(0.7, mat("#8a6a32", "#f6e7b2", 0.5));
  sigil.position.set(-2.4, 0.15, 1.6);
  sigil.rotation.x = -Math.PI / 2;
  g.add(sigil);
  return {
    group: g,
    update(t) {
      twin.position.y = 0.65 + Math.sin(t * 1.5) * 0.06;
    },
    place(camera, t, s) {
      camera.position.set(0, 1.7 + (s.phase === "ascended" ? 2.8 : 0), 4.6);
      camera.lookAt(0, 0.6, -0.4);
    },
  };
}

function buildIxcore(hits) {
  const g = new THREE.Group();
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 8), mat("#e0a15a", "#ffb089", 0.9));
  tag(axle, { type: "axle" }, hits);
  g.add(axle);
  [1.1, 1.7, 2.3].forEach((r, i) => {
    const gear = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 6, 16), mat("#8a8478", "#e0a15a", 0.35));
    gear.rotation.x = Math.PI / 2;
    gear.position.y = 0.4 + i * 0.15;
    tag(gear, { type: "gear", index: i }, hits);
    gear.userData.spin = 0.2 + i * 0.15;
    g.add(gear);
    for (let k = 0; k < 8; k += 1) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.18), mat("#3a3428", "#e0a15a", 0.2));
      const a = (k / 8) * Math.PI * 2;
      tooth.position.set(Math.cos(a) * (r + 0.16), gear.position.y, Math.sin(a) * (r + 0.16));
      g.add(tooth);
    }
  });
  return {
    group: g,
    update(t) {
      g.children.forEach((ch) => {
        if (ch.userData.spin) ch.rotation.z = t * ch.userData.spin;
      });
    },
    place(camera, t, s) {
      camera.position.set(0.4, 3.2 + (s.phase === "ascended" ? 2 : 0), 0.4);
      camera.lookAt(0, 0.5, 0);
    },
  };
}

function buildMyrthos(hits) {
  const g = new THREE.Group();
  const mem = [
    ["wound", "#e6e1d6"],
    ["peel", "#f6e2a8"],
    ["towns", "#e7b15a"],
    ["voice", "#f6e7b2"],
    ["tooth", "#ffb089"],
  ];
  mem.forEach((m, i) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.8, 0.08), mat("#2a1820", m[1], 0.55));
    frame.position.set(-2.4 + i * 1.2, 1.4 + (i % 2) * 0.4, -1.2);
    frame.rotation.y = (i - 2) * 0.12;
    tag(frame, { type: "token", token: m[0] }, hits);
    g.add(frame);
  });
  for (let i = 0; i < 4; i += 1) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.28, 8), basic("#f0d0c8", 0.35));
    face.position.set(0.2, 1.6 + i * 0.15, 1.2 - i * 0.2);
    g.add(face);
  }
  return {
    group: g,
    update(t) {
      g.children.forEach((ch, i) => {
        if (ch.userData.hit) ch.position.y += Math.sin(t + i) * 0.002;
      });
    },
    place(camera, t, s) {
      camera.position.set(0, 1.5 + (s.phase === "ascended" ? 2.2 : 0), 4.4);
      camera.lookAt(0, 1.5, -1);
    },
  };
}

function buildDreama(hits) {
  const g = new THREE.Group();
  for (let i = 0; i < 8; i += 1) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 12, 3.2), mat("#12182a", "#35507a", 0.15));
    wall.position.set(-3.2 + i * 0.95, 5, (i % 2) * 1.4 - 0.4);
    g.add(wall);
  }
  ["tide", "coal", "bone"].forEach((id, i) => {
    const colors = ["#7eb0c8", "#c45a2c", "#f4efe6"];
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat(colors[i], colors[i], 0.9));
    orb.position.set(-0.8 + i * 0.8, 0.8, 1.2);
    tag(orb, { type: "token", token: id }, hits);
    g.add(orb);
  });
  return {
    group: g,
    update(t) {
      g.position.y = Math.sin(t * 0.4) * 0.08;
    },
    place(camera, t, s) {
      camera.position.set(0, 0.55 + (s.phase === "ascended" ? 6 : 0), 4.8);
      camera.lookAt(0, 6, -2);
    },
  };
}

function buildHortus(state, hits) {
  const g = new THREE.Group();
  const order = window.PlanesboundMythosDomains.ORDER;
  order.forEach((id, i) => {
    const a = i * 0.55;
    const r = 0.7 + i * 0.28;
    const h = state.calendar.monthId === id || (state.calendar.silent && id === "umactilis") ? 2.4 : 0.8 + (i % 4) * 0.15;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 5), mat("#163024", "#d7f2c8", 0.3));
    stalk.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
    g.add(stalk);
    if (h > 2) {
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), mat("#d7f2c8", "#f6e7b2", 1));
      bloom.position.set(stalk.position.x, h + 0.1, stalk.position.z);
      g.add(bloom);
    }
  });
  const monthToken = state.calendar.monthId === "zero" ? "umactilis" : state.calendar.monthId;
  ["glass", "ember", monthToken].forEach((id, i) => {
    const colors = ["#d5e6f5", "#e0a15a", "#d7f2c8"];
    const pod = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), mat(colors[i], colors[i], 0.8));
    pod.position.set(-0.6 + i * 0.6, 0.3, 2.2);
    tag(pod, { type: "token", token: id }, hits);
    g.add(pod);
  });
  const rainGeo = new THREE.BufferGeometry();
  const rp = new Float32Array(120 * 3);
  for (let i = 0; i < 120; i += 1) {
    rp[i * 3] = (Math.random() - 0.5) * 8;
    rp[i * 3 + 1] = Math.random() * 6;
    rp[i * 3 + 2] = (Math.random() - 0.5) * 8;
  }
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: "#d7f2c8", size: 0.04 }));
  g.add(rain);
  return {
    group: g,
    update(t) {
      const arr = rain.geometry.attributes.position.array;
      for (let i = 1; i < arr.length; i += 3) {
        arr[i] -= 0.03;
        if (arr[i] < 0) arr[i] = 6;
      }
      rain.geometry.attributes.position.needsUpdate = true;
      if (REDUCED) return;
      rain.rotation.y = t * 0.02;
    },
    place(camera, t, s) {
      camera.position.set(0.4, 1.4 + (s.phase === "ascended" ? 3 : 0), 5.2);
      camera.lookAt(0, 1.6, 0);
    },
  };
}

function buildSkelos(hits) {
  const g = new THREE.Group();
  for (let i = 0; i < 11; i += 1) {
    const v = new THREE.Mesh(new THREE.SphereGeometry(0.28 + (i % 3) * 0.05, 8, 6), mat("#f4efe6", "#fff", 0.25));
    v.position.set(0, 0.8, -6 + i * 1.15);
    g.add(v);
    if (i % 2 === 0) {
      const ribL = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.05, 4, 8, Math.PI * 0.7), mat("#f4efe6", "#fff", 0.2));
      ribL.position.copy(v.position);
      ribL.rotation.y = Math.PI / 2;
      ribL.rotation.z = 0.4;
      g.add(ribL);
    }
  }
  ["silence", "voice", "tooth"].forEach((id, i) => {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.08, 5, 10, Math.PI), mat("#f4efe6", "#ffd27a", 0.7));
    rib.position.set(0, 1.5, -2 + i * 2);
    rib.rotation.y = Math.PI / 2;
    tag(rib, { type: "token", token: id }, hits);
    g.add(rib);
  });
  return {
    group: g,
    update() {},
    place(camera, t, s) {
      camera.position.set(1.6, 1.5 + (s.phase === "ascended" ? 3.5 : 0), 4.5);
      camera.lookAt(0, 1.3, -4);
    },
  };
}

function buildVyrn(hits) {
  const g = new THREE.Group();
  const heart = new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 14), mat("#6a1a14", "#ffb089", 0.8));
  heart.name = "heart";
  tag(heart, { type: "beat" }, hits);
  g.add(heart);
  for (let i = 0; i < 10; i += 1) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 5), mat("#f4efe6", "#fff6e6", 0.2));
    const a = (i / 10) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * 3.4, Math.sin(a) * 0.4 - 0.2, Math.sin(a) * 2.2);
    tooth.lookAt(0, 0, 0);
    g.add(tooth);
  }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), mat("#f6e7b2", "#fff", 1.6));
  eye.position.set(0.4, 3.6, -2.2);
  eye.name = "eye";
  g.add(eye);
  return {
    group: g,
    update(t, s) {
      const phase = beatPhaseOf(t);
      const crest = Math.pow(Math.max(0, Math.sin(phase * Math.PI)), 1.4);
      heart.scale.setScalar(1 + crest * 0.55);
      eye.visible = s.phase === "discovered" || s.phase === "ascended";
    },
    place(camera, t, s) {
      camera.position.set(0, 0.2 + (s.phase === "ascended" ? 2.5 : 0), 4.6);
      camera.lookAt(0, 0.3, 0);
    },
  };
}

const BEAT_SEC = 0.72;

function beatPhaseOf(t) {
  const wrapped = ((t % BEAT_SEC) + BEAT_SEC) % BEAT_SEC;
  return wrapped / BEAT_SEC;
}

function createView(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 180);
  scene.add(new THREE.HemisphereLight("#f6f1e4", "#1a120c", 0.7));
  const key = new THREE.PointLight("#ffd7a8", 18, 40);
  key.position.set(2, 4, 3);
  scene.add(key);
  const wisp = new THREE.Group();
  scene.add(wisp);
  const ani = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mat("#f6e2a8", "#fff", 1.6));
  scene.add(ani);
  let built = null;
  let hits = [];
  let domainId = "";
  let form = "";
  let shellT = 0;
  let stateRef = null;
  let running = true;
  let frames = 0;
  let fpsStamp = performance.now();
  let fps = 0;
  let firstFrameAt = 0;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function mountFixed(state) {
    stateRef = state;
    const row = window.PlanesboundMythosDomains.byId(state.domainId);
    if (domainId !== state.domainId) {
      scene.background = new THREE.Color(row.palette.bg);
      const fogDense = state.domainId === "astralis" || state.domainId === "dreama" ? 0.035 : 0.07;
      scene.fog = new THREE.FogExp2(row.palette.fog, fogDense);
      if (built) {
        scene.remove(built.group);
        built.group.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
        });
      }
      hits = [];
      if (state.domainId === "umactilis") built = buildUmactilis(state, hits);
      else if (state.domainId === "solmaris") built = buildSolmaris(state, hits);
      else if (state.domainId === "hortus") built = buildHortus(state, hits);
      else if (state.domainId === "thraen") built = buildThraen(hits);
      else if (state.domainId === "voynich") built = buildVoynich(hits);
      else if (state.domainId === "astralis") built = buildAstralis(hits);
      else if (state.domainId === "khaos") built = buildKhaos(hits);
      else if (state.domainId === "vera") built = buildVera(hits);
      else if (state.domainId === "ixcore") built = buildIxcore(hits);
      else if (state.domainId === "myrthos") built = buildMyrthos(hits);
      else if (state.domainId === "dreama") built = buildDreama(hits);
      else if (state.domainId === "skelos") built = buildSkelos(hits);
      else built = buildVyrn(hits);
      scene.add(built.group);
      domainId = state.domainId;
      form = "";
    }
    if (form !== state.form) {
      shellT = 0.4;
      form = state.form;
      hits = hits.filter((m) => m.parent);
      while (wisp.children.length) wisp.remove(wisp.children[0]);
      const mesh = wispMesh(state.form || "wisp");
      mesh.userData.hit = { type: "shift", form: row.form };
      hits.push(mesh);
      wisp.add(mesh);
    }
  }

  const ray = new THREE.Raycaster();
  function pick(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera({ x, y }, camera);
    const found = ray.intersectObjects(hits, true);
    for (const hit of found) {
      let obj = hit.object;
      while (obj && !obj.userData.hit) obj = obj.parent;
      if (obj && obj.userData.hit) return obj.userData.hit;
    }
    return null;
  }

  let last = performance.now();
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!firstFrameAt) firstFrameAt = now;
    frames += 1;
    if (now - fpsStamp > 500) {
      fps = Math.round((frames * 1000) / (now - fpsStamp));
      frames = 0;
      fpsStamp = now;
    }
    const t = REDUCED ? 0 : now / 1000;
    if (stateRef) {
      mountFixed(stateRef);
      if (built.update) built.update(t, stateRef);
      if (built.place) built.place(camera, t, stateRef);
      const lip = stateRef.domainId === "umactilis";
      ani.position.set(lip ? 3.4 : 0.55, lip ? 1.2 : 1.15, lip ? 2.2 : 0.4);
      ani.visible = !(lip && stateRef.phase !== "arrive" && stateRef.form === "quiet");
      wisp.position.set(0, 1.05 + Math.sin(t * 2) * (REDUCED ? 0 : 0.06), 1.6);
      const shell = wisp.children[0] && wisp.children[0].getObjectByName("shell");
      if (shell) {
        shellT = Math.max(0, shellT - dt);
        const k = shellT / 0.4;
        shell.scale.setScalar(1 + (1 - k) * 0.55);
        shell.material.opacity = 0.4 * k;
      }
      const dir = stateRef.momentum || 0;
      wisp.position.x += Math.sign(dir) * Math.min(0.4, Math.abs(dir) * 0.05);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(frame);

  return {
    setState(state) {
      stateRef = state;
    },
    pick,
    beatPhase() {
      return beatPhaseOf(performance.now() / 1000);
    },
    fps() {
      return fps;
    },
    firstFrameAt() {
      return firstFrameAt;
    },
    resize,
    dispose() {
      running = false;
      window.removeEventListener("resize", resize);
      renderer.dispose();
    },
  };
}

window.PlanesboundMythosScene = { createView };
