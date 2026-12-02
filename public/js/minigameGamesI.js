// Chaos Verse — Full-Screen 3D WebGL Party Mini-Games (Group I: 1v3 Asymmetric Boss Showdowns, Games 65–67)
// Iconic Mario Party 1 vs. 3 Asymmetric Chaos!
// 65. BOSS_MECH_STOMP   — 🦾 Titan Stomp (1v3): 1 Giant Titan Boss unleashes seismic jump-slam shockwaves vs 3 agile Core Runners!
// 66. BOSS_UFO_BEAM     — 🛸 Mothership Mayhem (1v3): 1 Alien Mothership Pilot fires green abduction beams vs 3 Meadow Runners!
// 67. BOSS_TURRET_BLITZ — 🔫 Laser Fortress (1v3): 1 Twin-Barrel Fortress Boss fires spread volleys vs 3 Bridge Runners!

import * as THREE from 'three';
import { sfx } from './audio.js';
import { createStar3D, createGem3D } from './minigameModels.js';

function pickBossIndex(ctrl) {
  const count = ctrl.allPilots.length || 4;
  // Give humans an exciting chance to be Boss (~45% when 1 human, fair random when multi-human)
  const humans = ctrl.allPilots.filter((p) => ctrl._humanSeatOf(p.id) !== -1);
  if (humans.length === 1 && Math.random() < 0.45) return humans[0].id;
  return Math.floor(Math.random() * count);
}

function showBossBanner(ctrl, text, color) {
  if (ctrl.dom?.feedback) {
    ctrl.dom.feedback.textContent = text;
    ctrl.dom.feedback.style.color = color;
  }
}

function makeBossRing(ctrl, colorHex, radius = 0.92) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.78, radius, 24),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.08;
  ctrl.scene.minigameGroup.add(mesh);
  return mesh;
}

export const GAMES_GROUP_I = {
  // ==================== 65. TITAN STOMP (1v3 GIANT BOSS SHOCKWAVE ARENA) ====================
  BOSS_MECH_STOMP(ctrl) {
    const DURATION = 32.0;
    const W = 19.0;
    const D = 16.0;
    const pal = ctrl._mats();
    const bossIdx = pickBossIndex(ctrl);

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.0 }, { x: 0, y: 0.6, z: 0.5 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'neon');
    ctrl._buildStadiumBackdrop(17.5, pal);

    // Handcrafted Cyber-Coliseum Arena: 4 glowing corner reactor pylons + stadium arch behind north edge
    const pylonMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.24, clearcoat: 0.7 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff2a54 });
    [[-W / 2 - 0.8, -D / 2 - 0.8], [W / 2 + 0.8, -D / 2 - 0.8], [-W / 2 - 0.8, D / 2 + 0.8], [W / 2 + 0.8, D / 2 + 0.8]].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 4.2, 10), pylonMat);
      col.position.set(px, 2.1, pz);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), glowMat);
      beacon.position.set(px, 4.65, pz);
      ctrl.scene.minigameGroup.add(col, beacon);
    });
    const northBanner = new THREE.Mesh(
      new THREE.TorusGeometry(8.6, 0.26, 10, 36, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff0033, emissiveIntensity: 0.85, roughness: 0.25 })
    );
    northBanner.position.set(0, 0.2, -D / 2 - 2.2);
    ctrl.scene.minigameGroup.add(northBanner);

    // 4 low destructible-style energy bumper pillars inside the arena for runner cover
    const coverPosts = [[-4.8, -3.2], [4.8, -3.2], [-4.8, 3.2], [4.8, 3.2]].map(([cx, cz]) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.85, 1.5, 12),
        new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, clearcoat: 0.85 })
      );
      post.position.set(cx, 0.75, cz);
      ctrl.scene.minigameGroup.add(post);
      return { x: cx, z: cz, r: 0.88 };
    });

    const bossCrown = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.14, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xff2a54 })
    );
    bossCrown.rotation.x = Math.PI / 2;
    ctrl.scene.minigameGroup.add(bossCrown);

    const fighters = ctrl.allPilots.map((p, idx) => {
      const isBoss = idx === bossIdx;
      const angle = (idx / ctrl.allPilots.length) * Math.PI * 2 + 0.4;
      const sx = isBoss ? 0 : Math.cos(angle) * 6.8;
      const sz = isBoss ? -2.2 : Math.sin(angle) * 5.2;
      const ring = makeBossRing(ctrl, isBoss ? 0xff2a54 : p.color, isBoss ? 1.55 : 0.92);
      const shadow = ctrl._createDropShadow(isBoss ? 1.5 : 0.85);
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) pv.group.scale.setScalar(isBoss ? 2.05 : 1.0);
      return {
        pilot: p,
        idx,
        isBoss,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        z: sz,
        vx: 0,
        vz: 0,
        jumpH: 0,
        jumpVy: 0,
        alive: true,
        hp: isBoss ? 99 : 2,
        invuln: 0,
        actionCd: 0,
        cores: 0,
        kos: 0,
        hits: 0,
        score: 0,
        ring,
        shadow
      };
    });

    const boss = fighters[bossIdx];
    const runners = fighters.filter((f) => !f.isBoss);
    const shockwaves = [];
    const cores = [];
    let coreSpawnTimer = 1.1;

    const spawnCore = () => {
      if (cores.length >= 4) return;
      const cx = (Math.random() - 0.5) * (W - 4.4);
      const cz = (Math.random() - 0.5) * (D - 4.0);
      const mesh = createStar3D(0.65);
      mesh.position.set(cx, 1.05, cz);
      ctrl.scene.minigameGroup.add(mesh);
      cores.push({ x: cx, z: cz, mesh });
    };
    spawnCore();
    spawnCore();

    const triggerTitanSlam = () => {
      boss.actionCd = 1.75;
      boss.jumpVy = 13.5;
      boss.slamPending = true;
      ctrl._triggerHeroAction(boss.pilot.id, 'shove');
      sfx.hop();
    };

    showBossBanner(ctrl, `🦾 1v3 BOSS: ${boss.pilot.name} IS THE GIANT TITAN!`, '#ff2a54');

    let elapsed = 0;
    ctrl._startWith3DCountdown((dt) => {
      elapsed += dt;
      coreSpawnTimer -= dt;
      if (coreSpawnTimer <= 0) {
        coreSpawnTimer = 3.2;
        spawnCore();
      }
      cores.forEach((c) => {
        c.mesh.rotation.y += dt * 3.4;
        c.mesh.position.y = 1.05 + Math.sin(elapsed * 4.5 + c.x) * 0.2;
      });

      // Expand Boss Shockwave Rings!
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += 11.2 * dt;
        sw.mesh.scale.setScalar(sw.r);
        sw.mat.opacity = Math.max(0, 0.92 * (1 - sw.r / sw.maxR));
        runners.forEach((r) => {
          if (!r.alive || r.invuln > 0) return;
          const dist = Math.hypot(r.x - sw.x, r.z - sw.z);
          if (Math.abs(dist - sw.r) < 0.95 && r.jumpH < 0.85) {
            r.hp -= 1;
            r.invuln = 1.3;
            boss.hits += 1;
            const nx = (r.x - sw.x) / Math.max(0.1, dist);
            const nz = (r.z - sw.z) / Math.max(0.1, dist);
            r.vx += nx * 16;
            r.vz += nz * 16;
            sfx.mineExplode();
            ctrl.scene.triggerShake(0.42, 0.22);
            ctrl.scene.spawn3DBurst({ x: r.x, y: 1.1, z: r.z }, 0xff2a54, 22);
            ctrl._spawnPopup(r.x, 2.5, r.z, r.hp <= 0 ? '💥 STOMPED!' : '⚡ SHOCKED!', '#ff2a54');
            if (r.hp <= 0) {
              r.alive = false;
              boss.kos += 1;
              r.score = Math.round(14 + (elapsed / DURATION) * 48 + r.cores * 10);
            }
          }
        });
        if (sw.r >= sw.maxR) {
          ctrl.scene.minigameGroup.remove(sw.mesh);
          sw.mat.dispose();
          shockwaves.splice(i, 1);
        }
      }

      let aliveRunners = 0;
      fighters.forEach((f) => {
        if (!f.alive) {
          f.ring.visible = false;
          f.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[f.pilot.id];
          if (pv) pv.group.position.y = -6;
          return;
        }
        if (!f.isBoss) aliveRunners++;
        if (f.invuln > 0) f.invuln -= dt;
        if (f.actionCd > 0) f.actionCd -= dt;

        let dx = 0;
        let dz = 0;
        let wantAction = false;

        if (f.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(f.pilot.id, f.seatIdx, f);
          dx = v.dx;
          dz = v.dz;
          wantAction = ctrl._consumeDash(f.pilot.id);
        } else if (f.isBoss) {
          const tgt = runners.filter((r) => r.alive).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0];
          if (tgt) {
            const d = Math.max(0.1, Math.hypot(tgt.x - f.x, tgt.z - f.z));
            dx = (tgt.x - f.x) / d;
            dz = (tgt.z - f.z) / d;
            if (d < 5.6 && f.actionCd <= 0 && f.jumpH <= 0.02) wantAction = true;
          }
        } else {
          // Runner AI: flee Boss, weave toward nearest Golden Energy Core
          const bd = Math.max(0.1, Math.hypot(f.x - boss.x, f.z - boss.z));
          if (bd < 6.8) {
            dx += ((f.x - boss.x) / bd) * 1.9;
            dz += ((f.z - boss.z) / bd) * 1.9;
            if (bd < 3.6 && f.actionCd <= 0) wantAction = true;
          }
          const nearCore = cores[0];
          if (nearCore) {
            const cd = Math.max(0.1, Math.hypot(nearCore.x - f.x, nearCore.z - f.z));
            dx += ((nearCore.x - f.x) / cd) * 0.9;
            dz += ((nearCore.z - f.z) / cd) * 0.9;
          }
          if (Math.abs(f.x) > W / 2 - 2.4) dx -= Math.sign(f.x) * 1.4;
          if (Math.abs(f.z) > D / 2 - 2.4) dz -= Math.sign(f.z) * 1.4;
          const l = Math.max(0.1, Math.hypot(dx, dz));
          dx /= l; dz /= l;
        }

        if (f.isBoss) {
          if (wantAction && f.actionCd <= 0 && f.jumpH <= 0.02) triggerTitanSlam();
          if (f.jumpH > 0 || f.jumpVy > 0) {
            f.jumpVy -= 34 * dt;
            f.jumpH = Math.max(0, f.jumpH + f.jumpVy * dt);
            if (f.jumpH === 0 && f.slamPending) {
              f.slamPending = false;
              f.jumpVy = 0;
              sfx.mineExplode();
              ctrl.scene.triggerShake(0.65, 0.35);
              const mat = new THREE.MeshBasicMaterial({ color: 0xff2a54, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
              const ringMesh = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 36), mat);
              ringMesh.rotation.x = -Math.PI / 2;
              ringMesh.position.set(f.x, 0.25, f.z);
              ctrl.scene.minigameGroup.add(ringMesh);
              shockwaves.push({ x: f.x, z: f.z, r: 1.2, maxR: 8.8, mesh: ringMesh, mat });
              ctrl.scene.spawn3DBurst({ x: f.x, y: 0.6, z: f.z }, 0xff2a54, 28);
            }
          }
        } else if (wantAction && f.actionCd <= 0) {
          f.actionCd = 1.25;
          const len = Math.max(0.1, Math.hypot(dx, dz));
          f.vx += (dx / len) * 17.5;
          f.vz += (dz / len) * 17.5;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: f.x, y: 0.18, z: f.z }, f.pilot.hex);
        }

        const accel = f.isBoss ? 25.5 : 32.0;
        f.vx += dx * accel * dt;
        f.vz += dz * accel * dt;
        f.vx *= Math.pow(0.09, dt);
        f.vz *= Math.pow(0.09, dt);
        const pad = f.isBoss ? 1.55 : 0.95;
        f.x = Math.max(-W / 2 + pad, Math.min(W / 2 - pad, f.x + f.vx * dt));
        f.z = Math.max(-D / 2 + pad, Math.min(D / 2 - pad, f.z + f.vz * dt));

        // Cover pillar bounce
        coverPosts.forEach((cp) => {
          const cdx = f.x - cp.x;
          const cdz = f.z - cp.z;
          const cd = Math.hypot(cdx, cdz);
          const minD = cp.r + (f.isBoss ? 1.35 : 0.72);
          if (cd > 0.01 && cd < minD) {
            f.x = cp.x + (cdx / cd) * minD;
            f.z = cp.z + (cdz / cd) * minD;
          }
        });

        // Direct Titan Body-Check Contact!
        if (!f.isBoss && f.invuln <= 0 && Math.hypot(f.x - boss.x, f.z - boss.z) < 2.05) {
          f.hp -= 1;
          f.invuln = 1.35;
          boss.hits += 1;
          const nx = (f.x - boss.x) / Math.max(0.1, Math.hypot(f.x - boss.x, f.z - boss.z));
          const nz = (f.z - boss.z) / Math.max(0.1, Math.hypot(f.x - boss.x, f.z - boss.z));
          f.vx += nx * 18;
          f.vz += nz * 18;
          sfx.laserHit();
          ctrl.scene.triggerShake(0.4, 0.2);
          ctrl.scene.spawn3DBurst({ x: f.x, y: 1.1, z: f.z }, 0xff2a54, 20);
          ctrl._spawnPopup(f.x, 2.4, f.z, f.hp <= 0 ? '💥 KO!' : '🦾 CRUSHED!', '#ff2a54');
          if (f.hp <= 0) {
            f.alive = false;
            boss.kos += 1;
            f.score = Math.round(14 + (elapsed / DURATION) * 48 + f.cores * 10);
          }
        }

        // Runners collect Golden Energy Cores!
        if (!f.isBoss) {
          for (let ci = cores.length - 1; ci >= 0; ci--) {
            const c = cores[ci];
            if (Math.hypot(f.x - c.x, f.z - c.z) < 1.35) {
              f.cores += 1;
              sfx.coin();
              ctrl.scene.spawn3DBurst({ x: c.x, y: 1.1, z: c.z }, 0xffe600, 16);
              ctrl._spawnPopup(c.x, 2.3, c.z, '⭐ +10!', '#ffe600');
              ctrl.scene.minigameGroup.remove(c.mesh);
              cores.splice(ci, 1);
            }
          }
        }

        ctrl._syncMech3D(f, dt, 0.2 + f.jumpH);
        ctrl._syncDropShadow(f.shadow, f.x, f.z, f.jumpH);
      });

      bossCrown.position.set(boss.x, 0.25, boss.z);
      bossCrown.rotation.z += dt * 3.0;

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        fighters.map((f) => ({
          name: f.isBoss ? `🦾 ${f.pilot.name}` : f.pilot.name,
          hex: f.pilot.hex,
          val: f.isBoss ? `KO ${f.kos}/3` : f.alive ? `${'♥'.repeat(f.hp)} ⭐${f.cores}` : '💀 OUT'
        }))
      );

      if (elapsed >= DURATION || aliveRunners === 0) {
        const scores = new Map();
        const bossSwept = aliveRunners === 0;
        fighters.forEach((f) => {
          const pv = ctrl.scene.playerVisuals[f.pilot.id];
          if (pv) pv.group.scale.setScalar(1);
          if (f.isBoss) {
            const bScore = bossSwept ? 100 : Math.min(92, 22 + f.kos * 24 + f.hits * 8);
            scores.set(f.pilot.id, bScore);
          } else {
            const rScore = f.alive ? Math.min(100, 74 + f.hp * 8 + f.cores * 8) : Math.max(15, f.score);
            scores.set(f.pilot.id, rScore);
          }
        });
        ctrl._finishPartyMatch(
          scores,
          bossSwept ? `🦾 TITAN ${boss.pilot.name} CRUSHED THE SQUAD!` : '🏃 RUNNERS SURVIVED THE TITAN!'
        );
      }
    });
  },

  // ==================== 66. MOTHERSHIP MAYHEM (1v3 ALIEN ABDUCTION BEAM) ====================
  BOSS_UFO_BEAM(ctrl) {
    const DURATION = 32.0;
    const W = 20.0;
    const D = 15.0;
    const pal = ctrl._mats();
    const bossIdx = pickBossIndex(ctrl);

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.0, z: 18.2 }, { x: 0, y: 1.0, z: 0.4 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'grass');
    ctrl._buildStadiumBackdrop(18.0, pal);

    // Sculpted glowing crop-circle rings + wooden fence posts & hay bales around the sunlit meadow
    const cropRing = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 4.7, 40),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    cropRing.rotation.x = -Math.PI / 2;
    cropRing.position.y = 0.08;
    ctrl.scene.minigameGroup.add(cropRing);

    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });
    const bales = [[-5.2, -3.2], [5.2, -3.2], [-5.2, 3.2], [5.2, 3.2]].map(([hx, hz]) => {
      const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.35, 14), hayMat);
      bale.rotation.z = Math.PI / 2;
      bale.position.set(hx, 0.82, hz);
      ctrl.scene.minigameGroup.add(bale);
      return { x: hx, z: hz, r: 0.95 };
    });

    // 2 Bouncy Spring Pads for runner escapes!
    const springs = [[-7.6, 0], [7.6, 0]].map(([sx, sz]) => {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.15, 0.24, 18),
        new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 0.9 })
      );
      pad.position.set(sx, 0.14, sz);
      ctrl.scene.minigameGroup.add(pad);
      return { x: sx, z: sz };
    });

    // Giant Sculpted 3D Hovering Alien Mothership!
    const ufoGroup = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.4, 0.85, 24),
      new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.82, roughness: 0.18, clearcoat: 0.9 })
    );
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.55, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshPhysicalMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 0.35, transparent: true, opacity: 0.55, clearcoat: 1.0 })
    );
    dome.position.y = 0.38;
    const ufoRim = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.16, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x00ff9d })
    );
    ufoRim.rotation.x = Math.PI / 2;
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const beamCone = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.7, 7.6, 22, 1, true), beamMat);
    beamCone.position.y = -4.1;
    ufoGroup.add(hull, dome, ufoRim, beamCone);
    ufoGroup.position.set(0, 7.6, 0);
    ctrl.scene.minigameGroup.add(ufoGroup);

    // Glowing Green Ground Reticle under the Mothership!
    const reticleMat = new THREE.MeshBasicMaterial({ color: 0x00ff9d, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const reticle = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.75, 32), reticleMat);
    reticle.rotation.x = -Math.PI / 2;
    reticle.position.y = 0.12;
    ctrl.scene.minigameGroup.add(reticle);

    const fighters = ctrl.allPilots.map((p, idx) => {
      const isBoss = idx === bossIdx;
      const sx = isBoss ? 0 : (idx - 1.5) * 4.5;
      const sz = isBoss ? 0 : 4.2;
      const ring = makeBossRing(ctrl, isBoss ? 0x00ff9d : p.color, 0.92);
      const shadow = ctrl._createDropShadow(0.85);
      if (isBoss) { ring.visible = false; shadow.visible = false; }
      return {
        pilot: p,
        idx,
        isBoss,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        z: sz,
        vx: 0,
        vz: 0,
        alive: true,
        abductProgress: 0,
        dashCd: 0,
        beamTimer: 0,
        beamCd: 0,
        abducts: 0,
        score: 0,
        ring,
        shadow
      };
    });

    const boss = fighters[bossIdx];
    const runners = fighters.filter((f) => !f.isBoss);

    showBossBanner(ctrl, `🛸 1v3 BOSS: ${boss.pilot.name} PILOTS THE MOTHERSHIP!`, '#00ff9d');

    let elapsed = 0;
    ctrl._startWith3DCountdown((dt) => {
      elapsed += dt;
      if (boss.beamTimer > 0) boss.beamTimer -= dt;
      if (boss.beamCd > 0) boss.beamCd -= dt;

      // Steer Mothership Pilot
      let bdx = 0;
      let bdz = 0;
      let wantBeam = false;
      if (boss.seatIdx !== -1) {
        const v = ctrl._readHumanVector3D(boss.pilot.id, boss.seatIdx, boss);
        bdx = v.dx;
        bdz = v.dz;
        wantBeam = ctrl._consumeDash(boss.pilot.id);
      } else {
        const tgt = runners.filter((r) => r.alive).sort((a, b) => Math.hypot(a.x - boss.x, a.z - boss.z) - Math.hypot(b.x - boss.x, b.z - boss.z))[0];
        if (tgt) {
          const d = Math.max(0.1, Math.hypot(tgt.x - boss.x, tgt.z - boss.z));
          bdx = (tgt.x - boss.x) / d;
          bdz = (tgt.z - boss.z) / d;
          if (d < 3.0 && boss.beamCd <= 0) wantBeam = true;
        }
      }
      if (wantBeam && boss.beamCd <= 0) {
        boss.beamTimer = 1.9;
        boss.beamCd = 2.65;
        sfx.portal();
      }

      const ufoSpeed = boss.beamTimer > 0 ? 7.2 : 11.4;
      boss.x = Math.max(-W / 2 + 2.2, Math.min(W / 2 - 2.2, boss.x + bdx * ufoSpeed * dt));
      boss.z = Math.max(-D / 2 + 2.0, Math.min(D / 2 - 2.0, boss.z + bdz * ufoSpeed * dt));
      ufoGroup.position.set(boss.x, 7.6 + Math.sin(elapsed * 3.5) * 0.28, boss.z);
      ufoRim.rotation.z = elapsed * 2.8;
      reticle.position.set(boss.x, 0.14, boss.z);
      const beamActive = boss.beamTimer > 0;
      beamMat.opacity = beamActive ? 0.34 + Math.sin(elapsed * 22) * 0.08 : 0;
      reticleMat.color.setHex(beamActive ? 0xff2a54 : 0x00ff9d);

      // Put Boss hero right inside the UFO Glass Dome!
      const bossPv = ctrl.scene.playerVisuals[boss.pilot.id];
      if (bossPv) {
        bossPv.group.position.set(boss.x, ufoGroup.position.y + 0.35, boss.z);
        bossPv.group.rotation.y = elapsed * 1.4;
      }

      let aliveRunners = 0;
      runners.forEach((r) => {
        if (!r.alive) {
          r.ring.visible = false;
          r.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[r.pilot.id];
          if (pv) pv.group.position.y = -8;
          return;
        }
        aliveRunners++;
        if (r.dashCd > 0) r.dashCd -= dt;

        let dx = 0;
        let dz = 0;
        let wantDash = false;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantDash = ctrl._consumeDash(r.pilot.id);
        } else {
          const d = Math.max(0.1, Math.hypot(r.x - boss.x, r.z - boss.z));
          dx = (r.x - boss.x) / d;
          dz = (r.z - boss.z) / d;
          if (Math.abs(r.x) > W / 2 - 2.6) dx -= Math.sign(r.x) * 1.6;
          if (Math.abs(r.z) > D / 2 - 2.4) dz -= Math.sign(r.z) * 1.6;
          const l = Math.max(0.1, Math.hypot(dx, dz));
          dx /= l; dz /= l;
          if (d < 3.4 && r.dashCd <= 0) wantDash = true;
        }

        if (wantDash && r.dashCd <= 0) {
          r.dashCd = 1.35;
          const l = Math.max(0.1, Math.hypot(dx, dz));
          r.vx += (dx / l) * 18.5;
          r.vz += (dz / l) * 18.5;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.16, z: r.z }, r.pilot.hex);
        }

        r.vx += dx * 31 * dt;
        r.vz += dz * 31 * dt;
        r.vx *= Math.pow(0.09, dt);
        r.vz *= Math.pow(0.09, dt);
        r.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, r.z + r.vz * dt));

        bales.forEach((b) => {
          const bx = r.x - b.x, bz = r.z - b.z;
          const bd = Math.hypot(bx, bz);
          if (bd > 0.01 && bd < b.r + 0.72) {
            r.x = b.x + (bx / bd) * (b.r + 0.72);
            r.z = b.z + (bz / bd) * (b.r + 0.72);
          }
        });

        springs.forEach((sp) => {
          if (Math.hypot(r.x - sp.x, r.z - sp.z) < 1.25) {
            r.vx = -Math.sign(sp.x) * 20;
            sfx.hop();
            ctrl._spawnPopup(sp.x, 2.0, sp.z, '🦘 BOOST!', '#00ff9d');
          }
        });

        // Tractor Beam Abduction check!
        const inBeam = beamActive && Math.hypot(r.x - boss.x, r.z - boss.z) < 2.7;
        if (inBeam) {
          r.abductProgress += dt * 1.45;
          r.x = THREE.MathUtils.lerp(r.x, boss.x, Math.min(1, dt * 3.5));
          r.z = THREE.MathUtils.lerp(r.z, boss.z, Math.min(1, dt * 3.5));
          if (r.abductProgress >= 1.0) {
            r.alive = false;
            boss.abducts += 1;
            r.score = Math.round(15 + (elapsed / DURATION) * 55);
            sfx.star();
            ctrl.scene.triggerShake(0.45, 0.24);
            ctrl.scene.spawn3DBurst({ x: boss.x, y: 4.5, z: boss.z }, 0x00ff9d, 28);
            ctrl._spawnPopup(boss.x, 4.8, boss.z, '🛸 BEAMED UP!', '#00ff9d');
          }
        } else {
          r.abductProgress = Math.max(0, r.abductProgress - dt * 1.2);
        }

        ctrl._syncMech3D(r, dt, 0.2 + r.abductProgress * 5.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, r.abductProgress * 5.2);
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        fighters.map((f) => ({
          name: f.isBoss ? `🛸 ${f.pilot.name}` : f.pilot.name,
          hex: f.pilot.hex,
          val: f.isBoss ? `BEAMED ${f.abducts}/3` : f.alive ? '🏃 SAFE' : '🛸 GONE'
        }))
      );

      if (elapsed >= DURATION || aliveRunners === 0) {
        const scores = new Map();
        const bossSwept = aliveRunners === 0;
        fighters.forEach((f) => {
          if (f.isBoss) {
            scores.set(f.pilot.id, bossSwept ? 100 : Math.min(90, 24 + f.abducts * 26));
          } else {
            scores.set(f.pilot.id, f.alive ? 95 : Math.max(15, f.score));
          }
        });
        ctrl._finishPartyMatch(
          scores,
          bossSwept ? `🛸 ${boss.pilot.name} ABDUCTED THE ENTIRE SQUAD!` : '🏃 RUNNERS ESCAPED THE MOTHERSHIP!'
        );
      }
    });
  },

  // ==================== 67. LASER FORTRESS (1v3 TWIN-TURRET BRIDGE ASSAULT) ====================
  BOSS_TURRET_BLITZ(ctrl) {
    const DURATION = 32.0;
    const W = 20.0;
    const D = 14.0;
    const pal = ctrl._mats();
    const bossIdx = pickBossIndex(ctrl);

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.0, z: 18.0 }, { x: 0, y: 1.0, z: -0.6 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'volcano');
    ctrl._buildStadiumBackdrop(18.0, pal);

    // Armored 3D Boss Fortress Turret Platform at the North Edge!
    const towerGrp = new THREE.Group();
    const armorMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.2, clearcoat: 0.85 });
    const emberMat = new THREE.MeshStandardMaterial({ color: 0xff5500, emissive: 0xff2200, emissiveIntensity: 1.2 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.1, 2.2, 12), armorMat);
    base.position.y = 1.1;
    towerGrp.add(base);
    towerGrp.position.set(0, 0, -D / 2 - 1.3);

    const turretHead = new THREE.Group();
    turretHead.position.y = 2.4;
    const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.4, 10), armorMat);
    barrelL.rotation.x = Math.PI / 2;
    barrelL.position.set(-0.65, 0.25, 1.35);
    const barrelR = barrelL.clone();
    barrelR.position.x = 0.65;
    const laserSight = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.08, 15.0),
      new THREE.MeshBasicMaterial({ color: 0xff2a54, transparent: true, opacity: 0.42 })
    );
    laserSight.position.set(0, 0.22, 8.6);
    const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), emberMat);
    tipL.position.set(-0.65, 0.25, 2.55);
    const tipR = tipL.clone();
    tipR.position.x = 0.65;
    turretHead.add(barrelL, barrelR, tipL, tipR, laserSight);
    towerGrp.add(turretHead);
    ctrl.scene.minigameGroup.add(towerGrp);

    // 3 Sliding Steel Blast-Shield Bunkers across the bridge!
    const shields = [-5.5, 0, 5.5].map((bx, i) => {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.65, 0.65), armorMat);
      sh.position.set(bx, 0.85, i === 1 ? 0.8 : -1.5);
      ctrl.scene.minigameGroup.add(sh);
      return { mesh: sh, baseX: bx, z: sh.position.z, phase: i * 1.9, hw: 1.6, hd: 0.4 };
    });

    const fighters = ctrl.allPilots.map((p, idx) => {
      const isBoss = idx === bossIdx;
      const sx = isBoss ? 0 : (idx - 1.5) * 4.2;
      const sz = isBoss ? -D / 2 - 1.3 : 4.6;
      const ring = makeBossRing(ctrl, isBoss ? 0xff5500 : p.color, 0.92);
      const shadow = ctrl._createDropShadow(0.85);
      if (isBoss) { ring.visible = false; shadow.visible = false; }
      return {
        pilot: p,
        idx,
        isBoss,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        z: sz,
        vx: 0,
        vz: 0,
        alive: true,
        hp: isBoss ? 99 : 3,
        invuln: 0,
        actionCd: 0,
        cells: 0,
        hits: 0,
        kos: 0,
        score: 0,
        aimYaw: 0,
        ring,
        shadow
      };
    });

    const boss = fighters[bossIdx];
    const runners = fighters.filter((f) => !f.isBoss);
    const bolts = [];
    const cells = [];
    let cellTimer = 1.0;

    const spawnCell = () => {
      if (cells.length >= 4) return;
      const cx = (Math.random() - 0.5) * (W - 4.0);
      const cz = 0.5 + Math.random() * (D / 2 - 2.0);
      const mesh = createGem3D(0xffe600, 0.72);
      mesh.position.set(cx, 1.05, cz);
      ctrl.scene.minigameGroup.add(mesh);
      cells.push({ x: cx, z: cz, mesh });
    };
    spawnCell();
    spawnCell();

    const fireVolley = () => {
      boss.actionCd = 0.62;
      sfx.boost();
      const spread = [-0.24, 0, 0.24];
      spread.forEach((off) => {
        const ang = boss.aimYaw + off;
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.36, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0xff5500 })
        );
        const sx = Math.sin(ang) * 2.4;
        const sz = -D / 2 - 1.3 + Math.cos(ang) * 2.4;
        m.position.set(sx, 1.15, sz);
        ctrl.scene.minigameGroup.add(m);
        bolts.push({ x: sx, z: sz, vx: Math.sin(ang) * 16.5, vz: Math.cos(ang) * 16.5, life: 2.2, mesh: m });
      });
    };

    showBossBanner(ctrl, `🔫 1v3 BOSS: ${boss.pilot.name} COMMANDS THE LASER FORTRESS!`, '#ff5500');

    let elapsed = 0;
    ctrl._startWith3DCountdown((dt) => {
      elapsed += dt;
      cellTimer -= dt;
      if (cellTimer <= 0) {
        cellTimer = 2.8;
        spawnCell();
      }
      cells.forEach((c) => {
        c.mesh.rotation.y += dt * 3.2;
      });

      // Slide steel bunkers horizontally
      shields.forEach((sh) => {
        sh.mesh.position.x = sh.baseX + Math.sin(elapsed * 1.15 + sh.phase) * 2.2;
      });

      // Boss aims twin turret & fires plasma volleys!
      if (boss.actionCd > 0) boss.actionCd -= dt;
      let wantFire = false;
      if (boss.seatIdx !== -1) {
        const v = ctrl._readHumanVector3D(boss.pilot.id, boss.seatIdx, boss);
        if (Math.abs(v.dx) > 0.1) {
          boss.aimYaw = Math.max(-1.05, Math.min(1.05, boss.aimYaw + v.dx * dt * 2.2));
        }
        wantFire = ctrl._consumeDash(boss.pilot.id);
      } else {
        const tgt = runners.find((r) => r.alive);
        if (tgt) {
          const desired = Math.atan2(tgt.x, tgt.z - (-D / 2 - 1.3));
          boss.aimYaw = THREE.MathUtils.lerp(boss.aimYaw, Math.max(-1.05, Math.min(1.05, desired)), Math.min(1, dt * 3.8));
          if (boss.actionCd <= 0) wantFire = true;
        }
      }
      if (wantFire && boss.actionCd <= 0) fireVolley();
      turretHead.rotation.y = boss.aimYaw;

      const bossPv = ctrl.scene.playerVisuals[boss.pilot.id];
      if (bossPv) {
        bossPv.group.position.set(0, 2.5, -D / 2 - 1.3);
        bossPv.group.rotation.y = boss.aimYaw;
      }

      // Move plasma bolts & check bunker / runner hits!
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.life -= dt;
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        b.mesh.position.set(b.x, 1.15, b.z);

        let dead = b.life <= 0 || Math.abs(b.x) > W / 2 + 1 || b.z > D / 2 + 1;
        if (!dead) {
          for (const sh of shields) {
            if (Math.abs(b.x - sh.mesh.position.x) < sh.hw + 0.3 && Math.abs(b.z - sh.z) < sh.hd + 0.3) {
              ctrl.scene.spawn3DBurst({ x: b.x, y: 1.1, z: b.z }, 0x38bdf8, 8);
              dead = true;
              break;
            }
          }
        }
        if (!dead) {
          for (const r of runners) {
            if (!r.alive || r.invuln > 0) continue;
            if (Math.hypot(r.x - b.x, r.z - b.z) < 1.1) {
              r.hp -= 1;
              r.invuln = 1.15;
              boss.hits += 1;
              sfx.laserHit();
              ctrl.scene.triggerShake(0.32, 0.18);
              ctrl.scene.spawn3DBurst({ x: r.x, y: 1.1, z: r.z }, 0xff5500, 18);
              ctrl._spawnPopup(r.x, 2.4, r.z, r.hp <= 0 ? '💥 BLASTED!' : '🔥 -1 ♥', '#ff5500');
              if (r.hp <= 0) {
                r.alive = false;
                boss.kos += 1;
                r.score = Math.round(15 + (elapsed / DURATION) * 48 + r.cells * 10);
              }
              dead = true;
              break;
            }
          }
        }
        if (dead) {
          ctrl.scene.minigameGroup.remove(b.mesh);
          bolts.splice(i, 1);
        }
      }

      let aliveRunners = 0;
      runners.forEach((r) => {
        if (!r.alive) {
          r.ring.visible = false;
          r.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[r.pilot.id];
          if (pv) pv.group.position.y = -6;
          return;
        }
        aliveRunners++;
        if (r.invuln > 0) r.invuln -= dt;
        if (r.actionCd > 0) r.actionCd -= dt;

        let dx = 0;
        let dz = 0;
        let wantDash = false;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantDash = ctrl._consumeDash(r.pilot.id);
        } else {
          const targetCell = cells[0];
          if (targetCell) {
            const cd = Math.max(0.1, Math.hypot(targetCell.x - r.x, targetCell.z - r.z));
            dx = (targetCell.x - r.x) / cd;
            dz = (targetCell.z - r.z) / cd;
          }
          bolts.forEach((b) => {
            if (Math.hypot(b.x - r.x, b.z - r.z) < 3.6) {
              dx += (r.x >= b.x ? 1 : -1) * 2.2;
              if (r.actionCd <= 0) wantDash = true;
            }
          });
          const l = Math.max(0.1, Math.hypot(dx, dz));
          dx /= l; dz /= l;
        }

        if (wantDash && r.actionCd <= 0) {
          r.actionCd = 1.25;
          const l = Math.max(0.1, Math.hypot(dx, dz));
          r.vx += (dx / l) * 18;
          r.vz += (dz / l) * 18;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.16, z: r.z }, r.pilot.hex);
        }

        r.vx += dx * 31 * dt;
        r.vz += dz * 31 * dt;
        r.vx *= Math.pow(0.09, dt);
        r.vz *= Math.pow(0.09, dt);
        r.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 2.5, Math.min(D / 2 - 0.9, r.z + r.vz * dt));

        // Bunker solid collision
        shields.forEach((sh) => {
          if (Math.abs(r.x - sh.mesh.position.x) < sh.hw + 0.7 && Math.abs(r.z - sh.z) < sh.hd + 0.7) {
            r.z = r.z >= sh.z ? sh.z + sh.hd + 0.72 : sh.z - sh.hd - 0.72;
          }
        });

        for (let ci = cells.length - 1; ci >= 0; ci--) {
          const c = cells[ci];
          if (Math.hypot(r.x - c.x, r.z - c.z) < 1.3) {
            r.cells += 1;
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: c.x, y: 1.1, z: c.z }, 0xffe600, 16);
            ctrl._spawnPopup(c.x, 2.3, c.z, '💎 +10!', '#ffe600');
            ctrl.scene.minigameGroup.remove(c.mesh);
            cells.splice(ci, 1);
          }
        }

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        fighters.map((f) => ({
          name: f.isBoss ? `🔫 ${f.pilot.name}` : f.pilot.name,
          hex: f.pilot.hex,
          val: f.isBoss ? `KO ${f.kos}/3` : f.alive ? `${'♥'.repeat(f.hp)} 💎${f.cells}` : '💀 OUT'
        }))
      );

      if (elapsed >= DURATION || aliveRunners === 0) {
        const scores = new Map();
        const bossSwept = aliveRunners === 0;
        fighters.forEach((f) => {
          if (f.isBoss) {
            scores.set(f.pilot.id, bossSwept ? 100 : Math.min(92, 22 + f.kos * 22 + f.hits * 6));
          } else {
            scores.set(f.pilot.id, f.alive ? Math.min(100, 72 + f.hp * 6 + f.cells * 8) : Math.max(15, f.score));
          }
        });
        ctrl._finishPartyMatch(
          scores,
          bossSwept ? `🔫 FORTRESS BOSS ${boss.pilot.name} CLEARED THE BRIDGE!` : '🏃 RUNNERS SURVIVED THE LASER FORTRESS!'
        );
      }
    });
  }
};
