# Chaos Verse — Blender `.glb` 3D Asset Drop-In Folder

Chaos Verse uses Three.js `GLTFLoader` (`THREE.AnimationMixer` enabled) to automatically load custom **Blender `.glb`** models placed in this folder — falling back cleanly to built-in procedural 3D meshes when a file is absent.

## Supported Drop-In Filenames
Export from Blender via **File → Export → glTF 2.0 (.glb)** (apply transforms, +Y Up):

### Pilot Avatars
- `valkyrie.glb` — Replaces the Valkyrie chassis
- `sentinel.glb` — Replaces the Sentinel chassis
- `striker.glb` — Replaces the Striker chassis
- `phantom.glb` — Replaces the Phantom chassis
- `classic_cube.glb` — Replaces the Classic v1.0 Cube chassis

### Board Props & Boss
- `star.glb` — Replaces the floating Chaos Star collectible
- `boss.glb` — Replaces the hovering OMNIBYTE Overlord Drone

### Animation Tip
If your `.glb` includes embedded Blender actions/animations, Chaos Verse automatically plays the first clip on loop via `THREE.AnimationMixer` and auto-normalizes the model's height to fit cleanly on board tiles!
