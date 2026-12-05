// Chaos Verse — Full-Screen 3D WebGL Party Mini-Games (Group F: Games 41–48)
// 8 More Zero-Overlap Big-3 Classics (Mario Party · LEGO Party · Pummel Party)
// 41. SKATE_HALFPIPE  — Neon Trick Halfpipe (Carve the curved 3D ramp & launch for floating Gold Trick Rings!)
// 42. PIZZA_DELIVERY  — Turbo Chef Order Dash (Grab the called ingredient station & dash to the center bell!)
// 43. MEGA_BOWLING    — Giant 3D Mech Bowling (Roll plasma bowling balls down 4 alleys for flying-pin Strikes!)
// 44. TIDAL_SURF      — Tsunami Wave Rider (Surf a glowing ocean swell, grab Gold Pearls & hop sea-mines!)
// 45. BOXING_RING     — 3D Knockout Boxing Ring (Roped championship ring — land power punches & rope combos!)
// 46. MAGNET_HEIST    — Gantry Claw Vault Heist (Steer overhead 3D crane claws to hoist Gold Bars & Gems!)
// 47. LASER_MAZE      — Vault Laser-Grid Heist (Cross sweeping security lasers to steal the Diamond Core & return!)
// 48. TRAIN_ROOFTOP   — Hyper-Train Rooftop Rush (Sprint & leap across speeding 3D train cars under tunnel arches!)

import * as THREE from 'three';
import { sfx } from './audio.js';
import { createBowlingPin3D, createGoldBar3D, createGem3D, createStar3D, createBomb3D, createBriefcase3D, createClamPearl3D, createFishingTarget3D } from './minigameModels.js';

export const GAMES_GROUP_F = {
  // ==================== 41. NEON TRICK HALFPIPE (Mario Party / LEGO Party Skate Halfpipe!) ====================
  SKATE_HALFPIPE(ctrl) {
    const DURATION = 30.0;
    const W = 18.0;
    const D = 14.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.8 }, { x: 0, y: 1.2, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Curved Honey-Oak Plywood Vert Halfpipe Ramp + Gleaming Chrome Coping Pipes!
    const skateWood = ctrl._makeFloorPBR('court', 0xd9a05b, 0xc88d48, 0xef4444);
    const rampMat = new THREE.MeshStandardMaterial({
      map: skateWood?.map || null,
      bumpMap: skateWood?.bumpMap || null,
      bumpScale: 0.05,
      color: 0xeed2ab,
      roughness: 0.32,
      metalness: 0.08
    });
    const flatBase = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.8, D), rampMat);
    flatBase.position.set(0, -0.4, 0);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.7, D), rampMat);
    leftWall.position.set(-6.6, 1.35, 0);
    leftWall.rotation.z = -0.58;
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.7, D), rampMat);
    rightWall.position.set(6.6, 1.35, 0);
    rightWall.rotation.z = 0.58;
    // Gleaming Chrome Vert Coping Rails along both top lips!
    const chromeMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.12, clearcoat: 1.0 });
    for (const sx of [-9.15, 9.15]) {
      const coping = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, D + 0.3, 12), chromeMat);
      coping.rotation.x = Math.PI / 2;
      coping.position.set(sx, 3.15, 0);
      ctrl.scene.minigameGroup.add(coping);
    }
    ctrl.scene.minigameGroup.add(flatBase, leftWall, rightWall);

    const surfaceY = (x) => {
      const ax = Math.abs(x);
      if (ax <= 3.8) return 0.2;
      return 0.2 + (ax - 3.8) * 0.62;
    };

    // Floating 3D Trick Stars & Faceted Gems high along both halfpipe lips + center air!
    const rings = [];
    const spawnRing = () => {
      const side = Math.random() < 0.42 ? -7.2 : Math.random() < 0.72 ? 7.2 : 0;
      const isGold = side !== 0;
      const rx = side + (Math.random() - 0.5) * 1.4;
      const rz = (Math.random() - 0.5) * (D - 3.2);
      const ry = surfaceY(rx) + (isGold ? 2.2 : 1.1);
      const col = isGold ? 0xffe600 : 0x00e5ff;
      const mesh = isGold ? createStar3D(0xffe600, 1.15) : createGem3D(0x00e5ff, 1.05);
      mesh.position.set(rx, ry, rz);
      ctrl.scene.minigameGroup.add(mesh);
      rings.push({ x: rx, y: ry, z: rz, val: isGold ? 22 : 10, col, mesh });
    };
    for (let i = 0; i < 8; i++) spawnRing();

    const skaters = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 2.2,
      y: 0.2,
      z: (i - 1.5) * 1.4,
      vx: 0,
      vy: 0,
      vz: 0,
      airborne: false,
      trickCd: 0,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    const syncStart = () => {
      skaters.forEach((s) => {
        ctrl._syncMech3D(s, 0.016, s.y);
        ctrl._syncDropShadow(s.shadow, s.x, s.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, skaters.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: '🛹 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      while (rings.length < 7) spawnRing();
      rings.forEach((rg) => { rg.mesh.rotation.y += dt * 2.6; });

      skaters.forEach((s) => {
        if (s.trickCd > 0) s.trickCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantJump = false;

        if (s.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(s.pilot.id, s.seatIdx, s);
          dx = v.dx;
          dz = v.dz;
          wantJump = ctrl._consumeDash(s.pilot.id);
        } else {
          let best = rings[0];
          let bestD = Infinity;
          rings.forEach((rg) => {
            const d = Math.hypot(rg.x - s.x, rg.z - s.z);
            if (d < bestD) { bestD = d; best = rg; }
          });
          if (best) {
            const ox = best.x - s.x, oz = best.z - s.z;
            const d = Math.max(0.1, Math.hypot(ox, oz));
            dx = ox / d;
            dz = oz / d;
            if (d < 2.2 && !s.airborne && best.y > surfaceY(s.x) + 1.2) wantJump = true;
          }
        }

        // Halfpipe gravity gently pulls skaters back toward the trough!
        const slopePull = Math.abs(s.x) > 3.8 ? -Math.sign(s.x) * 7.5 : 0;
        s.vx += (dx * 34 + slopePull) * dt;
        s.vz += dz * 32 * dt;
        s.vx *= Math.pow(0.16, dt);
        s.vz *= Math.pow(0.12, dt);
        s.x = Math.max(-W / 2 + 1.1, Math.min(W / 2 - 1.1, s.x + s.vx * dt));
        s.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, s.z + s.vz * dt));

        const gY = surfaceY(s.x);
        if (wantJump && !s.airborne && s.trickCd <= 0) {
          s.airborne = true;
          s.vy = 11.8;
          s.trickCd = 0.55;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: s.x, y: gY, z: s.z }, s.pilot.hex);
        }

        if (s.airborne) {
          s.vy -= 26 * dt;
          s.y += s.vy * dt;
          if (s.y <= gY) {
            s.y = gY;
            s.vy = 0;
            s.airborne = false;
          }
        } else {
          s.y = gY;
        }

        for (let ri = rings.length - 1; ri >= 0; ri--) {
          const rg = rings[ri];
          if (Math.hypot(s.x - rg.x, s.z - rg.z) < 1.65 && Math.abs(s.y - rg.y) < 1.95) {
            s.pts += rg.val;
            if (rg.val >= 20) sfx.star();
            else sfx.coin();
            ctrl.scene.spawn3DBurst({ x: rg.x, y: rg.y, z: rg.z }, rg.col, 16);
            ctrl._spawnPopup(rg.x, rg.y + 1.4, rg.z, rg.val >= 20 ? '🛹 AIR +22!' : '🛹 +10!', rg.val >= 20 ? '#ffe600' : '#00e5ff');
            ctrl.scene.minigameGroup.remove(rg.mesh);
            rings.splice(ri, 1);
          }
        }

        ctrl._syncMech3D(s, dt, s.y);
        if (s.airborne) {
          const pv = ctrl.scene.playerVisuals[s.pilot.id];
          if (pv) pv.group.rotation.y += dt * 10;
        }
        ctrl._syncDropShadow(s.shadow, s.x, s.z, Math.max(0, s.y - gY));
      });

      ctrl._updateLiveHUD(DURATION - elapsed, skaters.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: `🛹 ${s.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...skaters.map((s) => s.pts));
        const scores = new Map();
        skaters.forEach((s) => scores.set(s.pilot.id, Math.max(15, Math.min(100, Math.round((s.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🛹 HALFPIPE SHOWDOWN COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 42. TURBO CHEF ORDER DASH (Mario Party / LEGO Party Kitchen Rush!) ====================
  PIZZA_DELIVERY(ctrl) {
    const DURATION = 38.0;
    const W = 24.0;
    const D = 18.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 22.0, z: 22.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, pal, 'court');
    ctrl._buildStadiumBackdrop(18.5, pal);

    // Sculpted 3D Brick Wood-Fired Pizza Oven with Glowing Hearth & Chimney at Back Counter!
    const oven = new THREE.Group();
    const brickMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 });
    const ovenBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 3.0), brickMat);
    ovenBase.position.y = 1.1;
    const ovenDome = new THREE.Mesh(new THREE.SphereGeometry(2.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), brickMat);
    ovenDome.position.y = 2.15;
    const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 2.4, 10), brickMat);
    chimney.position.set(0, 4.9, -0.3);
    const hearthFire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.2, 14, 1, false, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xff6b00 })
    );
    hearthFire.rotation.x = Math.PI / 2;
    hearthFire.position.set(0, 2.25, 1.52);
    oven.add(ovenBase, ovenDome, chimney, hearthFire);
    oven.position.set(0, 0, -D / 2 - 2.0);
    ctrl.scene.minigameGroup.add(oven);

    // 4 Corner Ingredient Stations + Center Gold Serving Counter!
    const STATIONS = [
      { name: '🧀 CHEESE', col: 0xffe600, hex: '#ffe600', x: -8.8, z: -6.2 },
      { name: '🍕 PEPPERONI', col: 0xff2a54, hex: '#ff2a54', x: 8.8, z: -6.2 },
      { name: '🌿 BASIL', col: 0x00ff9d, hex: '#00ff9d', x: -8.8, z: 6.2 },
      { name: '🧊 SODA', col: 0x00e5ff, hex: '#00e5ff', x: 8.8, z: 6.2 }
    ];
    STATIONS.forEach((st) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.65, 0.9, 16),
        new THREE.MeshStandardMaterial({ color: st.col, emissive: st.col, emissiveIntensity: 0.85, roughness: 0.3 })
      );
      m.position.set(st.x, 0.45, st.z);
      ctrl.scene.minigameGroup.add(m);
    });

    const bellRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.22, 8, 28),
      new THREE.MeshStandardMaterial({ color: 0xffe600, emissive: 0xffe600, emissiveIntensity: 1.4 })
    );
    bellRing.rotation.x = Math.PI / 2;
    bellRing.position.set(0, 0.14, 0);
    ctrl.scene.minigameGroup.add(bellRing);

    const chefs = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2;
      // Real Sculpted 3D Golden Crust Pepperoni Pizza carried overhead!
      const carryMesh = new THREE.Group();
      const crust = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.11, 8, 18),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 })
      );
      crust.rotation.x = Math.PI / 2;
      const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.35 });
      const cheese = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.09, 16), cheeseMat);
      carryMesh.add(crust, cheese);
      const pepMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
      for (let pp = 0; pp < 5; pp++) {
        const pa = (pp / 5) * Math.PI * 2;
        const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 8), pepMat);
        pep.position.set(Math.cos(pa) * 0.28, 0.06, Math.sin(pa) * 0.28);
        carryMesh.add(pep);
      }
      carryMesh.material = cheeseMat; // Keep compatibility with carryMesh.material.color.setHex(...)
      carryMesh.visible = false;
      ctrl.scene.minigameGroup.add(carryMesh);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 3.0,
        y: 0.2,
        z: Math.sin(a) * 2.5,
        vx: 0,
        vz: 0,
        dashCd: 0,
        carrying: -1,
        carryMesh,
        pts: 0,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    let activeOrder = 0;
    const setOrder = () => {
      activeOrder = Math.floor(Math.random() * STATIONS.length);
      const st = STATIONS[activeOrder];
      ctrl.dom.signalBanner?.classList.remove('hidden');
      if (ctrl.dom.signalBanner) {
        ctrl.dom.signalBanner.textContent = `🛎️ ORDER UP: DELIVER ${st.name} TO CENTER!`;
        ctrl.dom.signalBanner.style.background = st.hex;
        ctrl.dom.signalBanner.style.color = '#070b18';
      }
      sfx.quickDrawGo();
    };

    let elapsed = 0;
    const syncStart = () => {
      chefs.forEach((c) => {
        ctrl._syncMech3D(c, 0.016, 0.2);
        ctrl._syncDropShadow(c.shadow, c.x, c.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, chefs.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: '🍕 0' })));
      setOrder();
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      const orderSt = STATIONS[activeOrder];

      chefs.forEach((c) => {
        if (c.dashCd > 0) c.dashCd -= dt;
        let dx = 0;
        let dz = 0;
        let wantDash = false;

        if (c.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(c.pilot.id, c.seatIdx, c);
          dx = v.dx;
          dz = v.dz;
          wantDash = ctrl._consumeDash(c.pilot.id);
        } else {
          const tx = c.carrying === activeOrder ? 0 : orderSt.x;
          const tz = c.carrying === activeOrder ? 0 : orderSt.z;
          const ox = tx - c.x, oz = tz - c.z;
          const d = Math.max(0.1, Math.hypot(ox, oz));
          dx = ox / d;
          dz = oz / d;
          if (c.dashCd <= 0 && d > 4.0 && Math.random() < 0.04) wantDash = true;
        }

        if (wantDash && c.dashCd <= 0) {
          c.dashCd = 1.35;
          const l = Math.max(0.1, Math.hypot(dx, dz));
          c.vx += (dx / l) * 18.0;
          c.vz += (dz / l) * 18.0;
          sfx.boost();
          ctrl.scene.spawn3DShockwave({ x: c.x, y: 0.16, z: c.z }, c.pilot.hex);
        }

        c.vx += dx * 32 * dt;
        c.vz += dz * 32 * dt;
        c.vx *= Math.pow(0.09, dt);
        c.vz *= Math.pow(0.09, dt);
        c.x = Math.max(-W / 2 + 0.9, Math.min(W / 2 - 0.9, c.x + c.vx * dt));
        c.z = Math.max(-D / 2 + 0.9, Math.min(D / 2 - 0.9, c.z + c.vz * dt));

        // Pick up ingredient from station
        STATIONS.forEach((st, idx) => {
          if (Math.hypot(c.x - st.x, c.z - st.z) < 2.25 && c.carrying !== idx) {
            c.carrying = idx;
            c.carryMesh.visible = true;
            c.carryMesh.material.color.setHex(st.col);
            c.carryMesh.material.emissive.setHex(st.col);
            sfx.click();
          }
        });

        // Deliver matching order to center bell!
        if (c.carrying === activeOrder && Math.hypot(c.x, c.z) < 2.35) {
          c.pts += 20;
          c.carrying = -1;
          c.carryMesh.visible = false;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: 0, y: 1.2, z: 0 }, orderSt.col, 24);
          ctrl._spawnPopup(c.x, 2.5, c.z, '🍕 ORDER +20!', c.pilot.hex);
          setOrder();
        }

        if (c.carryMesh.visible) c.carryMesh.position.set(c.x, 2.35, c.z);
        ctrl._syncMech3D(c, dt, 0.2);
        ctrl._syncDropShadow(c.shadow, c.x, c.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, chefs.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: `🍕 ${c.pts}` })));

      if (elapsed >= DURATION) {
        ctrl.dom.signalBanner?.classList.add('hidden');
        const maxP = Math.max(15, ...chefs.map((c) => c.pts));
        const scores = new Map();
        chefs.forEach((c) => scores.set(c.pilot.id, Math.max(15, Math.min(100, Math.round((c.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🍕 TURBO CHEF COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 43. GIANT 3D MECH BOWLING (Mario Party / Pummel Party Bowling!) ====================
  MEGA_BOWLING(ctrl) {
    const DURATION = 25.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 15.5, z: 18.5 }, { x: 0, y: 0.6, z: -2.0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(16.0, pal);

    // 4 Parallel Polished Wood Bowling Lanes!
    const LANE_XS = [-6.6, -2.2, 2.2, 6.6];
    const laneWood = ctrl._makeFloorPBR('court', 0xd99b52, 0xc68840, 0xef4444);
    const gutterMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.35 });
    // Sculpted Red & Gold Championship Pinsetter Hood Arch spanning all 4 bowling lanes!
    const hoodArch = new THREE.Mesh(
      new THREE.BoxGeometry(18.6, 2.4, 2.2),
      new THREE.MeshPhysicalMaterial({ color: 0xdc2626, roughness: 0.24, clearcoat: 0.85 })
    );
    hoodArch.position.set(0, 2.8, -10.4);
    const hoodTrim = new THREE.Mesh(
      new THREE.BoxGeometry(18.8, 0.32, 2.35),
      new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.65, clearcoat: 0.9 })
    );
    hoodTrim.position.set(0, 1.65, -10.4);
    ctrl.scene.minigameGroup.add(hoodArch, hoodTrim);

    const bowlers = ctrl.allPilots.map((p, i) => {
      const lx = LANE_XS[i] ?? 0;
      const lane = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.65, 20.0),
        new THREE.MeshPhysicalMaterial({
          map: laneWood?.map || null,
          bumpMap: laneWood?.bumpMap || null,
          bumpScale: 0.04,
          color: 0xefd0a5,
          roughness: 0.16,
          clearcoat: 0.9
        })
      );
      lane.position.set(lx, -0.325, -1.0);
      lane.receiveShadow = true;
      const gL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 20.0), gutterMat);
      gL.position.set(lx - 1.98, -0.45, -1.0);
      const gR = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 20.0), gutterMat);
      gR.position.set(lx + 1.98, -0.45, -1.0);
      ctrl.scene.minigameGroup.add(lane, gL, gR);

      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(lx, 0.25, 8.2);
        pv.group.rotation.set(0, Math.PI, 0);
      }

      const aim = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.08, 4.0),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      aim.position.set(lx, 0.08, 5.5);
      ctrl.scene.minigameGroup.add(aim);

      const b = {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        laneX: lx,
        offsetX: 0,
        aim,
        ball: null,
        pins: [],
        rollCd: 0.4,
        pts: 0
      };

      b.spawnRack = () => {
        b.pins.forEach((pn) => ctrl.scene.minigameGroup.remove(pn.mesh));
        b.pins = [];
        // 6-pin crisp arcade triangle rack per lane for rapid multi-frame strikes!
        const rows = [[0], [-0.65, 0.65], [-1.3, 0, 1.3]];
        rows.forEach((row, rIdx) => {
          row.forEach((rx) => {
            const m = createBowlingPin3D();
            const px = lx + rx;
            const pz = -6.2 - rIdx * 1.1;
            m.position.set(px, 0.02, pz);
            ctrl.scene.minigameGroup.add(m);
            b.pins.push({ x: px, z: pz, y: 0.02, vx: 0, vy: 0, vz: 0, knocked: false, mesh: m });
          });
        });
      };
      b.spawnRack();
      return b;
    });

    const sharedBallGeo = new THREE.SphereGeometry(0.68, 14, 12);
    const launchBall = (b) => {
      if (b.ball || b.rollCd > 0) return;
      b.rollCd = 1.6;
      const m = new THREE.Mesh(
        sharedBallGeo,
        new THREE.MeshStandardMaterial({ color: b.pilot.color, emissive: b.pilot.color, emissiveIntensity: 1.0, roughness: 0.15, metalness: 0.4 })
      );
      m.position.set(b.laneX + b.offsetX, 0.68, 7.2);
      ctrl.scene.minigameGroup.add(m);
      b.ball = { x: b.laneX + b.offsetX, z: 7.2, vx: -b.offsetX * 0.25, vz: -18.5, mesh: m };
      sfx.boost();
    };

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, bowlers.map((b) => ({ name: b.pilot.name, hex: b.pilot.hex, val: '🎳 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      bowlers.forEach((b) => {
        if (b.rollCd > 0) b.rollCd -= dt;
        let moveX = 0;
        let wantRoll = false;

        if (b.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(b.pilot.id, b.seatIdx, { x: b.laneX + b.offsetX, z: 8.2 });
          moveX = v.dx;
          wantRoll = ctrl._consumeDash(b.pilot.id);
        } else {
          const target = Math.sin(elapsed * 2.2 + b.pilot.id * 1.9) * 0.55;
          moveX = Math.sign(target - b.offsetX) * 0.7;
          if (!b.ball && b.rollCd <= 0 && Math.abs(b.offsetX) < 0.45) wantRoll = true;
        }

        b.offsetX = Math.max(-1.35, Math.min(1.35, b.offsetX + moveX * 4.8 * dt));
        b.aim.position.set(b.laneX + b.offsetX, 0.08, 5.5);
        b.aim.visible = !b.ball;
        const pv = ctrl.scene.playerVisuals[b.pilot.id];
        if (pv) pv.group.position.set(b.laneX + b.offsetX, 0.25, 8.2);

        if (wantRoll) launchBall(b);

        if (b.ball) {
          b.ball.x += b.ball.vx * dt;
          b.ball.z += b.ball.vz * dt;
          b.ball.mesh.position.set(b.ball.x, 0.68, b.ball.z);
          b.ball.mesh.rotation.x -= dt * 16;

          b.pins.forEach((pn) => {
            if (!pn.knocked && Math.hypot(b.ball.x - pn.x, b.ball.z - pn.z) < 1.38) {
              pn.knocked = true;
              const spreadX = pn.x - b.ball.x;
              pn.vx = (Math.abs(spreadX) < 0.15 ? (Math.random() < 0.5 ? -1 : 1) * 2.4 : spreadX * 8.5) + (Math.random() - 0.5) * 3.0;
              pn.vy = 5.5 + Math.random() * 2.8;
              pn.vz = -10.2;
              b.pts += 5;
              sfx.pongHit();
            }
          });

          if (b.ball.z < -11.5) {
            ctrl.scene.minigameGroup.remove(b.ball.mesh);
            b.ball.mesh.material?.dispose?.();
            b.ball = null;
            const allDown = b.pins.every((pn) => pn.knocked);
            if (allDown) {
              b.pts += 15;
              sfx.star();
              ctrl.scene.spawn3DBurst({ x: b.laneX, y: 1.5, z: -7.0 }, 0xffe600, 24);
              ctrl._spawnPopup(b.laneX, 2.8, -6.5, '🎳 STRIKE +15!', '#ffe600');
            }
            b.spawnRack();
          }
        }

        // Pin-to-pin domino chain collisions so dead-center pocket shots trigger real Strikes!
        b.pins.forEach((pn) => {
          if (pn.knocked) {
            pn.vy -= 22 * dt;
            pn.x = Math.max(b.laneX - 2.4, Math.min(b.laneX + 2.4, pn.x + pn.vx * dt));
            pn.y = Math.max(0.2, pn.y + pn.vy * dt);
            pn.z = Math.max(-12.8, pn.z + pn.vz * dt);
            if (pn.y <= 0.21 && pn.vy < 0) pn.vy *= -0.25;
            pn.mesh.position.set(pn.x, pn.y, pn.z);
            pn.mesh.rotation.x += dt * 8;
            pn.mesh.rotation.z += dt * 6;
            b.pins.forEach((other) => {
              if (!other.knocked && Math.hypot(pn.x - other.x, pn.z - other.z) < 1.15) {
                other.knocked = true;
                other.vx = (other.x - pn.x) * 7.5 + (Math.random() - 0.5) * 2.6;
                other.vy = 4.6 + Math.random() * 2.2;
                other.vz = -8.4;
                b.pts += 5;
                sfx.diceTick();
              }
            });
          }
        });
      });

      ctrl._updateLiveHUD(DURATION - elapsed, bowlers.map((b) => ({ name: b.pilot.name, hex: b.pilot.hex, val: `🎳 ${b.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...bowlers.map((b) => b.pts));
        const scores = new Map();
        bowlers.forEach((b) => scores.set(b.pilot.id, Math.max(15, Math.min(100, Math.round((b.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🎳 MEGA BOWLING COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 44. TSUNAMI WAVE RIDER (Mario Party / LEGO Party Surfing!) ====================
  TIDAL_SURF(ctrl) {
    const DURATION = 30.0;
    const W = 18.0;
    const D = 14.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.5 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(15.0, pal);

    // Sparkling Clearcoat Tropical Ocean Swell + Twin Palm-Tree Surf Islets!
    const ocean = new THREE.Mesh(
      new THREE.BoxGeometry(W, 0.8, D),
      new THREE.MeshPhysicalMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.25, roughness: 0.08, clearcoat: 1.0 })
    );
    ocean.position.y = -0.4;
    ctrl.scene.minigameGroup.add(ocean);
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.82 });
    const palmTrunk = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 });
    const palmLeaf = new THREE.MeshPhysicalMaterial({ color: 0x16a34a, roughness: 0.5, clearcoat: 0.3 });
    [-W / 2 - 2.2, W / 2 + 2.2].forEach((ix) => {
      const islet = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 0.9, 14), sandMat);
      islet.position.set(ix, -0.1, -3.5);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 3.8, 8), palmTrunk);
      tr.position.set(ix, 2.1, -3.5);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.2, 7), palmLeaf);
      crown.position.set(ix, 4.15, -3.5);
      ctrl.scene.minigameGroup.add(islet, tr, crown);
    });

    const surfers = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.5,
      y: 0.2,
      z: 3.5,
      vx: 0,
      vy: 0,
      vz: 0,
      airborne: false,
      stun: 0,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    const items = [];
    const spawnItem = () => {
      const isMine = Math.random() < 0.42;
      const ix = (Math.random() - 0.5) * (W - 2.6);
      const mesh = isMine ? createFishingTarget3D('mine', 1) : createClamPearl3D(1.05);
      mesh.position.set(ix, isMine ? 0.9 : 0.75, -D / 2 - 1.5);
      ctrl.scene.minigameGroup.add(mesh);
      items.push({ isMine, x: ix, z: -D / 2 - 1.5, speed: 9.5 + Math.random() * 3.5, mesh });
    };

    let elapsed = 0;
    let spawnCd = 0.25;
    const syncStart = () => {
      surfers.forEach((s) => {
        ctrl._syncMech3D(s, 0.016, 0.2);
        ctrl._syncDropShadow(s.shadow, s.x, s.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, surfers.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: '🌊 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      ocean.position.y = -0.4 + Math.sin(elapsed * 3.5) * 0.18;

      spawnCd -= dt;
      if (spawnCd <= 0) {
        spawnItem();
        spawnCd = 0.42;
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.z += it.speed * dt;
        it.mesh.position.set(it.x, 0.85 + Math.sin(elapsed * 5 + i) * 0.2, it.z);
        it.mesh.rotation.y += dt * 3;
        if (it.z > D / 2 + 2.2) {
          ctrl.scene.minigameGroup.remove(it.mesh);
          items.splice(i, 1);
        }
      }

      surfers.forEach((s) => {
        if (s.stun > 0) s.stun -= dt;
        let dx = 0;
        let dz = 0;
        let wantHop = false;

        if (s.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(s.pilot.id, s.seatIdx, s);
          dx = v.dx;
          dz = v.dz;
          wantHop = ctrl._consumeDash(s.pilot.id);
        } else {
          const threat = items.find((it) => it.isMine && it.z < s.z && it.z > s.z - 4.0 && Math.abs(it.x - s.x) < 1.6);
          if (threat && !s.airborne) wantHop = true;
          const pearl = items.find((it) => !it.isMine && it.z < s.z + 1.0);
          if (pearl) {
            const ox = pearl.x - s.x, oz = pearl.z - s.z;
            const d = Math.max(0.1, Math.hypot(ox, oz));
            dx = ox / d;
            dz = oz / d * 0.5;
          }
        }

        if (wantHop && !s.airborne && s.stun <= 0) {
          s.airborne = true;
          s.vy = 11.2;
          sfx.boost();
        }
        if (s.airborne) {
          s.vy -= 26 * dt;
          s.y += s.vy * dt;
          if (s.y <= 0.2) { s.y = 0.2; s.vy = 0; s.airborne = false; }
        }

        const mult = s.stun > 0 ? 0.35 : 1.0;
        s.vx += dx * 32 * mult * dt;
        s.vz += dz * 26 * mult * dt;
        s.vx *= Math.pow(0.1, dt);
        s.vz *= Math.pow(0.1, dt);
        s.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, s.x + s.vx * dt));
        s.z = Math.max(-D / 2 + 1.5, Math.min(D / 2 - 1.0, s.z + s.vz * dt));

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (Math.hypot(s.x - it.x, s.z - it.z) < 1.35) {
            if (it.isMine) {
              if (s.y < 1.35) {
                s.stun = 0.9;
                s.pts = Math.max(0, s.pts - 10);
                sfx.mineExplode();
                ctrl.scene.triggerShake(0.32, 0.16);
                ctrl.scene.spawn3DBurst({ x: it.x, y: 0.9, z: it.z }, 0xff2a54, 18);
                ctrl._spawnPopup(s.x, 2.4, s.z, '💣 WIPEOUT -10!', '#ff2a54');
                ctrl.scene.minigameGroup.remove(it.mesh);
                items.splice(i, 1);
              }
            } else {
              s.pts += 14;
              sfx.coin();
              ctrl.scene.spawn3DBurst({ x: it.x, y: 0.9, z: it.z }, 0xffe600, 14);
              ctrl._spawnPopup(s.x, 2.4, s.z, '🌊 +14!', '#ffe600');
              ctrl.scene.minigameGroup.remove(it.mesh);
              items.splice(i, 1);
            }
          }
        }

        ctrl._syncMech3D(s, dt, s.y);
        ctrl._syncDropShadow(s.shadow, s.x, s.z, Math.max(0, s.y - 0.2));
      });

      ctrl._updateLiveHUD(DURATION - elapsed, surfers.map((s) => ({ name: s.pilot.name, hex: s.pilot.hex, val: `🌊 ${s.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...surfers.map((s) => s.pts));
        const scores = new Map();
        surfers.forEach((s) => scores.set(s.pilot.id, Math.max(15, Math.min(100, Math.round((s.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🌊 WAVE RIDER COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 45. 3D KNOCKOUT BOXING RING (Mario Party / Pummel Party Boxing!) ====================
  BOXING_RING(ctrl) {
    const DURATION = 40.0;
    const SIZE = 18.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 20.5, z: 21.5 }, { x: 0, y: 0.6, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(SIZE, SIZE, pal, 'canvas');
    ctrl._buildStadiumBackdrop(17.0, pal);

    // Sculpted Championship Boxing Corner Posts + Glossy Red/Blue/White Padded Turnbuckles!
    const turnbuckleCols = [0xef4444, 0x2563eb, 0xffffff, 0xfacc15];
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.85 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz], ci) => {
      const px = (sx * SIZE) / 2;
      const pz = (sz * SIZE) / 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 2.75, 12), steelMat);
      post.position.set(px, 1.35, pz);
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 2.15, 14),
        new THREE.MeshPhysicalMaterial({ color: turnbuckleCols[ci], roughness: 0.25, clearcoat: 0.85 })
      );
      pad.position.set(px - sx * 0.32, 1.35, pz - sz * 0.32);
      ctrl.scene.minigameGroup.add(post, pad);
    });

    // 3 Taut Cylindrical Championship Ring Ropes around all 4 sides!
    const ropeCols = [0xef4444, 0xf8fafc, 0x2563eb];
    ropeCols.forEach((col, ri) => {
      const ry = 0.82 + ri * 0.64;
      const mat = new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.32, clearcoat: 0.55 });
      const fb = new THREE.CylinderGeometry(0.085, 0.085, SIZE, 10);
      const n = new THREE.Mesh(fb, mat); n.rotation.z = Math.PI / 2; n.position.set(0, ry, -SIZE / 2);
      const s = new THREE.Mesh(fb, mat); s.rotation.z = Math.PI / 2; s.position.set(0, ry, SIZE / 2);
      const w = new THREE.Mesh(fb, mat); w.rotation.x = Math.PI / 2; w.position.set(-SIZE / 2, ry, 0);
      const e = new THREE.Mesh(fb, mat); e.rotation.x = Math.PI / 2; e.position.set(SIZE / 2, ry, 0);
      ctrl.scene.minigameGroup.add(n, s, w, e);
    });

    const boxers = ctrl.allPilots.map((p, i) => {
      const a = (i / Math.max(1, ctrl.allPilots.length)) * Math.PI * 2 + Math.PI / 4;
      // 3 Orbiting 3D Golden Dizzy Stars when stunned!
      const dizzyGrp = new THREE.Group();
      const starMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });
      for (let k = 0; k < 3; k++) {
        const sa = (k / 3) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), starMat);
        st.position.set(Math.cos(sa) * 0.85, 0, Math.sin(sa) * 0.85);
        dizzyGrp.add(st);
      }
      dizzyGrp.visible = false;
      ctrl.scene.minigameGroup.add(dizzyGrp);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: Math.cos(a) * 4.8,
        y: 0.2,
        z: Math.sin(a) * 4.8,
        vx: 0,
        vz: 0,
        punchCd: 0,
        hitFlash: 0,
        hitsTaken: 0,
        dizzyTimer: 0,
        dizzyGrp,
        pts: 0,
        shadow: ctrl._createDropShadow(0.95)
      };
    });

    let elapsed = 0;
    const syncStart = () => {
      boxers.forEach((b) => {
        ctrl._syncMech3D(b, 0.016, 0.2);
        ctrl._syncDropShadow(b.shadow, b.x, b.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, boxers.map((b) => ({ name: b.pilot.name, hex: b.pilot.hex, val: '🥊 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;

      boxers.forEach((b) => {
        if (b.punchCd > 0) b.punchCd -= dt;
        if (b.hitFlash > 0) b.hitFlash -= dt;
        if (b.dizzyTimer > 0) b.dizzyTimer -= dt;
        b.dizzyGrp.visible = b.dizzyTimer > 0;
        if (b.dizzyTimer > 0) {
          b.dizzyGrp.position.set(b.x, 2.45, b.z);
          b.dizzyGrp.rotation.y += dt * 7.5;
        }
        let dx = 0;
        let dz = 0;
        let wantPunch = false;

        if (b.dizzyTimer <= 0) {
          if (b.seatIdx !== -1) {
            const v = ctrl._readHumanVector3D(b.pilot.id, b.seatIdx, b);
            dx = v.dx;
            dz = v.dz;
            wantPunch = ctrl._consumeDash(b.pilot.id);
          } else {
            let best = null;
            let bestD = Infinity;
            boxers.forEach((o) => {
              if (o === b || ctrl.areTeammates(b.pilot, o.pilot)) return;
              const d = Math.hypot(o.x - b.x, o.z - b.z) * (o.dizzyTimer > 0 ? 0.5 : 1.0);
              if (d < bestD) { bestD = d; best = o; }
            });
            if (best) {
              const dRaw = Math.hypot(best.x - b.x, best.z - b.z);
              dx = (best.x - b.x) / Math.max(0.1, dRaw);
              dz = (best.z - b.z) / Math.max(0.1, dRaw);
              if (dRaw < 2.75 && b.punchCd <= 0) wantPunch = true;
            }
          }
        }

        b.vx += dx * 32 * dt;
        b.vz += dz * 32 * dt;
        b.vx *= Math.pow(0.1, dt);
        b.vz *= Math.pow(0.1, dt);
        b.x += b.vx * dt;
        b.z += b.vz * dt;

        // Springy boxing ropes bounce fighters back into the ring!
        const lim = SIZE / 2 - 0.85;
        if (Math.abs(b.x) > lim) { b.x = Math.sign(b.x) * lim; b.vx *= -1.18; sfx.pongHit(); }
        if (Math.abs(b.z) > lim) { b.z = Math.sign(b.z) * lim; b.vz *= -1.18; sfx.pongHit(); }

        if (wantPunch && b.punchCd <= 0) {
          b.punchCd = 0.48;
          ctrl._triggerHeroAction(b.pilot.id, 'punch');
          ctrl.scene.spawn3DShockwave({ x: b.x, y: 0.95, z: b.z }, b.pilot.hex);
          let landed = false;
          boxers.forEach((o) => {
            if (o === b || ctrl.areTeammates(b.pilot, o.pilot)) return;
            const od = Math.hypot(o.x - b.x, o.z - b.z);
            if (od > 0.01 && od < 2.95) {
              landed = true;
              const isKO = o.dizzyTimer > 0;
              const force = isKO ? 34 : 21;
              o.vx += ((o.x - b.x) / od) * force;
              o.vz += ((o.z - b.z) / od) * force;
              o.hitFlash = 0.45;
              if (isKO) {
                o.dizzyTimer = 0;
                o.hitsTaken = 0;
                b.pts += 30;
                sfx.star();
                ctrl.scene.triggerShake(0.55, 0.25);
                ctrl._spawnDebris(o.x, 1.4, o.z, 0xffe600, 10);
                ctrl.scene.spawn3DBurst({ x: o.x, y: 1.4, z: o.z }, 0xffe600, 32);
                ctrl._spawnPopup(o.x, 2.8, o.z, '💥 SUPER KO +30!', '#ffe600');
              } else {
                o.hitsTaken += 1;
                b.pts += 10;
                if (o.hitsTaken >= 3) {
                  o.dizzyTimer = 1.9;
                  o.hitsTaken = 0;
                  ctrl._spawnPopup(o.x, 2.8, o.z, '💫 DIZZY!', '#ffe600');
                } else {
                  ctrl._spawnPopup(o.x, 2.5, o.z, '🥊 POW +10!', b.pilot.hex);
                }
                sfx.mineExplode();
                ctrl.scene.triggerShake(0.32, 0.16);
                ctrl.scene.spawn3DBurst({ x: o.x, y: 1.2, z: o.z }, 0xffe600, 16);
              }
            }
          });
          if (!landed) sfx.click();
        }

        ctrl._syncMech3D(b, dt, 0.2, { hit: b.dizzyTimer > 0 || b.hitFlash > 0 });
        ctrl._syncDropShadow(b.shadow, b.x, b.z, 0);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, boxers.map((b) => ({ name: b.pilot.name, hex: b.pilot.hex, val: `🥊 ${b.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...boxers.map((b) => b.pts));
        const scores = new Map();
        boxers.forEach((b) => scores.set(b.pilot.id, Math.max(15, Math.min(100, Math.round((b.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🥊 KNOCKOUT BOXING COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 46. GANTRY CLAW VAULT HEIST (Mario Party Crane Game / LEGO Claw!) ====================
  MAGNET_HEIST(ctrl) {
    const DURATION = 36.0;
    const W = 18.0;
    const D = 13.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 17.5, z: 18.5 }, { x: 0, y: 1.2, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x1e1b4b, deckAlt: 0x312e81, rim: 0xfacc15 }, 'checker');
    ctrl._buildStadiumBackdrop(15.0, pal);
    // Arcade Claw-Machine Vault Cabinet Frame + Overhead Gantry Track Rails!
    const cabRed = new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.22, clearcoat: 0.9 });
    const trackChrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.18 });
    [-W / 2 - 0.5, W / 2 + 0.5].forEach((cx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.2, 0.65), cabRed);
      post.position.set(cx, 3.1, -D / 2 - 0.5);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, D + 1.0, 10), trackChrome);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(cx, 6.0, 0);
      ctrl.scene.minigameGroup.add(post, rail);
    });
    const marquee = new THREE.Mesh(new THREE.BoxGeometry(W + 1.6, 1.0, 0.8), cabRed);
    marquee.position.set(0, 6.2, -D / 2 - 0.5);
    ctrl.scene.minigameGroup.add(marquee);

    // 4 Overhead Glowing 3D Crane Claws!
    const cranes = ctrl.allPilots.map((p, i) => {
      const sx = (i - 1.5) * 3.8;
      const pv = ctrl.scene.playerVisuals[p.id];
      if (pv) {
        pv.group.visible = true;
        pv.group.position.set(sx, 0.25, D / 2 + 1.1);
        pv.group.rotation.set(0, Math.PI, 0);
      }
      const claw = new THREE.Mesh(
        new THREE.ConeGeometry(0.85, 1.2, 6),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 1.25 })
      );
      claw.rotation.x = Math.PI;
      claw.position.set(sx, 4.6, 0);
      const targetRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.12, 8, 22),
        new THREE.MeshBasicMaterial({ color: p.color })
      );
      targetRing.rotation.x = Math.PI / 2;
      targetRing.position.set(sx, 0.1, 0);
      ctrl.scene.minigameGroup.add(claw, targetRing);
      return {
        pilot: p,
        seatIdx: ctrl._humanSeatOf(p.id),
        x: sx,
        z: 0,
        y: 4.6,
        dropState: 'idle', // idle | down | up
        pts: 0,
        claw,
        targetRing
      };
    });

    const loot = [];
    const spawnLoot = () => {
      const r = Math.random();
      const kind = r < 0.28 ? 'gold' : r < 0.45 ? 'bomb' : 'gem';
      const lx = (Math.random() - 0.5) * (W - 3.0);
      const lz = (Math.random() - 0.5) * (D - 3.0);
      const mesh = kind === 'gold'
        ? createGoldBar3D(1.05)
        : kind === 'bomb'
          ? createBomb3D(0.92)
          : createGem3D(0x00ff9d, 1.05);
      mesh.position.set(lx, kind === 'gold' ? 0.45 : 0.72, lz);
      ctrl.scene.minigameGroup.add(mesh);
      loot.push({ kind, x: lx, z: lz, val: kind === 'gold' ? 24 : kind === 'bomb' ? -12 : 12, mesh });
    };
    for (let i = 0; i < 12; i++) spawnLoot();

    let elapsed = 0;
    const syncStart = () => {
      ctrl._updateLiveHUD(DURATION, cranes.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: '🧲 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      while (loot.length < 11) spawnLoot();

      cranes.forEach((c) => {
        if (c.dropState === 'idle') {
          let dx = 0;
          let dz = 0;
          let wantDrop = false;
          if (c.seatIdx !== -1) {
            const v = ctrl._readHumanVector3D(c.pilot.id, c.seatIdx, { x: c.x, z: c.z });
            dx = v.dx;
            dz = v.dz;
            wantDrop = ctrl._consumeDash(c.pilot.id);
          } else {
            const target = loot.find((l) => l.kind === 'gold') || loot.find((l) => l.kind === 'gem');
            if (target) {
              const ox = target.x - c.x, oz = target.z - c.z;
              const d = Math.hypot(ox, oz);
              if (d > 0.35) { dx = ox / d; dz = oz / d; }
              else wantDrop = true;
            }
          }
          c.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, c.x + dx * 10.5 * dt));
          c.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, c.z + dz * 10.5 * dt));
          if (wantDrop) {
            c.dropState = 'down';
            sfx.click();
          }
        } else if (c.dropState === 'down') {
          c.y -= 13.5 * dt;
          if (c.y <= 0.9) {
            c.y = 0.9;
            c.dropState = 'up';
            for (let li = loot.length - 1; li >= 0; li--) {
              const l = loot[li];
              if (Math.hypot(c.x - l.x, c.z - l.z) < 1.55) {
                c.pts = Math.max(0, c.pts + l.val);
                if (l.kind === 'gold') sfx.star();
                else if (l.kind === 'bomb') sfx.mineExplode();
                else sfx.coin();
                ctrl.scene.spawn3DBurst({ x: l.x, y: 0.9, z: l.z }, l.kind === 'gold' ? 0xffe600 : l.kind === 'bomb' ? 0xff2a54 : 0x00ff9d, 18);
                ctrl._spawnPopup(l.x, 2.5, l.z, l.kind === 'gold' ? '💰 +24!' : l.kind === 'bomb' ? '💣 -12!' : '💎 +12!', l.kind === 'gold' ? '#ffe600' : l.kind === 'bomb' ? '#ff2a54' : '#00ff9d');
                ctrl.scene.minigameGroup.remove(l.mesh);
                loot.splice(li, 1);
                break;
              }
            }
          }
        } else if (c.dropState === 'up') {
          c.y += 14.5 * dt;
          if (c.y >= 4.6) {
            c.y = 4.6;
            c.dropState = 'idle';
          }
        }

        c.claw.position.set(c.x, c.y, c.z);
        c.targetRing.position.set(c.x, 0.1, c.z);
      });

      ctrl._updateLiveHUD(DURATION - elapsed, cranes.map((c) => ({ name: c.pilot.name, hex: c.pilot.hex, val: `🧲 ${c.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...cranes.map((c) => c.pts));
        const scores = new Map();
        cranes.forEach((c) => scores.set(c.pilot.id, Math.max(15, Math.min(100, Math.round((c.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🧲 VAULT CLAW HEIST COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 47. VAULT LASER-GRID HEIST (Mario Party / LEGO Party Security Lasers!) ====================
  LASER_MAZE(ctrl) {
    const DURATION = 38.0;
    const W = 18.0;
    const D = 16.0;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 18.5, z: 18.8 }, { x: 0, y: 0.4, z: 0 }, ctrl.allPilots);
    ctrl._buildArenaFloor(W, D, { ...pal, deck: 0x1e293b, deckAlt: 0x0f172a, rim: 0x00e5ff }, 'checker');
    ctrl._buildStadiumBackdrop(15.5, pal);

    // Massive Brushed-Steel Circular Bank Vault Door & Brass Museum Stanchions behind Diamond Core!
    const steelMat = new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.22, clearcoat: 0.8 });
    const brassVaultMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.18, clearcoat: 1.0 });
    const vaultDoor = new THREE.Group();
    const doorDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.8, 28), steelMat);
    doorDisc.rotation.x = Math.PI / 2;
    const doorRim = new THREE.Mesh(new THREE.TorusGeometry(3.42, 0.26, 10, 28), brassVaultMat);
    const lockWheel = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.16, 10, 20), brassVaultMat);
    lockWheel.position.z = 0.56;
    vaultDoor.add(doorDisc, doorRim, lockWheel);
    for (let sp = 0; sp < 6; sp++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 8), brassVaultMat);
      spoke.rotation.z = (sp / 6) * Math.PI;
      spoke.position.z = 0.56;
      vaultDoor.add(spoke);
    }
    vaultDoor.position.set(0, 3.3, -D / 2 - 1.1);
    ctrl.scene.minigameGroup.add(vaultDoor);
    // Crimson Velvet Museum Stanchion Posts flanking the diamond pedestal
    [-2.4, 2.4].forEach((sx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.35, 10), brassVaultMat);
      post.position.set(sx, 0.68, -6.2);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), brassVaultMat);
      knob.position.set(sx, 1.42, -6.2);
      ctrl.scene.minigameGroup.add(post, knob);
    });

    // Sculpted Velvet Vault Pedestal + Brilliant-Cut Giant Diamond Core at back (-6.2)!
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.15, 0.72, 16),
      new THREE.MeshPhysicalMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.45, clearcoat: 0.5 })
    );
    ped.position.set(0, 0.36, -6.2);
    const pedRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.08, 8, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 })
    );
    pedRim.rotation.x = Math.PI / 2;
    pedRim.position.set(0, 0.72, -6.2);
    const diamond = createGem3D(0x00e5ff, 1.75);
    diamond.position.set(0, 1.85, -6.2);
    ctrl.scene.minigameGroup.add(ped, pedRim, diamond);

    // 3 Sweeping Horizontal Red Security Lasers (jump over them!)
    const lasers = [-3.0, 0.0, 3.0].map((lz, idx) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, W - 0.6, 10),
        new THREE.MeshBasicMaterial({ color: 0xff2a54 })
      );
      m.rotation.z = Math.PI / 2;
      m.position.set(0, 0.65, lz);
      ctrl.scene.minigameGroup.add(m);
      return { baseZ: lz, z: lz, phase: idx * 2.1, mesh: m };
    });

    const thieves = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 3.4,
      y: 0.2,
      z: 6.2,
      vx: 0,
      vy: 0,
      vz: 0,
      airborne: false,
      hasGem: false,
      pts: 0,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    const syncStart = () => {
      thieves.forEach((t) => {
        ctrl._syncMech3D(t, 0.016, 0.2);
        ctrl._syncDropShadow(t.shadow, t.x, t.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, thieves.map((t) => ({ name: t.pilot.name, hex: t.pilot.hex, val: '💎 0' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      diamond.rotation.y += dt * 2.8;

      lasers.forEach((ls) => {
        ls.z = ls.baseZ + Math.sin(elapsed * 2.1 + ls.phase) * 2.1;
        ls.mesh.position.z = ls.z;
      });

      thieves.forEach((t) => {
        let dx = 0;
        let dz = 0;
        let wantJump = false;

        if (t.seatIdx !== -1) {
          const v = ctrl._readHumanVector3D(t.pilot.id, t.seatIdx, t);
          dx = v.dx;
          dz = v.dz;
          wantJump = ctrl._consumeDash(t.pilot.id);
        } else {
          const goalZ = t.hasGem ? 6.2 : -6.2;
          const goalX = t.hasGem ? t.x : 0;
          const ox = goalX - t.x, oz = goalZ - t.z;
          const d = Math.max(0.1, Math.hypot(ox, oz));
          dx = ox / d;
          dz = oz / d;
          if (!t.airborne && lasers.some((ls) => Math.abs(t.z - ls.z) < 1.25)) wantJump = true;
        }

        if (wantJump && !t.airborne) {
          t.airborne = true;
          t.vy = 11.4;
          sfx.boost();
        }
        if (t.airborne) {
          t.vy -= 26 * dt;
          t.y += t.vy * dt;
          if (t.y <= 0.2) { t.y = 0.2; t.vy = 0; t.airborne = false; }
        }

        t.vx += dx * 30 * dt;
        t.vz += dz * 30 * dt;
        t.vx *= Math.pow(0.1, dt);
        t.vz *= Math.pow(0.1, dt);
        t.x = Math.max(-W / 2 + 1.0, Math.min(W / 2 - 1.0, t.x + t.vx * dt));
        t.z = Math.max(-D / 2 + 1.0, Math.min(D / 2 - 1.0, t.z + t.vz * dt));

        // Laser zap pushes player back toward entrance & drops gem!
        if (t.y < 1.15 && lasers.some((ls) => Math.abs(t.z - ls.z) < 0.55)) {
          t.z = Math.min(6.4, t.z + 2.8);
          t.hasGem = false;
          sfx.laserHit();
          ctrl.scene.spawn3DBurst({ x: t.x, y: 0.9, z: t.z }, 0xff2a54, 14);
          ctrl._spawnPopup(t.x, 2.3, t.z, '⚡ ZAPPED!', '#ff2a54');
        }

        // Grab Diamond Core at back
        if (!t.hasGem && Math.hypot(t.x, t.z - -6.2) < 2.2) {
          t.hasGem = true;
          t.pts += 10;
          sfx.coin();
          ctrl._spawnPopup(t.x, 2.4, t.z, '💎 GOT CORE!', '#00e5ff');
        }
        // Deposit at front home line
        if (t.hasGem && t.z > 5.4) {
          t.hasGem = false;
          t.pts += 25;
          sfx.star();
          ctrl.scene.spawn3DBurst({ x: t.x, y: 1.2, z: t.z }, 0xffe600, 22);
          ctrl._spawnPopup(t.x, 2.5, t.z, '🏆 +25!', '#ffe600');
        }

        ctrl._syncMech3D(t, dt, t.y);
        ctrl._syncDropShadow(t.shadow, t.x, t.z, Math.max(0, t.y - 0.2));
      });

      ctrl._updateLiveHUD(DURATION - elapsed, thieves.map((t) => ({ name: t.pilot.name, hex: t.pilot.hex, val: `💎 ${t.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(15, ...thieves.map((t) => t.pts));
        const scores = new Map();
        thieves.forEach((t) => scores.set(t.pilot.id, Math.max(15, Math.min(100, Math.round((t.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '💎 LASER VAULT HEIST COMPLETE!');
      }
    }, syncStart);
  },

  // ==================== 48. HYPER-TRAIN ROOFTOP RUSH (Mario Party / LEGO Party Moving Train!) ====================
  TRAIN_ROOFTOP(ctrl) {
    const DURATION = 30.0;
    const CAR_W = 10.5;
    const pal = ctrl._mats();

    ctrl.scene.enterMinigameStage({ x: 0, y: 15.5, z: 16.5 }, { x: 0, y: 1.2, z: -4.0 }, ctrl.allPilots);
    ctrl._buildStadiumBackdrop(16.0, pal);

    // Sculpted Express Steam-Train Rooftop Deck + Leading Locomotive Cab!
    const roofWood = ctrl._makeFloorPBR('court', 0x475569, 0x334155, 0xfacc15);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(CAR_W, 1.6, 24.0),
      new THREE.MeshStandardMaterial({
        map: roofWood?.map || null,
        bumpMap: roofWood?.bumpMap || null,
        bumpScale: 0.06,
        color: 0x475569,
        roughness: 0.45,
        metalness: 0.42
      })
    );
    roof.position.set(0, -0.8, -1.0);
    ctrl.scene.minigameGroup.add(roof);

    // Classic Crimson & Brass 3D Steam Locomotive Engine Cab at front of train (z = -14.8)!
    const loco = new THREE.Group();
    const locoRed = new THREE.MeshPhysicalMaterial({ color: 0xb91c1c, roughness: 0.25, clearcoat: 0.85 });
    const locoBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.72 });
    const locoBrass = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85, clearcoat: 0.9 });
    const cab = new THREE.Mesh(new THREE.BoxGeometry(CAR_W * 0.82, 3.2, 3.6), locoRed);
    cab.position.set(0, 0.8, 0);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 4.6, 16), locoBlack);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 0.2, -3.8);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.45, 2.2, 12), locoBlack);
    stack.position.set(0, 2.6, -4.8);
    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.1, 8, 16), locoBrass);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.set(0, 3.65, -4.8);
    loco.add(cab, boiler, stack, brassRing);
    loco.position.set(0, 0, -14.6);
    ctrl.scene.minigameGroup.add(loco);

    // Low Overhead Tunnel Beams + Golden Rooftop Briefcases rushing down the train!
    const beams = [];
    const cases = [];
    const spawnBeam = () => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(CAR_W + 1.2, 0.85, 0.85),
        new THREE.MeshStandardMaterial({ color: 0xff2a54, emissive: 0xff1144, emissiveIntensity: 1.3 })
      );
      m.position.set(0, 0.75, -13.5);
      ctrl.scene.minigameGroup.add(m);
      beams.push({ z: -13.5, mesh: m });
    };
    const spawnCase = () => {
      const cx = (Math.random() - 0.5) * (CAR_W - 2.4);
      const m = createBriefcase3D(1.1);
      m.position.set(cx, 0.65, -13.5);
      ctrl.scene.minigameGroup.add(m);
      cases.push({ x: cx, z: -13.5, mesh: m });
    };

    const runners = ctrl.allPilots.map((p, i) => ({
      pilot: p,
      seatIdx: ctrl._humanSeatOf(p.id),
      x: (i - 1.5) * 2.2,
      y: 0.2,
      z: 3.0,
      vx: 0,
      vy: 0,
      vz: 0,
      airborne: false,
      pts: 20,
      shadow: ctrl._createDropShadow(0.95)
    }));

    let elapsed = 0;
    let beamCd = 1.6;
    let caseCd = 0.7;

    const syncStart = () => {
      runners.forEach((r) => {
        ctrl._syncMech3D(r, 0.016, 0.2);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, 0);
      });
      ctrl._updateLiveHUD(DURATION, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: '🚂 20' })));
    };

    ctrl._startWith3DCountdown((dt) => {
      if (!ctrl.active) return;
      elapsed += dt;
      const trainSpd = 12.0 + elapsed * 0.35;

      beamCd -= dt;
      if (beamCd <= 0) {
        spawnBeam();
        beamCd = Math.max(1.15, 2.2 - elapsed * 0.04);
      }
      caseCd -= dt;
      if (caseCd <= 0) {
        spawnCase();
        caseCd = 0.75;
      }

      for (let i = beams.length - 1; i >= 0; i--) {
        beams[i].z += trainSpd * dt;
        beams[i].mesh.position.z = beams[i].z;
        if (beams[i].z > 12.5) {
          ctrl.scene.minigameGroup.remove(beams[i].mesh);
          beams.splice(i, 1);
        }
      }
      for (let i = cases.length - 1; i >= 0; i--) {
        cases[i].z += trainSpd * 0.85 * dt;
        cases[i].mesh.position.z = cases[i].z;
        cases[i].mesh.rotation.y += dt * 3;
        if (cases[i].z > 12.5) {
          ctrl.scene.minigameGroup.remove(cases[i].mesh);
          cases.splice(i, 1);
        }
      }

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
          if (!r.airborne && beams.some((b) => b.z < r.z && b.z > r.z - 2.6)) wantJump = true;
          const target = cases.find((c) => c.z < r.z + 0.5);
          if (target) dx = Math.sign(target.x - r.x) * 0.85;
        }

        if (wantJump && !r.airborne) {
          r.airborne = true;
          r.vy = 11.8;
          sfx.boost();
        }
        if (r.airborne) {
          r.vy -= 26 * dt;
          r.y += r.vy * dt;
          if (r.y <= 0.2) { r.y = 0.2; r.vy = 0; r.airborne = false; }
        }

        r.vx += dx * 32 * dt;
        r.vz += dz * 26 * dt;
        r.vx *= Math.pow(0.1, dt);
        r.vz *= Math.pow(0.1, dt);
        r.x = Math.max(-CAR_W / 2 + 0.9, Math.min(CAR_W / 2 - 0.9, r.x + r.vx * dt));
        r.z = Math.max(-6.5, Math.min(7.5, r.z + r.vz * dt));

        // Hit by rushing tunnel warning beam
        if (r.y < 1.2 && beams.some((b) => Math.abs(r.z - b.z) < 0.72)) {
          r.pts = Math.max(5, r.pts - 12);
          r.z = Math.min(7.5, r.z + 2.2);
          sfx.mineExplode();
          ctrl.scene.triggerShake(0.35, 0.16);
          ctrl.scene.spawn3DBurst({ x: r.x, y: 1.0, z: r.z }, 0xff2a54, 16);
          ctrl._spawnPopup(r.x, 2.4, r.z, '💥 BEAM -12!', '#ff2a54');
        }

        // Collect Golden Briefcases
        for (let ci = cases.length - 1; ci >= 0; ci--) {
          const c = cases[ci];
          if (Math.hypot(r.x - c.x, r.z - c.z) < 1.35) {
            r.pts += 15;
            sfx.coin();
            ctrl.scene.spawn3DBurst({ x: c.x, y: 0.9, z: c.z }, 0xffe600, 14);
            ctrl._spawnPopup(c.x, 2.3, c.z, '💼 +15!', '#ffe600');
            ctrl.scene.minigameGroup.remove(c.mesh);
            cases.splice(ci, 1);
          }
        }

        ctrl._syncMech3D(r, dt, r.y);
        ctrl._syncDropShadow(r.shadow, r.x, r.z, Math.max(0, r.y - 0.2));
      });

      ctrl._updateLiveHUD(DURATION - elapsed, runners.map((r) => ({ name: r.pilot.name, hex: r.pilot.hex, val: `🚂 ${r.pts}` })));

      if (elapsed >= DURATION) {
        const maxP = Math.max(20, ...runners.map((r) => r.pts));
        const scores = new Map();
        runners.forEach((r) => scores.set(r.pilot.id, Math.max(15, Math.min(100, Math.round((r.pts / maxP) * 100)))));
        ctrl._finishPartyMatch(scores, '🚂 HYPER-TRAIN RUSH COMPLETE!');
      }
    }, syncStart);
  }
};
