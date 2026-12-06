// Chaos Verse — Full-Screen 3D WebGL Party Mini-Games (Group K: 80-Game Milestone Pack, Games 76–80)
// 76. VOLLEY_SMASH      — 🏐 Neon Beach Volley (Sports / 2v2-aware): Spike the glowing 3D beach ball across the net!
// 77. MUSICAL_ORBIT     — 🎵 Musical Pods (Survival Elimination): Orbit while music plays, dash into open glowing pods when beat drops!
// 78. NEON_SKEEBALL     — 🎳 Arcade Skeeball (Sports Precision): Launch skeeballs up the 3D neon ramp into +10/+25/+50/+100 rings!
// 79. LASER_TAG_ARENA   — 🔫 Neon Laser Tag (Battle Arena): Ricochet glowing laser bolts around cyber cover blocks to tag rivals!
// 80. MINECART_EXPRESS  — ⛏️ Minecart Coaster (Race / Reflex): Ride 3 parallel crystal rails, switch tracks & hop barriers while scooping gems!

import * as THREE from 'three';
import { sfx } from './audio.js';
import { createGem3D } from './minigameModels.js';

export const GAMES_GROUP_K = {
  // ==================== 76. NEON BEACH VOLLEY (Mario Party × LEGO Party Volleyball!) ====================
  VOLLEY_SMASH(ctrl) {
    const DURATION = 32.0;
    const W = 22.0;
    const D = 12.6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 15.2, z: 17.5 }, { x: 0, y: 1.6, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(19.5, pal);

    // Sun-drenched Neon Beach Sand Court!
    const sand = new THREE.Mesh(
      new THREE.BoxGeometry(W + 1.2, 0.8, D + 1.2),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.72 })
    );
    sand.position.y = -0.4;
    sand.receiveShadow = true;
    ctrl.scene.minigameGroup.add(sand);

    // Left (Cyan Team) & Right (Crimson Team) court halves + crisp white boundary lines
    const leftFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(W / 2 - 0.25, D - 0.4),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45, transparent: true, opacity: 0.22 })
    );
    leftFloor.rotation.x = -Math.PI / 2;
    leftFloor.position.set(-W / 4, 0.02, 0);
    const rightFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(W / 2 - 0.25, D - 0.4),
      new THREE.MeshStandardMaterial({ color: 0xff2a54, roughness: 0.45, transparent: true, opacity: 0.22 })
    );
    rightFloor.rotation.x = -Math.PI / 2;
    rightFloor.position.set(W / 4, 0.02, 0);
    ctrl.scene.minigameGroup.add(leftFloor, rightFloor);

    // Glowing Center Volleyball Net (low enough for clear sightlines, tall enough for dramatic spikes!)
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.6, roughness: 0.25 });
    for (const pz of [-D / 2, D / 2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.8, 10), postMat);
      post.position.set(0, 1.9, pz);
      ctrl.scene.minigameGroup.add(post);
    }
    const netMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(D, 2.2, 12, 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    netMesh.rotation.y = Math.PI / 2;
    netMesh.position.set(0, 2.4, 0);
    const topTape = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22, D + 0.1),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.2 })
    );
    topTape.position.set(0, 3.55, 0);
    ctrl.scene.minigameGroup.add(netMesh, topTape);

    // Giant Glowing 3D Volleyball + Ground Landing Ring Shadow!
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 20, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xfffbeb, emissive: 0xffe600, emissiveIntensity: 0.65, roughness: 0.2, clearcoat: 0.9 })
    );
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.07, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xff2a54 })
    );
    ballMesh.add(stripe);
    const dropRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.05, 22),
      new THREE.MeshBasicMaterial({ color: 0xffe600, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    dropRing.rotation.x = -Math.PI / 2;
    dropRing.position.y = 0.05;
    ctrl.scene.minigameGroup.add(ballMesh, dropRing);

    const ball = { x: -4.2, y: 5.5, z: 0, vx: 3.6, vy: 2.0, vz: 0, lastHitId: null, servePause: 0.4 };
    const serveBall = (toRight) => {
      ball.x = toRight ? -4.2 : 4.2;
      ball.y = 6.2;
      ball.z = (Math.random() - 0.5) * 4.2;
      ball.vx = toRight ? 4.4 : -4.4;
      ball.vy = 2.6;
      ball.vz = (Math.random() - 0.5) * 2.2;
      ball.lastHitId = null;
      ball.servePause = 0.35;
    };

    const players = ctrl.allPilots.map((p, i) => {
      const side = i < 2 ? -1 : 1; // 0,1 = Left Court, 2,3 = Right Court
      const sx = side * 5.2;
      const sz = (i % 2 === 0 ? -1 : 1) * 2.6;
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        side,
        x: sx,
        z: sz,
        vx: 0,
        vz: 0,
        jumpH: 0,
        jumpVy: 0,
        hitCd: 0,
        pts: 0,
        shadow: ctrl._createDropShadow(0.95)
      };
    });
    const sideScore = { left: 0, right: 0 };

    let elapsed = 0;
    const syncStart = () => {
      players.forEach((pl) => {
        ctrl._syncMech3D(pl, 0.016, 0.2);
        ctrl._syncDropShadow(pl.shadow, pl.x, pl.z, 0);
      });
      ballMesh.position.set(ball.x, ball.y, ball.z);
      dropRing.position.set(ball.x, 0.05, ball.z);
      ctrl._updateLiveHUD(DURATION, players.map((pl) => ({ name: pl.pilot.name, hex: pl.pilot.hex, val: '🏐 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      players.forEach((pl, idx) => {
        if (pl.hitCd > 0) pl.hitCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantJump = false;
        if (pl.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(pl.pilot.id, pl.seatIdx, pl);
          dx = v.dx;
          dz = v.dz;
          wantJump = ctrl._consumeDash(pl.pilot.id);
        } else {
          const ballOnMySide = (pl.side < 0 && ball.x < 0.8) || (pl.side > 0 && ball.x > -0.8);
          const homeX = pl.side * 5.2;
          const homeZ = (idx % 2 === 0 ? -2.4 : 2.4);
          const tx = ballOnMySide ? Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, ball.x)) : homeX;
          const tz = ballOnMySide ? ball.z : homeZ;
          const ox = tx - pl.x, oz = tz - pl.z;
          const d = Math.hypot(ox, oz);
          if (d > 0.35) { dx = ox / d; dz = oz / d; }
          if (ballOnMySide && d < 2.2 && ball.y > 1.6 && ball.y < 5.0 && pl.jumpH <= 0.05) wantJump = true;
        }

        if (wantJump && pl.jumpH <= 0.05) {
          pl.jumpVy = 11.8;
          sfx.hop();
        }
        if (pl.jumpH > 0 || pl.jumpVy > 0) {
          pl.jumpVy -= 28 * dt;
          pl.jumpH = Math.max(0, pl.jumpH + pl.jumpVy * dt);
          if (pl.jumpH === 0) pl.jumpVy = 0;
        }

        pl.vx += dx * 36 * dt;
        pl.vz += dz * 36 * dt;
        pl.vx *= Math.pow(0.08, dt);
        pl.vz *= Math.pow(0.08, dt);
        const minX = pl.side < 0 ? -W / 2 + 0.9 : 1.05;
        const maxX = pl.side < 0 ? -1.05 : W / 2 - 0.9;
        pl.x = Math.max(minX, Math.min(maxX, pl.x + pl.vx * dt));
        pl.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, pl.z + pl.vz * dt));

        // Spike / Bump Volleyball!
        const horizD = Math.hypot(ball.x - pl.x, ball.z - pl.z);
        const vertD = Math.abs(ball.y - (1.25 + pl.jumpH));
        if (pl.hitCd <= 0 && horizD < 1.95 && vertD < 1.95) {
          pl.hitCd = 0.24;
          const isSpike = pl.jumpH > 0.45;
          const targetX = -pl.side * (5.5 + Math.random() * 3.0);
          const targetZ = (pl.z * 0.45) + (Math.random() - 0.5) * 4.5;
          const dxBall = targetX - ball.x;
          const dzBall = targetZ - ball.z;
          const dist = Math.max(2.0, Math.hypot(dxBall, dzBall));
          const horizSpd = isSpike ? 13.5 : 9.6;
          ball.vx = (dxBall / dist) * horizSpd;
          ball.vz = (dzBall / dist) * horizSpd;
          ball.vy = isSpike ? 8.8 : 10.6;
          ball.lastHitId = pl.pilot.id;
          pl.pts += isSpike ? 6 : 3;
          sfx.pongHit();
          ctrl.scene.spawn3DBurst({ x: ball.x, y: ball.y, z: ball.z }, pl.pilot.color, isSpike ? 16 : 9);
          if (isSpike) ctrl._spawnPopup(pl.x, 3.0, pl.z, '💥 SPIKE!', pl.pilot.hex);
        }

        ctrl._syncMech3D(pl, dt, 0.2 + pl.jumpH);
        ctrl._syncDropShadow(pl.shadow, pl.x, pl.z, pl.jumpH);
      });

      if (ball.servePause > 0) {
        ball.servePause -= dt;
      } else {
        ball.vy -= 14.5 * dt;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.z += ball.vz * dt;

        // Ceiling & side-wall clamps (never flies away!)
        if (ball.y > 9.5) { ball.y = 9.5; ball.vy = -Math.abs(ball.vy) * 0.55; }
        if (Math.abs(ball.x) > W / 2 - 0.85) { ball.x = Math.sign(ball.x) * (W / 2 - 0.85); ball.vx *= -0.78; }
        if (Math.abs(ball.z) > D / 2 - 0.85) { ball.z = Math.sign(ball.z) * (D / 2 - 0.85); ball.vz *= -0.78; }
        // Net collision
        if (Math.abs(ball.x) < 0.95 && ball.y < 3.7) {
          ball.x = Math.sign(ball.x || 1) * 0.98;
          ball.vx = Math.sign(ball.x) * Math.max(3.2, Math.abs(ball.vx) * 0.65);
          ball.vy = Math.max(ball.vy, 3.5);
          sfx.diceTick();
        }

        // Ground bounce = Point for opposing court!
        if (ball.y <= 0.92) {
          const rightScored = ball.x < 0;
          if (rightScored) sideScore.right += 1;
          else sideScore.left += 1;
          players.forEach((pl) => {
            const onScoringSide = rightScored ? pl.side > 0 : pl.side < 0;
            if (onScoringSide) pl.pts += 20;
            if (pl.pilot.id === ball.lastHitId && onScoringSide) pl.pts += 8;
          });
          sfx.star();
          ctrl.scene.triggerShake(0.32, 0.18);
          ctrl.scene.spawn3DBurst({ x: ball.x, y: 0.9, z: ball.z }, 0xffe600, 26);
          ctrl._spawnPopup(ball.x, 2.8, ball.z, rightScored ? '🔴 POINT RIGHT!' : '🔵 POINT LEFT!', rightScored ? '#ff2a54' : '#00e5ff');
          serveBall(!rightScored);
        }
      }

      ballMesh.position.set(ball.x, ball.y, ball.z);
      ballMesh.rotation.x += ball.vz * dt * 1.4;
      ballMesh.rotation.z -= ball.vx * dt * 1.4;
      dropRing.position.set(ball.x, 0.05, ball.z);
      const ringScale = Math.max(0.55, 1.3 - ball.y * 0.08);
      dropRing.scale.setScalar(ringScale);

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        players.map((pl) => ({ name: pl.pilot.name, hex: pl.pilot.hex, val: `🏐 ${pl.pts}` }))
      );

      if (elapsed >= DURATION) {
        const maxP = Math.max(20, ...players.map((pl) => pl.pts));
        const scores = new Map();
        players.forEach((pl) => scores.set(pl.pilot.id, Math.max(15, Math.min(100, Math.round((pl.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, `🏐 VOLLEY COMPLETE! (${sideScore.left} – ${sideScore.right})`);
      }
    }, syncStart);
  },

  // ==================== 77. MUSICAL PODS (Mario Party Musical Chairs Elimination!) ====================
  MUSICAL_ORBIT(ctrl) {
    const DURATION = 30.0;
    const ARENA_R = 10.6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 16.5 }, { x: 0, y: 0.6, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(19.5, pal);

    // Neon Disco Dance Floor!
    const discFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R, ARENA_R + 0.5, 0.7, 36),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.35, metalness: 0.45 })
    );
    discFloor.position.y = -0.35;
    discFloor.receiveShadow = true;
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(ARENA_R - 0.3, 0.16, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.08;
    const orbitGuide = new THREE.Mesh(
      new THREE.RingGeometry(6.4, 8.6, 36),
      new THREE.MeshBasicMaterial({ color: 0xbd00ff, side: THREE.DoubleSide, transparent: true, opacity: 0.22 })
    );
    orbitGuide.rotation.x = -Math.PI / 2;
    orbitGuide.position.y = 0.04;
    ctrl.scene.minigameGroup.add(discFloor, outerRing, orbitGuide);

    const dancers = ctrl.allPilots.map((p, i) => {
      const a = (i / 4) * Math.PI * 2;
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 7.6,
        z: Math.sin(a) * 7.6,
        vx: 0,
        vz: 0,
        dashCd: 0,
        alive: true,
        claimedPod: null,
        score: 25,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    // Reusable Escape Pods (N - 1 active per round)
    let pods = [];
    const clearPods = () => {
      pods.forEach((pd) => {
        ctrl.scene.minigameGroup.remove(pd.mesh);
        pd.mesh.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
      });
      pods = [];
    };
    const spawnPods = (count) => {
      clearPods();
      for (let i = 0; i < count; i++) {
        const grp = new THREE.Group();
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(1.32, 1.45, 0.22, 18),
          new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 0.9 })
        );
        base.position.y = 0.11;
        const holo = new THREE.Mesh(
          new THREE.CylinderGeometry(1.22, 1.22, 2.2, 18, 1, true),
          new THREE.MeshBasicMaterial({ color: 0x00ff9d, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        holo.position.y = 1.2;
        grp.add(base, holo);
        const ang = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.6;
        const rad = 3.8 + (i % 2) * 1.4;
        const px = Math.cos(ang) * rad;
        const pz = Math.sin(ang) * rad;
        grp.position.set(px, 0, pz);
        ctrl.scene.minigameGroup.add(grp);
        pods.push({ x: px, z: pz, ang, rad, owner: null, mesh: grp, baseMat: base.material, holoMat: holo.material });
      }
    };

    let roundNum = 1;
    let phase = 'MUSIC'; // 'MUSIC' | 'CLAIM' | 'RESOLVE'
    let phaseTimer = 4.2;
    let beatTick = 0;
    let elapsed = 0;
    spawnPods(3);

    const setSignal = (txt, col) => {
      if (ctrl.dom?.feedback) {
        ctrl.dom.feedback.textContent = txt;
        ctrl.dom.feedback.style.color = col;
      }
    };

    const syncStart = () => {
      dancers.forEach((d) => {
        ctrl._syncMech3D(d, 0.016, 0.2);
        ctrl._syncDropShadow(d.shadow, d.x, d.z, 0);
      });
      setSignal('🎵 MUSIC PLAYING — ORBIT THE FLOOR!', '#00e5ff');
      ctrl._updateLiveHUD(DURATION, dancers.map((d) => ({ name: d.pilot.name, hex: d.pilot.hex, val: '🎵 IN' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      phaseTimer -= dt;

      if (phase === 'MUSIC') {
        beatTick += dt;
        if (beatTick >= 0.45) {
          beatTick = 0;
          outerRing.material.color.setHex(Math.floor(elapsed * 2) % 2 === 0 ? 0x00e5ff : 0xff00c8);
        }
        pods.forEach((pd) => {
          pd.ang += dt * (0.95 + roundNum * 0.22);
          pd.x = Math.cos(pd.ang) * pd.rad;
          pd.z = Math.sin(pd.ang) * pd.rad;
          pd.mesh.position.set(pd.x, 0, pd.z);
          pd.mesh.visible = false;
        });
        if (phaseTimer <= 0) {
          phase = 'CLAIM';
          phaseTimer = 3.8;
          pods.forEach((pd) => {
            pd.owner = null;
            pd.mesh.visible = true;
            pd.baseMat.color.setHex(0x00ff9d);
            pd.baseMat.emissive.setHex(0x00ff9d);
            pd.holoMat.color.setHex(0x00ff9d);
          });
          dancers.forEach((d) => (d.claimedPod = null));
          outerRing.material.color.setHex(0xffe600);
          sfx.quickDrawGo();
          ctrl.scene.triggerShake(0.26, 0.16);
          setSignal('🚨 BEAT DROPPED — CLAIM A GLOWING POD NOW!', '#ffe600');
        }
      } else if (phase === 'CLAIM') {
        const aliveList = dancers.filter((d) => d.alive);
        const allPodsTaken = pods.every((pd) => pd.owner !== null);
        if (phaseTimer <= 0 || allPodsTaken) {
          phase = 'RESOLVE';
          phaseTimer = 1.3;
          aliveList.forEach((d) => {
            if (!d.claimedPod) {
              d.alive = false;
              d.score = Math.min(85, 22 + roundNum * 20);
              sfx.laserHit();
              ctrl.scene.spawn3DBurst({ x: d.x, y: 1.0, z: d.z }, 0xff2a54, 24);
              ctrl._spawnPopup(d.x, 2.5, d.z, '💥 ELIMINATED!', '#ff2a54');
            }
          });
          setSignal('⚡ ROUND COMPLETE!', '#ff2a54');
        }
      } else if (phase === 'RESOLVE') {
        if (phaseTimer <= 0) {
          const survivors = dancers.filter((d) => d.alive);
          if (survivors.length <= 1 || elapsed >= DURATION - 1.5) {
            const scores = new Map();
            dancers.forEach((d) => scores.set(d.pilot.id, d.alive ? 100 : d.score));
            ctrl._finishPartyMatch(scores, '🎵 MUSICAL PODS CHAMPION CROWNED!');
            return;
          }
          roundNum += 1;
          phase = 'MUSIC';
          phaseTimer = 3.2 + Math.random() * 1.8;
          dancers.forEach((d) => (d.claimedPod = null));
          spawnPods(Math.max(1, survivors.length - 1));
          setSignal(`🎵 ROUND ${roundNum} — ORBIT THE FLOOR!`, '#00e5ff');
        }
      }

      dancers.forEach((d) => {
        if (!d.alive) {
          d.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[d.pilot.id];
          if (pv) pv.group.position.y = -6;
          return;
        }
        if (d.dashCd > 0) d.dashCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantDash = false;

        if (d.claimedPod && phase === 'CLAIM') {
          d.x += (d.claimedPod.x - d.x) * Math.min(1, dt * 10);
          d.z += (d.claimedPod.z - d.z) * Math.min(1, dt * 10);
        } else {
          if (d.seatIdx !== -1) {
            const v = ctrl._readHumanVector3D(d.pilot.id, d.seatIdx, d);
            dx = v.dx;
            dz = v.dz;
            wantDash = ctrl._consumeDash(d.pilot.id);
          } else {
            if (phase === 'CLAIM') {
              let best = null;
              let bestD = Infinity;
              pods.forEach((pd) => {
                if (pd.owner) return;
                const dist = Math.hypot(pd.x - d.x, pd.z - d.z);
                if (dist < bestD) { bestD = dist; best = pd; }
              });
              if (best && bestD > 0.1) {
                dx = (best.x - d.x) / bestD;
                dz = (best.z - d.z) / bestD;
                if (bestD > 3.2 && d.dashCd <= 0) wantDash = true;
              }
            } else {
              // Orbit outer dance ring during music!
              const curA = Math.atan2(d.z, d.x) + 0.55;
              const tx = Math.cos(curA) * 7.6;
              const tz = Math.sin(curA) * 7.6;
              const ox = tx - d.x, oz = tz - d.z;
              const l = Math.max(0.1, Math.hypot(ox, oz));
              dx = ox / l; dz = oz / l;
            }
          }

          if (wantDash && d.dashCd <= 0) {
            d.dashCd = 1.1;
            const l = Math.max(0.1, Math.hypot(dx, dz));
            d.vx += (dx / l) * 17;
            d.vz += (dz / l) * 17;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: d.x, y: 0.12, z: d.z }, d.pilot.hex);
          }
          d.vx += dx * 34 * dt;
          d.vz += dz * 34 * dt;
          d.vx *= Math.pow(0.08, dt);
          d.vz *= Math.pow(0.08, dt);
          d.x += d.vx * dt;
          d.z += d.vz * dt;
          const r = Math.hypot(d.x, d.z);
          if (r > ARENA_R - 0.95) {
            d.x = (d.x / r) * (ARENA_R - 0.95);
            d.z = (d.z / r) * (ARENA_R - 0.95);
          }

          // Claim an open pod!
          if (phase === 'CLAIM' && !d.claimedPod) {
            for (const pd of pods) {
              if (!pd.owner && Math.hypot(d.x - pd.x, d.z - pd.z) < 1.5) {
                pd.owner = d;
                d.claimedPod = pd;
                pd.baseMat.color.setHex(d.pilot.color);
                pd.baseMat.emissive.setHex(d.pilot.color);
                pd.holoMat.color.setHex(d.pilot.color);
                sfx.coin();
                ctrl.scene.spawn3DBurst({ x: pd.x, y: 1.0, z: pd.z }, d.pilot.color, 16);
                ctrl._spawnPopup(pd.x, 2.5, pd.z, '✅ SAFE!', d.pilot.hex);
                break;
              }
            }
          }
        }

        ctrl._syncMech3D(d, dt, 0.2);
        ctrl._syncDropShadow(d.shadow, d.x, d.z, 0);
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        dancers.map((d) => ({
          name: d.pilot.name,
          hex: d.pilot.hex,
          val: d.alive ? (d.claimedPod ? '✅ SAFE' : '🎵 IN') : 'OUT!',
          out: !d.alive
        }))
      );

      if (elapsed >= DURATION) {
        const scores = new Map();
        dancers.forEach((d) => scores.set(d.pilot.id, d.alive ? 100 : d.score));
        ctrl._finishPartyMatch(scores, '🎵 MUSICAL PODS COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 78. ARCADE NEON SKEEBALL (Classic Arcade Ramp Skill!) ====================
  NEON_SKEEBALL(ctrl) {
    const DURATION = 24.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 15.5, z: 18.0 }, { x: 0, y: 2.0, z: -2.0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(20.0, pal);

    // 4 Side-by-Side Glowing Skeeball Lanes!
    const laneXs = [-6.6, -2.2, 2.2, 6.6];
    const sharedBallGeo = new THREE.SphereGeometry(0.42, 12, 10);

    const rollers = ctrl.allPilots.map((p, i) => {
      const lx = laneXs[i];
      // Ramp deck + raised target board at z = -6.5
      const laneMesh = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.5, 16.0),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 })
      );
      laneMesh.position.set(lx, -0.25, 1.0);
      const railL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 16.0), new THREE.MeshBasicMaterial({ color: p.color }));
      railL.position.set(lx - 1.75, 0.2, 1.0);
      const railR = railL.clone();
      railR.position.x = lx + 1.75;

      // Tilted Target Board with glowing concentric score rings!
      const board = new THREE.Group();
      board.position.set(lx, 2.4, -7.2);
      board.rotation.x = 0.42;
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 5.2, 0.35),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 })
      );
      board.add(back);
      const rings = [
        { y: -1.1, r: 1.1, col: 0x00e5ff, pts: 10 },
        { y: 0.25, r: 0.78, col: 0x00ff9d, pts: 25 },
        { y: 1.45, r: 0.55, col: 0xffe600, pts: 50 }
      ];
      rings.forEach((rg) => {
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(rg.r, 0.09, 8, 22),
          new THREE.MeshBasicMaterial({ color: rg.col })
        );
        torus.position.set(0, rg.y, 0.22);
        board.add(torus);
      });
      // Top corner +100 Jackpot Pockets!
      for (const jx of [-1.15, 1.15]) {
        const jRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.38, 0.08, 8, 18),
          new THREE.MeshBasicMaterial({ color: 0xff00c8 })
        );
        jRing.position.set(jx, 1.9, 0.22);
        board.add(jRing);
      }

      const aim = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.08, 3.0),
        new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.8 })
      );
      aim.position.set(lx, 0.08, 6.0);
      ctrl.scene.minigameGroup.add(laneMesh, railL, railR, board, aim);

      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(lx, 0.25, 8.6);
        pv.group.rotation.set(0, Math.PI, 0);
      }

      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        laneX: lx,
        offsetX: 0,
        powerOsc: i * 1.3,
        rollCd: 0.35,
        pts: 0,
        aim
      };
    });

    const balls = [];
    const launchBall = (r, powerNorm) => {
      r.rollCd = 0.62;
      const m = new THREE.Mesh(
        sharedBallGeo,
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: r.pilot.color, emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.15 })
      );
      const sx = r.laneX + r.offsetX;
      m.position.set(sx, 0.42, 7.4);
      ctrl.scene.minigameGroup.add(m);
      const speedZ = 14.5 + powerNorm * 7.5;
      balls.push({ owner: r, x: sx, y: 0.42, z: 7.4, vy: 0, vz: -speedZ, launched: false, mesh: m });
      sfx.click();
    };

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, rollers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '🎳 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      rollers.forEach((r) => {
        if (r.rollCd > 0) r.rollCd -= dt;
        r.powerOsc += dt * 3.2;
        let moveX = 0;
        let wantRoll = false;
        let powerNorm = 0.5 + Math.sin(r.powerOsc) * 0.5;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, { x: r.laneX + r.offsetX, z: 8.6 });
          moveX = v.dx;
          powerNorm = Math.max(0.15, Math.min(1.0, 0.62 + (-v.dz) * 0.38));
          wantRoll = ctrl._consumeDash(r.pilot.id);
        } else {
          const targetOff = Math.sin(elapsed * 1.4 + r.pilot.id * 2.1) * 1.15;
          moveX = Math.sign(targetOff - r.offsetX) * 0.8;
          if (r.rollCd <= 0 && Math.random() < 0.09) {
            wantRoll = true;
            powerNorm = 0.45 + Math.random() * 0.52;
          }
        }

        r.offsetX = Math.max(-1.25, Math.min(1.25, r.offsetX + moveX * 5.2 * dt));
        r.aim.position.set(r.laneX + r.offsetX, 0.08, 5.8);
        r.aim.scale.z = 0.7 + powerNorm * 0.7;
        const pv = ctrl.scene.playerVisuals[r.pilot.id];
        if (pv) pv.group.position.set(r.laneX + r.offsetX, 0.25, 8.6);
        if (wantRoll && r.rollCd <= 0) launchBall(r, powerNorm);
      });

      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        b.z += b.vz * dt;
        if (!b.launched && b.z <= -1.5) {
          b.launched = true;
          b.vy = 6.5 + Math.max(0, (-b.vz - 14.5)) * 0.82;
        }
        if (b.launched) {
          b.vy -= 18.0 * dt;
          b.y = Math.max(0.42, b.y + b.vy * dt);
        }
        b.mesh.position.set(b.x, b.y, b.z);
        b.mesh.rotation.x -= dt * 18;

        if (b.z <= -6.7) {
          const localX = b.x - b.owner.laneX;
          let pts = 10;
          let label = '+10';
          let col = '#00e5ff';
          if (b.y >= 3.55 && Math.abs(Math.abs(localX) - 1.15) < 0.55) {
            pts = 100; label = '💎 +100 JACKPOT!'; col = '#ff00c8';
            sfx.star();
          } else if (b.y >= 3.2 && Math.abs(localX) < 0.75) {
            pts = 50; label = '⭐ +50!'; col = '#ffe600';
            sfx.bonus();
          } else if (b.y >= 2.1 && Math.abs(localX) < 1.05) {
            pts = 25; label = '+25!'; col = '#00ff9d';
            sfx.coin();
          } else {
            sfx.pongHit();
          }
          b.owner.pts += pts;
          ctrl.scene.spawn3DBurst({ x: b.x, y: Math.min(4.8, b.y), z: -6.8 }, new THREE.Color(col).getHex(), pts >= 50 ? 22 : 10);
          ctrl._spawnPopup(b.owner.laneX, Math.min(5.2, b.y + 1.0), -6.5, label, col);
          ctrl.scene.minigameGroup.remove(b.mesh);
          b.mesh.material?.dispose?.();
          balls.splice(i, 1);
        }
      }

      ctrl._updateLiveHUD(DURATION - elapsed, rollers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `🎳 ${r.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(30, ...rollers.map((r) => r.pts));
        const scores = new Map();
        rollers.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🎳 NEON SKEEBALL COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 79. NEON LASER TAG ARENA (Pummel Party Ricochet Blaster!) ====================
  LASER_TAG_ARENA(ctrl) {
    const DURATION = 28.0;
    const W = 21.0;
    const D = 15.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 19.5, z: 16.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(20.5, pal);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(W, 0.7, D),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.45 })
    );
    floor.position.y = -0.35;
    floor.receiveShadow = true;
    ctrl.scene.minigameGroup.add(floor);

    // Glowing Outer Arena Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00e5ff, emissiveIntensity: 0.55 });
    const wTop = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 0.7, 0.35), wallMat);
    wTop.position.set(0, 0.35, -D / 2);
    const wBot = wTop.clone(); wBot.position.z = D / 2;
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.7, D + 0.4), wallMat);
    wL.position.set(-W / 2, 0.35, 0);
    const wR = wL.clone(); wR.position.x = W / 2;
    ctrl.scene.minigameGroup.add(wTop, wBot, wL, wR);

    // 4 Low Tactical Cover Blocks (low height = 1.2 so camera sightlines stay 100% clear!)
    const covers = [
      { x: -4.6, z: -2.8, w: 2.6, d: 1.5 },
      { x: 4.6, z: -2.8, w: 2.6, d: 1.5 },
      { x: -4.6, z: 2.8, w: 2.6, d: 1.5 },
      { x: 4.6, z: 2.8, w: 2.6, d: 1.5 }
    ];
    covers.forEach((c) => {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(c.w, 1.15, c.d),
        new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0xbd00ff, emissiveIntensity: 0.35, roughness: 0.3 })
      );
      box.position.set(c.x, 0.58, c.z);
      ctrl.scene.minigameGroup.add(box);
    });

    const spawns = [
      { x: -8.0, z: -5.2 },
      { x: 8.0, z: -5.2 },
      { x: -8.0, z: 5.2 },
      { x: 8.0, z: 5.2 }
    ];
    const agents = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: spawns[i].x,
      z: spawns[i].z,
      vx: 0,
      vz: 0,
      faceX: i % 2 === 0 ? 1 : -1,
      faceZ: 0,
      fireCd: 0.3,
      invuln: 0,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    const boltGeo = new THREE.CapsuleGeometry(0.16, 0.72, 6, 8);
    const bolts = [];
    const fireBolt = (a) => {
      a.fireCd = 0.42;
      const m = new THREE.Mesh(
        boltGeo,
        new THREE.MeshBasicMaterial({ color: a.pilot.color })
      );
      m.rotation.x = Math.PI / 2;
      m.rotation.z = -Math.atan2(a.faceX, a.faceZ);
      const bx = a.x + a.faceX * 1.05;
      const bz = a.z + a.faceZ * 1.05;
      m.position.set(bx, 1.0, bz);
      ctrl.scene.minigameGroup.add(m);
      bolts.push({ owner: a, x: bx, z: bz, vx: a.faceX * 22.5, vz: a.faceZ * 22.5, bounces: 1, life: 1.7, mesh: m });
      sfx.click();
    };

    let elapsed = 0;
    const syncStart = () => {
      agents.forEach((a) => {
        ctrl._syncMech3D(a, 0.016, 0.2);
        ctrl._syncDropShadow(a.shadow, a.x, a.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, agents.map((a) => ({ name: a.pilot.name, hex: a.pilot.hex, val: '🔫 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      agents.forEach((a) => {
        if (a.fireCd > 0) a.fireCd -= dt;
        if (a.invuln > 0) a.invuln -= dt;
        let dx = 0;
        let dz = 0;
        let wantFire = false;

        if (a.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(a.pilot.id, a.seatIdx, a);
          dx = v.dx;
          dz = v.dz;
          wantFire = ctrl._consumeDash(a.pilot.id);
        } else {
          // Smart Laser Tag bot: strafe around nearest enemy & fire when lined up!
          let target = null;
          let bestD = Infinity;
          agents.forEach((o) => {
            if (o === a || ctrl.areTeammates(a.pilot, o.pilot)) return;
            const d = Math.hypot(o.x - a.x, o.z - a.z);
            if (d < bestD) { bestD = d; target = o; }
          });
          if (target && bestD > 0.1) {
            const nx = (target.x - a.x) / bestD;
            const nz = (target.z - a.z) / bestD;
            a.faceX = nx;
            a.faceZ = nz;
            const strafe = Math.sin(elapsed * 1.9 + a.pilot.id * 2) > 0 ? 1 : -1;
            dx = nx * (bestD > 6.5 ? 0.65 : -0.25) - nz * strafe * 0.6;
            dz = nz * (bestD > 6.5 ? 0.65 : -0.25) + nx * strafe * 0.6;
            if (a.fireCd <= 0 && bestD < 14.5 && Math.random() < 0.08) wantFire = true;
          }
        }

        const mvL = Math.hypot(dx, dz);
        if (a.seatIdx !== -1 && mvL > 0.15) {
          a.faceX = dx / mvL;
          a.faceZ = dz / mvL;
        }
        a.vx += dx * 34 * dt;
        a.vz += dz * 34 * dt;
        a.vx *= Math.pow(0.08, dt);
        a.vz *= Math.pow(0.08, dt);
        a.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, a.x + a.vx * dt));
        a.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, a.z + a.vz * dt));

        // Push agents cleanly around cover blocks
        covers.forEach((c) => {
          const hw = c.w / 2 + 0.72;
          const hd = c.d / 2 + 0.72;
          const ox = hw - Math.abs(a.x - c.x);
          const oz = hd - Math.abs(a.z - c.z);
          if (ox > 0 && oz > 0) {
            if (ox < oz) a.x += (a.x >= c.x ? ox : -ox);
            else a.z += (a.z >= c.z ? oz : -oz);
          }
        });

        if (wantFire && a.fireCd <= 0) fireBolt(a);
        ctrl._syncMech3D(a, dt, 0.2);
        ctrl._syncDropShadow(a.shadow, a.x, a.z, 0);
      });

      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        let dead = b.life <= 0;

        // Ricochet once off outer neon walls!
        if (Math.abs(b.x) > W / 2 - 0.45) {
          if (b.bounces > 0) { b.bounces -= 1; b.x = Math.sign(b.x) * (W / 2 - 0.45); b.vx *= -1; sfx.diceTick(); }
          else dead = true;
        }
        if (Math.abs(b.z) > D / 2 - 0.45) {
          if (b.bounces > 0) { b.bounces -= 1; b.z = Math.sign(b.z) * (D / 2 - 0.45); b.vz *= -1; sfx.diceTick(); }
          else dead = true;
        }

        // Cover block stop
        if (!dead) {
          for (const c of covers) {
            if (Math.abs(b.x - c.x) < c.w / 2 + 0.2 && Math.abs(b.z - c.z) < c.d / 2 + 0.2) {
              dead = true;
              ctrl.scene.spawn3DBurst({ x: b.x, y: 0.9, z: b.z }, 0xbd00ff, 6);
              break;
            }
          }
        }

        // Hit rival check!
        if (!dead) {
          for (const a of agents) {
            if (a === b.owner || a.invuln > 0 || ctrl.areTeammates(b.owner.pilot, a.pilot)) continue;
            if (Math.hypot(a.x - b.x, a.z - b.z) < 1.15) {
              a.invuln = 0.85;
              a.pts = Math.max(0, a.pts - 5);
              b.owner.pts += 15;
              sfx.laserHit();
              ctrl.scene.spawn3DBurst({ x: a.x, y: 1.1, z: a.z }, b.owner.pilot.color, 18);
              ctrl._spawnPopup(a.x, 2.5, a.z, '⚡ TAGGED!', b.owner.pilot.hex);
              dead = true;
              break;
            }
          }
        }

        if (dead) {
          ctrl.scene.minigameGroup.remove(b.mesh);
          b.mesh.material?.dispose?.();
          bolts.splice(i, 1);
        } else {
          b.mesh.position.set(b.x, 1.0, b.z);
          b.mesh.rotation.z = -Math.atan2(b.vx, b.vz);
        }
      }

      ctrl._updateLiveHUD(DURATION - elapsed, agents.map((a) => ({ name: a.pilot.name, hex: a.pilot.hex, val: `🔫 ${a.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(20, ...agents.map((a) => a.pts));
        const scores = new Map();
        agents.forEach((a) => scores.set(a.pilot.id, Math.max(15, Math.min(100, Math.round((a.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🔫 NEON LASER TAG COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 80. CRYSTAL MINECART COASTER (3-Rail Coaster Reflex!) ====================
  MINECART_EXPRESS(ctrl) {
    const DURATION = 28.0;
    const RAIL_XS = [-4.2, 0, 4.2];
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 12.2, z: 16.5 }, { x: 0, y: 1.0, z: -2.0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(20.0, pal);

    // Canyon Crystal Track Bed + 3 Glowing Neon Parallel Rails!
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(14.0, 0.7, 36.0),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.55 })
    );
    bed.position.set(0, -0.35, -3.0);
    ctrl.scene.minigameGroup.add(bed);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.75, metalness: 0.75 });
    RAIL_XS.forEach((rx) => {
      for (const off of [-0.75, 0.75]) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 36.0), railMat);
        r.position.set(rx + off, 0.08, -3.0);
        ctrl.scene.minigameGroup.add(r);
      }
    });

    // Scrolling rail ties for high-speed coaster sensation!
    const ties = [];
    const tieGeo = new THREE.BoxGeometry(12.2, 0.08, 0.4);
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
    for (let i = 0; i < 14; i++) {
      const t = new THREE.Mesh(tieGeo, tieMat);
      t.position.set(0, 0.02, -18 + i * 2.6);
      ctrl.scene.minigameGroup.add(t);
      ties.push(t);
    }

    const riders = ctrl.allPilots.map((p, i) => {
      const startLane = i % 3;
      const cart = new THREE.Mesh(
        new THREE.BoxGeometry(1.45, 0.65, 1.9),
        new THREE.MeshPhysicalMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.35, metalness: 0.55, roughness: 0.2, clearcoat: 0.9 })
      );
      cart.position.set(RAIL_XS[startLane], 0.45, 5.2 - i * 1.45);
      ctrl.scene.minigameGroup.add(cart);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        lane: startLane,
        x: RAIL_XS[startLane],
        z: 5.2 - i * 1.45,
        jumpH: 0,
        jumpVy: 0,
        laneCd: 0,
        invuln: 0,
        pts: 20,
        cart,
        shadow: ctrl._createDropShadow(1.0)
      };
    });

    const items = []; // { kind: 'GEM' | 'LOW_BAR' | 'DYNAMITE', lane, x, z, mesh }
    const lowBarGeo = new THREE.BoxGeometry(2.6, 0.72, 0.55);
    const dynGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.85, 12);
    let spawnCd = 0.5;

    const spawnWave = () => {
      const dangerLane = Math.floor(Math.random() * 3);
      const isLowBar = Math.random() < 0.55;
      const dMesh = isLowBar
        ? new THREE.Mesh(lowBarGeo, new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.8 }))
        : new THREE.Mesh(dynGeo, new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff2a54, emissiveIntensity: 1.0 }));
      dMesh.position.set(RAIL_XS[dangerLane], isLowBar ? 0.42 : 0.95, -18.5);
      ctrl.scene.minigameGroup.add(dMesh);
      items.push({ kind: isLowBar ? 'LOW_BAR' : 'DYNAMITE', lane: dangerLane, x: RAIL_XS[dangerLane], z: -18.5, mesh: dMesh });

      // Spawn a Crystal Gem on one of the safe rails!
      const gemLane = (dangerLane + 1 + Math.floor(Math.random() * 2)) % 3;
      const gMesh = createGem3D(0xffe600);
      gMesh.position.set(RAIL_XS[gemLane], 1.05, -18.5);
      ctrl.scene.minigameGroup.add(gMesh);
      items.push({ kind: 'GEM', lane: gemLane, x: RAIL_XS[gemLane], z: -18.5, mesh: gMesh });
    };

    let elapsed = 0;
    const syncStart = () => {
      riders.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.75);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, riders.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '⛏️ 20' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      const trackSpd = 14.5 + elapsed * 0.36;

      ties.forEach((t) => {
        t.position.z += trackSpd * dt;
        if (t.position.z > 14.0) t.position.z -= 36.4;
      });

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnWave();
        spawnCd = Math.max(0.58, 1.08 - elapsed * 0.016);
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.z += trackSpd * dt;
        it.mesh.position.z = it.z;
        if (it.kind === 'GEM') it.mesh.rotation.y += dt * 4.5;
        if (it.z > 13.5) {
          ctrl.scene.minigameGroup.remove(it.mesh);
          items.splice(i, 1);
        }
      }

      riders.forEach((r) => {
        if (r.laneCd > 0) r.laneCd -= dt;
        if (r.invuln > 0) r.invuln -= dt;
        let wantJump = false;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          if (r.laneCd <= 0 && Math.abs(v.dx) > 0.45) {
            r.lane = Math.max(0, Math.min(2, r.lane + (v.dx > 0 ? 1 : -1)));
            r.laneCd = 0.24;
            sfx.click();
          }
          wantJump = ctrl._consumeDash(r.pilot.id);
        } else {
          // Smart Coaster Bot: hop low bars, dodge dynamite, grab gems!
          const incoming = items.find((it) => it.lane === r.lane && it.z < r.z + 0.8 && it.z > r.z - 6.8);
          if (incoming && incoming.kind !== 'GEM') {
            if (incoming.kind === 'LOW_BAR' && Math.abs(incoming.z - r.z) < 2.8 && r.jumpH <= 0.05) {
              wantJump = true;
            } else if (r.laneCd <= 0) {
              const safeLanes = [0, 1, 2].filter((ln) => ln !== r.lane && !items.some((it) => it.lane === ln && it.kind !== 'GEM' && it.z < r.z + 1 && it.z > r.z - 7));
              if (safeLanes.length) {
                r.lane = safeLanes[0];
                r.laneCd = 0.28;
              }
            }
          } else if (r.laneCd <= 0) {
            const gem = items.find((it) => it.kind === 'GEM' && it.z < r.z - 1.5 && it.z > r.z - 9.0);
            if (gem && gem.lane !== r.lane) {
              r.lane += Math.sign(gem.lane - r.lane);
              r.laneCd = 0.34;
            }
          }
        }

        if (wantJump && r.jumpH <= 0.05) {
          r.jumpVy = 12.4;
          sfx.hop();
        }
        if (r.jumpH > 0 || r.jumpVy > 0) {
          r.jumpVy -= 30 * dt;
          r.jumpH = Math.max(0, r.jumpH + r.jumpVy * dt);
          if (r.jumpH === 0) r.jumpVy = 0;
        }

        const targetX = RAIL_XS[r.lane];
        r.x += (targetX - r.x) * Math.min(1, dt * 14);
        r.cart.position.set(r.x, 0.45 + r.jumpH, r.z);
        r.cart.rotation.z = (targetX - r.x) * -0.09;

        // Check gem pickup & obstacle hits
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (Math.abs(it.x - r.x) < 1.25 && Math.abs(it.z - r.z) < 1.15) {
            if (it.kind === 'GEM') {
              r.pts += 12;
              sfx.coin();
              ctrl.scene.spawn3DBurst({ x: it.x, y: 1.1, z: it.z }, 0xffe600, 14);
              ctrl._spawnPopup(r.x, 2.7, r.z, '💎 +12!', '#ffe600');
              ctrl.scene.minigameGroup.remove(it.mesh);
              items.splice(i, 1);
            } else if (r.invuln <= 0) {
              if (it.kind === 'LOW_BAR' && r.jumpH > 0.95) continue;
              r.invuln = 1.0;
              r.pts = Math.max(5, r.pts - 10);
              sfx.mineExplode();
              ctrl.scene.triggerShake(0.32, 0.18);
              ctrl.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0xff2a54, 18);
              ctrl._spawnPopup(r.x, 2.7, r.z, '💥 -10!', '#ff2a54');
            }
          }
        }

        ctrl._syncMech3D(r, dt, 0.75 + r.jumpH);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, r.jumpH);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, riders.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `⛏️ ${r.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(20, ...riders.map((r) => r.pts));
        const scores = new Map();
        riders.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '⛏️ MINECART COASTER COMPLETE!');
      }
    }, syncStart);
  }
};
