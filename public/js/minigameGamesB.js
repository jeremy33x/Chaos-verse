// Chaos Verse — 8 Brand-New High-Variety 3D Party Mini-Games (Group B)
import * as THREE from 'three';
import { sfx } from './audio.js';
import { createStar3D } from './minigameModels.js';

export const GAMES_GROUP_B = {
  // ==================== 9. 3D LASER JUMP ROPE ====================
  LASER_ROPE(ctrl) {
    const DURATION = 30.0;
    const PLATFORM_R = 8.4;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 14.5, z: 16.5 }, { x: 0, y: 0.6, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(14.0, pal);

    // Circular 3D Sky-Tower Disc
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(PLATFORM_R, PLATFORM_R * 0.88, 1.4, 48),
      new THREE.MeshStandardMaterial({
        map: ctrl._makeFloorTexture('rings', pal.deck, pal.deckAlt, 0xfacc15),
        roughness: 0.36,
        metalness: 0.16
      })
    );
    disc.position.y = -0.7;
    disc.receiveShadow = true;
    ctrl.scene.minigameGroup.add(disc);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(PLATFORM_R, 0.24, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.25 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    ctrl.scene.minigameGroup.add(rim);
    // Sky-Tower Broadcast Pylons & Golden Aviation Beacons framing the back arc!
    const towerSteel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.28 });
    const avLight = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI * 0.82 + (i / 3) * (Math.PI * 0.64);
      const px = Math.cos(a) * (PLATFORM_R + 1.15);
      const pz = Math.sin(a) * (PLATFORM_R + 1.15);
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 4.4, 8), towerSteel);
      pylon.position.set(px, 1.5, pz);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), avLight);
      bulb.position.set(px, 3.85, pz);
      ctrl.scene.minigameGroup.add(pylon, bulb);
    }

    // Central Rotating Sweeper Hub + Dual Laser Beams
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.35, 2.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0xfacc15, emissiveIntensity: 0.85, metalness: 0.65, roughness: 0.25 })
    );
    hub.position.y = 1.1;
    ctrl.scene.minigameGroup.add(hub);

    const beamPivot = new THREE.Group();
    beamPivot.position.y = 0.65;
    const beamMat = new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff1144, emissiveIntensity: 2.0 });
    const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, PLATFORM_R * 2.05, 12), beamMat);
    mainBeam.rotation.z = Math.PI / 2;
    beamPivot.add(mainBeam);

    // Glowing tip orbs at both ends of the laser rope
    [-PLATFORM_R, PLATFORM_R].forEach((tx) => {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), beamMat);
      tip.position.x = tx;
      beamPivot.add(tip);
    });
    ctrl.scene.minigameGroup.add(beamPivot);

    // 4 Mechs placed evenly around the ring at radius 5.4
    const racers = ctrl.allPilots.map((p, i) => {
      const ang = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2 + Math.PI / 4;
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        ang,
        x: Math.cos(ang) * 5.4,
        y: 0.2,
        z: Math.sin(ang) * 5.4,
        vx: 0,
        vy: 0,
        vz: 0,
        jumpH: 0,
        jumpVy: 0,
        jumps: 0,
        lastClearStep: -1,
        alive: true,
        score: 100,
        aiSkill: 0.84 + Math.random() * 0.13,
        shadow: ctrl._createDropShadow(1.0)
      };
    });

    let elapsed = 0;
    let angle = 0;
    let dir = 1;
    let nextReverse = 6.5;
    let reverseWarned = false;
    let reverseBannerTimer = 0;
    let clearCounter = 0;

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
      if (reverseBannerTimer > 0) {
        reverseBannerTimer -= dt;
        if (reverseBannerTimer <= 0 && !reverseWarned) {
          ctrl.dom.signalBanner?.classList.add('hidden');
        }
      }

      // 0.85s Yellow Spark Pre-Reverse Warning before reversing direction!
      if (!reverseWarned && elapsed >= nextReverse - 0.85) {
        reverseWarned = true;
        beamMat.color.setHex(0xffe600);
        beamMat.emissive.setHex(0xffaa00);
        sfx.diceTick();
        if (ctrl.dom.signalBanner) {
          ctrl.dom.signalBanner.classList.remove('hidden');
          ctrl.dom.signalBanner.style.color = '#ffe600';
          ctrl.dom.signalBanner.style.borderColor = '#ffe600';
          ctrl.dom.signalBanner.textContent = '⚠️ REVERSING SOON!';
        }
      }
      if (elapsed >= nextReverse) {
        dir *= -1;
        reverseWarned = false;
        nextReverse += 5.8 + Math.random() * 2.4;
        beamMat.color.setHex(0xff2a54);
        beamMat.emissive.setHex(0xff1144);
        sfx.bossAlarm();
        ctrl.scene.spawn3DShockwave({ x: 0, y: 0.7, z: 0 }, '#facc15');
        if (ctrl.dom.signalBanner) {
          ctrl.dom.signalBanner.classList.remove('hidden');
          ctrl.dom.signalBanner.style.color = '#00ff9d';
          ctrl.dom.signalBanner.style.borderColor = '#00ff9d';
          ctrl.dom.signalBanner.textContent = dir > 0 ? '⚡ REVERSED ↻!' : '⚡ REVERSED ↺!';
          reverseBannerTimer = 1.0;
        }
      }

      const angSpeed = 1.65 + elapsed * 0.14;
      angle += dir * angSpeed * dt;
      beamPivot.rotation.y = angle;

      // Beam lies along world angle = -angle (since rotation.y rotates +X toward -Z)
      const bx = Math.cos(-angle);
      const bz = Math.sin(-angle);
      clearCounter = Math.floor(Math.abs(angle) / Math.PI);

      let aliveCount = 0;
      racers.forEach((r) => {
        const pv = ctrl.scene.playerVisuals[r.pilot.id];
        if (!r.alive) {
          r.vy -= 26 * dt;
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.z += r.vz * dt;
          if (pv) {
            pv.group.position.set(r.x, r.y, r.z);
            pv.group.rotation.x += 7 * dt;
            pv.group.rotation.z += 5 * dt;
          }
          r.shadow.visible = false;
          return;
        }

        // Perpendicular distance from mech to the spinning laser line
        const perp = Math.abs(-r.x * bz + r.z * bx);
        let wantJump = false;

        if (r.seatIdx !== -1) {
          wantJump = ctrl._consumeDash(r.pilot.id);
        } else {
          // AI times jump when laser approaches close
          if (perp < 1.55 && r.jumpH <= 0.02) {
            if (Math.random() < r.aiSkill) wantJump = true;
          }
        }

        if (wantJump && r.jumpH <= 0.03) {
          r.jumpVy = 12.6;
          sfx.hop();
          ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.08, z: r.z }, r.pilot.hex);
        }

        if (r.jumpH > 0 || r.jumpVy > 0) {
          r.jumpVy -= 30 * dt;
          r.jumpH = Math.max(0, r.jumpH + r.jumpVy * dt);
          if (r.jumpH === 0) r.jumpVy = 0;
        }

        // Check beam collision vs clean jump-over
        if (perp < 0.72) {
          if (r.jumpH < 0.85) {
            r.alive = false;
            const outDir = Math.max(0.1, Math.hypot(r.x, r.z));
            r.vx = (r.x / outDir) * 14;
            r.vz = (r.z / outDir) * 14;
            r.vy = 7.5;
            r.score = Math.round(16 + (elapsed / DURATION) * 72);
            sfx.laserHit();
            ctrl.scene.triggerShake(0.45, 0.24);
            ctrl.scene.spawn3DBurst({ x: r.x, y: 0.9, z: r.z }, 0xff2a54, 26);
            ctrl._spawnPopup(r.x, 2.5, r.z, '⚡ ZAPPED!', '#ff2a54');
          } else if (r.lastClearStep !== clearCounter) {
            r.lastClearStep = clearCounter;
            r.jumps += 1;
            sfx.coin();
            ctrl._spawnPopup(r.x, 2.6 + r.jumpH, r.z, `🦘 ${r.jumps}!`, '#00ff9d');
          }
        }

        if (r.alive) {
          aliveCount++;
          ctrl._syncMech3D(r, dt, 0.2 + r.jumpH);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, r.jumpH);
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.alive ? `🦘 ${r.jumps}` : 'ZAPPED!',
          out: !r.alive
        }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        racers.forEach((r) => {
          scores.set(r.pilot.id, r.alive ? (aliveCount === 1 ? 100 : Math.min(100, 86 + r.jumps * 2)) : r.score);
        });
        ctrl._finishPartyMatch(scores, '⚡ LASER JUMP ROPE COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 10. 3D KING OF THE CROWN ZONE ====================
  KING_OF_HILL(ctrl) {
    const DURATION = 38.0;
    const W = 25.0;
    const D = 19.0;
    const ZONE_R = 3.6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.0, z: 22.8 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'checker');
    ctrl._buildStadiumBackdrop(18.5, pal);

    // Shifting Golden Crown Zone + Sky Light Pillar + Floating 3D Crown!
    const zoneGroup = new THREE.Group();
    const zoneDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(ZONE_R, ZONE_R, 0.14, 36),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 0.9, transparent: true, opacity: 0.42 })
    );
    zoneDisc.position.y = 0.08;
    const zoneRing = new THREE.Mesh(
      new THREE.TorusGeometry(ZONE_R, 0.16, 10, 42),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffe600, emissiveIntensity: 1.8 })
    );
    zoneRing.rotation.x = Math.PI / 2;
    zoneRing.position.y = 0.15;
    const skyBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(ZONE_R * 0.85, ZONE_R * 0.95, 16, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.11, side: THREE.DoubleSide })
    );
    skyBeam.position.y = 8.0;
    // Sculpted 3D Royal Golden Crown Monument + Jeweled Spikes hovering inside the Capture Beam!
    const crownGold = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.78, roughness: 0.16, clearcoat: 0.95 });
    const crownMesh = new THREE.Group();
    const cBand = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.82, 0.55, 16), crownGold);
    crownMesh.add(cBand);
    const jewelCols = [0xef4444, 0x3b82f6, 0x22c55e, 0xa855f7, 0xf97316];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.72, 5), crownGold);
      sp.position.set(Math.cos(a) * 0.82, 0.58, Math.sin(a) * 0.82);
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshPhysicalMaterial({ color: jewelCols[k], emissive: jewelCols[k], emissiveIntensity: 0.55, clearcoat: 1.0 })
      );
      gem.position.set(Math.cos(a) * 0.96, 0.04, Math.sin(a) * 0.96);
      crownMesh.add(sp, gem);
    }
    crownMesh.position.y = 3.2;
    zoneGroup.add(zoneDisc, zoneRing, skyBeam, crownMesh);
    ctrl.scene.minigameGroup.add(zoneGroup);

    // 4 Royal Red-and-Gold Velvet Banner Standards framing the back edge!
    const bannerPoleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.25 });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65, side: THREE.DoubleSide });
    [-7.6, -2.6, 2.6, 7.6].forEach((bx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.8, 8), bannerPoleMat);
      pole.position.set(bx, 2.4, -D / 2 - 1.15);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 8), bannerPoleMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(bx, 4.5, -D / 2 - 1.15);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.4), velvetMat);
      cloth.position.set(bx, 3.25, -D / 2 - 1.1);
      ctrl.scene.minigameGroup.add(pole, bar, cloth);
    });

    const zoneSpots = [
      { x: 0, z: 0 },
      { x: -5.4, z: -3.4 },
      { x: 5.4, z: -3.4 },
      { x: 5.4, z: 3.4 },
      { x: -5.4, z: 3.4 }
    ];
    let spotIdx = 0;
    let nextSpotIdx = 1;
    let zoneX = 0;
    let zoneZ = 0;
    let moveZoneTimer = 5.0;
    let popAccum = 0;

    // 0.9s Pre-Move Golden Target Preview Ring so players can sprint to intercept the next Crown Zone!
    const previewRingMat = new THREE.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0, side: THREE.DoubleSide });
    const previewRing = new THREE.Mesh(new THREE.RingGeometry(ZONE_R * 0.72, ZONE_R * 0.98, 36), previewRingMat);
    previewRing.rotation.x = -Math.PI / 2;
    previewRing.position.y = 0.09;
    ctrl.scene.minigameGroup.add(previewRing);

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i % 2 === 0 ? -6.2 : 6.2),
      y: 0.2,
      z: (i < 2 ? -4.2 : 4.2),
      vx: 0,
      vz: 0,
      dashCd: 0,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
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

      moveZoneTimer -= dt;
      if (moveZoneTimer <= 0.95 && moveZoneTimer > 0) {
        previewRing.position.set(zoneSpots[nextSpotIdx].x, 0.09, zoneSpots[nextSpotIdx].z);
        previewRingMat.opacity = 0.35 + Math.sin(elapsed * 22) * 0.25;
      } else {
        previewRingMat.opacity = 0;
      }
      if (moveZoneTimer <= 0) {
        moveZoneTimer = 4.8;
        spotIdx = nextSpotIdx;
        nextSpotIdx = (spotIdx + 1 + Math.floor(Math.random() * (zoneSpots.length - 1))) % zoneSpots.length;
        previewRingMat.opacity = 0;
        sfx.star();
        ctrl.scene.spawn3DShockwave({ x: zoneSpots[spotIdx].x, y: 0.2, z: zoneSpots[spotIdx].z }, '#ffe600');
        ctrl._spawnPopup(zoneSpots[spotIdx].x, 3.2, zoneSpots[spotIdx].z, '👑 NEW ZONE!', '#ffe600');
      }
      const targetSpot = zoneSpots[spotIdx];
      zoneX = THREE.MathUtils.lerp(zoneX, targetSpot.x, dt * 4.5);
      zoneZ = THREE.MathUtils.lerp(zoneZ, targetSpot.z, dt * 4.5);
      zoneGroup.position.set(zoneX, 0, zoneZ);
      crownMesh.rotation.y += 3.5 * dt;
      crownMesh.position.y = 3.2 + Math.sin(elapsed * 5) * 0.3;

      // Dynamic Zone Color Takeover (Solo Owner's Neon Color vs Contested Crimson vs Neutral Gold!)
      const holders = racers.filter((r) => Math.hypot(r.x - zoneX, r.z - zoneZ) <= ZONE_R);
      const zoneColorHex = holders.length === 1 ? holders[0].pilot.color : holders.length > 1 ? 0xff2a54 : 0xffe600;
      zoneDisc.material.color.setHex(zoneColorHex);
      zoneDisc.material.emissive.setHex(zoneColorHex);
      zoneRing.material.color.setHex(zoneColorHex);
      zoneRing.material.emissive.setHex(zoneColorHex);
      skyBeam.material.color.setHex(zoneColorHex);
      if (holders.length === 1) {
        popAccum += dt;
        if (popAccum >= 0.85) {
          popAccum = 0;
          ctrl._spawnPopup(holders[0].x, 2.5, holders[0].z, '👑 +10!', holders[0].pilot.hex);
        }
      } else {
        popAccum = 0;
      }

      racers.forEach((r) => {
        if (r.dashCd > 0) r.dashCd -= dt;
        if (r.padCd > 0) r.padCd -= dt;
        let dx = 0;
        let dz = 0;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 1.15;
            const len = Math.hypot(dx, dz);
            const bx = len > 0.1 ? dx / len : (zoneX - r.x) / Math.max(0.5, Math.hypot(zoneX - r.x, zoneZ - r.z));
            const bz = len > 0.1 ? dz / len : (zoneZ - r.z) / Math.max(0.5, Math.hypot(zoneX - r.x, zoneZ - r.z));
            r.vx += bx * 19.0;
            r.vz += bz * 19.0;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, r.pilot.hex);
          }
        } else {
          const distZ = Math.hypot(zoneX - r.x, zoneZ - r.z);
          if (distZ > 1.2) {
            dx = (zoneX - r.x) / distZ;
            dz = (zoneZ - r.z) / distZ;
          } else {
            // Shove nearest rival inside the zone!
            const rival = racers.find((o) => o !== r && !ctrl.areTeammates(r.pilot, o.pilot) && Math.hypot(o.x - zoneX, o.z - zoneZ) < ZONE_R + 0.5);
            if (rival) {
              const rd = Math.max(0.1, Math.hypot(rival.x - r.x, rival.z - r.z));
              dx = (rival.x - r.x) / rd;
              dz = (rival.z - r.z) / rd;
              if (rd < 2.8 && r.dashCd <= 0 && Math.random() < 0.04) {
                r.dashCd = 1.8;
                r.vx += dx * 16;
                r.vz += dz * 16;
              }
            }
          }
        }

        r.vx += dx * 30 * dt;
        r.vz += dz * 30 * dt;
        r.vx *= Math.pow(0.12, dt);
        r.vz *= Math.pow(0.12, dt);
        r.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, r.z + r.vz * dt));

        if (Math.hypot(r.x - zoneX, r.z - zoneZ) <= ZONE_R) {
          r.pts += dt * 12;
        }

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      // Heavy Shove-Brawl Collisions!
      for (let i = 0; i < racers.length; i++) {
        for (let j = i + 1; j < racers.length; j++) {
          const a = racers[i];
          const b = racers[j];
          if (ctrl.areTeammates(a.pilot, b.pilot)) continue;
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0 && d < 2.0) {
            const nx = dx / d;
            const nz = dz / d;
            const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
            const imp = Math.max(11.5, rel * 1.45);
            a.vx -= nx * imp; a.vz -= nz * imp;
            b.vx += nx * imp; b.vz += nz * imp;
            sfx.diceLand(3);
            ctrl.scene.spawn3DBurst({ x: (a.x + b.x) / 2, y: 0.9, z: (a.z + b.z) / 2 }, 0xffe600, 10);
          }
        }
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `👑 ${Math.round(r.pts)}` }))
      );

      if (elapsed >= DURATION) {
        const maxP = Math.max(10, ...racers.map((r) => r.pts));
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '👑 KING OF THE CROWN DECIDED!');
      }
    }, syncStart);
  },

  // ==================== 11. 3D CYBER HOVER-KART DASH (CHASE CAMERA!) ====================
  HOVER_RACE(ctrl) {
    const DURATION = 32.0;
    const TRACK_LEN = 330;
    const TRACK_W = 12.6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 6.2, z: 12.2 }, { x: 0, y: 1.2, z: -14 }, ctrl.allPilots);

    // Textured Grand Prix Asphalt Speedway with Painted Rumble Curbs + Bump Map!
    const roadPbr = ctrl._makeFloorPBR('track', pal.deck, pal.deckAlt, pal.rim);
    if (roadPbr?.map) roadPbr.map.repeat.set(1, 22);
    if (roadPbr?.bumpMap) roadPbr.bumpMap.repeat.set(1, 22);
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK_W, 0.85, TRACK_LEN + 30),
      new THREE.MeshStandardMaterial({
        map: roadPbr?.map || null,
        bumpMap: roadPbr?.bumpMap || null,
        bumpScale: 0.07,
        color: roadPbr?.map ? 0xffffff : pal.deck,
        roughness: 0.62,
        metalness: 0.08
      })
    );
    road.position.set(0, -0.425, -TRACK_LEN / 2 + 8);
    road.receiveShadow = true;
    ctrl.scene.minigameGroup.add(road);

    // Sculpted Steel Crash Guardrails + Red/White Stacked Tire Barriers + Grand Prix Gantry Arches!
    const railMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.65, clearcoat: 0.5 });
    [-TRACK_W / 2 - 0.3, TRACK_W / 2 + 0.3].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.88, TRACK_LEN + 30), railMat);
      rail.position.set(rx, 0.44, -TRACK_LEN / 2 + 8);
      ctrl.scene.minigameGroup.add(rail);
    });

    // Red/White Grand Prix Tire Wall Stacks lining both sides of the straightaway!
    const tireRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 });
    const tireWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    const tireGeo = new THREE.TorusGeometry(0.48, 0.22, 8, 14);
    for (let tz = -4; tz > -TRACK_LEN; tz -= 9.5) {
      for (const side of [-1, 1]) {
        const tm = new THREE.Mesh(tireGeo, Math.round(tz) % 2 === 0 ? tireRed : tireWhite);
        tm.rotation.x = Math.PI / 2;
        tm.position.set(side * (TRACK_W / 2 + 0.95), 0.32, tz);
        ctrl.scene.minigameGroup.add(tm);
      }
    }

    // 3D Grand Prix Start Light Bridge (Red-Yellow-Green Racing Signals!)
    const startArchMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.72 });
    const startBar = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W + 1.4, 1.0, 0.8), startArchMat);
    startBar.position.set(0, 5.2, -10);
    ctrl.scene.minigameGroup.add(startBar);
    [-2.2, 0, 2.2].forEach((lx, li) => {
      const lCol = li === 0 ? 0xef4444 : li === 1 ? 0xfacc15 : 0x22c55e;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 12, 10),
        new THREE.MeshStandardMaterial({ color: lCol, emissive: lCol, emissiveIntensity: 1.8 })
      );
      bulb.position.set(lx, 4.9, -9.55);
      ctrl.scene.minigameGroup.add(bulb);
    });

    const speedArchMat = new THREE.MeshPhysicalMaterial({ color: pal.accent || 0x00e5ff, emissive: pal.accent || 0x00e5ff, emissiveIntensity: 0.45, roughness: 0.25, clearcoat: 0.8 });
    for (let az = -24; az > -TRACK_LEN; az -= 22) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(TRACK_W / 2 + 0.55, 0.22, 8, 28, Math.PI), speedArchMat);
      arch.position.set(0, 0.4, az);
      ctrl.scene.minigameGroup.add(arch);
    }

    // Checkered 3D Finish Arch at z = -TRACK_LEN
    const archTex = ctrl._makeFloorTexture('checker', 0xffffff, 0x111827, 0xffe600);
    const archBar = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W + 1, 1.4, 0.9), new THREE.MeshStandardMaterial({ map: archTex }));
    archBar.position.set(0, 5.2, -TRACK_LEN);
    ctrl.scene.minigameGroup.add(archBar);
    [-TRACK_W / 2, TRACK_W / 2].forEach((px) => {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 5.5, 12),
        new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 0.9 })
      );
      post.position.set(px, 2.75, -TRACK_LEN);
      ctrl.scene.minigameGroup.add(post);
    });

    // Procedural Hurdles, Barriers & Turbo Boost Chevrons along the 3D highway!
    const hurdles = [];
    const boosts = [];
    const laneXs = [-4.2, -1.4, 1.4, 4.2];
    for (let z = -18; z > -TRACK_LEN + 10; z -= 11.5) {
      // Spawn 1–2 jumpable red energy hurdles
      const hCount = Math.random() < 0.55 ? 2 : 1;
      const usedLanes = new Set();
      for (let k = 0; k < hCount; k++) {
        const lx = laneXs[Math.floor(Math.random() * laneXs.length)];
        if (usedLanes.has(lx)) continue;
        usedLanes.add(lx);
        const hMesh = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, 0.95, 0.55),
          new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff1144, emissiveIntensity: 1.4 })
        );
        hMesh.position.set(lx, 0.5, z);
        ctrl.scene.minigameGroup.add(hMesh);
        hurdles.push({ x: lx, z, mesh: hMesh });
      }
      // Spawn a Chevron-textured Turbo Boost Pad + Floating Gold Ring on free lanes
      const freeLanes = laneXs.filter((lx) => !usedLanes.has(lx));
      if (freeLanes.length && Math.random() < 0.72) {
        const bx = freeLanes[Math.floor(Math.random() * freeLanes.length)];
        const chevTex = ctrl._makeChevronTexture('#00ff9d');
        const bMesh = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 0.14, 2.4),
          new THREE.MeshStandardMaterial({ map: chevTex || null, color: chevTex ? 0xffffff : 0x00ff9d, emissive: 0x00ff9d, emissiveIntensity: 0.65 })
        );
        bMesh.position.set(bx, 0.08, z - 4.5);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.85, 0.14, 10, 20),
          new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.3 })
        );
        ring.position.set(bx, 1.35, z - 4.5);
        ctrl.scene.minigameGroup.add(bMesh, ring);
        boosts.push({ x: bx, z: z - 4.5, usedBy: new Set(), mesh: bMesh, ring });
      }
    }

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: laneXs[i % 4],
      y: 0.2,
      z: 0,
      vx: 0,
      vz: -10,
      speed: 12.0,
      jumpH: 0,
      jumpVy: 0,
      boostTimer: 0,
      stunTimer: 0,
      finishedAt: null,
      shadow: ctrl._createDropShadow(0.9)
    }));

    let elapsed = 0;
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

      let leadZ = 0;
      let finishCount = 0;

      racers.forEach((r) => {
        if (r.finishedAt != null) {
          finishCount++;
          leadZ = Math.min(leadZ, r.z);
          ctrl._syncMech3D(r, dt, 0.2);
          return;
        }
        if (r.boostTimer > 0) r.boostTimer -= dt;
        if (r.stunTimer > 0) r.stunTimer -= dt;

        let steerX = 0;
        let wantJump = false;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          steerX = v.dx;
          wantJump = ctrl._consumeDash(r.pilot.id) || v.dz < -0.75;
        } else {
          // AI dodges upcoming hurdles or jumps over them & seeks boosts
          const aheadH = hurdles.find((h) => h.z < r.z && h.z > r.z - 8.5 && Math.abs(h.x - r.x) < 1.65);
          if (aheadH) {
            if (aheadH.z > r.z - 3.6 && r.jumpH <= 0.02 && Math.random() < 0.5) wantJump = true;
            else steerX = r.x < 0 ? 1 : -1;
          } else {
            const aheadB = boosts.find((b) => b.z < r.z && b.z > r.z - 14 && !b.usedBy.has(r.pilot.id));
            if (aheadB) steerX = Math.sign(aheadB.x - r.x);
          }
        }

        if (wantJump && r.jumpH <= 0.02) {
          r.jumpVy = 12.2;
          sfx.hop();
        }
        if (r.jumpH > 0 || r.jumpVy > 0) {
          r.jumpVy -= 31 * dt;
          r.jumpH = Math.max(0, r.jumpH + r.jumpVy * dt);
          if (r.jumpH === 0) r.jumpVy = 0;
        }

        const targetSpeed = r.stunTimer > 0 ? 5.5 : r.boostTimer > 0 ? 22.0 : 14.5;
        r.speed = THREE.MathUtils.lerp(r.speed, targetSpeed, dt * 6);
        r.vx = steerX * 11.5;
        r.vz = -r.speed;
        r.x = Math.max(-TRACK_W / 2 + 0.9, Math.min(TRACK_W / 2 - 0.9, r.x + r.vx * dt));
        r.z += r.vz * dt;

        // Check Turbo Boost Chevrons & Rings
        boosts.forEach((b) => {
          if (b.ring) b.ring.rotation.y += 2.5 * dt;
          if (!b.usedBy.has(r.pilot.id) && Math.abs(r.z - b.z) < 1.5 && Math.abs(r.x - b.x) < 1.5) {
            b.usedBy.add(r.pilot.id);
            r.boostTimer = 1.3;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, '#00ff9d');
            ctrl._spawnPopup(r.x, 2.5, r.z, '⚡ TURBO!', '#00ff9d');
          }
        });

        // Check Hurdles (jump over them!)
        if (r.stunTimer <= 0 && r.jumpH < 0.85) {
          const hit = hurdles.find((h) => Math.abs(r.z - h.z) < 0.85 && Math.abs(r.x - h.x) < 1.45);
          if (hit) {
            r.stunTimer = 0.75;
            r.boostTimer = 0;
            sfx.trap();
            ctrl.scene.triggerShake(0.28, 0.16);
            ctrl.scene.spawn3DBurst({ x: r.x, y: 0.9, z: r.z }, 0xff2a54, 14);
            ctrl._spawnPopup(r.x, 2.4, r.z, '💥 CRASH!', '#ff2a54');
          }
        }

        if (r.z <= -TRACK_LEN) {
          r.finishedAt = elapsed;
          finishCount++;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: r.x, y: 1.5, z: r.z }, 0xffe600, 30);
        }

        leadZ = Math.min(leadZ, r.z);
        ctrl._syncMech3D(r, dt, 0.2 + r.jumpH);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, r.jumpH);
      });

      // True Mario Kart Low 3rd-Person Chase Camera + Dynamic FOV Turbo Speed Surge!
      if (ctrl.scene.minigameCamera) {
        const focusRacer = ctrl.localHumans.length === 1
          ? racers.find((r) => r.pilot.id === ctrl.localHumans[0].id)
          : racers.reduce((best, r) => (r.z < best.z ? r : best), racers[0]);
        const focusZ = focusRacer?.z ?? leadZ;
        const focusX = (focusRacer?.x ?? 0) * 0.38;
        ctrl.scene.minigameCamera.pos.set(focusX, 6.2, focusZ + 11.6);
        ctrl.scene.minigameCamera.look.set(focusX * 0.6, 1.25, focusZ - 14.5);
        if (ctrl.scene.camera) {
          const targetFov = focusRacer?.boostTimer > 0 ? 58 : 47;
          ctrl.scene.camera.fov = THREE.MathUtils.lerp(ctrl.scene.camera.fov, targetFov, Math.min(1, dt * 8));
          ctrl.scene.camera.updateProjectionMatrix();
        }
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.finishedAt != null ? '🏁 DONE' : `${Math.min(99, Math.max(0, Math.round((-r.z / TRACK_LEN) * 100)))}%`
        }))
      );

      if (elapsed >= DURATION || finishCount >= racers.length) {
        const scores = new Map();
        const ranked = [...racers].sort((a, b) => (a.finishedAt ?? 999) - (b.finishedAt ?? 999) || a.z - b.z);
        ranked.forEach((r, idx) => {
          const pct = Math.min(1, Math.max(0, -r.z / TRACK_LEN));
          scores.set(r.pilot.id, r.finishedAt != null ? Math.max(70, 100 - idx * 10) : Math.max(15, Math.round(pct * 85)));
        });
        ctrl._finishPartyMatch(scores, '🏎️ HOVER-KART FINISH!');
      }
    }, syncStart);
  },

  // ==================== 12. 3D CANNON TARGET GALLERY ====================
  CANNON_BLITZ(ctrl) {
    const DURATION = 25.0;
    const RANGE_W = 17.5;
    const RANGE_H = 7.6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 6.2, z: 16.5 }, { x: 0, y: 3.6, z: -2.0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.0, pal);

    // Pirate Galleon Timber Deck + Tall Mast & Billowing Canvas Sail behind Target Wall!
    const deckWood = ctrl._makeFloorPBR('wood', 0x92400e, 0x78350f, 0xd97706);
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(20, 0.8, 16),
      new THREE.MeshStandardMaterial({ map: deckWood?.map || null, bumpMap: deckWood?.bumpMap || null, bumpScale: 0.06, color: 0xffffff, roughness: 0.62 })
    );
    floor.position.set(0, -0.4, 2);
    ctrl.scene.minigameGroup.add(floor);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(RANGE_W + 2.5, RANGE_H + 2.0, 0.6),
      new THREE.MeshPhysicalMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.18, roughness: 0.35, clearcoat: 0.45 })
    );
    wall.position.set(0, RANGE_H / 2 + 0.5, -5.8);
    // Pirate Galleon Timber Mast, Crossbeam Yardarm, Canvas Sail & Wooden Gunwale Rails!
    const mastMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
    const sailMat = new THREE.MeshPhysicalMaterial({ color: 0xfef3c7, roughness: 0.55, clearcoat: 0.25 });
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 13.5, 12), mastMat);
    mast.position.set(0, 6.75, -6.55);
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 13.0, 10), mastMat);
    yard.rotation.z = Math.PI / 2;
    yard.position.set(0, 10.6, -6.45);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(11.6, 2.5, 0.18), sailMat);
    sail.position.set(0, 9.6, -6.3);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 0.08), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 }));
    flag.position.set(1.2, 12.8, -6.5);
    ctrl.scene.minigameGroup.add(wall, mast, yard, sail, flag);
    [-9.6, 9.6].forEach((rx) => {
      const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.05, 15.6), mastMat);
      gunwale.position.set(rx, 0.52, 2.0);
      const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.0, 12), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 }));
      keg.position.set(rx * 0.88, 0.5, -3.4);
      ctrl.scene.minigameGroup.add(gunwale, keg);
    });

    // Place 4 Mechs + Swiveling 3D Plasma Turret Cannons at the firing line!
    const shooters = ctrl.allPilots.map((p, i) => {
      const mx = (i - 1.5) * 3.8;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(mx, 0.25, 6.4);
        pv.group.rotation.set(0, Math.PI, 0);
      }
      // 3D Swiveling Plasma Cannon Turret
      const turret = new THREE.Group();
      turret.position.set(mx, 1.0, 4.7);
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.3, 1.85, 12),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.55, metalness: 0.65, roughness: 0.25 })
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.z = -0.65;
      turret.add(barrel);
      ctrl.scene.minigameGroup.add(turret);

      const reticle = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.78, 0.09, 8, 24),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.8 })
      );
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      reticle.add(ring, dot);
      reticle.position.set(mx * 0.7, 3.8, -4.6);
      ctrl.scene.minigameGroup.add(reticle);

      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        mx,
        ax: mx * 0.7,
        ay: 3.8,
        fireCd: 0,
        recoil: 0,
        streak: 0,
        pts: 0,
        turret,
        barrel,
        reticle
      };
    });

    const bullseyeTex = ctrl._makeBullseyeTexture();
    const targets = [];
    const shots = [];

    const spawnTarget = (forceKind = null) => {
      const r = Math.random();
      const kind = forceKind || (r < 0.24 ? 'ufo' : r < 0.44 ? 'bomb' : 'gold');
      const tx = (Math.random() - 0.5) * (RANGE_W - 2.4);
      const ty = 1.4 + Math.random() * (RANGE_H - 1.4);
      let mesh;
      let val = 12;
      let rad = 1.08;
      if (kind === 'ufo') {
        const ufoGrp = new THREE.Group();
        const saucer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 1.1, 0.28, 18),
          new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00aaff, emissiveIntensity: 1.3, metalness: 0.6, roughness: 0.2 })
        );
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.52, 12, 10),
          new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffe600, emissiveIntensity: 1.2 })
        );
        dome.position.y = 0.22;
        ufoGrp.add(saucer, dome);
        mesh = ufoGrp;
        val = 24;
        rad = 1.2;
      } else if (kind === 'bomb') {
        mesh = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.88, 0),
          new THREE.MeshStandardMaterial({ color: 0x18181b, emissive: 0xff2a54, emissiveIntensity: 1.75 })
        );
        val = -10;
        rad = 1.0;
      } else {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.98, 0.98, 0.24, 24),
          new THREE.MeshStandardMaterial({
            map: bullseyeTex || null,
            color: bullseyeTex ? 0xffffff : 0xffe600,
            emissive: 0x331111,
            emissiveIntensity: 0.35
          })
        );
        mesh.rotation.x = Math.PI / 2;
        val = 12;
        rad = 1.12;
      }
      mesh.position.set(tx, ty, -5.0);
      ctrl.scene.minigameGroup.add(mesh);
      targets.push({
        kind,
        x: tx,
        y: ty,
        vx: kind === 'ufo' ? (Math.random() < 0.5 ? 5.5 : -5.5) : (Math.random() - 0.5) * 2.2,
        val,
        rad,
        life: kind === 'ufo' ? 3.5 : 4.2,
        mesh
      });
    };

    for (let i = 0; i < 6; i++) spawnTarget();

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, shooters.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: '0 pts' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      // Update targets
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        t.life -= dt;
        t.x += t.vx * dt;
        if (Math.abs(t.x) > RANGE_W / 2 - 1.1) t.vx *= -1;
        t.mesh.position.x = t.x;
        t.mesh.rotation.z += 2.6 * dt;
        if (t.life <= 0) {
          ctrl.scene.minigameGroup.remove(t.mesh);
          targets.splice(i, 1);
          spawnTarget();
        }
      }
      while (targets.length < 6) spawnTarget();

      // Update flying 3D plasma cannonballs
      for (let i = shots.length - 1; i >= 0; i--) {
        const sh = shots[i];
        sh.t += dt * 4.5;
        sh.mesh.position.lerpVectors(sh.start, sh.end, Math.min(1, sh.t));
        sh.mesh.position.y += Math.sin(Math.min(1, sh.t) * Math.PI) * 1.4;
        if (sh.t >= 1) {
          ctrl.scene.minigameGroup.remove(sh.mesh);
          shots.splice(i, 1);
        }
      }

      shooters.forEach((s) => {
        if (s.fireCd > 0) s.fireCd -= dt;
        let dx = 0;
        let dy = 0;
        let wantFire = false;

        if (s.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(s.pilot.id, s.seatIdx, { x: s.ax, z: 0 });
          dx = v.dx;
          dy = -v.dz; // Push stick UP to aim higher!
          wantFire = ctrl._consumeDash(s.pilot.id);
        } else {
          // AI aims at best non-bomb target
          const best = targets.find((t) => t.kind === 'ufo') || targets.find((t) => t.kind === 'gold');
          if (best) {
            const ox = best.x - s.ax;
            const oy = best.y - s.ay;
            const d = Math.hypot(ox, oy);
            if (d > 0.35) { dx = ox / d; dy = oy / d; }
            if (d < 0.95 && s.fireCd <= 0 && Math.random() < 0.14) wantFire = true;
          }
        }

        s.ax = Math.max(-RANGE_W / 2 + 0.8, Math.min(RANGE_W / 2 - 0.8, s.ax + dx * 12.5 * dt));
        s.ay = Math.max(1.0, Math.min(RANGE_H + 0.4, s.ay + dy * 9.5 * dt));
        s.reticle.position.set(s.ax, s.ay, -4.6);
        s.reticle.rotation.z += 2.2 * dt;
        s.turret.lookAt(s.ax, s.ay, -5.0);
        if (s.recoil > 0) {
          s.recoil = Math.max(0, s.recoil - dt * 5);
          s.barrel.position.z = -0.65 + s.recoil * 0.45;
        }

        if (wantFire && s.fireCd <= 0) {
          s.fireCd = 0.32;
          s.recoil = 1.0;
          const ball = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 10, 10),
            new THREE.MeshBasicMaterial({ color: s.pilot.color })
          );
          const start = new THREE.Vector3(s.mx, 1.35, 4.4);
          const end = new THREE.Vector3(s.ax, s.ay, -5.0);
          ball.position.copy(start);
          ctrl.scene.minigameGroup.add(ball);
          shots.push({ start, end, t: 0, mesh: ball });
          ctrl._spawnBeam(start, end, s.pilot.color, 0.14, 0.08);

          // Instant hit registration for crisp responsive feel!
          let hitIdx = -1;
          for (let ti = targets.length - 1; ti >= 0; ti--) {
            const t = targets[ti];
            if (Math.hypot(s.ax - t.x, s.ay - t.y) <= t.rad + 0.55) {
              hitIdx = ti;
              break;
            }
          }
          if (hitIdx !== -1) {
            const t = targets[hitIdx];
            if (t.kind === 'bomb') {
              s.streak = 0;
              s.pts = Math.max(0, s.pts + t.val);
              sfx.trap();
              ctrl.scene.triggerShake(0.3, 0.18);
              ctrl.scene.spawn3DBurst({ x: t.x, y: t.y, z: -4.8 }, 0xff2a54, 22);
              ctrl._spawnPopup(t.x, t.y + 0.9, -4.4, '💣 -10!', '#ff2a54');
            } else {
              s.streak = (s.streak || 0) + 1;
              const isCombo = s.streak >= 3;
              const gained = isCombo ? Math.round(t.val * 1.5) : t.val;
              s.pts += gained;
              if (t.kind === 'ufo' || isCombo) sfx.star();
              else sfx.coin();
              ctrl.scene.spawn3DBurst({ x: t.x, y: t.y, z: -4.8 }, isCombo ? 0xff00c8 : t.kind === 'ufo' ? 0x00e5ff : 0xffe600, isCombo ? 24 : 18);
              const label = isCombo ? `🔥 ${s.streak}× +${gained}!` : t.kind === 'ufo' ? `🛸 +${gained}!` : `🎯 +${gained}!`;
              ctrl._spawnPopup(t.x, t.y + 0.9, -4.4, label, isCombo ? '#ff00c8' : t.kind === 'ufo' ? '#00e5ff' : '#ffe600');
            }
            ctrl.scene.minigameGroup.remove(t.mesh);
            targets.splice(hitIdx, 1);
            spawnTarget();
          } else {
            s.streak = 0;
            sfx.diceTick();
          }
        }
      });

      ctrl._updateLiveHUD(DURATION - elapsed, shooters.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: `🎯 ${s.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(12, ...shooters.map((s) => s.pts));
        const scores = new Map();
        shooters.forEach((s) => scores.set(s.pilot.id, Math.max(15, Math.min(100, Math.round((s.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🎯 CANNON GALLERY COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 13. 3D NEON MEMORY FLOOR ====================
  MEMORY_FLOOR(ctrl) {
    const COLS = 4;
    const ROWS = 4;
    const SIZE = 3.2;
    const GAP = 0.25;
    const STEP = SIZE + GAP;
    const TOTAL_ROUNDS = 5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.2 }, { x: 0, y: 0.6, z: -1.0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(14.5, pal);

    const SYMBOLS = [
      { id: 0, icon: '★', name: 'GOLD STAR', bg: '#78350f', fg: '#ffe600' },
      { id: 1, icon: '⚡', name: 'CYAN BOLT', bg: '#164e63', fg: '#00e5ff' },
      { id: 2, icon: '💎', name: 'EMERALD GEM', bg: '#064e3b', fg: '#00ff9d' },
      { id: 3, icon: '🔥', name: 'CRIMSON FLAME', bg: '#7f1d1d', fg: '#ff2a54' }
    ];

    const symTextures = SYMBOLS.map((s) => ctrl._makeSymbolTexture(s.icon, s.bg, s.fg));
    const symMats = symTextures.map((tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.12 }));

    // Giant 3D Overhead JumboTron Screen with Glowing Frame + Twin Arcade Stage Towers!
    const jumboMat = new THREE.MeshStandardMaterial({ map: symTextures[0], emissive: 0xffffff, emissiveMap: symTextures[0], emissiveIntensity: 0.45 });
    const jumbo = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.4, 0.5), jumboMat);
    jumbo.position.set(0, 5.2, -8.8);
    const jumboFrameMat = new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffe600, emissiveIntensity: 1.3 });
    const jumboFrame = new THREE.Mesh(new THREE.BoxGeometry(6.1, 4.9, 0.35), jumboFrameMat);
    jumboFrame.position.set(0, 5.2, -8.98);
    ctrl.scene.minigameGroup.add(jumbo, jumboFrame);
    const stanchionMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.25, clearcoat: 0.7 });
    [-3.4, 3.4].forEach((sx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 6.2, 10), stanchionMat);
      leg.position.set(sx, 2.5, -8.95);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: 0x00e5ff }));
      orb.position.set(sx, 5.8, -8.95);
      ctrl.scene.minigameGroup.add(leg, orb);
    });

    const cells = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = (c - (COLS - 1) / 2) * STEP;
        const z = (r - (ROWS - 1) / 2) * STEP;
        const symId = (r * COLS + c) % 4;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(SIZE, 0.65, SIZE), symMats[symId]);
        mesh.position.set(x, -0.33, z);
        mesh.receiveShadow = true;
        ctrl.scene.minigameGroup.add(mesh);
        cells.push({ r, c, x, z, symId, mesh, dropped: false, vy: 0 });
      }
    }

    const shuffleBoard = () => {
      const deck = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3].sort(() => Math.random() - 0.5);
      cells.forEach((cell, i) => {
        cell.symId = deck[i];
        cell.mesh.material = symMats[cell.symId];
        cell.mesh.position.set(cell.x, -0.33, cell.z);
        cell.mesh.rotation.set(0, 0, 0);
        cell.dropped = false;
        cell.vy = 0;
      });
    };
    shuffleBoard();

    const halfW = ((COLS - 1) * STEP + SIZE) / 2;
    const halfD = ((ROWS - 1) * STEP + SIZE) / 2;

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 2.8,
      y: 0.2,
      z: i % 2 === 0 ? -1.8 : 1.8,
      vx: 0,
      vy: 0,
      vz: 0,
      dashCd: 0,
      alive: true,
      score: 100,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let round = 0;
    let phase = 'SCRAMBLE'; // 'SCRAMBLE' | 'DROP'
    let phaseTimer = 3.2;
    let targetSym = Math.floor(Math.random() * 4);

    const startRound = () => {
      shuffleBoard();
      targetSym = Math.floor(Math.random() * 4);
      jumboMat.map = symTextures[targetSym];
      jumboMat.emissiveMap = symTextures[targetSym];
      jumboMat.needsUpdate = true;
      phase = 'SCRAMBLE';
      phaseTimer = Math.max(2.0, 3.3 - round * 0.35);
      sfx.quickDrawGo();
      if (ctrl.dom.signalBanner) {
        const s = SYMBOLS[targetSym];
        ctrl.dom.signalBanner.classList.remove('hidden');
        ctrl.dom.signalBanner.style.color = s.fg;
        ctrl.dom.signalBanner.style.borderColor = s.fg;
        ctrl.dom.signalBanner.textContent = `🧩 ROUND ${round + 1}/${TOTAL_ROUNDS}: GET ON ${s.icon} ${s.name}!`;
      }
    };

    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(16, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'READY' })));
    };
    let roundInited = false;

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      if (!roundInited) { roundInited = true; startRound(); }

      phaseTimer -= dt;
      // 0.65s Pre-Drop Rumble Warning on Unsafe Tiles!
      if (phase === 'SCRAMBLE' && phaseTimer <= 0.65 && phaseTimer > 0) {
        cells.forEach((cell) => {
          if (cell.symId !== targetSym) {
            cell.mesh.position.x = cell.x + (Math.random() - 0.5) * 0.22;
            cell.mesh.position.z = cell.z + (Math.random() - 0.5) * 0.22;
          }
        });
      }
      if (phase === 'SCRAMBLE' && phaseTimer <= 0) {
        phase = 'DROP';
        phaseTimer = 1.75;
        sfx.bossAlarm();
        ctrl.scene.triggerShake(0.35, 0.22);
        cells.forEach((cell) => {
          cell.mesh.position.x = cell.x;
          cell.mesh.position.z = cell.z;
          if (cell.symId !== targetSym) {
            cell.dropped = true;
            cell.vy = -2.0;
          }
        });
      } else if (phase === 'DROP' && phaseTimer <= 0) {
        round += 1;
        const aliveNow = racers.filter((r) => r.alive).length;
        if (round >= TOTAL_ROUNDS || aliveNow <= 1) {
          const scores = new Map();
          racers.forEach((r) => scores.set(r.pilot.id, r.alive ? (aliveNow === 1 ? 100 : 92) : r.score));
          return ctrl._finishPartyMatch(scores, '🧩 MEMORY FLOOR COMPLETE!');
        }
        startRound();
      }

      cells.forEach((cell) => {
        if (cell.dropped) {
          cell.vy -= 26 * dt;
          cell.mesh.position.y += cell.vy * dt;
          cell.mesh.rotation.x += 1.8 * dt;
        }
      });

      let aliveCount = 0;
      racers.forEach((r) => {
        const pv = ctrl.scene.playerVisuals[r.pilot.id];
        if (!r.alive) {
          r.vy -= 26 * dt;
          r.y += r.vy * dt;
          if (pv) { pv.group.position.set(r.x, r.y, r.z); pv.group.rotation.x += 5 * dt; }
          r.shadow.visible = false;
          return;
        }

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
            r.vx += (dx / len) * 16;
            r.vz += (dz / len) * 16;
            sfx.boost();
          }
        } else if (phase === 'SCRAMBLE') {
          let bestCell = null;
          let bestD = Infinity;
          cells.forEach((c) => {
            if (c.symId !== targetSym) return;
            const d = Math.hypot(c.x - r.x, c.z - r.z);
            if (d < bestD) { bestD = d; bestCell = c; }
          });
          if (bestCell && bestD > 0.35) {
            dx = (bestCell.x - r.x) / bestD;
            dz = (bestCell.z - r.z) / bestD;
          }
        }

        r.vx += dx * 32 * dt;
        r.vz += dz * 32 * dt;
        r.vx *= Math.pow(0.08, dt);
        r.vz *= Math.pow(0.08, dt);
        r.x = Math.max(-halfW + 0.5, Math.min(halfW - 0.5, r.x + r.vx * dt));
        r.z = Math.max(-halfD + 0.5, Math.min(halfD - 0.5, r.z + r.vz * dt));

        const under = cells.find((c) => Math.abs(r.x - c.x) <= SIZE * 0.56 && Math.abs(r.z - c.z) <= SIZE * 0.56);
        if (!under || under.dropped) {
          r.alive = false;
          r.vy = 1.2;
          r.score = Math.round(20 + (round / TOTAL_ROUNDS) * 65);
          sfx.trap();
          ctrl.scene.spawn3DBurst({ x: r.x, y: 0.4, z: r.z }, r.pilot.color, 20);
        } else {
          aliveCount++;
          ctrl._syncMech3D(r, dt, 0.2);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
        }
      });

      ctrl._updateLiveHUD(
        Math.max(0, phaseTimer),
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.alive ? `R${round + 1}/${TOTAL_ROUNDS}` : 'FELL!',
          out: !r.alive
        }))
      );

      if (aliveCount === 0) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.score));
        ctrl._finishPartyMatch(scores, '🧩 MEMORY FLOOR COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 14. 3D TURBO MECH SOCCER ====================
  MECH_SOCCER(ctrl) {
    const DURATION = 45.0;
    const W = 28.0;
    const D = 19.5;
    const GOAL_W = 6.6;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 23.5, z: 23.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x15803d, deckAlt: 0x166534, rim: 0x34d399 }, 'pitch');
    ctrl._buildStadiumBackdrop(20.0, pal);

    // 2 Glowing 3D Soccer Goals with Translucent Mesh Nets & Flashing Goal Beacons!
    const goalMat = new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.25 });
    const netMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 });
    const goalBeacons = [];
    [-W / 2 - 0.15, W / 2 + 0.15].forEach((gx) => {
      const side = Math.sign(gx);
      const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.2, 10), goalMat);
      p1.position.set(gx, 1.6, -GOAL_W / 2);
      const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.2, 10), goalMat);
      p2.position.set(gx, 1.6, GOAL_W / 2);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, GOAL_W, 10), goalMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(gx, 3.2, 0);
      const net = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3.1, GOAL_W, 3, 4, 6), netMat);
      net.position.set(gx + side * 0.9, 1.55, 0);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffe600, emissiveIntensity: 1.4 })
      );
      beacon.position.set(gx, 3.65, 0);
      goalBeacons.push(beacon);
      ctrl.scene.minigameGroup.add(p1, p2, bar, net, beacon);
    });

    // Classic Black-and-White Paneled Glossy 3D Soccer Ball (with real 3D vertical bounce!)
    let soccerTex = null;
    if (typeof document !== 'undefined') {
      const sc = document.createElement('canvas');
      sc.width = 256; sc.height = 128;
      const sctx = sc.getContext('2d');
      sctx.fillStyle = '#ffffff';
      sctx.fillRect(0, 0, 256, 128);
      sctx.fillStyle = '#111827';
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 6; col++) {
          const cx = (col + (row % 2) * 0.5) * 44;
          const cy = row * 34 + 14;
          sctx.beginPath();
          for (let v = 0; v < 5; v++) {
            const a = (v / 5) * Math.PI * 2 - Math.PI / 2;
            const px = cx + Math.cos(a) * 12;
            const py = cy + Math.sin(a) * 12;
            if (v === 0) sctx.moveTo(px, py); else sctx.lineTo(px, py);
          }
          sctx.closePath();
          sctx.fill();
        }
      }
      soccerTex = new THREE.CanvasTexture(sc);
      soccerTex.colorSpace = THREE.SRGBColorSpace;
    }
    const ballMat = new THREE.MeshPhysicalMaterial({
      map: soccerTex,
      color: 0xffffff,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.78
    });
    const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(1.05, 22, 18), ballMat);
    ballMesh.position.set(0, 1.05, 0);
    ballMesh.castShadow = true;
    ctrl.scene.minigameGroup.add(ballMesh);
    const ballShadow = ctrl._createDropShadow(1.1);

    // 4 Waving Stadium Corner Flags at Pitch Corners!
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    const cFlagMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, side: THREE.DoubleSide });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), poleMat);
      pole.position.set(sx * (W / 2 - 0.55), 1.1, sz * (D / 2 - 0.55));
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.48), cFlagMat);
      flag.position.set(sx * (W / 2 - 0.55) + 0.38, 1.92, sz * (D / 2 - 0.55));
      ctrl.scene.minigameGroup.add(pole, flag);
    });

    const ball = { x: 0, y: 1.05, z: 0, vx: 0, vy: 0, vz: 0, lastTouchId: null, golden: false };
    const resetBall = () => {
      ball.x = 0;
      ball.y = 3.2;
      ball.z = 0;
      ball.vx = (Math.random() - 0.5) * 4;
      ball.vy = 2.0;
      ball.vz = (Math.random() - 0.5) * 4;
      ball.lastTouchId = null;
    };

    // 4 Glowing Wing Turbo Boost Pads on the Soccer Pitch!
    const soccerBoostPads = [
      { x: -5.6, z: -4.8 },
      { x: 5.6, z: -4.8 },
      { x: -5.6, z: 4.8 },
      { x: 5.6, z: 4.8 }
    ];
    const chevTex = ctrl._makeChevronTexture('#00ff9d');
    soccerBoostPads.forEach((bp) => {
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.1, 2.1),
        new THREE.MeshBasicMaterial({ map: chevTex || null, color: chevTex ? 0xffffff : 0x00ff9d })
      );
      pad.position.set(bp.x, 0.06, bp.z);
      ctrl.scene.minigameGroup.add(pad);
    });

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i % 2 === 0 ? -5.0 : 5.0),
      y: 0.2,
      z: (i < 2 ? -3.2 : 3.2),
      vx: 0,
      vz: 0,
      dashCd: 0,
      kickCd: 0,
      padCd: 0,
      goals: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._syncDropShadow(ballShadow, 0, 0, 0);
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '⚽ 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      // Final 7 seconds -> 2x GOLDEN BALL!
      if (!ball.golden && elapsed >= DURATION - 7.5) {
        ball.golden = true;
        ballMat.color.setHex(0xffe600);
        ballMat.emissive.setHex(0xffaa00);
        ballMat.emissiveIntensity = 1.4;
        sfx.star();
        if (ctrl.dom.signalBanner) {
          ctrl.dom.signalBanner.classList.remove('hidden');
          ctrl.dom.signalBanner.style.color = '#ffe600';
          ctrl.dom.signalBanner.style.borderColor = '#ffe600';
          ctrl.dom.signalBanner.textContent = '⚽ GOLDEN BALL ACTIVE — GOALS WORTH 2×!';
        }
      }

      racers.forEach((r) => {
        if (r.dashCd > 0) r.dashCd -= dt;
        if (r.kickCd > 0) r.kickCd -= dt;
        if (r.padCd > 0) r.padCd -= dt;
        let dx = 0;
        let dz = 0;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(r.pilot.id) && r.dashCd <= 0) {
            r.dashCd = 0.95;
            const len = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / len) * 19.0;
            r.vz += (dz / len) * 19.0;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, r.pilot.hex);
          }
        } else {
          // AI drives behind ball to blast it toward target goal!
          const teamMode = Boolean(ctrl.teamMode);
          const goalX = teamMode
            ? (r.pilot.teamId === 0 ? W / 2 : -W / 2)
            : (ball.x >= 0 ? W / 2 : -W / 2);
          const approachX = ball.x - Math.sign(goalX - ball.x || 1) * 1.4;
          const ox = approachX - r.x;
          const oz = ball.z - r.z;
          const d = Math.max(0.1, Math.hypot(ox, oz));
          dx = ox / d;
          dz = oz / d;
          if (ball.y <= 2.8 && Math.hypot(ball.x - r.x, ball.z - r.z) < 2.8 && r.dashCd <= 0 && Math.random() < 0.05) {
            r.dashCd = 1.5;
            r.vx += dx * 17;
            r.vz += dz * 17;
          }
        }

        r.vx += dx * 33 * dt;
        r.vz += dz * 33 * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, r.x + r.vx * dt));
        r.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, r.z + r.vz * dt));

        // Wing Turbo Boost Pad Super-Launch!
        if (r.padCd <= 0) {
          for (const bp of soccerBoostPads) {
            if (Math.hypot(r.x - bp.x, r.z - bp.z) < 1.35) {
              r.padCd = 1.6;
              const spd = Math.hypot(r.vx, r.vz);
              const bx = spd > 0.5 ? r.vx / spd : Math.sign(ball.x - r.x || 1);
              const bz = spd > 0.5 ? r.vz / spd : Math.sign(ball.z - r.z || 0);
              r.vx = bx * 21.5;
              r.vz = bz * 21.5;
              sfx.boost();
              ctrl.scene.spawn3DShockwave({ x: bp.x, y: 0.15, z: bp.z }, '#00ff9d');
              ctrl._spawnPopup(r.x, 2.3, r.z, '⚡ TURBO!', '#00ff9d');
              break;
            }
          }
        }

        // Mech kicks ball (requires vertical reach + short kick cooldown + clean separation so ball never levitates!)
        const bx = ball.x - r.x;
        const bz = ball.z - r.z;
        const bd = Math.hypot(bx, bz);
        if (r.kickCd <= 0 && ball.y <= 3.1 && bd < 2.05) {
          r.kickCd = 0.18;
          const nx = bd > 0.01 ? bx / bd : Math.sign(r.vx || 1);
          const nz = bd > 0.01 ? bz / bd : Math.sign(r.vz || 0);
          const kickPower = Math.min(22.0, Math.max(13.0, Math.hypot(r.vx, r.vz) * 1.55));
          ball.vx = Math.max(-24, Math.min(24, nx * kickPower + r.vx * 0.38));
          ball.vz = Math.max(-24, Math.min(24, nz * kickPower + r.vz * 0.38));
          // Only pop the ball up cleanly when near the pitch — never stack infinite upward velocity!
          if (ball.y < 1.85) {
            ball.vy = kickPower > 16.5 ? 6.4 : 2.8;
          } else {
            ball.vy = Math.min(ball.vy, 2.2);
          }
          // Push ball outside mech radius cleanly so it cannot get trapped/sandwiched
          ball.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, r.x + nx * 2.12));
          ball.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, r.z + nz * 2.12));
          ball.lastTouchId = r.pilot.id;
          sfx.diceLand(4);
          ctrl.scene.spawn3DBurst({ x: ball.x, y: ball.y, z: ball.z }, r.pilot.color, 10);
        }

        ctrl._syncMech3D(r, dt, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });

      // Real 3D bouncy ball physics, stadium ceiling clamp & goal detection!
      ball.vx *= Math.pow(0.45, dt);
      ball.vz *= Math.pow(0.45, dt);
      ball.vy -= 26 * dt;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z += ball.vz * dt;
      if (!Number.isFinite(ball.x) || !Number.isFinite(ball.y) || !Number.isFinite(ball.z) || ball.y > 8.0) {
        resetBall();
      }
      // Invisible Stadium Dome Ceiling — keeps every shot & golden ball cleanly on-screen!
      if (ball.y > 5.4) {
        ball.y = 5.4;
        if (ball.vy > 0) ball.vy = -ball.vy * 0.45;
      }
      if (ball.y < 1.05) {
        ball.y = 1.05;
        if (Math.abs(ball.vy) > 1.8) ball.vy = -ball.vy * 0.62;
        else ball.vy = 0;
      }

      if (Math.abs(ball.z) > D / 2 - 1.0) {
        ball.z = Math.sign(ball.z) * (D / 2 - 1.0);
        ball.vz *= -0.85;
      }

      if (Math.abs(ball.x) > W / 2 - 0.9) {
        if (Math.abs(ball.z) <= GOAL_W / 2 && ball.y <= 3.85) {
          // GOAL SCORED!
          const scorer = racers.find((r) => r.pilot.id === ball.lastTouchId) || racers[0];
          const pts = ball.golden ? 2 : 1;
          if (ctrl.teamMode) {
            const scoringTeam = ball.x > 0 ? 0 : 1;
            racers.forEach((m) => {
              if (m.pilot.teamId === scoringTeam) m.goals += pts;
            });
          } else {
            scorer.goals += pts;
          }
          sfx.star();
          ctrl.scene.triggerShake(0.48, 0.28);
          ctrl.scene.spawn3DBurst({ x: ball.x, y: 1.8, z: ball.z }, scorer.pilot.color, 40);
          ctrl.scene.spawn3DShockwave({ x: ball.x, y: 0.3, z: ball.z }, '#ffe600');
          ctrl._spawnPopup(ball.x * 0.75, 3.6, ball.z, `⚽ GOAL! +${pts}`, scorer.pilot.hex);
          goalBeacons.forEach((b) => b.scale.setScalar(1.8));
          resetBall();
        } else {
          // Crossbar / Side Wall ricochet!
          ball.x = Math.sign(ball.x) * (W / 2 - 0.9);
          ball.vx *= -0.85;
          if (Math.abs(ball.z) <= GOAL_W / 2 && ball.y > 3.85) {
            ball.vy = Math.min(ball.vy, -1.5);
            sfx.pongHit?.();
          }
        }
      }

      goalBeacons.forEach((b) => b.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 6));
      ballMesh.position.set(ball.x, ball.y, ball.z);
      ballMesh.rotation.x += ball.vz * dt * 0.9;
      ballMesh.rotation.z -= ball.vx * dt * 0.9;
      ctrl._syncDropShadow(ballShadow, ball.x, ball.z, Math.max(0, ball.y - 1.05));

      ctrl._updateLiveHUD(DURATION - elapsed, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `⚽ ${r.goals}` })));

      if (elapsed >= DURATION) {
        const maxG = Math.max(1, ...racers.map((r) => r.goals));
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, Math.max(20, Math.min(100, Math.round((r.goals / maxG) * 100)))));
        ctrl._finishPartyMatch(scores, '⚽ FULL-TIME WHISTLE!');
      }
    }, syncStart);
  },

  // ==================== 15. 3D RISING LAVA TOWER ====================
  LAVA_CLIMB(ctrl) {
    const DURATION = 30.0;
    const STEPS = 13;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 10.5, z: 16.5 }, { x: 0, y: 2.5, z: 0 }, ctrl.allPilots);

    // Rising Bubbling 3D Magma Sea + Glowing Ember Surface Rings!
    const lavaMat = new THREE.MeshStandardMaterial({ color: 0xff3b00, emissive: 0xff2200, emissiveIntensity: 1.55, roughness: 0.3 });
    const lavaFloor = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 1.0, 32), lavaMat);
    lavaFloor.position.y = -4.2;
    const lavaGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(6.8, 0.25, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.72 })
    );
    lavaGlowRing.rotation.x = Math.PI / 2;
    lavaGlowRing.position.y = 0.55;
    lavaFloor.add(lavaGlowRing);
    ctrl.scene.minigameGroup.add(lavaFloor);
    // Towering Obsidian Volcanic Cavern Stalagmites surrounding the rising spire!
    const obsMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1917, emissive: 0x7c2d12, emissiveIntensity: 0.24, roughness: 0.55, flatShading: true });
    for (let s = 0; s < 6; s++) {
      const sa = -Math.PI * 0.88 + (s / 5) * (Math.PI * 0.76);
      const sh = 10.0 + (s % 3) * 4.5;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2, sh, 6), obsMat);
      spire.position.set(Math.cos(sa) * 14.8, sh * 0.42 - 4.0, Math.sin(sa) * 14.8);
      ctrl.scene.minigameGroup.add(spire);
    }

    // Build Spiraling 3D Stepping-Stone Spire!
    const platforms = [];
    // Wide base platform
    const basePlat = new THREE.Mesh(
      new THREE.CylinderGeometry(5.8, 6.2, 0.8, 24),
      new THREE.MeshStandardMaterial({ color: pal.deck, roughness: 0.45 })
    );
    basePlat.position.set(0, -0.4, 0);
    ctrl.scene.minigameGroup.add(basePlat);
    platforms.push({ x: 0, y: 0, z: 0, r: 5.8, mesh: basePlat });

    for (let i = 1; i <= STEPS; i++) {
      const ang = i * 0.62;
      const rad = i === STEPS ? 0 : 3.75;
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const py = i * 1.28;
      const pr = i === STEPS ? 3.4 : 2.45;
      const pMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(pr, pr * 0.9, 0.65, 16),
        new THREE.MeshStandardMaterial({
          color: i === STEPS ? 0xffe600 : pal.tile,
          emissive: i === STEPS ? 0xffaa00 : pal.rim,
          emissiveIntensity: i === STEPS ? 0.9 : 0.2,
          roughness: 0.35
        })
      );
      pMesh.position.set(px, py - 0.33, pz);
      ctrl.scene.minigameGroup.add(pMesh);
      // Glowing guide beacon ring on each stepping stone so climb route is crystal clear!
      const pRing = new THREE.Mesh(
        new THREE.TorusGeometry(pr * 0.94, 0.08, 8, 22),
        new THREE.MeshBasicMaterial({ color: i === STEPS ? 0xffe600 : 0x00ff9d })
      );
      pRing.rotation.x = Math.PI / 2;
      pRing.position.set(px, py + 0.02, pz);
      ctrl.scene.minigameGroup.add(pRing);
      platforms.push({ x: px, y: py, z: pz, r: pr, mesh: pMesh });
    }

    const summit = platforms[platforms.length - 1];
    const crown = createStar3D(0xffe600, 1.45);
    crown.position.set(summit.x, summit.y + 1.55, summit.z);
    ctrl.scene.minigameGroup.add(crown);

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 1.8,
      y: 0.2,
      z: 1.5,
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: true,
      coyote: 0.16,
      maxY: 0,
      alive: true,
      reachedTop: false,
      aiStepIdx: 1,
      shadow: ctrl._createDropShadow(0.85)
    }));

    let elapsed = 0;
    let lavaY = -4.2;

    const syncStart = () => {
      racers.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, r.y);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0, r.y - 0.14);
      });
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '0m' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      lavaY = -4.2 + elapsed * 0.72;
      lavaFloor.position.y = lavaY;
      lavaGlowRing.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.14);
      lavaMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 6) * 0.25;
      crown.rotation.y += 4 * dt;

      let leadY = 0;
      let aliveCount = 0;
      let summitWinner = false;

      racers.forEach((r) => {
        if (!r.alive) {
          r.shadow.visible = false;
          const pv = ctrl.scene.playerVisuals[r.pilot.id];
          if (pv) pv.group.position.y = lavaY - 2;
          return;
        }

        let dx = 0;
        let dz = 0;
        let wantJump = false;

        if (r.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(r.pilot.id, r.seatIdx, r);
          dx = v.dx;
          dz = v.dz;
          wantJump = ctrl._consumeDash(r.pilot.id);
        } else {
          // AI climbs platform by platform
          const curTarget = platforms[Math.min(platforms.length - 1, r.aiStepIdx)];
          const ox = curTarget.x - r.x;
          const oz = curTarget.z - r.z;
          const d = Math.hypot(ox, oz);
          if (d > 0.4) { dx = ox / d; dz = oz / d; }
          if (r.grounded && curTarget.y > r.y + 0.2 && d < 4.8) wantJump = true;
          if (d < curTarget.r * 0.7 && r.y >= curTarget.y - 0.25 && r.aiStepIdx < platforms.length - 1) {
            r.aiStepIdx += 1;
          }
        }

        if (r.grounded) r.coyote = 0.16;
        else r.coyote = Math.max(0, r.coyote - dt);

        if (wantJump && (r.grounded || r.coyote > 0)) {
          r.vy = 11.8;
          r.grounded = false;
          r.coyote = 0;
          sfx.hop();
          ctrl.scene.spawn3DShockwave({ x: r.x, y: r.y - 0.1, z: r.z }, r.pilot.hex);
        }

        r.vx = dx * 8.2;
        r.vz = dz * 8.2;
        r.vy -= 26 * dt;
        const prevY = r.y;
        r.x += r.vx * dt;
        r.z += r.vz * dt;
        r.y += r.vy * dt;

        // Platform landing collision
        r.grounded = false;
        let supportY = -99;
        for (const plat of platforms) {
          if (Math.hypot(r.x - plat.x, r.z - plat.z) <= plat.r + 0.35) {
            if (r.vy <= 0 && prevY >= plat.y - 0.25 && r.y <= plat.y + 0.25) {
              r.y = plat.y + 0.2;
              r.vy = 0;
              r.grounded = true;
              supportY = plat.y;
              break;
            } else if (plat.y <= r.y + 0.1) {
              supportY = Math.max(supportY, plat.y);
            }
          }
        }

        r.maxY = Math.max(r.maxY, r.y);
        leadY = Math.max(leadY, r.y);

        if (r.y < lavaY + 0.35) {
          r.alive = false;
          sfx.laserHit();
          ctrl.scene.spawn3DBurst({ x: r.x, y: lavaY + 0.6, z: r.z }, 0xff5500, 22);
          ctrl._spawnPopup(r.x, lavaY + 2.2, r.z, '🔥 MELTED!', '#ff5500');
          return;
        }

        aliveCount++;
        if (Math.hypot(r.x - summit.x, r.z - summit.z) < 2.2 && r.y >= summit.y - 0.2) {
          r.reachedTop = true;
          summitWinner = true;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: summit.x, y: summit.y + 1.5, z: summit.z }, 0xffe600, 34);
          ctrl._spawnPopup(summit.x, summit.y + 3.0, summit.z, '👑 SUMMIT!', '#ffe600');
        }

        ctrl._syncMech3D(r, dt, r.y);
        r.shadow.visible = supportY > -50;
        if (supportY > -50) ctrl._syncDropShadow(r.shadow, r.x, r.z, Math.max(0, r.y - supportY), supportY + 0.05);
      });

      // Dynamic rising camera!
      if (ctrl.scene.minigameCamera) {
        const camY = Math.max(9.5, leadY + 8.5);
        ctrl.scene.minigameCamera.pos.y = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.pos.y, camY, dt * 3.5);
        ctrl.scene.minigameCamera.look.y = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.look.y, leadY + 1.2, dt * 3.5);
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({
          name: r.pilot.name,
          hex: r.pilot.hex,
          val: r.alive ? `${Math.round((r.maxY / summit.y) * 100)}%` : 'MELTED!',
          out: !r.alive
        }))
      );

      if (elapsed >= DURATION || aliveCount <= 1 || summitWinner) {
        const scores = new Map();
        racers.forEach((r) => {
          const pct = Math.min(1, r.maxY / summit.y);
          scores.set(r.pilot.id, r.reachedTop ? 100 : Math.max(15, Math.round(pct * 90) + (r.alive ? 8 : 0)));
        });
        ctrl._finishPartyMatch(scores, summitWinner ? '🌋 SUMMIT CROWN CLAIMED!' : '🌋 LAVA CLIMB COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 16. 3D HIGH-NOON QUICK DRAW (3-ROUND STANDOFF!) ====================
  QUICK_DRAW(ctrl) {
    const ROUNDS = 4;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 7.2, z: 15.8 }, { x: 0, y: 1.6, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(20.0, 12.0, { ...pal, deck: 0xd99b56, deckAlt: 0xc4823e, rim: 0xf59e0b }, 'rings');
    ctrl._buildStadiumBackdrop(14.5, pal);

    // Spaghetti-Western High-Noon Main Street: Timber Saloon Facade + Swinging Doors + Saguaro Cacti!
    const saloonWood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
    const darkWood = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.82 });
    const saloonSignMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.25, clearcoat: 0.7 });
    const saloonWall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.6, 1.4), saloonWood);
    saloonWall.position.set(0, 2.3, -6.5);
    const saloonRoof = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.15, 1.55), darkWood);
    saloonRoof.position.set(0, 5.15, -6.45);
    const saloonSign = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.85, 0.24), saloonSignMat);
    saloonSign.position.set(0, 5.15, -5.65);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.24, 2.2), darkWood);
    awning.rotation.x = 0.2;
    awning.position.set(0, 3.25, -5.2);
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.75, 0.16), darkWood);
    doorL.position.set(-0.62, 1.25, -5.75);
    const doorR = doorL.clone();
    doorR.position.x = 0.62;
    ctrl.scene.minigameGroup.add(saloonWall, saloonRoof, saloonSign, awning, doorL, doorR);
    // 3D Saguaro Cacti with classic outstretched arms flanking the dusty street!
    const cactusMat = new THREE.MeshPhysicalMaterial({ color: 0x15803d, roughness: 0.55, clearcoat: 0.3 });
    [[-8.2, -4.8], [8.2, -4.8], [-9.2, -1.2], [9.2, -1.2]].forEach(([cx, cz]) => {
      const cac = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 3.2, 10), cactusMat);
      trunk.position.y = 1.6;
      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.15, 8), cactusMat);
      armL.position.set(-0.56, 2.1, 0);
      const bridgeL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.28), cactusMat);
      bridgeL.position.set(-0.34, 1.65, 0);
      const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.0, 8), cactusMat);
      armR.position.set(0.54, 1.75, 0);
      const bridgeR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.28), cactusMat);
      bridgeR.position.set(0.34, 1.35, 0);
      cac.add(trunk, armL, bridgeL, armR, bridgeR);
      cac.position.set(cx, 0, cz);
      ctrl.scene.minigameGroup.add(cac);
    });

    // 4 Contestants lined up in dramatic standoff pose
    const duelists = ctrl.allPilots.map((p, i) => {
      const mx = (i - 1.5) * 3.8;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(mx, 0.25, 0);
        pv.group.rotation.set(0, 0, 0);
      }
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: mx,
        pts: 0,
        roundReact: null,
        fouled: false,
        aiDelay: 0.24 + Math.random() * 0.34,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    duelists.forEach((d) => ctrl._syncDropShadow(d.shadow, d.x, 0, 0));

    // Animated 3D Sculpted Golden Decoy Bird + Spaghetti-Western Rolling Tumbleweed!
    const decoyBird = new THREE.Group();
    const birdMat = new THREE.MeshPhysicalMaterial({ color: 0xffe600, emissive: 0xf59e0b, emissiveIntensity: 0.35, roughness: 0.22, clearcoat: 0.85 });
    const birdBody = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), birdMat);
    birdBody.scale.set(1.25, 0.9, 0.9);
    const birdWingL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.85), birdMat);
    birdWingL.position.set(0, 0.14, -0.52);
    birdWingL.rotation.x = 0.28;
    const birdWingR = birdWingL.clone();
    birdWingR.position.z = 0.52;
    birdWingR.rotation.x = -0.28;
    const birdBeak = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 }));
    birdBeak.rotation.z = -Math.PI / 2;
    birdBeak.position.set(0.65, 0.04, 0);
    decoyBird.add(birdBody, birdWingL, birdWingR, birdBeak);
    decoyBird.visible = false;
    const tumbleweed = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({ color: 0xd97706, wireframe: true })
    );
    tumbleweed.position.set(-12, 0.7, 3.2);
    ctrl.scene.minigameGroup.add(decoyBird, tumbleweed);
    let decoyX = -14;
    let tumbleX = -12;

    let round = 0;
    let phase = 'WAIT'; // 'WAIT' | 'FAKE' | 'DRAW' | 'REVEAL'
    let phaseTimer = 2.0;
    let drawElapsed = 0;
    let fakeDone = false;

    const pushSignal = (sig, label, col) => {
      if (ctrl.dom.signalBanner) {
        ctrl.dom.signalBanner.classList.remove('hidden');
        ctrl.dom.signalBanner.style.color = col;
        ctrl.dom.signalBanner.style.borderColor = col;
        ctrl.dom.signalBanner.textContent = label;
      }
      if (ctrl.phoneMeta) {
        ctrl.phoneMeta = { ...ctrl.phoneMeta, signal: sig, signalLabel: label };
        ctrl.onPhoneMetaChange?.(ctrl.phoneMeta);
      }
    };

    const startStandoffRound = () => {
      phase = 'WAIT';
      phaseTimer = 1.6 + Math.random() * 1.8;
      drawElapsed = 0;
      decoyBird.visible = false;
      fakeDone = Math.random() < 0.38; // 62% chance of a tense fake-out!
      duelists.forEach((d) => {
        d.roundReact = null;
        d.fouled = false;
        d.aiDelay = 0.22 + Math.random() * 0.34;
      });
      pushSignal('WAIT', `🤠 ROUND ${round + 1}/${ROUNDS} — HOLD STEADY...`, '#ff2a54');
    };

    startStandoffRound();

    ctrl.scene.onMinigameTick = (dt, elapsed) => {
      if (!ctrl.active) return;
      ctrl._tickJuice(dt, elapsed);

      if (decoyBird.visible) {
        decoyX += 20 * dt;
        decoyBird.position.set(decoyX, 3.6 + Math.sin(elapsed * 16) * 0.65, 2.2);
        decoyBird.rotation.y += 8 * dt;
        if (decoyX > 15) decoyBird.visible = false;
      }

      // Gently roll western tumbleweed across foreground during tense standoff wait!
      tumbleX += (phase === 'WAIT' ? 2.6 : 6.0) * dt;
      if (tumbleX > 13) tumbleX = -13;
      tumbleweed.position.set(tumbleX, 0.65 + Math.abs(Math.sin(elapsed * 4.5)) * 0.45, 3.4);
      tumbleweed.rotation.z -= 4.2 * dt;

      // Dramatic spaghetti-western camera zoom!
      if (ctrl.scene.minigameCamera) {
        const targetZ = phase === 'WAIT' || phase === 'FAKE' ? 12.2 : 16.0;
        ctrl.scene.minigameCamera.pos.z = THREE.MathUtils.lerp(ctrl.scene.minigameCamera.pos.z, targetZ, dt * 1.5);
      }

      if (phase === 'WAIT' || phase === 'FAKE') {
        phaseTimer -= dt;
        // Check for premature flinch!
        duelists.forEach((d) => {
          if (d.fouled || d.seatIdx === -1) return;
          if (ctrl._consumeDash(d.pilot.id)) {
            d.fouled = true;
            d.pts = Math.max(0, d.pts - 10);
            sfx.trap();
            ctrl.scene.spawn3DShockwave({ x: d.x, y: 0.4, z: 0 }, '#ff2a54');
            ctrl._spawnPopup(d.x, 2.6, 0, '❌ FOUL! -10', '#ff2a54');
          }
        });

        if (phaseTimer <= 0) {
          if (!fakeDone) {
            fakeDone = true;
            phase = 'FAKE';
            phaseTimer = 1.15 + Math.random() * 1.1;
            decoyX = -14;
            decoyBird.visible = true;
            sfx.diceTick();
            pushSignal('FAKE', '🐦 FAKE-OUT! DON’T SHOOT!', '#ffe600');
          } else {
            phase = 'DRAW';
            drawElapsed = 0;
            sfx.quickDrawGo();
            pushSignal('DRAW', '⚡ DRAW! FIRE NOW!', '#00ff9d');
          }
        }
      } else if (phase === 'DRAW') {
        drawElapsed += dt;
        let allDone = true;
        duelists.forEach((d) => {
          if (d.fouled || d.roundReact != null) return;
          let fired = false;
          if (d.seatIdx !== -1) fired = ctrl._consumeDash(d.pilot.id);
          else if (drawElapsed >= d.aiDelay) fired = true;

          if (fired) {
            d.roundReact = drawElapsed;
            sfx.laserHit();
            ctrl._spawnBeam({ x: d.x, y: 1.4, z: 0.5 }, { x: d.x, y: 1.8, z: 12.0 }, d.pilot.color, 0.35, 0.16);
            ctrl.scene.spawn3DBurst({ x: d.x, y: 1.5, z: 0.8 }, d.pilot.color, 24);
            ctrl.scene.spawn3DShockwave({ x: d.x, y: 0.25, z: 0 }, d.pilot.hex);
            ctrl._spawnPopup(d.x, 2.8, 0, `⚡ ${Math.round(drawElapsed * 1000)}ms!`, '#00ff9d');
          } else {
            allDone = false;
          }
        });

        if (allDone || drawElapsed >= 1.8) {
          // Score fastest reactions!
          const valid = duelists.filter((d) => d.roundReact != null).sort((a, b) => a.roundReact - b.roundReact);
          const awards = [36, 24, 15, 8];
          valid.forEach((d, idx) => { d.pts += awards[idx] || 8; });
          const winner = valid[0];
          sfx.star();
          pushSignal(
            'REVEAL',
            winner ? `⚡ ${winner.pilot.name} FASTEST (${Math.round(winner.roundReact * 1000)}ms)!` : '😅 NOBODY DREW!',
            '#ffe600'
          );
          phase = 'REVEAL';
          phaseTimer = 1.85;
        }
      } else if (phase === 'REVEAL') {
        phaseTimer -= dt;
        if (phaseTimer <= 0) {
          round += 1;
          if (round >= ROUNDS) {
            const maxP = Math.max(15, ...duelists.map((d) => d.pts));
            const scores = new Map();
            duelists.forEach((d) => scores.set(d.pilot.id, Math.max(15, Math.min(100, Math.round((d.pts / maxP) * 100)))));
            return ctrl._finishPartyMatch(scores, '🤠 HIGH-NOON SHOWDOWN COMPLETE!');
          }
          startStandoffRound();
        }
      }

      ctrl._updateLiveHUD(
        phase === 'DRAW' ? Math.max(0, 1.8 - drawElapsed) : Math.max(0, phaseTimer),
        duelists.map((d) => ({
          name: d.pilot.name,
          hex: d.pilot.hex,
          val: d.fouled ? 'FOUL!' : d.roundReact != null ? `${Math.round(d.roundReact * 1000)}ms` : `${d.pts} pts`,
          out: d.fouled
        }))
      );
    };
  }
};
