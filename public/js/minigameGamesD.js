// Chaos Verse — 8 More Iconic Big-3 (Mario Party × LEGO Party × Pummel Party) 3D Mini-Games (Group D -> 32 Total!)
import * as THREE from 'three';
import { sfx } from './audio.js';
import { createGhost3D, createFishingTarget3D } from './minigameModels.js';

export const GAMES_GROUP_D = {
  // ==================== 25. FACTORY CONVEYOR CHAOS (Mario Party / LEGO Party / Pummel Foundry!) ====================
  CONVEYOR_CHAOS(ctrl) {
    const DURATION = 30.0;
    const W = 19.0;
    const D = 13.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.0, pal);

    // 3 Opposing High-Speed 3D Conveyor Belts!
    const belts = [
      { z: -4.2, dir: 1, speed: 4.8 },
      { z: 0.0, dir: -1, speed: 5.8 },
      { z: 4.2, dir: 1, speed: 4.8 }
    ];
    const chevTex = ctrl._makeChevronTexture('#00e5ff');
    belts.forEach((b) => {
      const mat = new THREE.MeshStandardMaterial({
        map: chevTex || null,
        color: chevTex ? 0xffffff : 0x1e293b,
        roughness: 0.4,
        metalness: 0.35
      });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.85, 3.85), mat);
      deck.position.set(0, -0.43, b.z);
      deck.receiveShadow = true;
      ctrl.scene.minigameGroup.add(deck);
      // Industrial Yellow/Steel Conveyor End Rollers on both sides of each belt!
      const rollerMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25, clearcoat: 0.7 });
      [-W / 2 - 0.2, W / 2 + 0.2].forEach((rx) => {
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 3.9, 12), rollerMat);
        roll.rotation.x = Math.PI / 2;
        roll.position.set(rx, -0.42, b.z);
        ctrl.scene.minigameGroup.add(roll);
      });
    });
    // Overhead Steel Toy-Factory Gantry Truss Beam behind the back belt!
    const facSteel = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.65, roughness: 0.35 });
    [-9.2, 9.2].forEach((fx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.4, 0.7), facSteel);
      col.position.set(fx, 2.7, -D / 2 - 0.9);
      ctrl.scene.minigameGroup.add(col);
    });
    const facBeam = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.65, 0.75), facSteel);
    facBeam.position.set(0, 5.3, -D / 2 - 0.9);
    ctrl.scene.minigameGroup.add(facBeam);

    // Electrified Crimson Shredder Danger Zones at Left & Right Ends!
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff0033, emissiveIntensity: 1.6 });
    [-W / 2 - 0.35, W / 2 + 0.35].forEach((hx) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, D), hazardMat);
      bar.position.set(hx, 0.25, 0);
      ctrl.scene.minigameGroup.add(bar);
    });

    const crates = [];
    const gears = [];
    const spawnCrate = () => {
      const b = belts[Math.floor(Math.random() * belts.length)];
      const sx = b.dir > 0 ? -W / 2 + 0.6 : W / 2 - 0.6;
      const isGear = Math.random() < 0.38;
      if (isGear) {
        const mesh = new THREE.Mesh(
          new THREE.TorusGeometry(0.62, 0.2, 8, 12),
          new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.4, metalness: 0.6 })
        );
        mesh.position.set(sx, 0.95, b.z + (Math.random() - 0.5) * 1.6);
        ctrl.scene.minigameGroup.add(mesh);
        gears.push({ x: sx, z: mesh.position.z, dir: b.dir, spd: b.speed, mesh });
      } else {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 1.15, 1.4),
          new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff1144, emissiveIntensity: 1.2, roughness: 0.3 })
        );
        mesh.position.set(sx, 0.58, b.z + (Math.random() - 0.5) * 1.4);
        ctrl.scene.minigameGroup.add(mesh);
        crates.push({ x: sx, z: mesh.position.z, dir: b.dir, spd: b.speed * 1.25, mesh });
      }
    };

    const racers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 2.8,
      z: (i % 2 === 0 ? -4.2 : 4.2),
      vx: 0,
      vz: 0,
      jumpH: 0,
      jumpVy: 0,
      hp: 3,
      invuln: 0,
      gears: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let spawnCd = 0.55;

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
        spawnCrate();
        spawnCd = Math.max(0.32, 0.62 - elapsed * 0.015);
      }

      for (let i = crates.length - 1; i >= 0; i--) {
        const c = crates[i];
        c.x += c.dir * c.spd * dt;
        c.mesh.position.x = c.x;
        if (Math.abs(c.x) > W / 2 + 1.2) {
          ctrl.scene.minigameGroup.remove(c.mesh);
          crates.splice(i, 1);
        }
      }

      for (let i = gears.length - 1; i >= 0; i--) {
        const g = gears[i];
        g.x += g.dir * g.spd * dt;
        g.mesh.position.x = g.x;
        g.mesh.rotation.y += 4 * dt;
        if (Math.abs(g.x) > W / 2 + 1.2) {
          ctrl.scene.minigameGroup.remove(g.mesh);
          gears.splice(i, 1);
        }
      }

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

        // Find current belt push!
        let beltPush = 0;
        for (const b of belts) {
          if (Math.abs(r.z - b.z) < 2.05) { beltPush = b.dir * b.speed; break; }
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
          // AI fights belt pull toward center and grabs nearby gears
          dx = -r.x * 0.25 - Math.sign(beltPush) * 0.55;
          if (gears.length) {
            const g = gears[0];
            dx += Math.sign(g.x - r.x) * 0.7;
            dz += Math.sign(g.z - r.z) * 0.8;
          }
          crates.forEach((c) => {
            if (Math.abs(c.z - r.z) < 1.5 && Math.abs(c.x - r.x) < 2.2 && r.jumpH <= 0.02) wantJump = true;
          });
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        if (wantJump && r.jumpH <= 0.02) {
          r.jumpVy = 12.0;
          sfx.hop();
        }
        if (r.jumpH > 0 || r.jumpVy > 0) {
          r.jumpVy -= 30 * dt;
          r.jumpH = Math.max(0, r.jumpH + r.jumpVy * dt);
          if (r.jumpH === 0) r.jumpVy = 0;
        }

        r.vx = dx * 10.2 + (r.jumpH <= 0.05 ? beltPush : beltPush * 0.25);
        r.vz = dz * 9.5;
        r.x += r.vx * dt;
        r.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, r.z + r.vz * dt));

        // Shredder wall hit!
        if (Math.abs(r.x) > W / 2 - 0.65) {
          r.x = Math.sign(r.x) * (W / 2 - 2.6);
          if (r.invuln <= 0) {
            r.hp -= 1;
            r.invuln = 1.2;
            sfx.laserHit();
            ctrl.scene.triggerShake(0.35, 0.2);
            ctrl._spawnPopup(r.x, 2.5, r.z, '⚡ ZAPPED!', '#ff2a54');
          }
        }

        // Crate collision (jump over them!)
        if (r.invuln <= 0 && r.jumpH < 0.95) {
          for (const c of crates) {
            if (Math.abs(r.x - c.x) < 1.2 && Math.abs(r.z - c.z) < 1.2) {
              r.hp -= 1;
              r.invuln = 1.15;
              sfx.trap();
              ctrl.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0xff2a54, 18);
              ctrl._spawnPopup(r.x, 2.5, r.z, '📦 -1 ♥', '#ff2a54');
              break;
            }
          }
        }

        // Collect Golden Gears
        for (let gi = gears.length - 1; gi >= 0; gi--) {
          const g = gears[gi];
          if (Math.hypot(r.x - g.x, r.z - g.z) < 1.35) {
            r.gears += 1;
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: g.x, y: 1.0, z: g.z }, 0xffe600, 14);
            ctrl._spawnPopup(g.x, 2.3, g.z, '⚙️ +14!', '#ffe600');
            ctrl.scene.minigameGroup.remove(g.mesh);
            gears.splice(gi, 1);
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
          val: r.hp > 0 ? `${'♥'.repeat(r.hp)} ⚙️${r.gears}` : 'OUT!',
          out: r.hp <= 0
        }))
      );

      if (elapsed >= DURATION || aliveCount === 0) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, Math.max(10, Math.min(100, r.hp * 22 + r.gears * 14))));
        ctrl._finishPartyMatch(scores, '⚙️ CONVEYOR CHAOS COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 26. HAUNTED FLASHLIGHT GHOST HUNT (Mario Party / Luigi's Mansion!) ====================
  GHOST_FLASHLIGHT(ctrl) {
    const DURATION = 36.0;
    const W = 25.0;
    const D = 19.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.5, z: 22.8 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x3b2219, deckAlt: 0x261510, rim: 0x4ade80 }, 'court');
    ctrl._buildStadiumBackdrop(18.5, pal);

    // Luigi's Mansion Haunted Library Backdrop: Mahogany Bookshelves + Stone Fireplace + Golden Candelabras!
    const woodMat = new THREE.MeshPhysicalMaterial({ color: 0x451a03, roughness: 0.52, clearcoat: 0.35 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 });
    const bookCols = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7];
    [-8.4, -4.4, 4.4, 8.4].forEach((bx, bi) => {
      const shelf = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.2, 1.0), woodMat);
      frame.position.y = 2.6;
      shelf.add(frame);
      for (let row = 0; row < 3; row++) {
        const books = new THREE.Mesh(
          new THREE.BoxGeometry(2.7, 0.9, 0.85),
          new THREE.MeshStandardMaterial({ color: bookCols[(bi + row) % bookCols.length], roughness: 0.5 })
        );
        books.position.set(0, 1.15 + row * 1.35, 0.16);
        shelf.add(books);
      }
      shelf.position.set(bx, 0, -D / 2 - 1.2);
      ctrl.scene.minigameGroup.add(shelf);
    });
    // Center Gothic Stone Hearth Fireplace with spooky green spectral flame!
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 4.2, 1.3), stoneMat);
    hearth.position.set(0, 2.1, -D / 2 - 1.2);
    const mantle = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.36, 1.55), woodMat);
    mantle.position.set(0, 4.25, -D / 2 - 1.15);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.55, 10), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    fire.position.set(0, 1.05, -D / 2 - 0.55);
    ctrl.scene.minigameGroup.add(hearth, mantle, fire);
    // Twin brass candelabras flanking the library
    const brassMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2, clearcoat: 0.9 });
    [-W / 2 - 0.9, W / 2 + 0.9].forEach((cx) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.38, 3.1, 10), brassMat);
      stand.position.set(cx, 1.55, -2.5);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      flame.position.set(cx, 3.35, -2.5);
      ctrl.scene.minigameGroup.add(stand, flame);
    });

    // Hunters equipped with glowing translucent 3D Flashlight Cones!
    const hunters = ctrl.allPilots.map((p, i) => {
      const beamGrp = new THREE.Group();
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.3, 6.4, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffe600, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
      );
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = 3.2;
      beamGrp.add(cone);
      ctrl.scene.minigameGroup.add(beamGrp);

      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: (i % 2 === 0 ? -5.5 : 5.5),
        z: (i < 2 ? -3.8 : 3.8),
        vx: 0,
        vz: 0,
        yaw: 0,
        flashCd: 0,
        pts: 0,
        beamGrp,
        cone,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    const ghosts = [];
    const spawnGhost = () => {
      const golden = Math.random() < 0.28;
      const gx = (Math.random() - 0.5) * (W - 3.5);
      const gz = (Math.random() - 0.5) * (D - 3.5);
      const mesh = createGhost3D(golden);
      const gMat = mesh.children[0].material;
      gMat.opacity = 0.34;
      mesh.position.set(gx, 0.45, gz);
      ctrl.scene.minigameGroup.add(mesh);
      ghosts.push({
        x: gx,
        z: gz,
        vx: (Math.random() - 0.5) * 5.2,
        vz: (Math.random() - 0.5) * 5.2,
        golden,
        val: golden ? 28 : 12,
        mesh,
        mat: gMat,
        lit: false
      });
    };
    for (let i = 0; i < 6; i++) spawnGhost();

    let elapsed = 0;
    const syncStart = () => {
      hunters.forEach((h) => {
        ctrl._syncMech3D(h, 0.016, 0.2);
        h.beamGrp.position.set(h.x, 1.0, h.z);
        ctrl._syncDropShadow(h.shadow, h.x, h.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, hunters.map((h) => ({ name: h.pilot.name, hex: h.pilot.hex, val: '👻 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      while (ghosts.length < 6) spawnGhost();

      ghosts.forEach((g, idx) => {
        g.x += g.vx * dt;
        g.z += g.vz * dt;
        if (Math.abs(g.x) > W / 2 - 1.2) g.vx *= -1;
        if (Math.abs(g.z) > D / 2 - 1.2) g.vz *= -1;
        g.mesh.position.set(g.x, 0.35 + Math.sin(elapsed * 5 + idx) * 0.26, g.z);
        g.mesh.rotation.y = Math.atan2(g.vx, g.vz);
        g.lit = false;
      });

      hunters.forEach((h) => {
        if (h.flashCd > 0) h.flashCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantFlash = false;
        if (h.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(h.pilot.id, h.seatIdx, h);
          dx = v.dx;
          dz = v.dz;
          wantFlash = ctrl._consumeDash(h.pilot.id);
        } else {
          let best = ghosts[0];
          let bestD = Infinity;
          ghosts.forEach((g) => {
            const d = Math.hypot(g.x - h.x, g.z - h.z) - (g.golden ? 3.5 : 0);
            if (d < bestD) { bestD = d; best = g; }
          });
          if (best) {
            const d = Math.max(0.1, Math.hypot(best.x - h.x, best.z - h.z));
            dx = (best.x - h.x) / d;
            dz = (best.z - h.z) / d;
            if (d < 5.4 && h.flashCd <= 0 && Math.random() < 0.08) wantFlash = true;
          }
        }

        h.vx = dx * 9.5;
        h.vz = dz * 9.5;
        h.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, h.x + h.vx * dt));
        h.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, h.z + h.vz * dt));
        if (Math.hypot(dx, dz) > 0.15) h.yaw = Math.atan2(dx, dz);

        h.beamGrp.position.set(h.x, 1.0, h.z);
        h.beamGrp.rotation.y = h.yaw;
        h.cone.material.opacity = h.flashCd > 0.65 ? 0.55 : 0.2;

        const fx = Math.sin(h.yaw);
        const fz = Math.cos(h.yaw);

        // Illuminate ghosts in flashlight cone!
        for (let gi = ghosts.length - 1; gi >= 0; gi--) {
          const g = ghosts[gi];
          const gx = g.x - h.x;
          const gz = g.z - h.z;
          const gd = Math.hypot(gx, gz);
          if (gd < 6.4 && gd > 0.05) {
            const dot = (gx / gd) * fx + (gz / gd) * fz;
            if (dot > 0.72) {
              g.lit = true;
              if (wantFlash && h.flashCd <= 0) {
                h.pts += g.val;
                if (g.golden) sfx.star();
                else sfx.coin();
                ctrl.scene.spawn3DBurst({ x: g.x, y: 1.2, z: g.z }, g.golden ? 0xffe600 : 0x4ade80, 22);
                ctrl._spawnPopup(g.x, 2.5, g.z, g.golden ? '👑 +28!' : '👻 +12!', g.golden ? '#ffe600' : '#4ade80');
                ctrl.scene.minigameGroup.remove(g.mesh);
                ghosts.splice(gi, 1);
              }
            }
          }
        }

        if (wantFlash && h.flashCd <= 0) {
          h.flashCd = 0.85;
          sfx.click();
          ctrl.scene.spawn3DShockwave({ x: h.x + fx * 2.5, y: 0.2, z: h.z + fz * 2.5 }, '#ffe600');
        }

        ctrl._syncMech3D(h, dt, 0.2);
        ctrl._syncDropShadow(h.shadow, h.x, h.z, 0);
      });

      ghosts.forEach((g) => {
        g.mat.opacity = g.lit ? 0.96 : 0.28;
        g.mesh.scale.setScalar(g.lit ? 1.22 : 1.0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, hunters.map((h) => ({ name: h.pilot.name, hex: h.pilot.hex, val: `👻 ${h.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(12, ...hunters.map((h) => h.pts));
        const scores = new Map();
        hunters.forEach((h) => scores.set(h.pilot.id, Math.max(15, Math.min(100, Math.round((h.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🔦 GHOST HUNT COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 27. 4-CORNER NEON AIR-HOCKEY (Mario Party / Pummel Bumper Puck!) ====================
  CYBER_HOCKEY(ctrl) {
    const DURATION = 42.0;
    const SIZE = 21.5;
    const GOAL_HALF = 3.2;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 23.5, z: 22.5 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    // Scratched Clearcoat Ice Hockey Rink Surface + Red/Blue Zone Lines + Frosted Plexiglass Dasher Boards!
    const icePbr = ctrl._makeFloorPBR('ice', 0xe0f2fe, 0xbae6fd, 0x38bdf8);
    const rinkDeck = new THREE.Mesh(
      new THREE.BoxGeometry(SIZE, 1.0, SIZE),
      new THREE.MeshPhysicalMaterial({ map: icePbr?.map || null, bumpMap: icePbr?.bumpMap || null, bumpScale: 0.05, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.08 })
    );
    rinkDeck.position.y = -0.5;
    rinkDeck.receiveShadow = true;
    const redLine = new THREE.Mesh(new THREE.BoxGeometry(SIZE - 0.6, 0.03, 0.26), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    redLine.position.y = 0.025;
    const blue1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, SIZE - 0.6), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
    blue1.position.set(0, 0.025, 0);
    const faceoff = new THREE.Mesh(new THREE.RingGeometry(2.6, 2.88, 36), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }));
    faceoff.rotation.x = -Math.PI / 2;
    faceoff.position.y = 0.03;
    ctrl.scene.minigameGroup.add(rinkDeck, redLine, blue1, faceoff);
    // Frosted Plexiglass Rink Dasher Walls along North/East/West perimeters
    const dasherMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.22, clearcoat: 0.85 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.28, roughness: 0.08, clearcoat: 1.0 });
    const northBoard = new THREE.Mesh(new THREE.BoxGeometry(SIZE + 0.6, 0.72, 0.36), dasherMat);
    northBoard.position.set(0, 0.36, -SIZE / 2 - 0.18);
    const northGlass = new THREE.Mesh(new THREE.BoxGeometry(SIZE + 0.6, 1.35, 0.12), glassMat);
    northGlass.position.set(0, 1.38, -SIZE / 2 - 0.18);
    ctrl.scene.minigameGroup.add(northBoard, northGlass);
    [-SIZE / 2 - 0.18, SIZE / 2 + 0.18].forEach((sx) => {
      const sideBoard = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.72, SIZE + 0.4), dasherMat);
      sideBoard.position.set(sx, 0.36, 0);
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, SIZE + 0.4), glassMat);
      sideGlass.position.set(sx, 1.38, 0);
      ctrl.scene.minigameGroup.add(sideBoard, sideGlass);
    });
    ctrl._buildStadiumBackdrop(18.5, pal);

    // 4 Side Goals (0=North, 1=East, 2=South, 3=West) colored to each pilot!
    const goalSides = [
      { x: 0, z: -SIZE / 2, rotY: 0, defendX: 0, defendZ: -SIZE / 2 + 1.8, axis: 'x' },
      { x: SIZE / 2, z: 0, rotY: Math.PI / 2, defendX: SIZE / 2 - 1.8, defendZ: 0, axis: 'z' },
      { x: 0, z: SIZE / 2, rotY: 0, defendX: 0, defendZ: SIZE / 2 - 1.8, axis: 'x' },
      { x: -SIZE / 2, z: 0, rotY: Math.PI / 2, defendX: -SIZE / 2 + 1.8, defendZ: 0, axis: 'z' }
    ];

    const keepers = ctrl.allPilots.map((p, i) => {
      const gs = goalSides[i % 4];
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(GOAL_HALF * 2, 0.35, 0.45),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.7 })
      );
      bar.position.set(gs.x, 0.25, gs.z);
      bar.rotation.y = gs.rotY;
      ctrl.scene.minigameGroup.add(bar);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        side: gs,
        x: gs.defendX,
        z: gs.defendZ,
        vx: 0,
        vz: 0,
        dashCd: 0,
        hitCd: 0,
        pts: 50,
        shadow: ctrl._createDropShadow(1.0)
      };
    });

    const pucks = [];
    const spawnPuck = () => {
      const ang = Math.random() * Math.PI * 2;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.75, 0.75, 0.32, 20),
        new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffaa00, emissiveIntensity: 1.4, metalness: 0.5, roughness: 0.2 })
      );
      m.position.set(0, 0.22, 0);
      ctrl.scene.minigameGroup.add(m);
      pucks.push({ x: 0, z: 0, vx: Math.cos(ang) * 9.5, vz: Math.sin(ang) * 9.5, lastHitId: null, mesh: m });
    };
    spawnPuck();
    spawnPuck();

    let elapsed = 0;
    const syncStart = () => {
      keepers.forEach((k) => {
        ctrl._syncMech3D(k, 0.016, 0.2);
        ctrl._syncDropShadow(k.shadow, k.x, k.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, keepers.map((k) => ({ name: k.pilot.name, hex: k.pilot.hex, val: '50' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      keepers.forEach((k) => {
        if (k.dashCd > 0) k.dashCd -= dt;
        if (k.hitCd > 0) k.hitCd -= dt;
        let dx = 0;
        let dz = 0;
        if (k.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(k.pilot.id, k.seatIdx, k);
          dx = v.dx;
          dz = v.dz;
          if (ctrl._consumeDash(k.pilot.id) && k.dashCd <= 0) {
            k.dashCd = 1.0;
            const l = Math.max(0.1, Math.hypot(dx, dz));
            k.vx += (dx / l) * 18;
            k.vz += (dz / l) * 18;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: k.x, y: 0.15, z: k.z }, k.pilot.hex);
          }
        } else {
          // AI defends its own goal line & intercepts nearest puck!
          let nearest = pucks[0];
          let bestD = Infinity;
          pucks.forEach((pk) => {
            const d = Math.hypot(pk.x - k.side.x, pk.z - k.side.z);
            if (d < bestD) { bestD = d; nearest = pk; }
          });
          if (nearest) {
            const tx = k.side.axis === 'x' ? Math.max(-GOAL_HALF, Math.min(GOAL_HALF, nearest.x)) : k.side.defendX;
            const tz = k.side.axis === 'z' ? Math.max(-GOAL_HALF, Math.min(GOAL_HALF, nearest.z)) : k.side.defendZ;
            const ox = tx - k.x, oz = tz - k.z;
            const d = Math.max(0.1, Math.hypot(ox, oz));
            if (d > 0.25) { dx = ox / d; dz = oz / d; }
          }
        }

        k.vx += dx * 34 * dt;
        k.vz += dz * 34 * dt;
        k.vx *= Math.pow(0.1, dt);
        k.vz *= Math.pow(0.1, dt);
        k.x = Math.max(-SIZE / 2 + 1.0, Math.min(SIZE / 2 - 1.0, k.x + k.vx * dt));
        k.z = Math.max(-SIZE / 2 + 1.0, Math.min(SIZE / 2 - 1.0, k.z + k.vz * dt));

        // Slap pucks with clean separation & slap cooldown (prevents 60fps wall-pin jitter!)
        pucks.forEach((pk) => {
          const px = pk.x - k.x, pz = pk.z - k.z;
          const pd = Math.hypot(px, pz);
          if (pd < 1.85) {
            const nx = pd > 0.001 ? px / pd : -Math.sign(k.side.x || 1);
            const nz = pd > 0.001 ? pz / pd : -Math.sign(k.side.z || 1);
            pk.x = Math.max(-SIZE / 2 + 0.72, Math.min(SIZE / 2 - 0.72, k.x + nx * 1.92));
            pk.z = Math.max(-SIZE / 2 + 0.72, Math.min(SIZE / 2 - 0.72, k.z + nz * 1.92));
            if (k.hitCd <= 0) {
              k.hitCd = 0.14;
              const pwr = Math.min(18.5, Math.max(12.5, Math.hypot(k.vx, k.vz) * 1.45));
              pk.vx = nx * pwr;
              pk.vz = nz * pwr;
              pk.lastHitId = k.pilot.id;
              sfx.pongHit();
              ctrl.scene.spawn3DBurst({ x: pk.x, y: 0.4, z: pk.z }, k.pilot.color, 8);
            }
          }
        });

        ctrl._syncMech3D(k, dt, 0.2);
        ctrl._syncDropShadow(k.shadow, k.x, k.z, 0);
      });

      // Puck-to-puck elastic separation so multi-pucks bounce crisply
      for (let i = 0; i < pucks.length; i++) {
        for (let j = i + 1; j < pucks.length; j++) {
          const a = pucks[i], b = pucks[j];
          const dx = b.x - a.x, dz = b.z - a.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.001 && d < 1.52) {
            const nx = dx / d, nz = dz / d;
            const ov = (1.52 - d) * 0.52;
            a.x -= nx * ov; a.z -= nz * ov;
            b.x += nx * ov; b.z += nz * ov;
            const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
            if (rel < 0) {
              a.vx += nx * rel; a.vz += nz * rel;
              b.vx -= nx * rel; b.vz -= nz * rel;
            }
          }
        }
      }

      pucks.forEach((pk) => {
        pk.x += pk.vx * dt;
        pk.z += pk.vz * dt;
        const spd = Math.hypot(pk.vx, pk.vz);
        if (spd < 8.5 && spd > 0.1) { pk.vx = (pk.vx / spd) * 8.5; pk.vz = (pk.vz / spd) * 8.5; }
        if (spd > 19) { pk.vx = (pk.vx / spd) * 19; pk.vz = (pk.vz / spd) * 19; }

        let scoredOn = -1;
        if (pk.z < -SIZE / 2 + 0.65) {
          if (Math.abs(pk.x) <= GOAL_HALF) scoredOn = 0;
          else { pk.z = -SIZE / 2 + 0.65; pk.vz = Math.abs(pk.vz); }
        } else if (pk.x > SIZE / 2 - 0.65) {
          if (Math.abs(pk.z) <= GOAL_HALF) scoredOn = 1;
          else { pk.x = SIZE / 2 - 0.65; pk.vx = -Math.abs(pk.vx); }
        } else if (pk.z > SIZE / 2 - 0.65) {
          if (Math.abs(pk.x) <= GOAL_HALF) scoredOn = 2;
          else { pk.z = SIZE / 2 - 0.65; pk.vz = -Math.abs(pk.vz); }
        } else if (pk.x < -SIZE / 2 + 0.65) {
          if (Math.abs(pk.z) <= GOAL_HALF) scoredOn = 3;
          else { pk.x = -SIZE / 2 + 0.65; pk.vx = Math.abs(pk.vx); }
        }

        if (scoredOn !== -1) {
          const victim = keepers[scoredOn];
          if (victim) {
            victim.pts = Math.max(0, victim.pts - 10);
            ctrl._spawnPopup(victim.side.x * 0.85, 2.2, victim.side.z * 0.85, '🥅 -10!', '#ff2a54');
          }
          const scorer = keepers.find((k) => k.pilot.id === pk.lastHitId && k !== victim);
          if (scorer) {
            scorer.pts += 15;
            ctrl._spawnPopup(scorer.x, 2.5, scorer.z, '🏒 GOAL +15!', scorer.pilot.hex);
          }
          sfx.star();
          ctrl.scene.triggerShake(0.32, 0.18);
          const a = Math.random() * Math.PI * 2;
          pk.x = 0; pk.z = 0;
          pk.vx = Math.cos(a) * 10;
          pk.vz = Math.sin(a) * 10;
          pk.lastHitId = null;
        }
        pk.mesh.position.set(pk.x, 0.22, pk.z);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, keepers.map((k) => ({ name: k.pilot.name, hex: k.pilot.hex, val: `🏒 ${k.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...keepers.map((k) => k.pts));
        const scores = new Map();
        keepers.forEach((k) => scores.set(k.pilot.id, Math.max(15, Math.min(100, Math.round((k.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🏒 NEON AIR-HOCKEY COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 28. MEGA ROCKET CHARGE MASH (Mario Party Domination / Tug-of-War Mash!) ====================
  TUG_MASH(ctrl) {
    const DURATION = 20.0;
    const TARGET_TAPS = 52;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 8.5, z: 16.5 }, { x: 0, y: 3.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(19.0, 10.0, { ...pal, deck: 0x334155, deckAlt: 0x1e293b, rim: 0xfacc15 }, 'rings');
    ctrl._buildStadiumBackdrop(14.5, pal);

    // NASA Space Launchpad Complex: Red-Steel Lattice Gantry Towers + White Spherical Fuel Tanks!
    const gantryMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.58 });
    const tankWhite = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, clearcoat: 0.88 });
    [-8.2, 8.2].forEach((gx) => {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.6, 1.15), gantryMat);
      tower.position.set(gx, 3.8, -4.1);
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.35, 16, 14), tankWhite);
      sphere.position.set(gx * 1.06, 1.35, -1.8);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 0.35), gantryMat);
      cross.position.set(gx - Math.sign(gx) * 1.2, 5.4, -3.6);
      ctrl.scene.minigameGroup.add(tower, sphere, cross);
    });

    const pilots = ctrl.allPilots.map((p, i) => {
      const px = (i - 1.5) * 4.0;
      // 3D Rocket Launch Silo & Glowing Power Pillar!
      const rocket = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.82, 2.8, 12),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.4 })
      );
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.68, 1.3, 12),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.9 })
      );
      nose.position.y = 2.05;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 1.5, 10),
        new THREE.MeshBasicMaterial({ color: 0xffe600 })
      );
      flame.rotation.x = Math.PI;
      flame.position.y = -1.9;
      rocket.add(body, nose, flame);
      rocket.position.set(px, 2.0, -2.6);
      ctrl.scene.minigameGroup.add(rocket);

      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(px, 0.25, 1.8);
        pv.group.rotation.set(0, 0, 0);
      }

      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: px,
        taps: 0,
        aiRate: 3.1 + Math.random() * 1.35,
        aiAcc: 0,
        rocket,
        flame,
        launched: false
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, pilots.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '0%' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      let winnerFound = false;
      pilots.forEach((r) => {
        if (r.seatIdx !== -1) {
          if (ctrl._consumeDash(r.pilot.id)) {
            r.taps += 1;
            sfx.diceTick();
            ctrl.scene.spawn3DBurst({ x: r.x, y: 1.5, z: -2.6 }, r.pilot.color, 6);
          }
        } else {
          r.aiAcc += dt * r.aiRate;
          while (r.aiAcc >= 1) {
            r.aiAcc -= 1;
            r.taps += 1;
          }
        }

        const frac = Math.min(1, r.taps / TARGET_TAPS);
        r.rocket.position.y = 2.0 + frac * 8.5;
        r.flame.scale.set(0.8 + frac * 0.8, 0.7 + frac * 1.4 + Math.sin(elapsed * 30) * 0.2, 0.8 + frac * 0.8);

        const pv = ctrl.scene.playerVisuals[r.pilot.id];
        if (pv) {
          pv.group.position.y = 0.25 + Math.abs(Math.sin(elapsed * (6 + frac * 14))) * 0.55;
        }

        if (r.taps >= TARGET_TAPS && !r.launched) {
          r.launched = true;
          winnerFound = true;
          sfx.star();
          ctrl.scene.triggerShake(0.45, 0.28);
          ctrl.scene.spawn3DBurst({ x: r.x, y: 10.5, z: -2.6 }, 0xffe600, 36);
          ctrl._spawnPopup(r.x, 6.0, -1.5, '🚀 LIFTOFF!', '#ffe600');
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        pilots.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `🚀 ${Math.min(100, Math.round((r.taps / TARGET_TAPS) * 100))}%` }))
      );

      if (elapsed >= DURATION || winnerFound) {
        const maxT = Math.max(10, ...pilots.map((r) => r.taps));
        const scores = new Map();
        pilots.forEach((r) => scores.set(r.pilot.id, r.launched ? 100 : Math.max(15, Math.min(96, Math.round((r.taps / maxT) * 95)))));
        ctrl._finishPartyMatch(scores, '🚀 ROCKET LIFTOFF COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 29. GIANT NEON PLINKO DROP (Mario Party Pachinko / LEGO Brick Drop!) ====================
  PLINKO_DROP(ctrl) {
    const DURATION = 24.0;
    const W = 15.0;
    const TOP_Y = 9.5;
    const BOT_Y = 0.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 6.2, z: 18.8 }, { x: 0, y: 4.8, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Game-Show Plinko Cabinet Frame + Illuminated Gold Marquee Crown + Warm Carnival Bulbs!
    const boardMesh = new THREE.Mesh(
      new THREE.BoxGeometry(W + 1.2, TOP_Y + 1.8, 0.5),
      new THREE.MeshPhysicalMaterial({ color: 0x0f172a, emissive: pal.rim, emissiveIntensity: 0.16, roughness: 0.3, clearcoat: 0.7 })
    );
    boardMesh.position.set(0, TOP_Y / 2 + 0.5, -0.6);
    const goldFrame = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18, clearcoat: 1.0 });
    const header = new THREE.Mesh(new THREE.BoxGeometry(W + 2.2, 1.15, 0.9), goldFrame);
    header.position.set(0, TOP_Y + 1.55, -0.45);
    ctrl.scene.minigameGroup.add(boardMesh, header);
    [-W / 2 - 0.85, W / 2 + 0.85].forEach((sx) => {
      const sidePillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, TOP_Y + 2.4, 0.9), goldFrame);
      sidePillar.position.set(sx, TOP_Y / 2 + 0.65, -0.45);
      ctrl.scene.minigameGroup.add(sidePillar);
    });
    for (let bx = -7.0; bx <= 7.0; bx += 1.4) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      bulb.position.set(bx, TOP_Y + 1.55, 0.08);
      ctrl.scene.minigameGroup.add(bulb);
    }

    const pegs = [];
    const pegMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x00e5ff, emissiveIntensity: 0.8 });
    for (let row = 0; row < 5; row++) {
      const cols = row % 2 === 0 ? 7 : 6;
      const py = 2.4 + row * 1.45;
      for (let c = 0; c < cols; c++) {
        const px = (c - (cols - 1) / 2) * 2.1;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.7, 10), pegMat);
        m.rotation.x = Math.PI / 2;
        m.position.set(px, py, 0);
        ctrl.scene.minigameGroup.add(m);
        pegs.push({ x: px, y: py, r: 0.28 });
      }
    }

    // 5 Scoring Buckets along the bottom!
    const buckets = [
      { x: -5.4, val: 10, col: 0x00e5ff, label: '+10' },
      { x: -2.7, val: -8, col: 0xff2a54, label: '-8' },
      { x: 0.0, val: 30, col: 0xffe600, label: '★+30' },
      { x: 2.7, val: -8, col: 0xff2a54, label: '-8' },
      { x: 5.4, val: 10, col: 0x00e5ff, label: '+10' }
    ];
    buckets.forEach((bk) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.8, 1.0),
        new THREE.MeshStandardMaterial({ color: bk.col, emissive: bk.col, emissiveIntensity: 1.1 })
      );
      m.position.set(bk.x, BOT_Y, 0);
      ctrl.scene.minigameGroup.add(m);
    });

    const droppers = ctrl.allPilots.map((p, i) => {
      const sx = (i - 1.5) * 3.2;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(sx, TOP_Y + 0.6, 0.3);
        pv.group.rotation.set(0, 0, 0);
      }
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        dropCd: 0.2,
        pts: 0
      };
    });

    const balls = [];
    const spawnBall = (d) => {
      d.dropCd = 0.85;
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshStandardMaterial({ color: d.pilot.color, emissive: d.pilot.color, emissiveIntensity: 1.3 })
      );
      m.position.set(d.x, TOP_Y, 0.15);
      ctrl.scene.minigameGroup.add(m);
      balls.push({ owner: d, x: d.x, y: TOP_Y, vx: (Math.random() - 0.5) * 1.4, vy: -1.5, mesh: m });
      sfx.click();
    };

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, droppers.map((d) => ({ name: d.pilot.name, hex: d.pilot.hex, val: '0 pts' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      droppers.forEach((d) => {
        if (d.dropCd > 0) d.dropCd -= dt;
        let moveX = 0;
        let wantDrop = false;
        if (d.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(d.pilot.id, d.seatIdx, { x: d.x, z: 0 });
          moveX = v.dx;
          wantDrop = ctrl._consumeDash(d.pilot.id);
        } else {
          const aimX = Math.sin(elapsed * 1.4 + d.pilot.id * 2) * 3.0;
          moveX = Math.sign(aimX - d.x) * 0.7;
          if (d.dropCd <= 0 && Math.random() < 0.08) wantDrop = true;
        }
        d.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, d.x + moveX * 10.5 * dt));
        if (wantDrop && d.dropCd <= 0) spawnBall(d);

        const pv = ctrl.scene.playerVisuals[d.pilot.id];
        if (pv) pv.group.position.set(d.x, TOP_Y + 0.6, 0.3);
      });

      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        b.vy -= 18 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (Math.abs(b.x) > W / 2 - 0.5) { b.x = Math.sign(b.x) * (W / 2 - 0.5); b.vx *= -0.75; }

        for (const peg of pegs) {
          const dx = b.x - peg.x, dy = b.y - peg.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < 0.42 + peg.r) {
            const nx = dx / dist, ny = dy / dist;
            b.x = peg.x + nx * (0.42 + peg.r);
            b.y = peg.y + ny * (0.42 + peg.r);
            b.vx = nx * 4.8 + (Math.random() - 0.5) * 2.2;
            b.vy = Math.max(1.2, ny * 4.8);
            sfx.diceTick();
          }
        }

        b.mesh.position.set(b.x, b.y, 0.15);

        if (b.y <= BOT_Y + 0.5) {
          let bestBk = buckets[0];
          let bestD = Infinity;
          buckets.forEach((bk) => {
            const d = Math.abs(b.x - bk.x);
            if (d < bestD) { bestD = d; bestBk = bk; }
          });
          b.owner.pts = Math.max(0, b.owner.pts + bestBk.val);
          if (bestBk.val >= 30) sfx.star();
          else if (bestBk.val > 0) sfx.coin();
          else sfx.trap();
          ctrl.scene.spawn3DBurst({ x: b.x, y: BOT_Y + 0.6, z: 0.2 }, bestBk.col, 16);
          ctrl._spawnPopup(b.x, BOT_Y + 2.0, 0.5, bestBk.label, bestBk.val > 0 ? '#ffe600' : '#ff2a54');
          ctrl.scene.minigameGroup.remove(b.mesh);
          balls.splice(i, 1);
        }
      }

      ctrl._updateLiveHUD(DURATION - elapsed, droppers.map((d) => ({ name: d.pilot.name, hex: d.pilot.hex, val: `🎰 ${d.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...droppers.map((d) => d.pts));
        const scores = new Map();
        droppers.forEach((d) => scores.set(d.pilot.id, Math.max(15, Math.min(100, Math.round((d.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🎰 NEON PLINKO COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 30. 4-LANE RHYTHM BEAT DROP (Mario Party / LEGO Party Dance-Off!) ====================
  RHYTHM_BEATS(ctrl) {
    const DURATION = 24.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 13.0, z: 16.5 }, { x: 0, y: 0.4, z: -1.2 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    const LANES = [
      { x: -4.2, col: '#00e5ff', hex: 0x00e5ff, label: '🔵 BEAT A', key: '1/X' },
      { x: -1.4, col: '#ffe600', hex: 0xffe600, label: '🟡 BEAT B', key: '2/Y' },
      { x: 1.4, col: '#00ff9d', hex: 0x00ff9d, label: '🟢 BEAT C', key: '3/A' },
      { x: 4.2, col: '#ff2a54', hex: 0xff2a54, label: '🔴 BEAT D', key: '4/B' }
    ];

    // Guitar-Hero 3D Concert Highway + Glowing Lane Dividers + Rock Stage Equalizer Backdrop!
    const highway = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 0.6, 22.0),
      new THREE.MeshPhysicalMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.45, clearcoat: 0.85 })
    );
    highway.position.set(0, -0.3, -2.5);
    ctrl.scene.minigameGroup.add(highway);
    for (const dx of [-5.8, -2.8, 0, 2.8, 5.8]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.08, 21.6),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })
      );
      rail.position.set(dx, 0.04, -2.5);
      ctrl.scene.minigameGroup.add(rail);
    }
    // Concert Stage Truss Arch & Bouncing Equalizer Columns at the far end of the highway!
    const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.25 });
    [-6.6, 6.6].forEach((tx) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.2, 0.65), trussMat);
      col.position.set(tx, 3.1, -13.2);
      ctrl.scene.minigameGroup.add(col);
    });
    const topTruss = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.6, 0.65), trussMat);
    topTruss.position.set(0, 6.2, -13.2);
    ctrl.scene.minigameGroup.add(topTruss);
    const eqBars = LANES.map((ln) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 2.4, 0.45),
        new THREE.MeshPhysicalMaterial({ color: ln.hex, emissive: ln.hex, emissiveIntensity: 0.9, clearcoat: 0.9 })
      );
      bar.position.set(ln.x, 1.4, -13.1);
      ctrl.scene.minigameGroup.add(bar);
      return bar;
    });

    // Hit-Zone Glowing Receptors at z = 2.0 (crystal clear ABOVE the slim bottom bar!)
    const HIT_Z = 2.0;
    const hitLine = new THREE.Mesh(
      new THREE.BoxGeometry(11.8, 0.06, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
    );
    hitLine.position.set(0, 0.05, HIT_Z);
    ctrl.scene.minigameGroup.add(hitLine);

    const receptors = LANES.map((ln) => {
      const rec = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.18, 10, 24),
        new THREE.MeshPhysicalMaterial({ color: ln.hex, emissive: ln.hex, emissiveIntensity: 1.4, clearcoat: 1.0 })
      );
      rec.rotation.x = Math.PI / 2;
      rec.position.set(ln.x, 0.14, HIT_Z);
      ctrl.scene.minigameGroup.add(rec);
      return { mesh: rec, pulse: 0 };
    });

    // Place 4 Mechs grooving along the side concert catwalk!
    ctrl.allPilots.forEach((p, idx) => {
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        const side = idx < 2 ? -7.8 : 7.8;
        const rz = idx % 2 === 0 ? -2.2 : 1.8;
        pv.group.position.set(side, 0.25, rz);
        pv.group.rotation.set(0, idx < 2 ? Math.PI / 2 : -Math.PI / 2, 0);
      }
    });

    const notes = [];
    const scores = new Map();
    ctrl.allPilots.forEach((p) => scores.set(p.id, 10));

    const spawnNote = () => {
      const laneIdx = Math.floor(Math.random() * 4);
      const ln = LANES[laneIdx];
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.78, 0.82, 0.38, 18),
        new THREE.MeshPhysicalMaterial({ color: ln.hex, emissive: ln.hex, emissiveIntensity: 1.4, clearcoat: 1.0 })
      );
      mesh.position.set(ln.x, 0.3, -12.0);
      ctrl.scene.minigameGroup.add(mesh);
      notes.push({ laneIdx, z: -12.0, hitBy: new Set(), mesh });
    };

    const hitLane = (pilotId, laneIdx) => {
      if (receptors[laneIdx]) receptors[laneIdx].pulse = 1.0;
      const match = notes.find((n) => n.laneIdx === laneIdx && !n.hitBy.has(pilotId) && Math.abs(n.z - HIT_Z) < 2.3);
      const pv = ctrl.scene.playerVisuals[pilotId];
      if (match) {
        match.hitBy.add(pilotId);
        const perfect = Math.abs(match.z - HIT_Z) < 1.0;
        const pts = perfect ? 14 : 8;
        scores.set(pilotId, Math.min(100, (scores.get(pilotId) || 0) + pts));
        if (perfect) sfx.coin();
        else sfx.click();
        if (pv) pv.poseMode = 'celebrate';
        ctrl.scene.spawn3DBurst({ x: LANES[laneIdx].x, y: 0.7, z: HIT_Z }, LANES[laneIdx].hex, 14);
        ctrl._spawnPopup(LANES[laneIdx].x, 2.2, HIT_Z, perfect ? '🎵 PERFECT!' : '🎵 GOOD!', LANES[laneIdx].col);
      } else {
        sfx.diceTick();
      }
    };

    // Push Ultra-Slim Single-Row Guitar-Hero Rhythm Bar to TV & 4-Pad to Phone!
    let deckShown = false;
    const showRhythmDeck = () => {
      if (deckShown) return;
      deckShown = true;
      ctrl.dom.triviaDeck?.classList.remove('hidden');
      ctrl.dom.triviaDeck?.classList.add('rhythm-bar');
      if (ctrl.dom.triviaGrid) {
        ctrl.dom.triviaGrid.innerHTML = LANES.map(
          (ln, idx) => `
            <button class="mg-trivia-btn" style="--opt-col:${ln.col}" data-beat="${idx}">
              <span style="color:${ln.col}; font-weight:900;">[${ln.key}]</span>
              <span>${ln.label}</span>
            </button>`
        ).join('');
        ctrl.dom.triviaGrid.querySelectorAll('[data-beat]').forEach((b) => {
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            hitLane(ctrl.localHumans[0]?.id ?? 0, Number(b.dataset.beat));
          });
        });
      }
    };
    ctrl.phoneMeta = {
      id: 'RHYTHM_BEATS',
      title: ctrl.gameMeta.title,
      shortName: ctrl.gameMeta.shortName,
      icon: ctrl.gameMeta.icon,
      color: ctrl.gameMeta.color,
      controlMode: 'TRIVIA',
      trivia: {
        qNum: 1,
        total: 1,
        q: '🎵 TAP COLOR WHEN BEAT HITS RING!',
        opts: LANES.map((l) => l.label),
        revealing: false,
        ans: null,
        pickedBySlot: {}
      }
    };
    ctrl.onPhoneMetaChange?.(ctrl.phoneMeta);
    ctrl.padAnswerHandler = (pid, idx) => hitLane(pid, idx);

    let elapsed = 0;
    let spawnCd = 0.4;

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      showRhythmDeck();
      elapsed += dt;

      // Animate bouncing stage equalizer bars & pulsing receptor rings!
      eqBars.forEach((b, bi) => {
        const h = 0.65 + Math.abs(Math.sin(elapsed * 6.5 + bi * 1.4)) * 1.35;
        b.scale.y = h;
      });
      receptors.forEach((rc) => {
        if (rc.pulse > 0) rc.pulse = Math.max(0, rc.pulse - dt * 5.5);
        rc.mesh.scale.setScalar(1 + rc.pulse * 0.34);
      });

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnNote();
        spawnCd = 0.72;
      }

      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i];
        n.z += 9.5 * dt;
        n.mesh.position.z = n.z;

        // AI hits beats near HIT_Z
        if (Math.abs(n.z - HIT_Z) < 0.7) {
          ctrl.allPilots.forEach((p) => {
            if (p.isBot && !n.hitBy.has(p.id) && Math.random() < 0.62) {
              hitLane(p.id, n.laneIdx);
            }
          });
        }

        if (n.z > HIT_Z + 3.2) {
          ctrl.scene.minigameGroup.remove(n.mesh);
          notes.splice(i, 1);
        }
      }

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        ctrl.allPilots.map((p) => ({ name: p.name, hex: p.hex, val: `🎵 ${scores.get(p.id) || 0}` }))
      );

      if (elapsed >= DURATION) {
        ctrl._finishPartyMatch(scores, '🎵 BEAT DROP SHOWDOWN COMPLETE!');
      }
    });
  },

  // ==================== 31. 3D PIER TREASURE FISHING (Mario Party Cast Aways / LEGO Fishing!) ====================
  TREASURE_FISHING(ctrl) {
    const DURATION = 30.0;
    const W = 19.0;
    const D = 13.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.0 }, { x: 0, y: 0, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.0, pal);

    // Sparkling Clearcoat Water Lagoon + Wooden Timber Pier + Red/White Striped Harbor Lighthouse!
    const water = new THREE.Mesh(
      new THREE.BoxGeometry(W, 0.5, D),
      new THREE.MeshPhysicalMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.25, roughness: 0.08, clearcoat: 1.0 })
    );
    water.position.set(0, -0.35, -1.2);
    const pierWood = ctrl._makeFloorPBR('wood', 0x92400e, 0x78350f, 0xd97706);
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(W, 0.7, 3.2),
      new THREE.MeshStandardMaterial({ map: pierWood?.map || null, bumpMap: pierWood?.bumpMap || null, bumpScale: 0.06, color: 0xffffff, roughness: 0.7 })
    );
    pier.position.set(0, 0.1, 6.4);
    ctrl.scene.minigameGroup.add(water, pier);
    // Wooden Harbor Bollards & Pilings along the pier edge
    const postWood = new THREE.MeshStandardMaterial({ color: 0x5c3415, roughness: 0.85 });
    for (let px = -8.5; px <= 8.5; px += 4.25) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.3, 10), postWood);
      piling.position.set(px, 0.65, 4.95);
      ctrl.scene.minigameGroup.add(piling);
    }
    // Red-and-White Striped Coastal Lighthouse on Rocky Outcrop behind the lagoon!
    const lh = new THREE.Group();
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 }));
    rock.position.y = 0.2;
    const lhRed = new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.3, clearcoat: 0.75 });
    const lhWht = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.28, clearcoat: 0.75 });
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 1.8, 14), lhRed); t1.position.y = 1.6;
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.8, 14), lhWht); t2.position.y = 3.4;
    const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1.5, 14), lhRed); t3.position.y = 5.05;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.95, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lamp.position.y = 6.2;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.95, 12), lhRed);
    roof.position.y = 7.1;
    lh.add(rock, t1, t2, t3, lamp, roof);
    lh.position.set(-7.2, 0, -9.2);
    ctrl.scene.minigameGroup.add(lh);

    // 4 Anglers on the Pier controlling glowing 3D Bobbers across the pool!
    const anglers = ctrl.allPilots.map((p, i) => {
      const mx = (i - 1.5) * 4.0;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(mx, 0.55, 6.4);
        pv.group.rotation.set(0, Math.PI, 0);
      }
      const bobber = new THREE.Mesh(
        new THREE.TorusGeometry(0.85, 0.16, 8, 22),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.6 })
      );
      bobber.rotation.x = Math.PI / 2;
      bobber.position.set(mx * 0.8, 0.12, 0);
      ctrl.scene.minigameGroup.add(bobber);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        mx,
        bx: mx * 0.8,
        bz: 0,
        reelCd: 0,
        pts: 0,
        bobber
      };
    });

    const fish = [];
    const spawnFish = () => {
      const r = Math.random();
      const kind = r < 0.25 ? 'chest' : r < 0.45 ? 'mine' : 'fish';
      const dir = Math.random() < 0.5 ? 1 : -1;
      const fx = dir > 0 ? -W / 2 - 1.0 : W / 2 + 1.0;
      const fz = -6.0 + Math.random() * 9.5;
      const mesh = createFishingTarget3D(kind, dir);
      mesh.position.set(fx, 0.35, fz);
      ctrl.scene.minigameGroup.add(mesh);
      fish.push({
        kind,
        x: fx,
        z: fz,
        vx: dir * (kind === 'chest' ? 4.2 : 5.6 + Math.random() * 2.5),
        val: kind === 'chest' ? 28 : kind === 'mine' ? -12 : 12,
        mesh
      });
    };
    for (let i = 0; i < 7; i++) {
      spawnFish();
      fish[i].x = (Math.random() - 0.5) * (W - 4);
      fish[i].mesh.position.x = fish[i].x;
    }

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, anglers.map((a) => ({ name: a.pilot.name, hex: a.pilot.hex, val: '🎣 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      while (fish.length < 7) spawnFish();
      for (let i = fish.length - 1; i >= 0; i--) {
        const f = fish[i];
        f.x += f.vx * dt;
        f.mesh.position.set(f.x, 0.25 + Math.sin(elapsed * 4 + i) * 0.14, f.z);
        if (Math.abs(f.x) > W / 2 + 2.2) {
          ctrl.scene.minigameGroup.remove(f.mesh);
          fish.splice(i, 1);
        }
      }

      anglers.forEach((a) => {
        if (a.reelCd > 0) a.reelCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantReel = false;
        if (a.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(a.pilot.id, a.seatIdx, { x: a.bx, z: a.bz });
          dx = v.dx;
          dz = v.dz;
          wantReel = ctrl._consumeDash(a.pilot.id);
        } else {
          const target = fish.find((f) => f.kind === 'chest') || fish.find((f) => f.kind === 'fish');
          if (target) {
            const ox = target.x - a.bx, oz = target.z - a.bz;
            const d = Math.hypot(ox, oz);
            if (d > 0.35) { dx = ox / d; dz = oz / d; }
            if (d < 1.25 && a.reelCd <= 0) wantReel = true;
          }
        }

        a.bx = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, a.bx + dx * 11.5 * dt));
        a.bz = Math.max(-6.4, Math.min(3.8, a.bz + dz * 11.5 * dt));
        a.bobber.position.set(a.bx, 0.12 + Math.sin(elapsed * 6 + a.pilot.id) * 0.08, a.bz);

        if (wantReel && a.reelCd <= 0) {
          a.reelCd = 0.65;
          ctrl._spawnBeam({ x: a.mx, y: 1.5, z: 6.2 }, { x: a.bx, y: 0.2, z: a.bz }, a.pilot.color, 0.22, 0.09);
          let caughtIdx = -1;
          for (let fi = fish.length - 1; fi >= 0; fi--) {
            if (Math.hypot(a.bx - fish[fi].x, a.bz - fish[fi].z) < 1.55) {
              caughtIdx = fi;
              break;
            }
          }
          if (caughtIdx !== -1) {
            const f = fish[caughtIdx];
            a.pts = Math.max(0, a.pts + f.val);
            if (f.kind === 'chest') sfx.star();
            else if (f.kind === 'mine') sfx.trap();
            else sfx.coin();
            ctrl.scene.spawn3DBurst({ x: f.x, y: 0.7, z: f.z }, f.kind === 'chest' ? 0xffe600 : f.kind === 'mine' ? 0xff2a54 : 0x38bdf8, 18);
            ctrl._spawnPopup(f.x, 2.2, f.z, f.kind === 'chest' ? '💰 +28!' : f.kind === 'mine' ? '💣 -12!' : '🐟 +12!', f.kind === 'chest' ? '#ffe600' : f.kind === 'mine' ? '#ff2a54' : '#38bdf8');
            ctrl.scene.minigameGroup.remove(f.mesh);
            fish.splice(caughtIdx, 1);
          } else {
            sfx.diceTick();
          }
        }
      });

      ctrl._updateLiveHUD(DURATION - elapsed, anglers.map((a) => ({ name: a.pilot.name, hex: a.pilot.hex, val: `🎣 ${a.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(12, ...anglers.map((a) => a.pts));
        const scores = new Map();
        anglers.forEach((a) => scores.set(a.pilot.id, Math.max(15, Math.min(100, Math.round((a.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🎣 TREASURE FISHING COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 32. GIANT PENDULUM HAMMER ARENA (Mario Party / LEGO Party / Pummel Pendulum!) ====================
  HAMMER_SWING(ctrl) {
    const DURATION = 30.0;
    const ARENA_R = 13.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 21.0, z: 22.5 }, { x: 0, y: 0.6, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(17.5, pal);

    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_R, ARENA_R * 0.92, 1.1, 40),
      new THREE.MeshStandardMaterial({ map: ctrl._makeFloorTexture('rings', pal.deck, pal.deckAlt, 0xf97316), roughness: 0.4 })
    );
    disc.position.y = -0.55;
    ctrl.scene.minigameGroup.add(disc);
    // Medieval Castle Battlement Parapet Towers flanking the Pendulum Arena!
    const castleStone = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78 });
    [-ARENA_R - 1.6, ARENA_R + 1.6].forEach((cx) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 8.8, 12), castleStone);
      tower.position.set(cx, 3.6, -2.5);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.9, 1.0, 12), castleStone);
      cap.position.set(cx, 8.3, -2.5);
      ctrl.scene.minigameGroup.add(tower, cap);
    });

    // 3 Colossal Swinging 3D Pendulum Hammers!
    const hammers = [-4.6, 0, 4.6].map((hz, idx) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, 9.2, hz);
      const arm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 8.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 })
      );
      arm.position.y = -4.1;
      const head = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.15, 2.4, 14),
        new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff1144, emissiveIntensity: 1.15, roughness: 0.25 })
      );
      head.rotation.z = Math.PI / 2;
      head.position.y = -8.2;
      pivot.add(arm, head);
      ctrl.scene.minigameGroup.add(pivot);

      const shadow = ctrl._createDropShadow(1.35);
      return { pivot, hz, phase: idx * 2.1, speed: 2.1 + idx * 0.35, hx: 0, hy: 1.0, shadow };
    });

    const racers = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2 + 0.5;
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 6.2,
        y: 0.2,
        z: Math.sin(a) * 6.2,
        vx: 0,
        vy: 0,
        vz: 0,
        dashCd: 0,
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
      ctrl._updateLiveHUD(DURATION, racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: 'IN' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      // Swing giant hammers across their lanes!
      hammers.forEach((hm) => {
        const ang = Math.sin(elapsed * (hm.speed + elapsed * 0.04) + hm.phase) * 0.92;
        hm.pivot.rotation.z = ang;
        hm.hx = Math.sin(ang) * 8.2;
        hm.hy = 9.2 - Math.cos(ang) * 8.2;
        ctrl._syncDropShadow(hm.shadow, hm.hx, hm.hz, Math.max(0, hm.hy - 1.0));
      });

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
          }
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
            r.dashCd = 1.2;
            const len = Math.max(0.1, Math.hypot(dx, dz));
            r.vx += (dx / len) * 18.0;
            r.vz += (dz / len) * 18.0;
            sfx.boost();
            ctrl.scene.spawn3DShockwave({ x: r.x, y: 0.15, z: r.z }, r.pilot.hex);
          }
        } else {
          const distC = Math.hypot(r.x, r.z);
          if (distC > ARENA_R * 0.65) {
            dx = -r.x / distC;
            dz = -r.z / distC;
          }
          hammers.forEach((hm) => {
            if (hm.hy < 2.6 && Math.hypot(r.x - hm.hx, r.z - hm.hz) < 3.4) {
              const d = Math.max(0.1, Math.hypot(r.x - hm.hx, r.z - hm.hz));
              dx += ((r.x - hm.hx) / d) * 2.4;
              dz += ((r.z - hm.hz) / d) * 2.4;
            }
          });
          const l = Math.hypot(dx, dz);
          if (l > 1) { dx /= l; dz /= l; }
        }

        r.vx += dx * 30 * dt;
        r.vz += dz * 30 * dt;
        r.vx *= Math.pow(0.12, dt);
        r.vz *= Math.pow(0.12, dt);
        r.x += r.vx * dt;
        r.z += r.vz * dt;

        // Check giant hammer smash!
        hammers.forEach((hm) => {
          if (hm.hy < 2.1 && Math.hypot(r.x - hm.hx, r.z - hm.hz) < 1.85) {
            const dirX = Math.sign(r.x - hm.hx || 1);
            r.vx += dirX * 22;
            r.vz += (r.z - hm.hz) * 6;
            sfx.mineExplode();
            ctrl.scene.triggerShake(0.45, 0.24);
            ctrl.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0xff2a54, 24);
            ctrl._spawnPopup(r.x, 2.6, r.z, '🔨 SMASHED!', '#ff2a54');
          }
        });

        if (Math.hypot(r.x, r.z) > ARENA_R + 0.35) {
          r.alive = false;
          r.vy = 3.5;
          r.score = Math.round(16 + (elapsed / DURATION) * 74);
          sfx.laserHit();
          ctrl._spawnPopup(r.x, 2.4, r.z, '💥 RING OUT!', '#ff2a54');
        } else {
          aliveCount++;
          ctrl._syncMech3D(r, dt, 0.2);
          ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
        }
      });

      ctrl._updateLiveHUD(
        DURATION - elapsed,
        racers.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: r.alive ? 'SAFE' : 'OUT!', out: !r.alive }))
      );

      if (elapsed >= DURATION || aliveCount <= 1) {
        const scores = new Map();
        racers.forEach((r) => scores.set(r.pilot.id, r.alive ? (aliveCount === 1 ? 100 : 92) : r.score));
        ctrl._finishPartyMatch(scores, '🔨 PENDULUM ARENA COMPLETE!');
      }
    }, syncStart);
  }
};
