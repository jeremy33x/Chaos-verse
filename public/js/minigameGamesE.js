// Chaos Verse — Full-Screen 3D WebGL Party Mini-Games (Group E: Games 33–40)
// 8 More Zero-Overlap Big-3 Classics (Mario Party · LEGO Party · Pummel Party)
// 33. ICE_CURLING      — Glacier Target Curling (Slide & knock rival stones out of the bullseye house!)
// 34. DODGEBALL_BLITZ  — Neon Arena Dodgeball (Grab glowing plasma dodgeballs & hurl rivals out!)
// 35. WHACK_A_BOT      — 3D Whack-a-Bot Frenzy (Smash popping Gold/Cyan bots, dodge spiky Red Bomb-Bots!)
// 36. HEXAGON_HEAT     — Color-Callout Lava Pillars (Iconic Mario Party Hexagon Heat — reach the safe color before the rest sink!)
// 37. BALLOON_BURST    — Overpressure Balloon Pump (Inflate your giant 3D balloon to 100% POP without blowing the overheat valve!)
// 38. BRIDGE_BALANCE   — Sky-Beam Balance Crossing (Counter-steer 3D crosswind gusts on narrow sky-beams!)
// 39. CRATE_SMASH      — 3D Treasure Crate Smash (Smash loot crates for Gems & Stars — dodge red TNT crates!)
// 40. PINBALL_FLIPPER  — 3D Bumper Pinball Frenzy (Flip multi-balls into neon jackpot spinners & bumpers!)

import * as THREE from 'three';
import { sfx } from './audio.js';
import { createCurlingStone3D, createCrate3D } from './minigameModels.js';

export const GAMES_GROUP_E = {
  // ==================== 33. GLACIER TARGET CURLING (Mario Party / LEGO Party Curling!) ====================
  ICE_CURLING(ctrl) {
    const DURATION = 26.0;
    const LANE_W = 14.0;
    const LANE_D = 22.0;
    const HOUSE_Z = -6.2;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.5 }, { x: 0, y: 0.4, z: -1.5 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Glossy Scratched-Ice Olympic Curling Rink + Carved Cedar Sideboards & Alpine Chalet!
    const icePbr = ctrl._makeFloorPBR('checker', 0xbbeeff, 0x99dfff, 0x0284c7);
    const rink = new THREE.Mesh(
      new THREE.BoxGeometry(LANE_W, 0.85, LANE_D),
      new THREE.MeshPhysicalMaterial({
        map: icePbr?.map || null,
        bumpMap: icePbr?.bumpMap || null,
        bumpScale: 0.045,
        color: 0xe8f8ff,
        roughness: 0.1,
        metalness: 0.08,
        clearcoat: 0.95,
        clearcoatRoughness: 0.08
      })
    );
    rink.position.set(0, -0.425, -0.5);
    rink.receiveShadow = true;
    ctrl.scene.minigameGroup.add(rink);

    // Carved Cedar Timber Rink Sideboards & Cushioned Red/Blue Corner Bumpers
    const cedarMat = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.72 });
    const snowTrimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    [-LANE_W / 2 - 0.3, LANE_W / 2 + 0.3].forEach((bx) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.82, LANE_D + 0.6), cedarMat);
      board.position.set(bx, 0.22, -0.5);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, LANE_D + 0.7), snowTrimMat);
      cap.position.set(bx, 0.68, -0.5);
      ctrl.scene.minigameGroup.add(board, cap);
    });
    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(LANE_W + 1.2, 0.95, 0.65), cedarMat);
    backBoard.position.set(0, 0.28, -LANE_D / 2 - 0.8);
    ctrl.scene.minigameGroup.add(backBoard);

    // Cozy 3D Alpine Ski Chalet Facade behind the back hog-line (z < -13 -> 0% camera occlusion!)
    const chalet = new THREE.Group();
    const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.4, 4.2), new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.82 }));
    cabinBody.position.y = 2.1;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 3.6, 4), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.0;
    const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.1 });
    [-2.4, 0, 2.4].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.4, 0.18), winMat);
      win.position.set(wx, 2.3, 2.12);
      chalet.add(win);
    });
    chalet.add(cabinBody, roof);
    chalet.position.set(0, -0.4, -LANE_D / 2 - 4.2);
    ctrl.scene.minigameGroup.add(chalet);

    // 3D Bullseye House Rings at HOUSE_Z!
    [
      { r: 4.2, col: 0x0284c7 },
      { r: 2.7, col: 0x00e5ff },
      { r: 1.35, col: 0xffe600 }
    ].forEach((ring, idx) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(ring.r, ring.r, 0.06, 32),
        new THREE.MeshBasicMaterial({ color: ring.col, transparent: true, opacity: 0.85 })
      );
      m.position.set(0, 0.04 + idx * 0.015, HOUSE_Z);
      ctrl.scene.minigameGroup.add(m);
    });

    const curlers = ctrl.allPilots.map((p, i) => {
      const sx = (i - 1.5) * 3.0;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(sx, 0.25, 8.8);
        pv.group.rotation.set(0, Math.PI, 0);
      }
      const aimLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.06, 4.2),
        new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.85 })
      );
      aimLine.position.set(sx, 0.1, 6.2);
      ctrl.scene.minigameGroup.add(aimLine);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        aimX: 0,
        launchCd: 0.4,
        stonesLeft: 4,
        aimLine,
        aiTimer: 1.0 + i * 0.55
      };
    });

    const stones = [];
    const launchStone = (c, power = 14.5) => {
      if (c.stonesLeft <= 0 || c.launchCd > 0) return;
      c.stonesLeft -= 1;
      c.launchCd = 1.65;
      const grp = createCurlingStone3D(c.pilot.color);
      grp.position.set(c.x, 0.2, 7.6);
      ctrl.scene.minigameGroup.add(grp);
      stones.push({
        owner: c.pilot,
        x: c.x,
        z: 7.6,
        vx: c.aimX * 4.2,
        vz: -power,
        mesh: grp
      });
      sfx.boost();
      ctrl.scene.spawn3DShockwave({ x: c.x, y: 0.14, z: 7.6 }, c.pilot.hex);
    };

    const scoreForPilot = (pid) => {
      let total = 0;
      stones.forEach((s) => {
        if (s.owner.id !== pid) return;
        const d = Math.hypot(s.x, s.z - HOUSE_Z);
        if (d < 1.5) total += 30;
        else if (d < 2.95) total += 18;
        else if (d < 4.5) total += 10;
      });
      return total;
    };

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, curlers.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: '🥌 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      curlers.forEach((c) => {
        if (c.launchCd > 0) c.launchCd -= dt;
        let moveX = 0;
        let wantLaunch = false;
        let launchPower = 14.2;

        if (c.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(c.pilot.id, c.seatIdx, { x: c.x, z: 8.8 });
          moveX = v.dx;
          c.aimX = THREE.MathUtils.clamp(v.dx * 0.65, -0.75, 0.75);
          launchPower = 13.8 + (-v.dz) * 2.2;
          wantLaunch = ctrl._consumeDash(c.pilot.id);
        } else {
          c.aiTimer -= dt;
          const desiredX = Math.sin(elapsed * 0.9 + c.pilot.id * 1.7) * 2.2;
          moveX = Math.sign(desiredX - c.x) * 0.6;
          c.aimX = THREE.MathUtils.clamp(-c.x * 0.14, -0.5, 0.5);
          if (c.aiTimer <= 0 && c.stonesLeft > 0) {
            wantLaunch = true;
            launchPower = 13.0 + Math.random() * 2.4;
            c.aiTimer = 2.4 + Math.random() * 1.4;
          }
        }

        c.x = Math.max(-LANE_W / 2 + 1.1, Math.min(LANE_W / 2 - 1.1, c.x + moveX * 8.5 * dt));
        if (wantLaunch) launchStone(c, launchPower);

        const pv = ctrl.scene.playerVisuals[c.pilot.id];
        if (pv) pv.group.position.set(c.x, 0.25, 8.8);
        c.aimLine.visible = c.stonesLeft > 0;
        c.aimLine.position.set(c.x + c.aimX * 1.4, 0.1, 6.2);
        c.aimLine.rotation.y = -c.aimX * 0.45;
      });

      // Slide curling stones with realistic smooth ice friction + stone-to-stone collisions!
      for (let i = 0; i < stones.length; i++) {
        const s = stones[i];
        s.x += s.vx * dt;
        s.z += s.vz * dt;
        const drag = Math.pow(0.36, dt);
        s.vx *= drag;
        s.vz *= drag;
        if (Math.hypot(s.vx, s.vz) < 0.08) { s.vx = 0; s.vz = 0; }
        if (Math.abs(s.x) > LANE_W / 2 - 0.85) { s.x = Math.sign(s.x) * (LANE_W / 2 - 0.85); s.vx *= -0.7; }
        if (s.z < -LANE_D / 2 + 0.6) { s.z = -LANE_D / 2 + 0.6; s.vz = Math.abs(s.vz) * 0.55; }
        if (s.z > LANE_D / 2 - 0.6) { s.z = LANE_D / 2 - 0.6; s.vz = -Math.abs(s.vz) * 0.55; }
        s.mesh.position.set(s.x, 0.24, s.z);
      }

      for (let i = 0; i < stones.length; i++) {
        for (let j = i + 1; j < stones.length; j++) {
          const a = stones[i], b = stones[j];
          const dx = b.x - a.x, dz = b.z - a.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.01 && dist < 1.62) {
            const nx = dx / dist, nz = dz / dist;
            const overlap = 1.62 - dist;
            a.x -= nx * overlap * 0.5; a.z -= nz * overlap * 0.5;
            b.x += nx * overlap * 0.5; b.z += nz * overlap * 0.5;
            const rvx = b.vx - a.vx, rvz = b.vz - a.vz;
            const velAlong = rvx * nx + rvz * nz;
            if (velAlong < 0) {
              const imp = -1.85 * velAlong * 0.5;
              a.vx -= imp * nx; a.vz -= imp * nz;
              b.vx += imp * nx; b.vz += imp * nz;
              sfx.pongHit();
              ctrl.scene.spawn3DBurst({ x: (a.x + b.x) * 0.5, y: 0.4, z: (a.z + b.z) * 0.5 }, 0x00e5ff, 8);
            }
          }
        }
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        curlers.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: `🥌 ${scoreForPilot(c.pilot.id)}` }))
      );

      if (elapsed >= DURATION) {
        const totals = curlers.map((c) => scoreForPilot(c.pilot.id));
        const maxT = Math.max(15, ...totals);
        const scores = new Map();
        curlers.forEach((c, idx) => scores.set(c.pilot.id, Math.max(15, Math.min(100, Math.round((totals[idx] / maxT) * 100)))));
        ctrl._finishPartyMatch(scores, '🥌 GLACIER CURLING COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 34. NEON ARENA DODGEBALL (Pummel Party / Mario Party Dodgeball!) ====================
  DODGEBALL_BLITZ(ctrl) {
    const DURATION = 30.0;
    const W = 25.0;
    const D = 19.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.5, z: 23.0 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0xd99b52, deckAlt: 0xc2813d, rim: 0xef4444 }, 'court');
    ctrl._buildStadiumBackdrop(19.0, pal);

    // School Gymnasium Court Lines + 3-Tier Wooden Bleachers + Overhead Gym Scoreboard!
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const midLine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, D - 0.6), lineMat);
    midLine.position.y = 0.03;
    const midCircle = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.04, 36), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
    midCircle.rotation.x = -Math.PI / 2;
    midCircle.position.y = 0.035;
    ctrl.scene.minigameGroup.add(midLine, midCircle);
    const benchWood = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
    const metalFrame = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
    for (let tier = 0; tier < 3; tier++) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(W - 3.0, 0.28, 0.85), benchWood);
      bench.position.set(0, 0.65 + tier * 0.85, -D / 2 - 1.15 - tier * 0.95);
      const riser = new THREE.Mesh(new THREE.BoxGeometry(W - 3.4, 0.5, 0.14), metalFrame);
      riser.position.set(0, 0.35 + tier * 0.85, -D / 2 - 0.82 - tier * 0.95);
      ctrl.scene.minigameGroup.add(bench, riser);
    }
    const scoreBox = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.2, 0.55), new THREE.MeshPhysicalMaterial({ color: 0x0f172a, emissive: 0xef4444, emissiveIntensity: 0.25, clearcoat: 0.8 }));
    scoreBox.position.set(0, 5.1, -D / 2 - 3.2);
    ctrl.scene.minigameGroup.add(scoreBox);

    const fighters = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2 + Math.PI / 4;
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 6.0,
        y: 0.2,
        z: Math.sin(a) * 4.5,
        vx: 0,
        vz: 0,
        faceX: -Math.cos(a),
        faceZ: -Math.sin(a),
        hp: 3,
        invuln: 0,
        holding: null,
        koCount: 0,
        alive: true,
        score: 100,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    const balls = [];
    const spawnBall = (bx, bz) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff2a54, emissiveIntensity: 1.15, roughness: 0.25 })
      );
      mesh.position.set(bx, 0.55, bz);
      ctrl.scene.minigameGroup.add(mesh);
      balls.push({ x: bx, z: bz, vx: 0, vz: 0, state: 'free', owner: null, mesh });
    };
    [-4, 0, 4].forEach((bx) => spawnBall(bx, 0));

    let elapsed = 0;
    const syncStart = () => {
      fighters.forEach((f) => {
        ctrl._syncMech3D(f, 0.016, 0.2);
        ctrl._syncDropShadow(f.shadow, f.x, f.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, fighters.map((f) => ({ name: f.pilot.name, hex: f.pilot.hex, val: '❤️❤️❤️' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      let aliveCount = 0;
      fighters.forEach((f) => {
        const pv = ctrl.scene.playerVisuals[f.pilot.id];
        if (!f.alive) {
          if (pv) pv.group.position.y = -6;
          f.shadow.visible = false;
          return;
        }
        aliveCount++;
        if (f.invuln > 0) f.invuln -= dt;

        let dx = 0;
        let dz = 0;
        let wantThrow = false;

        if (f.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(f.pilot.id, f.seatIdx, f);
          dx = v.dx;
          dz = v.dz;
          wantThrow = ctrl._consumeDash(f.pilot.id);
        } else {
          if (f.holding) {
            let foe = null;
            let bestFoeD = Infinity;
            fighters.forEach((o) => {
              if (o === f || !o.alive || ctrl.areTeammates(f.pilot, o.pilot)) return;
              const d = Math.hypot(o.x - f.x, o.z - f.z);
              if (d < bestFoeD) { bestFoeD = d; foe = o; }
            });
            if (foe) {
              const ox = foe.x - f.x, oz = foe.z - f.z;
              const d = Math.max(0.1, Math.hypot(ox, oz));
              dx = (ox / d) * 0.6;
              dz = (oz / d) * 0.6;
              if (d < 11.5 && Math.random() < 0.08) wantThrow = true;
            }
          } else {
            const freeBall = balls.find((b) => b.state === 'free');
            if (freeBall) {
              const ox = freeBall.x - f.x, oz = freeBall.z - f.z;
              const d = Math.max(0.1, Math.hypot(ox, oz));
              dx = ox / d;
              dz = oz / d;
            }
          }
        }

        if (Math.hypot(dx, dz) > 0.15) {
          const l = Math.hypot(dx, dz);
          f.faceX = dx / l;
          f.faceZ = dz / l;
        }

        f.vx += dx * 32 * dt;
        f.vz += dz * 32 * dt;
        f.vx *= Math.pow(0.08, dt);
        f.vz *= Math.pow(0.08, dt);
        f.x = Math.max(-W / 2 + 0.95, Math.min(W / 2 - 0.95, f.x + f.vx * dt));
        f.z = Math.max(-D / 2 + 0.95, Math.min(D / 2 - 0.95, f.z + f.vz * dt));

        // Pick up a free ball!
        if (!f.holding) {
          for (const b of balls) {
            if (b.state === 'free' && Math.hypot(f.x - b.x, f.z - b.z) < 1.35) {
              b.state = 'held';
              b.owner = f;
              f.holding = b;
              b.mesh.material.color.setHex(f.pilot.color);
              b.mesh.material.emissive.setHex(f.pilot.color);
              sfx.click();
              break;
            }
          }
        }

        // Throw held ball! (Respects player aim cone, ignores teammates in 2v2, zero NaN risk)
        if (wantThrow && f.holding) {
          const b = f.holding;
          f.holding = null;
          b.state = 'live';
          let tx = f.faceX || 0, tz = f.faceZ || -1;
          const fl = Math.hypot(tx, tz);
          if (fl > 0.01) { tx /= fl; tz /= fl; } else { tx = 0; tz = -1; }
          let bestConeD = Infinity;
          let coneX = tx, coneZ = tz;
          let bestAnyD = Infinity;
          let anyX = tx, anyZ = tz;
          fighters.forEach((o) => {
            if (o === f || !o.alive || ctrl.areTeammates(f.pilot, o.pilot)) return;
            const ox = o.x - f.x, oz = o.z - f.z;
            const d = Math.hypot(ox, oz);
            if (d < 0.05) return;
            const nx = ox / d, nz = oz / d;
            if (d < bestAnyD) { bestAnyD = d; anyX = nx; anyZ = nz; }
            const dot = nx * tx + nz * tz;
            if (dot > 0.25 && d < bestConeD) { bestConeD = d; coneX = nx; coneZ = nz; }
          });
          if (bestConeD < Infinity) {
            tx = coneX; tz = coneZ;
          } else if (f.seatIdx === -1 && bestAnyD < Infinity) {
            tx = anyX; tz = anyZ;
          }
          b.vx = tx * 21.0;
          b.vz = tz * 21.0;
          b.x = f.x + tx * 1.1;
          b.z = f.z + tz * 1.1;
          sfx.boost();
        }

        ctrl._syncMech3D(f, dt, 0.2);
        ctrl._syncDropShadow(f.shadow, f.x, f.z, 0);
      });

      // Update Dodgeballs
      balls.forEach((b) => {
        if (b.state === 'held' && b.owner) {
          b.x = b.owner.x + b.owner.faceX * 0.95;
          b.z = b.owner.z + b.owner.faceZ * 0.95;
          b.mesh.position.set(b.x, 1.35, b.z);
          return;
        }
        if (b.state === 'live') {
          b.x += b.vx * dt;
          b.z += b.vz * dt;
          let bounced = false;
          if (Math.abs(b.x) > W / 2 - 0.65) { b.x = Math.sign(b.x) * (W / 2 - 0.65); b.vx *= -0.55; bounced = true; }
          if (Math.abs(b.z) > D / 2 - 0.65) { b.z = Math.sign(b.z) * (D / 2 - 0.65); b.vz *= -0.55; bounced = true; }
          if (bounced) {
            b.state = 'free';
            b.owner = null;
            b.mesh.material.color.setHex(0xff2a54);
            b.mesh.material.emissive.setHex(0xff2a54);
            sfx.pongHit();
          } else {
            for (const f of fighters) {
              if (!f.alive || f === b.owner || f.invuln > 0) continue;
              if (b.owner && ctrl.areTeammates(b.owner.pilot, f.pilot)) continue;
              if (Math.hypot(f.x - b.x, f.z - b.z) < 1.25) {
                f.hp -= 1;
                f.invuln = 1.0;
                f.vx += b.vx * 0.55;
                f.vz += b.vz * 0.55;
                if (b.owner) b.owner.koCount += 1;
                sfx.mineExplode();
                ctrl.scene.triggerShake(0.35, 0.18);
                ctrl.scene.spawn3DBurst({ x: f.x, y: 1.1, z: f.z }, 0xff2a54, 18);
                ctrl._spawnPopup(f.x, 2.5, f.z, f.hp <= 0 ? '💥 KNOCKOUT!' : '🏐 HIT!', '#ff2a54');
                if (f.hp <= 0) {
                  f.alive = false;
                  if (f.holding) { f.holding.state = 'free'; f.holding.owner = null; f.holding = null; }
                  f.score = Math.round(18 + (elapsed / DURATION) * 62 + f.koCount * 8);
                }
                b.state = 'free';
                b.vx *= -0.35;
                b.vz *= -0.35;
                b.owner = null;
                b.mesh.material.color.setHex(0xff2a54);
                b.mesh.material.emissive.setHex(0xff2a54);
                break;
              }
            }
          }
        } else {
          b.vx *= Math.pow(0.15, dt);
          b.vz *= Math.pow(0.15, dt);
          b.x = Math.max(-W / 2 + 0.8, Math.min(W / 2 - 0.8, b.x + b.vx * dt));
          b.z = Math.max(-D / 2 + 0.8, Math.min(D / 2 - 0.8, b.z + b.vz * dt));
        }
        b.mesh.position.set(b.x, 0.55, b.z);
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        fighters.map((f) => ({ name: f.pilot.name, hex: f.pilot.hex, val: f.alive ? '❤️'.repeat(f.hp) : 'OUT!', out: !f.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        fighters.forEach((f) => scores.set(f.pilot.id, f.alive ? Math.min(100, 82 + f.hp * 4 + f.koCount * 6) : Math.min(92, f.score)));
        ctrl._finishPartyMatch(scores, '🏐 DODGEBALL BLITZ COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 35. 3D WHACK-A-BOT FRENZY (Mario Party Whack-a-Plant / LEGO Arcade!) ====================
  WHACK_A_BOT(ctrl) {
    const DURATION = 28.0;
    const W = 16.5;
    const D = 13.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.2, z: 18.2 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0xd97706, deckAlt: 0xb45309, rim: 0xfacc15 }, 'court');
    ctrl._buildStadiumBackdrop(14.5, pal);

    // Carnival Midway Whack-a-Mole Booth Canopy & Marquee Lights behind back edge!
    const canopyPostMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.25, clearcoat: 0.8 });
    [-W / 2 + 0.8, W / 2 - 0.8].forEach((px) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.4, 12), canopyPostMat);
      post.position.set(px, 2.7, -D / 2 - 0.85);
      ctrl.scene.minigameGroup.add(post);
    });
    const redMat = new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.3, clearcoat: 0.7 });
    const whtMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.3, clearcoat: 0.7 });
    for (let s = 0; s < 9; s++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry((W - 0.6) / 9, 0.42, 2.4), s % 2 === 0 ? redMat : whtMat);
      stripe.position.set(-W / 2 + 0.3 + ((s + 0.5) * (W - 0.6)) / 9, 5.35, -D / 2 - 0.35);
      stripe.rotation.x = 0.28;
      ctrl.scene.minigameGroup.add(stripe);
    }
    for (let b = -6; b <= 6; b += 2) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      bulb.position.set(b * 1.15, 4.95, -D / 2 + 0.85);
      ctrl.scene.minigameGroup.add(bulb);
    }

    // 9 Illuminated 3D Bot Holes in a 3×3 Carnival Grid!
    const holes = [];
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        const hx = c * 4.4;
        const hz = r * 3.6;
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(1.05, 0.16, 8, 22),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: pal.rim, emissiveIntensity: 0.65 })
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.set(hx, 0.08, hz);
        const botMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 1.0, roughness: 0.25 });
        const botMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 1.5, 14), botMat);
        botMesh.position.set(hx, -1.0, hz);
        ctrl.scene.minigameGroup.add(rim, botMesh);
        holes.push({ x: hx, z: hz, upTimer: 0, kind: 'cyan', mesh: botMesh, mat: botMat, curY: -1.0 });
      }
    }

    const whackers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.4,
      y: 0.2,
      z: 5.0,
      vx: 0,
      vz: 0,
      whackCd: 0,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let popCd = 0.25;

    const syncStart = () => {
      whackers.forEach((w) => {
        ctrl._syncMech3D(w, 0.016, 0.2);
        ctrl._syncDropShadow(w.shadow, w.x, w.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, whackers.map((w) => ({ name: w.pilot.name, hex: w.pilot.hex, val: '🔨 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      popCd -= dt;
      if (popCd <= 0) {
        const down = holes.filter((h) => h.upTimer <= 0);
        if (down.length > 0) {
          const h = down[Math.floor(Math.random() * down.length)];
          const roll = Math.random();
          h.kind = roll < 0.24 ? 'gold' : roll < 0.44 ? 'bomb' : 'cyan';
          h.upTimer = h.kind === 'gold' ? 1.55 : 2.15;
          const col = h.kind === 'gold' ? 0xffe600 : h.kind === 'bomb' ? 0xff2a54 : 0x00e5ff;
          h.mat.color.setHex(col);
          h.mat.emissive.setHex(col);
        }
        popCd = Math.max(0.32, 0.65 - elapsed * 0.015);
      }

      holes.forEach((h) => {
        if (h.upTimer > 0) h.upTimer -= dt;
        const targetY = h.upTimer > 0 ? 0.78 : -1.0;
        h.curY = THREE.MathUtils.lerp(h.curY, targetY, dt * 14);
        h.mesh.position.y = h.curY;
      });

      whackers.forEach((w) => {
        if (w.whackCd > 0) w.whackCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantWhack = false;

        if (w.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(w.pilot.id, w.seatIdx, w);
          dx = v.dx;
          dz = v.dz;
          wantWhack = ctrl._consumeDash(w.pilot.id);
        } else {
          const target = holes.find((h) => h.upTimer > 0.25 && h.kind === 'gold') || holes.find((h) => h.upTimer > 0.25 && h.kind === 'cyan');
          if (target) {
            const ox = target.x - w.x, oz = target.z - w.z;
            const d = Math.hypot(ox, oz);
            if (d > 0.4) { dx = ox / d; dz = oz / d; }
            if (d < 1.55 && w.whackCd <= 0) wantWhack = true;
          }
        }

        w.vx += dx * 36 * dt;
        w.vz += dz * 36 * dt;
        w.vx *= Math.pow(0.08, dt);
        w.vz *= Math.pow(0.08, dt);
        w.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, w.x + w.vx * dt));
        w.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, w.z + w.vz * dt));

        if (wantWhack && w.whackCd <= 0) {
          w.whackCd = 0.38;
          ctrl.scene.spawn3DShockwave({ x: w.x, y: 0.16, z: w.z }, w.pilot.hex);
          let hit = false;
          for (const h of holes) {
            if (h.upTimer > 0 && Math.hypot(w.x - h.x, w.z - h.z) < 1.85) {
              h.upTimer = 0;
              hit = true;
              if (h.kind === 'gold') {
                w.pts += 22;
                sfx.star();
                ctrl.scene.spawn3DBurst({ x: h.x, y: 1.0, z: h.z }, 0xffe600, 20);
                ctrl._spawnPopup(h.x, 2.3, h.z, '⭐ +22!', '#ffe600');
              } else if (h.kind === 'bomb') {
                w.pts = Math.max(0, w.pts - 12);
                sfx.mineExplode();
                ctrl.scene.triggerShake(0.35, 0.2);
                ctrl.scene.spawn3DBurst({ x: h.x, y: 1.0, z: h.z }, 0xff2a54, 22);
                ctrl._spawnPopup(h.x, 2.3, h.z, '💣 -12!', '#ff2a54');
              } else {
                w.pts += 10;
                sfx.coin();
                ctrl.scene.spawn3DBurst({ x: h.x, y: 1.0, z: h.z }, 0x00e5ff, 14);
                ctrl._spawnPopup(h.x, 2.3, h.z, '🔨 +10!', '#00e5ff');
              }
              break;
            }
          }
          if (!hit) sfx.diceTick();
        }

        ctrl._syncMech3D(w, dt, 0.2);
        ctrl._syncDropShadow(w.shadow, w.x, w.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, whackers.map((w) => ({ name: w.pilot.name, hex: w.pilot.hex, val: `🔨 ${w.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...whackers.map((w) => w.pts));
        const scores = new Map();
        whackers.forEach((w) => scores.set(w.pilot.id, Math.max(15, Math.min(100, Math.round((w.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🔨 WHACK-A-BOT COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 36. HEXAGON HEAT (Iconic Mario Party Color-Callout Lava Pillars!) ====================
  HEXAGON_HEAT(ctrl) {
    const DURATION = 30.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.0, z: 18.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Animated bubbling molten magma shader runs directly underneath via setMinigameEnvironment('volcano_caldera')!

    // 7 Sculpted Volcanic Temple Hex Pillars (Carved Obsidian Stone Base + Glossy Clearcoat Enamel Hex Top + Gold Rim!)
    const PILLAR_COLORS = [
      { name: 'GOLD', col: 0xffe600, hex: '#ffe600', x: 0, z: 0 },
      { name: 'CYAN', col: 0x00e5ff, hex: '#00e5ff', x: 0, z: -4.55 },
      { name: 'RED', col: 0xff2a54, hex: '#ff2a54', x: 3.94, z: -2.28 },
      { name: 'GREEN', col: 0x00ff9d, hex: '#00ff9d', x: 3.94, z: 2.28 },
      { name: 'PURPLE', col: 0xbd00ff, hex: '#bd00ff', x: 0, z: 4.55 },
      { name: 'ORANGE', col: 0xf97316, hex: '#f97316', x: -3.94, z: 2.28 },
      { name: 'PINK', col: 0xec4899, hex: '#ec4899', x: -3.94, z: -2.28 }
    ];

    const basaltMat = new THREE.MeshStandardMaterial({ color: 0x2c1c19, roughness: 0.85, metalness: 0.18 });
    const goldRimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.72 });
    const pillars = PILLAR_COLORS.map((pc) => {
      const grp = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.58, 2.38, 2.4, 6), basaltMat);
      shaft.position.y = -0.3;
      const mat = new THREE.MeshPhysicalMaterial({
        color: pc.col,
        emissive: pc.col,
        emissiveIntensity: 0.35,
        roughness: 0.2,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12
      });
      const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(2.68, 2.62, 0.36, 6), mat);
      topPlate.position.y = 0.92;
      const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.11, 8, 6), goldRimMat);
      goldTrim.rotation.x = Math.PI / 2;
      goldTrim.rotation.z = Math.PI / 6;
      goldTrim.position.y = 1.04;
      grp.add(shaft, topPlate, goldTrim);
      grp.position.set(pc.x, -1.1, pc.z);
      ctrl.scene.minigameGroup.add(grp);
      return { ...pc, mesh: grp, mat, yOffset: 0, safe: true };
    });

    // Sculpted Volcanic Stone & Gold Color Signal Totem Arch at back center!
    const totemPed = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 5.2, 6), basaltMat);
    totemPed.position.set(0, 1.4, -9.2);
    const totemRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.22, 10, 24), goldRimMat);
    totemRing.position.set(0, 6.2, -9.2);
    ctrl.scene.minigameGroup.add(totemPed, totemRing);

    const beaconMat = new THREE.MeshPhysicalMaterial({ color: 0xffe600, emissive: 0xffe600, emissiveIntensity: 1.5, clearcoat: 0.95 });
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), beaconMat);
    beacon.position.set(0, 6.2, -9.2);
    ctrl.scene.minigameGroup.add(beacon);

    const racers = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2;
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 1.6,
        y: 0.2,
        z: Math.sin(a) * 1.6,
        vx: 0,
        vy: 0,
        vz: 0,
        shoveCd: 0,
        alive: true,
        score: 100,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    let elapsed = 0;
    let round = 0;
    let safeIdx = 0;
    let phase = 'CALL'; // CALL -> SINK -> RISE
    let phaseTimer = 2.6;

    const callColor = () => {
      safeIdx = Math.floor(Math.random() * pillars.length);
      const pc = pillars[safeIdx];
      beaconMat.color.setHex(pc.col);
      beaconMat.emissive.setHex(pc.col);
      pillars.forEach((pl, i) => {
        pl.safe = i === safeIdx;
        pl.mat.emissiveIntensity = pl.safe ? 1.25 : 0.25;
      });
      ctrl.dom.signalBanner?.classList.remove('hidden');
      if (ctrl.dom.signalBanner) {
        ctrl.dom.signalBanner.textContent = `🔥 STAND ON ${pc.name}!`;
        ctrl.dom.signalBanner.style.background = pc.hex;
        ctrl.dom.signalBanner.style.color = '#070b18';
      }
      sfx.quickDrawGo();
    };

    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'SAFE' })));
      callColor();
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      beacon.rotation.y += dt * 2.5;
      phaseTimer -= dt;

      if (phase === 'CALL' && phaseTimer <= 0) {
        phase = 'SINK';
        phaseTimer = 1.6;
        sfx.trap();
      } else if (phase === 'SINK' && phaseTimer <= 0) {
        phase = 'RISE';
        phaseTimer = 0.9;
      } else if (phase === 'RISE' && phaseTimer <= 0) {
        round += 1;
        phase = 'CALL';
        phaseTimer = Math.max(1.45, 2.55 - round * 0.2);
        callColor();
      }

      pillars.forEach((pl) => {
        const targetY = phase === 'SINK' && !pl.safe ? -4.2 : 0;
        pl.yOffset = THREE.MathUtils.lerp(pl.yOffset, targetY, dt * 8);
        // Mario Party warning rumble: unsafe pillars violently shake right before dropping!
        const shaking = phase === 'CALL' && phaseTimer < 0.85 && !pl.safe;
        const jx = shaking ? (Math.random() - 0.5) * 0.26 : 0;
        const jz = shaking ? (Math.random() - 0.5) * 0.26 : 0;
        pl.mesh.position.set(pl.x + jx, -1.1 + pl.yOffset, pl.z + jz);
      });

      const safePillar = pillars[safeIdx];
      let aliveCount = 0;

      racers.forEach((r) => {
        const pv = ctrl.scene.playerVisuals[r.pilot.id];
        if (!r.alive) {
          r.vy -= 26 * dt;
          r.y += r.vy * dt;
          if (pv) pv.group.position.set(r.x, r.y, r.z);
          r.shadow.visible = false;
          return;
        }
        if (r.shoveCd > 0) r.shoveCd -= dt;
        if (r.stun > 0) r.stun -= dt;

        let dx = 0;
        let dz = 0;
        let wantPound = false;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantPound = ctrl._consumeDash(r.pilot.id);
        } else {
          const ox = safePillar.x - r.x, oz = safePillar.z - r.z;
          const d = Math.hypot(ox, oz);
          if (d > 0.75) { dx = ox / d; dz = oz / d; }
          if (d < 2.1 && r.shoveCd <= 0 && !r.airborne && Math.random() < 0.045) wantPound = true;
        }

        // True Mario Party JUMP + SOMERSAULT GROUND-POUND STUN!
        if (wantPound && r.shoveCd <= 0 && !r.airborne && !(r.stun > 0)) {
          r.shoveCd = 1.45;
          r.airborne = true;
          r.vy = 11.5;
          sfx.boost();
        }

        if (r.airborne) {
          r.vy -= 30 * dt;
          r.y += r.vy * dt;
          if (r.y <= 0.2) {
            r.y = 0.2;
            r.vy = 0;
            r.airborne = false;
            // Ground-Pound Slam Shockwave flattens & launches nearby rivals!
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.16, z: r.z }, r.pilot.hex);
            ctrl._spawnDebris(r.x, 0.35, r.z, 0xffe600, 6);
            ctrl.scene.triggerShake(0.32, 0.16);
            sfx.pongHit();
            racers.forEach((o) => {
              if (o === r || !o.alive) return;
              const od = Math.hypot(o.x - r.x, o.z - r.z);
              if (od > 0.01 && od < 3.1) {
                o.vx += ((o.x - r.x) / od) * 19;
                o.vz += ((o.z - r.z) / od) * 19;
                o.stun = 0.7;
                ctrl._spawnPopup(o.x, 2.5, o.z, '💥 POUNDED!', r.pilot.hex);
              }
            });
          }
        }

        const moveMult = r.stun > 0 ? 0.2 : 1.0;
        r.vx += dx * 32 * moveMult * dt;
        r.vz += dz * 32 * moveMult * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x += r.vx * dt;
        r.z += r.vz * dt;

        // Check if standing on ANY non-sunk pillar (airborne players can leap across gaps!)
        const onSolid = r.airborne || pillars.some((pl) => pl.yOffset > -1.35 && Math.hypot(r.x - pl.x, r.z - pl.z) < 2.82);
        if (!onSolid) {
          r.alive = false;
          r.vy = 2.0;
          r.score = Math.round(16 + (elapsed / DURATION) * 74);
          sfx.mineExplode();
          ctrl._spawnDebris(r.x, 0.4, r.z, 0xff5500, 8);
          ctrl.scene.spawn3DBurst({ x: r.x, y: 0.3, z: r.z }, 0xff5500, 24);
          ctrl._spawnPopup(r.x, 2.3, r.z, '🔥 LAVA!', '#ff2a54');
        } else {
          aliveCount++;
          ctrl._syncMech3D(r, dt, r.y);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, Math.max(0, r.y - 0.2));
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: r.alive ? 'SAFE' : 'OUT!', out: !r.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        ctrl.dom.signalBanner?.classList.add('hidden');
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.alive ? (aliveCount === 1 ? 100 : 92) : r.score));
        ctrl._finishPartyMatch(scores, '🔥 HEXAGON HEAT COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 37. OVERPRESSURE BALLOON PUMP (Mario Party Balloon Burst!) ====================
  BALLOON_BURST(ctrl) {
    const DURATION = 20.0;
    const TARGET_PSI = 120;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 8.5, z: 16.8 }, { x: 0, y: 3.0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(19.0, 10.0, { ...pal, deck: 0xdc2626, deckAlt: 0xfef3c7, rim: 0xfacc15 }, 'rings');
    ctrl._buildStadiumBackdrop(15.0, pal);

    // Circus Big-Top Ring Poles & Colorful Triangular Carnival Bunting Banner!
    const circusPoleMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.22, clearcoat: 0.9 });
    [-8.6, 8.6].forEach((px) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.2, 12), circusPoleMat);
      pole.position.set(px, 3.6, -4.4);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xef4444, clearcoat: 1.0 }));
      finial.position.set(px, 7.35, -4.4);
      ctrl.scene.minigameGroup.add(pole, finial);
    });
    const buntCols = [0xef4444, 0xfacc15, 0x00e5ff, 0xec4899, 0x10b981];
    for (let bi = 0; bi < 13; bi++) {
      const frac = bi / 12;
      const bx = -7.8 + frac * 15.6;
      const sag = Math.sin(frac * Math.PI) * 1.15;
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 1.05, 3),
        new THREE.MeshPhysicalMaterial({ color: buntCols[bi % buntCols.length], roughness: 0.28, clearcoat: 0.75 })
      );
      flag.rotation.x = Math.PI;
      flag.position.set(bx, 6.45 - sag, -4.35);
      ctrl.scene.minigameGroup.add(flag);
    }

    const pumpers = ctrl.allPilots.map((p, i) => {
      const px = (i - 1.5) * 4.1;
      const balloon = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 18, 16),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.15 })
      );
      balloon.position.set(px, 2.6, -2.0);
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.9, 0.8, 12),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
      );
      base.position.set(px, 0.4, -2.0);
      ctrl.scene.minigameGroup.add(balloon, base);

      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(px, 0.25, 2.0);
        pv.group.rotation.set(0, Math.PI, 0);
      }

      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: px,
        psi: 8,
        popped: false,
        aiRate: 3.6 + Math.random() * 1.5,
        aiAcc: 0,
        balloon
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, pumpers.map((b) => ({ name: b.pilot.name, hex: b.pilot.hex, val: '🎈 8%' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      let winnerFound = false;
      pumpers.forEach((b) => {
        if (b.popped) return;
        let pumped = false;
        if (b.seatIdx !== -1) {
          if (ctrl._consumeDash(b.pilot.id)) {
            b.psi += 3.2;
            pumped = true;
          }
        } else {
          b.aiAcc += dt * b.aiRate;
          while (b.aiAcc >= 1) {
            b.aiAcc -= 1;
            b.psi += 2.75;
            pumped = true;
          }
        }

        // Slow natural air leak so rapid mashing wins!
        b.psi = Math.max(5, b.psi - 2.2 * dt);

        if (pumped) {
          sfx.diceTick();
          ctrl.scene.spawn3DBurst({ x: b.x, y: 1.4, z: -2.0 }, b.pilot.color, 4);
        }

        const frac = Math.min(1, b.psi / TARGET_PSI);
        const s = 0.65 + frac * 1.95 + Math.sin(elapsed * 22) * frac * 0.08;
        b.balloon.scale.setScalar(s);
        b.balloon.position.y = 1.6 + s * 0.95;

        const pv = ctrl.scene.playerVisuals[b.pilot.id];
        if (pv) pv.group.position.y = 0.25 + (pumped ? 0.45 : Math.abs(Math.sin(elapsed * 10)) * 0.15);

        if (b.psi >= TARGET_PSI) {
          b.popped = true;
          b.balloon.visible = false;
          winnerFound = true;
          sfx.mineExplode();
          sfx.star();
          ctrl.scene.triggerShake(0.5, 0.28);
          ctrl.scene.spawn3DBurst({ x: b.x, y: 3.4, z: -2.0 }, b.pilot.color, 42);
          ctrl._spawnPopup(b.x, 4.8, -1.5, '💥 POP! WINNER!', '#ffe600');
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        pumpers.map((b) => ({ name: b.pilot.name, hex: b.pilot.hex, val: b.popped ? '💥 POP!' : `🎈 ${Math.round(b.psi)}%` }))
      );

      if (elapsed >= DURATION || winnerFound) {
        const maxP = Math.max(15, ...pumpers.map((b) => b.psi));
        const scores = new Map();
        pumpers.forEach((b) => scores.set(b.pilot.id, b.popped ? 100 : Math.max(15, Math.min(96, Math.round((b.psi / maxP) * 94)))));
        ctrl._finishPartyMatch(scores, '🎈 BALLOON BURST COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 38. SKY-BEAM BALANCE CROSSING (Mario Party / LEGO Party Wind Balance!) ====================
  BRIDGE_BALANCE(ctrl) {
    const DURATION = 28.0;
    const BEAM_LEN = 75.0;
    const BEAM_HALF_W = 1.25;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 12.5, z: 14.5 }, { x: 0, y: 0.6, z: -12.0 }, ctrl.allPilots);

    // 4 Parallel High-Altitude Glowing Sky-Beams!
    const LANE_XS = [-5.4, -1.8, 1.8, 5.4];
    LANE_XS.forEach((lx, idx) => {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(BEAM_HALF_W * 2, 0.7, BEAM_LEN + 10),
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: ctrl.allPilots[idx]?.color || pal.rim, emissiveIntensity: 0.28, roughness: 0.35 })
      );
      beam.position.set(lx, -0.35, -BEAM_LEN / 2 + 2);
      ctrl.scene.minigameGroup.add(beam);
    });

    // Finish Sky Arch
    const finArch = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 1.2, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.2 })
    );
    finArch.position.set(0, 4.2, -BEAM_LEN);
    ctrl.scene.minigameGroup.add(finArch);
    // Suspension Bridge Steel Pylons & Floating Sky Clouds along the High-Altitude Crossing!
    const pylonMat = new THREE.MeshPhysicalMaterial({ color: 0xef4444, metalness: 0.65, roughness: 0.25, clearcoat: 0.7 });
    [-8.2, 8.2].forEach((px) => {
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.6, 0.95), pylonMat);
      p1.position.set(px, 2.2, -BEAM_LEN);
      ctrl.scene.minigameGroup.add(p1);
    });
    const skyCloud = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.45 });
    for (let cz = -12; cz > -BEAM_LEN; cz -= 18) {
      [-12.5, 12.5].forEach((cx) => {
        const cl = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), skyCloud);
        cl.scale.set(1.5, 0.75, 1.0);
        cl.position.set(cx, -2.8, cz);
        ctrl.scene.minigameGroup.add(cl);
      });
    }

    // 3D Wind Gust Streaks sweeping across the sky!
    const gusts = [];
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.14, 0.14),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 })
      );
      m.position.set((Math.random() - 0.5) * 18, 1.0 + Math.random() * 3.5, -Math.random() * 30);
      ctrl.scene.minigameGroup.add(m);
      gusts.push(m);
    }

    const walkers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      laneX: LANE_XS[i] ?? 0,
      offsetX: 0,
      x: LANE_XS[i] ?? 0,
      y: 0.2,
      z: 0,
      vx: 0,
      vz: 0,
      fallTimer: 0,
      sprintCd: 0,
      sprintTimer: 0,
      finishedAt: null,
      shadow: ctrl._createDropShadow(0.85)
    }));

    let elapsed = 0;
    const syncStart = () => {
      walkers.forEach((w) => {
        ctrl._syncMech3D(w, 0.016, 0.2);
        ctrl._syncDropShadow(w.shadow, w.x, w.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, walkers.map((w) => ({ name: w.pilot.name, hex: w.pilot.hex, val: '0%' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      // Oscillating Crosswind Gust Force!
      const windForce = Math.sin(elapsed * 1.45) * 3.6 + Math.sin(elapsed * 3.1) * 1.2;
      let leadZ = 0;
      let winnerFound = false;

      walkers.forEach((w) => {
        if (w.finishedAt != null) {
          if (w.z < leadZ) leadZ = w.z;
          return;
        }
        if (w.fallTimer > 0) {
          w.fallTimer -= dt;
          w.y -= 14 * dt;
          const pv = ctrl.scene.playerVisuals[w.pilot.id];
          if (pv) pv.group.position.set(w.x, w.y, w.z);
          w.shadow.visible = false;
          if (w.fallTimer <= 0) {
            w.offsetX = 0;
            w.x = w.laneX;
            w.y = 0.2;
            w.z = Math.min(0, w.z + 8.0);
            w.shadow.visible = true;
            sfx.click();
          }
          return;
        }

        if (w.sprintCd > 0) w.sprintCd -= dt;
        if (w.sprintTimer > 0) w.sprintTimer -= dt;

        let steerX = 0;
        let forward = 1;
        let wantSprint = false;

        if (w.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(w.pilot.id, w.seatIdx, w);
          steerX = v.dx;
          forward = Math.max(0.25, -v.dz > 0.1 ? 1.0 : 0.72);
          wantSprint = ctrl._consumeDash(w.pilot.id);
        } else {
          steerX = THREE.MathUtils.clamp(-w.offsetX * 1.4 - windForce * 0.24, -1, 1);
          forward = 0.85 + Math.sin(elapsed * 2 + w.pilot.id) * 0.12;
          if (Math.abs(windForce) < 1.5 && w.sprintCd <= 0) wantSprint = true;
        }

        if (wantSprint && w.sprintCd <= 0) {
          w.sprintCd = 2.1;
          w.sprintTimer = 0.65;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: w.x, y: 0.2, z: w.z }, w.pilot.hex);
        }

        w.offsetX += (steerX * 5.2 + windForce) * dt;
        w.x = w.laneX + w.offsetX;
        const spd = (w.sprintTimer > 0 ? 10.5 : 6.4) * forward;
        w.vz = -spd;
        w.z += w.vz * dt;

        if (Math.abs(w.offsetX) > BEAM_HALF_W + 0.15) {
          w.fallTimer = 0.95;
          sfx.trap();
          ctrl._spawnPopup(w.x, 2.2, w.z, '💨 BLOWN OFF!', '#ff2a54');
        } else {
          if (w.z < leadZ) leadZ = w.z;
          if (w.z <= -BEAM_LEN) {
            w.finishedAt = elapsed;
            winnerFound = true;
            sfx.star();
            ctrl.scene.spawn3DBurst({ x: w.x, y: 1.4, z: w.z }, 0xffe600, 30);
          }
          ctrl._syncMech3D(w, dt, 0.2);
          ctrl._syncDropShadow(w.shadow, w.x, w.z, 0);
        }
      });

      // Animate wind streaks around leadZ
      gusts.forEach((g) => {
        g.position.x += windForce * 7.5 * dt;
        if (g.position.x > 11) g.position.x = -11;
        if (g.position.x < -11) g.position.x = 11;
        if (g.position.z > leadZ + 6) g.position.z = leadZ - 26;
      });

      if (ctrl.scene.minigameCamera) {
        ctrl.scene.minigameCamera.pos.z = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.pos.z, leadZ + 14.5, dt * 4.5);
        ctrl.scene.minigameCamera.look.z = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.look.z, leadZ - 12.0, dt * 4.5);
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        walkers.map((w) => ({ name: w.pilot.name, hex: w.pilot.hex, val: `${Math.min(100, Math.round((-w.z / BEAM_LEN) * 100))}%` }))
      );

      if (elapsed >= DURATION || winnerFound) {
        const scores = new Map();
        walkers.forEach((w) => {
          const pct = Math.max(0, Math.min(1, -w.z / BEAM_LEN));
          scores.set(w.pilot.id, w.finishedAt != null ? 100 : Math.max(15, Math.min(96, Math.round(pct * 94))));
        });
        ctrl._finishPartyMatch(scores, '🧭 SKY-BEAM CROSSING COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 39. 3D TREASURE CRATE SMASH (Pummel Party / LEGO Brick Loot Smash!) ====================
  CRATE_SMASH(ctrl) {
    const DURATION = 30.0;
    const W = 24.5;
    const D = 18.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.0, z: 22.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'checker');
    ctrl._buildStadiumBackdrop(18.5, pal);

    // Pirate Harbor Dockyard Set-Pieces along the back pier (stacked oak barrels + mooring bollards!)
    const barrelWood = new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.78 });
    const ironBand = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd6b078, roughness: 0.9 });
    [-7.8, -5.2, 5.2, 7.8].forEach((bx, bi) => {
      const barrel = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.58, 1.35, 12), barrelWood);
      body.position.y = 0.68;
      const band1 = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 8, 16), ironBand);
      band1.rotation.x = Math.PI / 2;
      band1.position.y = 0.35;
      const band2 = band1.clone();
      band2.position.y = 1.02;
      barrel.add(body, band1, band2);
      barrel.position.set(bx, 0, -D / 2 - 1.25 - (bi % 2) * 0.4);
      ctrl.scene.minigameGroup.add(barrel);
    });
    [-9.5, 9.5].forEach((px) => {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 1.15, 10), ironBand);
      bollard.position.set(px, 0.55, -D / 2 - 1.1);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.14, 8, 16), ropeMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(px, 0.2, -D / 2 - 1.1);
      ctrl.scene.minigameGroup.add(bollard, coil);
    });

    const crates = [];
    const spawnCrate = () => {
      const r = Math.random();
      const kind = r < 0.22 ? 'gold' : r < 0.38 ? 'tnt' : 'wood';
      const col = kind === 'gold' ? 0xffe600 : kind === 'tnt' ? 0xff2a54 : 0xd97706;
      const cx = (Math.random() - 0.5) * (W - 3.6);
      const cz = (Math.random() - 0.5) * (D - 3.6);
      const mesh = createCrate3D(kind);
      mesh.position.set(cx, 0.65, cz);
      ctrl.scene.minigameGroup.add(mesh);
      crates.push({ kind, x: cx, z: cz, mesh, val: kind === 'gold' ? 25 : kind === 'tnt' ? -15 : 10 });
    };
    for (let i = 0; i < 16; i++) spawnCrate();

    const smashers = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2 + 0.4;
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 6.5,
        y: 0.2,
        z: Math.sin(a) * 4.5,
        vx: 0,
        vz: 0,
        smashCd: 0,
        pts: 0,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      smashers.forEach((s) => {
        ctrl._syncMech3D(s, 0.016, 0.2);
        ctrl._syncDropShadow(s.shadow, s.x, s.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, smashers.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: '📦 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      while (crates.length < 14) spawnCrate();

      smashers.forEach((s) => {
        if (s.smashCd > 0) s.smashCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantSmash = false;

        if (s.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(s.pilot.id, s.seatIdx, s);
          dx = v.dx;
          dz = v.dz;
          wantSmash = ctrl._consumeDash(s.pilot.id);
        } else {
          const target = crates.find((c) => c.kind === 'gold') || crates.find((c) => c.kind === 'wood');
          if (target) {
            const ox = target.x - s.x, oz = target.z - s.z;
            const d = Math.hypot(ox, oz);
            if (d > 0.35) { dx = ox / d; dz = oz / d; }
            if (d < 2.2 && s.smashCd <= 0) wantSmash = true;
          }
        }

        s.vx += dx * 34 * dt;
        s.vz += dz * 34 * dt;
        s.vx *= Math.pow(0.08, dt);
        s.vz *= Math.pow(0.08, dt);
        s.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, s.x + s.vx * dt));
        s.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, s.z + s.vz * dt));

        if (wantSmash && s.smashCd <= 0) {
          s.smashCd = 0.45;
          ctrl._triggerHeroAction(s.pilot.id, 'swing');
          ctrl.scene.spawn3DShockwave({ x: s.x, y: 0.16, z: s.z }, s.pilot.hex);
          let smashed = false;
          for (let ci = crates.length - 1; ci >= 0; ci--) {
            const c = crates[ci];
            if (Math.hypot(s.x - c.x, s.z - c.z) < 2.45) {
              smashed = true;
              if (c.kind === 'gold') {
                s.pts += c.val;
                sfx.star();
                ctrl._spawnDebris(c.x, 0.9, c.z, 0xfacc15, 10);
                ctrl.scene.spawn3DBurst({ x: c.x, y: 0.9, z: c.z }, 0xffe600, 24);
                ctrl._spawnPopup(c.x, 2.4, c.z, '⭐ +25!', '#ffe600');
                ctrl.scene.minigameGroup.remove(c.mesh);
                crates.splice(ci, 1);
              } else if (c.kind === 'tnt') {
                // Smashing TNT blasts nearby rivals AND sends shockwave debris flying!
                sfx.mineExplode();
                ctrl.scene.triggerShake(0.48, 0.24);
                ctrl._spawnDebris(c.x, 0.9, c.z, 0xdc2626, 12);
                ctrl.scene.spawn3DBurst({ x: c.x, y: 0.9, z: c.z }, 0xff2a54, 30);
                smashers.forEach((other) => {
                  const od = Math.hypot(other.x - c.x, other.z - c.z);
                  if (od < 4.2) {
                    const ang = Math.atan2(other.z - c.z, other.x - c.x);
                    other.vx += Math.cos(ang) * 20;
                    other.vz += Math.sin(ang) * 20;
                    other.pts = Math.max(0, other.pts - (other === s ? 10 : 12));
                    ctrl._spawnPopup(other.x, 2.5, other.z, '🧨 BLAST!', '#ff2a54');
                  }
                });
                ctrl.scene.minigameGroup.remove(c.mesh);
                crates.splice(ci, 1);
              } else {
                s.pts += c.val;
                sfx.coin();
                ctrl._spawnDebris(c.x, 0.85, c.z, 0xb45309, 9);
                ctrl.scene.spawn3DBurst({ x: c.x, y: 0.9, z: c.z }, 0xf59e0b, 14);
                ctrl._spawnPopup(c.x, 2.4, c.z, '📦 +10!', '#ffe600');
                ctrl.scene.minigameGroup.remove(c.mesh);
                crates.splice(ci, 1);
              }
            }
          }
          if (!smashed) sfx.diceTick();
        }

        ctrl._syncMech3D(s, dt, 0.2);
        ctrl._syncDropShadow(s.shadow, s.x, s.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, smashers.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: `📦 ${s.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...smashers.map((s) => s.pts));
        const scores = new Map();
        smashers.forEach((s) => scores.set(s.pilot.id, Math.max(15, Math.min(100, Math.round((s.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '📦 CRATE SMASH COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 40. 3D BUMPER PINBALL FRENZY (Mario Party Pinball / LEGO Flipper Table!) ====================
  PINBALL_FLIPPER(ctrl) {
    const DURATION = 36.0;
    const W = 16.5;
    const D = 18.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 19.0, z: 18.8 }, { x: 0, y: 0, z: 0.5 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x1e1b4b, deckAlt: 0x312e81, rim: 0xfacc15 }, 'rings');
    ctrl._buildStadiumBackdrop(16.0, pal);

    // 3D Retro Arcade Pinball Cabinet Rails & Illuminated Upright Backglass Marquee!
    const chromeRailMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.14, clearcoat: 1.0 });
    [-W / 2 - 0.2, W / 2 + 0.2].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, D + 0.6), chromeRailMat);
      rail.position.set(rx, 0.55, 0);
      ctrl.scene.minigameGroup.add(rail);
    });
    const backbox = new THREE.Mesh(
      new THREE.BoxGeometry(W + 1.0, 5.2, 1.3),
      new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.5, clearcoat: 0.8 })
    );
    backbox.position.set(0, 2.6, -D / 2 - 0.9);
    const backglass = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.6, 3.8, 0.2),
      new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, emissive: 0xbd00ff, emissiveIntensity: 0.65, roughness: 0.1, clearcoat: 1.0 })
    );
    backglass.position.set(0, 2.75, -D / 2 - 0.2);
    ctrl.scene.minigameGroup.add(backbox, backglass);

    // 5 Sculpted Mushroom Pop-Bumpers with clearcoat dome caps & neon rings!
    const bumpers = [
      { x: 0, z: -4.2, r: 1.45, pts: 22, col: 0xffe600 },
      { x: -4.2, z: -2.2, r: 1.2, pts: 12, col: 0x00e5ff },
      { x: 4.2, z: -2.2, r: 1.2, pts: 12, col: 0x00e5ff },
      { x: -2.6, z: 1.2, r: 1.15, pts: 14, col: 0xff2a54 },
      { x: 2.6, z: 1.2, r: 1.15, pts: 14, col: 0x00ff9d }
    ].map((b) => {
      const grp = new THREE.Group();
      const skirt = new THREE.Mesh(
        new THREE.CylinderGeometry(b.r * 0.72, b.r * 0.95, 0.62, 18),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
      );
      skirt.position.y = 0.31;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(b.r, b.r * 1.06, 0.42, 18),
        new THREE.MeshPhysicalMaterial({ color: b.col, emissive: b.col, emissiveIntensity: 0.55, roughness: 0.14, clearcoat: 1.0 })
      );
      cap.position.y = 0.78;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(b.r * 0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, emissive: b.col, emissiveIntensity: 0.5, clearcoat: 1.0 })
      );
      dome.position.y = 0.98;
      grp.add(skirt, cap, dome);
      grp.position.set(b.x, 0, b.z);
      ctrl.scene.minigameGroup.add(grp);
      return { ...b, mesh: grp, pop: 0 };
    });

    // 4 Player Flipper Paddles along the lower rail (z = 6.6)!
    const flippers = ctrl.allPilots.map((p, i) => {
      const sx = (i - 1.5) * 3.6;
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.55, 0.65),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.2 })
      );
      pad.position.set(sx, 0.35, 6.6);
      ctrl.scene.minigameGroup.add(pad);
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(sx, 0.25, 8.2);
        pv.group.rotation.set(0, Math.PI, 0);
      }
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        flipTimer: 0,
        flipCd: 0,
        pts: 0,
        pad
      };
    });

    // 3 Shining Chrome Multi-Balls!
    const balls = [0, 1, 2].map((i) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.48, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x38bdf8, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.1 })
      );
      const bx = (i - 1) * 3.8;
      m.position.set(bx, 0.48, -6.5);
      ctrl.scene.minigameGroup.add(m);
      return { x: bx, z: -6.5, vx: (i - 1) * 3.5, vz: 5.5, owner: null, mesh: m };
    });

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, flippers.map((f) => ({ name: f.pilot.name, hex: f.pilot.hex, val: '🎰 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      flippers.forEach((f) => {
        if (f.flipCd > 0) f.flipCd -= dt;
        if (f.flipTimer > 0) f.flipTimer -= dt;
        let moveX = 0;
        let wantFlip = false;

        if (f.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(f.pilot.id, f.seatIdx, { x: f.x, z: 6.6 });
          moveX = v.dx;
          wantFlip = ctrl._consumeDash(f.pilot.id);
        } else {
          let bestB = balls[0];
          let bestZ = -99;
          balls.forEach((b) => { if (b.z > bestZ) { bestZ = b.z; bestB = b; } });
          if (bestB) {
            moveX = Math.sign(bestB.x - f.x) * 0.85;
            if (Math.abs(bestB.z - 6.6) < 1.5 && Math.abs(bestB.x - f.x) < 1.6 && f.flipCd <= 0) wantFlip = true;
          }
        }

        f.x = Math.max(-W / 2 + 1.6, Math.min(W / 2 - 1.6, f.x + moveX * 12.5 * dt));
        if (wantFlip && f.flipCd <= 0) {
          f.flipCd = 0.42;
          f.flipTimer = 0.22;
          sfx.click();
        }
        f.pad.position.set(f.x, 0.35, f.flipTimer > 0 ? 5.95 : 6.6);
        const pv = ctrl.scene.playerVisuals[f.pilot.id];
        if (pv) pv.group.position.set(f.x, 0.25, 8.2);
      });

      bumpers.forEach((bm) => {
        if (bm.pop > 0) bm.pop = Math.max(0, bm.pop - dt * 5);
        bm.mesh.scale.setScalar(1 + bm.pop * 0.28);
      });

      balls.forEach((b) => {
        // Table gravity pulling down toward +Z flippers!
        b.vz += 11.5 * dt;
        // Speed clamp & anti-stall nudge so multi-balls stay crisp & lively
        const spd = Math.hypot(b.vx, b.vz);
        if (spd > 24.0) {
          b.vx = (b.vx / spd) * 24.0;
          b.vz = (b.vz / spd) * 24.0;
        } else if (spd < 2.2 && b.z < 5.2) {
          b.vz += 3.5 * dt;
        }
        b.x += b.vx * dt;
        b.z += b.vz * dt;

        // Side & top wall bounces
        if (Math.abs(b.x) > W / 2 - 0.65) { b.x = Math.sign(b.x) * (W / 2 - 0.65); b.vx *= -0.88; }
        if (b.z < -D / 2 + 0.65) { b.z = -D / 2 + 0.65; b.vz = Math.abs(b.vz) * 0.85; }

        // Bumper hits score points for whoever flipped the ball!
        bumpers.forEach((bm) => {
          const dx = b.x - bm.x, dz = b.z - bm.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.01 && dist < bm.r + 0.5) {
            const nx = dx / dist, nz = dz / dist;
            b.x = bm.x + nx * (bm.r + 0.52);
            b.z = bm.z + nz * (bm.r + 0.52);
            b.vx = nx * 13.5;
            b.vz = nz * 13.5;
            bm.pop = 1.0;
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: bm.x, y: 0.9, z: bm.z }, bm.col, 12);
            if (b.owner) {
              b.owner.pts += bm.pts;
              ctrl._spawnPopup(bm.x, 2.2, bm.z, `+${bm.pts}!`, b.owner.pilot.hex);
            }
          }
        });

        // Flipper hits launch the ball back up into the bumpers!
        flippers.forEach((f) => {
          const padZ = f.flipTimer > 0 ? 5.95 : 6.6;
          if (Math.abs(b.x - f.x) < 1.55 && Math.abs(b.z - padZ) < 0.85 && b.vz > 0) {
            b.z = padZ - 0.88;
            const power = f.flipTimer > 0 ? 20.5 : 13.5;
            b.vz = -power;
            b.vx = (b.x - f.x) * 5.2 + (Math.random() - 0.5) * 2.0;
            b.owner = f;
            b.mesh.material.emissive.setHex(f.pilot.color);
            sfx.pongHit();
            ctrl.scene.spawn3DBurst({ x: b.x, y: 0.5, z: b.z }, f.pilot.color, 10);
          }
        });

        // Drain past bottom -> respawn cleanly at top launcher!
        if (b.z > D / 2 - 0.5) {
          b.x = (Math.random() - 0.5) * (W - 4);
          b.z = -D / 2 + 1.5;
          b.vx = (Math.random() - 0.5) * 6;
          b.vz = 5.0;
          b.owner = null;
          b.mesh.material.emissive.setHex(0x38bdf8);
        }

        b.mesh.position.set(b.x, 0.48, b.z);
      });

      // Multi-ball elastic separation so chrome balls ricochet off each other cleanly
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i], b = balls[j];
          const dx = b.x - a.x, dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.001 && d < 0.98) {
            const nx = dx / d, nz = dz / d;
            const ov = (0.98 - d) * 0.52;
            a.x -= nx * ov; a.z -= nz * ov;
            b.x += nx * ov; b.z += nz * ov;
            const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
            if (rel < 0) {
              a.vx += nx * rel * 0.9; a.vz += nz * rel * 0.9;
              b.vx -= nx * rel * 0.9; b.vz -= nz * rel * 0.9;
            }
          }
        }
      }

      ctrl._updateLiveHUD(DURATION - elapsed, flippers.map((f) => ({ name: f.pilot.name, hex: f.pilot.hex, val: `🎰 ${f.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...flippers.map((f) => f.pts));
        const scores = new Map();
        flippers.forEach((f) => scores.set(f.pilot.id, Math.max(15, Math.min(100, Math.round((f.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🎰 PINBALL FRENZY COMPLETE!');
      }
    }, syncStart);
  }
};
