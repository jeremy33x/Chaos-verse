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
