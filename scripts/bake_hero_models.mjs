// Chaos Verse — High-Poly Sculpted .glb Toy-Hero Character Baker
// Generates 5 articulated, Mario Party / Astro Bot / LEGO vinyl-toy .glb models in public/models/
// with named limb pivots (LeftArm, RightArm, LeftLeg, RightLeg, Eyes, Wings, HandPropAnchor, LeftPropAnchor)
// so scene.js drives real run cycles, jump kicks, mallet swings, boxing punches & eye blinks on every .glb!

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from '../node_modules/three/build/three.module.js';
import { RoundedBoxGeometry } from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from '../node_modules/three/examples/jsm/exporters/GLTFExporter.js';

// Polyfill FileReader in Node for GLTFExporter binary (.glb) export
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((ab) => {
        this.result = ab;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((ab) => {
        const b64 = Buffer.from(ab).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/models');
fs.mkdirSync(OUT_DIR, { recursive: true });

function makeMats(accentHex) {
  const accent = new THREE.MeshStandardMaterial({
    name: 'TeamAccent',
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.18
  });
  const white = new THREE.MeshStandardMaterial({
    name: 'GlossWhite',
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.08
  });
  const suit = new THREE.MeshStandardMaterial({
    name: 'SuitDark',
    color: 0x1e293b,
    roughness: 0.36,
    metalness: 0.24
  });
  const joint = new THREE.MeshStandardMaterial({
    name: 'RubberJoint',
    color: 0x334155,
    roughness: 0.58,
    metalness: 0.12
  });
  const visor = new THREE.MeshStandardMaterial({
    name: 'VisorGlass',
    color: 0x090f1e,
    roughness: 0.06,
    metalness: 0.72
  });
  const gold = new THREE.MeshStandardMaterial({
    name: 'TrimGold',
    color: 0xfacc15,
    roughness: 0.22,
    metalness: 0.78
  });
  const eye = new THREE.MeshStandardMaterial({
    name: 'EyeGlow',
    color: 0xffffff,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.9,
    roughness: 0.1
  });
  return { accent, white, suit, joint, visor, gold, eye };
}

function createLatheTorso(topR = 0.31, midR = 0.37, botR = 0.27, h = 0.62) {
  const pts = [
    new THREE.Vector2(0.01, -h * 0.5),
    new THREE.Vector2(botR * 0.85, -h * 0.5),
    new THREE.Vector2(botR, -h * 0.36),
    new THREE.Vector2(midR * 0.94, -h * 0.05),
    new THREE.Vector2(midR, h * 0.22),
    new THREE.Vector2(topR, h * 0.44),
    new THREE.Vector2(topR * 0.6, h * 0.5),
    new THREE.Vector2(0.01, h * 0.5)
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function buildArticulatedLimbs(mats, style = 'standard') {
  const leftArm = new THREE.Group();
  leftArm.name = 'LeftArm';
  const rightArm = new THREE.Group();
  rightArm.name = 'RightArm';
  const leftLeg = new THREE.Group();
  leftLeg.name = 'LeftLeg';
  const rightLeg = new THREE.Group();
  rightLeg.name = 'RightLeg';

  const handPropAnchor = new THREE.Group();
  handPropAnchor.name = 'HandPropAnchor';
  handPropAnchor.position.set(0.06, -0.4, 0.12);
  rightArm.add(handPropAnchor);

  const leftPropAnchor = new THREE.Group();
  leftPropAnchor.name = 'LeftPropAnchor';
  leftPropAnchor.position.set(-0.06, -0.4, 0.12);
  leftArm.add(leftPropAnchor);

  const buildArm = (side, grp) => {
    grp.position.set(side * (style === 'heavy' ? 0.5 : 0.44), 0.2, 0);
    // Sculpted layered shoulder pauldron
    const pauldronGeo = style === 'heavy'
      ? new RoundedBoxGeometry(0.32, 0.26, 0.32, 2, 0.08)
      : new THREE.SphereGeometry(0.165, 14, 10);
    const pauldron = new THREE.Mesh(pauldronGeo, mats.accent);
    pauldron.scale.set(1.08, 0.9, 1.05);
    grp.add(pauldron);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.14, 5, 10), mats.joint);
    upper.position.set(side * 0.03, -0.14, 0.02);
    grp.add(upper);

    // Tapered glossy forearm bracer cuff
    const cuff = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.18, 0.18, 2, 0.055), mats.white);
    cuff.position.set(side * 0.05, -0.26, 0.05);
    grp.add(cuff);

    const cuffTrim = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.022, 6, 14), mats.accent);
    cuffTrim.rotation.x = Math.PI / 2;
    cuffTrim.position.set(side * 0.05, -0.2, 0.05);
    grp.add(cuffTrim);

    // Chunky Nintendo/Astro-Bot gloved fist with sculpted thumb!
    const fist = new THREE.Mesh(new RoundedBoxGeometry(0.19, 0.17, 0.2, 2, 0.065), mats.white);
    fist.position.set(side * 0.05, -0.39, 0.09);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mats.white);
    thumb.position.set(side * -0.02, -0.38, 0.16);
    grp.add(fist, thumb);
  };
  buildArm(-1, leftArm);
  buildArm(1, rightArm);

  const buildLeg = (side, grp) => {
    grp.position.set(side * 0.19, -0.28, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.16, 5, 10), mats.suit);
    thigh.position.set(0, -0.12, 0);
    // Knee pad
    const knee = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.12, 0.12, 2, 0.04), mats.accent);
    knee.position.set(0, -0.18, 0.075);
    // Chunky sculpted Mario/LEGO sneaker-boot with toe cap & grooved sole!
    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.14, 12), mats.white);
    ankle.position.set(0, -0.26, 0.01);
    const bootBody = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.18, 0.36, 2, 0.06), mats.white);
    bootBody.position.set(0, -0.34, 0.07);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8), mats.accent);
    toeCap.scale.set(1.02, 0.72, 1.0);
    toeCap.position.set(0, -0.35, 0.21);
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.075, 0.39, 2, 0.025), mats.suit);
    sole.position.set(0, -0.43, 0.07);
    grp.add(thigh, knee, ankle, bootBody, toeCap, sole);
  };
  buildLeg(-1, leftLeg);
  buildLeg(1, rightLeg);

  return { leftArm, rightArm, leftLeg, rightLeg };
}

function buildHelmetHead(mats, variant = 'valkyrie') {
  const headGrp = new THREE.Group();
  headGrp.name = 'Head';
  headGrp.position.set(0, 0.6, 0);

  // Smooth glossy egg-shaped vinyl toy helmet (Astro Bot / Mario / Chibi Hero proportions!)
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 16), mats.white);
  shell.scale.set(1.08, 0.96, 1.02);
  headGrp.add(shell);

  // Curved dark-glass visor faceplate
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.325, 18, 14, -Math.PI * 0.39, Math.PI * 0.78, Math.PI * 0.28, Math.PI * 0.4),
    mats.visor
  );
  visor.rotation.y = Math.PI / 2;
  visor.position.set(0, -0.01, 0.08);
  headGrp.add(visor);

  // Beveled visor bezel trim ring
  const chinGuard = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.11, 0.24, 2, 0.045), mats.accent);
  chinGuard.position.set(0, -0.22, 0.2);
  headGrp.add(chinGuard);

  // Sculpted side ear-pods (headphone/comm hubs!)
  for (const s of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 12), mats.accent);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(s * 0.38, -0.02, 0);
    const podCore = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.11, 10), mats.gold);
    podCore.rotation.z = Math.PI / 2;
    podCore.position.set(s * 0.38, -0.02, 0);
    headGrp.add(pod, podCore);
  }

  // Expressive glowing eyes + cute expressive brow ticks!
  const eyes = new THREE.Group();
  eyes.name = 'Eyes';
  const eyeGeo = new THREE.SphereGeometry(0.068, 12, 10);
  const eL = new THREE.Mesh(eyeGeo, mats.eye);
  eL.scale.set(0.86, 1.38, 0.45);
  eL.position.set(-0.125, 0.02, 0.375);
  const eR = eL.clone();
  eR.position.x = 0.125;

  // Glossy eye sparkle catchlights
  const sparkGeo = new THREE.SphereGeometry(0.022, 6, 6);
  const sL = new THREE.Mesh(sparkGeo, mats.white);
  sL.position.set(-0.105, 0.06, 0.405);
  const sR = sL.clone();
  sR.position.x = 0.145;
  eyes.add(eL, eR, sL, sR);
  headGrp.add(eyes);

  // Distinct Character Silhouette Headpieces!
  if (variant === 'valkyrie') {
    const ridge = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.18, 0.42, 2, 0.03), mats.accent);
    ridge.position.set(0, 0.34, -0.02);
    ridge.rotation.x = -0.18;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), mats.gold);
    gem.position.set(0, 0.24, 0.31);
    headGrp.add(ridge, gem);
  } else if (variant === 'sentinel') {
    const brow = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.11, 0.26, 2, 0.04), mats.accent);
    brow.position.set(0, 0.24, 0.18);
    const haloCrown = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 18), mats.gold);
    haloCrown.rotation.x = Math.PI / 2;
    haloCrown.position.y = 0.35;
    headGrp.add(brow, haloCrown);
  } else if (variant === 'striker') {
    for (let k = 0; k < 3; k++) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.32 - k * 0.05, 6), k === 0 ? mats.gold : mats.accent);
      fin.position.set(0, 0.36 - k * 0.05, 0.08 - k * 0.16);
      fin.rotation.x = -0.42;
      headGrp.add(fin);
    }
  } else if (variant === 'phantom') {
    const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.56, 14), mats.accent);
    cowl.position.set(0, 0.36, -0.08);
    cowl.rotation.x = -0.32;
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 18), mats.gold);
    brim.rotation.x = Math.PI / 2 - 0.18;
    brim.position.set(0, 0.14, -0.02);
    headGrp.add(cowl, brim);
  } else if (variant === 'titan') {
    // 🛡️ TITAN-GOLEM: Heavy Armored Reactor Visor Brow + Golden Horn Crest
    const helmPlate = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.16, 0.34, 2, 0.05), mats.accent);
    helmPlate.position.set(0, 0.28, 0.12);
    const reactorGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mats.gold);
    reactorGem.position.set(0, 0.38, 0.18);
    headGrp.add(helmPlate, reactorGem);
  } else if (variant === 'astro') {
    // 🦊 ASTRO-DASH: Twin Sculpted Fox-Ear Telemetry Antennae + Glowing Gold Tips
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 6), mats.accent);
      ear.position.set(s * 0.22, 0.38, 0.02);
      ear.rotation.z = -s * 0.28;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mats.gold);
      tip.position.set(s * 0.27, 0.54, 0.02);
      headGrp.add(ear, tip);
    }
  } else if (variant === 'jester') {
    // 🃏 CHAOS-JESTER: Twin Swept Jester Horns with Golden Bells + Crown Trim!
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.055, 8, 20), mats.gold);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.22;
    headGrp.add(band);
    for (const s of [-1, 1]) {
      const hornA = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.44, 8), mats.accent);
      hornA.position.set(s * 0.26, 0.38, 0.0);
      hornA.rotation.z = -s * 0.56;
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), mats.gold);
      bell.position.set(s * 0.44, 0.53, 0.02);
      headGrp.add(hornA, bell);
    }
  } else if (variant === 'samurai') {
    // ⚔️ RONIN-BLADE: Sculpted Kabuto Shogun Helmet + Golden Crescent Maedate Crest!
    const neckGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.16, 14, 1, true), mats.accent);
    neckGuard.position.set(0, -0.08, -0.04);
    const crestL = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.09, 0.06, 2, 0.02), mats.gold);
    crestL.position.set(-0.18, 0.38, 0.24);
    crestL.rotation.z = -0.58;
    const crestR = crestL.clone();
    crestR.position.x = 0.18;
    crestR.rotation.z = 0.58;
    const crestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), mats.accent);
    crestGem.position.set(0, 0.30, 0.28);
    headGrp.add(neckGuard, crestL, crestR, crestGem);
  } else if (variant === 'mage') {
    // 🧙 CHRONO-MAGE: Tall Tilted Arcane Wizard Hat + Golden Star Band!
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.06, 20), mats.accent);
    brim.position.set(0, 0.24, -0.02);
    brim.rotation.x = -0.14;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.055, 8, 20), mats.gold);
    band.rotation.x = Math.PI / 2 - 0.14;
    band.position.set(0, 0.29, -0.03);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.72, 14), mats.accent);
    cone.position.set(0, 0.62, -0.10);
    cone.rotation.x = -0.26;
    const starTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.gold);
    starTip.position.set(0, 0.96, -0.20);
    headGrp.add(brim, band, cone, starTip);
  } else if (variant === 'rex') {
    // 🦖 MECHA-REX: Angular Apex Kaiju Snout Visor + Jagged Glowing Head Crest!
    const snout = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.20, 0.34, 2, 0.05), mats.accent);
    snout.position.set(0, -0.08, 0.34);
    const jaw = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.09, 0.28, 2, 0.03), mats.white);
    jaw.position.set(0, -0.20, 0.31);
    headGrp.add(snout, jaw);
    for (let k = 0; k < 3; k++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 4), k === 1 ? mats.gold : mats.accent);
      spike.position.set(0, 0.34 - k * 0.06, 0.10 - k * 0.18);
      spike.rotation.x = -0.45;
      headGrp.add(spike);
    }
  } else if (variant === 'overlord') {
    // 👑 SOLAR-OVERLORD: Floating Radiant 6-Pointed Golden Solar Crown + Halo!
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 24), mats.gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.36;
    headGrp.add(ring);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.28, 4), k % 2 === 0 ? mats.gold : mats.accent);
      ray.position.set(Math.cos(a) * 0.33, 0.50, Math.sin(a) * 0.33);
      ray.rotation.z = -Math.cos(a) * 0.25;
      ray.rotation.x = Math.sin(a) * 0.25;
      headGrp.add(ray);
    }
  }

  return headGrp;
}

function buildHeroModel(shape, accentHex) {
  const root = new THREE.Group();
  root.name = `Hero_${shape}`;
  const mats = makeMats(accentHex);

  if (shape === 'classic_cube') {
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.76, 0.76, 3, 0.14), mats.accent);
    body.position.y = 0.18;
    root.add(body);

    const screen = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.36, 0.08, 2, 0.04), mats.visor);
    screen.position.set(0, 0.24, 0.36);
    root.add(screen);

    const eyes = new THREE.Group();
    eyes.name = 'Eyes';
    const eGeo = new THREE.SphereGeometry(0.068, 10, 8);
    const eL = new THREE.Mesh(eGeo, mats.eye);
    eL.scale.set(0.95, 1.35, 0.45);
    eL.position.set(-0.14, 0.24, 0.41);
    const eR = eL.clone();
    eR.position.x = 0.14;
    eyes.add(eL, eR);
    root.add(eyes);

    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.24, 8), mats.gold);
    ant.position.set(0, 0.66, 0);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mats.gold);
    tip.position.set(0, 0.8, 0);
    root.add(ant, tip);

    const wings = new THREE.Group();
    wings.name = 'Wings';
    const pack = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.42, 0.2, 2, 0.06), mats.white);
    pack.position.set(0, 0.18, -0.42);
    wings.add(pack);
    root.add(wings);

    const { leftArm, rightArm, leftLeg, rightLeg } = buildArticulatedLimbs(mats, 'standard');
    leftArm.position.set(-0.52, 0.18, 0);
    rightArm.position.set(0.52, 0.18, 0);
    root.add(leftArm, rightArm, leftLeg, rightLeg);
    return root;
  }

  const torsoGeo = createLatheTorso(
    shape === 'sentinel' || shape === 'titan' ? 0.36 : 0.3,
    shape === 'sentinel' || shape === 'titan' ? 0.44 : 0.36,
    0.27,
    0.64
  );
  const torso = new THREE.Mesh(torsoGeo, mats.suit);
  root.add(torso);

  const chest = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.36, 0.24, 2, 0.075), mats.white);
  chest.position.set(0, 0.08, 0.18);
  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.025, 8, 16), mats.gold);
  emblemRing.position.set(0, 0.09, 0.31);
  const emblemCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 1), mats.accent);
  emblemCore.scale.set(1, 1, 0.55);
  emblemCore.position.set(0, 0.09, 0.31);
  root.add(chest, emblemRing, emblemCore);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), mats.accent);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.3;
  root.add(collar);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 18), mats.accent);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.22;
  const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.13, 0.09, 2, 0.03), mats.gold);
  buckle.position.set(0, -0.22, 0.33);
  root.add(belt, buckle);

  root.add(buildHelmetHead(mats, shape));

  const { leftArm, rightArm, leftLeg, rightLeg } = buildArticulatedLimbs(
    mats,
    shape === 'sentinel' || shape === 'titan' ? 'heavy' : 'standard'
  );
  root.add(leftArm, rightArm, leftLeg, rightLeg);

  const wings = new THREE.Group();
  wings.name = 'Wings';
  const backPack = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.42, 0.22, 2, 0.06), mats.white);
  backPack.position.set(0, 0.08, -0.28);
  wings.add(backPack);

  if (shape === 'valkyrie') {
    for (const s of [-1, 1]) {
      const wMain = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.16, 0.08, 2, 0.03), mats.accent);
      wMain.position.set(s * 0.52, 0.18, -0.32);
      wMain.rotation.z = s * -0.35;
      wMain.rotation.y = s * 0.25;
      const wSub = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.11, 0.07, 2, 0.025), mats.gold);
      wSub.position.set(s * 0.44, 0.02, -0.34);
      wSub.rotation.z = s * -0.18;
      wSub.rotation.y = s * 0.22;
      wings.add(wMain, wSub);
    }
  } else if (shape === 'sentinel') {
    for (const s of [-1, 1]) {
      const pod = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.48, 0.28, 2, 0.06), mats.accent);
      pod.position.set(s * 0.34, 0.14, -0.3);
      const thr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.16, 10), mats.gold);
      thr.position.set(s * 0.34, -0.14, -0.3);
      wings.add(pod, thr);
    }
  } else if (shape === 'striker') {
    for (const s of [-1, 1]) {
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.5, 12), mats.accent);
      jet.position.set(s * 0.24, 0.08, -0.34);
      jet.rotation.x = 0.22;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), mats.gold);
      cone.position.set(s * 0.24, 0.35, -0.28);
      cone.rotation.x = 0.22;
      wings.add(jet, cone);
    }
  } else if (shape === 'titan') {
    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.32, 0.36, 2, 0.06), mats.accent);
      pauldron.position.set(s * 0.48, 0.24, -0.04);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 0.44, 12), mats.gold);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(s * 0.48, 0.36, 0.14);
      wings.add(pauldron, barrel);
    }
  } else if (shape === 'astro') {
    for (const s of [-1, 1]) {
      const thr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.52, 12), mats.white);
      thr.position.set(s * 0.26, 0.06, -0.34);
      thr.rotation.x = 0.28;
      thr.rotation.z = -s * 0.16;
      const nozzle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mats.accent);
      nozzle.position.set(s * 0.28, -0.18, -0.44);
      const fin = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.12, 0.06, 2, 0.025), mats.gold);
      fin.position.set(s * 0.46, 0.14, -0.34);
      fin.rotation.z = -s * 0.35;
      wings.add(thr, nozzle, fin);
    }
  } else if (shape === 'jester') {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), k % 2 === 0 ? mats.accent : mats.gold);
      gem.scale.set(0.8, 1.35, 0.8);
      gem.position.set(Math.cos(a) * 0.48, 0.16, Math.sin(a) * 0.48);
      wings.add(gem);
    }
  } else if (shape === 'samurai') {
    // Twin Crossed Glowing Neon Katanas + Layered Shogun Shoulder Plates!
    for (const s of [-1, 1]) {
      const blade = new THREE.Mesh(new RoundedBoxGeometry(0.065, 1.05, 0.04, 2, 0.015), mats.gold);
      blade.position.set(s * 0.14, 0.26, -0.34);
      blade.rotation.z = s * 0.54;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 8), mats.accent);
      hilt.position.set(s * 0.44, 0.68, -0.34);
      hilt.rotation.z = s * 0.54;
      const guard = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.28, 0.30, 2, 0.04), mats.accent);
      guard.position.set(s * 0.46, 0.24, 0);
      guard.rotation.z = -s * 0.28;
      wings.add(blade, hilt, guard);
    }
  } else if (shape === 'mage') {
    // Orbiting Arcane Mana Runes + Floating Celestial Ring behind the shoulders!
    const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 28), mats.gold);
    runeRing.position.set(0, 0.22, -0.36);
    wings.add(runeRing);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), k % 2 === 0 ? mats.accent : mats.gold);
      rune.position.set(Math.cos(a) * 0.58, 0.22 + Math.sin(a) * 0.58, -0.36);
      wings.add(rune);
    }
  } else if (shape === 'rex') {
    // Heavy Cyber-Kaiju Tail + Glowing Jagged Dorsal Spine Plates!
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.88, 6), mats.accent);
    tail.position.set(0, -0.18, -0.58);
    tail.rotation.x = -Math.PI * 0.42;
    wings.add(tail);
    for (let k = 0; k < 4; k++) {
      const plate = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 4), k % 2 === 0 ? mats.gold : mats.accent);
      plate.position.set(0, 0.34 - k * 0.18, -0.36 - k * 0.09);
      plate.rotation.x = -0.85;
      wings.add(plate);
    }
  } else if (shape === 'overlord') {
    // Twin Feathered Golden-Plasma Seraph Wings + Solar Halo Core!
    const haloBack = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 8, 28), mats.gold);
    haloBack.position.set(0, 0.28, -0.36);
    wings.add(haloBack);
    for (const s of [-1, 1]) {
      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(new RoundedBoxGeometry(0.76 - f * 0.14, 0.15, 0.06, 2, 0.03), f === 1 ? mats.gold : mats.accent);
        feather.position.set(s * (0.56 - f * 0.06), 0.36 - f * 0.18, -0.34);
        feather.rotation.z = s * (-0.42 + f * 0.22);
        feather.rotation.y = s * 0.28;
        wings.add(feather);
      }
    }
  } else {
    const cape = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.58, 0.08, 2, 0.03), mats.accent);
    cape.position.set(0, -0.05, -0.36);
    cape.rotation.x = 0.22;
    wings.add(cape);
    for (const s of [-1, 1]) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.gold);
      shard.scale.set(0.65, 1.5, 0.65);
      shard.position.set(s * 0.56, 0.26, -0.2);
      wings.add(shard);
    }
  }
  root.add(wings);
  return root;
}

const HEROES = [
  { id: 'valkyrie', color: 0xff2a54 },
  { id: 'sentinel', color: 0x00e5ff },
  { id: 'striker', color: 0xffe600 },
  { id: 'phantom', color: 0xbd00ff },
  { id: 'classic_cube', color: 0x38bdf8 },
  { id: 'titan', color: 0xff9f1c },
  { id: 'astro', color: 0x00ff9d },
  { id: 'jester', color: 0xff00c8 },
  { id: 'samurai', color: 0xef4444 },
  { id: 'mage', color: 0xa855f7 },
  { id: 'rex', color: 0x22c55e },
  { id: 'overlord', color: 0xfacc15 }
];

const exporter = new GLTFExporter();

for (const hero of HEROES) {
  const model = buildHeroModel(hero.id, hero.color);
  model.updateMatrixWorld(true);
  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      model,
      (res) => resolve(res),
      (err) => reject(err),
      { binary: true }
    );
  });
  const outPath = path.join(OUT_DIR, `${hero.id}.glb`);
  fs.writeFileSync(outPath, Buffer.from(glbBuffer));
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`  ✔ Exported sculpted articulated hero: public/models/${hero.id}.glb (${kb} KB)`);
}
