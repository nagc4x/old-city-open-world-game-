import * as THREE from 'three';
import type { TextureBundle } from '../textures';
import type { AABB, Gender, InteriorType, NPCLanguage, NPCRole } from '../types';
import { createCharacterRig, generateCharacterAppearance, type CharacterRig } from './characterBuilder';

export interface InteriorNPCSpec {
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  role: NPCRole;
  gender: Gender;
  language: NPCLanguage;
  speakerName: string;
  isSitting: boolean;
  talkTimer: number;
  lastLine?: string;
}

export interface InteriorSeat {
  x: number;
  z: number;
  rotation: number;
  label: string;
}

export interface BuiltInterior {
  group: THREE.Group;
  originX: number;
  originY: number;
  originZ: number;
  bounds: AABB;
  colliders: AABB[];
  seats: InteriorSeat[];
  fanPivots: THREE.Object3D[];
  exitZone: { x: number; z: number };
  spawnPos: { x: number; z: number; yaw: number };
  npcs: InteriorNPCSpec[];
  dispose: () => void;
}

const INTERIOR_STAGE_X = -820;
const INTERIOR_STAGE_Y = 0;
const INTERIOR_STAGE_Z = 0;

function makeMenuBoardTexture(title: string, lines: string[], bgColor: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = accent;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 48);

  ctx.fillStyle = '#fef3c7';
  ctx.font = '600 22px sans-serif';
  lines.forEach((line, idx) => {
    ctx.fillText(line, 256, 102 + idx * 38);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCeilingFan(matDark: THREE.Material, matBlade: THREE.Material): THREE.Group {
  const fan = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.65, 6), matDark);
  rod.position.y = 0.32;
  fan.add(rod);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8), matDark);
  fan.add(hub);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.025, 0.14), matBlade);
    const a = (i / 3) * Math.PI * 2;
    blade.rotation.y = a;
    blade.position.set(Math.cos(a) * 0.4, 0, -Math.sin(a) * 0.4);
    fan.add(blade);
  }
  return fan;
}

export function buildInteriorRoom(
  interiorType: InteriorType,
  businessName: string,
  textures: TextureBundle,
  seed: number,
): BuiltInterior {
  const group = new THREE.Group();
  const ox = INTERIOR_STAGE_X;
  const oy = INTERIOR_STAGE_Y;
  const oz = INTERIOR_STAGE_Z;
  group.position.set(ox, oy, oz);

  const localTextures: THREE.Texture[] = [];
  const colliders: AABB[] = [];
  const seats: InteriorSeat[] = [];
  const fanPivots: THREE.Object3D[] = [];
  const npcs: InteriorNPCSpec[] = [];

  let s = (seed + 9173) >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const roomW = interiorType === 'biryani_restaurant' || interiorType === 'clothing_store' ? 14 : 11.5;
  const roomD = interiorType === 'biryani_restaurant' || interiorType === 'irani_cafe' ? 12 : 10;
  const roomH = 4.2;
  const hw = roomW * 0.5;
  const hd = roomD * 0.5;

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: interiorType === 'residential_house' ? textures.cobbleMap : textures.ceramicTileMap,
    roughness: 0.58,
  });
  const wallTint =
    interiorType === 'irani_cafe'
      ? 0xe8dec9
      : interiorType === 'bangle_shop'
        ? 0xf3e4e8
        : interiorType === 'pearl_jewellery'
          ? 0xe2e8f0
          : interiorType === 'residential_house'
            ? 0xdfd3bd
            : 0xede6d8;
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallTint,
    normalMap: textures.plasterNormalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.8,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3822, roughness: 0.62 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.65 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.25, metalness: 0.05 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.25, metalness: 0.88 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.42,
    roughness: 0.12,
    metalness: 0.1,
  });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: new THREE.Color(0xffb85c),
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  // Floor & Ceiling
  const floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.2, roomD), floorMat);
  floor.position.set(0, -0.1, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.2, roomD), wallMat);
  ceiling.position.set(0, roomH + 0.1, 0);
  group.add(ceiling);

  // Walls (Back, Left, Right, Front with wooden exit door frame at z = +hd)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.3), wallMat);
  backWall.position.set(0, roomH * 0.5, -hd);
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, roomH, roomD), wallMat);
  leftWall.position.set(-hw, roomH * 0.5, 0);
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, roomH, roomD), wallMat);
  rightWall.position.set(hw, roomH * 0.5, 0);
  group.add(rightWall);

  // Front wall flanks around 2.6m central exit doorway
  const flankW = (roomW - 2.6) * 0.5;
  for (const sx of [-1, 1]) {
    const flank = new THREE.Mesh(new THREE.BoxGeometry(flankW, roomH, 0.3), wallMat);
    flank.position.set(sx * (1.3 + flankW * 0.5), roomH * 0.5, hd);
    group.add(flank);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.3, 0.34), wallMat);
  lintel.position.set(0, 3.55, hd);
  group.add(lintel);

  const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.9, 0.18), darkWoodMat);
  doorTrim.position.set(0, 1.45, hd + 0.08);
  group.add(doorTrim);

  // Warm interior doorway light & floor mat
  const doorMat = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.03, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 }),
  );
  doorMat.position.set(0, 0.02, hd - 0.75);
  group.add(doorMat);

  // Overhead warm ceiling lights + PointLights + spinning ceiling fans
  for (const lz of [-hd * 0.45, hd * 0.35]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.16, 10), lampGlowMat);
    lamp.position.set(0, roomH - 0.12, lz);
    group.add(lamp);

    const pl = new THREE.PointLight(0xffcb80, 18, 16, 1.4);
    pl.position.set(0, roomH - 0.45, lz);
    group.add(pl);
  }
  for (const fz of [-1.8, 1.8]) {
    const fan = createCeilingFan(darkWoodMat, steelMat);
    fan.position.set(0, roomH - 0.65, fz);
    group.add(fan);
    fanPivots.push(fan);
  }

  // Room boundary colliders in world coordinates
  const addLocalCollider = (lx: number, lz: number, w: number, d: number) => {
    colliders.push({
      minX: ox + lx - w * 0.5,
      maxX: ox + lx + w * 0.5,
      minZ: oz + lz - d * 0.5,
      maxZ: oz + lz + d * 0.5,
    });
  };
  addLocalCollider(0, -hd, roomW, 0.5);
  addLocalCollider(0, hd, roomW, 0.5);
  addLocalCollider(-hw, 0, 0.5, roomD);
  addLocalCollider(hw, 0, 0.5, roomD);

  // Helper to spawn an interior NPC with strict Hyderabadi/Telugu identity
  const spawnInteriorNPC = (
    lx: number,
    lz: number,
    yaw: number,
    role: NPCRole,
    gender: Gender,
    isSitting = false,
  ) => {
    const app = generateCharacterAppearance(role, rng, Math.floor(rng() * 100), gender);
    const rig = createCharacterRig({
      ...app,
      fabricPatterns: textures.fabricPatterns,
      shadowMap: textures.contactShadowMap,
    });
    rig.root.position.set(lx, 0, lz);
    rig.root.rotation.y = yaw;
    group.add(rig.root);
    const maleNames = ['Irfan', 'Sadiq', 'Ramesh', 'Karthik', 'Salman', 'Venkat'];
    const femaleNames = ['Zoya', 'Ayesha', 'Padma', 'Farhana', 'Lakshmi', 'Sana'];
    const names = gender === 'male' ? maleNames : femaleNames;
    npcs.push({
      rig,
      x: ox + lx,
      z: oz + lz,
      yaw,
      role,
      gender,
      language: rng() < 0.66 ? 'hi-IN' : 'te-IN',
      speakerName: names[Math.floor(rng() * names.length)],
      isSitting,
      talkTimer: 2 + rng() * 5,
    });
  };

  // =========================================================================
  // Purpose-Specific Interior Furnishings & Props
  // =========================================================================
  if (interiorType === 'irani_cafe' || interiorType === 'biryani_restaurant') {
    const isCafe = interiorType === 'irani_cafe';
    // Rear serving counter + brass samovar / biryani handis
    const counter = new THREE.Mesh(new THREE.BoxGeometry(roomW * 0.68, 1.05, 1.15), woodMat);
    counter.position.set(0, 0.525, -hd + 1.6);
    group.add(counter);
    addLocalCollider(0, -hd + 1.6, roomW * 0.68, 1.2);

    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(roomW * 0.69, 0.08, 1.2), marbleMat);
    counterTop.position.set(0, 1.08, -hd + 1.6);
    group.add(counterTop);

    // Glass biscuit/snack display box on counter
    const dispCase = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.52, 0.65), glassMat);
    dispCase.position.set(-1.3, 1.38, -hd + 1.6);
    group.add(dispCase);

    // Brass tea samovar or copper biryani degs
    for (const dx of [0.8, 1.7]) {
      const vessel = new THREE.Mesh(
        new THREE.CylinderGeometry(isCafe ? 0.24 : 0.38, isCafe ? 0.28 : 0.3, isCafe ? 0.72 : 0.48, 12),
        brassMat,
      );
      vessel.position.set(dx, 1.44, -hd + 1.6);
      group.add(vessel);
    }

    // Wall Menu Board
    const menuTex = makeMenuBoardTexture(
      businessName,
      isCafe
        ? ['Irani Chai · ₹15', 'Osmania Biscuit · ₹10', 'Bun Maska · ₹30', 'Keema Samosa · ₹25']
        : ['Hyderabadi Dum Biryani · ₹220', 'Mutton Haleem · ₹200', 'Double Ka Meetha · ₹70', 'Irani Chai · ₹20'],
      isCafe ? '#144533' : '#4a1b12',
      '#fbbf24',
    );
    localTextures.push(menuTex);
    const menuMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.1),
      new THREE.MeshStandardMaterial({ map: menuTex, roughness: 0.45 }),
    );
    menuMesh.position.set(0, 2.55, -hd + 0.18);
    group.add(menuMesh);

    // Marble dining tables & steel chairs + cups/plates + seated & standing NPCs
    const tablePositions: [number, number][] = [
      [-3.1, -0.5],
      [3.1, -0.5],
      [-3.1, 2.3],
      [3.1, 2.3],
    ];
    tablePositions.forEach(([tx, tz], idx) => {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.07, 1.05), marbleMat);
      top.position.set(tx, 0.76, tz);
      group.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 0.75, 8), steelMat);
      leg.position.set(tx, 0.38, tz);
      group.add(leg);
      addLocalCollider(tx, tz, 1.35, 1.05);

      // Tea glasses / plates on tabletop
      for (const cx of [-0.25, 0.25]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.1, 8), glassMat);
        cup.position.set(tx + cx, 0.84, tz);
        group.add(cup);
      }

      // Two chairs per table
      for (const side of [-1, 1]) {
        const chSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), woodMat);
        chSeat.position.set(tx + side * 0.92, 0.46, tz);
        group.add(chSeat);
        const chBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.46, 0.42), woodMat);
        chBack.position.set(tx + side * 1.12, 0.69, tz);
        group.add(chBack);

        seats.push({
          x: ox + tx + side * 0.92,
          z: oz + tz,
          rotation: side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5,
          label: `${businessName} Table`,
        });
      }

      if (idx === 0) {
        spawnInteriorNPC(tx - 0.92, tz, Math.PI * 0.5, 'friend', 'male', true);
      } else if (idx === 1) {
        spawnInteriorNPC(tx + 0.92, tz, -Math.PI * 0.5, 'family', 'female', true);
      } else if (idx === 2) {
        spawnInteriorNPC(tx - 0.92, tz, Math.PI * 0.5, 'student', 'male', true);
      }
    });

    spawnInteriorNPC(-0.4, -hd + 0.75, 0, 'shopkeeper', 'male', false);
    spawnInteriorNPC(1.5, 0.4, -0.5, 'vendor', 'male', false);
  } else if (interiorType === 'bangle_shop' || interiorType === 'pearl_jewellery') {
    const isBangles = interiorType === 'bangle_shop';
    // Rear & side glass showcase counters
    const counter = new THREE.Mesh(new THREE.BoxGeometry(roomW * 0.66, 0.68, 0.85), darkWoodMat);
    counter.position.set(0, 0.34, -1.8);
    group.add(counter);
    const glassTop = new THREE.Mesh(new THREE.BoxGeometry(roomW * 0.66, 0.32, 0.85), glassMat);
    glassTop.position.set(0, 0.84, -1.8);
    group.add(glassTop);
    addLocalCollider(0, -1.8, roomW * 0.66, 0.9);

    // Colorful bangle display racks / pearl velvet trays on walls
    const palette = isBangles
      ? [0xdc2626, 0xf59e0b, 0x16a34a, 0x9333ea, 0xec4899, 0x0284c7]
      : [0xf8fafc, 0xfef3c7, 0xe2e8f0, 0xfde68a];
    for (let row = 0; row < 4; row++) {
      const shelfL = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.18, roomD * 0.65),
        new THREE.MeshStandardMaterial({ color: palette[row % palette.length], roughness: 0.32, metalness: 0.25 }),
      );
      shelfL.position.set(-hw + 0.35, 0.95 + row * 0.62, -0.4);
      group.add(shelfL);

      const shelfR = shelfL.clone();
      shelfR.position.x = hw - 0.35;
      group.add(shelfR);
    }

    // Back wall shelves & ornamental sign
    const boardTex = makeMenuBoardTexture(
      businessName,
      isBangles
        ? ['Bridal Lac Bangles', 'Kundan & Stone Choodi', 'Laad Bazaar Special']
        : ['Genuine Hyderabad Pearls', 'Basra & Nizami Haars', 'Certified Pearl Sets'],
      isBangles ? '#6b1224' : '#0f2537',
      '#fbbf24',
    );
    localTextures.push(boardTex);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.9),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.4 }),
    );
    board.position.set(0, 2.55, -hd + 0.18);
    group.add(board);

    spawnInteriorNPC(0, -hd + 1.2, 0, 'shopkeeper', isBangles ? 'female' : 'male', false);
    spawnInteriorNPC(-1.6, -0.6, Math.PI, 'family', 'female', false);
    spawnInteriorNPC(1.8, 0.9, -2.5, 'pedestrian', 'female', false);
  } else if (interiorType === 'clothing_store') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 0.9), woodMat);
    counter.position.set(0, 0.5, -hd + 1.5);
    group.add(counter);
    addLocalCollider(0, -hd + 1.5, 3.8, 0.95);

    const rackColors = [0xb91c1c, 0x0f766e, 0x7e22ce, 0xd97706, 0x1d4ed8];
    for (const rx of [-3.6, 3.6]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.7, 4.2), steelMat);
      frame.position.set(rx, 0.85, 0);
      group.add(frame);
      for (let g = 0; g < 6; g++) {
        const garment = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 1.15, 0.28),
          new THREE.MeshStandardMaterial({ color: rackColors[g % rackColors.length], roughness: 0.72 }),
        );
        garment.position.set(rx, 1.05, -1.6 + g * 0.62);
        group.add(garment);
      }
      addLocalCollider(rx, 0, 0.8, 4.3);
    }

    // Center saree/sherwani mannequin pedestal
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.25, 12), marbleMat);
    ped.position.set(0, 0.125, 0.6);
    group.add(ped);
    const manBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.28, 1.35, 10),
      new THREE.MeshStandardMaterial({ color: 0x9d174d, roughness: 0.55 }),
    );
    manBody.position.set(0, 0.95, 0.6);
    group.add(manBody);
    addLocalCollider(0, 0.6, 1.1, 1.1);

    spawnInteriorNPC(0, -hd + 0.7, 0, 'shopkeeper', 'male', false);
    spawnInteriorNPC(-1.7, 1.1, 1.1, 'family', 'female', false);
    spawnInteriorNPC(1.7, 0.4, -1.2, 'pedestrian', 'male', false);
  } else if (interiorType === 'residential_house') {
    // Traditional Old City Deccan Living Area + Carpet + Diwan Sofa + Side Kitchen
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.03, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.92 }),
    );
    rug.position.set(-0.6, 0.02, 0.1);
    group.add(rug);

    // Carved wood diwan / sofa against left wall
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2.8), woodMat);
    sofa.position.set(-hw + 1.0, 0.225, -0.2);
    group.add(sofa);
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.18, 2.65),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.8 }),
    );
    cushion.position.set(-hw + 1.0, 0.52, -0.2);
    group.add(cushion);
    addLocalCollider(-hw + 1.0, -0.2, 1.15, 2.85);
    seats.push({
      x: ox - hw + 1.0,
      z: oz - 0.2,
      rotation: Math.PI * 0.5,
      label: 'Deccan Diwan Sofa',
    });

    // Brass-inlaid wooden coffee table
    const ctable = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.46, 1.4), darkWoodMat);
    ctable.position.set(-1.3, 0.23, -0.2);
    group.add(ctable);
    addLocalCollider(-1.3, -0.2, 0.95, 1.45);

    // Side bed alcove (back-right)
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.5), woodMat);
    bed.position.set(hw - 1.5, 0.21, -hd + 1.4);
    group.add(bed);
    const quilt = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.12, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 }),
    );
    quilt.position.set(hw - 1.5, 0.46, -hd + 1.4);
    group.add(quilt);
    addLocalCollider(hw - 1.5, -hd + 1.4, 2.15, 1.55);

    // Kitchen counter with brass handis (back-left)
    const kcounter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.88, 0.85), marbleMat);
    kcounter.position.set(-hw + 1.8, 0.44, -hd + 0.85);
    group.add(kcounter);
    addLocalCollider(-hw + 1.8, -hd + 0.85, 2.65, 0.9);
    for (const bx of [-hw + 1.2, -hw + 2.1]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.22, 10), brassMat);
      pot.position.set(bx, 0.98, -hd + 0.85);
      group.add(pot);
    }

    spawnInteriorNPC(-hw + 1.0, -0.2, Math.PI * 0.5, 'elder', 'female', true);
    spawnInteriorNPC(0.8, 0.9, -2.1, 'family', 'male', false);
    spawnInteriorNPC(1.6, -1.0, 2.8, 'child', 'female', false);
  } else {
    // Bakery / Grocery / General Store
    const counter = new THREE.Mesh(new THREE.BoxGeometry(roomW * 0.62, 0.96, 0.95), woodMat);
    counter.position.set(0, 0.48, -1.9);
    group.add(counter);
    addLocalCollider(0, -1.9, roomW * 0.62, 1.0);

    const sackColors = [0xd97706, 0xb45309, 0x15803d, 0x991b1b, 0xca8a04];
    for (let sIdx = 0; sIdx < 5; sIdx++) {
      const crate = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.58, 0.72),
        new THREE.MeshStandardMaterial({ color: sackColors[sIdx], roughness: 0.82 }),
      );
      crate.position.set(-hw + 0.9, 0.29, -2.4 + sIdx * 1.15);
      group.add(crate);
      addLocalCollider(-hw + 0.9, -2.4 + sIdx * 1.15, 0.9, 0.78);
    }

    for (let row = 0; row < 3; row++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, roomD * 0.6), woodMat);
      shelf.position.set(hw - 0.42, 0.9 + row * 0.75, -0.2);
      group.add(shelf);
    }

    const boardTex = makeMenuBoardTexture(
      businessName,
      interiorType === 'bakery'
        ? ['Fresh Osmania Biscuits', 'Tie & Fan Biscuits', 'Fruit Cake & Dilpasand']
        : ['Deccan Spices & Basmati', 'Fresh Dry Fruits & Kirana', 'Daily Essentials'],
      '#3f2e21',
      '#fbbf24',
    );
    localTextures.push(boardTex);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 1.8),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.45 }),
    );
    board.position.set(0, 2.55, -hd + 0.18);
    group.add(board);

    spawnInteriorNPC(0, -hd + 1.0, 0, 'shopkeeper', 'male', false);
    spawnInteriorNPC(1.4, 0.6, -2.4, 'pedestrian', 'female', false);
  }

  return {
    group,
    originX: ox,
    originY: oy,
    originZ: oz,
    bounds: {
      minX: ox - hw + 0.55,
      maxX: ox + hw - 0.55,
      minZ: oz - hd + 0.55,
      maxZ: oz + hd - 0.55,
    },
    colliders,
    seats,
    fanPivots,
    exitZone: { x: ox, z: oz + hd - 0.85 },
    spawnPos: { x: ox, z: oz + hd - 1.65, yaw: Math.PI },
    npcs,
    dispose: () => {
      for (const t of localTextures) t.dispose();
    },
  };
}
