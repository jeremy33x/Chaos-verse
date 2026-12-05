// Chaos Verse — Full-Screen 3D WebGL Party Mini-Games (Group G: Games 49–56)
// 8 More Zero-Overlap Big-3 Classics (Mario Party · LEGO Party · Pummel Party)
// 49. MINI_GOLF        — 3D Neon Mini-Golf Putt (Aim & sink putts past bumper blocks into rotating Gold Flag holes!)
// 50. VOLCANO_JUMP     — Magma Geyser Hop (Dodge telegraphing 3D lava vents, grab Magma Shards & shove rivals!)
// 51. UFO_ABDUCTION    — Alien Tractor-Beam Dodge (Evade 3 hovering 3D UFO saucers sweeping green tractor beams!)
// 52. HOOP_SHOOTOUT    — 3D Arcade Hoop Shootout (Launch parabolic 3D basketballs into moving Gold Bonus rims!)
// 53. BRICK_TOWER      — LEGO Sky-Stack Tower Drop (Tap DROP right when swaying 3D bricks align center to stack highest!)
// 54. SUMO_BLADE       — Gladiator Sword-Spin Ring (Unleash spinning 3D energy slashes to ring-out rivals!)
// 55. TRAFFIC_FROGGER  — Cyber-Freeway Crossy Dash (Weave across 4 lanes of zooming 3D hover-trucks for Gold crossings!)
// 56. FIREWORK_POP     — 3D Sky-Rocket Detonator (Steer your crosshair & detonate rising Gold Starburst fireworks!)

import * as THREE from 'three';
import { sfx } from './audio.js';
import { createToyTruck3D, createStar3D, createRocket3D } from './minigameModels.js';

export const GAMES_GROUP_G = {
  // ==================== 49. 3D NEON MINI-GOLF PUTT (Mario Party / LEGO Party / Pummel Golf!) ====================
  MINI_GOLF(ctrl) {
    const DURATION = 42.0;
    const W = 18.0;
    const D = 14.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.5, z: 18.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x15803d, deckAlt: 0x166534, rim: 0x4ade80 }, 'pitch');
    ctrl._buildStadiumBackdrop(15.0, pal);

    // Storybook 3D Mini-Golf Red Windmill with Spinning Wooden Sails behind the Green!
    const windmill = new THREE.Group();
    const wmTower = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.75, 5.2, 8),
      new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.35, clearcoat: 0.5 })
    );
    wmTower.position.y = 2.6;
    const wmRoof = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    wmRoof.position.y = 6.0;
    const wmHub = new THREE.Group();
    wmHub.position.set(0, 4.4, 1.35);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
    for (let bl = 0; bl < 4; bl++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.8, 0.12), bladeMat);
      const a = (bl / 4) * Math.PI * 2;
      arm.position.set(Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0);
      arm.rotation.z = a + Math.PI / 2;
      wmHub.add(arm);
    }
    windmill.add(wmTower, wmRoof, wmHub);
    windmill.position.set(0, 0, -D / 2 - 2.6);
    ctrl.scene.minigameGroup.add(windmill);

    // 2 Painted White-and-Red Timber Mini-Golf Course Bumpers
    const bumpers = [
      { x: -3.2, z: -0.6, w: 3.2, d: 0.85 },
      { x: 3.4, z: 1.2, w: 3.2, d: 0.85 }
    ];
    bumpers.forEach((bm) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(bm.w, 0.78, bm.d),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.25, clearcoat: 0.75 })
      );
      m.position.set(bm.x, 0.39, bm.z);
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(bm.w + 0.06, 0.24, bm.d + 0.06),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
      );
      stripe.position.set(bm.x, 0.52, bm.z);
      ctrl.scene.minigameGroup.add(m, stripe);
    });

    // Moving Gold Flag Cup!
    const cupGroup = new THREE.Group();
    const cupHole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.92, 0.08, 20),
      new THREE.MeshBasicMaterial({ color: 0x090d16 })
    );
    const cupRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.12, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xffe600 })
    );
    cupRim.rotation.x = Math.PI / 2;
    cupRim.position.y = 0.08;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 3.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc })
    );
    pole.position.y = 1.9;
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.85, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.2 })
    );
    flag.position.set(0.7, 3.3, 0);
    cupGroup.add(cupHole, cupRim, pole, flag);
    const holePos = { x: 0, z: -4.8 };
    cupGroup.position.set(holePos.x, 0.04, holePos.z);
    ctrl.scene.minigameGroup.add(cupGroup);

    const moveHole = () => {
      holePos.x = (Math.random() - 0.5) * (W - 5.2);
      holePos.z = -4.8 + (Math.random() - 0.5) * 2.2;
      cupGroup.position.set(holePos.x, 0.04, holePos.z);
    };

    const golfers = ctrl.allPilots.map((p, i) => {
      const sx = (i - 1.5) * 3.4;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(sx, 0.25, 5.8);
        pv.group.rotation.set(0, Math.PI, 0);
      }
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.1 })
      );
      ball.position.set(sx, 0.42, 4.8);
      const aim = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.08, 3.2),
        new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.8 })
      );
      ctrl.scene.minigameGroup.add(ball, aim);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        homeX: sx,
        bx: sx,
        bz: 4.8,
        vx: 0,
        vz: 0,
        aimAng: 0,
        puttCd: 0.4,
        pts: 0,
        ball,
        aim
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, golfers.map((g) => ({ name: g.pilot.name, hex: g.pilot.hex, val: '⛳ 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      wmHub.rotation.z += dt * 1.15;

      golfers.forEach((g) => {
        if (g.puttCd > 0) g.puttCd -= dt;
        const moving = Math.hypot(g.vx, g.vz) > 0.35;
        let wantPutt = false;

        if (!moving) {
          if (g.seatIdx !== -1) {
            const v = ctrl._readHumanVector3D(g.pilot.id, g.seatIdx, { x: g.bx, z: g.bz });
            if (Math.hypot(v.dx, v.dz) > 0.15) {
              g.aimAng = Math.atan2(v.dx, v.dz);
            } else {
              g.aimAng = Math.atan2(holePos.x - g.bx, holePos.z - g.bz);
            }
            wantPutt = ctrl._consumeDash(g.pilot.id);
          } else {
            g.aimAng = Math.atan2(holePos.x - g.bx, holePos.z - g.bz) + (Math.random() - 0.5) * 0.22;
            if (g.puttCd <= 0) wantPutt = true;
          }

          if (wantPutt && g.puttCd <= 0) {
            g.puttCd = 1.05;
            const pwr = Math.min(18.5, Math.max(10.5, Math.hypot(holePos.x - g.bx, holePos.z - g.bz) * 1.45));
            g.vx = Math.sin(g.aimAng) * pwr;
            g.vz = Math.cos(g.aimAng) * pwr;
            sfx.pongHit();
            ctrl.scene.spawn3DShockwave({ x: g.bx, y: 0.15, z: g.bz }, g.pilot.hex);
          }
        }

        const prevX = g.bx;
        const prevZ = g.bz;
        g.bx += g.vx * dt;
        g.bz += g.vz * dt;
        const drag = Math.pow(0.24, dt);
        g.vx *= drag;
        g.vz *= drag;
        if (Math.hypot(g.vx, g.vz) < 0.25) { g.vx = 0; g.vz = 0; }

        if (Math.abs(g.bx) > W / 2 - 0.65) { g.bx = Math.sign(g.bx) * (W / 2 - 0.65); g.vx *= -0.82; }
        if (Math.abs(g.bz) > D / 2 - 0.65) { g.bz = Math.sign(g.bz) * (D / 2 - 0.65); g.vz *= -0.82; }

        // Proper AABB axis-of-least-penetration bounce (prevents side-hit trapping!)
        bumpers.forEach((bm) => {
          const halfW = bm.w / 2 + 0.44;
          const halfD = bm.d / 2 + 0.44;
          const dx = g.bx - bm.x;
          const dz = g.bz - bm.z;
          const ox = halfW - Math.abs(dx);
          const oz = halfD - Math.abs(dz);
          if (ox > 0 && oz > 0) {
            if (ox < oz) {
              const s = dx >= 0 ? 1 : -1;
              g.bx = bm.x + s * (halfW + 0.04);
              g.vx = Math.abs(g.vx) * s * 0.85;
            } else {
              const s = dz >= 0 ? 1 : -1;
              g.bz = bm.z + s * (halfD + 0.04);
              g.vz = Math.abs(g.vz) * s * 0.85;
            }
            sfx.diceTick();
          }
        });

        // Segment distance check to cup so fast dead-center putts never skip past!
        const segDx = g.bx - prevX;
        const segDz = g.bz - prevZ;
        const segLenSq = segDx * segDx + segDz * segDz;
        let tHole = 1;
        if (segLenSq > 0.0001) {
          tHole = Math.max(0, Math.min(1, ((holePos.x - prevX) * segDx + (holePos.z - prevZ) * segDz) / segLenSq));
        }
        const closestX = prevX + segDx * tHole;
        const closestZ = prevZ + segDz * tHole;

        // Sunk the putt!
        if (Math.hypot(closestX - holePos.x, closestZ - holePos.z) < 1.12) {
          g.pts += 25;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: holePos.x, y: 0.9, z: holePos.z }, 0xffe600, 24);
          ctrl._spawnPopup(holePos.x, 2.5, holePos.z, '⛳ BIRDIE +25!', g.pilot.hex);
          g.bx = g.homeX;
          g.bz = 4.8;
          g.vx = 0;
          g.vz = 0;
          moveHole();
        }

        g.ball.position.set(g.bx, 0.42, g.bz);
        g.aim.visible = !moving;
        g.aim.position.set(g.bx + Math.sin(g.aimAng) * 1.6, 0.12, g.bz + Math.cos(g.aimAng) * 1.6);
        g.aim.rotation.y = g.aimAng;
      });

      ctrl._updateLiveHUD(DURATION - elapsed, golfers.map((g) => ({ name: g.pilot.name, hex: g.pilot.hex, val: `⛳ ${g.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...golfers.map((g) => g.pts));
        const scores = new Map();
        golfers.forEach((g) => scores.set(g.pilot.id, Math.max(15, Math.min(100, Math.round((g.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '⛳ MINI-GOLF COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 50. MAGMA GEYSER HOP (Mario Party / LEGO Party Erupting Vents!) ====================
  VOLCANO_JUMP(ctrl) {
    const DURATION = 30.0;
    const ARENA_R = 13.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 21.0, z: 22.0 }, { x: 0, y: 0.6, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(17.5, pal);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R, ARENA_R * 0.94, 1.1, 36),
      new THREE.MeshStandardMaterial({ map: ctrl._makeFloorTexture('rings', 0x2b120e, 0x1c0a07, 0xff5500), roughness: 0.55 })
    );
    disc.position.y = -0.55;
    // Glowing Molten Magma Caldera Moat + Jagged Obsidian Crags around the back/side perimeter!
    const lavaMoat = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_R - 0.1, ARENA_R + 6.5, 40),
      new THREE.MeshBasicMaterial({ color: 0xff4500, side: THREE.DoubleSide })
    );
    lavaMoat.rotation.x = -Math.PI / 2;
    lavaMoat.position.y = -0.95;
    ctrl.scene.minigameGroup.add(disc, lavaMoat);
    const obsidianMat = new THREE.MeshPhysicalMaterial({ color: 0x1e1b24, emissive: 0x9a3412, emissiveIntensity: 0.22, roughness: 0.45, clearcoat: 0.5, flatShading: true });
    for (let c = 0; c < 7; c++) {
      const ca = -Math.PI * 0.92 + (c / 6) * (Math.PI * 0.84);
      const h = 3.2 + (c % 3) * 1.45;
      const crag = new THREE.Mesh(new THREE.ConeGeometry(1.8 + (c % 2) * 0.5, h, 6), obsidianMat);
      crag.position.set(Math.cos(ca) * (ARENA_R + 2.4), h * 0.42 - 0.8, Math.sin(ca) * (ARENA_R + 2.4));
      crag.rotation.y = c * 0.9;
      ctrl.scene.minigameGroup.add(crag);
    }

    // 7 Glowing Magma Vent Fissures that Telegraph then Erupt!
    const vents = [
      { x: 0, z: 0 },
      { x: 0, z: -5.4 },
      { x: 4.8, z: -2.6 },
      { x: 4.8, z: 2.6 },
      { x: 0, z: 5.4 },
      { x: -4.8, z: 2.6 },
      { x: -4.8, z: -2.6 }
    ].map((v) => {
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xff8800, transparent: true, opacity: 0.45 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.16, 8, 22), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(v.x, 0.1, v.z);
      const colMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.65, 7.2, 12),
        new THREE.MeshBasicMaterial({ color: 0xff3b00, transparent: true, opacity: 0.88 })
      );
      colMesh.position.set(v.x, -4.0, v.z);
      colMesh.visible = false;
      ctrl.scene.minigameGroup.add(ring, colMesh);
      return { ...v, state: 'idle', timer: 1.0 + Math.random() * 2.5, ring, ringMat, colMesh };
    });

    const racers = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2 + 0.3;
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 6.8,
        y: 0.2,
        z: Math.sin(a) * 6.8,
        vx: 0,
        vz: 0,
        dashCd: 0,
        hp: 3,
        invuln: 0,
        alive: true,
        score: 100,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '❤️❤️❤️' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      vents.forEach((v) => {
        v.timer -= dt;
        if (v.state === 'idle' && v.timer <= 0) {
          v.state = 'warn';
          v.timer = 1.15;
          v.ringMat.color.setHex(0xffe600);
          v.ringMat.opacity = 0.95;
        } else if (v.state === 'warn') {
          v.ring.scale.setScalar(1 + Math.sin(elapsed * 26) * 0.14);
          if (v.timer <= 0) {
            v.state = 'erupt';
            v.timer = 1.1;
            v.colMesh.visible = true;
            v.colMesh.position.y = 3.6;
            v.ringMat.color.setHex(0xff2a54);
            sfx.trap();
          }
        } else if (v.state === 'erupt' && v.timer <= 0) {
          v.state = 'idle';
          v.timer = Math.max(1.2, 3.0 - elapsed * 0.07) + Math.random() * 1.4;
          v.colMesh.visible = false;
          v.ring.scale.setScalar(1);
          v.ringMat.color.setHex(0xff8800);
          v.ringMat.opacity = 0.4;
        }
      });

      let aliveCount = 0;
      racers.forEach((r) => {
        const pv = ctrl.scene.playerVisuals[r.pilot.id];
        if (!r.alive) {
          if (pv) pv.group.position.y = -6;
          r.shadow.visible = false;
          return;
        }
        aliveCount++;
        if (r.dashCd > 0) r.dashCd -= dt;
        if (r.invuln > 0) r.invuln -= dt;

        let dx = 0;
        let dz = 0;
        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.25;
            const l = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / l) * 18;
            r.vz += (dz / l) * 18;
            sfx.boost();
          }
        } else {
          vents.forEach((v) => {
            if (v.state !== 'idle') {
              const d = Math.hypot(r.x - v.x, r.z - v.z);
              if (d < 3.4) {
                dx += ((r.x - v.x) / Math.max(0.1, d)) * 2.2;
                dz += ((r.z - v.z) / Math.max(0.1, d)) * 2.2;
              }
            }
          });
          const dc = Math.hypot(r.x, r.z);
          if (dc > ARENA_R * 0.72) { dx -= r.x / dc; dz -= r.z / dc; }
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        r.vx += dx * 30 * dt;
        r.vz += dz * 30 * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x += r.vx * dt;
        r.z += r.vz * dt;
        const dc = Math.hypot(r.x, r.z);
        if (dc > ARENA_R - 0.85) { r.x = (r.x / dc) * (ARENA_R - 0.85); r.z = (r.z / dc) * (ARENA_R - 0.85); }

        if (r.invuln <= 0) {
          for (const v of vents) {
            if (v.state === 'erupt' && Math.hypot(r.x - v.x, r.z - v.z) < 2.05) {
              r.hp -= 1;
              r.invuln = 1.1;
              r.vx += (r.x - v.x) * 6;
              r.vz += (r.z - v.z) * 6;
              sfx.mineExplode();
              ctrl.scene.triggerShake(0.35, 0.18);
              ctrl.scene.spawn3DBurst({ x: r.x, y: 1.2, z: r.z }, 0xff5500, 20);
              ctrl._spawnPopup(r.x, 2.5, r.z, r.hp <= 0 ? '🌋 KO!' : '🔥 SCORCHED!', '#ff2a54');
              if (r.hp <= 0) {
                r.alive = false;
                r.score = Math.round(16 + (elapsed / DURATION) * 74);
              }
              break;
            }
          }
        }

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: r.alive ? '❤️'.repeat(r.hp) : 'OUT!', out: !r.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.alive ? Math.min(100, 82 + r.hp * 6) : r.score));
        ctrl._finishPartyMatch(scores, '🌋 MAGMA GEYSER COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 51. ALIEN TRACTOR-BEAM DODGE (Mario Party / Pummel UFO Abduction!) ====================
  UFO_ABDUCTION(ctrl) {
    const DURATION = 30.0;
    const W = 25.0;
    const D = 19.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.5, z: 23.0 }, { x: 0, y: 0.6, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x15803d, deckAlt: 0x166534, rim: 0x4ade80 }, 'pitch');
    ctrl._buildStadiumBackdrop(19.0, pal);

    // Midnight Alien Crop-Circle Farm: Glowing Crop Rings + Golden Hay Bales + Wooden Ranch Fence & Farm Silo!
    for (const cr of [3.2, 6.2]) {
      const cropRing = new THREE.Mesh(
        new THREE.RingGeometry(cr - 0.18, cr + 0.18, 40),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
      );
      cropRing.rotation.x = -Math.PI / 2;
      cropRing.position.y = 0.04;
      ctrl.scene.minigameGroup.add(cropRing);
    }
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.85 });
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
    [[-10.8, -8.2], [10.8, -8.2], [-11.5, 0], [11.5, 0]].forEach(([hx, hz]) => {
      const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.35, 14), hayMat);
      bale.rotation.z = Math.PI / 2;
      bale.position.set(hx, 0.82, hz);
      ctrl.scene.minigameGroup.add(bale);
    });
    for (let fx = -10; fx <= 10; fx += 4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.45, 0.28), fenceMat);
      post.position.set(fx, 0.72, -D / 2 - 0.55);
      ctrl.scene.minigameGroup.add(post);
    }
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(W, 0.16, 0.16), fenceMat);
    railTop.position.set(0, 1.15, -D / 2 - 0.55);
    const railMid = railTop.clone();
    railMid.position.y = 0.65;
    // Far-back cylindrical Farm Silo landmark
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.75, 5.2, 16), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 }));
    silo.position.set(-8.8, 2.6, -D / 2 - 2.6);
    const siloDome = new THREE.Mesh(new THREE.SphereGeometry(1.72, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.3 }));
    siloDome.position.set(-8.8, 5.2, -D / 2 - 2.6);
    ctrl.scene.minigameGroup.add(railTop, railMid, silo, siloDome);

    // 3 Hovering Neon 3D UFO Saucers sweeping green Tractor Beams!
    const ufos = [0, 1, 2].map((i) => {
      const grp = new THREE.Group();
      const saucer = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 2.1, 0.55, 16),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x00ff9d, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.2 })
      );
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 1.3 })
      );
      dome.position.y = 0.35;
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(2.1, 6.2, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x00ff9d, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = -3.1;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.14, 8, 22),
        new THREE.MeshBasicMaterial({ color: 0x00ff9d })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -6.0;
      grp.add(saucer, dome, beam, ring);
      grp.position.set((i - 1) * 5.2, 6.2, 0);
      ctrl.scene.minigameGroup.add(grp);
      return { x: (i - 1) * 5.2, z: 0, vx: (i % 2 === 0 ? 1 : -1) * 4.8, vz: (i === 1 ? -1 : 1) * 4.2, grp };
    });

    const runners = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.4,
      y: 0.2,
      z: 4.5,
      vx: 0,
      vz: 0,
      dashCd: 0,
      pts: 100,
      abducted: false,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    const syncStart = () => {
      runners.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '🛸 100' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      const speedMult = 1 + elapsed * 0.035;

      ufos.forEach((u) => {
        u.x += u.vx * speedMult * dt;
        u.z += u.vz * speedMult * dt;
        if (Math.abs(u.x) > W / 2 - 2.1) { u.x = Math.sign(u.x) * (W / 2 - 2.1); u.vx *= -1; }
        if (Math.abs(u.z) > D / 2 - 2.1) { u.z = Math.sign(u.z) * (D / 2 - 2.1); u.vz *= -1; }
        u.grp.position.set(u.x, 6.2 + Math.sin(elapsed * 4) * 0.2, u.z);
        u.grp.rotation.y += dt * 1.8;
      });

      runners.forEach((r) => {
        if (r.dashCd > 0) r.dashCd -= dt;
        let dx = 0;
        let dz = 0;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.25;
            const l = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / l) * 18;
            r.vz += (dz / l) * 18;
            sfx.boost();
          }
        } else {
          ufos.forEach((u) => {
            const d = Math.hypot(r.x - u.x, r.z - u.z);
            if (d < 4.5) {
              dx += ((r.x - u.x) / Math.max(0.1, d)) * 2.5;
              dz += ((r.z - u.z) / Math.max(0.1, d)) * 2.5;
            }
          });
          if (Math.abs(r.x) > W / 2 - 2.5) dx -= Math.sign(r.x) * 1.2;
          if (Math.abs(r.z) > D / 2 - 2.5) dz -= Math.sign(r.z) * 1.2;
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        const inBeam = ufos.some((u) => Math.hypot(r.x - u.x, r.z - u.z) < 2.2);
        const moveScale = inBeam ? 0.55 : 1.0;
        r.vx += dx * 32 * moveScale * dt;
        r.vz += dz * 32 * moveScale * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, r.z + r.vz * dt));

        if (inBeam) {
          r.pts = Math.max(10, r.pts - 18 * dt);
          r.y = THREE.MathUtils.lerp(r.y, 1.9, dt * 6);
          if (!r.abducted) {
            r.abducted = true;
            sfx.trap();
            ctrl._spawnPopup(r.x, 3.0, r.z, '🛸 BEAMED!', '#00ff9d');
          }
        } else {
          r.abducted = false;
          r.y = THREE.MathUtils.lerp(r.y, 0.2, dt * 8);
        }

        ctrl._syncMech3D(r, dt, r.y);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, Math.max(0, r.y - 0.2));
      });

      ctrl._updateLiveHUD(DURATION - elapsed, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `🛸 ${Math.round(r.pts)}` })));

      if (elapsed >= DURATION) {
        const scores = new Map();
        runners.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round(r.pts)))));
        ctrl._finishPartyMatch(scores, '🛸 UFO DODGE COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 52. 3D ARCADE HOOP SHOOTOUT (Mario Party Basketball / LEGO Hoops!) ====================
  HOOP_SHOOTOUT(ctrl) {
    const DURATION = 25.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 11.5, z: 18.2 }, { x: 0, y: 3.4, z: -2.0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(19.0, 12.0, pal, 'court');
    ctrl._buildStadiumBackdrop(15.5, pal);

    // 4 Side-by-Side Moving 3D Arcade Glass-Backboard Hoops with Steel Stanchions & Mesh Nets!
    const shooters = ctrl.allPilots.map((p, i) => {
      const lx = (i - 1.5) * 4.2;
      const hoop = new THREE.Group();
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 5.2, 10),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.72 })
      );
      pole.position.set(0, -2.5, -0.45);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(2.7, 1.8, 0.18),
        new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.12, metalness: 0.08, clearcoat: 1.0 })
      );
      const sqBorder = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.85, 0.22),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.45 })
      );
      sqBorder.position.set(0, -0.18, 0.02);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.11, 10, 22),
        new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.22, metalness: 0.45, clearcoat: 0.85 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, -0.42, 0.85);
      const net = new THREE.Mesh(
        new THREE.CylinderGeometry(0.74, 0.46, 1.15, 12, 3, true),
        new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.8 })
      );
      net.position.set(0, -1.0, 0.85);
      hoop.add(pole, board, sqBorder, rim, net);
      hoop.position.set(lx, 5.2, -4.6);
      ctrl.scene.minigameGroup.add(hoop);

      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(lx, 0.25, 4.0);
        pv.group.rotation.set(0, Math.PI, 0);
      }

      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        baseX: lx,
        x: lx,
        hoopX: lx,
        shootCd: 0.35,
        pts: 0,
        hoop
      };
    });

    const balls = [];
    const sharedBallGeo = new THREE.SphereGeometry(0.45, 12, 10);
    const shootBall = (s) => {
      s.shootCd = 0.65;
      const m = new THREE.Mesh(
        sharedBallGeo,
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: s.pilot.color, emissiveIntensity: 0.55, roughness: 0.35 })
      );
      m.position.set(s.x, 1.8, 3.5);
      ctrl.scene.minigameGroup.add(m);
      // High rainbow arc that peaks above the rim and drops downward through z = -3.75, y ≈ 4.85!
      balls.push({ owner: s, x: s.x, y: 1.8, z: 3.5, vy: 12.2, vz: -11.5, scored: false, mesh: m });
      sfx.click();
    };

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, shooters.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: '🏀 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      shooters.forEach((s, idx) => {
        if (s.shootCd > 0) s.shootCd -= dt;
        s.hoopX = s.baseX + Math.sin(elapsed * 1.9 + idx * 1.5) * 1.25;
        s.hoop.position.x = s.hoopX;

        let moveX = 0;
        let wantShoot = false;
        if (s.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(s.pilot.id, s.seatIdx, { x: s.x, z: 4.0 });
          moveX = v.dx;
          wantShoot = ctrl._consumeDash(s.pilot.id);
        } else {
          moveX = Math.sign(s.hoopX - s.x) * 0.85;
          if (Math.abs(s.hoopX - s.x) < 0.55 && s.shootCd <= 0) wantShoot = true;
        }

        s.x = Math.max(s.baseX - 1.6, Math.min(s.baseX + 1.6, s.x + moveX * 6.5 * dt));
        if (wantShoot && s.shootCd <= 0) shootBall(s);
        const pv = ctrl.scene.playerVisuals[s.pilot.id];
        if (pv) pv.group.position.set(s.x, 0.25, 4.0);
      });

      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        const prevZ = b.z;
        const prevY = b.y;
        b.vy -= 20.5 * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.mesh.position.set(b.x, b.y, b.z);
        b.mesh.rotation.x -= dt * 11;

        // Interpolated swish check across the rim plane z = -3.75 (lag-proof!)
        const crossedRim = prevZ >= -3.1 && b.z <= -4.35;
        const nearRimZ = Math.abs(b.z - -3.75) < 0.72 || crossedRim;
        const rimY = crossedRim ? (prevY + b.y) * 0.5 : b.y;
        if (!b.scored && nearRimZ && Math.abs(rimY - 4.85) < 1.2 && Math.abs(b.x - b.owner.hoopX) < 0.98) {
          b.scored = true;
          b.owner.pts += 15;
          // Guide ball cleanly downward through the net on swish!
          b.vz *= 0.25;
          b.vy = Math.min(b.vy, -3.5);
          sfx.coin();
          ctrl.scene.spawn3DBurst({ x: b.owner.hoopX, y: 4.9, z: -3.75 }, 0xffe600, 16);
          ctrl._spawnPopup(b.owner.hoopX, 6.2, -3.5, '🏀 SWISH +15!', b.owner.pilot.hex);
        }

        if (b.y < -1 || b.z < -7.5) {
          ctrl.scene.minigameGroup.remove(b.mesh);
          b.mesh.material?.dispose?.();
          balls.splice(i, 1);
        }
      }

      ctrl._updateLiveHUD(DURATION - elapsed, shooters.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: `🏀 ${s.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...shooters.map((s) => s.pts));
        const scores = new Map();
        shooters.forEach((s) => scores.set(s.pilot.id, Math.max(15, Math.min(100, Math.round((s.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🏀 HOOP SHOOTOUT COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 53. LEGO SKY-STACK TOWER DROP (LEGO Party Precision Stacker w/ Rising Cam & Physics!) ====================
  BRICK_TOWER(ctrl) {
    const DURATION = 30.0;
    const BRICK_H = 0.78;
    const BASE_W = 2.4;
    const SWING_AMP = 2.65;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 9.4, z: 22.8 }, { x: 0, y: 3.4, z: -1.5 }, ctrl.allPilots);
    ctrl._buildArenaFloor(25.0, 11.0, { ...pal, deck: 0x334155, deckAlt: 0x1e293b, rim: 0xfacc15 }, 'rings');
    ctrl._buildStadiumBackdrop(19.5, pal);

    // Helper: Build a Glossy Clearcoat 3D LEGO Brick with raised cylindrical top studs!
    const studGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 10);
    const makeLegoBrick = (width, colorHex, glow = 0.28) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshPhysicalMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: glow,
        roughness: 0.18,
        metalness: 0.12,
        clearcoat: 0.95,
        clearcoatRoughness: 0.08
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(width, BRICK_H, 1.85), mat);
      body.castShadow = true;
      body.receiveShadow = true;
      g.add(body);
      const cols = Math.max(1, Math.min(4, Math.round(width / 0.62)));
      for (let c = 0; c < cols; c++) {
        const sx = cols === 1 ? 0 : -width * 0.34 + (c / (cols - 1)) * (width * 0.68);
        for (const sz of [-0.46, 0.46]) {
          const st = new THREE.Mesh(studGeo, mat);
          st.position.set(sx, BRICK_H * 0.5 + 0.07, sz);
          g.add(st);
        }
      }
      g.userData.width = width;
      return g;
    };

    const cableMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
    const hookMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.2, clearcoat: 0.9 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.35 });
    const fallingPieces = [];

    const stackers = ctrl.allPilots.map((p, i) => {
      const bx = (i - 1.5) * 5.8;
      // Construction baseplate under each tower
      const pad = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 2.5), padMat);
      pad.position.set(bx, 0.08, -1.5);
      ctrl.scene.minigameGroup.add(pad);

      // Tower container pivots from the foundation so real overhang torque visibly wobbles the whole stack!
      const towerGroup = new THREE.Group();
      towerGroup.position.set(bx, 0.16, -1.5);
      const base = makeLegoBrick(BASE_W, p.color, 0.22);
      base.position.set(0, BRICK_H * 0.5, 0);
      towerGroup.add(base);
      ctrl.scene.minigameGroup.add(towerGroup);

      // Overhead swinging crane assembly (cable + yellow spreader hook + current brick)
      const craneGroup = new THREE.Group();
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 6.2, 8), cableMat);
      cable.position.y = 3.55;
      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.45), hookMat);
      hook.position.y = BRICK_H * 0.5 + 0.22;
      const swayerBrick = makeLegoBrick(BASE_W, p.color, 0.65);
      craneGroup.add(cable, hook, swayerBrick);
      craneGroup.position.set(bx, BRICK_H * 2.4, -1.5);
      ctrl.scene.minigameGroup.add(craneGroup);

      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(bx, 0.25, 2.7);
        pv.group.rotation.set(0, Math.PI, 0);
      }

      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        baseX: bx,
        topLocalX: 0,
        curWidth: BASE_W,
        level: 1,
        combo: 0,
        wobble: 0,
        wobblePhase: i * 1.1,
        swayClock: i * 1.4,
        dropCd: 0.35,
        pts: 0,
        towerGroup,
        layers: [base],
        craneGroup,
        swayerBrick
      };
    });

    const rebuildSwayerBrick = (s) => {
      s.craneGroup.remove(s.swayerBrick);
      s.swayerBrick = makeLegoBrick(s.curWidth, s.pilot.color, 0.65);
      s.craneGroup.add(s.swayerBrick);
    };

    const spawnFallingBrick = (x, y, z, width, colorHex, vx, rotZ) => {
      const m = makeLegoBrick(Math.max(0.32, width), colorHex, 0.35);
      m.position.set(x, y, z);
      ctrl.scene.minigameGroup.add(m);
      fallingPieces.push({ mesh: m, vx, vy: 1.4, vz: (Math.random() - 0.5) * 1.8, rotZ, life: 2.2 });
    };

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, stackers.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: '🧱 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      // Update physically tumbling missed bricks & sheared overhang shards
      for (let fi = fallingPieces.length - 1; fi >= 0; fi--) {
        const f = fallingPieces[fi];
        f.life -= dt;
        f.vy -= 26 * dt;
        f.mesh.position.x += f.vx * dt;
        f.mesh.position.y += f.vy * dt;
        f.mesh.position.z += f.vz * dt;
        f.mesh.rotation.z += f.rotZ * dt;
        f.mesh.rotation.x += f.rotZ * 0.45 * dt;
        if (f.life <= 0 || f.mesh.position.y < -8) {
          ctrl.scene.minigameGroup.remove(f.mesh);
          fallingPieces.splice(fi, 1);
        }
      }

      let maxTopY = 1.6;
      stackers.forEach((s) => {
        if (s.dropCd > 0) s.dropCd -= dt;
        const spd = 2.5 + Math.min(2.6, s.level * 0.17);
        s.swayClock += dt * spd;
        // Swing extends well PAST both edges of the top brick (±2.65 units) so timing truly matters!
        const topWorldX = s.baseX + s.topLocalX;
        const curX = topWorldX + Math.sin(s.swayClock) * SWING_AMP;
        const targetY = 0.16 + s.level * BRICK_H + 1.45;
        s.craneGroup.position.set(curX, targetY, -1.5);
        // Subtle pendulum tilt on the swinging crane brick
        s.craneGroup.rotation.z = -Math.cos(s.swayClock) * 0.12;

        // Real tower wobble physics driven by accumulated off-center overhang torque!
        s.wobblePhase += dt * (2.8 + Math.min(2.4, Math.abs(s.wobble) * 1.6));
        const swayLean = Math.sin(s.wobblePhase) * Math.min(0.18, Math.abs(s.wobble) * 0.095) + s.wobble * 0.04;
        s.towerGroup.rotation.z = THREE.MathUtils.lerp(s.towerGroup.rotation.z, -swayLean, Math.min(1, dt * 8));

        const topY = 0.16 + s.level * BRICK_H;
        if (topY > maxTopY) maxTopY = topY;

        let wantDrop = false;
        if (s.seatIdx !== -1) {
          wantDrop = ctrl._consumeDash(s.pilot.id);
        } else if (s.dropCd <= 0 && Math.abs(curX - topWorldX) < 0.46 && Math.random() < 0.24) {
          wantDrop = true;
        }

        if (wantDrop && s.dropCd <= 0) {
          s.dropCd = 0.42;
          const signedErr = curX - topWorldX;
          const absErr = Math.abs(signedErr);
          const maxAllowed = s.curWidth * 0.92;

          if (absErr >= maxAllowed) {
            // COMPLETE MISS! Brick plummets past the edge with spin & gravity!
            s.combo = 0;
            sfx.trap();
            ctrl.scene.triggerShake(0.32, 0.18);
            spawnFallingBrick(curX, targetY, -1.5, s.curWidth, s.pilot.color, Math.sign(signedErr || 1) * 2.4, -Math.sign(signedErr || 1) * 5.2);
            ctrl._spawnPopup(curX, targetY + 0.9, -1.1, '💥 MISSED EDGE!', '#ff2a54');
          } else {
            const perfect = absErr < 0.24;
            let newWidth = s.curWidth;
            let newLocalX = s.topLocalX;

            if (perfect) {
              s.combo += 1;
              // Perfect drop snaps cleanly, steadies wobble, and slightly widens on a 3x streak!
              s.wobble *= 0.55;
              if (s.combo >= 3) newWidth = Math.min(BASE_W, s.curWidth + 0.16);
              const gain = 22 + Math.min(18, (s.combo - 1) * 5);
              s.pts += gain;
              sfx.star();
              ctrl._spawnPopup(topWorldX, topY + 1.5, -1.1, s.combo >= 2 ? `🎯 PERFECT x${s.combo} +${gain}!` : `🎯 PERFECT +${gain}!`, '#ffe600');
            } else {
              // Real overhang trim + torque wobble physics!
              s.combo = 0;
              const overlap = Math.max(0.56, s.curWidth - absErr);
              const overhang = Math.max(0.25, s.curWidth - overlap);
              newLocalX = s.topLocalX + signedErr * 0.5;
              newWidth = overlap;
              s.wobble += signedErr * 0.42;

              // Shear off the overhanging chunk so players SEE the excess slice tumble down!
              const shardX = curX + Math.sign(signedErr) * (overlap * 0.5 + overhang * 0.35);
              spawnFallingBrick(shardX, topY + BRICK_H * 0.5, -1.5, overhang, s.pilot.color, Math.sign(signedErr) * 3.1, -Math.sign(signedErr) * 6.5);

              const gain = 10;
              s.pts += gain;
              sfx.coin();
              const warn = Math.abs(s.wobble) > 1.05 ? ' ⚠️ WOBBLY!' : '';
              ctrl._spawnPopup(s.baseX + newLocalX, topY + 1.5, -1.1, `🧱 +${gain}${warn}`, warn ? '#f97316' : s.pilot.hex);
            }

            // Place the sculpted LEGO brick onto the tower!
            const placed = makeLegoBrick(newWidth, perfect ? 0xffe600 : s.pilot.color, perfect ? 0.55 : 0.28);
            placed.position.set(newLocalX, s.level * BRICK_H + BRICK_H * 0.5, 0);
            s.towerGroup.add(placed);
            s.layers.push(placed);
            s.topLocalX = newLocalX;
            s.curWidth = newWidth;
            s.level += 1;
            ctrl.scene.spawn3DBurst({ x: s.baseX + newLocalX, y: topY + BRICK_H, z: -1.5 }, perfect ? 0xffe600 : s.pilot.color, perfect ? 18 : 10);

            // Check Tipping / Collapse Physics if accumulated off-center wobble goes past critical!
            if (Math.abs(s.wobble) > 1.55 && s.layers.length > 3) {
              const dropCount = Math.min(3, s.layers.length - 1);
              const tipDir = Math.sign(s.wobble || 1);
              for (let k = 0; k < dropCount; k++) {
                const popped = s.layers.pop();
                if (!popped) break;
                const wy = 0.16 + popped.position.y;
                const wx = s.baseX + popped.position.x;
                s.towerGroup.remove(popped);
                spawnFallingBrick(wx, wy, -1.5, popped.userData.width || 1.4, s.pilot.color, tipDir * (2.6 + k * 1.1), -tipDir * (5.5 + k));
                s.level = Math.max(1, s.level - 1);
              }
              const newTop = s.layers[s.layers.length - 1];
              s.topLocalX = newTop ? newTop.position.x : 0;
              s.curWidth = newTop ? (newTop.userData.width || BASE_W) : BASE_W;
              s.wobble *= 0.22;
              s.pts = Math.max(0, s.pts - 18);
              sfx.trap();
              ctrl.scene.triggerShake(0.6, 0.3);
              ctrl._spawnPopup(s.baseX + s.topLocalX, 0.16 + s.level * BRICK_H + 1.8, -1.0, '💥 TOWER TOPPLED! -18!', '#ff2a54');
            }
            rebuildSwayerBrick(s);
          }
        }
      });

      // Smoothly elevate the 3D camera as the tallest tower climbs skyward so the crane brick NEVER leaves the screen!
      if (ctrl.scene.minigameCamera) {
        const wantCamY = Math.max(9.4, maxTopY + 5.8);
        const wantLookY = Math.max(3.4, maxTopY + 0.5);
        ctrl.scene.minigameCamera.pos.y = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.pos.y, wantCamY, Math.min(1, dt * 4.2));
        ctrl.scene.minigameCamera.look.y = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.look.y, wantLookY, Math.min(1, dt * 4.2));
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        stackers.map((s) => ({
          name: s.pilot.name,
          hex: s.pilot.hex,
          val: `🧱 F${s.level} · ${s.pts}`
        }))
      );

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...stackers.map((s) => s.pts));
        const scores = new Map();
        stackers.forEach((s) => scores.set(s.pilot.id, Math.max(15, Math.min(100, Math.round((s.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🧱 SKY-STACK TOWER COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 54. GLADIATOR SWORD-SPIN RING (Mario Party / Pummel Melee Ring-Out!) ====================
  SUMO_BLADE(ctrl) {
    const DURATION = 28.0;
    const ARENA_R = 12.6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 20.5, z: 21.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(17.5, pal);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R, ARENA_R * 0.9, 1.1, 36),
      new THREE.MeshStandardMaterial({ map: ctrl._makeFloorTexture('rings', pal.deck, pal.deckAlt, 0xff2a54), roughness: 0.35 })
    );
    disc.position.y = -0.55;
    ctrl.scene.minigameGroup.add(disc);
    // Traditional Samurai Dojo Crimson Torii Gate & Warm Paper Lanterns behind the Blade Ring!
    const toriiRed = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.28, clearcoat: 0.78 });
    const toriiDark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });
    [-4.6, 4.6].forEach((tx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 7.6, 12), toriiRed);
      col.position.set(tx, 3.8, -ARENA_R - 1.4);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.95, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      lantern.position.set(tx * 1.35, 3.6, -ARENA_R - 0.8);
      ctrl.scene.minigameGroup.add(col, lantern);
    });
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.75, 1.15), toriiDark);
    kasagi.position.set(0, 7.65, -ARENA_R - 1.4);
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.48, 0.65), toriiRed);
    nuki.position.set(0, 6.2, -ARENA_R - 1.4);
    ctrl.scene.minigameGroup.add(kasagi, nuki);

    const warriors = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2 + 0.4;
      const slashRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.14, 8, 24),
        new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.9 })
      );
      slashRing.rotation.x = Math.PI / 2;
      slashRing.visible = false;
      ctrl.scene.minigameGroup.add(slashRing);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 5.2,
        y: 0.2,
        z: Math.sin(a) * 5.2,
        vx: 0,
        vy: 0,
        vz: 0,
        spinCd: 0,
        spinAnim: 0,
        kos: 0,
        alive: true,
        score: 100,
        slashRing,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      warriors.forEach((w) => {
        ctrl._syncMech3D(w, 0.016, 0.2);
        ctrl._syncDropShadow(w.shadow, w.x, w.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, warriors.map((w) => ({ name: w.pilot.name, hex: w.pilot.hex, val: '⚔️ IN' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      let aliveCount = 0;

      warriors.forEach((w) => {
        const pv = ctrl.scene.playerVisuals[w.pilot.id];
        if (!w.alive) {
          w.vy -= 26 * dt;
          w.y += w.vy * dt;
          if (pv) pv.group.position.set(w.x, w.y, w.z);
          w.shadow.visible = false;
          w.slashRing.visible = false;
          return;
        }
        if (w.spinCd > 0) w.spinCd -= dt;
        if (w.spinAnim > 0) w.spinAnim -= dt;

        let dx = 0;
        let dz = 0;
        let wantSpin = false;

        if (w.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(w.pilot.id, w.seatIdx, w);
          dx = v.dx;
          dz = v.dz;
          wantSpin = ctrl._consumeDash(w.pilot.id);
        } else {
          const foe = warriors.find((o) => o !== w && o.alive && !ctrl.areTeammates(w.pilot, o.pilot));
          if (foe) {
            const ox = foe.x - w.x, oz = foe.z - w.z;
            const d = Math.max(0.1, Math.hypot(ox, oz));
            dx = ox / d;
            dz = oz / d;
            if (d < 2.8 && w.spinCd <= 0) wantSpin = true;
          }
          const dc = Math.hypot(w.x, w.z);
          if (dc > ARENA_R * 0.72) { dx -= (w.x / dc) * 1.4; dz -= (w.z / dc) * 1.4; }
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        if (wantSpin && w.spinCd <= 0) {
          w.spinCd = 0.95;
          w.spinAnim = 0.28;
          sfx.boost();
          warriors.forEach((o) => {
            if (o === w || !o.alive || ctrl.areTeammates(w.pilot, o.pilot)) return;
            const od = Math.hypot(o.x - w.x, o.z - w.z);
            if (od > 0.01 && od < 3.1) {
              o.vx += ((o.x - w.x) / od) * 21;
              o.vz += ((o.z - w.z) / od) * 21;
              sfx.pongHit();
              ctrl.scene.spawn3DBurst({ x: o.x, y: 1.0, z: o.z }, w.pilot.color, 16);
              ctrl._spawnPopup(o.x, 2.5, o.z, '⚔️ SLASH!', w.pilot.hex);
            }
          });
        }

        w.vx += dx * 28 * dt;
        w.vz += dz * 28 * dt;
        w.vx *= Math.pow(0.12, dt);
        w.vz *= Math.pow(0.12, dt);
        w.x += w.vx * dt;
        w.z += w.vz * dt;

        w.slashRing.visible = w.spinAnim > 0;
        w.slashRing.position.set(w.x, 0.9, w.z);
        w.slashRing.rotation.z += dt * 18;

        if (Math.hypot(w.x, w.z) > ARENA_R + 0.35) {
          w.alive = false;
          w.vy = 3.2;
          w.score = Math.round(16 + (elapsed / DURATION) * 74);
          sfx.mineExplode();
          ctrl._spawnPopup(w.x, 2.4, w.z, '💥 RING OUT!', '#ff2a54');
        } else {
          aliveCount++;
          ctrl._syncMech3D(w, dt, 0.2);
          ctrl._syncDropShadow(w.shadow, w.x, w.z, 0);
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        warriors.map((w) => ({ name: w.pilot.name, hex: w.pilot.hex, val: w.alive ? '⚔️ IN' : 'OUT!', out: !w.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        warriors.forEach((w) => scores.set(w.pilot.id, w.alive ? (aliveCount === 1 ? 100 : 92) : w.score));
        ctrl._finishPartyMatch(scores, '⚔️ GLADIATOR RING COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 55. CYBER-FREEWAY CROSSY DASH (Mario Party / LEGO Frogger Crossing!) ====================
  TRAFFIC_FROGGER(ctrl) {
    const DURATION = 30.0;
    const W = 25.0;
    const D = 19.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.5, z: 23.0 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x1e293b, deckAlt: 0x0f172a, rim: 0xffe600 }, 'track');
    ctrl._buildStadiumBackdrop(19.0, pal);

    // Toy City Highway Props: Raised Sidewalk Curbs + Dashed Lane Stripes + Back Streetlamp Poles!
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55 });
    [-6.9, 6.9].forEach((cz) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.22, 2.4), curbMat);
      curb.position.set(0, 0.08, cz);
      ctrl.scene.minigameGroup.add(curb);
    });
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    [-2.8, 0.0, 2.8].forEach((dz) => {
      for (let dx = -10; dx <= 10; dx += 3.2) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.2), dashMat);
        dash.position.set(dx, 0.03, dz);
        ctrl.scene.minigameGroup.add(dash);
      }
    });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    [-9.0, 0.0, 9.0].forEach((lx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.4, 10), poleMat);
      pole.position.set(lx, 2.2, -D / 2 - 0.65);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      lamp.position.set(lx, 4.45, -D / 2 - 0.35);
      ctrl.scene.minigameGroup.add(pole, lamp);
    });

    // 4 Lanes of Zooming 3D Neon Hover-Trucks!
    const LANES = [
      { z: -4.2, dir: 1, spd: 9.5, col: 0xff2a54 },
      { z: -1.4, dir: -1, spd: 11.5, col: 0x00e5ff },
      { z: 1.4, dir: 1, spd: 10.5, col: 0xf97316 },
      { z: 4.2, dir: -1, spd: 8.8, col: 0xbd00ff }
    ];
    const cars = [];
    LANES.forEach((ln) => {
      for (let i = 0; i < 3; i++) {
        const cx = -W / 2 + i * 7.2 + Math.random() * 2.0;
        const m = createToyTruck3D(ln.col, ln.dir);
        m.position.set(cx, 0.0, ln.z);
        ctrl.scene.minigameGroup.add(m);
        cars.push({ x: cx, z: ln.z, vx: ln.dir * ln.spd, mesh: m });
      }
    });

    const crossers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.5,
      y: 0.2,
      z: 6.4,
      vx: 0,
      vz: 0,
      dashCd: 0,
      goalNorth: true,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    const syncStart = () => {
      crossers.forEach((c) => {
        ctrl._syncMech3D(c, 0.016, 0.2);
        ctrl._syncDropShadow(c.shadow, c.x, c.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, crossers.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: '🚗 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      cars.forEach((car) => {
        car.x += car.vx * dt;
        if (car.x > W / 2 + 2.5) car.x = -W / 2 - 2.5;
        if (car.x < -W / 2 - 2.5) car.x = W / 2 + 2.5;
        car.mesh.position.x = car.x;
      });

      crossers.forEach((c) => {
        if (c.dashCd > 0) c.dashCd -= dt;
        let dx = 0;
        let dz = 0;
        if (c.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(c.pilot.id, c.seatIdx, c);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(c.pilot.id) && c.dashCd <= 0) {
            c.dashCd = 1.2;
            const l = Math.max(0.1, Math.hypot(dx, dz));
            c.vx += (dx / l) * 16;
            c.vz += (dz / l) * 16;
            sfx.boost();
          }
        } else {
          const wantZ = c.goalNorth ? -6.4 : 6.4;
          const dirZ = Math.sign(wantZ - c.z);
          const blocked = cars.some((car) => Math.abs(car.z - (c.z + dirZ * 1.8)) < 1.2 && Math.abs(car.x - c.x) < 3.2);
          dz = blocked ? 0 : dirZ;
        }

        c.vx += dx * 30 * dt;
        c.vz += dz * 30 * dt;
        c.vx *= Math.pow(0.1, dt);
        c.vz *= Math.pow(0.1, dt);
        c.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, c.x + c.vx * dt));
        c.z = Math.max(-6.6, Math.min(6.6, c.z + c.vz * dt));

        // Hit by speeding hover-truck -> knocked back to starting shoulder!
        for (const car of cars) {
          if (Math.abs(c.x - car.x) < 1.65 && Math.abs(c.z - car.z) < 1.1) {
            c.z = c.goalNorth ? 6.4 : -6.4;
            sfx.mineExplode();
            ctrl.scene.triggerShake(0.32, 0.16);
            ctrl.scene.spawn3DBurst({ x: c.x, y: 1.0, z: car.z }, 0xff2a54, 16);
            ctrl._spawnPopup(c.x, 2.4, car.z, '🚗 HONK!', '#ff2a54');
            break;
          }
        }

        if (c.goalNorth && c.z <= -5.8) {
          c.goalNorth = false;
          c.pts += 25;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: c.x, y: 1.2, z: c.z }, 0xffe600, 18);
          ctrl._spawnPopup(c.x, 2.5, c.z, '🏁 CROSS +25!', c.pilot.hex);
        } else if (!c.goalNorth && c.z >= 5.8) {
          c.goalNorth = true;
          c.pts += 25;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: c.x, y: 1.2, z: c.z }, 0xffe600, 18);
          ctrl._spawnPopup(c.x, 2.5, c.z, '🏁 RETURN +25!', c.pilot.hex);
        }

        ctrl._syncMech3D(c, dt, 0.2);
        ctrl._syncDropShadow(c.shadow, c.x, c.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, crossers.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: `🚗 ${c.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...crossers.map((c) => c.pts));
        const scores = new Map();
        crossers.forEach((c) => scores.set(c.pilot.id, Math.max(15, Math.min(100, Math.round((c.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🚗 CYBER-FREEWAY COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 56. 3D SKY-ROCKET DETONATOR (Mario Party / LEGO Fireworks Pop!) ====================
  FIREWORK_POP(ctrl) {
    const DURATION = 24.0;
    const W = 16.0;
    const H = 10.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 6.5, z: 18.8 }, { x: 0, y: 4.8, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Glowing Night-Sky Launch Stage
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(W + 3, 0.8, 5.0),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: pal.rim, emissiveIntensity: 0.2 })
    );
    floor.position.set(0, -0.4, 0);
    ctrl.scene.minigameGroup.add(floor);
    // Festival Waterfront Pyrotechnic Mortar Launch Tubes & Glowing Festival Lantern Posts!
    const tubeMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.82, roughness: 0.2, clearcoat: 0.9 });
    for (let mx = -6.5; mx <= 6.5; mx += 2.6) {
      const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.25, 12), tubeMat);
      mortar.position.set(mx, 0.62, -1.35);
      ctrl.scene.minigameGroup.add(mortar);
    }
    [-8.6, 8.6].forEach((lx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.6, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      pole.position.set(lx, 2.3, -1.6);
      const lant = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff2a54 }));
      lant.position.set(lx, 4.8, -1.6);
      ctrl.scene.minigameGroup.add(pole, lant);
    });

    // 4 Player Crosshair Reticules steering across the night sky!
    const poppers = ctrl.allPilots.map((p, i) => {
      const sx = (i - 1.5) * 3.4;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(sx, 0.25, 1.4);
        pv.group.rotation.set(0, Math.PI, 0);
      }
      const ret = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.14, 8, 22),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      ret.position.set(sx, 4.5, 0.3);
      ctrl.scene.minigameGroup.add(ret);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        y: 4.5,
        popCd: 0,
        pts: 0,
        ret
      };
    });

    const rockets = [];
    const spawnRocket = () => {
      const r = Math.random();
      const kind = r < 0.25 ? 'gold' : r < 0.44 ? 'dud' : 'neon';
      const col = kind === 'gold' ? 0xffe600 : kind === 'dud' ? 0x64748b : [0x00e5ff, 0xff2a54, 0x00ff9d, 0xbd00ff][Math.floor(Math.random() * 4)];
      const rx = (Math.random() - 0.5) * (W - 2.4);
      const mesh = kind === 'gold'
        ? createStar3D(0xffe600, 1.18)
        : createRocket3D(col, kind === 'dud');
      mesh.position.set(rx, 0.2, 0);
      ctrl.scene.minigameGroup.add(mesh);
      rockets.push({ kind, col, x: rx, y: 0.2, vy: 4.2 + Math.random() * 3.4, val: kind === 'gold' ? 24 : kind === 'dud' ? -10 : 12, mesh });
    };

    let elapsed = 0;
    let spawnCd = 0.25;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, poppers.map((p) => ({ name: p.pilot.name, hex: p.pilot.hex, val: '🎆 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnRocket();
        spawnCd = 0.42;
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const rk = rockets[i];
        rk.y += rk.vy * dt;
        rk.mesh.position.set(rk.x, rk.y, 0);
        rk.mesh.rotation.y += dt * 3;
        if (rk.y > H + 1.5) {
          ctrl.scene.minigameGroup.remove(rk.mesh);
          rockets.splice(i, 1);
        }
      }

      poppers.forEach((p) => {
        if (p.popCd > 0) p.popCd -= dt;
        let dx = 0;
        let dy = 0;
        let wantPop = false;

        if (p.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(p.pilot.id, p.seatIdx, { x: p.x, z: 0 });
          dx = v.dx;
          dy = -v.dz;
          wantPop = ctrl._consumeDash(p.pilot.id);
        } else {
          const target = rockets.find((rk) => rk.kind === 'gold') || rockets.find((rk) => rk.kind === 'neon');
          if (target) {
            const ox = target.x - p.x, oy = target.y - p.y;
            const d = Math.hypot(ox, oy);
            if (d > 0.4) { dx = ox / d; dy = oy / d; }
            if (d < 1.35 && p.popCd <= 0) wantPop = true;
          }
        }

        p.x = Math.max(-W / 2 + 0.8, Math.min(W / 2 - 0.8, p.x + dx * 12.0 * dt));
        p.y = Math.max(1.2, Math.min(H - 0.6, p.y + dy * 10.5 * dt));
        p.ret.position.set(p.x, p.y, 0.3);

        if (wantPop && p.popCd <= 0) {
          p.popCd = 0.35;
          let hit = false;
          for (let ri = rockets.length - 1; ri >= 0; ri--) {
            const rk = rockets[ri];
            if (Math.hypot(p.x - rk.x, p.y - rk.y) < 1.65) {
              hit = true;
              p.pts = Math.max(0, p.pts + rk.val);
              if (rk.kind === 'gold') sfx.star();
              else if (rk.kind === 'dud') sfx.trap();
              else sfx.coin();
              ctrl.scene.spawn3DBurst({ x: rk.x, y: rk.y, z: 0.2 }, rk.col, 26);
              ctrl._spawnPopup(rk.x, rk.y + 1.2, 0.6, rk.kind === 'gold' ? '🎆 +24!' : rk.kind === 'dud' ? '💨 DUD -10!' : '🎆 +12!', rk.kind === 'dud' ? '#ff2a54' : '#ffe600');
              ctrl.scene.minigameGroup.remove(rk.mesh);
              rockets.splice(ri, 1);
              break;
            }
          }
          if (!hit) sfx.diceTick();
        }
      });

      ctrl._updateLiveHUD(DURATION - elapsed, poppers.map((p) => ({ name: p.pilot.name, hex: p.pilot.hex, val: `🎆 ${p.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...poppers.map((p) => p.pts));
        const scores = new Map();
        poppers.forEach((p) => scores.set(p.pilot.id, Math.max(15, Math.min(100, Math.round((p.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🎆 FIREWORK POP COMPLETE!');
      }
    }, syncStart);
  }
};
