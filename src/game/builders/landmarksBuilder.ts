import * as THREE from 'three';
import type { TextureBundle } from '../textures';
import type { AABB, BenchDef, StallDef } from '../types';

export interface LandmarkBuildResult {
  group: THREE.Group;
  colliders: AABB[];
  nightEmissiveMaterials: THREE.MeshStandardMaterial[];
  fountainWaterMeshes: THREE.Mesh[];
  steamAnchors: THREE.Vector3[];
  fanPivots: THREE.Object3D[];
}

function createArchWallGeometry(
  width: number,
  height: number,
  depth: number,
  archWidth: number,
  archHeight: number,
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const ahw = archWidth * 0.5;
  const springY = archHeight - ahw * 0.85;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-ahw, 0);
  shape.lineTo(-ahw, springY);
  // Pointed Indo-Islamic / Qutb Shahi arch curve
  shape.quadraticCurveTo(-ahw * 0.65, archHeight * 0.94, 0, archHeight);
  shape.quadraticCurveTo(ahw * 0.65, archHeight * 0.94, ahw, springY);
  shape.lineTo(ahw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function createLotusDomeGeometry(radius: number, height: number): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.92, 0),
    new THREE.Vector2(radius * 1.06, height * 0.22),
    new THREE.Vector2(radius * 0.96, height * 0.52),
    new THREE.Vector2(radius * 0.55, height * 0.78),
    new THREE.Vector2(radius * 0.14, height * 0.92),
    new THREE.Vector2(0.05, height * 1.15),
    new THREE.Vector2(0, height * 1.2),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

export function buildLandmarks(textures: TextureBundle): LandmarkBuildResult {
  const group = new THREE.Group();
  const colliders: AABB[] = [];
  const nightEmissiveMaterials: THREE.MeshStandardMaterial[] = [];
  const fountainWaterMeshes: THREE.Mesh[] = [];
  const steamAnchors: THREE.Vector3[] = [];
  const fanPivots: THREE.Object3D[] = [];

  const limeStoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.charminarStoneMap,
    normalMap: textures.charminarStoneNormalMap,
    normalScale: new THREE.Vector2(0.7, 0.7),
    roughnessMap: textures.charminarRoughnessMap,
    roughness: 0.78,
    metalness: 0.04,
  });

  const ornamentMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.charminarOrnamentMap,
    normalMap: textures.charminarStoneNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.72,
    metalness: 0.06,
  });

  const warmPlasterMat = new THREE.MeshStandardMaterial({
    color: 0xc2a882,
    normalMap: textures.plasterNormalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    bumpMap: textures.plasterBump,
    bumpScale: 0.08,
    roughness: 0.74,
    metalness: 0.05,
  });

  const deepTrimMat = new THREE.MeshStandardMaterial({
    color: 0x9b7f5d,
    normalMap: textures.charminarStoneNormalMap,
    normalScale: new THREE.Vector2(0.4, 0.4),
    roughness: 0.8,
    metalness: 0.06,
  });

  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stoneWallMap,
    normalMap: textures.stoneNormalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.86,
    metalness: 0.08,
  });

  const jaliMat = new THREE.MeshStandardMaterial({
    color: 0xe6dac5,
    normalMap: textures.charminarOrnamentMap,
    roughness: 0.7,
    metalness: 0.05,
  });

  const nicheDarkMat = new THREE.MeshStandardMaterial({
    color: 0x45392d,
    roughness: 0.88,
  });

  const goldFinialMat = new THREE.MeshStandardMaterial({
    color: 0xe8bc4c,
    roughness: 0.22,
    metalness: 0.9,
  });

  const warmUplightMat = new THREE.MeshStandardMaterial({
    color: 0xffd28a,
    emissive: new THREE.Color(0xff9d3b),
    emissiveIntensity: 0.15,
    roughness: 0.35,
  });
  nightEmissiveMaterials.push(warmUplightMat);

  // =========================================================================
  // 1. CHARMINAR (Exact Geographical Center 0, 0) — Hero Architectural Model
  // =========================================================================
  const charminar = new THREE.Group();
  charminar.position.set(0, 0, 0);

  // Two-tier stepped granite plinth + broad cardinal approach stairways
  const plinthOuter = new THREE.Mesh(new THREE.BoxGeometry(28.8, 0.24, 28.8), graniteMat);
  plinthOuter.position.y = 0.12;
  plinthOuter.receiveShadow = true;
  charminar.add(plinthOuter);

  const plinthInner = new THREE.Mesh(new THREE.BoxGeometry(26.8, 0.24, 26.8), graniteMat);
  plinthInner.position.y = 0.36;
  plinthInner.receiveShadow = true;
  charminar.add(plinthInner);

  // Ornamental stone floor mosaic inlay inside central crossing
  const floorInlay = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 5.6, 0.04, 8),
    deepTrimMat,
  );
  floorInlay.position.y = 0.5;
  charminar.add(floorInlay);

  for (const [sx, sz, rotY] of [
    [0, 15.2, 0],
    [0, -15.2, Math.PI],
    [15.2, 0, Math.PI * 0.5],
    [-15.2, 0, -Math.PI * 0.5],
  ]) {
    const stairGroup = new THREE.Group();
    stairGroup.position.set(sx, 0, sz);
    stairGroup.rotation.y = rotY;
    for (let st = 0; st < 3; st++) {
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(11.4, 0.16, 1.8 - st * 0.45),
        graniteMat,
      );
      stepMesh.position.set(0, 0.08 + st * 0.15, (2 - st) * 0.45);
      stairGroup.add(stepMesh);
    }
    charminar.add(stairGroup);
  }

  // 4 Massive Corner Piers (20m square footprint, central 10m passages open N/S/E/W)
  const pierSize = 5.4;
  const pierOffset = 7.8;
  const pierGeo = new THREE.BoxGeometry(pierSize, 21.5, pierSize);
  const pierPositions: [number, number][] = [
    [-pierOffset, -pierOffset],
    [pierOffset, -pierOffset],
    [-pierOffset, pierOffset],
    [pierOffset, pierOffset],
  ];

  const ribGeo = new THREE.CylinderGeometry(0.18, 0.21, 21.4, 8);
  for (const [px, pz] of pierPositions) {
    const pier = new THREE.Mesh(pierGeo, limeStoneMat);
    pier.position.set(px, 10.75 + 0.48, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    charminar.add(pier);

    // Molded stone base pedestal & carved band collars
    const pierBase = new THREE.Mesh(
      new THREE.BoxGeometry(pierSize + 0.65, 1.4, pierSize + 0.65),
      deepTrimMat,
    );
    pierBase.position.set(px, 1.15, pz);
    charminar.add(pierBase);

    for (const bandY of [4.4, 13.5, 19.2, 21.4]) {
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(pierSize + 0.48, 0.54, pierSize + 0.48),
        bandY === 19.2 ? ornamentMat : warmPlasterMat,
      );
      collar.position.set(px, bandY, pz);
      charminar.add(collar);
    }

    // Corner engaged fluted pilasters on piers
    for (const cx of [-2.65, 2.65]) {
      for (const cz of [-2.65, 2.65]) {
        const pilaster = new THREE.Mesh(ribGeo, warmPlasterMat);
        pilaster.position.set(px + cx, 11.2, pz + cz);
        charminar.add(pilaster);
      }
    }

    colliders.push({
      minX: px - pierSize * 0.5,
      maxX: px + pierSize * 0.5,
      minZ: pz - pierSize * 0.5,
      maxZ: pz + pierSize * 0.5,
    });
  }

  // Vaulted Coffered Central Dome Ceiling (visible when walking underneath Charminar!)
  const innerVaultGeo = new THREE.SphereGeometry(7.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const innerVaultMat = new THREE.MeshStandardMaterial({
    color: 0xe6d7be,
    map: textures.charminarOrnamentMap,
    normalMap: textures.charminarStoneNormalMap,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });
  const innerVault = new THREE.Mesh(innerVaultGeo, innerVaultMat);
  innerVault.position.set(0, 17.6, 0);
  charminar.add(innerVault);

  const vaultPendant = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 8), goldFinialMat);
  vaultPendant.rotation.x = Math.PI;
  vaultPendant.position.set(0, 20.6, 0);
  charminar.add(vaultPendant);

  // 4 Grand Cardinal Arched Facades + Qutb Shahi Stucco Spandrel Medallions & Upper Mosque Arcade
  const mainArchGeo = createArchWallGeometry(11.6, 17.5, 2.2, 8.6, 13.8);
  const outerFrameArchGeo = createArchWallGeometry(12.3, 17.9, 0.6, 9.5, 14.7);
  const smallArcadeArchGeo = createArchWallGeometry(2.6, 3.2, 0.9, 1.55, 2.4);
  const medallionGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.28, 12);
  const merlonGeo = new THREE.BoxGeometry(0.62, 0.72, 0.42);

  const archPlacements: { x: number; z: number; rotY: number }[] = [
    { x: 0, z: 9.1, rotY: 0 },
    { x: 0, z: -9.1, rotY: Math.PI },
    { x: 9.1, z: 0, rotY: Math.PI * 0.5 },
    { x: -9.1, z: 0, rotY: -Math.PI * 0.5 },
  ];

  for (const ap of archPlacements) {
    const archMesh = new THREE.Mesh(mainArchGeo, limeStoneMat);
    archMesh.position.set(ap.x, 4.48, ap.z);
    archMesh.rotation.y = ap.rotY;
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    charminar.add(archMesh);

    const archTrim = new THREE.Mesh(outerFrameArchGeo, warmPlasterMat);
    archTrim.position.set(ap.x * 1.12, 4.48, ap.z * 1.12);
    archTrim.rotation.y = ap.rotY;
    charminar.add(archTrim);

    // Carved stucco spandrel medallions above each grand arch
    const cos = Math.cos(ap.rotY);
    const sin = Math.sin(ap.rotY);
    for (const sx of [-4.2, 4.2]) {
      const med = new THREE.Mesh(medallionGeo, ornamentMat);
      med.position.set(ap.x * 1.14 + cos * sx, 19.3, ap.z * 1.14 - sin * sx);
      med.rotation.set(Math.PI * 0.5, 0, -ap.rotY);
      charminar.add(med);
    }

    // Ornate carved frieze & cornice band
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.95, 2.85), ornamentMat);
    frieze.position.set(ap.x, 21.8, ap.z);
    frieze.rotation.y = ap.rotY;
    charminar.add(frieze);

    // Projecting central jharokha balcony on upper gallery
    const jharokha = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.5, 1.25), warmPlasterMat);
    jharokha.position.set(ap.x * 1.16, 23.4, ap.z * 1.16);
    jharokha.rotation.y = ap.rotY;
    charminar.add(jharokha);

    // Open upper mosque gallery arcade (7 miniature pointed arches per side)
    for (let ai = -3; ai <= 3; ai++) {
      const miniArch = new THREE.Mesh(smallArcadeArchGeo, limeStoneMat);
      const sideX = cos * (ai * 2.55);
      const sideZ = -sin * (ai * 2.55);
      miniArch.position.set(ap.x * 1.03 + sideX, 22.9, ap.z * 1.03 + sideZ);
      miniArch.rotation.y = ap.rotY;
      miniArch.castShadow = true;
      charminar.add(miniArch);

      const niche = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.9, 0.3), nicheDarkMat);
      niche.position.set(ap.x * 0.99 + sideX, 24.0, ap.z * 0.99 + sideZ);
      niche.rotation.y = ap.rotY;
      charminar.add(niche);
    }

    // Top merlon cresting strip + individual crenellated stone kangura merlons
    const crest = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.62, 1.35), deepTrimMat);
    crest.position.set(ap.x * 1.03, 26.35, ap.z * 1.03);
    crest.rotation.y = ap.rotY;
    charminar.add(crest);

    for (let mi = -7; mi <= 7; mi++) {
      const merlon = new THREE.Mesh(merlonGeo, limeStoneMat);
      merlon.position.set(
        ap.x * 1.05 + cos * (mi * 1.18),
        26.95,
        ap.z * 1.05 - sin * (mi * 1.18),
      );
      merlon.rotation.y = ap.rotY;
      charminar.add(merlon);
    }

    // Architectural night uplight bar + inner crossing uplight
    const uplight = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.25, 0.35), warmUplightMat);
    uplight.position.set(ap.x * 1.08, 1.2, ap.z * 1.08);
    uplight.rotation.y = ap.rotY;
    charminar.add(uplight);
  }

  // Upper Mosque Deck + Central Lotus Dome Pavilion
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(20.8, 1.4, 20.8), warmPlasterMat);
  upperDeck.position.y = 22.2;
  upperDeck.castShadow = true;
  charminar.add(upperDeck);

  const roofDomeDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 1.4, 16), ornamentMat);
  roofDomeDrum.position.set(0, 23.4, 0);
  charminar.add(roofDomeDrum);

  const roofDome = new THREE.Mesh(createLotusDomeGeometry(3.2, 4.3), limeStoneMat);
  roofDome.position.set(0, 24.0, 0);
  charminar.add(roofDome);

  const centralFinial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.4, 8), goldFinialMat);
  centralFinial.position.set(0, 29.2, 0);
  charminar.add(centralFinial);

  // 4 Towering 48.7-metre Octagonal Minarets with Fluted Shafts, Jali Balustrades & Lotus Domes
  const minaretShaftGeo = new THREE.CylinderGeometry(1.75, 2.35, 24.5, 8);
  const balconyRingGeo = new THREE.CylinderGeometry(2.68, 2.18, 0.95, 8);
  const jaliRailGeo = new THREE.CylinderGeometry(2.65, 2.65, 0.56, 8, 1, true);
  const bracketGeo = new THREE.BoxGeometry(0.28, 0.72, 0.45);
  const topChhatriGeo = new THREE.CylinderGeometry(1.3, 1.35, 3.4, 8);
  const lotusCollarGeo = new THREE.CylinderGeometry(1.92, 1.45, 0.65, 12);
  const minaretDomeGeo = createLotusDomeGeometry(1.72, 3.25);
  const finialGeo = new THREE.ConeGeometry(0.16, 1.75, 8);

  for (const [mx, mz] of pierPositions) {
    const minaret = new THREE.Group();
    minaret.position.set(mx, 21.8, mz);

    const shaft = new THREE.Mesh(minaretShaftGeo, limeStoneMat);
    shaft.position.y = 12.25;
    shaft.castShadow = true;
    minaret.add(shaft);

    for (let r = 0; r < 8; r++) {
      const ang = (r / 8) * Math.PI * 2;
      const flute = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.18, 24.2, 6),
        warmPlasterMat,
      );
      flute.position.set(Math.sin(ang) * 2.02, 12.2, Math.cos(ang) * 2.02);
      minaret.add(flute);
    }

    for (const by of [4.2, 11.4, 18.8, 24.4]) {
      const balc = new THREE.Mesh(balconyRingGeo, warmPlasterMat);
      balc.position.y = by;
      balc.castShadow = true;
      minaret.add(balc);

      const jaliRail = new THREE.Mesh(jaliRailGeo, jaliMat);
      jaliRail.position.y = by + 0.62;
      minaret.add(jaliRail);

      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        const br = new THREE.Mesh(bracketGeo, deepTrimMat);
        br.position.set(Math.sin(ang) * 2.12, by - 0.58, Math.cos(ang) * 2.12);
        br.rotation.y = ang;
        minaret.add(br);
      }

      const glowStrip = new THREE.Mesh(
        new THREE.CylinderGeometry(2.35, 2.35, 0.24, 8),
        warmUplightMat,
      );
      glowStrip.position.y = by - 0.35;
      minaret.add(glowStrip);
    }

    const chhatri = new THREE.Mesh(topChhatriGeo, ornamentMat);
    chhatri.position.y = 26.2;
    minaret.add(chhatri);

    const lotusCollar = new THREE.Mesh(lotusCollarGeo, deepTrimMat);
    lotusCollar.position.y = 27.65;
    minaret.add(lotusCollar);

    const dome = new THREE.Mesh(minaretDomeGeo, limeStoneMat);
    dome.position.y = 27.95;
    dome.castShadow = true;
    minaret.add(dome);

    const finial = new THREE.Mesh(finialGeo, goldFinialMat);
    finial.position.y = 31.95;
    minaret.add(finial);

    charminar.add(minaret);
  }
  group.add(charminar);

  // =========================================================================
  // 2. CHAR KAMAN (Four Monumental Arches surrounding Gulzar Houz)
  // =========================================================================
  const kamanArchGeo = createArchWallGeometry(19, 13.5, 2.6, 11.5, 10.6);
  const kamanSpecs: { x: number; z: number; rotY: number }[] = [
    { x: 0, z: -92, rotY: 0 },
    { x: 0, z: -238, rotY: 0 },
    { x: 78, z: -165, rotY: Math.PI * 0.5 },
    { x: -78, z: -165, rotY: Math.PI * 0.5 },
  ];

  for (const ks of kamanSpecs) {
    const kaman = new THREE.Group();
    kaman.position.set(ks.x, 0, ks.z);
    kaman.rotation.y = ks.rotY;

    const arch = new THREE.Mesh(kamanArchGeo, warmPlasterMat);
    arch.castShadow = true;
    arch.receiveShadow = true;
    kaman.add(arch);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(19.8, 1.1, 3.0), limeStoneMat);
    crest.position.y = 13.8;
    kaman.add(crest);

    const pierOffsetX = 7.6;
    const cos = Math.cos(ks.rotY);
    const sin = Math.sin(ks.rotY);
    for (const s of [-1, 1]) {
      const wx = ks.x + cos * (pierOffsetX * s);
      const wz = ks.z - sin * (pierOffsetX * s);
      colliders.push({ minX: wx - 2.2, maxX: wx + 2.2, minZ: wz - 2.2, maxZ: wz + 2.2 });
    }
    group.add(kaman);
  }

  // =========================================================================
  // 3. GULZAR HOUZ (Octagonal Fountain at 0, -165)
  // =========================================================================
  const gulzar = new THREE.Group();
  gulzar.position.set(0, 0, -165);

  const ghBase = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.2, 0.5, 8), graniteMat);
  ghBase.position.y = 0.25;
  ghBase.receiveShadow = true;
  gulzar.add(ghBase);

  const ghWall = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.1, 1.05, 8), warmPlasterMat);
  ghWall.position.y = 0.9;
  ghWall.castShadow = true;
  gulzar.add(ghWall);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2b8299,
    roughness: 0.14,
    metalness: 0.35,
  });
  const ghWater = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 0.15, 8), waterMat);
  ghWater.position.y = 1.32;
  gulzar.add(ghWater);
  fountainWaterMeshes.push(ghWater);

  const ghPedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 3.6, 8), limeStoneMat);
  ghPedestal.position.y = 2.4;
  gulzar.add(ghPedestal);

  const ghBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 0.8, 0.9, 12), limeStoneMat);
  ghBowl.position.y = 3.6;
  gulzar.add(ghBowl);

  const ghTop = new THREE.Mesh(createLotusDomeGeometry(0.9, 1.6), goldFinialMat);
  ghTop.position.y = 4.4;
  gulzar.add(ghTop);

  colliders.push({ minX: -7.5, maxX: 7.5, minZ: -172.5, maxZ: -157.5 });
  group.add(gulzar);

  // =========================================================================
  // 4. MECCA MASJID (-125, +132)
  // =========================================================================
  const mecca = new THREE.Group();
  mecca.position.set(-125, 0, 132);

  const mmCourt = new THREE.Mesh(
    new THREE.BoxGeometry(92, 0.25, 76),
    new THREE.MeshStandardMaterial({
      map: textures.cobbleMap,
      normalMap: textures.cobbleNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0xffffff,
      roughness: 0.85,
    }),
  );
  mmCourt.position.y = 0.125;
  mmCourt.receiveShadow = true;
  mecca.add(mmCourt);

  const mmHall = new THREE.Mesh(new THREE.BoxGeometry(22, 16.5, 62), graniteMat);
  mmHall.position.set(-32, 8.25, 0);
  mmHall.castShadow = true;
  mmHall.receiveShadow = true;
  mecca.add(mmHall);

  const mmArchGeo = createArchWallGeometry(11.5, 13.5, 1.8, 7.6, 10.5);
  for (let i = -2; i <= 2; i++) {
    const a = new THREE.Mesh(mmArchGeo, warmPlasterMat);
    a.position.set(-20.6, 0.25, i * 11.8);
    a.rotation.y = Math.PI * 0.5;
    a.castShadow = true;
    mecca.add(a);
  }

  for (const sz of [-31, 31]) {
    const mShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.6, 25, 8), graniteMat);
    mShaft.position.set(-20, 12.5, sz);
    mShaft.castShadow = true;
    mecca.add(mShaft);

    const mDome = new THREE.Mesh(createLotusDomeGeometry(2.2, 3.4), limeStoneMat);
    mDome.position.set(-20, 25, sz);
    mecca.add(mDome);
  }

  const mmPoolWall = new THREE.Mesh(new THREE.BoxGeometry(16, 0.75, 16), graniteMat);
  mmPoolWall.position.set(10, 0.55, 0);
  mecca.add(mmPoolWall);
  const mmWater = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.12, 14.2), waterMat);
  mmWater.position.set(10, 0.9, 0);
  mecca.add(mmWater);
  fountainWaterMeshes.push(mmWater);

  const wallN = new THREE.Mesh(new THREE.BoxGeometry(92, 4.2, 1.6), graniteMat);
  wallN.position.set(0, 2.1, -37.2);
  mecca.add(wallN);
  const wallS = new THREE.Mesh(new THREE.BoxGeometry(92, 4.2, 1.6), graniteMat);
  wallS.position.set(0, 2.1, 37.2);
  mecca.add(wallS);
  const wallEN = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.4, 30), graniteMat);
  wallEN.position.set(45.2, 2.2, -22.5);
  mecca.add(wallEN);
  const wallES = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.4, 30), graniteMat);
  wallES.position.set(45.2, 2.2, 22.5);
  mecca.add(wallES);
  const eastGate = new THREE.Mesh(createArchWallGeometry(16, 10.5, 2.4, 9.5, 7.6), warmPlasterMat);
  eastGate.position.set(45.2, 0.2, 0);
  eastGate.rotation.y = Math.PI * 0.5;
  eastGate.castShadow = true;
  mecca.add(eastGate);

  colliders.push({ minX: -168, maxX: -145, minZ: 100, maxZ: 164 });
  colliders.push({ minX: -123, maxX: -107, minZ: 124, maxZ: 140 });
  colliders.push({ minX: -171, maxX: -79, minZ: 93.5, maxZ: 96 });
  colliders.push({ minX: -171, maxX: -79, minZ: 168, maxZ: 170.5 });
  colliders.push({ minX: -81, maxX: -78.5, minZ: 94, maxZ: 125 });
  colliders.push({ minX: -81, maxX: -78.5, minZ: 139, maxZ: 170 });
  group.add(mecca);

  // =========================================================================
  // 5. NIMRAH CAFE & BAKERY (-72, +40) — With Ceiling Fan, Biscuits & Steam
  // =========================================================================
  const nimrah = new THREE.Group();
  nimrah.position.set(-72, 0, 40);
  nimrah.rotation.y = 0.35;

  const nimrahBody = new THREE.Mesh(
    new THREE.BoxGeometry(14, 7.5, 10),
    new THREE.MeshStandardMaterial({
      color: 0xe6d3b3,
      normalMap: textures.plasterNormalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.78,
    }),
  );
  nimrahBody.position.y = 3.75;
  nimrahBody.castShadow = true;
  nimrahBody.receiveShadow = true;
  nimrah.add(nimrahBody);

  const nimrahTex = textures.shopSignTextures.get('chai_0');
  if (nimrahTex) {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 2.4),
      new THREE.MeshStandardMaterial({
        map: nimrahTex,
        color: 0xffffff,
        emissive: 0xfff1d0,
        emissiveMap: nimrahTex,
        emissiveIntensity: 0.16,
        roughness: 0.42,
      }),
    );
    sign.position.set(0, 4.3, -5.06);
    sign.rotation.y = Math.PI;
    nimrah.add(sign);
  }

  const nimrahAwning = new THREE.Mesh(
    new THREE.BoxGeometry(13.2, 0.25, 3.4),
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.65 }),
  );
  nimrahAwning.position.set(0, 3.05, -6.5);
  nimrahAwning.rotation.x = -0.18;
  nimrah.add(nimrahAwning);

  // Spinning outdoor veranda ceiling fan
  const fanPivot = new THREE.Group();
  fanPivot.position.set(-2.4, 2.75, -6.2);
  const fanHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.4 }),
  );
  fanPivot.add(fanHub);
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.02, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 }),
    );
    blade.rotation.y = (b / 3) * Math.PI * 2;
    blade.position.set(Math.cos(blade.rotation.y) * 0.35, 0, -Math.sin(blade.rotation.y) * 0.35);
    fanPivot.add(blade);
  }
  nimrah.add(fanPivot);
  fanPivots.push(fanPivot);

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a038, roughness: 0.25, metalness: 0.85 });
  const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.15, 12), brassMat);
  samovar.position.set(3.2, 1.4, -5.8);
  nimrah.add(samovar);

  // World-space steam anchor above Nimrah samovar
  const samovarWorld = new THREE.Vector3(3.2, 2.1, -5.8)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.35)
    .add(new THREE.Vector3(-72, 0, 40));
  steamAnchors.push(samovarWorld);

  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.95, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.6 }),
  );
  counter.position.set(2.5, 0.475, -5.8);
  nimrah.add(counter);

  const tableMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xb4622a, roughness: 0.2 });
  for (const tx of [-4.2, -1.4]) {
    const tTop = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 12), tableMat);
    tTop.position.set(tx, 0.78, -6.8);
    nimrah.add(tTop);
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 0.75, 8), graniteMat);
    tLeg.position.set(tx, 0.375, -6.8);
    nimrah.add(tLeg);
    for (const gx of [-0.22, 0.22]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.12, 8), glassMat);
      cup.position.set(tx + gx, 0.88, -6.8);
      nimrah.add(cup);
    }
  }
  colliders.push({ minX: -80, maxX: -64, minZ: 34, maxZ: 46 });
  group.add(nimrah);

  // =========================================================================
  // 6. CHOWMAHALLA PALACE (-295, +385)
  // =========================================================================
  const chow = new THREE.Group();
  chow.position.set(-295, 0, 385);

  const palaceYellowMat = new THREE.MeshStandardMaterial({
    color: 0xe6cb8a,
    normalMap: textures.plasterNormalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
    bumpMap: textures.plasterBump,
    bumpScale: 0.06,
    roughness: 0.72,
  });
  const palaceWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf5efe4, roughness: 0.65 });

  const chowLawn = new THREE.Mesh(
    new THREE.BoxGeometry(118, 0.2, 98),
    new THREE.MeshStandardMaterial({ color: 0x4d7c3f, roughness: 0.9 }),
  );
  chowLawn.position.y = 0.1;
  chowLawn.receiveShadow = true;
  chow.add(chowLawn);

  const chowPool = new THREE.Mesh(new THREE.BoxGeometry(28, 0.5, 16), palaceWhiteMat);
  chowPool.position.set(0, 0.35, -14);
  chow.add(chowPool);
  const chowWater = new THREE.Mesh(new THREE.BoxGeometry(26, 0.1, 14), waterMat);
  chowWater.position.set(0, 0.58, -14);
  chow.add(chowWater);
  fountainWaterMeshes.push(chowWater);

  const durbarHall = new THREE.Mesh(new THREE.BoxGeometry(58, 13, 24), palaceYellowMat);
  durbarHall.position.set(0, 6.5, 22);
  durbarHall.castShadow = true;
  durbarHall.receiveShadow = true;
  chow.add(durbarHall);

  const durbarPortico = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 6), palaceWhiteMat);
  durbarPortico.position.set(0, 5, 8);
  durbarPortico.castShadow = true;
  chow.add(durbarPortico);

  const clockTower = new THREE.Mesh(new THREE.BoxGeometry(10, 19, 8), palaceYellowMat);
  clockTower.position.set(0, 9.5, -44);
  clockTower.castShadow = true;
  chow.add(clockTower);
  const clockFace = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 0.4, 16),
    new THREE.MeshStandardMaterial({ color: 0xfdfbf5, emissive: 0xffe4b5, emissiveIntensity: 0.25 }),
  );
  clockFace.rotation.x = Math.PI * 0.5;
  clockFace.position.set(0, 14.5, -48.1);
  chow.add(clockFace);

  const towerDome = new THREE.Mesh(createLotusDomeGeometry(3.2, 4.5), palaceWhiteMat);
  towerDome.position.set(0, 19, -44);
  chow.add(towerDome);

  colliders.push({ minX: -326, maxX: -264, minZ: 392, maxZ: 420 });
  colliders.push({ minX: -310, maxX: -280, minZ: 363, maxZ: 379 });
  group.add(chow);

  // =========================================================================
  // 7. SARDAR MAHAL (+220, +46)
  // =========================================================================
  const sardar = new THREE.Group();
  sardar.position.set(220, 0, 46);
  const sardarBody = new THREE.Mesh(new THREE.BoxGeometry(30, 12.5, 20), palaceYellowMat);
  sardarBody.position.y = 6.25;
  sardarBody.castShadow = true;
  sardarBody.receiveShadow = true;
  sardar.add(sardarBody);

  const sardarPortico = new THREE.Mesh(new THREE.BoxGeometry(16, 10.5, 5), palaceWhiteMat);
  sardarPortico.position.set(0, 5.25, -12);
  sardar.add(sardarPortico);

  const sardarPediment = new THREE.Mesh(new THREE.ConeGeometry(8.5, 3.2, 4), palaceWhiteMat);
  sardarPediment.rotation.y = Math.PI * 0.25;
  sardarPediment.position.set(0, 12.1, -12);
  sardar.add(sardarPediment);

  colliders.push({ minX: 204, maxX: 236, minZ: 33, maxZ: 58 });
  group.add(sardar);

  // =========================================================================
  // 8. PATHERGATTI STONE ARCADES (lining Pathergatti Blvd z: -250..-355)
  // =========================================================================
  const arcadeArchGeo = createArchWallGeometry(10, 6.2, 1.2, 5.6, 4.8);
  for (let z = -255; z >= -350; z -= 12) {
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(arcadeArchGeo, graniteMat);
      const xOffset = side * 9.5 + (z + 255) * -0.07;
      col.position.set(xOffset, 0, z);
      col.rotation.y = Math.PI * 0.5;
      col.castShadow = true;
      group.add(col);
    }
  }

  // =========================================================================
  // 9. LAAD BAZAAR FESTOON LANTERNS & COLOURFUL CANOPY ARCHES
  // =========================================================================
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: new THREE.Color(0xff9f1c),
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  nightEmissiveMaterials.push(lanternMat);
  const wireMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.8 });
  const bulbGeo = new THREE.SphereGeometry(0.22, 8, 8);

  for (let lx = -54; lx >= -246; lx -= 18) {
    const zCenter = -4 + (lx + 36) * 0.115;
    const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 13.5, 6), wireMat);
    strand.position.set(lx, 5.4, zCenter);
    strand.rotation.x = Math.PI * 0.5;
    group.add(strand);

    for (let b = -4.5; b <= 4.5; b += 2.25) {
      const bulb = new THREE.Mesh(bulbGeo, lanternMat);
      bulb.position.set(lx, 5.2 - Math.cos(b * 0.25) * 0.2, zCenter + b);
      group.add(bulb);
    }
  }

  return { group, colliders, nightEmissiveMaterials, fountainWaterMeshes, steamAnchors, fanPivots };
}

export function buildBenchesAndStalls(
  benches: BenchDef[],
  stalls: StallDef[],
  textures: TextureBundle,
): { group: THREE.Group; colliders: AABB[]; steamAnchors: THREE.Vector3[] } {
  const group = new THREE.Group();
  const colliders: AABB[] = [];
  const steamAnchors: THREE.Vector3[] = [];

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6d4226, roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2a2d32, roughness: 0.45, metalness: 0.7 });
  const clothColors = [0xc2410c, 0x15803d, 0x1d4ed8, 0xb91c1c, 0x7e22ce, 0xd97706];

  // Benches
  for (const b of benches) {
    const bench = new THREE.Group();
    bench.position.set(b.x, 0, b.z);
    bench.rotation.y = b.rotation;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.65), woodMat);
    seat.position.y = 0.48;
    seat.castShadow = true;
    bench.add(seat);

    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.1), woodMat);
    back.position.set(0, 0.8, -0.28);
    back.rotation.x = -0.15;
    bench.add(back);

    for (const lx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.6), ironMat);
      leg.position.set(lx, 0.24, 0);
      bench.add(leg);
    }
    group.add(bench);
    colliders.push({ minX: b.x - 1.1, maxX: b.x + 1.1, minZ: b.z - 0.55, maxZ: b.z + 0.55 });
  }

  // Street Vendor Stalls (8 specialized Indian cart configurations)
  stalls.forEach((st, idx) => {
    const stall = new THREE.Group();
    stall.position.set(st.x, 0, st.z);
    stall.rotation.y = st.rotation;

    const cartBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.4), woodMat);
    cartBody.position.y = 0.72;
    cartBody.castShadow = true;
    stall.add(cartBody);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.1, 12);
    for (const wx of [-1.05, 1.05]) {
      for (const wz of [-0.72, 0.72]) {
        const w = new THREE.Mesh(wheelGeo, ironMat);
        w.rotation.x = Math.PI * 0.5;
        w.position.set(wx, 0.32, wz);
        stall.add(w);
      }
    }

    for (const px of [-1.2, 1.2]) {
      for (const pz of [-0.62, 0.62]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.85, 6), woodMat);
        post.position.set(px, 1.8, pz);
        stall.add(post);
      }
    }
    const canopyMat = new THREE.MeshStandardMaterial({
      color: clothColors[idx % clothColors.length],
      roughness: 0.78,
    });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 2.0), canopyMat);
    canopy.position.y = 2.75;
    canopy.rotation.x = 0.12;
    canopy.castShadow = true;
    stall.add(canopy);

    if (st.kind === 'bangles') {
      const bangleColors = [0xef4444, 0xf59e0b, 0x10b981, 0xec4899, 0x3b82f6];
      for (let i = 0; i < 5; i++) {
        const rack = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.65, 10),
          new THREE.MeshStandardMaterial({ color: bangleColors[i], roughness: 0.22, metalness: 0.35 }),
        );
        rack.position.set(-0.85 + i * 0.42, 1.48, 0);
        stall.add(rack);
      }
    } else if (st.kind === 'fruit' || st.kind === 'vegetables') {
      const colors =
        st.kind === 'fruit' ? [0xf59e0b, 0x84cc16, 0xdc2626] : [0x16a34a, 0xdc2626, 0xa855f7];
      for (let i = 0; i < 3; i++) {
        const mound = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 10, 8),
          new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.55 }),
        );
        mound.position.set(-0.68 + i * 0.68, 1.25, 0);
        stall.add(mound);
      }
    } else if (st.kind === 'flowers') {
      // Marigold & jasmine garlands hanging from canopy + flower baskets
      const gColors = [0xf97316, 0xfacc15, 0xfef9c3, 0xe11d48];
      for (let i = 0; i < 6; i++) {
        const garland = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, 0.68, 8),
          new THREE.MeshStandardMaterial({ color: gColors[i % gColors.length], roughness: 0.65 }),
        );
        garland.position.set(-1.0 + i * 0.4, 2.32, 0.64);
        stall.add(garland);
      }
      for (const bx of [-0.6, 0.5]) {
        const basket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.22, 0.28, 10),
          new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 }),
        );
        basket.position.set(bx, 1.3, 0);
        stall.add(basket);
      }
    } else if (st.kind === 'paan') {
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 });
      const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 12), leafMat);
      tray.position.set(-0.3, 1.24, 0);
      stall.add(tray);
      for (let i = 0; i < 3; i++) {
        const jar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8),
          new THREE.MeshStandardMaterial({ color: i === 0 ? 0xf59e0b : 0xfef3c7, roughness: 0.3 }),
        );
        jar.position.set(0.35 + i * 0.28, 1.32, 0);
        stall.add(jar);
      }
    } else {
      // Chai / Haleem / Snacks: steaming copper vessel + biscuit/samosa tray
      const vessel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.26, 0.56, 12),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.24, metalness: 0.82 }),
      );
      vessel.position.set(-0.5, 1.4, 0);
      stall.add(vessel);

      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.2, 0.38, 10),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3, transparent: true, opacity: 0.84 }),
      );
      jar.position.set(0.55, 1.35, 0);
      stall.add(jar);

      // Steam emitter anchor above the hot vessel
      const anchor = new THREE.Vector3(-0.5, 1.9, 0)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), st.rotation)
        .add(new THREE.Vector3(st.x, 0, st.z));
      steamAnchors.push(anchor);
    }

    const shad = new THREE.Mesh(
      new THREE.CircleGeometry(1.75, 16),
      new THREE.MeshBasicMaterial({
        map: textures.contactShadowMap,
        transparent: true,
        depthWrite: false,
        opacity: 0.38,
      }),
    );
    shad.rotation.x = -Math.PI * 0.5;
    shad.position.y = 0.02;
    stall.add(shad);

    group.add(stall);
    colliders.push({ minX: st.x - 1.4, maxX: st.x + 1.4, minZ: st.z - 1.0, maxZ: st.z + 1.0 });
  });

  return { group, colliders, steamAnchors };
}
