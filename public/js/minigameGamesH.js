// Chaos Verse — Full-Screen 3D WebGL Party Mini-Games (Group H: Games 57–64)
// 8 More Zero-Overlap Big-3 Classics (Mario Party · LEGO Party · Pummel Party)
// 57. ARCHERY_RANGE    — 3D Moving Archery Range (Fire blazing 3D arrows at 3 rows of moving bullseye targets!)
// 58. SHEEP_HERDER     — Robo-Sheep Corral Rush (Herd & bark bouncing White & Gold Robo-Sheep into YOUR corner pen!)
// 59. RIVER_RAFTING    — Whitewater Rapids Slalom (Steer through glowing river slalom gates & dodge canyon boulders!)
// 60. MAZE_ESCAPE      — 3D Neon Labyrinth Run (Weave through glowing maze walls, grab the Gold Key & escape!)
// 61. DISCO_FREEZE     — Spotlight Musical Chairs (Sprint into shrinking glowing disco spotlights before the drop!)
// 62. JETPACK_HOOPS    — Jetpack Air-Show Slalom (Fly in 3D through Gold Star Hoops & boost past Red Sky-Mines!)
// 63. MINESWEEPER_DASH — 3D Trap-Bridge Path Sprint (Memorize the briefly lit safe tile path & dash across!)
// 64. FERRIS_JUMP      — Spinning Clockwork Gears (Stay atop 3 counter-rotating 3D gears & leap for Golden Cogs!)

import * as THREE from 'three';
import { sfx } from './audio.js';
import { createSheep3D, createKey3D, createCog3D, createFishingTarget3D, createStar3D } from './minigameModels.js';

export const GAMES_GROUP_H = {
  // ==================== 57. 3D MOVING ARCHERY RANGE (Mario Party / LEGO / Pummel Archery!) ====================
  ARCHERY_RANGE(ctrl) {
    const DURATION = 25.0;
    const W = 18.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 10.5, z: 18.5 }, { x: 0, y: 3.4, z: -2.0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, 12.0, pal, 'pitch');
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Medieval Striped Red-and-White Tournament Pavilion Tents along the back ridge!
    [-6.2, 0, 6.2].forEach((tx, ti) => {
      const tent = new THREE.Group();
      const walls = new THREE.Mesh(
        new THREE.CylinderGeometry(1.85, 2.0, 2.6, 8),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 })
      );
      walls.position.y = 1.3;
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(2.35, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: ti % 2 === 0 ? 0xdc2626 : 0x2563eb, roughness: 0.55 })
      );
      canopy.position.y = 3.6;
      const finial = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.2 })
      );
      finial.position.y = 4.85;
      tent.add(walls, canopy, finial);
      tent.position.set(tx, 0, -9.2);
      ctrl.scene.minigameGroup.add(tent);
    });

    // 3 Moving Depth Rows of Painted Bullseye Targets!
    const bullseyeTex = ctrl._makeBullseyeTexture();
    const targets = [];
    const spawnTarget = (rowIdx) => {
      const z = -2.2 - rowIdx * 2.4;
      const y = 2.6 + rowIdx * 1.4;
      const isGold = rowIdx === 2 || Math.random() < 0.25;
      const isDecoy = !isGold && Math.random() < 0.22;
      const col = isGold ? 0xffe600 : isDecoy ? 0xff2a54 : 0x00e5ff;
      const dir = rowIdx % 2 === 0 ? 1 : -1;
      const x = dir > 0 ? -W / 2 - 1.2 : W / 2 + 1.2;
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.02, 1.02, 0.3, 20),
        new THREE.MeshPhysicalMaterial({
          map: !isDecoy ? bullseyeTex : null,
          color: isGold ? 0xfef08a : isDecoy ? 0xef4444 : 0xffffff,
          emissive: col,
          emissiveIntensity: isGold ? 0.45 : 0.22,
          roughness: 0.28,
          clearcoat: 0.7
        })
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, y, z);
      ctrl.scene.minigameGroup.add(mesh);
      targets.push({
        rowIdx,
        x,
        y,
        z,
        vx: dir * (4.2 + rowIdx * 1.8),
        val: isGold ? 26 : isDecoy ? -10 : 12,
        col,
        mesh
      });
    };
    [0, 1, 2].forEach((r) => {
      spawnTarget(r);
      targets[targets.length - 1].x = (r - 1) * 4.5;
      targets[targets.length - 1].mesh.position.x = targets[targets.length - 1].x;
    });

    const archers = ctrl.allPilots.map((p, i) => {
      const sx = (i - 1.5) * 3.8;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(sx, 0.25, 4.8);
        pv.group.rotation.set(0, Math.PI, 0);
      }
      const aim = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.11, 8, 20),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      aim.position.set(sx, 3.8, -1.5);
      ctrl.scene.minigameGroup.add(aim);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        ax: sx,
        ay: 3.8,
        homeX: sx,
        fireCd: 0.3,
        pts: 0,
        aim
      };
    });

    const arrows = [];
    const fireArrow = (a) => {
      a.fireCd = 0.52;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 1.5, 8),
        new THREE.MeshBasicMaterial({ color: a.pilot.color })
      );
      m.rotation.x = Math.PI / 2;
      m.position.set(a.homeX, 1.5, 4.2);
      ctrl.scene.minigameGroup.add(m);
      const dx = a.ax - a.homeX;
      const dy = a.ay - 1.5;
      const dz = -4.8 - 4.2;
      const len = Math.max(0.1, Math.hypot(dx, dy, dz));
      arrows.push({ owner: a, x: a.homeX, y: 1.5, z: 4.2, vx: (dx / len) * 28, vy: (dy / len) * 28, vz: (dz / len) * 28, mesh: m });
      sfx.click();
    };

    let elapsed = 0;
    let spawnCd = 0.5;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, archers.map((a) => ({ name: a.pilot.name, hex: a.pilot.hex, val: '🏹 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      spawnCd -= dt;
      if (spawnCd <= 0 && targets.length < 7) {
        spawnTarget(Math.floor(Math.random() * 3));
        spawnCd = 0.72;
      }

      for (let i = targets.length - 1; i >= 0; i--) {
        const tg = targets[i];
        tg.x += tg.vx * dt;
        tg.mesh.position.x = tg.x;
        if (Math.abs(tg.x) > W / 2 + 2.4) {
          ctrl.scene.minigameGroup.remove(tg.mesh);
          targets.splice(i, 1);
        }
      }

      archers.forEach((a) => {
        if (a.fireCd > 0) a.fireCd -= dt;
        let dx = 0;
        let dy = 0;
        let wantFire = false;

        if (a.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(a.pilot.id, a.seatIdx, { x: a.ax, z: 0 });
          dx = v.dx;
          dy = -v.dz;
          wantFire = ctrl._consumeDash(a.pilot.id);
        } else {
          const best = targets.find((t) => t.val >= 20) || targets.find((t) => t.val > 0);
          if (best) {
            const ox = best.x + best.vx * 0.25 - a.ax, oy = best.y - a.ay;
            const d = Math.hypot(ox, oy);
            if (d > 0.35) { dx = ox / d; dy = oy / d; }
            if (d < 1.2 && a.fireCd <= 0) wantFire = true;
          }
        }

        a.ax = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, a.ax + dx * 12.0 * dt));
        a.ay = Math.max(1.8, Math.min(6.4, a.ay + dy * 9.0 * dt));
        a.aim.position.set(a.ax, a.ay, -1.5);
        if (wantFire && a.fireCd <= 0) fireArrow(a);
      });

      for (let i = arrows.length - 1; i >= 0; i--) {
        const ar = arrows[i];
        ar.x += ar.vx * dt;
        ar.y += ar.vy * dt;
        ar.z += ar.vz * dt;
        ar.mesh.position.set(ar.x, ar.y, ar.z);

        let hit = false;
        for (let ti = targets.length - 1; ti >= 0; ti--) {
          const tg = targets[ti];
          if (Math.abs(ar.z - tg.z) < 1.05 && Math.hypot(ar.x - tg.x, ar.y - tg.y) < 1.35) {
            hit = true;
            ar.owner.pts = Math.max(0, ar.owner.pts + tg.val);
            if (tg.val >= 20) sfx.star();
            else if (tg.val < 0) sfx.trap();
            else sfx.coin();
            ctrl.scene.spawn3DBurst({ x: tg.x, y: tg.y, z: tg.z }, tg.col, 18);
            ctrl._spawnPopup(tg.x, tg.y + 1.1, tg.z, tg.val > 0 ? `🏹 +${tg.val}!` : '❌ -10!', tg.val > 0 ? '#ffe600' : '#ff2a54');
            ctrl.scene.minigameGroup.remove(tg.mesh);
            targets.splice(ti, 1);
            break;
          }
        }
        if (hit || ar.z < -10.5) {
          ctrl.scene.minigameGroup.remove(ar.mesh);
          arrows.splice(i, 1);
        }
      }

      ctrl._updateLiveHUD(DURATION - elapsed, archers.map((a) => ({ name: a.pilot.name, hex: a.pilot.hex, val: `🏹 ${a.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...archers.map((a) => a.pts));
        const scores = new Map();
        archers.forEach((a) => scores.set(a.pilot.id, Math.max(15, Math.min(100, Math.round((a.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🏹 ARCHERY RANGE COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 58. ROBO-SHEEP CORRAL RUSH (Mario Party / LEGO Sheep Herding!) ====================
  SHEEP_HERDER(ctrl) {
    const DURATION = 38.0;
    const W = 25.0;
    const D = 19.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.5, z: 23.0 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x15803d, deckAlt: 0x166534, rim: 0x4ade80 }, 'pitch');
    ctrl._buildStadiumBackdrop(19.0, pal);

    // Cozy 3D Red Country Barn & Silo behind the Storybook Sheep Meadow!
    const barn = new THREE.Group();
    const barnRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 });
    const barnWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const barnBody = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.8, 4.2), barnRed);
    barnBody.position.y = 1.9;
    const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.5, 4), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }));
    barnRoof.rotation.y = Math.PI / 4;
    barnRoof.position.y = 5.05;
    const barnDoor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 0.16), barnWhite);
    barnDoor.position.set(0, 1.15, 2.12);
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.25, 5.2, 14), barnWhite);
    silo.position.set(4.5, 2.6, -0.4);
    const siloDome = new THREE.Mesh(new THREE.SphereGeometry(1.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), barnRed);
    siloDome.position.set(4.5, 5.15, -0.4);
    barn.add(barnBody, barnRoof, barnDoor, silo, siloDome);
    barn.position.set(-1.2, 0, -D / 2 - 3.6);
    ctrl.scene.minigameGroup.add(barn);

    // 4 Corner Corral Pens (one per player!)
    const PEN_POS = [
      { x: -9.4, z: -6.6 },
      { x: 9.4, z: -6.6 },
      { x: -9.4, z: 6.6 },
      { x: 9.4, z: 6.6 }
    ];
    const herders = ctrl.allPilots.map((p, i) => {
      const pen = PEN_POS[i] || PEN_POS[0];
      const penRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.15, 0.18, 8, 24),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      penRing.rotation.x = Math.PI / 2;
      penRing.position.set(pen.x, 0.14, pen.z);
      ctrl.scene.minigameGroup.add(penRing);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        penX: pen.x,
        penZ: pen.z,
        x: pen.x * 0.55,
        y: 0.2,
        z: pen.z * 0.55,
        vx: 0,
        vz: 0,
        barkCd: 0,
        pts: 0,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    const sheep = [];
    const spawnSheep = () => {
      const isGold = Math.random() < 0.25;
      const sx = (Math.random() - 0.5) * 6.5;
      const sz = (Math.random() - 0.5) * 5.0;
      const mesh = createSheep3D(isGold);
      mesh.position.set(sx, 0.02, sz);
      ctrl.scene.minigameGroup.add(mesh);
      sheep.push({ isGold, val: isGold ? 28 : 12, x: sx, z: sz, vx: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2, mesh });
    };
    for (let i = 0; i < 10; i++) spawnSheep();

    let elapsed = 0;
    const syncStart = () => {
      herders.forEach((h) => {
        ctrl._syncMech3D(h, 0.016, 0.2);
        ctrl._syncDropShadow(h.shadow, h.x, h.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, herders.map((h) => ({ name: h.pilot.name, hex: h.pilot.hex, val: '🐑 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      while (sheep.length < 9) spawnSheep();

      herders.forEach((h) => {
        if (h.barkCd > 0) h.barkCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantBark = false;

        if (h.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(h.pilot.id, h.seatIdx, h);
          dx = v.dx;
          dz = v.dz;
          wantBark = ctrl._consumeDash(h.pilot.id);
        } else {
          const target = sheep.find((s) => s.isGold) || sheep[0];
          if (target) {
            // Stand on the far side of the sheep relative to own pen so we herd it INWARD!
            const px = target.x - h.penX, pz = target.z - h.penZ;
            const pd = Math.max(0.1, Math.hypot(px, pz));
            const standX = target.x + (px / pd) * 1.6;
            const standZ = target.z + (pz / pd) * 1.6;
            const ox = standX - h.x, oz = standZ - h.z;
            const d = Math.max(0.1, Math.hypot(ox, oz));
            dx = ox / d;
            dz = oz / d;
            if (Math.hypot(target.x - h.x, target.z - h.z) < 2.3 && h.barkCd <= 0) wantBark = true;
          }
        }

        h.vx += dx * 32 * dt;
        h.vz += dz * 32 * dt;
        h.vx *= Math.pow(0.09, dt);
        h.vz *= Math.pow(0.09, dt);
        h.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, h.x + h.vx * dt));
        h.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, h.z + h.vz * dt));

        if (wantBark && h.barkCd <= 0) {
          h.barkCd = 0.75;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: h.x, y: 0.2, z: h.z }, h.pilot.hex);
          sheep.forEach((s) => {
            const sd = Math.hypot(s.x - h.x, s.z - h.z);
            if (sd > 0.01 && sd < 4.0) {
              s.vx += ((s.x - h.x) / sd) * 14.5;
              s.vz += ((s.z - h.z) / sd) * 14.5;
            }
          });
        }

        ctrl._syncMech3D(h, dt, 0.2);
        ctrl._syncDropShadow(h.shadow, h.x, h.z, 0);
      });

      for (let i = sheep.length - 1; i >= 0; i--) {
        const s = sheep[i];
        // Gentle scatter away from nearby herders
        herders.forEach((h) => {
          const sd = Math.hypot(s.x - h.x, s.z - h.z);
          if (sd > 0.01 && sd < 2.6) {
            s.vx += ((s.x - h.x) / sd) * 20 * dt;
            s.vz += ((s.z - h.z) / sd) * 20 * dt;
          }
        });
        s.vx *= Math.pow(0.28, dt);
        s.vz *= Math.pow(0.28, dt);
        s.x = Math.max(-W / 2 + 0.8, Math.min(W / 2 - 0.8, s.x + s.vx * dt));
        s.z = Math.max(-D / 2 + 0.8, Math.min(D / 2 - 0.8, s.z + s.vz * dt));
        s.mesh.position.set(s.x, 0.02 + Math.abs(Math.sin(elapsed * 7 + i)) * 0.28, s.z);
        if (Math.hypot(s.vx, s.vz) > 0.35) s.mesh.rotation.y = Math.atan2(s.vx, s.vz);

        // Check corralled into any player's pen!
        let scored = false;
        for (const h of herders) {
          if (Math.hypot(s.x - h.penX, s.z - h.penZ) < 2.25) {
            h.pts += s.val;
            if (s.isGold) sfx.star();
            else sfx.coin();
            ctrl.scene.spawn3DBurst({ x: h.penX, y: 1.0, z: h.penZ }, s.isGold ? 0xffe600 : h.pilot.color, 18);
            ctrl._spawnPopup(h.penX, 2.5, h.penZ, s.isGold ? '🐑 GOLD +28!' : '🐑 +12!', h.pilot.hex);
            ctrl.scene.minigameGroup.remove(s.mesh);
            sheep.splice(i, 1);
            scored = true;
            break;
          }
        }
        if (scored) continue;
      }

      ctrl._updateLiveHUD(DURATION - elapsed, herders.map((h) => ({ name: h.pilot.name, hex: h.pilot.hex, val: `🐑 ${h.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...herders.map((h) => h.pts));
        const scores = new Map();
        herders.forEach((h) => scores.set(h.pilot.id, Math.max(15, Math.min(100, Math.round((h.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🐑 SHEEP CORRAL COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 59. WHITEWATER RAPIDS SLALOM (Mario Party / LEGO River Rafting!) ====================
  RIVER_RAFTING(ctrl) {
    const DURATION = 30.0;
    const RIVER_W = 14.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 16.5, z: 16.5 }, { x: 0, y: 0.4, z: -2.0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(16.0, pal);

    const river = new THREE.Mesh(
      new THREE.BoxGeometry(RIVER_W, 0.8, 24.0),
      new THREE.MeshPhysicalMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.25, roughness: 0.08, clearcoat: 1.0 })
    );
    river.position.set(0, -0.4, -1.0);
    ctrl.scene.minigameGroup.add(river);

    // Grand Canyon Red-Rock Gorge Walls & 3D Evergreen Pine Trees along both riverbanks!
    const rockMat1 = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 });
    const rockMat2 = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.88 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    [-1, 1].forEach((side) => {
      const bankX = side * (RIVER_W / 2 + 1.85);
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.1, 24.0), rockMat1);
      ledge.position.set(bankX, 0.55, -1.0);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 24.0), rockMat2);
      upper.position.set(bankX + side * 1.6, 1.9, -1.0);
      ctrl.scene.minigameGroup.add(ledge, upper);
      for (let tz = -10; tz <= 6; tz += 5.2) {
        const tx = bankX + side * 0.4;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.2, 8), trunkMat);
        trunk.position.set(tx, 2.2, tz);
        const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.9, 8), pineMat);
        cone1.position.set(tx, 3.4, tz);
        const cone2 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.5, 8), pineMat);
        cone2.position.set(tx, 4.45, tz);
        ctrl.scene.minigameGroup.add(trunk, cone1, cone2);
      }
    });

    const objects = [];
    const spawnRiverObj = () => {
      const isRock = Math.random() < 0.46;
      const ox = (Math.random() - 0.5) * (RIVER_W - 2.6);
      const col = isRock ? 0x78716c : 0x00ff9d;
      const mesh = new THREE.Mesh(
        isRock ? new THREE.DodecahedronGeometry(0.95, 0) : new THREE.TorusGeometry(1.15, 0.16, 8, 20),
        new THREE.MeshStandardMaterial({ color: col, emissive: isRock ? 0xff2a54 : col, emissiveIntensity: isRock ? 0.25 : 1.3 })
      );
      mesh.position.set(ox, isRock ? 0.7 : 1.1, -13.0);
      ctrl.scene.minigameGroup.add(mesh);
      objects.push({ isRock, x: ox, z: -13.0, hitBy: new Set(), mesh });
    };

    const rafters = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 2.8,
      y: 0.2,
      z: 5.5,
      vx: 0,
      vz: 0,
      boostCd: 0,
      pts: 20,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let spawnCd = 0.3;
    const syncStart = () => {
      rafters.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, rafters.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '🛶 20' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      const flowSpd = 10.5 + elapsed * 0.28;

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnRiverObj();
        spawnCd = 0.55;
      }

      for (let i = objects.length - 1; i >= 0; i--) {
        const o = objects[i];
        o.z += flowSpd * dt;
        o.mesh.position.z = o.z;
        if (o.z > 12.0) {
          ctrl.scene.minigameGroup.remove(o.mesh);
          objects.splice(i, 1);
        }
      }

      rafters.forEach((r) => {
        if (r.boostCd > 0) r.boostCd -= dt;
        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.boostCd <= 0) {
            r.boostCd = 1.2;
            r.vx += dx * 12;
            r.vz -= 8;
            sfx.boost();
          }
        } else {
          const rock = objects.find((o) => o.isRock && o.z < r.z && o.z > r.z - 5.5 && Math.abs(o.x - r.x) < 1.8);
          if (rock) dx = r.x >= rock.x ? 1 : -1;
          else {
            const gate = objects.find((o) => !o.isRock && o.z < r.z && !o.hitBy.has(r.pilot.id));
            if (gate) dx = Math.sign(gate.x - r.x) * 0.85;
          }
        }

        r.vx += dx * 30 * dt;
        r.vz += dz * 24 * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x = Math.max(-RIVER_W / 2 + 1.0, Math.min(RIVER_W / 2 - 1.0, r.x + r.vx * dt));
        r.z = Math.max(-3.0, Math.min(8.2, r.z + r.vz * dt));

        objects.forEach((o) => {
          if (!o.hitBy.has(r.pilot.id) && Math.hypot(r.x - o.x, r.z - o.z) < 1.55) {
            o.hitBy.add(r.pilot.id);
            if (o.isRock) {
              r.pts = Math.max(5, r.pts - 10);
              sfx.mineExplode();
              ctrl.scene.triggerShake(0.3, 0.15);
              ctrl._spawnPopup(r.x, 2.3, r.z, '🪨 CRASH -10!', '#ff2a54');
            } else {
              r.pts += 16;
              sfx.coin();
              ctrl.scene.spawn3DBurst({ x: o.x, y: 1.1, z: o.z }, 0x00ff9d, 14);
              ctrl._spawnPopup(r.x, 2.3, r.z, '🛶 GATE +16!', '#00ff9d');
            }
          }
        });

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, rafters.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `🛶 ${r.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(20, ...rafters.map((r) => r.pts));
        const scores = new Map();
        rafters.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🛶 RAPIDS SLALOM COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 60. 3D NEON LABYRINTH KEY-RUN (Mario Party / Pummel Maze Escape!) ====================
  MAZE_ESCAPE(ctrl) {
    const DURATION = 38.0;
    const W = 26.0;
    const D = 20.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 23.5, z: 23.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0xd6d3d1, deckAlt: 0xa8a29e, rim: 0x22c55e }, 'checker');
    ctrl._buildStadiumBackdrop(19.5, pal);

    // Royal Garden Sculpted Topiary Hedge-Maze Walls + Blooming Golden Flowers + Ivory Stone Archway!
    const walls = [
      { x: -6.4, z: -3.6, w: 0.85, d: 6.2 },
      { x: 6.4, z: -3.6, w: 0.85, d: 6.2 },
      { x: -6.4, z: 3.6, w: 0.85, d: 6.2 },
      { x: 6.4, z: 3.6, w: 0.85, d: 6.2 },
      { x: 0, z: -4.6, w: 6.0, d: 0.85 },
      { x: 0, z: 4.6, w: 6.0, d: 0.85 }
    ];
    const hedgeMat = new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.72, clearcoat: 0.25 });
    const stoneTrim = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.55 });
    const flowerMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.3, clearcoat: 0.9 });
    walls.forEach((wl) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(wl.w + 0.18, 0.34, wl.d + 0.18), stoneTrim);
      curb.position.set(wl.x, 0.17, wl.z);
      const bush = new THREE.Mesh(new THREE.BoxGeometry(wl.w, 1.55, wl.d), hedgeMat);
      bush.position.set(wl.x, 1.05, wl.z);
      bush.castShadow = true;
      ctrl.scene.minigameGroup.add(curb, bush);
      const blossoms = wl.w > wl.d ? 3 : 3;
      for (let f = -1; f <= 1; f++) {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), flowerMat);
        fl.position.set(wl.x + (wl.w > wl.d ? f * 1.9 : 0), 1.88, wl.z + (wl.d > wl.w ? f * 2.1 : 0));
        ctrl.scene.minigameGroup.add(fl);
      }
    });
    // Grand Ivory Garden Stone Archway behind North edge
    [-2.4, 2.4].forEach((ax) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.4, 12), stoneTrim);
      col.position.set(ax, 2.2, -D / 2 - 0.95);
      ctrl.scene.minigameGroup.add(col);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.75, 1.15), stoneTrim);
    lintel.position.set(0, 4.55, -D / 2 - 0.95);
    ctrl.scene.minigameGroup.add(lintel);

    // Spawning Golden Vault Keys inside the Labyrinth!
    const keys = [];
    const KEY_SPOTS = [
      { x: 0, z: 0 }, { x: -10.2, z: 0 }, { x: 10.2, z: 0 },
      { x: 0, z: -7.6 }, { x: 0, z: 7.6 }, { x: -3.2, z: 0 }, { x: 3.2, z: 0 }
    ];
    const spawnKey = () => {
      const sp = KEY_SPOTS[Math.floor(Math.random() * KEY_SPOTS.length)];
      const m = createKey3D(1.2);
      m.position.set(sp.x, 1.15, sp.z);
      ctrl.scene.minigameGroup.add(m);
      keys.push({ x: sp.x, z: sp.z, mesh: m });
    };
    for (let i = 0; i < 4; i++) spawnKey();

    const runners = ctrl.allPilots.map((p, i) => {
      const corners = [[-10.4, -7.6], [10.4, -7.6], [-10.4, 7.6], [10.4, 7.6]];
      const c = corners[i] || corners[0];
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: c[0],
        y: 0.2,
        z: c[1],
        vx: 0,
        vz: 0,
        dashCd: 0,
        pts: 0,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      runners.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '🗝️ 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      while (keys.length < 4) spawnKey();
      keys.forEach((k) => { k.mesh.rotation.y += dt * 3; });

      runners.forEach((r) => {
        if (r.dashCd > 0) r.dashCd -= dt;
        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.3;
            const l = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / l) * 18;
            r.vz += (dz / l) * 18;
            sfx.boost();
          }
        } else {
          let best = keys[0];
          let bestD = Infinity;
          keys.forEach((k) => {
            const d = Math.hypot(k.x - r.x, k.z - r.z);
            if (d < bestD) { bestD = d; best = k; }
          });
          if (best) {
            dx = (best.x - r.x) / Math.max(0.1, bestD);
            dz = (best.z - r.z) / Math.max(0.1, bestD);
          }
        }

        r.vx += dx * 32 * dt;
        r.vz += dz * 32 * dt;
        r.vx *= Math.pow(0.09, dt);
        r.vz *= Math.pow(0.09, dt);
        let nx = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, r.x + r.vx * dt));
        let nz = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, r.z + r.vz * dt));

        // Resolve neon maze wall collisions cleanly
        for (const wl of walls) {
          if (Math.abs(nx - wl.x) < wl.w / 2 + 0.72 && Math.abs(nz - wl.z) < wl.d / 2 + 0.72) {
            if (Math.abs(r.x - wl.x) >= wl.w / 2 + 0.65) nx = r.x;
            else nz = r.z;
          }
        }
        r.x = nx;
        r.z = nz;

        for (let ki = keys.length - 1; ki >= 0; ki--) {
          const k = keys[ki];
          if (Math.hypot(r.x - k.x, r.z - k.z) < 1.35) {
            r.pts += 20;
            sfx.star();
            ctrl.scene.spawn3DBurst({ x: k.x, y: 1.0, z: k.z }, 0xffe600, 18);
            ctrl._spawnPopup(k.x, 2.4, k.z, '🗝️ +20!', r.pilot.hex);
            ctrl.scene.minigameGroup.remove(k.mesh);
            keys.splice(ki, 1);
          }
        }

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `🗝️ ${r.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...runners.map((r) => r.pts));
        const scores = new Map();
        runners.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🗝️ LABYRINTH RUN COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 61. SPOTLIGHT MUSICAL CHAIRS (Mario Party / LEGO Disco Freeze!) ====================
  DISCO_FREEZE(ctrl) {
    const DURATION = 30.0;
    const W = 18.0;
    const D = 14.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.5, z: 18.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x1e1b4b, deckAlt: 0x312e81, rim: 0xec4899 }, 'checker');
    ctrl._buildStadiumBackdrop(15.0, pal);

    // Studio 54 Disco Club Backdrop: Faceted 3D Mirrorball + DJ Turntable Booth + Twin Speaker Stacks!
    const mirrorBall = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.45, 2),
      new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.96, roughness: 0.08, clearcoat: 1.0, flatShading: true })
    );
    mirrorBall.position.set(0, 6.2, -D / 2 - 0.6);
    const ballRod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 }));
    ballRod.position.set(0, 8.2, -D / 2 - 0.6);
    // DJ Booth + Twin Turntable Platters
    const djDesk = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 1.5, 1.6),
      new THREE.MeshPhysicalMaterial({ color: 0x0f172a, emissive: 0xec4899, emissiveIntensity: 0.25, roughness: 0.2, clearcoat: 0.9 })
    );
    djDesk.position.set(0, 0.75, -D / 2 - 1.15);
    const platMat = new THREE.MeshPhysicalMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.15 });
    [-1.25, 1.25].forEach((px) => {
      const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 16), platMat);
      platter.position.set(px, 1.58, -D / 2 - 1.15);
      ctrl.scene.minigameGroup.add(platter);
    });
    // Twin Giant Concert Speaker Towers
    const spkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
    const woofMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.3 });
    [-6.2, 6.2].forEach((sx) => {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 4.2, 1.6), spkMat);
      cab.position.set(sx, 2.1, -D / 2 - 1.2);
      const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 8, 18), woofMat);
      w1.position.set(sx, 1.2, -D / 2 - 0.35);
      const w2 = w1.clone();
      w2.position.y = 3.0;
      ctrl.scene.minigameGroup.add(cab, w1, w2);
    });
    ctrl.scene.minigameGroup.add(mirrorBall, ballRod, djDesk);

    // 3 Glowing Disco Spotlight Pads that relocate every round!
    const spots = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 0.1, 26),
        new THREE.MeshBasicMaterial({ color: 0x00ff9d, transparent: true, opacity: 0.72 })
      );
      m.position.set(0, 0.08, 0);
      ctrl.scene.minigameGroup.add(m);
      return { x: 0, z: 0, mesh: m };
    });

    const relocateSpots = () => {
      spots.forEach((sp, i) => {
        const a = (i / 3) * Math.PI * 2 + Math.random() * 1.4;
        sp.x = Math.cos(a) * (4.0 + Math.random() * 2.4);
        sp.z = Math.sin(a) * (3.2 + Math.random() * 1.8);
        sp.mesh.position.set(sp.x, 0.08, sp.z);
        sp.mesh.material.color.setHex(0x00ff9d);
      });
    };
    relocateSpots();

    const dancers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.0,
      y: 0.2,
      z: 0,
      vx: 0,
      vz: 0,
      shoveCd: 0,
      pts: 20,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let roundTimer = 3.2;
    const syncStart = () => {
      dancers.forEach((d) => {
        ctrl._syncMech3D(d, 0.016, 0.2);
        ctrl._syncDropShadow(d.shadow, d.x, d.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, dancers.map((d) => ({ name: d.pilot.name, hex: d.pilot.hex, val: '🪩 20' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      roundTimer -= dt;

      if (roundTimer <= 0) {
        // Score everyone standing inside a lit Spotlight!
        dancers.forEach((d) => {
          const safe = spots.some((sp) => Math.hypot(d.x - sp.x, d.z - sp.z) < 2.25);
          if (safe) {
            d.pts += 22;
            ctrl.scene.spawn3DBurst({ x: d.x, y: 1.2, z: d.z }, 0x00ff9d, 16);
            ctrl._spawnPopup(d.x, 2.5, d.z, '🪩 SAFE +22!', '#00ff9d');
          } else {
            d.pts = Math.max(5, d.pts - 8);
            ctrl.scene.spawn3DBurst({ x: d.x, y: 1.2, z: d.z }, 0xff2a54, 14);
            ctrl._spawnPopup(d.x, 2.5, d.z, '⚡ DARK -8!', '#ff2a54');
          }
        });
        sfx.star();
        relocateSpots();
        roundTimer = 3.2;
      }

      dancers.forEach((d) => {
        if (d.shoveCd > 0) d.shoveCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantShove = false;

        if (d.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(d.pilot.id, d.seatIdx, d);
          dx = v.dx;
          dz = v.dz;
          wantShove = ctrl._consumeDash(d.pilot.id);
        } else {
          let best = spots[0];
          let bestD = Infinity;
          spots.forEach((sp) => {
            const dist = Math.hypot(sp.x - d.x, sp.z - d.z);
            if (dist < bestD) { bestD = dist; best = sp; }
          });
          if (best && bestD > 0.6) {
            dx = (best.x - d.x) / bestD;
            dz = (best.z - d.z) / bestD;
          }
        }

        if (wantShove && d.shoveCd <= 0) {
          d.shoveCd = 1.25;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: d.x, y: 0.16, z: d.z }, d.pilot.hex);
          dancers.forEach((o) => {
            if (o === d) return;
            const od = Math.hypot(o.x - d.x, o.z - d.z);
            if (od > 0.01 && od < 2.6) {
              o.vx += ((o.x - d.x) / od) * 18;
              o.vz += ((o.z - d.z) / od) * 18;
              sfx.pongHit();
            }
          });
        }

        d.vx += dx * 32 * dt;
        d.vz += dz * 32 * dt;
        d.vx *= Math.pow(0.1, dt);
        d.vz *= Math.pow(0.1, dt);
        d.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, d.x + d.vx * dt));
        d.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, d.z + d.vz * dt));

        ctrl._syncMech3D(d, dt, 0.2);
        ctrl._syncDropShadow(d.shadow, d.x, d.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, dancers.map((d) => ({ name: d.pilot.name, hex: d.pilot.hex, val: `🪩 ${d.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(20, ...dancers.map((d) => d.pts));
        const scores = new Map();
        dancers.forEach((d) => scores.set(d.pilot.id, Math.max(15, Math.min(100, Math.round((d.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🪩 DISCO SPOTLIGHT COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 62. JETPACK AIR-SHOW SLALOM (Mario Party / LEGO Flight Rings!) ====================
  JETPACK_HOOPS(ctrl) {
    const DURATION = 30.0;
    const W = 16.0;
    const H = 9.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 6.5, z: 18.2 }, { x: 0, y: 4.5, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);
    // Air-Race Striped Sky Pylons & Fluffy Cloud Banks flanking the Jetpack Flight Corridor!
    const airRed = new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.25, clearcoat: 0.8 });
    const airWht = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.8 });
    [-10.2, 10.2].forEach((px) => {
      const base = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 12), airRed);
      base.position.set(px, 2.1, -6.5);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.6, 12), airWht);
      top.position.set(px, 5.6, -6.5);
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), airWht);
      cloud.scale.set(1.6, 0.7, 1.0);
      cloud.position.set(px * 1.15, 0.4, -4.5);
      ctrl.scene.minigameGroup.add(base, top, cloud);
    });

    const flyers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.2,
      y: 4.5,
      z: 2.0,
      vx: 0,
      vy: 0,
      boostCd: 0,
      pts: 0
    }));

    const hoops = [];
    const spawnHoop = () => {
      const isMine = Math.random() < 0.3;
      const isGold = !isMine && Math.random() < 0.3;
      const hx = (Math.random() - 0.5) * (W - 3.0);
      const hy = 2.0 + Math.random() * (H - 3.0);
      const col = isMine ? 0xff2a54 : isGold ? 0xffe600 : 0x00e5ff;
      let mesh;
      if (isMine) {
        mesh = createFishingTarget3D('mine', 1);
      } else {
        mesh = new THREE.Group();
        const hoopRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.35, 0.18, 10, 24),
          new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.75, metalness: 0.55, roughness: 0.18, clearcoat: 0.9 })
        );
        mesh.add(hoopRing);
        if (isGold) {
          const starBadge = createStar3D(0xffe600, 0.72);
          mesh.add(starBadge);
        }
      }
      mesh.position.set(hx, hy, -15.0);
      ctrl.scene.minigameGroup.add(mesh);
      hoops.push({ isMine, isGold, col, x: hx, y: hy, z: -15.0, hitBy: new Set(), mesh });
    };

    let elapsed = 0;
    let spawnCd = 0.35;
    const syncStart = () => {
      flyers.forEach((f) => {
        const pv = ctrl.scene.playerVisuals[f.pilot.id];
        if (pv) { pv.group.visible = true; pv.group.position.set(f.x, f.y, f.z); pv.group.rotation.set(0, Math.PI, 0); }
      });
      ctrl._updateLiveHUD(DURATION, flyers.map((f) => ({ name: f.pilot.name, hex: f.pilot.hex, val: '✈️ 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnHoop();
        spawnCd = 0.58;
      }

      for (let i = hoops.length - 1; i >= 0; i--) {
        const hp = hoops[i];
        hp.z += 11.5 * dt;
        hp.mesh.position.z = hp.z;
        hp.mesh.rotation.z += dt * 1.5;
        if (hp.z > 7.5) {
          ctrl.scene.minigameGroup.remove(hp.mesh);
          hoops.splice(i, 1);
        }
      }

      flyers.forEach((f) => {
        if (f.boostCd > 0) f.boostCd -= dt;
        let dx = 0;
        let dy = 0;

        if (f.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(f.pilot.id, f.seatIdx, { x: f.x, z: 0 });
          dx = v.dx;
          dy = -v.dz;
          if (ctrl._consumeDash(f.pilot.id) && f.boostCd <= 0) {
            f.boostCd = 1.0;
            f.vx += dx * 12;
            f.vy += dy * 10;
            sfx.boost();
          }
        } else {
          const target = hoops.find((h) => !h.isMine && h.z < f.z && !h.hitBy.has(f.pilot.id));
          if (target) {
            const ox = target.x - f.x, oy = target.y - f.y;
            const d = Math.max(0.1, Math.hypot(ox, oy));
            dx = ox / d;
            dy = oy / d;
          }
        }

        f.vx += dx * 28 * dt;
        f.vy += dy * 26 * dt;
        f.vx *= Math.pow(0.12, dt);
        f.vy *= Math.pow(0.12, dt);
        f.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, f.x + f.vx * dt));
        f.y = Math.max(1.4, Math.min(H - 0.6, f.y + f.vy * dt));

        hoops.forEach((hp) => {
          if (!hp.hitBy.has(f.pilot.id) && Math.abs(hp.z - f.z) < 1.1 && Math.hypot(f.x - hp.x, f.y - hp.y) < 1.75) {
            hp.hitBy.add(f.pilot.id);
            if (hp.isMine) {
              f.pts = Math.max(0, f.pts - 10);
              sfx.mineExplode();
              ctrl._spawnPopup(f.x, f.y + 1.2, f.z, '💣 -10!', '#ff2a54');
            } else {
              const gain = hp.isGold ? 26 : 14;
              f.pts += gain;
              if (hp.isGold) sfx.star();
              else sfx.coin();
              ctrl.scene.spawn3DBurst({ x: f.x, y: f.y, z: f.z }, hp.col, 16);
              ctrl._spawnPopup(f.x, f.y + 1.2, f.z, `✈️ +${gain}!`, hp.isGold ? '#ffe600' : '#00e5ff');
            }
          }
        });

        const pv = ctrl.scene.playerVisuals[f.pilot.id];
        if (pv) {
          pv.group.position.set(f.x, f.y, f.z);
          pv.group.rotation.z = -f.vx * 0.04;
        }
      });

      ctrl._updateLiveHUD(DURATION - elapsed, flyers.map((f) => ({ name: f.pilot.name, hex: f.pilot.hex, val: `✈️ ${f.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...flyers.map((f) => f.pts));
        const scores = new Map();
        flyers.forEach((f) => scores.set(f.pilot.id, Math.max(15, Math.min(100, Math.round((f.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '✈️ JETPACK AIR-SHOW COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 63. 3D TRAP-BRIDGE PATH SPRINT (Mario Party / Pummel Bomb-Tile Bridge!) ====================
  MINESWEEPER_DASH(ctrl) {
    const DURATION = 30.0;
    const COLS = 5;
    const ROWS = 5;
    const TILE = 2.6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.5, z: 18.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Start & Finish Gold Decks
    const startDeck = new THREE.Mesh(
      new THREE.BoxGeometry(COLS * TILE + 1.0, 0.7, 2.8),
      new THREE.MeshStandardMaterial({ color: pal.deck, roughness: 0.4 })
    );
    startDeck.position.set(0, -0.35, (ROWS / 2) * TILE + 1.5);
    const finDeck = new THREE.Mesh(
      new THREE.BoxGeometry(COLS * TILE + 1.0, 0.7, 2.8),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 0.6 })
    );
    finDeck.position.set(0, -0.35, -(ROWS / 2) * TILE - 1.5);
    ctrl.scene.minigameGroup.add(startDeck, finDeck);
    // Ancient Temple Bridge Stone Guardian Pillars with Glowing Emerald Beacons at the Finish Deck!
    const brStone = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.78 });
    const emGlow = new THREE.MeshBasicMaterial({ color: 0x00ff9d });
    [-6.6, 6.6].forEach((bx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.4, 1.15), brStone);
      col.position.set(bx, 2.2, -(ROWS / 2) * TILE - 2.6);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), emGlow);
      gem.position.set(bx, 4.95, -(ROWS / 2) * TILE - 2.6);
      ctrl.scene.minigameGroup.add(col, gem);
    });

    const tiles = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tx = (c - (COLS - 1) / 2) * TILE;
        const tz = (r - (ROWS - 1) / 2) * TILE;
        const mat = new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x0f172a, emissiveIntensity: 0.25, roughness: 0.35 });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(TILE - 0.16, 0.65, TILE - 0.16), mat);
        mesh.position.set(tx, -0.32, tz);
        ctrl.scene.minigameGroup.add(mesh);
        tiles.push({ r, c, x: tx, z: tz, safe: false, revealed: false, mat, mesh });
      }
    }

    let safePath = [];
    let previewTimer = 2.4;
    const rollSafePath = () => {
      tiles.forEach((t) => { t.safe = false; t.revealed = false; t.mat.color.setHex(0x334155); t.mat.emissive.setHex(0x0f172a); });
      safePath = [];
      let curCol = Math.floor(Math.random() * COLS);
      for (let r = ROWS - 1; r >= 0; r--) {
        const t = tiles.find((x) => x.r === r && x.c === curCol);
        if (t) { t.safe = true; safePath.push(t); }
        // Also make one adjacent column safe to keep flow lively!
        const nextCol = Math.max(0, Math.min(COLS - 1, curCol + (Math.random() < 0.5 ? 1 : -1)));
        const t2 = tiles.find((x) => x.r === r && x.c === nextCol);
        if (t2) { t2.safe = true; }
        curCol = nextCol;
      }
      previewTimer = 2.2;
      sfx.quickDrawGo();
    };
    rollSafePath();

    const runners = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 2.8,
      y: 0.2,
      z: (ROWS / 2) * TILE + 1.4,
      vx: 0,
      vz: 0,
      dashCd: 0,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    const syncStart = () => {
      runners.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '💣 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      if (previewTimer > 0) {
        previewTimer -= dt;
        tiles.forEach((t) => {
          if (t.safe) {
            t.mat.color.setHex(previewTimer > 0 ? 0x00ff9d : 0x334155);
            t.mat.emissive.setHex(previewTimer > 0 ? 0x00ff9d : 0x0f172a);
          }
        });
      }

      runners.forEach((r) => {
        if (r.dashCd > 0) r.dashCd -= dt;
        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.2;
            const l = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / l) * 16;
            r.vz += (dz / l) * 16;
            sfx.boost();
          }
        } else {
          const nextStep = safePath.find((t) => t.z < r.z - 0.4) || { x: 0, z: -(ROWS / 2) * TILE - 1.5 };
          const ox = nextStep.x - r.x, oz = nextStep.z - r.z;
          const d = Math.max(0.1, Math.hypot(ox, oz));
          dx = ox / d;
          dz = oz / d;
        }

        r.vx += dx * 28 * dt;
        r.vz += dz * 28 * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x = Math.max(-(COLS / 2) * TILE, Math.min((COLS / 2) * TILE, r.x + r.vx * dt));
        r.z = Math.max(-(ROWS / 2) * TILE - 2.2, Math.min((ROWS / 2) * TILE + 2.2, r.z + r.vz * dt));

        // Check tile under feet
        for (const t of tiles) {
          if (Math.abs(r.x - t.x) < TILE * 0.46 && Math.abs(r.z - t.z) < TILE * 0.46) {
            if (!t.safe) {
              t.mat.color.setHex(0xff2a54);
              t.mat.emissive.setHex(0xff2a54);
              r.z = (ROWS / 2) * TILE + 1.4;
              sfx.mineExplode();
              ctrl.scene.spawn3DBurst({ x: t.x, y: 0.6, z: t.z }, 0xff2a54, 18);
              ctrl._spawnPopup(t.x, 2.3, t.z, '💣 TRAP!', '#ff2a54');
            } else {
              t.mat.color.setHex(0x00ff9d);
              t.mat.emissive.setHex(0x00ff9d);
            }
            break;
          }
        }

        // Reached Gold Finish Deck!
        if (r.z < -(ROWS / 2) * TILE - 0.5) {
          r.pts += 30;
          r.z = (ROWS / 2) * TILE + 1.4;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: r.x, y: 1.2, z: -(ROWS / 2) * TILE - 1.2 }, 0xffe600, 24);
          ctrl._spawnPopup(r.x, 2.5, -(ROWS / 2) * TILE - 1.2, '🏆 CROSS +30!', r.pilot.hex);
          rollSafePath();
        }

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `🏆 ${r.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...runners.map((r) => r.pts));
        const scores = new Map();
        runners.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '💣 TRAP-BRIDGE COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 64. SPINNING CLOCKWORK GEARS (Mario Party / LEGO Rotating Gears!) ====================
  FERRIS_JUMP(ctrl) {
    const DURATION = 30.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.5, z: 18.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    // 3 Giant Interlocking Counter-Rotating Toothed 3D Clockwork Gears + Steampunk Clocktower Dial!
    const brassClockMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2, clearcoat: 0.9 });
    const clockFace = new THREE.Group();
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.4, 0.5, 28),
      new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.35, clearcoat: 0.6 })
    );
    dial.rotation.x = Math.PI / 2;
    const dialRim = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.28, 10, 28), brassClockMat);
    const handH = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.4, 0.16), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    handH.position.set(0, 1.0, 0.35);
    const handM = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.16), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    handM.rotation.z = -0.85;
    handM.position.set(1.2, 0.95, 0.38);
    clockFace.add(dial, dialRim, handH, handM);
    for (let h = 0; h < 12; h++) {
      const ha = (h / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.12), brassClockMat);
      tick.position.set(Math.cos(ha) * 3.65, Math.sin(ha) * 3.65, 0.3);
      tick.rotation.z = ha - Math.PI / 2;
      clockFace.add(tick);
    }
    clockFace.position.set(0, 4.4, -10.8);
    ctrl.scene.minigameGroup.add(clockFace);

    const gears = [
      { x: -5.2, z: 0, r: 4.8, dir: 1, col: 0xf59e0b },
      { x: 0, z: -4.2, r: 4.6, dir: -1, col: 0x00e5ff },
      { x: 5.2, z: 0, r: 4.8, dir: 1, col: 0xec4899 }
    ].map((g) => {
      const grp = new THREE.Group();
      const gearMat = new THREE.MeshPhysicalMaterial({ color: g.col, emissive: g.col, emissiveIntensity: 0.22, roughness: 0.24, metalness: 0.62, clearcoat: 0.85 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(g.r, g.r * 0.96, 1.0, 24), gearMat);
      body.position.y = -0.5;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.26, 16), brassClockMat);
      hub.position.y = 0.08;
      grp.add(body, hub);
      for (let t = 0; t < 12; t++) {
        const ta = (t / 12) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.92, 0.95), gearMat);
        tooth.position.set(Math.cos(ta) * (g.r + 0.28), -0.5, Math.sin(ta) * (g.r + 0.28));
        tooth.rotation.y = -ta;
        grp.add(tooth);
      }
      grp.position.set(g.x, 0, g.z);
      ctrl.scene.minigameGroup.add(grp);
      return { ...g, mesh: grp };
    });

    const cogs = [];
    const spawnCog = () => {
      const g = gears[Math.floor(Math.random() * gears.length)];
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * (g.r - 1.4);
      const cx = g.x + Math.cos(a) * dist;
      const cz = g.z + Math.sin(a) * dist;
      const m = createCog3D(1.1);
      m.position.set(cx, 1.05, cz);
      ctrl.scene.minigameGroup.add(m);
      cogs.push({ x: cx, z: cz, mesh: m });
    };
    for (let i = 0; i < 6; i++) spawnCog();

    const runners = ctrl.allPilots.map((p, i) => {
      const g = gears[i % gears.length];
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: g.x,
        y: 0.2,
        z: g.z,
        vx: 0,
        vy: 0,
        vz: 0,
        airborne: false,
        pts: 25,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      runners.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '⚙️ 25' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      const spinRate = 0.75 + elapsed * 0.03;
      gears.forEach((g) => { g.mesh.rotation.y += g.dir * spinRate * dt; });
      while (cogs.length < 5) spawnCog();
      cogs.forEach((c) => { c.mesh.rotation.y += dt * 3; });

      runners.forEach((r) => {
        let dx = 0;
        let dz = 0;
        let wantJump = false;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantJump = ctrl._consumeDash(r.pilot.id);
        } else {
          let best = cogs[0];
          let bestD = Infinity;
          cogs.forEach((c) => {
            const d = Math.hypot(c.x - r.x, c.z - r.z);
            if (d < bestD) { bestD = d; best = c; }
          });
          if (best) {
            dx = (best.x - r.x) / Math.max(0.1, bestD);
            dz = (best.z - r.z) / Math.max(0.1, bestD);
          }
        }

        if (wantJump && !r.airborne) {
          r.airborne = true;
          r.vy = 11.2;
          sfx.boost();
        }
        if (r.airborne) {
          r.vy -= 26 * dt;
          r.y += r.vy * dt;
          if (r.y <= 0.2) { r.y = 0.2; r.vy = 0; r.airborne = false; }
        }

        // Apply rotational tangential carry of the gear under the player!
        const underGear = gears.find((g) => Math.hypot(r.x - g.x, r.z - g.z) <= g.r + 0.2);
        if (underGear && !r.airborne) {
          const rx = r.x - underGear.x;
          const rz = r.z - underGear.z;
          const ang = underGear.dir * spinRate * dt;
          r.x = underGear.x + rx * Math.cos(ang) - rz * Math.sin(ang);
          r.z = underGear.z + rx * Math.sin(ang) + rz * Math.cos(ang);
        }

        r.vx += dx * 32 * dt;
        r.vz += dz * 32 * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x += r.vx * dt;
        r.z += r.vz * dt;

        // Fell off gears -> respawn on center gear with -10 penalty!
        const onGear = gears.some((g) => Math.hypot(r.x - g.x, r.z - g.z) <= g.r + 0.35);
        if (!onGear && !r.airborne) {
          r.pts = Math.max(5, r.pts - 10);
          r.x = 0;
          r.z = -4.2;
          sfx.trap();
          ctrl._spawnPopup(0, 2.4, -4.2, '⚙️ SLIPPED -10!', '#ff2a54');
        }

        for (let ci = cogs.length - 1; ci >= 0; ci--) {
          const c = cogs[ci];
          if (Math.hypot(r.x - c.x, r.z - c.z) < 1.35) {
            r.pts += 16;
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: c.x, y: 1.0, z: c.z }, 0xffe600, 14);
            ctrl._spawnPopup(c.x, 2.4, c.z, '⚙️ +16!', r.pilot.hex);
            ctrl.scene.minigameGroup.remove(c.mesh);
            cogs.splice(ci, 1);
          }
        }

        ctrl._syncMech3D(r, dt, r.y);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, Math.max(0, r.y - 0.2));
      });

      ctrl._updateLiveHUD(DURATION - elapsed, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `⚙️ ${r.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(20, ...runners.map((r) => r.pts));
        const scores = new Map();
        runners.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '⚙️ CLOCKWORK GEARS COMPLETE!');
      }
    }, syncStart);
  }
};
