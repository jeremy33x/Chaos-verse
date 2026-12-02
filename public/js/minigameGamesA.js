// Chaos Verse — Upgraded 3D Party Mini-Games (Group A: 8 Overhauled Classics)
import * as THREE from 'three';
import { sfx } from './audio.js';
import { TRIVIA_BANK } from './minigameData.js';
import { createBomb3D, createFishingTarget3D, createGem3D, createStar3D, createCoin3D, createPaintCan3D } from './minigameModels.js';

export const GAMES_GROUP_A = {
  // ==================== 1. 3D BUMPER BALLS KNOCKOUT ====================
  BUMPER_BRAWL(ctrl) {
    const DURATION = 28.0;
    const START_R = 13.8;
    const END_R = 5.4;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 21.0, z: 22.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(17.5, pal);

    // Sculpted Mario Party Sunlit Tropical Colosseum Island (Sandstone Cliff Base + Flagstone Deck + Timber Collar!)
    const islandGroup = new THREE.Group();
    const floorPbr = ctrl._makeFloorPBR('rings', pal.deck, pal.deckAlt, pal.rim);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(START_R, START_R * 0.96, 1.05, 48),
      new THREE.MeshStandardMaterial({
        map: floorPbr?.map || null,
        bumpMap: floorPbr?.bumpMap || null,
        bumpScale: 0.08,
        roughness: 0.45,
        metalness: 0.08
      })
    );
    disc.position.y = -0.525;
    disc.receiveShadow = true;

    // Tapered chiseled sandstone sea-cliff pedestal plunging into the animated ocean waves!
    const cliff = new THREE.Mesh(
      new THREE.CylinderGeometry(START_R * 0.94, START_R * 0.78, 3.6, 18),
      new THREE.MeshStandardMaterial({ color: 0xc8955c, roughness: 0.82, metalness: 0.04 })
    );
    cliff.position.y = -2.8;
    cliff.receiveShadow = true;

    const rimMat = new THREE.MeshPhysicalMaterial({ color: 0xb45309, roughness: 0.38, metalness: 0.15, clearcoat: 0.45 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(START_R, 0.3, 14, 56), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;

    const dangerRing = new THREE.Mesh(
      new THREE.RingGeometry(START_R * 0.78, START_R * 0.97, 48),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
    );
    dangerRing.rotation.x = -Math.PI / 2;
    dangerRing.position.y = 0.03;

    islandGroup.add(disc, cliff, rim, dangerRing);

    // 4 Sculpted Carnival Spring-Bumpers (Brass Base + Red/White Striped Drum + Glossy Clearcoat Gold Cap!)
    const bumpers = [];
    for (let b = 0; b < 4; b++) {
      const ba = (b / 4) * Math.PI * 2;
      const bGrp = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.88, 0.96, 0.28, 16),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.35, metalness: 0.65 })
      );
      base.position.y = 0.14;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.8, 0.78, 16),
        new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.24, clearcoat: 0.88 })
      );
      post.position.y = 0.62;
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(0.79, 0.11, 10, 22),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.2, clearcoat: 0.85 })
      );
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = 0.62;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.76, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.22, roughness: 0.18, clearcoat: 0.95 })
      );
      dome.position.y = 0.98;
      bGrp.add(base, post, stripe, dome);
      const bx = Math.cos(ba) * 4.5;
      const bz = Math.sin(ba) * 4.5;
      bGrp.position.set(bx, 0, bz);
      islandGroup.add(bGrp);
      bumpers.push({ grp: bGrp, baseX: bx, baseZ: bz, pulse: 0 });
    }

    // 6 Bobbing Red/White Nautical Sea Buoys floating in the sparkling ocean waves around the back/sides!
    for (let k = 0; k < 6; k++) {
      const ka = -Math.PI * 0.92 + (k / 5) * (Math.PI * 0.84);
      const buoy = new THREE.Group();
      const bBot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.9, 12), new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.25, clearcoat: 0.75 }));
      const bTop = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.6, 12), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 0.75 }));
      bTop.position.y = 0.72;
      const bLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.9 }));
      bLamp.position.y = 1.15;
      buoy.add(bBot, bTop, bLamp);
      buoy.position.set(Math.cos(ka) * 14.2, -3.15, Math.sin(ka) * 14.2);
      ctrl.scene.minigameGroup.add(buoy);
    }

    ctrl.scene.minigameGroup.add(islandGroup);

    // Center Turbo Knockback Golden Star
    const powerOrb = createStar3D(0xffe600, 1.15);
    powerOrb.position.set(0, 1.25, 0);
    powerOrb.visible = false;
    ctrl.scene.minigameGroup.add(powerOrb);
    let orbActive = false;
    let orbTimer = 3.2;

    const racers = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2 + Math.PI / 4;
      // Mount every pilot atop an iconic Mario Party Giant Striped Rolling 3D Bumper Ball!
      ctrl._equipHeroGear(p.id, 'bumper_ball');
      const bubble = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.22, 24),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.75, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
      );
      bubble.rotation.x = -Math.PI / 2;
      ctrl.scene.minigameGroup.add(bubble);
      const shadow = ctrl._createDropShadow(1.15);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 5.8,
        y: 0.22,
        z: Math.sin(a) * 5.8,
        vx: 0,
        vy: 0,
        vz: 0,
        r: 1.18,
        dashCd: 0,
        turboTimer: 0,
        kos: 0,
        lastHitBy: null,
        lastHitTime: 0,
        alive: true,
        score: 100,
        bubble,
        shadow
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.22);
        r.bubble.position.set(r.x, 0.08, r.z);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      const curR = START_R - (START_R - END_R) * Math.min(1, elapsed / DURATION);
      const scaleR = curR / START_R;
      islandGroup.scale.set(scaleR, 1, scaleR);
      dangerRing.material.opacity = 0.18 + Math.sin(elapsed * 8) * 0.12;

      // Spawn/animate Center Turbo Orb
      if (!orbActive) {
        orbTimer -= dt;
        if (orbTimer <= 0) {
          orbActive = true;
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * (curR * 0.45);
          powerOrb.position.set(Math.cos(ang) * rad, 1.15, Math.sin(ang) * rad);
          powerOrb.visible = true;
          ctrl.scene.spawn3DShockwave({ x: powerOrb.position.x, y: 0.1, z: powerOrb.position.z }, '#ffe600');
        }
      } else {
        powerOrb.rotation.y += 4.2 * dt;
        powerOrb.position.y = 1.15 + Math.sin(elapsed * 6) * 0.24;
      }

      racers.forEach((r) => {
        const pv = ctrl.scene.playerVisuals[r.pilot.id];
        if (!r.alive) {
          r.vy -= 28 * dt;
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.z += r.vz * dt;
          if (pv) {
            pv.group.position.set(r.x, r.y, r.z);
            pv.group.rotation.x += 6.5 * dt;
            pv.group.rotation.z += 5.2 * dt;
          }
          r.bubble.visible = false;
          r.shadow.visible = false;
          return;
        }

        if (r.dashCd > 0) r.dashCd -= dt;
        if (r.turboTimer > 0) {
          r.turboTimer -= dt;
          r.bubble.material.emissive.setHex(0xffe600);
          r.bubble.scale.setScalar(1.16 + Math.sin(elapsed * 18) * 0.06);
        } else {
          r.bubble.material.emissive.setHex(r.pilot.color);
          r.bubble.scale.setScalar(1.0);
        }

        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.15;
            const len = Math.hypot(dx, dz);
            const bx = len > 0.1 ? dx / len : -r.x / Math.max(0.5, Math.hypot(r.x, r.z));
            const bz = len > 0.1 ? dz / len : -r.z / Math.max(0.5, Math.hypot(r.x, r.z));
            const boost = r.turboTimer > 0 ? 22.5 : 18.0;
            r.vx += bx * boost;
            r.vz += bz * boost;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.2, z: r.z }, r.turboTimer > 0 ? '#ffe600' : r.pilot.hex);
          }
        } else {
          const distC = Math.hypot(r.x, r.z);
          if (distC > curR * 0.62) {
            dx = -r.x / Math.max(0.1, distC);
            dz = -r.z / Math.max(0.1, distC);
          } else if (orbActive && Math.hypot(powerOrb.position.x - r.x, powerOrb.position.z - r.z) < 6.0) {
            const ox = powerOrb.position.x - r.x;
            const oz = powerOrb.position.z - r.z;
            const od = Math.max(0.1, Math.hypot(ox, oz));
            dx = ox / od;
            dz = oz / od;
          } else {
            let tgt = null;
            let bestD = Infinity;
            racers.forEach((o) => {
              if (!o.alive || o === r) return;
              const d = Math.hypot(o.x - r.x, o.z - r.z);
              if (d < bestD) { bestD = d; tgt = o; }
            });
            if (tgt) {
              dx = (tgt.x - r.x) / Math.max(0.1, bestD);
              dz = (tgt.z - r.z) / Math.max(0.1, bestD);
              if (bestD < 4.8 && r.dashCd <= 0 && Math.random() < 0.05) {
                r.dashCd = 1.75;
                r.vx += dx * 15.5;
                r.vz += dz * 15.5;
                ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.2, z: r.z }, r.pilot.hex);
              }
            }
          }
        }

        const accel = r.turboTimer > 0 ? 35 : 29;
        r.vx += dx * accel * dt;
        r.vz += dz * accel * dt;
        r.vx *= Math.pow(0.15, dt);
        r.vz *= Math.pow(0.15, dt);
        r.x += r.vx * dt;
        r.z += r.vz * dt;

        // Pickup Turbo Orb
        if (orbActive && Math.hypot(r.x - powerOrb.position.x, r.z - powerOrb.position.z) < 1.9) {
          orbActive = false;
          powerOrb.visible = false;
          orbTimer = 4.6;
          r.turboTimer = 4.5;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: r.x, y: 1.2, z: r.z }, 0xffe600, 22);
          ctrl._spawnPopup(r.x, 2.5, r.z, '⚡ TURBO!', '#ffe600');
        }

        // Pinball Bumper Collisions!
        bumpers.forEach((bm) => {
          const bwx = bm.baseX * scaleR;
          const bwz = bm.baseZ * scaleR;
          const bdx = r.x - bwx;
          const bdz = r.z - bwz;
          const bd = Math.hypot(bdx, bdz);
          const minB = r.r + 0.85 * scaleR;
          if (bd > 0 && bd < minB) {
            const nx = bdx / bd;
            const nz = bdz / bd;
            r.x = bwx + nx * minB;
            r.z = bwz + nz * minB;
            r.vx = nx * 16.5;
            r.vz = nz * 16.5;
            bm.pulse = 0.25;
            sfx.pongHit();
            ctrl.scene.spawn3DShockwave({ x: bwx, y: 0.4, z: bwz }, '#ff00c8');
          }
        });

        ctrl._syncMech3D(r, dt, 0.22);
        r.bubble.position.set(r.x, 0.08, r.z);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      bumpers.forEach((bm) => {
        if (bm.pulse > 0) {
          bm.pulse = Math.max(0, bm.pulse - dt);
          bm.grp.scale.setScalar(1 + bm.pulse * 1.4);
        } else {
          bm.grp.scale.setScalar(1);
        }
      });

      // Elastic 3D Bumper Collisions!
      for (let i = 0; i < racers.length; i++) {
        const a = racers[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < racers.length; j++) {
          const b = racers[j];
          if (!b.alive) continue;
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz);
          const minD = a.r + b.r;
          if (dist > 0 && dist < minD) {
            const nx = dx / dist;
            const nz = dz / dist;
            const overlap = minD - dist;
            a.x -= nx * overlap * 0.5;
            a.z -= nz * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.z += nz * overlap * 0.5;
            if (ctrl.areTeammates(a.pilot, b.pilot)) continue;
            const relV = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
            const baseImp = Math.max(13.5, relV * 1.55);
            const impOnB = baseImp * (a.turboTimer > 0 ? 1.55 : 1.0);
            const impOnA = baseImp * (b.turboTimer > 0 ? 1.55 : 1.0);
            a.vx -= nx * impOnA;
            a.vz -= nz * impOnA;
            b.vx += nx * impOnB;
            b.vz += nz * impOnB;
            a.lastHitBy = b;
            a.lastHitTime = elapsed;
            b.lastHitBy = a;
            b.lastHitTime = elapsed;
            sfx.diceLand(3);
            ctrl.scene.triggerShake(0.3, 0.16);
            ctrl.scene.spawn3DBurst({ x: (a.x + b.x) / 2, y: 1.0, z: (a.z + b.z) / 2 }, 0xffe600, 14);
          }
        }
      }

      let aliveCount = 0;
      racers.forEach((r) => {
        if (!r.alive) return;
        if (Math.hypot(r.x, r.z) > curR + 0.35) {
          r.alive = false;
          r.vy = 2.8;
          r.score = Math.round(16 + (elapsed / DURATION) * 68 + r.kos * 8);
          if (r.lastHitBy && r.lastHitBy.alive && elapsed - r.lastHitTime < 3.0) {
            r.lastHitBy.kos += 1;
          }
          sfx.laserHit();
          ctrl.scene.triggerShake(0.45, 0.25);
          ctrl.scene.spawn3DBurst({ x: r.x, y: 0.6, z: r.z }, r.pilot.color, 28);
          ctrl._spawnPopup(r.x, 2.4, r.z, '💥 KO!', '#ff2a54');
        } else {
          aliveCount++;
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.alive ? (r.kos > 0 ? `IN · ${r.kos} KO` : r.turboTimer > 0 ? '⚡ TURBO' : 'IN') : 'KO!',
          out: !r.alive
        }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        racers.forEach((r) => {
          if (r.alive) {
            const cBonus = Math.round((1 - Math.min(1, Math.hypot(r.x, r.z) / curR)) * 12);
            scores.set(r.pilot.id, Math.min(100, (aliveCount === 1 ? 98 : 82) + cBonus + r.kos * 6));
          } else {
            scores.set(r.pilot.id, Math.min(92, r.score));
          }
        });
        ctrl._finishPartyMatch(scores, '🏐 KNOCKOUT COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 2. 3D CRUMBLE FLOOR LEAP (WITH REAL 3D JUMP!) ====================
  HEX_COLLAPSE(ctrl) {
    const DURATION = 28.0;
    const COLS = 6;
    const ROWS = 5;
    const SIZE = 2.65;
    const GAP = 0.24;
    const STEP = SIZE + GAP;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 19.0, z: 18.2 }, { x: 0, y: 0, z: 0.4 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(14.0, pal);

    // Shimmering Abyss + Floating Ancient Sky-Ruin Columns & Glowing Arcane Braziers!
    const abyss = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16, 0.5, 32),
      new THREE.MeshStandardMaterial({ color: pal.rim, emissive: pal.rim, emissiveIntensity: 0.55, transparent: true, opacity: 0.32 })
    );
    abyss.position.y = -6.8;
    ctrl.scene.minigameGroup.add(abyss);
    const ruinStone = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72 });
    const brazierFire = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    [[-10.8, -8.8], [10.8, -8.8], [-11.4, 0], [11.4, 0]].forEach(([rx, rz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 6.2, 8), ruinStone);
      col.position.set(rx, -1.2, rz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.36, 1.7), ruinStone);
      cap.position.set(rx, 2.0, rz);
      const fire = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), brazierFire);
      fire.position.set(rx, 2.65, rz);
      ctrl.scene.minigameGroup.add(col, cap, fire);
    });

    const cells = [];
    const baseMatA = new THREE.MeshStandardMaterial({ color: pal.tile, roughness: 0.38, metalness: 0.16 });
    const baseMatB = new THREE.MeshStandardMaterial({ color: pal.deckAlt, roughness: 0.42, metalness: 0.16 });
    const warnMat = new THREE.MeshStandardMaterial({ color: 0xff6b00, emissive: 0xff3b00, emissiveIntensity: 1.35, roughness: 0.25 });

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = (c - (COLS - 1) / 2) * STEP;
        const z = (r - (ROWS - 1) / 2) * STEP;
        const baseMat = (r + c) % 2 === 0 ? baseMatA : baseMatB;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(SIZE, 0.65, SIZE), baseMat);
        mesh.position.set(x, -0.33, z);
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        ctrl.scene.minigameGroup.add(mesh);
        cells.push({ r, c, x, z, mesh, baseMat, state: 'solid', timer: 0, fallVy: 0 });
      }
    }

    const halfW = ((COLS - 1) * STEP + SIZE) / 2;
    const halfD = ((ROWS - 1) * STEP + SIZE) / 2;

    // Bonus floating Faceted Gold Gems to reward daring jumps!
    const gems = [];
    const spawnGem = () => {
      const solid = cells.filter((c) => c.state === 'solid');
      if (!solid.length) return;
      const cell = solid[Math.floor(Math.random() * solid.length)];
      const mesh = createGem3D(0xffe600, 1.05);
      mesh.position.set(cell.x, 1.35, cell.z);
      ctrl.scene.minigameGroup.add(mesh);
      gems.push({ x: cell.x, z: cell.z, mesh, life: 5.5 });
    };
    spawnGem();
    spawnGem();

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.1,
      y: 0.2,
      z: i % 2 === 0 ? -1.8 : 1.8,
      vx: 0,
      vy: 0,
      vz: 0,
      jumpH: 0,
      jumpVy: 0,
      gems: 0,
      alive: true,
      score: 100,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let waveTimer = 0.85;
    let gemTimer = 3.0;
    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      waveTimer -= dt;
      if (waveTimer <= 0) {
        const solid = cells.filter((c) => c.state === 'solid');
        const count = Math.min(Math.max(0, solid.length - 5), 2 + Math.floor(elapsed / 3.0));
        for (let k = 0; k < count; k++) {
          const pick = solid.splice(Math.floor(Math.random() * solid.length), 1)[0];
          if (pick) {
            pick.state = 'warn';
            pick.timer = 1.05;
            pick.mesh.material = warnMat;
          }
        }
        waveTimer = Math.max(0.45, 0.96 - elapsed * 0.032);
      }

      gemTimer -= dt;
      if (gemTimer <= 0 && gems.length < 3) {
        spawnGem();
        gemTimer = 2.6;
      }

      cells.forEach((cell) => {
        if (cell.state === 'warn') {
          cell.timer -= dt;
          cell.mesh.position.x = cell.x + (Math.random() - 0.5) * 0.16;
          cell.mesh.position.z = cell.z + (Math.random() - 0.5) * 0.16;
          if (cell.timer <= 0) {
            cell.state = 'gone';
            cell.timer = 3.0;
            cell.fallVy = -1.5;
          }
        } else if (cell.state === 'gone') {
          cell.timer -= dt;
          cell.fallVy -= 24 * dt;
          cell.mesh.position.y += cell.fallVy * dt;
          cell.mesh.rotation.x += 2.2 * dt;
          cell.mesh.rotation.z += 1.6 * dt;
          if (cell.timer <= 0) {
            cell.state = 'solid';
            cell.mesh.material = cell.baseMat;
            cell.mesh.position.set(cell.x, -0.33, cell.z);
            cell.mesh.rotation.set(0, 0, 0);
          }
        }
      });

      for (let i = gems.length - 1; i >= 0; i--) {
        const g = gems[i];
        g.life -= dt;
        g.mesh.rotation.y += 4 * dt;
        g.mesh.position.y = 1.35 + Math.sin(elapsed * 5 + i) * 0.25;
        if (g.life <= 0) {
          ctrl.scene.minigameGroup.remove(g.mesh);
          gems.splice(i, 1);
        }
      }

      let aliveCount = 0;
      racers.forEach((r) => {
        const pv = ctrl.scene.playerVisuals[r.pilot.id];
        if (!r.alive) {
          r.vy -= 28 * dt;
          r.y += r.vy * dt;
          if (pv) {
            pv.group.position.set(r.x, r.y, r.z);
            pv.group.rotation.x += 5 * dt;
          }
          r.shadow.visible = false;
          return;
        }

        const standingCell = cells.find(
          (c) => Math.abs(r.x - c.x) <= SIZE * 0.54 && Math.abs(r.z - c.z) <= SIZE * 0.54
        );

        let dx = 0;
        let dz = 0;
        let wantJump = false;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantJump = ctrl._consumeDash(r.pilot.id);
        } else {
          // Smart AI seeks solid tiles or nearby gems, and jumps over gaps!
          let targetCell = standingCell && standingCell.state === 'solid' ? standingCell : null;
          if (!targetCell) {
            let bestD = Infinity;
            cells.forEach((c) => {
              if (c.state !== 'solid') return;
              const d = Math.hypot(c.x - r.x, c.z - r.z);
              if (d < bestD) { bestD = d; targetCell = c; }
            });
            if (bestD > 3.2 && r.jumpH <= 0.01) wantJump = true;
          } else if (gems.length) {
            const g = gems[0];
            const gCell = cells.find((c) => c.state === 'solid' && Math.hypot(c.x - g.x, c.z - g.z) < 0.8);
            if (gCell && Math.hypot(g.x - r.x, g.z - r.z) < 5.5) targetCell = gCell;
          }
          if (targetCell) {
            const tx = targetCell.x - r.x;
            const tz = targetCell.z - r.z;
            const d = Math.hypot(tx, tz);
            if (d > 0.3) { dx = tx / d; dz = tz / d; }
          }
        }

        if (wantJump && r.jumpH <= 0.02) {
          r.jumpVy = 11.2;
          sfx.hop();
          ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.08, z: r.z }, r.pilot.hex);
        }

        // 3D Jump Arc Physics!
        if (r.jumpH > 0 || r.jumpVy > 0) {
          r.jumpVy -= 28 * dt;
          r.jumpH = Math.max(0, r.jumpH + r.jumpVy * dt);
          if (r.jumpH === 0) r.jumpVy = 0;
        }

        const moveSpeed = r.jumpH > 0 ? 10.6 : 9.2;
        r.vx = dx * moveSpeed;
        r.vz = dz * moveSpeed;
        r.x = Math.max(-halfW + 0.4, Math.min(halfW - 0.4, r.x + r.vx * dt));
        r.z = Math.max(-halfD + 0.4, Math.min(halfD - 0.4, r.z + r.vz * dt));

        // Collect floating gems!
        for (let gi = gems.length - 1; gi >= 0; gi--) {
          const g = gems[gi];
          if (Math.hypot(r.x - g.x, r.z - g.z) < 1.35) {
            r.gems += 1;
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: g.x, y: 1.3, z: g.z }, 0xffe600, 14);
            ctrl._spawnPopup(g.x, 2.3, g.z, '💎 +10!', '#ffe600');
            ctrl.scene.minigameGroup.remove(g.mesh);
            gems.splice(gi, 1);
          }
        }

        // Only fall if on the ground over a missing tile!
        const under = cells.find(
          (c) => Math.abs(r.x - c.x) <= SIZE * 0.56 && Math.abs(r.z - c.z) <= SIZE * 0.56
        );
        if (r.jumpH <= 0.05 && (!under || under.state === 'gone')) {
          r.alive = false;
          r.vy = 1.0;
          r.score = Math.round(18 + (elapsed / DURATION) * 65 + r.gems * 10);
          sfx.trap();
          ctrl.scene.spawn3DBurst({ x: r.x, y: 0.2, z: r.z }, r.pilot.color, 18);
        } else {
          aliveCount++;
          ctrl._syncMech3D(r, dt, 0.2 + r.jumpH);
          r.shadow.visible = Boolean(under && under.state !== 'gone');
          ctrl._syncDropShadow(r.shadow, r.x, r.z, r.jumpH);
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.alive ? (r.gems > 0 ? `SAFE · 💎${r.gems}` : 'SAFE') : 'FELL!',
          out: !r.alive
        }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        racers.forEach((r) => {
          scores.set(
            r.pilot.id,
            r.alive ? Math.min(100, (aliveCount === 1 ? 94 : 84) + r.gems * 8) : Math.min(92, r.score)
          );
        });
        ctrl._finishPartyMatch(scores, '🧱 CRUMBLE FLOOR SURVIVED!');
      }
    }, syncStart);
  },

  // ==================== 3. 3D LASER & METEOR GAUNTLET ====================
  HAZARD_GAUNTLET(ctrl) {
    const DURATION = 30.0;
    const W = 24.5;
    const D = 18.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.0, z: 22.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'checker');
    ctrl._buildStadiumBackdrop(18.0, pal);

    // Sunlit Ancient Golden Temple Colonnade Archway behind the courtyard!
    const templeStone = new THREE.MeshStandardMaterial({ color: 0xd9c29c, roughness: 0.78 });
    const templeGold = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.65, clearcoat: 0.8 });
    [-7.5, -3.2, 3.2, 7.5].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 5.2, 10), templeStone);
      col.position.set(px, 2.5, -D / 2 - 1.35);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), templeGold);
      cap.position.set(px, 5.2, -D / 2 - 1.35);
      ctrl.scene.minigameGroup.add(col, cap);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.85, 1.4), templeStone);
    lintel.position.set(0, 5.8, -D / 2 - 1.35);
    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.35, 18), templeGold);
    sunDisc.rotation.x = Math.PI / 2;
    sunDisc.position.set(0, 6.2, -D / 2 - 0.62);
    ctrl.scene.minigameGroup.add(lintel, sunDisc);

    // Central rotating low laser sweeper (can be jumped over!)
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.2, 1.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xff2a54, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.3 })
    );
    hub.position.y = 0.7;
    ctrl.scene.minigameGroup.add(hub);

    const beamPivot = new THREE.Group();
    beamPivot.position.y = 0.62;
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 17.5, 10),
      new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff1144, emissiveIntensity: 1.8 })
    );
    beamMesh.rotation.z = Math.PI / 2;
    beamPivot.add(beamMesh);
    [-8.75, 8.75].forEach((tx) => {
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffe600 })
      );
      tip.position.x = tx;
      beamPivot.add(tip);
    });
    ctrl.scene.minigameGroup.add(beamPivot);

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.8,
      y: 0.2,
      z: i % 2 === 0 ? -3.8 : 3.8,
      vx: 0,
      vz: 0,
      jumpH: 0,
      jumpVy: 0,
      hp: 3,
      invuln: 0,
      stars: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    const meteors = [];
    const pickups = [];

    const spawnMeteor = () => {
      const tx = (Math.random() - 0.5) * (W - 3.0);
      const tz = (Math.random() - 0.5) * (D - 3.0);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.1, 1.55, 24),
        new THREE.MeshBasicMaterial({ color: 0xff2a54, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(tx, 0.06, tz);
      const fillDisc = new THREE.Mesh(
        new THREE.CircleGeometry(1.45, 24),
        new THREE.MeshBasicMaterial({ color: 0xff5500, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      fillDisc.rotation.x = -Math.PI / 2;
      fillDisc.position.set(tx, 0.05, tz);
      fillDisc.scale.setScalar(0.15);
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.92, 0),
        new THREE.MeshStandardMaterial({ color: 0xff5500, emissive: 0xff2200, emissiveIntensity: 1.4, roughness: 0.4 })
      );
      rock.position.set(tx, 16, tz);
      ctrl.scene.minigameGroup.add(ring, fillDisc, rock);
      meteors.push({ x: tx, z: tz, y: 16, ring, fillDisc, rock, r: 1.65 });
    };

    const spawnPickup = () => {
      const px = (Math.random() - 0.5) * (W - 3.5);
      const pz = (Math.random() - 0.5) * (D - 3.5);
      const star = createStar3D(0xffe600, 1.0);
      star.position.set(px, 1.1, pz);
      ctrl.scene.minigameGroup.add(star);
      pickups.push({ x: px, z: pz, mesh: star });
    };
    spawnPickup();
    spawnPickup();

    let elapsed = 0;
    let meteorTimer = 0.6;
    let starTimer = 2.2;
    let sweepAngle = 0;

    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '♥♥♥' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      const sweepSpeed = 1.05 + elapsed * 0.055;
      sweepAngle += sweepSpeed * dt;
      beamPivot.rotation.y = sweepAngle;
      const beamDirX = Math.cos(-sweepAngle);
      const beamDirZ = Math.sin(-sweepAngle);

      meteorTimer -= dt;
      if (meteorTimer <= 0) {
        spawnMeteor();
        meteorTimer = Math.max(0.32, 0.72 - elapsed * 0.02);
      }

      starTimer -= dt;
      if (starTimer <= 0 && pickups.length < 3) {
        spawnPickup();
        starTimer = 2.3;
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.y -= 17.0 * dt;
        m.rock.position.y = Math.max(0.5, m.y);
        m.rock.rotation.x += 5 * dt;
        m.rock.rotation.z += 4 * dt;
        const pulse = 1 + Math.sin(elapsed * 22) * 0.08;
        m.ring.scale.set(pulse, pulse, 1);
        const dropFrac = Math.max(0.15, Math.min(1, 1 - (m.y - 0.6) / 15.4));
        if (m.fillDisc) m.fillDisc.scale.setScalar(dropFrac);
        if (m.y <= 0.6) {
          ctrl.scene.spawn3DBurst({ x: m.x, y: 0.6, z: m.z }, 0xff5500, 18);
          ctrl.scene.spawn3DShockwave({ x: m.x, y: 0.1, z: m.z }, '#ff2a54');
          racers.forEach((r) => {
            if (r.hp > 0 && r.invuln <= 0 && Math.hypot(r.x - m.x, r.z - m.z) < m.r + 0.55) {
              r.hp -= 1;
              r.invuln = 1.15;
              sfx.laserHit();
              ctrl.scene.triggerShake(0.32, 0.18);
              ctrl._spawnPopup(r.x, 2.4, r.z, '☄️ -1 ♥', '#ff2a54');
            }
          });
          ctrl.scene.minigameGroup.remove(m.ring, m.fillDisc, m.rock);
          meteors.splice(i, 1);
        }
      }

      pickups.forEach((p, idx) => {
        p.mesh.rotation.y += 3.8 * dt;
        p.mesh.position.y = 1.05 + Math.sin(elapsed * 5 + idx) * 0.25;
      });

      let aliveCount = 0;
      racers.forEach((r) => {
        if (r.hp <= 0) {
          r.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[r.pilot.id];
          if (pv) pv.group.position.y = -5;
          return;
        }
        aliveCount++;
        if (r.invuln > 0) r.invuln -= dt;

        // Distance to rotating laser beam
        const proj = r.x * beamDirX + r.z * beamDirZ;
        const perp = Math.abs(-r.x * beamDirZ + r.z * beamDirX);
        const nearBeam = Math.abs(proj) < 8.8 && perp < 1.15;

        let dx = 0;
        let dz = 0;
        let wantJump = false;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantJump = ctrl._consumeDash(r.pilot.id);
        } else {
          if (pickups.length) {
            const p = pickups[0];
            const dist = Math.max(0.1, Math.hypot(p.x - r.x, p.z - r.z));
            dx = (p.x - r.x) / dist;
            dz = (p.z - r.z) / dist;
          }
          meteors.forEach((m) => {
            if (m.y < 10) {
              const d = Math.hypot(r.x - m.x, r.z - m.z);
              if (d < 3.6 && d > 0.05) {
                dx += ((r.x - m.x) / d) * 2.4;
                dz += ((r.z - m.z) / d) * 2.4;
              }
            }
          });
          if (Math.abs(proj) < 8.8 && perp < 2.0 && r.jumpH <= 0.02 && Math.random() < 0.25) wantJump = true;
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        if (wantJump && r.jumpH <= 0.02) {
          r.jumpVy = 11.4;
          sfx.hop();
        }
        if (r.jumpH > 0 || r.jumpVy > 0) {
          r.jumpVy -= 29 * dt;
          r.jumpH = Math.max(0, r.jumpH + r.jumpVy * dt);
          if (r.jumpH === 0) r.jumpVy = 0;
        }

        r.vx = dx * 9.5;
        r.vz = dz * 9.5;
        r.x = Math.max(-W / 2 + 1.1, Math.min(W / 2 - 1.1, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 1.1, Math.min(D / 2 - 1.1, r.z + r.vz * dt));
        // Push out of center hub
        const hc = Math.hypot(r.x, r.z);
        if (hc < 1.8 && hc > 0.01) { r.x = (r.x / hc) * 1.8; r.z = (r.z / hc) * 1.8; }

        // Rotating laser collision (jump over it!)
        if (nearBeam && r.jumpH < 0.95 && r.invuln <= 0) {
          r.hp -= 1;
          r.invuln = 1.15;
          sfx.laserHit();
          ctrl.scene.triggerShake(0.32, 0.18);
          ctrl.scene.spawn3DBurst({ x: r.x, y: 0.8, z: r.z }, 0xff2a54, 16);
          ctrl._spawnPopup(r.x, 2.4, r.z, '⚡ -1 ♥', '#ff2a54');
        }

        for (let pi = pickups.length - 1; pi >= 0; pi--) {
          const p = pickups[pi];
          if (Math.hypot(r.x - p.x, r.z - p.z) < 1.35) {
            r.stars += 1;
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: p.x, y: 1.0, z: p.z }, 0xffe600, 14);
            ctrl._spawnPopup(p.x, 2.2, p.z, '★ +14!', '#ffe600');
            ctrl.scene.minigameGroup.remove(p.mesh);
            pickups.splice(pi, 1);
          }
        }

        ctrl._syncMech3D(r, dt, 0.2 + r.jumpH);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, r.jumpH);
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.hp > 0 ? `${'♥'.repeat(r.hp)} ★${r.stars}` : 'KO!',
          out: r.hp <= 0
        }))
      );

      if (elapsed >= DURATION || aliveCount === 0) {
        const scores = new Map();
        racers.forEach((r) => {
          scores.set(r.pilot.id, Math.max(10, Math.min(100, r.hp * 22 + r.stars * 14)));
        });
        ctrl._finishPartyMatch(scores, '☄️ GAUNTLET COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 4. 3D TREASURE RUSH BRAWL (WITH TACKLE STEAL!) ====================
  TREASURE_RUSH(ctrl) {
    const DURATION = 30.0;
    const W = 25.5;
    const D = 19.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.5, z: 23.0 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'checker');
    ctrl._buildStadiumBackdrop(18.5, pal);

    // Sunlit Ancient Golden Temple Colonnade Archway behind the courtyard!
    const templeStone = new THREE.MeshStandardMaterial({ color: 0xd9c29c, roughness: 0.78 });
    const templeGold = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.65, clearcoat: 0.8 });
    [-7.5, -3.2, 3.2, 7.5].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 5.2, 10), templeStone);
      col.position.set(px, 2.5, -D / 2 - 1.35);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), templeGold);
      cap.position.set(px, 5.2, -D / 2 - 1.35);
      ctrl.scene.minigameGroup.add(col, cap);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.85, 1.4), templeStone);
    lintel.position.set(0, 5.8, -D / 2 - 1.35);
    const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.35, 18), templeGold);
    sunDisc.rotation.x = Math.PI / 2;
    sunDisc.position.set(0, 6.2, -D / 2 - 0.62);
    ctrl.scene.minigameGroup.add(lintel, sunDisc);

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.8,
      y: 0.2,
      z: i % 2 === 0 ? -3.0 : 3.0,
      vx: 0,
      vz: 0,
      dashCd: 0,
      stun: 0,
      magnetTimer: 0,
      coins: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    // Floating 3D Coin Magnet Power-Up (spawns at 5s!)
    const magnetMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.65, 0.22, 10, 20, Math.PI * 1.45),
      new THREE.MeshStandardMaterial({ color: 0xff00c8, emissive: 0xff00c8, emissiveIntensity: 1.5, metalness: 0.5 })
    );
    magnetMesh.visible = false;
    ctrl.scene.minigameGroup.add(magnetMesh);
    let magnetActive = false;
    let magnetSpawned = false;

    const items = [];
    const spawnLoot = (kind, fx = null, fz = null) => {
      const x = fx ?? (Math.random() - 0.5) * (W - 3.0);
      const z = fz ?? (Math.random() - 0.5) * (D - 3.0);
      let mesh;
      let val = 6;
      if (kind === 'chest') {
        mesh = createFishingTarget3D('chest', 1);
        val = 18;
      } else if (kind === 'bomb') {
        mesh = createBomb3D(0.95);
        val = -12;
      } else {
        mesh = createCoin3D(1.05);
        val = 6;
      }
      mesh.position.set(x, 0.9, z);
      ctrl.scene.minigameGroup.add(mesh);
      items.push({ kind, x, z, vx: kind === 'bomb' ? (Math.random() - 0.5) * 4.5 : 0, vz: kind === 'bomb' ? (Math.random() - 0.5) * 4.5 : 0, val, mesh });
    };

    for (let i = 0; i < 10; i++) spawnLoot('coin');
    spawnLoot('chest');
    spawnLoot('bomb');
    spawnLoot('bomb');

    let elapsed = 0;
    let jackpotDropped = false;
    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '0 pts' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      // Spawn Coin Magnet Power-Up at 5.5s!
      if (!magnetSpawned && elapsed >= 5.5) {
        magnetSpawned = true;
        magnetActive = true;
        magnetMesh.position.set((Math.random() - 0.5) * 8, 1.2, (Math.random() - 0.5) * 6);
        magnetMesh.visible = true;
        ctrl.scene.spawn3DShockwave({ x: magnetMesh.position.x, y: 0.15, z: magnetMesh.position.z }, '#ff00c8');
      }
      if (magnetActive) {
        magnetMesh.rotation.y += 4.5 * dt;
        magnetMesh.position.y = 1.2 + Math.sin(elapsed * 6) * 0.25;
      }

      // Active Magnet Halo Pulse Ring around whoever holds the Coin Magnet!
      const magHolder = racers.find((r) => r.magnetTimer > 0);
      if (magHolder) {
        if (!magnetMesh.userData.halo) {
          const halo = new THREE.Mesh(
            new THREE.RingGeometry(2.2, 2.6, 32),
            new THREE.MeshBasicMaterial({ color: 0xff00c8, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
          );
          halo.rotation.x = -Math.PI / 2;
          ctrl.scene.minigameGroup.add(halo);
          magnetMesh.userData.halo = halo;
        }
        magnetMesh.userData.halo.visible = true;
        magnetMesh.userData.halo.position.set(magHolder.x, 0.14, magHolder.z);
        magnetMesh.userData.halo.scale.setScalar(0.92 + Math.sin(elapsed * 14) * 0.12);
      } else if (magnetMesh.userData.halo) {
        magnetMesh.userData.halo.visible = false;
      }

      // Mid-match Jackpot Chest Drop!
      if (!jackpotDropped && elapsed >= DURATION * 0.5) {
        jackpotDropped = true;
        spawnLoot('chest', 0, 0);
        spawnLoot('coin', -2, 0);
        spawnLoot('coin', 2, 0);
        spawnLoot('coin', 0, -2);
        spawnLoot('coin', 0, 2);
        sfx.star();
        ctrl.scene.spawn3DShockwave({ x: 0, y: 0.15, z: 0 }, '#ffe600');
      }

      items.forEach((it, idx) => {
        it.mesh.rotation.y += (it.kind === 'coin' ? 4.5 : 2.5) * dt;
        it.mesh.position.y = 0.88 + Math.sin(elapsed * 5 + idx) * 0.2;
        if (it.kind === 'bomb') {
          it.x += it.vx * dt;
          it.z += it.vz * dt;
          if (Math.abs(it.x) > W / 2 - 1.2) it.vx *= -1;
          if (Math.abs(it.z) > D / 2 - 1.2) it.vz *= -1;
          it.mesh.position.x = it.x;
          it.mesh.position.z = it.z;
        }
      });

      racers.forEach((r) => {
        if (r.dashCd > 0) r.dashCd -= dt;
        if (r.magnetTimer > 0) {
          r.magnetTimer -= dt;
          items.forEach((it) => {
            if (it.kind === 'bomb') return;
            const dxm = r.x - it.x;
            const dzm = r.z - it.z;
            const dm = Math.hypot(dxm, dzm);
            if (dm < 6.2 && dm > 0.1) {
              it.x += (dxm / dm) * 11.5 * dt;
              it.z += (dzm / dm) * 11.5 * dt;
              it.mesh.position.x = it.x;
              it.mesh.position.z = it.z;
            }
          });
        }
        if (magnetActive && Math.hypot(r.x - magnetMesh.position.x, r.z - magnetMesh.position.z) < 1.6) {
          magnetActive = false;
          magnetMesh.visible = false;
          r.magnetTimer = 4.8;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: r.x, y: 1.2, z: r.z }, 0xff00c8, 22);
          ctrl._spawnPopup(r.x, 2.5, r.z, '🧲 MAGNET!', '#ff00c8');
        }
        if (r.stun > 0) {
          r.stun -= dt;
          r.vx *= Math.pow(0.05, dt);
          r.vz *= Math.pow(0.05, dt);
          r.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, r.x + r.vx * dt));
          r.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, r.z + r.vz * dt));
          ctrl._syncMech3D(r, dt, 0.2);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
          return;
        }

        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.2;
            const len = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / len) * 18.0;
            r.vz += (dz / len) * 18.0;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, r.pilot.hex);
          }
        } else {
          let best = null;
          let bestScore = -Infinity;
          items.forEach((it) => {
            if (it.kind === 'bomb') return;
            const d = Math.hypot(it.x - r.x, it.z - r.z);
            const sc = it.val / (d + 1.1);
            if (sc > bestScore) { bestScore = sc; best = it; }
          });
          if (best) {
            const d = Math.max(0.1, Math.hypot(best.x - r.x, best.z - r.z));
            dx = (best.x - r.x) / d;
            dz = (best.z - r.z) / d;
          }
          items.forEach((it) => {
            if (it.kind !== 'bomb') return;
            const d = Math.hypot(r.x - it.x, r.z - it.z);
            if (d < 2.6 && d > 0.05) { dx += ((r.x - it.x) / d) * 2.2; dz += ((r.z - it.z) / d) * 2.2; }
          });
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        r.vx += dx * 32 * dt;
        r.vz += dz * 32 * dt;
        r.vx *= Math.pow(0.08, dt);
        r.vz *= Math.pow(0.08, dt);
        r.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, r.z + r.vz * dt));

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (Math.hypot(r.x - it.x, r.z - it.z) < 1.35) {
            r.coins = Math.max(0, r.coins + it.val);
            if (it.kind === 'bomb') {
              r.stun = 0.65;
              sfx.trap();
              ctrl.scene.triggerShake(0.32, 0.2);
              ctrl.scene.spawn3DBurst({ x: it.x, y: 0.9, z: it.z }, 0xff2a54, 22);
              ctrl._spawnPopup(it.x, 2.2, it.z, '💣 -12!', '#ff2a54');
            } else {
              if (it.kind === 'chest') sfx.star();
              else sfx.coin();
              ctrl.scene.spawn3DBurst({ x: it.x, y: 0.9, z: it.z }, it.kind === 'chest' ? 0x00e5ff : 0xffe600, 14);
              ctrl._spawnPopup(it.x, 2.2, it.z, it.kind === 'chest' ? '💎 +18!' : '+6', it.kind === 'chest' ? '#00e5ff' : '#ffe600');
            }
            ctrl.scene.minigameGroup.remove(it.mesh);
            const k = it.kind;
            items.splice(i, 1);
            spawnLoot(k === 'chest' && Math.random() < 0.45 ? 'coin' : k);
          }
        }

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      // Mario-Party Style Tackle Steal on Fast Collisions!
      for (let i = 0; i < racers.length; i++) {
        for (let j = i + 1; j < racers.length; j++) {
          const a = racers[i];
          const b = racers[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0 && d < 1.9) {
            const nx = dx / d;
            const nz = dz / d;
            const spdA = Math.hypot(a.vx, a.vz);
            const spdB = Math.hypot(b.vx, b.vz);
            a.vx -= nx * 11; a.vz -= nz * 11;
            b.vx += nx * 11; b.vz += nz * 11;
            if (spdA > spdB + 4 && b.coins >= 6 && b.stun <= 0) {
              b.coins -= 6;
              b.stun = 0.45;
              spawnLoot('coin', b.x + nx * 2.2, b.z + nz * 2.2);
              sfx.diceLand(3);
              ctrl.scene.spawn3DBurst({ x: b.x, y: 1.0, z: b.z }, 0xffe600, 14);
              ctrl._spawnPopup(b.x, 2.4, b.z, '💰 DROPPED!', '#ff5e00');
            } else if (spdB > spdA + 4 && a.coins >= 6 && a.stun <= 0) {
              a.coins -= 6;
              a.stun = 0.45;
              spawnLoot('coin', a.x - nx * 2.2, a.z - nz * 2.2);
              sfx.diceLand(3);
              ctrl.scene.spawn3DBurst({ x: a.x, y: 1.0, z: a.z }, 0xffe600, 14);
              ctrl._spawnPopup(a.x, 2.4, a.z, '💰 DROPPED!', '#ff5e00');
            }
          }
        }
      }

      ctrl._updateLiveHUD(DURATION - elapsed, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `${r.coins} pts` })));

      if (elapsed >= DURATION) {
        const maxC = Math.max(12, ...racers.map((r) => r.coins));
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.coins / maxC) * 100)))));
        ctrl._finishPartyMatch(scores, '💰 TREASURE RUSH COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 5. 3D TURF WAR PAINT BRAWL (OVERHAULED!) ====================
  TURF_TRAIL(ctrl) {
    const DURATION = 36.0;
    const COLS = 10;
    const ROWS = 8;
    const CELL = 1.82;
    const W = COLS * CELL;
    const D = ROWS * CELL;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 19.5, z: 18.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(14.5, pal);

    // Splatoon-Style Giant 3D Paint Drums & Metallic Rim Framing along the back wall!
    const drumCols = [0xff2a54, 0x00e5ff, 0xffe600, 0xbd00ff];
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    [-7.5, -2.5, 2.5, 7.5].forEach((px, pi) => {
      const pMat = new THREE.MeshPhysicalMaterial({ color: drumCols[pi], emissive: drumCols[pi], emissiveIntensity: 0.3, roughness: 0.2, clearcoat: 0.9 });
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.2, 16), pMat);
      drum.position.set(px, 1.1, -D / 2 - 1.55);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.1, 8, 18), metalMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(px, 2.2, -D / 2 - 1.55);
      ctrl.scene.minigameGroup.add(drum, rim);
    });

    // 10×8 Neon Paintable 3D Tile Grid
    const tiles = [];
    const neutralColor = pal.tile;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = (c - (COLS - 1) / 2) * CELL;
        const z = (r - (ROWS - 1) / 2) * CELL;
        const mat = new THREE.MeshStandardMaterial({ color: neutralColor, emissive: 0x000000, emissiveIntensity: 0.0, roughness: 0.35, metalness: 0.18 });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(CELL - 0.14, 0.5, CELL - 0.14), mat);
        mesh.position.set(x, -0.25, z);
        mesh.receiveShadow = true;
        ctrl.scene.minigameGroup.add(mesh);
        tiles.push({ r, c, x, z, owner: -1, pop: 0, mesh, mat });
      }
    }

    const paintCell = (tile, pilot) => {
      if (!tile) return;
      if (tile.owner !== pilot.id) {
        tile.owner = pilot.id;
        tile.mat.color.setHex(pilot.color);
        tile.mat.emissive.setHex(pilot.color);
        tile.mat.emissiveIntensity = 0.55;
        tile.pop = 1.0;
      }
    };

    const paintRadius = (cx, cz, rad, pilot) => {
      tiles.forEach((t) => {
        if (Math.hypot(t.x - cx, t.z - cz) <= rad) paintCell(t, pilot);
      });
    };

    // Paint Bomb Canister Pickups (explode 3×3 radius in your color!)
    const bombs = [];
    const spawnPaintBomb = () => {
      const t = tiles[Math.floor(Math.random() * tiles.length)];
      const mesh = createPaintCan3D(0x00ffea);
      mesh.position.set(t.x, 1.0, t.z);
      ctrl.scene.minigameGroup.add(mesh);
      bombs.push({ x: t.x, z: t.z, mesh });
    };
    spawnPaintBomb();
    spawnPaintBomb();

    const starts = [
      { x: -W * 0.35, z: -D * 0.32 },
      { x: W * 0.35, z: -D * 0.32 },
      { x: -W * 0.35, z: D * 0.32 },
      { x: W * 0.35, z: D * 0.32 }
    ];

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: starts[i % 4].x,
      y: 0.2,
      z: starts[i % 4].z,
      vx: 0,
      vz: 0,
      splashCd: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let bombTimer = 3.2;
    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '0%' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      bombTimer -= dt;
      if (bombTimer <= 0 && bombs.length < 3) {
        spawnPaintBomb();
        bombTimer = 3.4;
      }

      bombs.forEach((b, idx) => {
        b.mesh.rotation.y += 4.2 * dt;
        b.mesh.position.y = 1.0 + Math.sin(elapsed * 6 + idx) * 0.22;
      });

      tiles.forEach((t) => {
        if (t.pop > 0) {
          t.pop = Math.max(0, t.pop - dt * 4.0);
          t.mesh.position.y = -0.25 + Math.sin(t.pop * Math.PI) * 0.32;
        }
      });

      racers.forEach((r) => {
        if (r.splashCd > 0) r.splashCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantSplash = false;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantSplash = ctrl._consumeDash(r.pilot.id);
        } else {
          // Seek paint bombs or unpainted/enemy tiles
          let target = bombs.length ? bombs[0] : null;
          if (!target) {
            let bestD = Infinity;
            tiles.forEach((t) => {
              if (t.owner === r.pilot.id) return;
              const d = Math.hypot(t.x - r.x, t.z - r.z);
              if (d < bestD) { bestD = d; target = t; }
            });
          }
          if (target) {
            const d = Math.max(0.1, Math.hypot(target.x - r.x, target.z - r.z));
            dx = (target.x - r.x) / d;
            dz = (target.z - r.z) / d;
          }
          if (r.splashCd <= 0 && Math.random() < 0.03) wantSplash = true;
        }

        if (wantSplash && r.splashCd <= 0) {
          r.splashCd = 2.4;
          paintRadius(r.x, r.z, CELL * 1.6, r.pilot);
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, r.pilot.hex);
          ctrl.scene.spawn3DBurst({ x: r.x, y: 0.8, z: r.z }, r.pilot.color, 18);
          ctrl._spawnPopup(r.x, 2.3, r.z, '🎨 SPLASH!', r.pilot.hex);
          racers.forEach((o) => {
            if (o === r) return;
            const od = Math.hypot(o.x - r.x, o.z - r.z);
            if (od < 3.6 && od > 0.01) {
              o.vx += ((o.x - r.x) / od) * 14;
              o.vz += ((o.z - r.z) / od) * 14;
            }
          });
        }

        r.vx += dx * 34 * dt;
        r.vz += dz * 34 * dt;
        r.vx *= Math.pow(0.08, dt);
        r.vz *= Math.pow(0.08, dt);
        r.x = Math.max(-W / 2 + 0.7, Math.min(W / 2 - 0.7, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 0.7, Math.min(D / 2 - 0.7, r.z + r.vz * dt));

        // Paint current tile under mech!
        const col = Math.round(r.x / CELL + (COLS - 1) / 2);
        const row = Math.round(r.z / CELL + (ROWS - 1) / 2);
        if (col >= 0 && col < COLS && row >= 0 && row < ROWS) {
          paintCell(tiles[row * COLS + col], r.pilot);
        }

        // Paint Bomb pickup -> giant 5x5 color explosion!
        for (let bi = bombs.length - 1; bi >= 0; bi--) {
          const b = bombs[bi];
          if (Math.hypot(r.x - b.x, r.z - b.z) < 1.35) {
            paintRadius(b.x, b.z, CELL * 2.55, r.pilot);
            sfx.star();
            ctrl.scene.triggerShake(0.32, 0.18);
            ctrl.scene.spawn3DBurst({ x: b.x, y: 1.0, z: b.z }, r.pilot.color, 26);
            ctrl._spawnPopup(b.x, 2.5, b.z, '💣 MEGA PAINT!', r.pilot.hex);
            ctrl.scene.minigameGroup.remove(b.mesh);
            bombs.splice(bi, 1);
          }
        }

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      const counts = new Map();
      ctrl.allPilots.forEach((p) => counts.set(p.id, 0));
      tiles.forEach((t) => { if (t.owner !== -1) counts.set(t.owner, (counts.get(t.owner) || 0) + 1); });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: `${Math.round(((counts.get(r.pilot.id) || 0) / tiles.length) * 100)}%`
        }))
      );

      if (elapsed >= DURATION) {
        const maxT = Math.max(1, ...Array.from(counts.values()));
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round(((counts.get(r.pilot.id) || 0) / maxT) * 100)))));
        ctrl._finishPartyMatch(scores, '🎨 TURF WAR COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 6. 3D RED LIGHT, CHAOS LIGHT ====================
  RED_LIGHT_DASH(ctrl) {
    const DURATION = 32.0;
    const START_X = -15.5;
    const FINISH_X = 14.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: -0.8, y: 16.5, z: 24.8 }, { x: 0.5, y: 1.2, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(34.0, 12.6, pal, 'track');
    ctrl._buildStadiumBackdrop(21.5, pal);

    // 4 Colored 3D Racing Lanes + Dual Staggered Turbo Boost Pads
    const boostPads = [];
    ctrl.allPilots.forEach((p, i) => {
      const z = (i - 1.5) * 2.5;
      const lane = new THREE.Mesh(
        new THREE.BoxGeometry(31.2, 0.06, 1.6),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.3, roughness: 0.5 })
      );
      lane.position.set(-0.5, 0.04, z);
      ctrl.scene.minigameGroup.add(lane);

      [-6.2 + (i % 2) * 2.4, 3.8 + ((i + 1) % 2) * 2.4].forEach((bx) => {
        const boostTex = ctrl._makeChevronTexture('#ffe600');
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 0.1, 1.35),
          new THREE.MeshBasicMaterial({ map: boostTex || null, color: boostTex ? 0xffffff : 0xffe600 })
        );
        pad.rotation.y = -Math.PI / 2;
        pad.position.set(bx, 0.07, z);
        ctrl.scene.minigameGroup.add(pad);
        boostPads.push({ x: bx, z, usedBy: new Set(), mesh: pad });
      });
    });

    // Checkered 3D Finish Arch
    const archGroup = new THREE.Group();
    const archTex = ctrl._makeFloorTexture('checker', 0xffffff, 0x111827, 0xffe600);
    const finishStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.08, 11.4),
      new THREE.MeshStandardMaterial({ map: archTex, emissive: 0xffe600, emissiveIntensity: 0.35 })
    );
    finishStrip.position.set(FINISH_X, 0.06, 0);
    const postGeo = new THREE.CylinderGeometry(0.24, 0.24, 5.2, 12);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 0.9 });
    const p1 = new THREE.Mesh(postGeo, postMat); p1.position.set(FINISH_X, 2.6, -5.6);
    const p2 = new THREE.Mesh(postGeo, postMat); p2.position.set(FINISH_X, 2.6, 5.6);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 11.6), new THREE.MeshStandardMaterial({ map: archTex }));
    topBar.position.set(FINISH_X, 5.1, 0);
    archGroup.add(finishStrip, p1, p2, topBar);
    ctrl.scene.minigameGroup.add(archGroup);

    // Giant Sculpted 3D Mechanical Signal Guardian Statue (swivels & scans racers on RED LIGHT!)
    const guardian = new THREE.Group();
    guardian.position.set(FINISH_X + 2.5, 3.8, 0);
    const gBodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.26, metalness: 0.55, clearcoat: 0.78 });
    const gTrimMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.65, clearcoat: 0.85 });
    const gTorso = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 3.2, 16), gBodyMat);
    gTorso.position.y = -2.2;
    const gHead = new THREE.Mesh(new THREE.SphereGeometry(1.52, 22, 16), gBodyMat);
    gHead.scale.set(1.05, 0.95, 1.15);
    const gCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.75, 14), gTrimMat);
    gCrown.position.y = 1.65;
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 12), gTrimMat);
      sh.position.set(0, -1.1, s * 1.55);
      guardian.add(sh);
    }
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 2.0 });
    const gEye = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 2.05), eyeMat);
    gEye.position.set(-1.22, 0.1, 0);
    const scanBeam = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 19, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff2a54, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    scanBeam.rotation.z = -Math.PI / 2;
    scanBeam.position.set(-10.5, -1.6, 0);
    scanBeam.visible = false;
    guardian.add(gTorso, gHead, gCrown, gEye, scanBeam);
    ctrl.scene.minigameGroup.add(guardian);

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: START_X,
      y: 0.2,
      z: (i - 1.5) * 2.5,
      vx: 0,
      vz: 0,
      stun: 0,
      boostTimer: 0,
      finishedAt: null,
      aiReact: 0.16 + Math.random() * 0.2,
      shadow: ctrl._createDropShadow(0.9)
    }));

    let light = 'GREEN';
    let lightTimer = 1.6 + Math.random() * 1.1;
    let redElapsed = 0;
    let elapsed = 0;

    const updateSignalUI = () => {
      const sb = ctrl.dom.signalBanner;
      if (sb) {
        sb.classList.remove('hidden');
        const col = light === 'GREEN' ? '#00ff9d' : light === 'YELLOW' ? '#ffe600' : '#ff2a54';
        sb.style.color = col;
        sb.style.borderColor = col;
        sb.textContent =
          light === 'GREEN' ? '🟢 GREEN LIGHT — SPRINT!' : light === 'YELLOW' ? '🟡 READY TO FREEZE...' : '🔴 RED LIGHT — FREEZE!';
      }
      const colHex = light === 'GREEN' ? 0x00ff9d : light === 'YELLOW' ? 0xffe600 : 0xff2a54;
      eyeMat.color.setHex(colHex);
      eyeMat.emissive.setHex(colHex);
      scanBeam.visible = light === 'RED';
      if (ctrl.phoneMeta) {
        ctrl.phoneMeta = { ...ctrl.phoneMeta, signal: light };
        ctrl.onPhoneMetaChange?.(ctrl.phoneMeta);
      }
    };

    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '0%' })));
    };
    let signalInitialized = false;

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      if (!signalInitialized) { signalInitialized = true; updateSignalUI(); }
      elapsed += dt;
      lightTimer -= dt;
      if (lightTimer <= 0) {
        if (light === 'GREEN') { light = 'YELLOW'; lightTimer = 0.44; sfx.diceTick(); }
        else if (light === 'YELLOW') { light = 'RED'; redElapsed = 0; lightTimer = 1.15 + Math.random() * 0.85; sfx.bossAlarm(); }
        else { light = 'GREEN'; lightTimer = 1.05 + Math.random() * 0.95; sfx.quickDrawGo(); }
        updateSignalUI();
      }
      if (light === 'RED') redElapsed += dt;

      guardian.rotation.y = THREE.MathUtils.lerp(guardian.rotation.y, light === 'RED' ? 0 : Math.PI, dt * 11);
      guardian.position.y = 4.0 + Math.sin(elapsed * 3.5) * 0.3;

      let winnerFound = false;
      racers.forEach((r) => {
        if (r.finishedAt != null) { ctrl._syncMech3D(r, dt, 0.2); return; }
        if (r.boostTimer > 0) r.boostTimer -= dt;
        if (r.stun > 0) {
          r.stun -= dt;
          r.vx = 0;
          ctrl._syncMech3D(r, dt, 0.2);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
          return;
        }

        let sprinting = false;
        if (r.seatIdx !== -1) sprinting = ctrl._isActionHeld(r.pilot.id, r.seatIdx);
        else {
          if (light === 'GREEN') sprinting = true;
          else if (light === 'YELLOW') sprinting = Math.random() < 0.28;
          else if (light === 'RED' && redElapsed < r.aiReact && Math.random() < 0.08) sprinting = true;
        }

        if (sprinting) {
          if (light === 'RED' && redElapsed > 0.16) {
            const hitX = r.x;
            r.x = Math.max(START_X, r.x - 3.8);
            r.stun = 0.7;
            r.vx = 0;
            sfx.laserHit();
            ctrl.scene.triggerShake(0.32, 0.2);
            ctrl._spawnBeam(
              { x: guardian.position.x - 1.0, y: guardian.position.y, z: guardian.position.z },
              { x: hitX, y: 1.0, z: r.z },
              0xff2a54,
              0.32,
              0.22
            );
            ctrl.scene.spawn3DBurst({ x: hitX, y: 1.0, z: r.z }, 0xff2a54, 22);
            ctrl._spawnPopup(hitX, 2.5, r.z, '🔴 BUSTED!', '#ff2a54');
          } else {
            r.vx = r.boostTimer > 0 ? 4.35 : 2.75;
            r.x = Math.min(FINISH_X, r.x + r.vx * dt);
            // Turbo Pad trigger
            boostPads.forEach((bp) => {
              if (!bp.usedBy.has(r.pilot.id) && Math.abs(r.z - bp.z) < 1.0 && Math.abs(r.x - bp.x) < 1.0) {
                bp.usedBy.add(r.pilot.id);
                r.boostTimer = 0.9;
                sfx.boost();
                ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.12, z: r.z }, '#ffe600');
                ctrl._spawnPopup(r.x, 2.3, r.z, '⚡ TURBO!', '#ffe600');
              }
            });
            if (r.x >= FINISH_X) {
              r.finishedAt = elapsed;
              winnerFound = true;
              sfx.star();
              ctrl.scene.spawn3DBurst({ x: r.x, y: 1.2, z: r.z }, 0xffe600, 34);
            }
          }
        } else {
          r.vx = 0;
        }
        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: `${Math.round(((r.x - START_X) / (FINISH_X - START_X)) * 100)}%`
        }))
      );

      if (elapsed >= DURATION || winnerFound) {
        const scores = new Map();
        racers.forEach((r) => {
          const pct = (r.x - START_X) / (FINISH_X - START_X);
          scores.set(r.pilot.id, r.finishedAt != null ? 100 : Math.max(10, Math.round(pct * 92)));
        });
        ctrl._finishPartyMatch(scores, winnerFound ? '🏁 PHOTO FINISH!' : '🚦 TIME UP!');
      }
    }, syncStart);
  },

  // ==================== 7. 3D HOT POTATO CHAOS BOMB (3 ESCALATING ROUNDS!) ====================
  BOMB_TAG(ctrl) {
    const W = 26.0;
    const D = 20.0;
    const FUSES = [8.0, 7.0, 6.2, 5.4];
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 23.0, z: 23.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'checker');
    ctrl._buildStadiumBackdrop(19.0, pal);

    // Demolition Hazard Yard: Caution Barricades & Red Emergency Siren Beacons along the back wall!
    const hazYellow = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.3, clearcoat: 0.7 });
    const hazDark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
    const sirenRed = new THREE.MeshBasicMaterial({ color: 0xff2a54 });
    [-8.5, 0, 8.5].forEach((bx) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 0.45), hazYellow);
      bar.position.set(bx, 0.72, -D / 2 - 0.85);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.18, 0.48), hazDark);
      stripe.position.set(bx, 0.72, -D / 2 - 0.85);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.6, 10), hazDark);
      post.position.set(bx, 1.3, -D / 2 - 1.35);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), sirenRed);
      beacon.position.set(bx, 2.75, -D / 2 - 1.35);
      ctrl.scene.minigameGroup.add(bar, stripe, post, beacon);
    });

    // 4 Glowing 3D Juke Bumper Pillars
    const pillars = [
      { x: -6.2, z: -4.2, r: 1.05 },
      { x: 6.2, z: -4.2, r: 1.05 },
      { x: -6.2, z: 4.2, r: 1.05 },
      { x: 6.2, z: 4.2, r: 1.05 }
    ];
    const pilMat = new THREE.MeshStandardMaterial({ color: pal.pillar, emissive: pal.pillar, emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.4 });
    pillars.forEach((p) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, 2.3, 16), pilMat);
      col.position.set(p.x, 1.15, p.z);
      col.castShadow = true;
      ctrl.scene.minigameGroup.add(col);
    });

    // 4 Glowing Corner Spring Jump-Pads to launch clear across the spacious arena!
    const springs = [
      { x: -10.5, z: -7.6 },
      { x: 10.5, z: -7.6 },
      { x: -10.5, z: 7.6 },
      { x: 10.5, z: 7.6 }
    ];
    const springMat = new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 1.4 });
    springs.forEach((sp) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.22, 16), springMat);
      pad.position.set(sp.x, 0.12, sp.z);
      ctrl.scene.minigameGroup.add(pad);
    });

    // Floating 3D Sculpted Pulsing Chaos Bomb + Spark Star + Danger Ring
    const bombGroup = new THREE.Group();
    const bombBody = createBomb3D(1.1);
    const fuseTip = createStar3D(0xffe600, 0.34);
    fuseTip.position.set(0.16, 1.12, 0);
    const dangerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.72, 28),
      new THREE.MeshBasicMaterial({ color: 0xff2a54, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    dangerRing.rotation.x = -Math.PI / 2;
    dangerRing.position.y = -2.32;
    bombGroup.add(bombBody, fuseTip, dangerRing);
    ctrl.scene.minigameGroup.add(bombGroup);

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i % 2 === 0 ? -5.8 : 5.8),
      y: 0.2,
      z: (i < 2 ? -3.8 : 3.8),
      vx: 0,
      vz: 0,
      dashCd: 0,
      score: 100,
      blasts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let roundIdx = 0;
    let fuseLeft = FUSES[0];
    let holderIdx = Math.floor(Math.random() * racers.length);
    let passCd = 0.6;
    let tickAccum = 0;

    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      const holder = racers[holderIdx];
      bombGroup.position.set(holder.x, 2.45, holder.z);
      ctrl._updateLiveHUD(fuseLeft, racers.map((r, i) => ({ name: r.pilot.name, hex: r.pilot.hex, val: i === holderIdx ? '💣 BOMB!' : 'SAFE' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      fuseLeft -= dt;
      if (passCd > 0) passCd -= dt;

      // Escalating fuse heartbeat!
      tickAccum += dt;
      const tickRate = fuseLeft < 2.0 ? 0.16 : 0.45;
      if (tickAccum >= tickRate) {
        tickAccum = 0;
        sfx.diceTick();
      }

      const holder = racers[holderIdx];
      const panic = fuseLeft < 2.2;
      const pulse = 1.0 + Math.sin(fuseLeft * (panic ? 32 : 14)) * (panic ? 0.3 : 0.2);
      bombBody.scale.setScalar(pulse);
      fuseTip.rotation.y += 9 * dt;
      dangerRing.scale.setScalar(panic ? 1.15 + Math.sin(fuseLeft * 28) * 0.28 : 1.0);
      dangerRing.material.opacity = panic ? 0.92 : 0.58;
      if (panic && Math.random() < 0.35) {
        ctrl.scene.spawn3DBurst({ x: holder.x, y: 3.1, z: holder.z }, 0xffe600, 3);
      }

      racers.forEach((r, idx) => {
        if (r.dashCd > 0) r.dashCd -= dt;
        const isHolder = idx === holderIdx;
        let dx = 0;
        let dz = 0;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.35;
            const len = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / len) * 16.5;
            r.vz += (dz / len) * 16.5;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, r.pilot.hex);
          }
        } else if (isHolder) {
          let tgt = null;
          let bestD = Infinity;
          racers.forEach((o, oi) => {
            if (oi === idx) return;
            const d = Math.hypot(o.x - r.x, o.z - r.z);
            if (d < bestD) { bestD = d; tgt = o; }
          });
          if (tgt) {
            dx = (tgt.x - r.x) / Math.max(0.1, bestD);
            dz = (tgt.z - r.z) / Math.max(0.1, bestD);
            if (bestD < 3.6 && r.dashCd <= 0 && Math.random() < 0.05) {
              r.dashCd = 1.9;
              r.vx += dx * 13.5;
              r.vz += dz * 13.5;
            }
          }
        } else {
          const fx = r.x - holder.x;
          const fz = r.z - holder.z;
          const fd = Math.max(0.1, Math.hypot(fx, fz));
          dx = fx / fd;
          dz = fz / fd;
          if (Math.abs(r.x) > W / 2 - 2.6) dx -= Math.sign(r.x) * 1.3;
          if (Math.abs(r.z) > D / 2 - 2.6) dz -= Math.sign(r.z) * 1.3;
          const l = Math.max(0.1, Math.hypot(dx, dz));
          dx /= l; dz /= l;
        }

        const accel = isHolder ? 36 : 30;
        r.vx += dx * accel * dt;
        r.vz += dz * accel * dt;
        r.vx *= Math.pow(0.08, dt);
        r.vz *= Math.pow(0.08, dt);
        r.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, r.z + r.vz * dt));

        pillars.forEach((p) => {
          const px = r.x - p.x;
          const pz = r.z - p.z;
          const pd = Math.hypot(px, pz);
          if (pd < p.r + 0.9 && pd > 0.01) {
            r.x = p.x + (px / pd) * (p.r + 0.9);
            r.z = p.z + (pz / pd) * (p.r + 0.9);
          }
        });

        // Corner Spring Jump-Pad launch!
        springs.forEach((sp) => {
          if (Math.hypot(r.x - sp.x, r.z - sp.z) < 1.35) {
            const toCenterD = Math.max(0.1, Math.hypot(r.x, r.z));
            r.vx = (-r.x / toCenterD) * 24.0;
            r.vz = (-r.z / toCenterD) * 24.0;
            sfx.hop();
            ctrl.scene.spawn3DShockwave({ x: sp.x, y: 0.2, z: sp.z }, '#00ff9d');
            ctrl._spawnPopup(sp.x, 2.2, sp.z, '🦘 SPRING!', '#00ff9d');
          }
        });

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      // Pass Bomb on Contact (skip teammates in 2v2)!
      if (passCd <= 0) {
        for (let i = 0; i < racers.length; i++) {
          if (i === holderIdx) continue;
          const o = racers[i];
          if (ctrl.areTeammates(holder.pilot, o.pilot)) continue;
          if (Math.hypot(o.x - holder.x, o.z - holder.z) < 1.9) {
            holderIdx = i;
            passCd = 0.62;
            sfx.diceLand(5);
            ctrl.scene.spawn3DShockwave({ x: o.x, y: 0.4, z: o.z }, '#ff00c8');
            ctrl._spawnPopup(o.x, 2.8, o.z, '💣 PASSED!', '#ff00c8');
            break;
          }
        }
      }

      const curHolder = racers[holderIdx];
      bombGroup.position.set(curHolder.x, 2.45 + Math.sin(fuseLeft * 10) * 0.16, curHolder.z);

      ctrl._updateLiveHUD(
        fuseLeft,
        racers.map((r, i) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: i === holderIdx ? `💣 R${roundIdx + 1}/3` : `SAFE (${r.score})`
        }))
      );

      if (fuseLeft <= 0) {
        curHolder.score = Math.max(15, curHolder.score - 32);
        curHolder.blasts += 1;
        sfx.trap();
        ctrl.scene.triggerShake(0.65, 0.38);
        ctrl.scene.spawn3DBurst({ x: curHolder.x, y: 1.5, z: curHolder.z }, 0xff2a54, 42);
        ctrl.scene.spawn3DShockwave({ x: curHolder.x, y: 0.25, z: curHolder.z }, '#ff2a54');
        ctrl._spawnPopup(curHolder.x, 3.0, curHolder.z, '💥 BOOM! -32', '#ff2a54');

        roundIdx += 1;
        if (roundIdx >= FUSES.length) {
          const scores = new Map();
          racers.forEach((r) => scores.set(r.pilot.id, r.score));
          ctrl._finishPartyMatch(scores, `💥 ${curHolder.pilot.name} DETONATED!`);
        } else {
          fuseLeft = FUSES[roundIdx];
          passCd = 0.85;
          holderIdx = (holderIdx + 1 + Math.floor(Math.random() * Math.max(1, racers.length - 1))) % racers.length;
        }
      }
    }, syncStart);
  },

  // ==================== 8. 3D CHAOS TRIVIA BLITZ (4 ROUNDS, RISING PODIUMS, 48 Qs!) ====================
  TRIVIA_BLITZ(ctrl) {
    const ROUNDS = 4;
    const Q_TIME = 9.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 6.4, z: 14.8 }, { x: 0, y: 2.3, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(14.0, pal);

    // 3D TV Game-Show Stage with Animated Studio Spotlights
    const stageDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(11.8, 12.6, 1.0, 48),
      new THREE.MeshStandardMaterial({ map: ctrl._makeFloorTexture('rings', 0x1e1b4b, 0x0f172a, 0xbd00ff), roughness: 0.32, metalness: 0.3 })
    );
    stageDeck.position.y = -0.5;
    stageDeck.receiveShadow = true;
    ctrl.scene.minigameGroup.add(stageDeck);

    const stageRim = new THREE.Mesh(
      new THREE.TorusGeometry(11.8, 0.22, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0xbd00ff, emissive: 0xbd00ff, emissiveIntensity: 1.5 })
    );
    stageRim.rotation.x = Math.PI / 2;
    stageRim.position.y = 0.04;
    ctrl.scene.minigameGroup.add(stageRim);

    const backdrop = new THREE.Mesh(
      new THREE.BoxGeometry(16.5, 6.2, 0.45),
      new THREE.MeshPhysicalMaterial({ color: 0x1e103d, emissive: 0x6d28d9, emissiveIntensity: 0.45, roughness: 0.25, clearcoat: 0.8 })
    );
    backdrop.position.set(0, 3.6, -5.2);
    // Gold Game-Show Marquee Frame + Warm Studio Bulbs + Flanking Neon Quiz Columns!
    const marqueeMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18, clearcoat: 1.0 });
    const topArch = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.55, 0.72), marqueeMat);
    topArch.position.set(0, 6.85, -5.15);
    const botArch = topArch.clone();
    botArch.position.y = 0.45;
    ctrl.scene.minigameGroup.add(backdrop, topArch, botArch);
    for (let bx = -7.5; bx <= 7.5; bx += 1.5) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      bulb.position.set(bx, 6.85, -4.75);
      ctrl.scene.minigameGroup.add(bulb);
    }
    [-8.6, 8.6].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 7.2, 14), marqueeMat);
      col.position.set(cx, 3.6, -5.0);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 18), new THREE.MeshBasicMaterial({ color: 0x00e5ff }));
      glow.rotation.x = Math.PI / 2;
      glow.position.set(cx, 5.4, -5.0);
      ctrl.scene.minigameGroup.add(col, glow);
    });

    // Animated Studio Spotlight Cones
    const spotCones = [-5, 0, 5].map((sx, idx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.6, 11, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: [0x00e5ff, 0xffe600, 0xff00c8][idx],
          transparent: true,
          opacity: 0.09,
          side: THREE.DoubleSide
        })
      );
      cone.position.set(sx, 5.2, -1.5);
      ctrl.scene.minigameGroup.add(cone);
      return cone;
    });

    // 4 Physically Rising 3D Game-Show Podiums!
    const podiumLights = [];
    const mechBasePos = [];
    ctrl.allPilots.forEach((p, idx) => {
      const px = (idx - 1.5) * 3.8;
      const pz = 1.2;
      const colGroup = new THREE.Group();
      colGroup.position.set(px, 0, pz);

      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(1.18, 1.38, 1.5, 18),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.6 })
      );
      pod.position.y = 0.75;
      const ringMat = new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.2 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.12, 10, 28), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.52;
      colGroup.add(pod, ring);
      ctrl.scene.minigameGroup.add(colGroup);

      podiumLights.push({ colGroup, ringMat, defaultColor: p.color, hop: 0, targetLift: 0, curLift: 0 });
      mechBasePos.push({ x: px, y: 1.65, z: pz });

      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(px, 1.65, pz);
        pv.group.rotation.set(0, 0, 0);
      }
    });

    const questions = [...TRIVIA_BANK].sort(() => Math.random() - 0.5).slice(0, ROUNDS);
    let qIdx = 0;
    let qElapsed = 0;
    let revealTimer = 0;
    const scoreMap = new Map();
    ctrl.allPilots.forEach((p) => scoreMap.set(p.id, 10));
    let answers = new Map();

    const optKeys = ['A', 'B', 'C', 'D'];
    const optColors = ['#00e5ff', '#ffe600', '#00ff9d', '#ff2a54'];

    const renderTriviaDeck = (revealing = false) => {
      const q = questions[qIdx];
      if (!q) return;
      ctrl.dom.triviaDeck?.classList.remove('hidden');
      if (ctrl.dom.triviaQuestion) ctrl.dom.triviaQuestion.textContent = `Q${qIdx + 1}/${ROUNDS}: ${q.q}`;
      const p0Id = ctrl.localHumans[0]?.id ?? 0;
      const p0Pick = answers.get(p0Id)?.choice;

      if (ctrl.dom.triviaGrid) {
        ctrl.dom.triviaGrid.innerHTML = q.opts
          .map((opt, idx) => {
            let cls = '';
            if (revealing) cls = idx === q.ans ? 'correct' : 'wrong';
            else if (p0Pick === idx) cls = 'picked';
            return `
              <button class="mg-trivia-btn ${cls}" style="--opt-col:${optColors[idx]}" data-opt="${idx}" ${revealing ? 'disabled' : ''}>
                <span style="color:${optColors[idx]}; font-weight:900;">${optKeys[idx]} [${idx + 1}]</span>
                <span>${opt}</span>
              </button>`;
          })
          .join('');

        if (!revealing) {
          ctrl.dom.triviaGrid.querySelectorAll('[data-opt]').forEach((btn) => {
            btn.addEventListener('click', () => {
              submitChoice(ctrl.localHumans[0]?.id ?? 0, Number(btn.dataset.opt));
            });
          });
        }
      }

      const pickedBySlot = {};
      answers.forEach((v, pid) => { pickedBySlot[pid] = v.choice; });
      ctrl.phoneMeta = {
        id: 'TRIVIA_BLITZ',
        title: ctrl.gameMeta.title,
        shortName: ctrl.gameMeta.shortName,
        icon: ctrl.gameMeta.icon,
        color: ctrl.gameMeta.color,
        controlMode: 'TRIVIA',
        trivia: {
          qNum: qIdx + 1,
          total: ROUNDS,
          q: q.q,
          opts: q.opts,
          revealing,
          ans: revealing ? q.ans : null,
          pickedBySlot
        }
      };
      ctrl.onPhoneMetaChange?.(ctrl.phoneMeta);
    };

    const submitChoice = (pilotId, optIdx) => {
      if (revealTimer > 0 || optIdx < 0 || optIdx > 3 || answers.has(pilotId)) return;
      answers.set(pilotId, { choice: optIdx, time: qElapsed });
      const idx = ctrl.allPilots.findIndex((p) => p.id === pilotId);
      if (podiumLights[idx]) {
        podiumLights[idx].ringMat.color.setHex(0xffe600);
        podiumLights[idx].ringMat.emissive.setHex(0xffe600);
      }
      sfx.click();
      renderTriviaDeck(false);
    };

    ctrl.padAnswerHandler = (pilotId, optIdx) => submitChoice(pilotId, optIdx);
    renderTriviaDeck(false);

    const scoreQuestion = () => {
      const q = questions[qIdx];
      ctrl.allPilots.forEach((p, idx) => {
        let a = answers.get(p.id);
        if (!a && p.isBot) {
          const right = Math.random() < 0.62;
          a = { choice: right ? q.ans : (q.ans + 1 + Math.floor(Math.random() * 3)) % 4, time: 1.5 + Math.random() * 4.0 };
          answers.set(p.id, a);
        }
        const pos = mechBasePos[idx];
        const pl = podiumLights[idx];
        const pv = ctrl.scene.playerVisuals[p.id];
        if (a && a.choice === q.ans) {
          const pts = Math.round(16 + Math.max(0, 1 - a.time / Q_TIME) * 10);
          scoreMap.set(p.id, Math.min(100, (scoreMap.get(p.id) || 0) + pts));
          pl.ringMat.color.setHex(0x00ff9d);
          pl.ringMat.emissive.setHex(0x00ff9d);
          pl.hop = 1.0;
          pl.wobble = 0;
          pl.targetLift = Math.min(2.4, pl.targetLift + 0.55);
          if (pv) pv.poseMode = 'celebrate';
          ctrl.scene.spawn3DBurst({ x: pos.x, y: pos.y + pl.curLift + 1.0, z: pos.z }, 0xffe600, 18);
          ctrl._spawnPopup(pos.x, pos.y + pl.curLift + 2.2, pos.z, `✅ +${pts}!`, '#00ff9d');
        } else {
          pl.ringMat.color.setHex(0xff2a54);
          pl.ringMat.emissive.setHex(0xff2a54);
          pl.wobble = 0.85;
          if (pv) pv.poseMode = 'hit';
          ctrl.scene.spawn3DShockwave({ x: pos.x, y: pos.y + pl.curLift, z: pos.z }, '#ff2a54');
          ctrl._spawnPopup(pos.x, pos.y + pl.curLift + 2.2, pos.z, '❌ MISS', '#ff2a54');
        }
      });
      const anyLocalRight = ctrl.localHumans.some((h) => answers.get(h.id)?.choice === q.ans);
      if (anyLocalRight) sfx.coin();
      else sfx.trap();
      renderTriviaDeck(true);
    };

    ctrl.scene.onMinigameTick = (dt, elapsed) => {
      if (!ctrl.active) return;
      ctrl._tickJuice(dt, elapsed);

      spotCones.forEach((cone, idx) => {
        cone.rotation.z = Math.sin(elapsed * 1.1 + idx * 2.0) * 0.28;
      });

      ctrl.allPilots.forEach((p, idx) => {
        const pv = ctrl.scene.playerVisuals[p.id];
        const base = mechBasePos[idx];
        const pl = podiumLights[idx];
        if (!pv || !base) return;
        pl.curLift = THREE.MathUtils.lerp(pl.curLift, pl.targetLift, dt * 4.5);
        pl.colGroup.position.y = pl.curLift;
        let jumpY = 0;
        if (pl.hop > 0) {
          pl.hop = Math.max(0, pl.hop - dt * 1.4);
          jumpY = Math.sin(pl.hop * Math.PI) * 1.8;
          pv.group.rotation.y += 8 * dt;
          pv.group.rotation.z = 0;
        } else if (pl.wobble > 0) {
          pl.wobble = Math.max(0, pl.wobble - dt * 1.5);
          pv.group.rotation.z = Math.sin(pl.wobble * 24) * 0.35;
        } else {
          pv.group.rotation.z = 0;
          pv.group.rotation.y = Math.sin(elapsed * 1.4 + idx) * 0.25;
          if (revealTimer <= 0 && pv.poseMode !== 'idle') pv.poseMode = 'idle';
        }
        pv.group.position.set(base.x, base.y + pl.curLift + jumpY, base.z);
      });

      if (revealTimer > 0) {
        revealTimer -= dt;
        if (revealTimer <= 0) {
          qIdx += 1;
          if (qIdx >= questions.length) {
            return ctrl._finishPartyMatch(scoreMap, '🧠 TRIVIA BLITZ COMPLETE!');
          }
          qElapsed = 0;
          answers = new Map();
          podiumLights.forEach((pl) => {
            pl.ringMat.color.setHex(pl.defaultColor);
            pl.ringMat.emissive.setHex(pl.defaultColor);
          });
          renderTriviaDeck(false);
        }
      } else {
        qElapsed += dt;
        const allHumansAnswered = ctrl.localHumans.length > 0 && ctrl.localHumans.every((h) => answers.has(h.id));
        if (qElapsed >= Q_TIME || allHumansAnswered) {
          scoreQuestion();
          revealTimer = 1.95;
        }
      }

      ctrl._updateLiveHUD(
        revealTimer > 0 ? 0 : Q_TIME - qElapsed,
        ctrl.allPilots.map((p) => ({ name: p.name, hex: p.hex, val: `${scoreMap.get(p.id) || 0} pts` }))
      );
    };
  }
};
