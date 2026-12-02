// Chaos Verse — Full-Screen 3D WebGL Party Mini-Games (Group J: True 2v2 Cooperative Showdowns, Games 71–73)
// Genuine Partner Coordination Mechanics (Team Alpha [P0+P1] vs Team Omega [P2+P3])!
// 71. COOP_TANDEM_ROW    — 🚣 Tandem Rapids Relay (2v2): Co-steer a 3D outrigger canoe & time synced paddle strokes for Turbo Surge!
// 72. COOP_BOMB_PASS     — 🏀 Alley-Oop Streetball (2v2): Pass to your partner for a 2× Golden Alley-Oop Dunk on opposing 3D hoops!
// 73. COOP_SHIELD_CANNON — 🛡️ Aegis & Cannon (2v2): Defend your Team Reactor — Shielder reflects meteors to overcharge Partner's Blaster!

import * as THREE from 'three';
import { sfx } from './audio.js';
import { createStar3D, createGem3D } from './minigameModels.js';

function showCoopBanner(ctrl, text, color) {
  if (ctrl.dom?.feedback) {
    ctrl.dom.feedback.textContent = text;
    ctrl.dom.feedback.style.color = color;
  }
}

function teamOf(idx) {
  return idx < 2 ? 0 : 1; // 0 = Team Alpha (Cyan), 1 = Team Omega (Crimson)
}

export const GAMES_GROUP_J = {
  // ==================== 71. TANDEM RAPIDS RELAY (2v2 SYNCED CANOE RACE) ====================
  COOP_TANDEM_ROW(ctrl) {
    const DURATION = 30.0;
    const COURSE_LEN = 72.0;
    const LANE_W = 8.4;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 14.5, z: 16.5 }, { x: 0, y: 0.6, z: -2.0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(20.0, pal);

    // Sparkling dual-lane turquoise river + rocky canyon walls flanking left & right
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(LANE_W * 2 + 2.4, 34.0),
      new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.14, metalness: 0.25, clearcoat: 1.0 })
    );
    river.rotation.x = -Math.PI / 2;
    river.position.y = -0.05;
    ctrl.scene.minigameGroup.add(river);

    // Glowing center divider buoy line separating Team Alpha (left) & Team Omega (right)
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.24, 32.0),
      new THREE.MeshBasicMaterial({ color: 0xffe600 })
    );
    divider.position.set(0, 0.08, 0);
    ctrl.scene.minigameGroup.add(divider);

    const bankMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    [-LANE_W - 1.5, LANE_W + 1.5].forEach((bx) => {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 34.0), bankMat);
      bank.position.set(bx, 0.9, 0);
      ctrl.scene.minigameGroup.add(bank);
    });

    // Build 2 sleek 3D Tandem Outrigger Canoes (Team Alpha Cyan & Team Omega Crimson)
    const makeBoat = (colorHex) => {
      const grp = new THREE.Group();
      const hullMat = new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.24, metalness: 0.25, clearcoat: 0.9 });
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.52, 3.6), hullMat);
      hull.position.y = 0.26;
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.15, 4), hullMat);
      bow.rotation.x = -Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(0, 0.28, -2.3);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 3.3), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      trim.position.y = 0.54;
      grp.add(hull, bow, trim);
      ctrl.scene.minigameGroup.add(grp);
      return grp;
    };

    const teams = [
      { id: 0, name: 'TEAM ALPHA', hex: '#00e5ff', col: 0x00e5ff, minX: -LANE_W + 1.1, maxX: -1.1, x: -LANE_W / 2, progress: 0, speed: 2.2, lastStrokeA: -9, lastStrokeB: -9, syncCd: 0, gates: 0, hits: 0, boat: makeBoat(0x00e5ff) },
      { id: 1, name: 'TEAM OMEGA', hex: '#ff2a54', col: 0xff2a54, minX: 1.1, maxX: LANE_W - 1.1, x: LANE_W / 2, progress: 0, speed: 2.2, lastStrokeA: -9, lastStrokeB: -9, syncCd: 0, gates: 0, hits: 0, boat: makeBoat(0xff2a54) }
    ];

    const paddlers = ctrl.allPilots.map((p, idx) => ({
      pilot: p,
      idx,
      teamId: teamOf(idx),
      isFront: idx % 2 === 0,
      seatIdx: ctrl._humanSeatOf(p.id),
      aiStrokeTimer: 0.35 + Math.random() * 0.45
    }));

    // Scrolling river boost gates & river boulders (mirrored fairly across both lanes!)
    const items = [];
    for (let k = 0; k < 10; k++) {
      const relX = (Math.random() - 0.5) * (LANE_W - 3.2);
      const isGate = k % 2 === 0;
      const zOff = -10 - k * 6.4;
      [0, 1].forEach((tid) => {
        const laneCenter = tid === 0 ? -LANE_W / 2 : LANE_W / 2;
        const mesh = isGate
          ? createStar3D(0.75)
          : new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }));
        mesh.position.set(laneCenter + relX, isGate ? 0.95 : 0.45, zOff);
        ctrl.scene.minigameGroup.add(mesh);
        items.push({ tid, isGate, x: laneCenter + relX, worldDist: 10 + k * 6.4, hit: false, mesh });
      });
    }

    showCoopBanner(ctrl, '🚣 2v2 CO-OP: CO-STEER & TAP STROKE IN SYNC FOR ⚡ TURBO SURGE!', '#00e5ff');

    let elapsed = 0;
    ctrl._startWith3DCountdown((dt) => {
      elapsed += dt;
      const leaderProg = Math.max(teams[0].progress, teams[1].progress);

      teams.forEach((tm) => {
        if (tm.syncCd > 0) tm.syncCd -= dt;
        const crew = paddlers.filter((p) => p.teamId === tm.id);
        let steerSum = 0;

        crew.forEach((p, ci) => {
          let dx = 0;
          let wantStroke = false;
          if (p.seatIdx !== -1) {
            const v = ctrl._readHumanVector3D(p.pilot.id, p.seatIdx, { x: tm.x, z: 0 });
            dx = v.dx;
            wantStroke = ctrl._consumeDash(p.pilot.id);
          } else {
            // Smart co-op bot steers toward upcoming gate & dodges boulders
            const upcoming = items.find((it) => it.tid === tm.id && !it.hit && it.worldDist > tm.progress && it.worldDist < tm.progress + 12);
            if (upcoming) {
              if (upcoming.isGate) dx = Math.sign(upcoming.x - tm.x) * 0.85;
              else if (Math.abs(upcoming.x - tm.x) < 1.8) dx = tm.x >= upcoming.x ? 1.0 : -1.0;
            }
            p.aiStrokeTimer -= dt;
            if (p.aiStrokeTimer <= 0) {
              p.aiStrokeTimer = 0.52 + Math.random() * 0.25;
              wantStroke = true;
            }
          }
          steerSum += dx;

          if (wantStroke) {
            tm.speed = Math.min(8.5, tm.speed + 0.95);
            ctrl._triggerHeroAction(p.pilot.id, 'shove');
            sfx.hop();
            if (ci === 0) tm.lastStrokeA = elapsed;
            else tm.lastStrokeB = elapsed;

            // Check 2v2 Synced Stroke Combo!
            if (Math.abs(tm.lastStrokeA - tm.lastStrokeB) < 0.45 && tm.syncCd <= 0) {
              tm.syncCd = 1.1;
              tm.speed = Math.min(11.5, tm.speed + 3.2);
              sfx.boost();
              ctrl.scene.spawn3DBurst({ x: tm.x, y: 0.9, z: 2.0 }, 0xffe600, 18);
              ctrl._spawnPopup(tm.x, 2.5, 1.5, '⚡ SYNC TURBO!', '#ffe600');
            }
          }
        });

        tm.speed = Math.max(2.0, tm.speed - dt * 2.4);
        tm.x = Math.max(tm.minX, Math.min(tm.maxX, tm.x + (steerSum / Math.max(1, crew.length)) * 8.6 * dt));
        tm.progress += tm.speed * dt;

        // Position boat relative to leader on screen
        const boatZ = 3.2 - (tm.progress - leaderProg) * 0.95;
        tm.boat.position.set(tm.x, Math.sin(elapsed * 5 + tm.id) * 0.08, Math.max(-7, Math.min(8, boatZ)));

        // Seat both teammates cleanly inside the 3D canoe!
        crew.forEach((p) => {
          const pv = ctrl.scene.playerVisuals[p.pilot.id];
          if (pv) {
            pv.group.position.set(tm.x, 0.56, tm.boat.position.z + (p.isFront ? -0.78 : 0.82));
            pv.group.rotation.y = Math.PI;
          }
        });
      });

      // Scroll river items & check collisions
      items.forEach((it) => {
        const tm = teams[it.tid];
        const relZ = tm.boat.position.z - (it.worldDist - tm.progress);
        it.mesh.position.z = relZ;
        if (it.isGate) it.mesh.rotation.y += dt * 3.0;
        it.mesh.visible = !it.hit && relZ > -16 && relZ < 14;
        if (!it.hit && Math.abs(relZ - tm.boat.position.z) < 1.8 && Math.abs(it.x - tm.x) < 1.55) {
          it.hit = true;
          it.mesh.visible = false;
          if (it.isGate) {
            tm.gates += 1;
            tm.speed = Math.min(11.5, tm.speed + 2.4);
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: tm.x, y: 1.0, z: tm.boat.position.z }, 0xffe600, 16);
            ctrl._spawnPopup(tm.x, 2.4, tm.boat.position.z, '⭐ GATE +12!', '#ffe600');
          } else {
            tm.hits += 1;
            tm.speed = Math.max(1.2, tm.speed * 0.45);
            sfx.laserHit();
            ctrl.scene.triggerShake(0.32, 0.18);
            ctrl.scene.spawn3DBurst({ x: tm.x, y: 0.9, z: tm.boat.position.z }, 0xff2a54, 14);
            ctrl._spawnPopup(tm.x, 2.3, tm.boat.position.z, '🪨 CRASH!', '#ff2a54');
          }
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        teams.map((tm) => ({
          name: tm.id === 0 ? '🔵 ALPHA BOAT' : '🔴 OMEGA BOAT',
          hex: tm.hex,
          val: `${Math.min(100, Math.round((tm.progress / COURSE_LEN) * 100))}% ⭐${tm.gates}`
        }))
      );

      if (elapsed >= DURATION || teams[0].progress >= COURSE_LEN || teams[1].progress >= COURSE_LEN) {
        const raw = teams.map((tm) => Math.round(tm.progress * 1.15 + tm.gates * 12));
        const maxR = Math.max(20, raw[0], raw[1]);
        const scores = new Map();
        paddlers.forEach((p) => {
          scores.set(p.pilot.id, Math.max(20, Math.min(100, Math.round((raw[p.teamId] / maxR) * 100))));
        });
        const winTeam = raw[0] >= raw[1] ? '🔵 TEAM ALPHA' : '🔴 TEAM OMEGA';
        ctrl._finishPartyMatch(scores, `🚣 ${winTeam} CONQUERED THE RAPIDS!`);
      }
    });
  },

  // ==================== 72. ALLEY-OOP STREETBALL (2v2 PASS-FOR-2× HOOPS) ====================
  COOP_BOMB_PASS(ctrl) {
    const DURATION = 34.0;
    const W = 20.0;
    const D = 13.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 16.5, z: 16.8 }, { x: 0, y: 1.0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'wood');
    ctrl._buildStadiumBackdrop(18.0, pal);

    // Build 2 glowing 3D Basketball Hoops on West (x = -9.2) & East (x = +9.2) baselines!
    const makeHoop = (side, colorHex) => {
      const grp = new THREE.Group();
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.2, 4.4, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8 })
      );
      post.position.set(side * 0.8, 2.2, 0);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 2.1, 3.2),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.72, clearcoat: 1.0 })
      );
      board.position.set(side * 0.45, 3.6, 0);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.09, 10, 24),
        new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 1.2 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(-side * 0.55, 3.05, 0);
      grp.add(post, board, rim);
      grp.position.set(side * (W / 2 - 0.3), 0, 0);
      ctrl.scene.minigameGroup.add(grp);
      return { x: side * (W / 2 - 0.85), z: 0 };
    };
    const eastHoop = makeHoop(1, 0x00e5ff); // Alpha scores on East (+X)
    const westHoop = makeHoop(-1, 0xff2a54); // Omega scores on West (-X)

    const ballMat = new THREE.MeshPhysicalMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.45, roughness: 0.3, clearcoat: 0.8 });
    const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 14), ballMat);
    ballMesh.position.set(0, 1.2, 0);
    ctrl.scene.minigameGroup.add(ballMesh);

    const ball = { x: 0, y: 1.2, z: 0, vx: 0, vy: 0, vz: 0, owner: null, assistTimer: 0, assistTeam: -1, shotBy: null, stealCd: 0 };
    const teamPts = [0, 0];

    const players = ctrl.allPilots.map((p, idx) => {
      const tid = teamOf(idx);
      const sx = tid === 0 ? -4.5 : 4.5;
      const sz = idx % 2 === 0 ? -2.8 : 2.8;
      const shadow = ctrl._createDropShadow(0.85);
      return {
        pilot: p, idx, teamId: tid, seatIdx: ctrl._humanSeatOf(p.id),
        x: sx, z: sz, vx: 0, vz: 0, actionCd: 0, shadow
      };
    });

    showCoopBanner(ctrl, '🏀 2v2 ALLEY-OOP: PASS TO PARTNER FOR 2× GOLDEN +4 DUNK!', '#ffe600');

    let elapsed = 0;
    ctrl._startWith3DCountdown((dt) => {
      elapsed += dt;
      if (ball.stealCd > 0) ball.stealCd -= dt;
      if (ball.assistTimer > 0) {
        ball.assistTimer -= dt;
        ballMat.color.setHex(0xffe600);
        ballMat.emissive.setHex(0xffaa00);
      } else {
        ballMat.color.setHex(0xf97316);
        ballMat.emissive.setHex(0xea580c);
      }

      players.forEach((p) => {
        if (p.actionCd > 0) p.actionCd -= dt;
        const targetHoop = p.teamId === 0 ? eastHoop : westHoop;
        const mate = players.find((o) => o !== p && o.teamId === p.teamId);
        let dx = 0, dz = 0, wantAct = false;

        if (p.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(p.pilot.id, p.seatIdx, p);
          dx = v.dx; dz = v.dz; wantAct = ctrl._consumeDash(p.pilot.id);
        } else {
          if (ball.owner === p) {
            const dh = Math.hypot(targetHoop.x - p.x, targetHoop.z - p.z);
            dx = (targetHoop.x - p.x) / Math.max(0.1, dh);
            dz = (targetHoop.z - p.z) / Math.max(0.1, dh);
            if (dh < 5.2) wantAct = true;
            else if (mate && Math.hypot(targetHoop.x - mate.x, targetHoop.z - mate.z) + 1.5 < dh && Math.random() < 0.04) wantAct = true;
          } else if (ball.owner && ball.owner.teamId === p.teamId) {
            // Open-court alley-oop cut toward opponent basket!
            const cutX = targetHoop.x - Math.sign(targetHoop.x) * 3.8;
            const cutZ = p.idx % 2 === 0 ? -2.2 : 2.2;
            const dc = Math.max(0.1, Math.hypot(cutX - p.x, cutZ - p.z));
            dx = (cutX - p.x) / dc; dz = (cutZ - p.z) / dc;
          } else {
            const db = Math.max(0.1, Math.hypot(ball.x - p.x, ball.z - p.z));
            dx = (ball.x - p.x) / db; dz = (ball.z - p.z) / db;
            if (db < 2.2 && ball.owner && p.actionCd <= 0) wantAct = true;
          }
        }

        if (wantAct && p.actionCd <= 0) {
          p.actionCd = 0.55;
          if (ball.owner === p) {
            const distHoop = Math.hypot(targetHoop.x - p.x, targetHoop.z - p.z);
            const mateCloser = mate && Math.hypot(targetHoop.x - mate.x, targetHoop.z - mate.z) < distHoop - 0.8;
            if (distHoop > 5.8 && mateCloser) {
              // Crisp 2v2 ALLEY-OOP PASS to partner!
              const px = mate.x - p.x, pz = mate.z - p.z;
              const pd = Math.max(0.1, Math.hypot(px, pz));
              ball.owner = null;
              ball.vx = (px / pd) * 18.5;
              ball.vz = (pz / pd) * 18.5;
              ball.vy = 5.5;
              ball.assistTimer = 2.8;
              ball.assistTeam = p.teamId;
              ball.stealCd = 0.25;
              sfx.hop();
              ctrl._spawnPopup(p.x, 2.4, p.z, '⚡ ALLEY-OOP!', '#ffe600');
            } else {
              // Shoot toward opponent hoop!
              const sx = targetHoop.x - p.x, sz = targetHoop.z - p.z;
              const sd = Math.max(0.1, Math.hypot(sx, sz));
              ball.owner = null;
              ball.shotBy = p;
              ball.vx = (sx / sd) * Math.min(18, Math.max(9, sd * 1.45));
              ball.vz = (sz / sd) * Math.min(18, Math.max(9, sd * 1.45));
              ball.vy = 9.2;
              ball.stealCd = 0.35;
              sfx.boost();
            }
          } else {
            // Dash / Steal lunge!
            const l = Math.max(0.1, Math.hypot(dx, dz));
            p.vx += (dx / l) * 17.5; p.vz += (dz / l) * 17.5;
            sfx.boost();
            if (ball.owner && ball.owner.teamId !== p.teamId && ball.stealCd <= 0 && Math.hypot(ball.owner.x - p.x, ball.owner.z - p.z) < 2.2) {
              ball.owner = p;
              ball.stealCd = 0.7;
              ball.assistTimer = 0;
              sfx.pongHit();
              ctrl._spawnPopup(p.x, 2.4, p.z, '💥 STEAL!', p.pilot.hex);
            }
          }
        }

        const spd = ball.owner === p ? 26 : 30;
        p.vx += dx * spd * dt; p.vz += dz * spd * dt;
        p.vx *= Math.pow(0.1, dt); p.vz *= Math.pow(0.1, dt);
        p.x = Math.max(-W / 2 + 1.1, Math.min(W / 2 - 1.1, p.x + p.vx * dt));
        p.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, p.z + p.vz * dt));
        ctrl._syncMech3D(p, dt, 0.2);
        ctrl._syncDropShadow(p.shadow, p.x, p.z, 0);
      });

      // Update Basketball Physics & Scoring!
      if (ball.owner) {
        ball.x = ball.owner.x + Math.cos(elapsed * 4) * 0.55;
        ball.z = ball.owner.z + Math.sin(elapsed * 4) * 0.55;
        ball.y = 0.85 + Math.abs(Math.sin(elapsed * 10)) * 0.75;
      } else {
        ball.vy -= 18 * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.z += ball.vz * dt;
        if (ball.y < 0.55) { ball.y = 0.55; ball.vy = Math.abs(ball.vy) * 0.55; ball.vx *= 0.82; ball.vz *= 0.82; }
        if (Math.abs(ball.x) > W / 2 - 0.6) { ball.x = Math.sign(ball.x) * (W / 2 - 0.6); ball.vx *= -0.7; }
        if (Math.abs(ball.z) > D / 2 - 0.6) { ball.z = Math.sign(ball.z) * (D / 2 - 0.6); ball.vz *= -0.7; }

        // Check Hoop Swish!
        [eastHoop, westHoop].forEach((hp, hi) => {
          const scoringTeam = hi === 0 ? 0 : 1;
          if (Math.hypot(ball.x - hp.x, ball.z - hp.z) < 1.35 && ball.y > 1.8 && ball.y < 4.5) {
            const isOop = ball.assistTimer > 0 && ball.assistTeam === scoringTeam;
            const pts = isOop ? 4 : 2;
            teamPts[scoringTeam] += pts;
            sfx.star();
            ctrl.scene.triggerShake(0.4, 0.22);
            ctrl.scene.spawn3DBurst({ x: hp.x, y: 3.1, z: 0 }, isOop ? 0xffe600 : (scoringTeam === 0 ? 0x00e5ff : 0xff2a54), 30);
            ctrl._spawnPopup(hp.x, 4.2, 0, isOop ? '🔥 ALLEY-OOP +4!' : '🏀 SWISH +2!', isOop ? '#ffe600' : '#00ff9d');
            ball.x = 0; ball.y = 3.2; ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
            ball.owner = null; ball.assistTimer = 0; ball.shotBy = null;
          }
        });

        // Pickup loose ball
        if (ball.stealCd <= 0 && ball.y < 2.2) {
          for (const p of players) {
            if (Math.hypot(p.x - ball.x, p.z - ball.z) < 1.35) {
              ball.owner = p;
              ball.stealCd = 0.28;
              if (ball.assistTeam !== p.teamId) ball.assistTimer = 0;
              break;
            }
          }
        }
      }
      ballMesh.position.set(ball.x, ball.y, ball.z);

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        [
          { name: '🔵 TEAM ALPHA', hex: '#00e5ff', val: `🏀 ${teamPts[0]}` },
          { name: '🔴 TEAM OMEGA', hex: '#ff2a54', val: `🏀 ${teamPts[1]}` }
        ]
      );

      if (elapsed >= DURATION) {
        const maxP = Math.max(4, teamPts[0], teamPts[1]);
        const scores = new Map();
        players.forEach((p) => {
          scores.set(p.pilot.id, Math.max(20, Math.min(100, Math.round((teamPts[p.teamId] / maxP) * 100))));
        });
        const winLabel = teamPts[0] === teamPts[1] ? '🏀 OVERTIME DRAW!' : teamPts[0] > teamPts[1] ? '🔵 TEAM ALPHA WINS STREETBALL!' : '🔴 TEAM OMEGA WINS STREETBALL!';
        ctrl._finishPartyMatch(scores, winLabel);
      }
    });
  },

  // ==================== 73. AEGIS & CANNON (2v2 REACTOR DEFENSE CO-OP) ====================
  COOP_SHIELD_CANNON(ctrl) {
    const DURATION = 30.0;
    const W = 20.0;
    const D = 14.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.0, z: 17.5 }, { x: 0, y: 0.8, z: -0.4 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'neon');
    ctrl._buildStadiumBackdrop(18.0, pal);

    // Glowing divider wall separating Alpha Defense Bay (left) & Omega Defense Bay (right)
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.2, D), new THREE.MeshBasicMaterial({ color: 0xffe600 }));
    wall.position.set(0, 0.6, 0);
    ctrl.scene.minigameGroup.add(wall);

    // 2 Team Reactor Cores at the south baseline!
    const cores = [-5.0, 5.0].map((cx, ti) => {
      const mesh = createGem3D(ti === 0 ? 0x00e5ff : 0xff2a54, 1.35);
      mesh.position.set(cx, 1.35, D / 2 - 1.4);
      ctrl.scene.minigameGroup.add(mesh);
      return { tid: ti, x: cx, z: D / 2 - 1.4, mesh, pts: 40, overcharge: 0 };
    });

    const defenders = ctrl.allPilots.map((p, idx) => {
      const tid = teamOf(idx);
      const isShielder = idx % 2 === 0;
      const center = tid === 0 ? -5.0 : 5.0;
      const shieldMesh = isShielder
        ? new THREE.Mesh(
            new THREE.BoxGeometry(2.8, 1.2, 0.28),
            new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x00e5ff, emissiveIntensity: 0.9, transparent: true, opacity: 0.65 })
          )
        : null;
      if (shieldMesh) ctrl.scene.minigameGroup.add(shieldMesh);
      return {
        pilot: p, idx, teamId: tid, isShielder,
        seatIdx: ctrl._humanSeatOf(p.id),
        minX: tid === 0 ? -W / 2 + 1.0 : 1.0,
        maxX: tid === 0 ? -1.0 : W / 2 - 1.0,
        x: center + (isShielder ? -1.5 : 1.5),
        z: isShielder ? 1.8 : 3.6,
        vx: 0, vz: 0, fireCd: 0,
        shieldMesh,
        shadow: ctrl._createDropShadow(0.85)
      };
    });

    const drones = [];
    const shots = [];
    let spawnTimer = 0.7;

    const spawnWave = () => {
      const relX = (Math.random() - 0.5) * 7.2;
      const isMeteor = Math.random() < 0.45;
      [0, 1].forEach((tid) => {
        const cx = tid === 0 ? -5.0 : 5.0;
        const m = new THREE.Mesh(
          new THREE.OctahedronGeometry(isMeteor ? 0.68 : 0.72, 0),
          new THREE.MeshStandardMaterial({
            color: isMeteor ? 0xff2a54 : 0xffe600,
            emissive: isMeteor ? 0xff0033 : 0xd97706,
            emissiveIntensity: 0.9
          })
        );
        m.position.set(cx + relX, 1.05, -D / 2 + 0.5);
        ctrl.scene.minigameGroup.add(m);
        drones.push({ tid, isMeteor, x: cx + relX, z: -D / 2 + 0.5, vz: isMeteor ? 5.6 : 4.2, mesh: m });
      });
    };
    spawnWave();

    showCoopBanner(ctrl, '🛡️ 2v2 CO-OP: SHIELDER BLOCKS RED METEORS TO OVERCHARGE PARTNER CANNON!', '#00ffea');

    let elapsed = 0;
    ctrl._startWith3DCountdown((dt) => {
      elapsed += dt;
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = 1.45;
        spawnWave();
      }
      cores.forEach((c) => {
        c.mesh.rotation.y += dt * 2.2;
        if (c.overcharge > 0) c.overcharge -= dt;
      });

      defenders.forEach((d) => {
        if (d.fireCd > 0) d.fireCd -= dt;
        const teamCore = cores[d.teamId];
        let dx = 0, dz = 0, wantFire = false;
        if (d.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(d.pilot.id, d.seatIdx, d);
          dx = v.dx; dz = v.dz; wantFire = ctrl._consumeDash(d.pilot.id);
        } else {
          const tgt = drones
            .filter((dr) => dr.tid === d.teamId && (d.isShielder ? dr.isMeteor : !dr.isMeteor))
            .sort((a, b) => b.z - a.z)[0] || drones.find((dr) => dr.tid === d.teamId);
          if (tgt) {
            dx = Math.sign(tgt.x - d.x) * (Math.abs(tgt.x - d.x) > 0.4 ? 1 : 0);
            if (!d.isShielder && Math.abs(tgt.x - d.x) < 1.2 && d.fireCd <= 0) wantFire = true;
          }
        }

        d.x = Math.max(d.minX, Math.min(d.maxX, d.x + dx * 11.5 * dt));
        d.z = Math.max(-1.0, Math.min(D / 2 - 2.0, d.z + dz * 8.0 * dt));
        if (d.shieldMesh) d.shieldMesh.position.set(d.x, 1.0, d.z - 1.15);

        if (!d.isShielder && wantFire && d.fireCd <= 0) {
          d.fireCd = teamCore.overcharge > 0 ? 0.22 : 0.48;
          sfx.boost();
          const m = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 8, 8),
            new THREE.MeshBasicMaterial({ color: teamCore.overcharge > 0 ? 0xffe600 : 0x00ffea })
          );
          m.position.set(d.x, 1.05, d.z - 1.0);
          ctrl.scene.minigameGroup.add(m);
          shots.push({ tid: d.teamId, x: d.x, z: d.z - 1.0, vz: -18.5, mesh: m });
        }

        ctrl._syncMech3D(d, dt, 0.2);
        const pv = ctrl.scene.playerVisuals[d.pilot.id];
        if (pv) pv.group.rotation.y = Math.PI;
        ctrl._syncDropShadow(d.shadow, d.x, d.z, 0);
      });

      // Move blaster shots
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i];
        s.z += s.vz * dt;
        s.mesh.position.set(s.x, 1.05, s.z);
        let dead = s.z < -D / 2 - 1;
        if (!dead) {
          for (let j = drones.length - 1; j >= 0; j--) {
            const dr = drones[j];
            if (dr.tid !== s.tid) continue;
            if (Math.hypot(dr.x - s.x, dr.z - s.z) < 1.15) {
              cores[dr.tid].pts += dr.isMeteor ? 8 : 14;
              sfx.coin();
              ctrl.scene.spawn3DBurst({ x: dr.x, y: 1.0, z: dr.z }, 0xffe600, 14);
              ctrl._spawnPopup(dr.x, 2.2, dr.z, dr.isMeteor ? '💥 +8' : '⭐ +14!', '#ffe600');
              ctrl.scene.minigameGroup.remove(dr.mesh);
              drones.splice(j, 1);
              dead = true;
              break;
            }
          }
        }
        if (dead) {
          ctrl.scene.minigameGroup.remove(s.mesh);
          shots.splice(i, 1);
        }
      }

      // Move enemy drones & check Shield Deflections or Core Hits!
      for (let i = drones.length - 1; i >= 0; i--) {
        const dr = drones[i];
        dr.z += dr.vz * dt;
        dr.mesh.position.set(dr.x, 1.05, dr.z);
        dr.mesh.rotation.y += dt * 3.5;

        const shielder = defenders.find((d) => d.teamId === dr.tid && d.isShielder);
        if (shielder && Math.abs(dr.x - shielder.x) < 1.75 && Math.abs(dr.z - (shielder.z - 1.15)) < 1.15) {
          cores[dr.tid].pts += 12;
          cores[dr.tid].overcharge = 3.2;
          sfx.shieldBlock();
          ctrl.scene.spawn3DBurst({ x: dr.x, y: 1.1, z: dr.z }, 0x38bdf8, 18);
          ctrl._spawnPopup(shielder.x, 2.5, shielder.z, '🛡️ OVERCHARGE!', '#38bdf8');
          ctrl.scene.minigameGroup.remove(dr.mesh);
          drones.splice(i, 1);
          continue;
        }
        if (dr.z >= D / 2 - 1.1) {
          cores[dr.tid].pts = Math.max(0, cores[dr.tid].pts - 10);
          sfx.laserHit();
          ctrl.scene.triggerShake(0.3, 0.16);
          ctrl.scene.spawn3DBurst({ x: cores[dr.tid].x, y: 1.2, z: cores[dr.tid].z }, 0xff2a54, 18);
          ctrl._spawnPopup(cores[dr.tid].x, 2.5, cores[dr.tid].z, '💥 -10 CORE!', '#ff2a54');
          ctrl.scene.minigameGroup.remove(dr.mesh);
          drones.splice(i, 1);
        }
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        [
          { name: '🔵 TEAM ALPHA', hex: '#00e5ff', val: `🛡️ ${cores[0].pts}` },
          { name: '🔴 TEAM OMEGA', hex: '#ff2a54', val: `🛡️ ${cores[1].pts}` }
        ]
      );

      if (elapsed >= DURATION) {
        const maxP = Math.max(20, cores[0].pts, cores[1].pts);
        const scores = new Map();
        defenders.forEach((d) => {
          scores.set(d.pilot.id, Math.max(15, Math.min(100, Math.round((cores[d.teamId].pts / maxP) * 100))));
        });
        const winLabel = cores[0].pts >= cores[1].pts ? '🔵 TEAM ALPHA DEFENDED THE REACTOR!' : '🔴 TEAM OMEGA DEFENDED THE REACTOR!';
        ctrl._finishPartyMatch(scores, `🛡️ ${winLabel}`);
      }
    });
  }
};
