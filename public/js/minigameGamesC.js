// Chaos Verse — 8 Iconic Big-3 (Mario Party × LEGO Party × Pummel Party) 3D Mini-Games (Group C)
import * as THREE from 'three';
import { sfx } from './audio.js';
import { createAnvil3D, createGem3D, createStar3D, createGoldIdol3D } from './minigameModels.js';

export const GAMES_GROUP_C = {
  // ==================== 17. AVALANCHE BOULDER DODGE (Mario Party Snowball Summit / Pushy Penguins) ====================
  SNOWBALL_SUMMIT(ctrl) {
    const DURATION = 30.0;
    const W = 16.5;
    const D = 14.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 15.5, z: 18.8 }, { x: 0, y: 0.4, z: -1.5 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Tilted 3D Alpine Slope Floor
    const slopeTex = ctrl._makeFloorTexture('track', 0xe2e8f0, 0xcbd5e1, 0x38bdf8);
    const slope = new THREE.Mesh(
      new THREE.BoxGeometry(W, 1.0, D + 14),
      new THREE.MeshStandardMaterial({ map: slopeTex || null, color: slopeTex ? 0xffffff : 0xe2e8f0, roughness: 0.45 })
    );
    slope.position.set(0, -0.5, -3.0);
    slope.receiveShadow = true;
    ctrl.scene.minigameGroup.add(slope);

    // Alpine Ski Slalom Side Barriers, Red/Blue Slalom Gate Flags & Snow-Capped Evergreen Pines!
    const wallMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.2, clearcoat: 0.85 });
    const pineGreen = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.72 });
    const snowCap = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.28, clearcoat: 0.65 });
    const woodTrunk = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    [-W / 2 - 0.25, W / 2 + 0.25].forEach((wx, sideIdx) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, D + 14), wallMat);
      bar.position.set(wx, 0.45, -3.0);
      ctrl.scene.minigameGroup.add(bar);
      for (let gz = -13; gz <= 4; gz += 4.2) {
        const isRed = (Math.abs(Math.round(gz)) + sideIdx) % 2 === 0;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), new THREE.MeshStandardMaterial({ color: isRed ? 0xef4444 : 0x2563eb }));
        pole.position.set(wx * 0.96, 1.1, gz);
        const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.08), new THREE.MeshStandardMaterial({ color: isRed ? 0xef4444 : 0x2563eb }));
        pennant.position.set(wx * 0.96 + (sideIdx === 0 ? -0.35 : 0.35), 1.85, gz);
        ctrl.scene.minigameGroup.add(pole, pennant);
      }
      for (let pz = -14; pz <= 2; pz += 5.4) {
        const px = wx + (sideIdx === 0 ? -2.0 : 2.0);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.2, 8), woodTrunk);
        trunk.position.set(px, 0.6, pz);
        const b1 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 8), pineGreen);
        b1.position.set(px, 2.1, pz);
        const b2 = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.7, 8), snowCap);
        b2.position.set(px, 3.25, pz);
        ctrl.scene.minigameGroup.add(trunk, b1, b2);
      }
    });

    const boulders = [];
    const flags = [];
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.08 });
    const iceMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.55, roughness: 0.2 });

    const spawnBoulder = () => {
      const big = Math.random() < 0.48;
      const rad = big ? 1.55 : 0.88;
      const bx = (Math.random() - 0.5) * (W - rad * 2 - 0.8);
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), big ? snowMat : iceMat);
      mesh.position.set(bx, rad, -14.5);
      mesh.castShadow = true;
      ctrl.scene.minigameGroup.add(mesh);
      boulders.push({ x: bx, z: -14.5, r: rad, big, vz: (big ? 9.2 : 12.6) + Math.random() * 2.5, mesh });
    };

    const spawnFlag = () => {
      const fx = (Math.random() - 0.5) * (W - 3.0);
      const fz = (Math.random() - 0.5) * (D - 4.0) + 0.5;
      const mesh = createGem3D(0xffe600, 1.05);
      mesh.position.set(fx, 1.05, fz);
      ctrl.scene.minigameGroup.add(mesh);
      flags.push({ x: fx, z: fz, mesh });
    };
    spawnFlag();

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.2,
      y: 0.2,
      z: 3.4,
      vx: 0,
      vz: 0,
      jumpH: 0,
      jumpVy: 0,
      hp: 3,
      invuln: 0,
      flags: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let spawnCd = 0.5;
    let flagCd = 2.8;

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

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnBoulder();
        if (elapsed > 8 && Math.random() < 0.45) spawnBoulder();
        spawnCd = Math.max(0.32, 0.78 - elapsed * 0.022);
      }

      flagCd -= dt;
      if (flagCd <= 0 && flags.length < 3) {
        spawnFlag();
        flagCd = 2.6;
      }

      for (let i = boulders.length - 1; i >= 0; i--) {
        const b = boulders[i];
        b.z += b.vz * dt;
        b.mesh.position.set(b.x, b.r, b.z);
        b.mesh.rotation.x += (b.vz / b.r) * dt;
        if (b.z > D / 2 + 3.5) {
          ctrl.scene.minigameGroup.remove(b.mesh);
          boulders.splice(i, 1);
        }
      }

      flags.forEach((f, idx) => {
        f.mesh.rotation.y += 4 * dt;
        f.mesh.position.y = 1.0 + Math.sin(elapsed * 5 + idx) * 0.22;
      });

      let aliveCount = 0;
      racers.forEach((r) => {
        if (r.hp <= 0) {
          r.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[r.pilot.id];
          if (pv) pv.group.position.y = -6;
          return;
        }
        aliveCount++;
        if (r.invuln > 0) r.invuln -= dt;

        let dx = 0;
        let dz = 0;
        let wantJump = false;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantJump = ctrl._consumeDash(r.pilot.id);
        } else {
          if (flags.length) {
            const f = flags[0];
            const fd = Math.max(0.1, Math.hypot(f.x - r.x, f.z - r.z));
            dx = (f.x - r.x) / fd;
            dz = (f.z - r.z) / fd;
          }
          boulders.forEach((b) => {
            if (b.z < r.z + 1.2 && b.z > r.z - 8.5) {
              const distX = r.x - b.x;
              if (Math.abs(distX) < b.r + 1.8) {
                dx += (distX >= 0 ? 1 : -1) * 2.6;
                if (!b.big && Math.abs(b.z - r.z) < 2.2 && r.jumpH <= 0.02) wantJump = true;
              }
            }
          });
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        if (wantJump && r.jumpH <= 0.02) {
          r.jumpVy = 12.2;
          sfx.hop();
        }
        if (r.jumpH > 0 || r.jumpVy > 0) {
          r.jumpVy -= 30 * dt;
          r.jumpH = Math.max(0, r.jumpH + r.jumpVy * dt);
          if (r.jumpH === 0) r.jumpVy = 0;
        }

        r.vx = dx * 10.2;
        r.vz = dz * 8.6;
        r.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 2.0, Math.min(D / 2 - 1.2, r.z + r.vz * dt));

        // Boulder hit check (can jump over small ice balls!)
        if (r.invuln <= 0) {
          for (const b of boulders) {
            if (Math.hypot(r.x - b.x, r.z - b.z) < b.r + 0.72) {
              if (!b.big && r.jumpH > 1.15) continue;
              r.hp -= 1;
              r.invuln = 1.2;
              sfx.laserHit();
              ctrl.scene.triggerShake(0.36, 0.22);
              ctrl.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0x7dd3fc, 22);
              ctrl._spawnPopup(r.x, 2.5, r.z, '❄️ -1 ♥', '#ff2a54');
              break;
            }
          }
        }

        for (let fi = flags.length - 1; fi >= 0; fi--) {
          const f = flags[fi];
          if (Math.hypot(r.x - f.x, r.z - f.z) < 1.35) {
            r.flags += 1;
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: f.x, y: 1.0, z: f.z }, 0xffe600, 16);
            ctrl._spawnPopup(f.x, 2.3, f.z, '🚩 +12!', '#ffe600');
            ctrl.scene.minigameGroup.remove(f.mesh);
            flags.splice(fi, 1);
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
          val: r.hp > 0 ? `${'♥'.repeat(r.hp)} 🚩${r.flags}` : 'BURIED!',
          out: r.hp <= 0
        }))
      );

      if (elapsed >= DURATION || aliveCount === 0) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, Math.max(10, Math.min(100, r.hp * 22 + r.flags * 12))));
        ctrl._finishPartyMatch(scores, '❄️ AVALANCHE SURVIVED!');
      }
    }, syncStart);
  },

  // ==================== 18. CEILING CRUSH CUTOUT (Mario Party Booksquirm!) ====================
  SAFE_ZONE_SHUFFLE(ctrl) {
    const TOTAL_WAVES = 5;
    const W = 18.0;
    const D = 14.0;
    const SAFE_R = 2.15;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.5 }, { x: 0, y: 0.6, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'checker');
    ctrl._buildStadiumBackdrop(14.5, pal);

    // Giant Overhead 3D Mechanical Press Ceiling!
    const pressMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0xff2a54,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.65,
      transparent: true,
      opacity: 0.72
    });
    const pressSlab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 1.2, D + 0.4), pressMat);
    pressSlab.position.set(0, 12.0, 0);
    ctrl.scene.minigameGroup.add(pressSlab);
    // 4 Corner Hydraulic Press Steel Guide Columns!
    const hydSteel = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.78, roughness: 0.28 });
    const hydYellow = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.3, clearcoat: 0.7 });
    [[-W / 2 - 0.6, -D / 2 - 0.6], [W / 2 + 0.6, -D / 2 - 0.6], [-W / 2 - 0.6, D / 2 + 0.6], [W / 2 + 0.6, D / 2 + 0.6]].forEach(([hx, hz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 12.8, 12), hydSteel);
      col.position.set(hx, 6.4, hz);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.65, 12), hydYellow);
      collar.position.set(hx, 0.35, hz);
      ctrl.scene.minigameGroup.add(col, collar);
    });

    let safeZones = [];
    const clearSafeZones = () => {
      safeZones.forEach((sz) => ctrl.scene.minigameGroup.remove(sz.group));
      safeZones = [];
    };

    const spawnSafeZones = (count) => {
      clearSafeZones();
      for (let i = 0; i < count; i++) {
        let sx = 0;
        let sz = 0;
        for (let tries = 0; tries < 25; tries++) {
          sx = (Math.random() - 0.5) * (W - 5.2);
          sz = (Math.random() - 0.5) * (D - 4.8);
          if (safeZones.every((o) => Math.hypot(o.x - sx, o.z - sz) > SAFE_R * 2.4)) break;
        }
        const grp = new THREE.Group();
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(SAFE_R, SAFE_R, 0.12, 28),
          new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 1.2, transparent: true, opacity: 0.55 })
        );
        pad.position.y = 0.08;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(SAFE_R, 0.14, 8, 32),
          new THREE.MeshBasicMaterial({ color: 0xffe600 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.16;
        grp.add(pad, ring);
        grp.position.set(sx, 0, sz);
        ctrl.scene.minigameGroup.add(grp);
        safeZones.push({ x: sx, z: sz, r: SAFE_R, group: grp });
      }
    };

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.5,
      y: 0.2,
      z: i % 2 === 0 ? -3.0 : 3.0,
      vx: 0,
      vz: 0,
      dashCd: 0,
      alive: true,
      wavesCleared: 0,
      score: 100,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let wave = 0;
    let phase = 'RUN'; // 'RUN' | 'SLAM' | 'RESET'
    let phaseTimer = 3.2;
    let inited = false;

    const startWave = () => {
      const count = wave < 2 ? 3 : wave < 4 ? 2 : 1;
      spawnSafeZones(count);
      phase = 'RUN';
      phaseTimer = Math.max(2.1, 3.4 - wave * 0.28);
      pressSlab.position.y = 11.5;
      sfx.quickDrawGo();
      if (ctrl.dom.signalBanner) {
        ctrl.dom.signalBanner.classList.remove('hidden');
        ctrl.dom.signalBanner.style.color = '#00ff9d';
        ctrl.dom.signalBanner.style.borderColor = '#00ff9d';
        ctrl.dom.signalBanner.textContent = `🏗️ WAVE ${wave + 1}/${TOTAL_WAVES} — GET IN A GREEN CUTOUT!`;
      }
    };

    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(18, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      if (!inited) { inited = true; startWave(); }

      phaseTimer -= dt;
      if (phase === 'RUN') {
        const dropFrac = Math.max(0, 1 - phaseTimer / Math.max(2.1, 3.4 - wave * 0.28));
        pressSlab.position.y = 11.5 - dropFrac * 5.2;
        if (phaseTimer <= 0) {
          phase = 'SLAM';
          phaseTimer = 1.25;
          pressSlab.position.y = 1.1;
          sfx.mineExplode();
          ctrl.scene.triggerShake(0.65, 0.35);
          racers.forEach((r) => {
            if (!r.alive) return;
            const inSafe = safeZones.some((sz) => Math.hypot(r.x - sz.x, r.z - sz.z) <= sz.r + 0.35);
            if (!inSafe) {
              r.alive = false;
              r.score = Math.round(18 + (wave / TOTAL_WAVES) * 68);
              ctrl.scene.spawn3DBurst({ x: r.x, y: 0.8, z: r.z }, 0xff2a54, 24);
              ctrl._spawnPopup(r.x, 2.4, r.z, '💥 SQUISHED!', '#ff2a54');
              const pv = ctrl.scene.playerVisuals[r.pilot.id];
              if (pv) pv.group.scale.set(1.5, 0.18, 1.5);
            } else {
              r.wavesCleared += 1;
              ctrl._spawnPopup(r.x, 2.4, r.z, '✅ SAFE!', '#00ff9d');
            }
          });
        }
      } else if (phase === 'SLAM') {
        if (phaseTimer <= 0) {
          wave += 1;
          const aliveNow = racers.filter((r) => r.alive).length;
          if (wave >= TOTAL_WAVES || aliveNow <= 1) {
            const scores = new Map();
            racers.forEach((r) => scores.set(r.pilot.id, r.alive ? (aliveNow === 1 ? 100 : 94) : r.score));
            return ctrl._finishPartyMatch(scores, '🏗️ CEILING CRUSH COMPLETE!');
          }
          startWave();
        }
      }

      if (phase === 'RUN') {
        racers.forEach((r) => {
          if (!r.alive) return;
          if (r.dashCd > 0) r.dashCd -= dt;
          let dx = 0;
          let dz = 0;
          if (r.seatIdx !== -1) {
            const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
            dx = v.dx;
            dz = v.dz;
            if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
              r.dashCd = 1.1;
              const len = Math.max(0.1, Math.hypot(dx, dz));
              r.vx += (dx / len) * 18.5;
              r.vz += (dz / len) * 18.5;
              sfx.boost();
              ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, r.pilot.hex);
            }
          } else {
            let best = safeZones[0];
            let bestD = Infinity;
            safeZones.forEach((sz) => {
              const d = Math.hypot(sz.x - r.x, sz.z - r.z);
              if (d < bestD) { bestD = d; best = sz; }
            });
            if (best && bestD > 0.45) {
              dx = (best.x - r.x) / bestD;
              dz = (best.z - r.z) / bestD;
            }
          }
          r.vx += dx * 32 * dt;
          r.vz += dz * 32 * dt;
          r.vx *= Math.pow(0.1, dt);
          r.vz *= Math.pow(0.1, dt);
          r.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, r.x + r.vx * dt));
          r.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, r.z + r.vz * dt));
          ctrl._syncMech3D(r, dt, 0.2);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
        });

        // Shove rivals out of the safe cutout!
        for (let i = 0; i < racers.length; i++) {
          if (!racers[i].alive) continue;
          for (let j = i + 1; j < racers.length; j++) {
            if (!racers[j].alive) continue;
            const a = racers[i], b = racers[j];
            const dx = b.x - a.x, dz = b.z - a.z;
            const d = Math.hypot(dx, dz);
            if (d > 0 && d < 1.95) {
              const nx = dx / d, nz = dz / d;
              const imp = Math.max(10.5, ((a.vx - b.vx) * nx + (a.vz - b.vz) * nz) * 1.4);
              a.vx -= nx * imp; a.vz -= nz * imp;
              b.vx += nx * imp; b.vz += nz * imp;
              sfx.pongHit();
            }
          }
        }
      }

      ctrl._updateLiveHUD(
        Math.max(0, phaseTimer),
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.alive ? `W${wave + 1}/${TOTAL_WAVES}` : 'FLAT!',
          out: !r.alive
        }))
      );
    }, syncStart);
  },

  // ==================== 19. RICOCHET HOVER-TANKS (Mario Party Shell Shocked / Pummel Tanks!) ====================
  TANK_ARENA(ctrl) {
    const DURATION = 40.0;
    const W = 28.0;
    const D = 21.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 24.0, z: 24.0 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'checker');
    ctrl._buildStadiumBackdrop(20.5, pal);

    // 4 Sculpted Sandbag Bunker Cover Walls that tank shells ricochet off!
    const walls = [
      { x: -6.8, z: -4.2, hw: 2.0, hd: 0.85 },
      { x: 6.8, z: -4.2, hw: 2.0, hd: 0.85 },
      { x: -6.8, z: 4.2, hw: 2.0, hd: 0.85 },
      { x: 6.8, z: 4.2, hw: 2.0, hd: 0.85 }
    ];
    const sandbagMat = new THREE.MeshPhysicalMaterial({ color: 0xd6b98c, roughness: 0.78, clearcoat: 0.15 });
    const oliveMat = new THREE.MeshPhysicalMaterial({ color: 0x3f6212, roughness: 0.45, clearcoat: 0.35 });
    const trimMetal = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.28 });
    walls.forEach((b) => {
      const grp = new THREE.Group();
      const core = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 1.92, 1.55, b.hd * 1.85), oliveMat);
      core.position.y = 0.78;
      core.castShadow = true;
      grp.add(core);
      for (let row = 0; row < 2; row++) {
        for (let sx = -1; sx <= 1; sx++) {
          const bag = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 1.28, 10), sandbagMat);
          bag.rotation.z = Math.PI / 2;
          bag.position.set(sx * 1.24, 0.36 + row * 0.62, b.hd * 0.92);
          const bagB = bag.clone();
          bagB.position.z = -b.hd * 0.92;
          grp.add(bag, bagB);
        }
      }
      const cap = new THREE.Mesh(new THREE.BoxGeometry(b.hw * 2.02, 0.18, b.hd * 2.02), trimMetal);
      cap.position.y = 1.62;
      grp.add(cap);
      grp.position.set(b.x, 0, b.z);
      ctrl.scene.minigameGroup.add(grp);
    });
    // Back-corner toybox radar towers & wooden ammo crates
    [-W / 2 + 2.2, W / 2 - 2.2].forEach((rx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 3.2, 10), trimMetal);
      post.position.set(rx, 1.6, -D / 2 - 1.2);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.55, 14), oliveMat);
      dish.rotation.x = 0.75;
      dish.position.set(rx, 3.35, -D / 2 - 1.1);
      ctrl.scene.minigameGroup.add(post, dish);
    });

    const tanks = ctrl.allPilots.map((p, i) => {
      const sx = i % 2 === 0 ? -7.2 : 7.2;
      const sz = i < 2 ? -4.8 : 4.8;
      // Attach glowing tank cannon ring around mech
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.12, 0.14, 8, 20),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.1 })
      );
      ring.rotation.x = Math.PI / 2;
      ctrl.scene.minigameGroup.add(ring);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        z: sz,
        vx: 0,
        vz: 0,
        aimX: sx < 0 ? 1 : -1,
        aimZ: 0,
        fireCd: 0.4,
        hp: 3,
        invuln: 0,
        hits: 0,
        ring,
        shadow: ctrl._createDropShadow(1.05)
      };
    });

    const shells = [];
    const fireShell = (t) => {
      t.fireCd = 0.75;
      const len = Math.max(0.1, Math.hypot(t.aimX, t.aimZ));
      const nx = t.aimX / len;
      const nz = t.aimZ / len;
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 10, 10),
        new THREE.MeshBasicMaterial({ color: t.pilot.color })
      );
      mesh.position.set(t.x + nx * 1.3, 0.95, t.z + nz * 1.3);
      ctrl.scene.minigameGroup.add(mesh);
      shells.push({
        ownerId: t.pilot.id,
        color: t.pilot.color,
        hex: t.pilot.hex,
        x: t.x + nx * 1.3,
        z: t.z + nz * 1.3,
        vx: nx * 15.5,
        vz: nz * 15.5,
        bounces: 2,
        life: 3.0,
        mesh
      });
      sfx.pongHit();
      ctrl.scene.spawn3DShockwave({ x: t.x + nx * 1.1, y: 0.3, z: t.z + nz * 1.1 }, t.pilot.hex);
    };

    let elapsed = 0;
    const syncStart = () => {
      tanks.forEach((t) => {
        ctrl._syncMech3D(t, 0.016, 0.22);
        t.ring.position.set(t.x, 0.35, t.z);
        ctrl._syncDropShadow(t.shadow, t.x, t.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, tanks.map((t) => ({ name: t.pilot.name, hex: t.pilot.hex, val: '♥♥♥' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      // Update bouncing 3D plasma shells
      for (let i = shells.length - 1; i >= 0; i--) {
        const sh = shells[i];
        sh.life -= dt;
        sh.x += sh.vx * dt;
        sh.z += sh.vz * dt;
        if (Math.abs(sh.x) > W / 2 - 0.5) {
          sh.x = Math.sign(sh.x) * (W / 2 - 0.5);
          sh.vx *= -1;
          sh.bounces -= 1;
          sfx.diceTick();
        }
        if (Math.abs(sh.z) > D / 2 - 0.5) {
          sh.z = Math.sign(sh.z) * (D / 2 - 0.5);
          sh.vz *= -1;
          sh.bounces -= 1;
          sfx.diceTick();
        }
        // Bounce off cover blocks
        for (const b of walls) {
          if (Math.abs(sh.x - b.x) < b.hw + 0.35 && Math.abs(sh.z - b.z) < b.hd + 0.35) {
            if (Math.abs(sh.x - b.x) / b.hw > Math.abs(sh.z - b.z) / b.hd) sh.vx *= -1;
            else sh.vz *= -1;
            sh.bounces -= 1;
            break;
          }
        }
        sh.mesh.position.set(sh.x, 0.95, sh.z);

        let hit = false;
        for (const t of tanks) {
          if (t.hp <= 0 || t.invuln > 0) continue;
          if (t.pilot.id === sh.ownerId && sh.life > 2.65) continue;
          if (ctrl.areTeammates(sh.ownerId, t.pilot.id)) continue;
          if (Math.hypot(sh.x - t.x, sh.z - t.z) < 1.25) {
            t.hp -= 1;
            t.invuln = 1.0;
            const shooter = tanks.find((o) => o.pilot.id === sh.ownerId);
            if (shooter && shooter !== t) shooter.hits += 1;
            sfx.mineExplode();
            ctrl.scene.triggerShake(0.35, 0.2);
            ctrl.scene.spawn3DBurst({ x: t.x, y: 1.0, z: t.z }, sh.color, 22);
            ctrl._spawnPopup(t.x, 2.4, t.z, t.hp <= 0 ? '💥 KO!' : '🔥 HIT!', '#ff2a54');
            hit = true;
            break;
          }
        }

        if (hit || sh.bounces < 0 || sh.life <= 0) {
          ctrl.scene.minigameGroup.remove(sh.mesh);
          shells.splice(i, 1);
        }
      }

      let aliveCount = 0;
      tanks.forEach((t) => {
        if (t.hp <= 0) {
          t.ring.visible = false;
          t.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[t.pilot.id];
          if (pv) pv.group.position.y = -6;
          return;
        }
        aliveCount++;
        if (t.fireCd > 0) t.fireCd -= dt;
        if (t.invuln > 0) t.invuln -= dt;

        let dx = 0;
        let dz = 0;
        let wantFire = false;
        if (t.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(t.pilot.id, t.seatIdx, t);
          dx = v.dx;
          dz = v.dz;
          wantFire = ctrl._consumeDash(t.pilot.id);
        } else {
          const target = tanks.find((o) => o !== t && o.hp > 0 && !ctrl.areTeammates(t.pilot, o.pilot));
          if (target) {
            const ox = target.x - t.x, oz = target.z - t.z;
            const d = Math.max(0.1, Math.hypot(ox, oz));
            t.aimX = ox / d;
            t.aimZ = oz / d;
            dx = d > 6.5 ? ox / d : -oz / d;
            dz = d > 6.5 ? oz / d : ox / d;
            if (t.fireCd <= 0 && Math.random() < 0.045) wantFire = true;
          }
        }

        if (Math.hypot(dx, dz) > 0.15) {
          t.aimX = dx;
          t.aimZ = dz;
        }
        if (wantFire && t.fireCd <= 0) fireShell(t);

        t.vx = dx * 8.6;
        t.vz = dz * 8.6;
        t.x = Math.max(-W / 2 + 1.1, Math.min(W / 2 - 1.1, t.x + t.vx * dt));
        t.z = Math.max(-D / 2 + 1.1, Math.min(D / 2 - 1.1, t.z + t.vz * dt));
        for (const b of walls) {
          if (Math.abs(t.x - b.x) < b.hw + 0.95 && Math.abs(t.z - b.z) < b.hd + 0.95) {
            if (Math.abs(t.x - b.x) / b.hw > Math.abs(t.z - b.z) / b.hd) t.x = b.x + Math.sign(t.x - b.x) * (b.hw + 0.95);
            else t.z = b.z + Math.sign(t.z - b.z) * (b.hd + 0.95);
          }
        }

        ctrl._syncMech3D(t, dt, 0.22);
        t.ring.position.set(t.x, 0.35, t.z);
        ctrl._syncDropShadow(t.shadow, t.x, t.z, 0);
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        tanks.map((t) => ({
          name: t.pilot.name,
          hex: t.pilot.hex,
          val: t.hp > 0 ? `${'♥'.repeat(t.hp)} · ${t.hits}🎯` : 'KO!',
          out: t.hp <= 0
        }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        tanks.forEach((t) => scores.set(t.pilot.id, Math.max(12, Math.min(100, t.hp * 24 + t.hits * 14 + (t.hp > 0 && aliveCount === 1 ? 20 : 0)))));
        ctrl._finishPartyMatch(scores, '💥 TANK BATTLE COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 20. NEON LIGHT-CYCLES (Tron / Pummel Party Trail Survival!) ====================
  LIGHTNING_SNAKE(ctrl) {
    const DURATION = 28.0;
    const W = 30.0;
    const D = 23.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 26.0, z: 24.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x0b1020, deckAlt: 0x111933, rim: 0x00e5ff }, 'checker');
    ctrl._buildStadiumBackdrop(22.0, pal);
    // Tron Cyber-Grid Glowing Data Monolith Spires along the back horizon!
    const monoBody = new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.18, clearcoat: 0.9 });
    [-12, -6, 0, 6, 12].forEach((mx, mi) => {
      const h = 4.4 + (mi % 2) * 2.2;
      const spire = new THREE.Mesh(new THREE.BoxGeometry(1.3, h, 1.3), monoBody);
      spire.position.set(mx, h * 0.5, -D / 2 - 1.5);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.25, 1.36), new THREE.MeshBasicMaterial({ color: mi % 2 === 0 ? 0x00e5ff : 0xff00c8 }));
      strip.position.set(mx, h - 0.5, -D / 2 - 1.5);
      ctrl.scene.minigameGroup.add(spire, strip);
    });

    const starts = [
      { x: -10.5, z: -7.5, dirX: 1, dirZ: 0 },
      { x: 10.5, z: -7.5, dirX: 0, dirZ: 1 },
      { x: 10.5, z: 7.5, dirX: -1, dirZ: 0 },
      { x: -10.5, z: 7.5, dirX: 0, dirZ: -1 }
    ];

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: starts[i % 4].x,
      z: starts[i % 4].z,
      vx: starts[i % 4].dirX * 8,
      vz: starts[i % 4].dirZ * 8,
      dirX: starts[i % 4].dirX,
      dirZ: starts[i % 4].dirZ,
      boostTimer: 0,
      boostCd: 0,
      trailTimer: 0,
      alive: true,
      score: 100,
      shadow: ctrl._createDropShadow(0.85)
    }));

    const wallSegments = [];
    const dropWall = (r) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 1.15, 0.62),
        new THREE.MeshStandardMaterial({ color: r.pilot.color, emissive: r.pilot.color, emissiveIntensity: 1.5, roughness: 0.2 })
      );
      m.position.set(r.x, 0.58, r.z);
      ctrl.scene.minigameGroup.add(m);
      wallSegments.push({ ownerId: r.pilot.id, x: r.x, z: r.z, age: 0, mesh: m });
    };

    let elapsed = 0;
    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.22);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      for (let i = 0; i < wallSegments.length; i++) wallSegments[i].age += dt;

      const isBlocked = (px, pz, myId) => {
        if (Math.abs(px) > W / 2 - 0.8 || Math.abs(pz) > D / 2 - 0.8) return true;
        for (let i = 0; i < wallSegments.length; i++) {
          const w = wallSegments[i];
          if (w.ownerId === myId && w.age < 0.48) continue;
          if (Math.hypot(px - w.x, pz - w.z) < 0.82) return true;
        }
        return false;
      };

      let aliveCount = 0;
      racers.forEach((r) => {
        if (!r.alive) {
          r.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[r.pilot.id];
          if (pv) pv.group.position.y = -6;
          return;
        }
        if (r.boostTimer > 0) r.boostTimer -= dt;
        if (r.boostCd > 0) r.boostCd -= dt;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          if (Math.hypot(v.dx, v.dz) > 0.25) {
            // Prevent instant 180-degree self-crash
            const dot = v.dx * r.dirX + v.dz * r.dirZ;
            if (dot > -0.55) {
              const l = Math.hypot(v.dx, v.dz);
              r.dirX = THREE.MathUtils.lerp(r.dirX, v.dx / l, Math.min(1, dt * 12));
              r.dirZ = THREE.MathUtils.lerp(r.dirZ, v.dz / l, Math.min(1, dt * 12));
              const nl = Math.max(0.1, Math.hypot(r.dirX, r.dirZ));
              r.dirX /= nl; r.dirZ /= nl;
            }
          }
          if (ctrl._consumeDash(r.pilot.id) && r.boostCd <= 0) {
            r.boostTimer = 0.75;
            r.boostCd = 2.4;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.2, z: r.z }, r.pilot.hex);
          }
        } else {
          // Smart AI looks ahead and turns cleanly away from walls & trails!
          const lookX = r.x + r.dirX * 2.6;
          const lookZ = r.z + r.dirZ * 2.6;
          if (isBlocked(lookX, lookZ, r.pilot.id) || Math.random() < 0.018) {
            const leftX = -r.dirZ, leftZ = r.dirX;
            const rightX = r.dirZ, rightZ = -r.dirX;
            const leftBad = isBlocked(r.x + leftX * 2.6, r.z + leftZ * 2.6, r.pilot.id);
            const rightBad = isBlocked(r.x + rightX * 2.6, r.z + rightZ * 2.6, r.pilot.id);
            if (!leftBad && rightBad) { r.dirX = leftX; r.dirZ = leftZ; }
            else if (!rightBad && leftBad) { r.dirX = rightX; r.dirZ = rightZ; }
            else if (Math.random() < 0.5) { r.dirX = leftX; r.dirZ = leftZ; }
            else { r.dirX = rightX; r.dirZ = rightZ; }
          }
        }

        const spd = r.boostTimer > 0 ? 12.8 : 8.2;
        r.vx = r.dirX * spd;
        r.vz = r.dirZ * spd;
        r.x += r.vx * dt;
        r.z += r.vz * dt;

        r.trailTimer += dt;
        if (r.trailTimer >= 0.085) {
          r.trailTimer = 0;
          dropWall(r);
        }

        if (isBlocked(r.x, r.z, r.pilot.id)) {
          r.alive = false;
          r.score = Math.round(18 + (elapsed / DURATION) * 70);
          sfx.mineExplode();
          ctrl.scene.triggerShake(0.4, 0.22);
          ctrl.scene.spawn3DBurst({ x: r.x, y: 0.9, z: r.z }, r.pilot.color, 26);
          ctrl._spawnPopup(r.x, 2.5, r.z, '💥 DEREZZED!', '#ff2a54');
        } else {
          aliveCount++;
          ctrl._syncMech3D(r, dt, 0.22);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: r.alive ? '⚡ ALIVE' : 'CRASHED!', out: !r.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.alive ? (aliveCount === 1 ? 100 : 92) : r.score));
        ctrl._finishPartyMatch(scores, '🏍️ LIGHT-CYCLE GRID COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 21. TEMPLE BOULDER ESCAPE (LEGO Party / Mario Party Chase Run!) ====================
  BOULDER_RUN(ctrl) {
    const DURATION = 30.0;
    const TRACK_LEN = 285;
    const TRACK_W = 12.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 16.5, z: 12.5 }, { x: 0, y: 1.0, z: -9.5 }, ctrl.allPilots);

    const floorTex = ctrl._makeFloorTexture('checker', 0x78350f, 0x451a03, 0xf59e0b);
    if (floorTex) floorTex.repeat.set(2, 22);
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK_W, 0.9, TRACK_LEN + 34),
      new THREE.MeshStandardMaterial({ map: floorTex || null, color: floorTex ? 0xffffff : 0x78350f, roughness: 0.65 })
    );
    road.position.set(0, -0.45, -TRACK_LEN / 2 + 12);
    ctrl.scene.minigameGroup.add(road);
    // Mayan Jungle Temple Stone Pillars & Flaming Torch Braziers along both sides of the run!
    const templeStone = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 });
    const torchFlame = new THREE.MeshBasicMaterial({ color: 0xff6b00 });
    for (let pz = -12; pz > -TRACK_LEN + 12; pz -= 24) {
      [-TRACK_W / 2 - 1.1, TRACK_W / 2 + 1.1].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.2, 1.2), templeStone);
        pil.position.set(px, 2.1, pz);
        const fire = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.05, 8), torchFlame);
        fire.position.set(px, 4.7, pz);
        ctrl.scene.minigameGroup.add(pil, fire);
      });
    }

    // Colossal Rolling 3D Stone Temple Boulder chasing right behind the players (cleanly below high chase camera)!
    const BOULDER_R = 3.1;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(BOULDER_R, 1),
      new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85, flatShading: true })
    );
    boulder.position.set(0, BOULDER_R, 8.8);
    ctrl.scene.minigameGroup.add(boulder);

    // Finish Temple Gate
    const gateMat = new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.1 });
    const gTop = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W + 1.5, 1.4, 1.0), gateMat);
    gTop.position.set(0, 5.4, -TRACK_LEN);
    ctrl.scene.minigameGroup.add(gTop);

    // Floor Spike Traps & Golden Idols along the temple run
    const traps = [];
    const idols = [];
    for (let z = -16; z > -TRACK_LEN + 10; z -= 11) {
      const tx = (Math.random() - 0.5) * (TRACK_W - 3.2);
      const tMesh = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 1.2, 6),
        new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff0033, emissiveIntensity: 1.3 })
      );
      tMesh.position.set(tx, 0.6, z);
      ctrl.scene.minigameGroup.add(tMesh);
      traps.push({ x: tx, z, mesh: tMesh });

      const ix = -tx * 0.75;
      const iMesh = createGoldIdol3D(1.05);
      iMesh.position.set(ix, 1.05, z - 4.5);
      ctrl.scene.minigameGroup.add(iMesh);
      idols.push({ x: ix, z: z - 4.5, taken: false, mesh: iMesh });
    }

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 2.4,
      y: 0.2,
      z: 0,
      vx: 0,
      vz: -11,
      speed: 11.5,
      dashCd: 0,
      dashTimer: 0,
      stun: 0,
      idols: 0,
      alive: true,
      finishedAt: null,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let boulderZ = 8.8;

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
      const boulderSpd = 10.4 + elapsed * 0.14;
      boulderZ -= boulderSpd * dt;
      boulder.position.set(0, BOULDER_R, boulderZ);
      boulder.rotation.x -= (boulderSpd / BOULDER_R) * dt;

      let leadZ = 0;
      let aliveCount = 0;
      let winnerFound = false;

      racers.forEach((r) => {
        if (!r.alive) {
          r.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[r.pilot.id];
          if (pv) pv.group.position.y = -6;
          return;
        }
        if (r.finishedAt != null) {
          aliveCount++;
          if (r.z < leadZ) leadZ = r.z;
          return;
        }
        if (r.dashCd > 0) r.dashCd -= dt;
        if (r.dashTimer > 0) r.dashTimer -= dt;
        if (r.stun > 0) r.stun -= dt;

        let steer = 0;
        let wantDash = false;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          steer = v.dx;
          wantDash = ctrl._consumeDash(r.pilot.id);
        } else {
          const ahead = traps.find((t) => t.z < r.z && t.z > r.z - 9.0 && Math.abs(t.x - r.x) < 1.9);
          if (ahead) steer = r.x >= ahead.x ? 1 : -1;
          else {
            const idol = idols.find((id) => !id.taken && id.z < r.z && id.z > r.z - 12);
            if (idol) steer = Math.sign(idol.x - r.x) * 0.7;
          }
          if (r.dashCd <= 0 && Math.random() < 0.035) wantDash = true;
        }

        if (wantDash && r.dashCd <= 0 && r.stun <= 0) {
          r.dashCd = 2.0;
          r.dashTimer = 0.65;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.2, z: r.z }, r.pilot.hex);
        }

        const targetSpd = r.stun > 0 ? 5.2 : r.dashTimer > 0 ? 17.8 : 11.8;
        r.speed = THREE.MathUtils.lerp(r.speed, targetSpd, dt * 7);
        r.vx = steer * 9.5;
        r.vz = -r.speed;
        r.x = Math.max(-TRACK_W / 2 + 1.0, Math.min(TRACK_W / 2 - 1.0, r.x + r.vx * dt));
        r.z += r.vz * dt;

        // Check spike traps
        if (r.stun <= 0) {
          for (const t of traps) {
            if (Math.abs(r.z - t.z) < 1.05 && Math.abs(r.x - t.x) < 1.25) {
              r.stun = 0.8;
              sfx.trap();
              ctrl.scene.triggerShake(0.3, 0.16);
              ctrl._spawnPopup(r.x, 2.3, r.z, '💥 STUMBLE!', '#ff2a54');
              break;
            }
          }
        }

        // Collect Golden Idols
        idols.forEach((id) => {
          if (!id.taken && Math.hypot(r.x - id.x, r.z - id.z) < 1.45) {
            id.taken = true;
            id.mesh.visible = false;
            r.idols += 1;
            sfx.coin();
            ctrl._spawnPopup(r.x, 2.3, r.z, '🗿 +8!', '#ffe600');
          }
        });

        // Crushed by the giant boulder!
        if (r.z > boulderZ - 2.6) {
          r.alive = false;
          sfx.mineExplode();
          ctrl.scene.triggerShake(0.55, 0.28);
          ctrl.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0xff2a54, 24);
          ctrl._spawnPopup(r.x, 2.6, r.z, '🪨 CRUSHED!', '#ff2a54');
        } else {
          aliveCount++;
          if (r.z < leadZ) leadZ = r.z;
          if (r.z <= -TRACK_LEN) {
            r.finishedAt = elapsed;
            winnerFound = true;
            sfx.star();
          }
          ctrl._syncMech3D(r, dt, 0.2);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
        }
      });

      if (ctrl.scene.minigameCamera) {
        ctrl.scene.minigameCamera.pos.y = 16.5;
        ctrl.scene.minigameCamera.pos.z = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.pos.z, leadZ + 12.5, dt * 4.5);
        ctrl.scene.minigameCamera.look.z = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.look.z, leadZ - 9.5, dt * 4.5);
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.alive ? `${Math.min(100, Math.round((-r.z / TRACK_LEN) * 100))}%` : 'SQUASHED!',
          out: !r.alive
        }))
      );

      if (elapsed >= DURATION || aliveCount === 0 || winnerFound) {
        const scores = new Map();
        racers.forEach((r) => {
          const pct = Math.max(0, Math.min(1, -r.z / TRACK_LEN));
          scores.set(r.pilot.id, r.finishedAt != null ? 100 : Math.max(12, Math.min(96, Math.round(pct * 82 + r.idols * 6 + (r.alive ? 8 : 0)))));
        });
        ctrl._finishPartyMatch(scores, '🪨 TEMPLE ESCAPE COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 22. CAPTAIN FLAG SIGNAL (Mario Party Shy Guy Says!) ====================
  SHY_FLAG_COPY(ctrl) {
    const ROUNDS = 6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 6.8, z: 15.2 }, { x: 0, y: 2.2, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(14.0, pal);
    ctrl._buildArenaFloor(18.0, 10.0, { ...pal, deck: 0xb45309, deckAlt: 0x92400e, rim: 0xfacc15 }, 'court');
    // Maritime Signal Ship Nautical Guardrails & Red/White Lifebuoy Rings!
    const railWood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.24, 0.24), railWood);
    railBack.position.set(0, 1.25, -4.85);
    ctrl.scene.minigameGroup.add(railBack);
    [-6.5, 6.5].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.45, 8), railWood);
      post.position.set(bx, 0.72, -4.85);
      const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.2, 10, 18), new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.25, clearcoat: 0.85 }));
      buoy.position.set(bx, 1.15, -4.6);
      ctrl.scene.minigameGroup.add(post, buoy);
    });

    // Towering 3D Robot Flag Captain at center-back!
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 1.8, -3.5);
    const capBody = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.4, 2.8, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.25 })
    );
    const flagMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 1.7 });
    const flagBanner = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.0, 0.25), flagMat);
    flagBanner.position.set(0, 2.8, 0.2);
    capGroup.add(capBody, flagBanner);
    ctrl.scene.minigameGroup.add(capGroup);

    const FLAGS = [
      { label: '🔵 BLUE FLAG', col: '#00e5ff', hex: 0x00e5ff },
      { label: '🟡 GOLD FLAG', col: '#ffe600', hex: 0xffe600 },
      { label: '🟢 GREEN FLAG', col: '#00ff9d', hex: 0x00ff9d },
      { label: '🔴 RED FLAG', col: '#ff2a54', hex: 0xff2a54 }
    ];

    const positions = ctrl.allPilots.map((p, idx) => {
      const px = (idx - 1.5) * 3.8;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(px, 0.25, 2.2);
        pv.group.rotation.set(0, 0, 0);
      }
      return { x: px, z: 2.2, hop: 0 };
    });

    const scores = new Map();
    ctrl.allPilots.forEach((p) => scores.set(p.id, 10));

    let round = 0;
    let targetFlag = 0;
    let roundTime = 3.2;
    let roundElapsed = 0;
    let revealTimer = 0;
    let answers = new Map();

    const pushDeck = (revealing = false) => {
      const f = FLAGS[targetFlag];
      ctrl.dom.triviaDeck?.classList.remove('hidden');
      if (ctrl.dom.triviaQuestion) {
        ctrl.dom.triviaQuestion.textContent = revealing
          ? `CAPTAIN RAISED: ${f.label}!`
          : `🚩 ROUND ${round + 1}/${ROUNDS}: MATCH ${f.label} FAST!`;
      }
      const p0Id = ctrl.localHumans[0]?.id ?? 0;
      const p0Pick = answers.get(p0Id)?.choice;
      if (ctrl.dom.triviaGrid) {
        ctrl.dom.triviaGrid.innerHTML = FLAGS.map((fl, idx) => {
          const cls = revealing ? (idx === targetFlag ? 'correct' : 'wrong') : p0Pick === idx ? 'picked' : '';
          return `
            <button class="mg-trivia-btn ${cls}" style="--opt-col:${fl.col}" data-opt="${idx}" ${revealing ? 'disabled' : ''}>
              <span style="color:${fl.col}; font-weight:900;">[${idx + 1}]</span>
              <span>${fl.label}</span>
            </button>`;
        }).join('');
        if (!revealing) {
          ctrl.dom.triviaGrid.querySelectorAll('[data-opt]').forEach((btn) => {
            btn.addEventListener('click', () => submitFlag(p0Id, Number(btn.dataset.opt)));
          });
        }
      }
      const pickedBySlot = {};
      answers.forEach((v, pid) => { pickedBySlot[pid] = v.choice; });
      ctrl.phoneMeta = {
        id: 'SHY_FLAG_COPY',
        title: ctrl.gameMeta.title,
        shortName: ctrl.gameMeta.shortName,
        icon: ctrl.gameMeta.icon,
        color: ctrl.gameMeta.color,
        controlMode: 'TRIVIA',
        trivia: {
          qNum: round + 1,
          total: ROUNDS,
          q: revealing ? `MATCHED: ${f.label}` : `RAISE ${f.label}!`,
          opts: FLAGS.map((fl) => fl.label),
          revealing,
          ans: revealing ? targetFlag : null,
          pickedBySlot
        }
      };
      ctrl.onPhoneMetaChange?.(ctrl.phoneMeta);
    };

    const submitFlag = (pilotId, idx) => {
      if (revealTimer > 0 || answers.has(pilotId) || idx < 0 || idx > 3) return;
      answers.set(pilotId, { choice: idx, time: roundElapsed });
      sfx.click();
      pushDeck(false);
    };

    const startRound = () => {
      targetFlag = Math.floor(Math.random() * 4);
      roundTime = Math.max(1.5, 3.1 - round * 0.26);
      roundElapsed = 0;
      revealTimer = 0;
      answers = new Map();
      const f = FLAGS[targetFlag];
      flagMat.color.setHex(f.hex);
      flagMat.emissive.setHex(f.hex);
      sfx.quickDrawGo();
      pushDeck(false);
    };

    ctrl.padAnswerHandler = (pid, idx) => submitFlag(pid, idx);
    startRound();

    ctrl.scene.onMinigameTick = (dt, elapsed) => {
      if (!ctrl.active) return;
      ctrl._tickJuice(dt, elapsed);
      flagBanner.rotation.z = Math.sin(elapsed * 8) * 0.16;

      ctrl.allPilots.forEach((p, idx) => {
        const pv = ctrl.scene.playerVisuals[p.id];
        const pos = positions[idx];
        if (!pv) return;
        let jy = 0;
        if (pos.hop > 0) {
          pos.hop = Math.max(0, pos.hop - dt * 2.0);
          jy = Math.sin(pos.hop * Math.PI) * 1.6;
        }
        pv.group.position.set(pos.x, 0.25 + jy, pos.z);
      });

      if (revealTimer > 0) {
        revealTimer -= dt;
        if (revealTimer <= 0) {
          round += 1;
          if (round >= ROUNDS) return ctrl._finishPartyMatch(scores, '🚩 CAPTAIN SIGNALS COMPLETE!');
          startRound();
        }
        return;
      }

      roundElapsed += dt;
      const allHumansIn = ctrl.localHumans.every((h) => answers.has(h.id));
      if (roundElapsed >= roundTime || (ctrl.localHumans.length > 0 && allHumansIn && roundElapsed > 0.65)) {
        ctrl.allPilots.forEach((p, idx) => {
          let a = answers.get(p.id);
          if (!a && p.isBot) {
            const ok = Math.random() < 0.72;
            a = { choice: ok ? targetFlag : (targetFlag + 1) % 4, time: 0.4 + Math.random() * 1.4 };
            answers.set(p.id, a);
          }
          const pos = positions[idx];
          const pv = ctrl.scene.playerVisuals[p.id];
          if (a && a.choice === targetFlag) {
            const gain = Math.round(10 + Math.max(0, 1 - a.time / roundTime) * 6);
            scores.set(p.id, Math.min(100, (scores.get(p.id) || 0) + gain));
            pos.hop = 1.0;
            if (pv) pv.poseMode = 'celebrate';
            ctrl.scene.spawn3DBurst({ x: pos.x, y: 1.4, z: pos.z }, FLAGS[targetFlag].hex, 16);
            ctrl._spawnPopup(pos.x, 2.5, pos.z, `✅ +${gain}!`, '#00ff9d');
          } else {
            if (pv) pv.poseMode = 'hit';
            ctrl._spawnPopup(pos.x, 2.5, pos.z, '❌ MISS', '#ff2a54');
          }
        });
        sfx.coin();
        revealTimer = 1.15;
        pushDeck(true);
      }

      ctrl._updateLiveHUD(
        Math.max(0, roundTime - roundElapsed),
        ctrl.allPilots.map((p) => ({ name: p.name, hex: p.hex, val: `${scores.get(p.id) || 0} pts` }))
      );
    };
  },

  // ==================== 23. SKY-RING FREEFALL (Mario Party / LEGO Party Skydivers!) ====================
  RING_DIVE(ctrl) {
    const DURATION = 28.0;
    const W = 16.0;
    const D = 12.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 12.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(14.5, pal);

    // Translucent Sky Tunnel Guide Frame
    const frame = new THREE.Mesh(
      new THREE.TorusGeometry(9.6, 0.2, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
    );
    frame.rotation.x = Math.PI / 2;
    frame.position.y = -2.0;
    ctrl.scene.minigameGroup.add(frame);
    // Puffy Sculpted 3D Cumulus Cloud Clusters framing the high-altitude skydive tunnel!
    const cloudMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45, clearcoat: 0.35 });
    [[-11.5, -5.0], [11.5, -5.0], [-12.2, 2.5], [12.2, 2.5], [0, -10.5]].forEach(([cx, cz]) => {
      const cl = new THREE.Group();
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.75, 12, 10), cloudMat);
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), cloudMat); c2.position.set(-1.4, -0.2, 0);
      const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 10), cloudMat); c3.position.set(1.4, -0.25, 0);
      cl.add(c1, c2, c3);
      cl.position.set(cx, -1.6, cz);
      ctrl.scene.minigameGroup.add(cl);
    });

    const rings = [];
    const spawnSkyObj = () => {
      const r = Math.random();
      const kind = r < 0.24 ? 'storm' : r < 0.5 ? 'gold' : 'cyan';
      const x = (Math.random() - 0.5) * (W - 3.0);
      const z = (Math.random() - 0.5) * (D - 3.0);
      let mesh;
      if (kind === 'storm') {
        mesh = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.3, 0),
          new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0xff2a54, emissiveIntensity: 1.5 })
        );
      } else {
        const col = kind === 'gold' ? 0xffe600 : 0x00e5ff;
        mesh = new THREE.Mesh(
          new THREE.TorusGeometry(kind === 'gold' ? 1.25 : 1.55, 0.22, 10, 24),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.5 })
        );
        mesh.rotation.x = Math.PI / 2;
      }
      mesh.position.set(x, -16.0, z);
      ctrl.scene.minigameGroup.add(mesh);
      rings.push({ kind, x, y: -16.0, z, r: kind === 'storm' ? 1.5 : 1.85, hitBy: new Set(), mesh });
    };

    for (let i = 0; i < 4; i++) {
      spawnSkyObj();
      rings[i].y = -5 - i * 3.5;
      rings[i].mesh.position.y = rings[i].y;
    }

    const divers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.0,
      z: i % 2 === 0 ? -2.2 : 2.2,
      vx: 0,
      vz: 0,
      diveCd: 0,
      diveTimer: 0,
      pts: 0
    }));

    let elapsed = 0;
    let spawnCd = 0.55;

    const syncStart = () => {
      divers.forEach((d) => ctrl._syncMech3D(d, 0.016, 1.2));
      ctrl._updateLiveHUD(DURATION, divers.map((d) => ({ name: d.pilot.name, hex: d.pilot.hex, val: '0 pts' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnSkyObj();
        spawnCd = 0.52;
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const rg = rings[i];
        rg.y += 11.5 * dt;
        rg.mesh.position.y = rg.y;
        rg.mesh.rotation.z += 2.2 * dt;

        // Check pass-through at diver altitude (y = 1.2)
        if (Math.abs(rg.y - 1.2) < 1.15) {
          divers.forEach((d) => {
            if (rg.hitBy.has(d.pilot.id)) return;
            if (Math.hypot(d.x - rg.x, d.z - rg.z) < rg.r) {
              rg.hitBy.add(d.pilot.id);
              if (rg.kind === 'storm') {
                d.pts = Math.max(0, d.pts - 12);
                sfx.laserHit();
                ctrl.scene.triggerShake(0.32, 0.18);
                ctrl.scene.spawn3DBurst({ x: d.x, y: 1.2, z: d.z }, 0xff2a54, 18);
                ctrl._spawnPopup(d.x, 2.8, d.z, '⛈️ -12!', '#ff2a54');
              } else {
                const gain = (rg.kind === 'gold' ? 24 : 12) * (d.diveTimer > 0 ? 1.5 : 1);
                d.pts += Math.round(gain);
                if (rg.kind === 'gold') sfx.star();
                else sfx.coin();
                ctrl.scene.spawn3DBurst({ x: d.x, y: 1.2, z: d.z }, rg.kind === 'gold' ? 0xffe600 : 0x00e5ff, 18);
                ctrl._spawnPopup(d.x, 2.8, d.z, `⭕ +${Math.round(gain)}!`, rg.kind === 'gold' ? '#ffe600' : '#00e5ff');
              }
            }
          });
        }

        if (rg.y > 6.5) {
          ctrl.scene.minigameGroup.remove(rg.mesh);
          rings.splice(i, 1);
        }
      }

      divers.forEach((d) => {
        if (d.diveCd > 0) d.diveCd -= dt;
        if (d.diveTimer > 0) d.diveTimer -= dt;
        let dx = 0;
        let dz = 0;
        if (d.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(d.pilot.id, d.seatIdx, d);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(d.pilot.id) && d.diveCd <= 0) {
            d.diveCd = 1.8;
            d.diveTimer = 0.85;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: d.x, y: 1.2, z: d.z }, d.pilot.hex);
          }
        } else {
          const nextGood = rings.find((rg) => rg.kind !== 'storm' && rg.y < 1.0 && !rg.hitBy.has(d.pilot.id));
          if (nextGood) {
            const dist = Math.max(0.1, Math.hypot(nextGood.x - d.x, nextGood.z - d.z));
            dx = (nextGood.x - d.x) / dist;
            dz = (nextGood.z - d.z) / dist;
          }
        }
        const spd = d.diveTimer > 0 ? 13.5 : 9.6;
        d.vx = dx * spd;
        d.vz = dz * spd;
        d.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, d.x + d.vx * dt));
        d.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, d.z + d.vz * dt));
        ctrl._syncMech3D(d, dt, 1.2 + Math.sin(elapsed * 5 + d.pilot.id) * 0.25);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, divers.map((d) => ({ name: d.pilot.name, hex: d.pilot.hex, val: `🪂 ${d.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(12, ...divers.map((d) => d.pts));
        const scores = new Map();
        divers.forEach((d) => scores.set(d.pilot.id, Math.max(15, Math.min(100, Math.round((d.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🪂 SKY-RING FREEFALL COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 24. ANVIL & DIAMOND RAIN (Mario Party / LEGO Party Falling Loot!) ====================
  FRUIT_CATCH(ctrl) {
    const DURATION = 28.0;
    const W = 18.5;
    const D = 14.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.0, z: 18.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x15803d, deckAlt: 0x166534, rim: 0xfacc15 }, 'pitch');
    ctrl._buildStadiumBackdrop(14.5, pal);
    // Sunlit Orchard Courtyard: Lush 3D Fruit Trees & Wooden Harvest Crates along the back border!
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });
    const leafMat = new THREE.MeshPhysicalMaterial({ color: 0x22c55e, roughness: 0.55, clearcoat: 0.3 });
    [-7.5, -2.5, 2.5, 7.5].forEach((tx) => {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 2.4, 8), trunkMat);
      tr.position.set(tx, 1.2, -D / 2 - 1.35);
      const top = new THREE.Mesh(new THREE.SphereGeometry(1.65, 12, 10), leafMat);
      top.position.set(tx, 3.25, -D / 2 - 1.35);
      ctrl.scene.minigameGroup.add(tr, top);
    });

    const drops = [];
    const spawnDrop = () => {
      const r = Math.random();
      const kind = r < 0.28 ? 'anvil' : r < 0.48 ? 'diamond' : 'star';
      const x = (Math.random() - 0.5) * (W - 2.6);
      const z = (Math.random() - 0.5) * (D - 2.6);
      const shadowCol = kind === 'anvil' ? 0xff2a54 : kind === 'diamond' ? 0x00e5ff : 0xffe600;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 1.15, 20),
        new THREE.MeshBasicMaterial({ color: shadowCol, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.06, z);

      let mesh;
      if (kind === 'anvil') {
        mesh = createAnvil3D();
      } else if (kind === 'diamond') {
        mesh = createGem3D(0x00e5ff, 1.25);
      } else {
        mesh = createStar3D(0xffe600, 1.05);
      }
      mesh.position.set(x, 14.5, z);
      ctrl.scene.minigameGroup.add(ring, mesh);
      drops.push({ kind, x, y: 14.5, z, vy: kind === 'anvil' ? 14.5 : 10.5, ring, mesh });
    };

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.5,
      z: i % 2 === 0 ? -2.8 : 2.8,
      vx: 0,
      vz: 0,
      dashCd: 0,
      stun: 0,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let spawnCd = 0.25;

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

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnDrop();
        spawnCd = Math.max(0.24, 0.48 - elapsed * 0.012);
      }

      for (let i = drops.length - 1; i >= 0; i--) {
        const dr = drops[i];
        dr.y -= dr.vy * dt;
        dr.mesh.position.y = Math.max(0.5, dr.y);
        dr.mesh.rotation.y += 3.5 * dt;

        let consumed = false;
        if (dr.y <= 1.8) {
          for (const r of racers) {
            if (Math.hypot(r.x - dr.x, r.z - dr.z) < 1.45) {
              consumed = true;
              if (dr.kind === 'anvil') {
                r.pts = Math.max(0, r.pts - 15);
                r.stun = 0.95;
                sfx.mineExplode();
                ctrl.scene.triggerShake(0.35, 0.2);
                ctrl.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0xff2a54, 22);
                ctrl._spawnPopup(r.x, 2.5, r.z, '🔨 BONK -15!', '#ff2a54');
              } else {
                const gain = dr.kind === 'diamond' ? 25 : 10;
                r.pts += gain;
                if (dr.kind === 'diamond') sfx.star();
                else sfx.coin();
                ctrl.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, dr.kind === 'diamond' ? 0x00e5ff : 0xffe600, 18);
                ctrl._spawnPopup(r.x, 2.5, r.z, dr.kind === 'diamond' ? '💎 +25!' : '⭐ +10!', dr.kind === 'diamond' ? '#00e5ff' : '#ffe600');
              }
              break;
            }
          }
        }

        if (consumed || dr.y <= 0.55) {
          if (!consumed && dr.kind === 'anvil') {
            ctrl.scene.spawn3DShockwave({ x: dr.x, y: 0.1, z: dr.z }, '#ff2a54');
          }
          ctrl.scene.minigameGroup.remove(dr.ring, dr.mesh);
          drops.splice(i, 1);
        }
      }

      racers.forEach((r) => {
        if (r.dashCd > 0) r.dashCd -= dt;
        if (r.stun > 0) {
          r.stun -= dt;
          ctrl._syncMech3D(r, dt, 0.2, { hit: true });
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
            r.dashCd = 1.1;
            const len = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / len) * 18.5;
            r.vz += (dz / len) * 18.5;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, r.pilot.hex);
          }
        } else {
          let best = null;
          let bestS = -Infinity;
          drops.forEach((dr) => {
            if (dr.kind === 'anvil') return;
            const d = Math.hypot(dr.x - r.x, dr.z - r.z);
            const sc = (dr.kind === 'diamond' ? 28 : 12) - d * 1.4;
            if (sc > bestS) { bestS = sc; best = dr; }
          });
          if (best) {
            const d = Math.max(0.1, Math.hypot(best.x - r.x, best.z - r.z));
            dx = (best.x - r.x) / d;
            dz = (best.z - r.z) / d;
          }
          drops.forEach((dr) => {
            if (dr.kind === 'anvil' && dr.y < 8) {
              const d = Math.hypot(r.x - dr.x, r.z - dr.z);
              if (d < 2.6 && d > 0.05) {
                dx += ((r.x - dr.x) / d) * 2.5;
                dz += ((r.z - dr.z) / d) * 2.5;
              }
            }
          });
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        r.vx += dx * 32 * dt;
        r.vz += dz * 32 * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, r.z + r.vz * dt));
        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      // Shove rivals into falling anvil shadows!
      for (let i = 0; i < racers.length; i++) {
        for (let j = i + 1; j < racers.length; j++) {
          const a = racers[i], b = racers[j];
          const dx = b.x - a.x, dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0 && d < 1.95) {
            const nx = dx / d, nz = dz / d;
            const imp = Math.max(10.0, ((a.vx - b.vx) * nx + (a.vz - b.vz) * nz) * 1.4);
            a.vx -= nx * imp; a.vz -= nz * imp;
            b.vx += nx * imp; b.vz += nz * imp;
            sfx.pongHit();
          }
        }
      }

      ctrl._updateLiveHUD(DURATION - elapsed, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `💎 ${r.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(10, ...racers.map((r) => r.pts));
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '💎 TREASURE RAIN COMPLETE!');
      }
    }, syncStart);
  }
};
