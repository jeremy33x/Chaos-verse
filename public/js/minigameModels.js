// Chaos Verse — Sculpted Multi-Part 3D Mario/LEGO Party Prop Models Library
// Replaces flat primitives with beveled, shadow-casting, multi-part 3D assets!

import * as THREE from 'three';

function enableShadows(obj) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return obj;
}

// 1. Sculpted Wooden / Gold / TNT Crate with frame rails, cross-brace & corner brackets!
export function createCrate3D(kind = 'wood') {
  const g = new THREE.Group();
  const isGold = kind === 'gold';
  const isTnt = kind === 'tnt';

  const coreCol = isGold ? 0xfbbf24 : isTnt ? 0xdc2626 : 0xb45309;
  const frameCol = isGold ? 0xfef08a : isTnt ? 0x1e293b : 0x78350f;

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 1.18, 1.18),
    new THREE.MeshStandardMaterial({
      color: coreCol,
      emissive: isGold ? 0xd97706 : isTnt ? 0x991b1b : 0x000000,
      emissiveIntensity: isGold ? 0.35 : isTnt ? 0.25 : 0,
      roughness: isGold ? 0.22 : 0.65,
      metalness: isGold ? 0.55 : 0.08
    })
  );
  g.add(core);

  const frameMat = new THREE.MeshStandardMaterial({ color: frameCol, roughness: 0.48, metalness: isGold ? 0.6 : 0.22 });
  // Top & bottom beveled rim bands
  const rimT = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.18, 1.34), frameMat);
  rimT.position.y = 0.56;
  const rimB = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.18, 1.34), frameMat);
  rimB.position.y = -0.56;
  g.add(rimT, rimB);

  // 4 Vertical corner posts
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.24, 0.18), frameMat);
    post.position.set(sx * 0.58, 0, sz * 0.58);
    g.add(post);
  });

  if (isTnt) {
    // Bold white/yellow warning stripe + blinking fuse beacon on top!
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.32, 1.26),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xffaa00, emissiveIntensity: 0.4, roughness: 0.3 })
    );
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.25, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2a54 })
    );
    cap.position.y = 0.72;
    g.add(band, cap);
  } else if (isGold) {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe600, emissiveIntensity: 0.9, roughness: 0.15 })
    );
    gem.position.y = 0.85;
    g.add(gem);
  } else {
    // Diagonal wooden cross-planks on front & back
    const brace = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.16, 1.24), frameMat);
    brace.rotation.z = Math.PI / 4;
    g.add(brace);
  }
  return enableShadows(g);
}

// 2. Sculpted Cartoon Iron Bomb with brass cap, curved wick & glowing spark flame!
export function createBomb3D(scale = 1.0) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.26, metalness: 0.62 })
  );
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.32, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.75 })
  );
  cap.position.y = 0.65;
  const fuse = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 })
  );
  fuse.position.set(0.08, 0.88, 0);
  fuse.rotation.z = -0.35;
  const spark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    new THREE.MeshBasicMaterial({ color: 0xff6b00 })
  );
  spark.position.set(0.16, 1.1, 0);
  g.add(body, cap, fuse, spark);
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// 3. Sculpted Fluffy Cartoon Robo-Sheep (multi-puff wool body, cute face, ears & hooves!)
export function createSheep3D(isGold = false) {
  const g = new THREE.Group();
  const woolMat = new THREE.MeshStandardMaterial({
    color: isGold ? 0xfacc15 : 0xf8fafc,
    emissive: isGold ? 0xd97706 : 0x000000,
    emissiveIntensity: isGold ? 0.35 : 0,
    roughness: isGold ? 0.28 : 0.75,
    metalness: isGold ? 0.45 : 0.05
  });
  const faceMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // Fluffy multi-sphere cloud body
  const puffs = [
    [0, 0.56, 0, 0.52],
    [0.24, 0.62, 0.14, 0.36],
    [-0.24, 0.62, 0.14, 0.36],
    [0, 0.62, -0.26, 0.4],
    [0, 0.84, 0, 0.34]
  ];
  puffs.forEach(([x, y, z, r]) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), woolMat);
    p.position.set(x, y, z);
    g.add(p);
  });

  // Head + ears + cute white eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), faceMat);
  head.position.set(0, 0.66, 0.54);
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.12), faceMat);
  earL.position.set(-0.28, 0.72, 0.5);
  earL.rotation.z = 0.35;
  const earR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.12), faceMat);
  earR.position.set(0.28, 0.72, 0.5);
  earR.rotation.z = -0.35;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeMat);
  eyeL.position.set(-0.1, 0.72, 0.78);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), eyeMat);
  eyeR.position.set(0.1, 0.72, 0.78);
  g.add(head, earL, earR, eyeL, eyeR);

  // 4 stubby legs
  [[-0.2, 0.2], [0.2, 0.2], [-0.2, -0.2], [0.2, -0.2]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.34, 8), faceMat);
    leg.position.set(lx, 0.17, lz);
    g.add(leg);
  });

  return enableShadows(g);
}

// 4. Sculpted Expressive Cartoon Ghost (spectral dome + wavy lobes + glowing eyes + Gold Crown!)
export function createGhost3D(isGold = false) {
  const g = new THREE.Group();
  const col = isGold ? 0xfacc15 : 0xe9d5ff;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: col,
    emissive: isGold ? 0xffaa00 : 0x9333ea,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.88,
    roughness: 0.2
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), bodyMat);
  dome.position.y = 0.95;
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.78, 0.78, 14), bodyMat);
  skirt.position.y = 0.55;
  g.add(dome, skirt);

  // Expressive glowing eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: isGold ? 0x1e1b4b : 0x00e5ff });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), eyeMat);
  eyeL.position.set(-0.22, 1.02, 0.56);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), eyeMat);
  eyeR.position.set(0.22, 1.02, 0.56);
  g.add(eyeL, eyeR);

  if (isGold) {
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.08, 6, 6),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 0.9, metalness: 0.75, roughness: 0.2 })
    );
    crown.rotation.x = Math.PI / 2;
    crown.position.y = 1.68;
    g.add(crown);
  }
  return g;
}

// 5. Classic Hourglass 3D Bowling Pin (LatheGeometry silhouette with red neck stripe!)
let _pinGeo = null;
export function createBowlingPin3D() {
  if (!_pinGeo) {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.22, 0.0),
      new THREE.Vector2(0.34, 0.42),
      new THREE.Vector2(0.31, 0.78),
      new THREE.Vector2(0.14, 1.08),
      new THREE.Vector2(0.2, 1.32),
      new THREE.Vector2(0.15, 1.48),
      new THREE.Vector2(0.0, 1.52)
    ];
    _pinGeo = new THREE.LatheGeometry(pts, 14);
  }
  const g = new THREE.Group();
  const pin = new THREE.Mesh(
    _pinGeo,
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.08 })
  );
  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.032, 6, 14),
    new THREE.MeshStandardMaterial({ color: 0xff2a54, roughness: 0.3 })
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.position.y = 1.08;
  g.add(pin, stripe);
  return enableShadows(g);
}

// 6. Sculpted Granite Curling Stone with metallic strike band & gooseneck colored handle!
export function createCurlingStone3D(colorInt) {
  const g = new THREE.Group();
  const granite = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.82, 0.34, 20),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.25, metalness: 0.5 })
  );
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 0.12, 20),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.85 })
  );
  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.72, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.22, metalness: 0.55 })
  );
  dome.position.y = 0.22;
  const handleMat = new THREE.MeshStandardMaterial({ color: colorInt, emissive: colorInt, emissiveIntensity: 0.45, roughness: 0.2 });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.24, 10), handleMat);
  stem.position.set(0, 0.34, 0.14);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.58), handleMat);
  grip.position.set(0, 0.46, -0.04);
  g.add(granite, band, dome, stem, grip);
  return enableShadows(g);
}

// 7. Sculpted Pirate Treasure Chest / Tropical Fish / Spiked Naval Sea Mine!
export function createFishingTarget3D(kind = 'fish', dir = 1) {
  const g = new THREE.Group();
  if (kind === 'chest') {
    const wood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.2 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.64, 0.78), wood);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 1.12, 12, 1, false, 0, Math.PI), wood);
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 0.32;
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.84), gold);
    strapL.position.set(-0.34, 0.1, 0);
    const strapR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.74, 0.84), gold);
    strapR.position.set(0.34, 0.1, 0);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.12), gold);
    clasp.position.set(0, 0.22, 0.42);
    g.add(box, lid, strapL, strapR, clasp);
  } else if (kind === 'mine') {
    const iron = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.75 });
    const red = new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff1144, emissiveIntensity: 0.8 });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), iron);
    g.add(core);
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0]].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 6), red);
      const v = new THREE.Vector3(sx, sy, sz).normalize();
      sp.position.copy(v.clone().multiplyScalar(0.72));
      sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      g.add(sp);
    });
  } else {
    const fishMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.22 });
    const finMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), fishMat);
    body.scale.set(1.45, 0.85, 0.65);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.55, 4), finMat);
    tail.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    tail.position.x = -dir * 0.72;
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.38, 4), finMat);
    dorsal.position.set(0, 0.45, 0);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    eye.position.set(dir * 0.42, 0.14, 0.24);
    g.add(body, tail, dorsal, eye);
  }
  return enableShadows(g);
}

// 8. Classic Cartoon Blacksmith Iron Anvil!
export function createAnvil3D() {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.82 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.32, 0.85), mat);
  base.position.y = -0.34;
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.58), mat);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.36, 0.76), mat);
  top.position.y = 0.34;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 10), mat);
  horn.rotation.z = -Math.PI / 2;
  horn.position.set(0.95, 0.34, 0);
  g.add(base, waist, top, horn);
  return enableShadows(g);
}

// 9. Brilliant-Cut Faceted 3D Diamond / Gem (LatheGeometry crown + pavilion + clearcoat sparkle!)
let _gemGeo = null;
export function createGem3D(colorHex = 0x00e5ff, scale = 1.0) {
  if (!_gemGeo) {
    const pts = [
      new THREE.Vector2(0.001, -0.78),
      new THREE.Vector2(0.56, 0.14),
      new THREE.Vector2(0.42, 0.44),
      new THREE.Vector2(0.001, 0.44)
    ];
    _gemGeo = new THREE.LatheGeometry(pts, 8);
  }
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    flatShading: true
  });
  const gem = new THREE.Mesh(_gemGeo, mat);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.045, 6, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.5, metalness: 0.75, roughness: 0.2 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.14;
  g.add(gem, ring);
  g.scale.setScalar(scale);
  g.material = mat;
  return enableShadows(g);
}

// 10. Beveled 5-Pointed Mario Party Collectible Golden Star!
let _starGeo = null;
export function createStar3D(colorHex = 0xffe600, scale = 1.0) {
  if (!_starGeo) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 === 0 ? 0.72 : 0.34;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    _starGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.08,
      bevelSegments: 3
    });
    _starGeo.center();
  }
  const g = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.42,
    metalness: 0.55,
    roughness: 0.14,
    clearcoat: 1.0
  });
  const star = new THREE.Mesh(_starGeo, mat);
  g.add(star);
  g.scale.setScalar(scale);
  g.material = mat;
  return enableShadows(g);
}

// 11. Embossed Ridged Mario Party Gold Coin (beveled rim + recessed face + raised center bar!)
export function createCoin3D(scale = 1.0) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd700,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    metalness: 0.78,
    roughness: 0.16,
    clearcoat: 0.95
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.25,
    metalness: 0.65,
    roughness: 0.22,
    clearcoat: 0.85
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.11, 10, 22), goldMat);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 20), faceMat);
  disc.rotation.x = Math.PI / 2;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.18), goldMat);
  g.add(rim, disc, bar);
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// 12. Ornate Golden Skeleton Vault Key!
export function createKey3D(scale = 1.0) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe600,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.82,
    roughness: 0.16,
    clearcoat: 1.0
  });
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 8, 18), goldMat);
  bow.position.y = 0.45;
  const jewel = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshPhysicalMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.6, clearcoat: 1.0 })
  );
  jewel.position.y = 0.45;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 10), goldMat);
  shaft.position.y = -0.32;
  const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.1), goldMat);
  tooth1.position.set(0.16, -0.58, 0);
  const tooth2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.1), goldMat);
  tooth2.position.set(0.13, -0.76, 0);
  g.add(bow, jewel, shaft, tooth1, tooth2);
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// 13. Stacked Tapered Gold Bullion Ingots!
export function createGoldBar3D(scale = 1.0) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: 0xb45309,
    emissiveIntensity: 0.32,
    metalness: 0.88,
    roughness: 0.14,
    clearcoat: 1.0
  });
  const barGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.05, 4);
  barGeo.rotateZ(Math.PI / 2);
  barGeo.rotateX(Math.PI / 4);
  const b1 = new THREE.Mesh(barGeo, goldMat); b1.position.set(0, -0.14, -0.22);
  const b2 = new THREE.Mesh(barGeo, goldMat); b2.position.set(0, -0.14, 0.22);
  const b3 = new THREE.Mesh(barGeo, goldMat); b3.position.set(0, 0.2, 0);
  g.add(b1, b2, b3);
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// 14. Armored Golden Treasure Briefcase!
export function createBriefcase3D(scale = 1.0) {
  const g = new THREE.Group();
  const caseMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.28,
    metalness: 0.65,
    roughness: 0.22,
    clearcoat: 0.9
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.78 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 0.44), caseMat);
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.09, 0.12, 0.48), trimMat);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 14, Math.PI), trimMat);
  handle.position.y = 0.36;
  for (const sx of [-0.28, 0.28]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.49), new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.85, roughness: 0.18 }));
    latch.position.set(sx, 0.08, 0);
    g.add(latch);
  }
  g.add(body, band, handle);
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// 15. Open Tropical Scallop Clam Shell cradling an Iridescent Pearl!
export function createClamPearl3D(scale = 1.0) {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshPhysicalMaterial({ color: 0xf472b6, roughness: 0.32, clearcoat: 0.75 });
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.45, 0.24, 12), shellMat);
  bot.position.y = -0.18;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.45, 0.24, 12), shellMat);
  top.position.set(0, 0.38, -0.45);
  top.rotation.x = -0.95;
  const pearl = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 16, 14),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.45, roughness: 0.06, clearcoat: 1.0 })
  );
  pearl.position.y = 0.12;
  g.add(bot, top, pearl);
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// 16. Sculpted Mario/LEGO Toy Highway Truck (Cab + Cargo + Windshield + 4 Wheels + Headlights!)
export function createToyTruck3D(colorHex = 0xff2a54, dir = 1) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.22, clearcoat: 0.88 });
  const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.75 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.65, clearcoat: 1.0 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 });

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.38), whiteMat);
  cargo.position.set(-dir * 0.48, 0.82, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 1.42), bodyMat);
  stripe.position.set(-dir * 0.48, 0.82, 0);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.96, 1.3), bodyMat);
  cab.position.set(dir * 1.12, 0.72, 0);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 1.12), glassMat);
  wind.position.set(dir * 1.62, 0.88, 0);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 1.38), rimMat);
  bumper.position.set(dir * 1.68, 0.34, 0);
  // Glowing yellow headlights!
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  for (const sz of [-0.42, 0.42]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), hlMat);
    hl.position.set(dir * 1.68, 0.56, sz);
    g.add(hl);
  }
  // 4 chunky wheels with hubcaps
  const wGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
  wGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.28, 10);
  hubGeo.rotateX(Math.PI / 2);
  [[-1.0, -0.72], [-1.0, 0.72], [1.05, -0.72], [1.05, 0.72]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wGeo, tireMat);
    w.position.set(wx, 0.36, wz);
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.set(wx, 0.36, wz);
    g.add(w, hub);
  });
  g.add(cargo, stripe, cab, wind, bumper);
  return enableShadows(g);
}

// 17. Splatoon / Mario Party 3D Paint Bomb Canister!
export function createPaintCan3D(colorHex = 0xffe600) {
  const g = new THREE.Group();
  const canMat = new THREE.MeshPhysicalMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.4, roughness: 0.2, clearcoat: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.05, 16), canMat);
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.07, 8, 18), metal);
  rimT.rotation.x = Math.PI / 2;
  rimT.position.y = 0.52;
  const rimB = rimT.clone();
  rimB.position.y = -0.52;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), canMat);
  lid.position.y = 0.65;
  g.add(body, rimT, rimB, lid);
  return enableShadows(g);
}

// 18. Sculpted 3D Golden Clockwork Cog (8-tooth precision gear + brushed brass hub!)
export function createCog3D(scale = 1.0) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    metalness: 0.82,
    roughness: 0.18,
    clearcoat: 0.95
  });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.14, 8, 20), goldMat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.85, roughness: 0.22 }));
  hub.rotation.x = Math.PI / 2;
  g.add(rim, hub);
  const toothGeo = new THREE.BoxGeometry(0.18, 0.22, 0.22);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, goldMat);
    t.position.set(Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0);
    t.rotation.z = a;
    g.add(t);
  }
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// 19. Sculpted 3D Carnival Firework Sky-Rocket (Striped Nosecone + Body + 3 Fins + Glowing Nozzle!)
export function createRocket3D(colorHex = 0x00e5ff, isDud = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: isDud ? 0.08 : 0.45,
    roughness: isDud ? 0.72 : 0.2,
    clearcoat: isDud ? 0.1 : 0.9
  });
  const stripeMat = new THREE.MeshPhysicalMaterial({ color: isDud ? 0x475569 : 0xffffff, roughness: 0.24, clearcoat: 0.8 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 1.15, 14), bodyMat);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.26, 14), stripeMat);
  band.position.y = 0.08;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 14), stripeMat);
  cone.position.y = 0.86;
  const nozzle = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.38, 10),
    new THREE.MeshBasicMaterial({ color: isDud ? 0x334155 : 0xffe600 })
  );
  nozzle.rotation.x = Math.PI;
  nozzle.position.y = -0.74;
  g.add(body, band, cone, nozzle);
  for (let f = 0; f < 3; f++) {
    const a = (f / 3) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.34), bodyMat);
    fin.position.set(Math.cos(a) * 0.36, -0.35, Math.sin(a) * 0.36);
    fin.rotation.y = -a + Math.PI / 2;
    g.add(fin);
  }
  return enableShadows(g);
}

// 20. Sculpted Golden Temple Idol Statue (for Boulder Run / Temple Heist collectibles!)
export function createGoldIdol3D(scale = 1.0) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd700,
    emissive: 0xd97706,
    emissiveIntensity: 0.36,
    metalness: 0.85,
    roughness: 0.15,
    clearcoat: 1.0
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.28, 12), goldMat);
  base.position.y = -0.34;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.52, 10), goldMat);
  torso.position.y = 0.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), goldMat);
  head.scale.set(1.0, 1.15, 0.92);
  head.position.y = 0.52;
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 6), goldMat);
  crest.position.y = 0.94;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x00ff9d });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
  eyeL.position.set(-0.12, 0.56, 0.28);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.12;
  g.add(base, torso, head, crest, eyeL, eyeR);
  g.scale.setScalar(scale);
  return enableShadows(g);
}

// 21. Sculpted Clearcoat 3D Hero Hats & Head Accessories (Mario / LEGO Party Character Customization!)
export function createHeroHat3D(hatId = 'NONE') {
  if (!hatId || hatId === 'NONE') return null;
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.25, metalness: 0.85, roughness: 0.16, clearcoat: 1.0 });

  if (hatId === 'CROWN') {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.22, 12), goldMat);
    band.position.y = 0.1;
    g.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), goldMat);
      pt.position.set(Math.cos(a) * 0.27, 0.28, Math.sin(a) * 0.27);
      const gem = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 8, 8),
        new THREE.MeshPhysicalMaterial({ color: i % 2 === 0 ? 0xef4444 : 0x00e5ff, emissive: i % 2 === 0 ? 0xef4444 : 0x00e5ff, emissiveIntensity: 0.6, clearcoat: 1.0 })
      );
      gem.position.set(Math.cos(a) * 0.31, 0.12, Math.sin(a) * 0.31);
      g.add(pt, gem);
    }
  } else if (hatId === 'COWBOY') {
    const leather = new THREE.MeshPhysicalMaterial({ color: 0x92400e, roughness: 0.45, clearcoat: 0.35 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.54, 0.06, 18), leather);
    brim.scale.set(1.12, 1, 0.92);
    brim.position.y = 0.04;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.34, 14), leather);
    crown.position.y = 0.22;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.08, 14), goldMat);
    band.position.y = 0.1;
    g.add(brim, crown, band);
  } else if (hatId === 'PARTY') {
    const coneMat = new THREE.MeshPhysicalMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.22, roughness: 0.24, clearcoat: 0.85 });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.64, 14), coneMat);
    cone.position.y = 0.32;
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 16), goldMat);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.y = 0.2;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshPhysicalMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.45, clearcoat: 0.9 }));
    pom.position.y = 0.66;
    g.add(cone, stripe, pom);
  } else if (hatId === 'PIRATE') {
    const cloth = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.42, clearcoat: 0.35 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.46, 0.14, 3), cloth);
    brim.position.y = 0.08;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), cloth);
    dome.position.y = 0.08;
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
    badge.position.set(0, 0.22, 0.28);
    g.add(brim, dome, badge);
  } else if (hatId === 'SHADES') {
    const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x111827, roughness: 0.12, metalness: 0.7, clearcoat: 1.0 });
    const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.65, roughness: 0.06, clearcoat: 1.0 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.055, 0.07), frameMat);
    const lL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.08), lensMat);
    lL.position.set(-0.17, -0.015, 0.02);
    const lR = lL.clone();
    lR.position.x = 0.17;
    g.add(bar, lL, lR);
    g.position.set(0, 0, 0.34);
  } else if (hatId === 'VIKING') {
    const iron = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.24, clearcoat: 0.75 });
    const hornMat = new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.3, clearcoat: 0.65 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), iron);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 18), goldMat);
    rim.rotation.x = Math.PI / 2;
    g.add(dome, rim);
    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.44, 10), hornMat);
      horn.position.set(sx * 0.36, 0.24, 0);
      horn.rotation.z = -sx * 0.78;
      g.add(horn);
    }
  } else if (hatId === 'TOPHAT') {
    const felt = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.35, clearcoat: 0.6 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 18), felt);
    brim.position.y = 0.04;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.27, 0.52, 16), felt);
    cyl.position.y = 0.3;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.1, 16), new THREE.MeshPhysicalMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.25, clearcoat: 0.8 }));
    ribbon.position.y = 0.12;
    g.add(brim, cyl, ribbon);
  } else if (hatId === 'WIZARD') {
    const robe = new THREE.MeshPhysicalMaterial({ color: 0x312e81, emissive: 0x1e1b4b, emissiveIntensity: 0.35, roughness: 0.32, clearcoat: 0.7 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.05, 18), robe);
    brim.position.y = 0.04;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 14), robe);
    cone.position.set(0, 0.38, -0.04);
    cone.rotation.x = -0.18;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.32, 0.08, 16), goldMat);
    band.position.y = 0.1;
    const starOrb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshPhysicalMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.9, clearcoat: 1.0 })
    );
    starOrb.position.set(0, 0.78, -0.11);
    g.add(brim, cone, band, starOrb);
  } else if (hatId === 'HALO') {
    const haloMat = new THREE.MeshPhysicalMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.15, roughness: 0.12, metalness: 0.6, clearcoat: 1.0 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 10, 26), haloMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.44;
    g.add(ring);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const pip = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), haloMat);
      pip.position.set(Math.cos(a) * 0.45, 0.44, Math.sin(a) * 0.45);
      g.add(pip);
    }
  } else if (hatId === 'SAMURAI') {
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x991b1b, emissive: 0x450a0a, emissiveIntensity: 0.25, roughness: 0.22, metalness: 0.55, clearcoat: 1.0 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), lacquer);
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.46, 0.18, 14, 1, true, Math.PI * 0.25, Math.PI * 1.5), lacquer);
    guard.position.y = -0.02;
    const crestL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.05), goldMat);
    crestL.position.set(-0.14, 0.34, 0.26);
    crestL.rotation.z = 0.42;
    const crestR = crestL.clone();
    crestR.position.x = 0.14;
    crestR.rotation.z = -0.42;
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), goldMat);
    boss.position.set(0, 0.22, 0.3);
    g.add(dome, guard, crestL, crestR, boss);
  } else if (hatId === 'HEADPHONES') {
    const bandMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.65, clearcoat: 0.9 });
    const neonMat = new THREE.MeshPhysicalMaterial({ color: 0xff00c8, emissive: 0xff00c8, emissiveIntensity: 0.85, roughness: 0.15, clearcoat: 1.0 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.055, 8, 22, Math.PI), bandMat);
    arch.position.y = -0.02;
    g.add(arch);
    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 14), bandMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx * 0.42, -0.04, 0);
      const led = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 16), neonMat);
      led.rotation.y = Math.PI / 2;
      led.position.set(sx * 0.49, -0.04, 0);
      g.add(cup, led);
    }
  } else {
    return null;
  }
  return enableShadows(g);
}
