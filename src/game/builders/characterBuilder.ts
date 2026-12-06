import * as THREE from 'three';
import type { CharacterDemographic, Gender, NPCLanguage, NPCRole, OutfitStyle } from '../types';

export interface CharacterRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  hips: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightLegPivot: THREE.Group;
  rightKneePivot: THREE.Group;
  dupattaMesh?: THREE.Object3D;
  curWalkBlend: number;
  curTalkBlend: number;
  curSitBlend: number;
  baseScale: number;
}

export type StickmanRig = CharacterRig;

export type HairStyle =
  | 'short_parted'
  | 'side_swept'
  | 'curly'
  | 'elder_receding'
  | 'long_flowing'
  | 'braid'
  | 'bun'
  | 'hijab'
  | 'skullcap'
  | 'cap';

export type FacialHairStyle = 'none' | 'moustache' | 'trimmed_beard' | 'elder_beard';

export interface CharacterAppearance {
  gender: Gender;
  language: NPCLanguage;
  demographic: CharacterDemographic;
  outfit: OutfitStyle;
  heightScale: number;
  buildScale: number;
  skinColor: number;
  topColor: number;
  bottomColor: number;
  accentColor: number;
  footwearColor: number;
  hairColor: number;
  hairStyle: HairStyle;
  facialHair: FacialHairStyle;
  fabricKind?: 'plain' | 'checks' | 'silkZari' | 'floralKurti' | 'khadi';
  hasDupatta?: boolean;
  hasWaistcoat?: boolean;
  hasSunglasses?: boolean;
  hasWatch?: boolean;
  hasHandbag?: boolean;
  hasShoppingBag?: boolean;
  hasBackpack?: boolean;
  hasCamera?: boolean;
  hasCane?: boolean;
  hasBangles?: boolean;
  hasBindi?: boolean;
  walkStyle: 'brisk' | 'casual' | 'stroll' | 'elder';
  isPlayer?: boolean;
  fabricPatterns?: {
    checks: THREE.Texture;
    silkZari: THREE.Texture;
    floralKurti: THREE.Texture;
    khadi: THREE.Texture;
  };
  shadowMap: THREE.Texture;
}

const SKIN_TONES = [0x9f6b47, 0x875436, 0xb8815a, 0x6f4329, 0xc9946b, 0x7b4c30, 0xddb08c];
const TOP_COLORS = [
  0xf5f5f4, 0xd97706, 0x0f766e, 0x1d4ed8, 0xb91c1c, 0x7c3aed,
  0x15803d, 0xbe185d, 0x334155, 0xca8a04, 0xe11d48, 0x0284c7, 0x9a3412,
];
const SAREE_COLORS = [
  0xb91c1c, 0x9d174d, 0x0f766e, 0x7e22ce, 0xd97706, 0x1e40af, 0x15803d, 0xc2410c,
];
const ABAYA_COLORS = [0x111827, 0x1e293b, 0x312e81, 0x3f1d2b, 0x14532d, 0x27272a];
const LUNGI_COLORS = [0x1e3a8a, 0x14532d, 0x7c2d12, 0x475569, 0x881337];
const BOTTOM_COLORS = [0x1e293b, 0x334155, 0xf1f5f9, 0x3f2e21, 0x171717, 0x475569, 0x78350f];
const ACCENT_COLORS = [0xf59e0b, 0xec4899, 0x14b8a6, 0xfde047, 0xe11d48, 0xf8fafc, 0x6d28d9];

// Shared unit geometries to keep 200+ rich characters fast
const geoHead = new THREE.SphereGeometry(0.145, 12, 10);
const geoJaw = new THREE.SphereGeometry(0.112, 10, 8);
const geoNeck = new THREE.CylinderGeometry(0.056, 0.064, 0.11, 8);
const geoNose = new THREE.ConeGeometry(0.021, 0.044, 6);
const geoEyeWhite = new THREE.SphereGeometry(0.02, 6, 6);
const geoEyePupil = new THREE.SphereGeometry(0.012, 6, 6);
const geoBrow = new THREE.BoxGeometry(0.036, 0.009, 0.012);
const geoEar = new THREE.SphereGeometry(0.024, 6, 6);
const geoBindi = new THREE.SphereGeometry(0.01, 6, 6);
const geoEarring = new THREE.SphereGeometry(0.016, 6, 6);
const geoTorsoChest = new THREE.CylinderGeometry(0.165, 0.135, 0.34, 10);
const geoTorsoWaist = new THREE.CylinderGeometry(0.135, 0.155, 0.22, 10);
const geoFemaleChestContour = new THREE.SphereGeometry(0.088, 8, 8);
const geoSkirt = new THREE.CylinderGeometry(0.15, 0.23, 0.72, 12);
const geoAbayaSkirt = new THREE.CylinderGeometry(0.155, 0.27, 0.76, 12);
const geoLungiWrap = new THREE.CylinderGeometry(0.168, 0.185, 0.68, 12);
const geoKurtaHem = new THREE.CylinderGeometry(0.155, 0.20, 0.38, 10);
const geoUpperArm = new THREE.CylinderGeometry(0.046, 0.041, 0.24, 8);
const geoForearm = new THREE.CylinderGeometry(0.04, 0.033, 0.23, 8);
const geoHand = new THREE.SphereGeometry(0.036, 7, 7);
const geoThigh = new THREE.CylinderGeometry(0.068, 0.056, 0.34, 8);
const geoCalf = new THREE.CylinderGeometry(0.053, 0.042, 0.34, 8);
const geoShoe = new THREE.BoxGeometry(0.088, 0.055, 0.175);
const geoHairCap = new THREE.SphereGeometry(0.153, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
const geoHairBun = new THREE.SphereGeometry(0.072, 8, 8);
const geoSkullcap = new THREE.CylinderGeometry(0.142, 0.152, 0.085, 12);
const geoCapBrim = new THREE.CylinderGeometry(0.16, 0.16, 0.018, 12, 1, false, -0.9, 1.8);
const geoDupattaWrap = new THREE.BoxGeometry(0.36, 0.44, 0.09);
const geoShadow = new THREE.CircleGeometry(0.39, 14);
const geoBag = new THREE.BoxGeometry(0.19, 0.24, 0.09);
const geoBackpack = new THREE.BoxGeometry(0.24, 0.30, 0.14);
const geoCamera = new THREE.BoxGeometry(0.13, 0.09, 0.07);
const geoCane = new THREE.CylinderGeometry(0.016, 0.014, 0.86, 6);
const geoButton = new THREE.SphereGeometry(0.014, 6, 6);

const materialCache = new Map<string, THREE.MeshStandardMaterial>();

function getMat(
  color: number,
  roughness = 0.72,
  metalness = 0.04,
  map?: THREE.Texture,
): THREE.MeshStandardMaterial {
  const key = `${color}_${roughness.toFixed(2)}_${metalness.toFixed(2)}_${map?.uuid ?? 'none'}`;
  let mat = materialCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      map: map ?? null,
    });
    materialCache.set(key, mat);
  }
  return mat;
}

export function generateCharacterAppearance(
  role: NPCRole,
  rng: () => number,
  variantSeed = 0,
  forcedGender?: Gender,
): Omit<CharacterAppearance, 'shadowMap' | 'fabricPatterns'> {
  const skinColor = SKIN_TONES[Math.floor(rng() * SKIN_TONES.length)];
  const pick = <T,>(arr: T[]) => arr[Math.floor(rng() * arr.length)];

  // Choose realistic demographic matching role and optional forcedGender
  let demographic: CharacterDemographic = 'male_young';
  if (forcedGender === 'male') {
    if (role === 'child') demographic = 'child_boy';
    else if (role === 'elder') demographic = 'male_elder';
    else if (role === 'student') demographic = 'male_young';
    else if (role === 'autodriver' || role === 'office') demographic = rng() < 0.52 ? 'male_young' : 'male_middle';
    else {
      const mPool: CharacterDemographic[] = ['male_young', 'male_middle', 'male_elder'];
      demographic = mPool[Math.floor(rng() * mPool.length)];
    }
  } else if (forcedGender === 'female') {
    if (role === 'child') demographic = 'child_girl';
    else if (role === 'elder') demographic = 'female_elder';
    else if (role === 'student') demographic = 'female_young';
    else {
      const fPool: CharacterDemographic[] = ['female_young', 'female_middle', 'female_elder'];
      demographic = fPool[Math.floor(rng() * fPool.length)];
    }
  } else {
    if (role === 'child') {
      demographic = rng() < 0.52 ? 'child_boy' : 'child_girl';
    } else if (role === 'elder') {
      demographic = rng() < 0.54 ? 'male_elder' : 'female_elder';
    } else if (role === 'autodriver') {
      demographic = rng() < 0.5 ? 'male_young' : 'male_middle';
    } else if (role === 'shopkeeper') {
      demographic = rng() < 0.72 ? (rng() < 0.55 ? 'male_middle' : 'male_elder') : 'female_middle';
    } else if (role === 'family') {
      const r = rng();
      demographic = r < 0.42 ? 'female_middle' : r < 0.72 ? 'female_young' : r < 0.88 ? 'male_middle' : 'child_girl';
    } else if (role === 'student') {
      demographic = rng() < 0.5 ? 'male_young' : 'female_young';
    } else {
      const pool: CharacterDemographic[] = [
        'male_young', 'male_middle', 'male_elder',
        'female_young', 'female_middle', 'female_elder',
      ];
      demographic = pool[Math.floor(rng() * pool.length)];
    }
  }

  const isFemale =
    demographic === 'female_young' ||
    demographic === 'female_middle' ||
    demographic === 'female_elder' ||
    demographic === 'child_girl';
  const gender: Gender = isFemale ? 'female' : 'male';
  const language: NPCLanguage = rng() < 0.64 ? 'hi-IN' : 'te-IN';
  const isElder = demographic === 'male_elder' || demographic === 'female_elder';
  const isChild = demographic === 'child_boy' || demographic === 'child_girl';

  // Choose authentic Hyderabadi outfit for demographic & role
  let outfit: OutfitStyle = 'shirt_trousers';
  if (isChild) {
    outfit = rng() < 0.55 ? 'school_uniform' : isFemale ? 'kurti_leggings' : 'polo_shorts';
  } else if (role === 'autodriver') {
    outfit = 'khaki_uniform';
  } else if (isFemale) {
    if (demographic === 'female_elder') {
      const r = rng();
      outfit = r < 0.54 ? 'saree' : r < 0.8 ? 'salwar_kameez' : 'abaya_hijab';
    } else if (demographic === 'female_middle') {
      const r = rng();
      outfit = r < 0.36 ? 'saree' : r < 0.64 ? 'salwar_kameez' : r < 0.84 ? 'kurti_leggings' : 'abaya_hijab';
    } else {
      const r = rng();
      outfit =
        r < 0.28 ? 'kurti_leggings'
        : r < 0.52 ? 'salwar_kameez'
        : r < 0.68 ? 'churidar'
        : r < 0.84 ? 'abaya_hijab'
        : r < 0.93 ? 'jeans_top'
        : 'saree';
    }
  } else {
    if (role === 'office') {
      outfit = rng() < 0.65 ? 'shirt_trousers' : 'checked_shirt';
    } else if (demographic === 'male_elder') {
      const r = rng();
      outfit =
        r < 0.34 ? 'kurta_pyjama'
        : r < 0.6 ? 'kurta_waistcoat'
        : r < 0.78 ? 'sherwani_vest'
        : r < 0.9 ? 'lungi_kurta'
        : 'shirt_trousers';
    } else if (role === 'tourist') {
      outfit = rng() < 0.5 ? 'polo_shorts' : 'tshirt_jeans';
    } else if (role === 'shopkeeper' || role === 'vendor') {
      const r = rng();
      outfit =
        r < 0.24 ? 'kurta_pyjama'
        : r < 0.44 ? 'checked_shirt'
        : r < 0.62 ? 'lungi_kurta'
        : r < 0.8 ? 'shirt_trousers'
        : 'kurta_waistcoat';
    } else {
      const r = rng();
      outfit =
        r < 0.2 ? 'kurta_pyjama'
        : r < 0.36 ? 'checked_shirt'
        : r < 0.54 ? 'shirt_trousers'
        : r < 0.72 ? 'tshirt_jeans'
        : r < 0.84 ? 'kurta_waistcoat'
        : r < 0.92 ? 'sherwani_vest'
        : r < 0.96 ? 'lungi_kurta'
        : 'polo_shorts';
    }
  }

  // Hair & headwear
  const hairColor = isElder ? (rng() < 0.65 ? 0xd4d4d8 : 0x52525b) : 0x18181b;
  let hairStyle: HairStyle = 'short_parted';
  if (isFemale) {
    if (outfit === 'abaya_hijab') {
      hairStyle = 'hijab';
    } else if (isChild) {
      hairStyle = rng() < 0.6 ? 'braid' : 'long_flowing';
    } else if (rng() < 0.26 && role !== 'tourist') {
      hairStyle = 'hijab';
    } else if (demographic === 'female_elder' || outfit === 'saree') {
      hairStyle = rng() < 0.62 ? 'bun' : 'braid';
    } else {
      hairStyle = rng() < 0.44 ? 'long_flowing' : rng() < 0.74 ? 'braid' : 'bun';
    }
  } else {
    if (
      (outfit === 'kurta_pyjama' ||
        outfit === 'kurta_waistcoat' ||
        outfit === 'sherwani_vest' ||
        role === 'elder') &&
      rng() < 0.45
    ) {
      hairStyle = 'skullcap';
    } else if (role === 'tourist' && rng() < 0.45) {
      hairStyle = 'cap';
    } else if (isElder) {
      hairStyle = rng() < 0.55 ? 'elder_receding' : 'short_parted';
    } else {
      const mHairs: HairStyle[] = ['short_parted', 'side_swept', 'curly'];
      hairStyle = mHairs[(Math.floor(rng() * mHairs.length) + variantSeed) % mHairs.length];
    }
  }

  let facialHair: FacialHairStyle = 'none';
  if (!isFemale && !isChild) {
    const fr = rng();
    if (isElder) {
      facialHair = fr < 0.5 ? 'elder_beard' : fr < 0.78 ? 'moustache' : 'none';
    } else {
      facialHair = fr < 0.32 ? 'trimmed_beard' : fr < 0.58 ? 'moustache' : 'none';
    }
  }

  // Colors & fabrics
  let topColor = pick(TOP_COLORS);
  let bottomColor = pick(BOTTOM_COLORS);
  let accentColor = pick(ACCENT_COLORS);
  let fabricKind: CharacterAppearance['fabricKind'] = 'plain';

  if (outfit === 'saree') {
    topColor = pick(SAREE_COLORS);
    bottomColor = topColor;
    accentColor = 0xf59e0b;
    fabricKind = rng() < 0.6 ? 'silkZari' : 'plain';
  } else if (outfit === 'abaya_hijab') {
    topColor = pick(ABAYA_COLORS);
    bottomColor = topColor;
    accentColor = rng() < 0.55 ? topColor : pick([0x475569, 0x7c2d12, 0xd4af37, 0x0f766e]);
    fabricKind = 'plain';
  } else if (outfit === 'lungi_kurta') {
    topColor = rng() < 0.6 ? 0xf5f5f4 : pick([0xe2e8f0, 0xfef3c7, 0xdbeafe]);
    bottomColor = pick(LUNGI_COLORS);
    accentColor = 0xf59e0b;
    fabricKind = 'checks';
  } else if (outfit === 'sherwani_vest') {
    topColor = pick([0x7c2d12, 0x1e293b, 0x0f766e, 0x4c1d95, 0xd97706, 0xfef3c7]);
    bottomColor = 0xf8fafc;
    accentColor = 0xd4af37;
    fabricKind = 'silkZari';
  } else if (outfit === 'kurta_pyjama' || outfit === 'kurta_waistcoat') {
    topColor = rng() < 0.45 ? 0xf5f5f4 : pick([0xfef3c7, 0x0f766e, 0x1e3a8a, 0x9a3412, 0xca8a04]);
    bottomColor = 0xf5f5f4;
    accentColor = pick([0x1e293b, 0x7c2d12, 0x3f2e21, 0x14532d]);
    fabricKind = 'khadi';
  } else if (outfit === 'checked_shirt') {
    topColor = pick([0xdbeafe, 0xfef3c7, 0xe2e8f0, 0xdcfce7, 0xfce7f3]);
    fabricKind = 'checks';
  } else if (outfit === 'kurti_leggings' || outfit === 'salwar_kameez' || outfit === 'churidar') {
    topColor = pick(TOP_COLORS);
    bottomColor = rng() < 0.5 ? 0xf8fafc : pick([0x1e293b, 0x881337, 0x065f46, 0x78350f]);
    accentColor = pick(ACCENT_COLORS);
    fabricKind = rng() < 0.55 ? 'floralKurti' : 'plain';
  } else if (outfit === 'khaki_uniform') {
    topColor = 0xc2a878;
    bottomColor = 0xa88f62;
  } else if (outfit === 'school_uniform') {
    topColor = 0xf8fafc;
    bottomColor = 0x1e3a8a;
    accentColor = 0xb91c1c;
  } else if (outfit === 'shirt_trousers' && role === 'office') {
    topColor = pick([0xf8fafc, 0xdbeafe, 0xe2e8f0, 0xfef9c3]);
    bottomColor = pick([0x1e293b, 0x334155, 0x27272a]);
  }

  const heightScale = isChild
    ? 0.68 + rng() * 0.1
    : isFemale
      ? 0.90 + rng() * 0.09
      : 0.98 + rng() * 0.12;
  const buildScale = isChild
    ? 0.85
    : demographic === 'male_middle' || demographic === 'female_middle'
      ? 1.0 + rng() * 0.15
      : 0.92 + rng() * 0.12;

  return {
    gender,
    language,
    demographic,
    outfit,
    heightScale,
    buildScale,
    skinColor,
    topColor,
    bottomColor,
    accentColor,
    footwearColor: rng() < 0.5 ? 0x3f2e21 : 0x171717,
    hairColor,
    hairStyle,
    facialHair,
    fabricKind,
    hasDupatta:
      outfit === 'salwar_kameez' ||
      outfit === 'churidar' ||
      (outfit === 'kurti_leggings' && rng() < 0.55),
    hasWaistcoat: outfit === 'kurta_waistcoat' || outfit === 'sherwani_vest',
    hasSunglasses: !isChild && rng() < (role === 'tourist' ? 0.55 : 0.12),
    hasWatch: !isChild && rng() < 0.45,
    hasHandbag: isFemale && !isChild && rng() < 0.38,
    hasShoppingBag: !isChild && role !== 'shopkeeper' && rng() < 0.25,
    hasBackpack: isChild || (role === 'student' && rng() < 0.72),
    hasCamera: role === 'tourist' && rng() < 0.7,
    hasCane: isElder && rng() < 0.38,
    hasBangles: isFemale && !isChild && rng() < 0.68,
    hasBindi: isFemale && hairStyle !== 'hijab' && rng() < 0.48,
    walkStyle: isElder ? 'elder' : role === 'student' || role === 'office' ? 'brisk' : 'casual',
  };
}

/** Backwards-compatible helper name if anything imports it */
export function randomNPCAppearance(rng: () => number) {
  return generateCharacterAppearance('pedestrian', rng);
}

export function createCharacterRig(opts: CharacterAppearance): CharacterRig {
  const root = new THREE.Group();
  const baseScale = opts.heightScale;

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    geoShadow,
    new THREE.MeshBasicMaterial({
      map: opts.shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: opts.isPlayer ? 0.48 : 0.34,
    }),
  );
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.02;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  bodyGroup.scale.set(baseScale * opts.buildScale, baseScale, baseScale * opts.buildScale);
  root.add(bodyGroup);

  const isFemale = opts.gender === 'female';
  const isChild = opts.demographic === 'child_boy' || opts.demographic === 'child_girl';
  const fabricMap =
    opts.fabricKind && opts.fabricKind !== 'plain' && opts.fabricPatterns
      ? opts.fabricPatterns[opts.fabricKind]
      : undefined;

  const skinMat = getMat(opts.skinColor, 0.68, 0.02);
  const topMat = getMat(
    opts.topColor,
    0.72,
    0.03,
    opts.outfit === 'lungi_kurta' ? undefined : fabricMap,
  );
  const bottomMat = getMat(
    opts.bottomColor,
    0.78,
    0.03,
    opts.outfit === 'lungi_kurta' ? fabricMap : undefined,
  );
  const accentMat = getMat(opts.accentColor, 0.66, 0.05);
  const hairMat = getMat(opts.hairColor, 0.82, 0.02);
  const shoeMat = getMat(opts.footwearColor, 0.65, 0.08);
  const metalMat = getMat(0xd4af37, 0.3, 0.75);
  const eyeWhiteMat = getMat(0xfafaf9, 0.3, 0);
  const pupilMat = getMat(0x111827, 0.2, 0.1);

  const hips = new THREE.Group();
  hips.position.y = 0.78;
  bodyGroup.add(hips);

  // =========================================================================
  // TORSO & TRADITIONAL GARMENTS
  // =========================================================================
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.02;
  hips.add(torsoGroup);

  const chest = new THREE.Mesh(geoTorsoChest, topMat);
  chest.position.y = 0.34;
  chest.scale.set(isFemale ? 0.85 : 1.04, 1, isFemale ? 0.84 : 0.94);
  chest.castShadow = !!opts.isPlayer;
  torsoGroup.add(chest);

  if (isFemale && !isChild && opts.outfit !== 'abaya_hijab') {
    for (const sx of [-0.068, 0.068]) {
      const contour = new THREE.Mesh(geoFemaleChestContour, topMat);
      contour.position.set(sx, 0.35, 0.085);
      contour.scale.set(0.85, 0.88, 0.75);
      torsoGroup.add(contour);
    }
  }

  const waist = new THREE.Mesh(geoTorsoWaist, topMat);
  waist.position.y = 0.11;
  waist.scale.set(isFemale ? 0.8 : 0.96, 1, isFemale ? 0.8 : 0.92);
  torsoGroup.add(waist);

  // Outfit-specific 3D tailoring
  if (opts.outfit === 'saree') {
    const sareeSkirt = new THREE.Mesh(geoSkirt, topMat);
    sareeSkirt.position.y = -0.34;
    sareeSkirt.castShadow = !!opts.isPlayer;
    hips.add(sareeSkirt);

    const hemBorder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.228, 0.236, 0.08, 12),
      accentMat,
    );
    hemBorder.position.y = -0.66;
    hips.add(hemBorder);

    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.06), topMat);
    pallu.position.set(-0.02, 0.28, 0.11);
    pallu.rotation.z = -0.45;
    torsoGroup.add(pallu);

    const palluTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.05), accentMat);
    palluTail.position.set(-0.14, 0.24, -0.13);
    palluTail.rotation.z = 0.12;
    torsoGroup.add(palluTail);
  } else if (opts.outfit === 'abaya_hijab') {
    const abayaSkirt = new THREE.Mesh(geoAbayaSkirt, topMat);
    abayaSkirt.position.y = -0.36;
    abayaSkirt.castShadow = !!opts.isPlayer;
    hips.add(abayaSkirt);

    const trim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.264, 0.272, 0.06, 12),
      accentMat,
    );
    trim.position.y = -0.71;
    hips.add(trim);
  } else if (opts.outfit === 'lungi_kurta') {
    const lungi = new THREE.Mesh(geoLungiWrap, bottomMat);
    lungi.position.y = -0.32;
    hips.add(lungi);

    const kurtaHem = new THREE.Mesh(geoKurtaHem, topMat);
    kurtaHem.position.y = -0.06;
    kurtaHem.scale.set(1.01, 0.72, 0.96);
    hips.add(kurtaHem);
  } else if (
    opts.outfit === 'kurta_pyjama' ||
    opts.outfit === 'kurta_waistcoat' ||
    opts.outfit === 'sherwani_vest' ||
    opts.outfit === 'salwar_kameez' ||
    opts.outfit === 'kurti_leggings' ||
    opts.outfit === 'churidar'
  ) {
    const hem = new THREE.Mesh(geoKurtaHem, topMat);
    hem.position.y = -0.12;
    hem.scale.set(isFemale ? 0.94 : 1.0, 1, isFemale ? 0.92 : 0.95);
    hips.add(hem);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.082, 0.055, 10),
      opts.hasWaistcoat ? accentMat : topMat,
    );
    collar.position.y = 0.52;
    torsoGroup.add(collar);

    if (opts.outfit === 'sherwani_vest') {
      for (let b = 0; b < 4; b++) {
        const btn = new THREE.Mesh(geoButton, metalMat);
        btn.position.set(0, 0.44 - b * 0.09, 0.148);
        torsoGroup.add(btn);
      }
    }
  }

  if (opts.hasWaistcoat) {
    const vest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.174, 0.168, 0.46, 10),
      accentMat,
    );
    vest.position.y = 0.26;
    torsoGroup.add(vest);
  }

  let dupattaMesh: THREE.Object3D | undefined;
  if (opts.hasDupatta) {
    const dupGroup = new THREE.Group();
    const backDrape = new THREE.Mesh(geoDupattaWrap, accentMat);
    backDrape.position.set(0, 0.24, -0.12);
    dupGroup.add(backDrape);

    const frontSash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.05), accentMat);
    frontSash.position.set(0, 0.32, 0.13);
    frontSash.rotation.z = 0.28;
    dupGroup.add(frontSash);

    torsoGroup.add(dupGroup);
    dupattaMesh = dupGroup;
  }

  if (opts.hasBackpack) {
    const pack = new THREE.Mesh(geoBackpack, getMat(0x1e293b, 0.7, 0.1));
    pack.position.set(0, 0.28, -0.2);
    torsoGroup.add(pack);
  }

  // =========================================================================
  // HEAD, EXPRESSIVE FACE & HAIR / HEADWEAR
  // =========================================================================
  const neck = new THREE.Mesh(geoNeck, skinMat);
  neck.position.y = 0.55;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);
  torsoGroup.add(headGroup);

  const skull = new THREE.Mesh(geoHead, skinMat);
  skull.castShadow = !!opts.isPlayer;
  headGroup.add(skull);

  const jaw = new THREE.Mesh(geoJaw, skinMat);
  jaw.position.set(0, -0.055, 0.025);
  jaw.scale.set(isFemale ? 0.86 : 0.95, 0.94, 0.92);
  headGroup.add(jaw);

  // Ears (+ gold jhumkas for female traditional wear)
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(geoEar, skinMat);
    ear.position.set(side * 0.14, -0.01, -0.01);
    ear.scale.set(0.55, 1.1, 0.8);
    headGroup.add(ear);

    if (isFemale && !isChild && opts.hairStyle !== 'hijab') {
      const earring = new THREE.Mesh(geoEarring, metalMat);
      earring.position.set(side * 0.145, -0.045, -0.008);
      headGroup.add(earring);
    }
  }

  // Eyes, Brows & Nose facing +Z
  for (const side of [-1, 1]) {
    const eyeW = new THREE.Mesh(geoEyeWhite, eyeWhiteMat);
    eyeW.position.set(side * 0.05, 0.02, 0.128);
    headGroup.add(eyeW);

    const pupil = new THREE.Mesh(geoEyePupil, pupilMat);
    pupil.position.set(side * 0.05, 0.02, 0.141);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(geoBrow, hairMat);
    brow.position.set(side * 0.05, 0.052, 0.132);
    brow.rotation.z = side * -0.08;
    headGroup.add(brow);
  }

  const nose = new THREE.Mesh(geoNose, skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, -0.01, 0.15);
  headGroup.add(nose);

  if (opts.hasBindi) {
    const bindi = new THREE.Mesh(geoBindi, getMat(0xb91c1c, 0.3));
    bindi.position.set(0, 0.058, 0.136);
    headGroup.add(bindi);
  }

  // Warm smile line
  const smile = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.012, 0.014),
    getMat(isFemale ? 0x88293a : 0x5c2c20, 0.6),
  );
  smile.position.set(0, -0.068, 0.132);
  headGroup.add(smile);

  // Facial Hair (Moustache / Beard)
  if (
    opts.facialHair === 'moustache' ||
    opts.facialHair === 'trimmed_beard' ||
    opts.facialHair === 'elder_beard'
  ) {
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.018, 0.022), hairMat);
    stache.position.set(0, -0.044, 0.138);
    headGroup.add(stache);
  }
  if (opts.facialHair === 'trimmed_beard') {
    const beard = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
      hairMat,
    );
    beard.position.set(0, -0.05, 0.028);
    headGroup.add(beard);
  } else if (opts.facialHair === 'elder_beard') {
    const longBeard = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 8), hairMat);
    longBeard.rotation.x = Math.PI;
    longBeard.position.set(0, -0.14, 0.07);
    headGroup.add(longBeard);
  }

  // Sunglasses
  if (opts.hasSunglasses) {
    const glassMat = getMat(0x0f172a, 0.15, 0.6);
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.032, 0.016), glassMat);
      lens.position.set(side * 0.052, 0.022, 0.148);
      headGroup.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, 0.014), glassMat);
    bridge.position.set(0, 0.026, 0.148);
    headGroup.add(bridge);
  }

  // Hairstyle / Headwear
  if (opts.hairStyle === 'hijab') {
    const hijabMat = accentMat;
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), hijabMat);
    hood.position.set(0, 0.01, -0.015);
    headGroup.add(hood);
    const neckWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.16, 10), hijabMat);
    neckWrap.position.set(0, -0.11, 0);
    headGroup.add(neckWrap);
  } else if (opts.hairStyle === 'skullcap') {
    const baseHair = new THREE.Mesh(geoHairCap, hairMat);
    baseHair.position.y = 0.015;
    headGroup.add(baseHair);
    const cap = new THREE.Mesh(geoSkullcap, getMat(0xf8fafc, 0.75));
    cap.position.set(0, 0.115, -0.01);
    headGroup.add(cap);
  } else if (opts.hairStyle === 'cap') {
    const capDome = new THREE.Mesh(geoHairCap, accentMat);
    capDome.position.y = 0.022;
    headGroup.add(capDome);
    const brim = new THREE.Mesh(geoCapBrim, accentMat);
    brim.position.set(0, 0.05, 0.055);
    headGroup.add(brim);
  } else {
    const cap = new THREE.Mesh(geoHairCap, hairMat);
    cap.position.set(0, 0.018, -0.008);
    if (opts.hairStyle === 'elder_receding') {
      cap.scale.set(1.01, 0.68, 0.92);
      cap.position.z = -0.035;
    } else if (opts.hairStyle === 'curly') {
      cap.scale.set(1.09, 1.08, 1.09);
    }
    headGroup.add(cap);

    if (opts.hairStyle === 'long_flowing') {
      const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.1), hairMat);
      backHair.position.set(0, -0.1, -0.11);
      headGroup.add(backHair);
    } else if (opts.hairStyle === 'braid') {
      const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.022, 0.34, 6), hairMat);
      braid.position.set(0, -0.15, -0.14);
      braid.rotation.x = 0.14;
      headGroup.add(braid);
    } else if (opts.hairStyle === 'bun') {
      const bun = new THREE.Mesh(geoHairBun, hairMat);
      bun.position.set(0, -0.02, -0.16);
      headGroup.add(bun);
      const gajra = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.016, 6, 12),
        getMat(0xfef9c3, 0.5),
      );
      gajra.position.set(0, -0.02, -0.135);
      headGroup.add(gajra);
    }
  }

  // =========================================================================
  // ARTICULATED ARMS (Upper Arm + Forearm + Hand + Accessories)
  // =========================================================================
  const sleeveMat = topMat;
  const forearmMat =
    opts.outfit === 'tshirt_jeans' ||
    opts.outfit === 'polo_shorts' ||
    opts.outfit === 'saree' ||
    opts.outfit === 'school_uniform' ||
    opts.outfit === 'jeans_top' ||
    opts.outfit === 'lungi_kurta'
      ? skinMat
      : topMat;

  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (isFemale ? 0.19 : 0.22), 0.45, 0);

    const upper = new THREE.Mesh(geoUpperArm, sleeveMat);
    upper.position.y = -0.12;
    pivot.add(upper);

    const forearmPivot = new THREE.Group();
    forearmPivot.position.y = -0.24;
    pivot.add(forearmPivot);

    const lower = new THREE.Mesh(geoForearm, forearmMat);
    lower.position.y = -0.11;
    forearmPivot.add(lower);

    const hand = new THREE.Mesh(geoHand, skinMat);
    hand.position.y = -0.24;
    forearmPivot.add(hand);

    torsoGroup.add(pivot);
    return { pivot, forearmPivot };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  if (opts.hasWatch) {
    const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.025, 8), metalMat);
    watch.position.y = -0.19;
    leftArm.forearmPivot.add(watch);
  }
  if (opts.hasBangles) {
    const bangle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.042, 8),
      getMat(0xf59e0b, 0.25, 0.6),
    );
    bangle.position.y = -0.19;
    rightArm.forearmPivot.add(bangle);
  }
  if (opts.hasHandbag) {
    const purse = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.17, 0.2),
      getMat(0x7c2d12, 0.55, 0.1),
    );
    purse.position.set(-0.04, -0.27, 0);
    leftArm.forearmPivot.add(purse);
  }
  if (opts.hasShoppingBag) {
    const bag = new THREE.Mesh(geoBag, getMat(0xf59e0b, 0.55));
    bag.position.set(0.02, -0.34, 0.02);
    rightArm.forearmPivot.add(bag);
  }
  if (opts.hasCamera) {
    const cam = new THREE.Mesh(geoCamera, getMat(0x1e293b, 0.3, 0.5));
    cam.position.set(0, -0.22, 0.09);
    rightArm.forearmPivot.add(cam);
  }
  if (opts.hasCane) {
    const cane = new THREE.Mesh(geoCane, getMat(0x5c3822, 0.6));
    cane.position.set(0.03, -0.45, 0.1);
    rightArm.forearmPivot.add(cane);
  }

  // =========================================================================
  // ARTICULATED LEGS (Thigh + Calf + Footwear)
  // =========================================================================
  const calfMat = opts.outfit === 'polo_shorts' ? skinMat : bottomMat;
  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * (isFemale ? 0.08 : 0.095), 0, 0);

    const thigh = new THREE.Mesh(geoThigh, bottomMat);
    thigh.position.y = -0.17;
    pivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.34;
    pivot.add(kneePivot);

    const calf = new THREE.Mesh(geoCalf, calfMat);
    calf.position.y = -0.17;
    kneePivot.add(calf);

    const foot = new THREE.Mesh(geoShoe, shoeMat);
    foot.position.set(0, -0.37, 0.035);
    kneePivot.add(foot);

    hips.add(pivot);
    return { pivot, kneePivot };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    root,
    bodyGroup,
    hips,
    torsoGroup,
    headGroup,
    leftArmPivot: leftArm.pivot,
    leftForearmPivot: leftArm.forearmPivot,
    rightArmPivot: rightArm.pivot,
    rightForearmPivot: rightArm.forearmPivot,
    leftLegPivot: leftLeg.pivot,
    leftKneePivot: leftLeg.kneePivot,
    rightLegPivot: rightLeg.pivot,
    rightKneePivot: rightLeg.kneePivot,
    dupattaMesh,
    curWalkBlend: 0,
    curTalkBlend: 0,
    curSitBlend: 0,
    baseScale,
  };
}

/** Backwards-compatible wrapper used across earlier modules */
export const createStickmanRig = createCharacterRig;

export function animateCharacter(
  rig: CharacterRig,
  phase: number,
  speed: number,
  options: {
    isSitting?: boolean;
    isPhotoPose?: boolean;
    isTalking?: boolean;
    airborne?: boolean;
    dt?: number;
    walkStyle?: 'brisk' | 'casual' | 'stroll' | 'elder';
  },
) {
  const dt = options.dt ?? 0.033;
  const targetSit = options.isSitting ? 1 : 0;
  const targetWalk = !options.isSitting && !options.airborne && speed > 0.2 ? Math.min(1, speed / 3.2) : 0;
  const targetTalk = !options.isSitting && speed <= 0.2 && options.isTalking ? 1 : 0;

  rig.curSitBlend = THREE.MathUtils.damp(rig.curSitBlend, targetSit, 10, dt);
  rig.curWalkBlend = THREE.MathUtils.damp(rig.curWalkBlend, targetWalk, 10, dt);
  rig.curTalkBlend = THREE.MathUtils.damp(rig.curTalkBlend, targetTalk, 8, dt);

  if (options.airborne) {
    rig.hips.position.y = 0.78;
    rig.leftLegPivot.rotation.x = 0.35;
    rig.rightLegPivot.rotation.x = -0.35;
    rig.leftKneePivot.rotation.x = 0.45;
    rig.rightKneePivot.rotation.x = 0.3;
    rig.leftArmPivot.rotation.x = -0.85;
    rig.rightArmPivot.rotation.x = -0.85;
    rig.leftForearmPivot.rotation.x = -0.5;
    rig.rightForearmPivot.rotation.x = -0.5;
    return;
  }

  if (options.isPhotoPose) {
    rig.hips.position.y = 0.78;
    rig.leftLegPivot.rotation.x = 0;
    rig.rightLegPivot.rotation.x = 0;
    rig.leftKneePivot.rotation.x = 0;
    rig.rightKneePivot.rotation.x = 0;
    rig.leftArmPivot.rotation.x = -1.05;
    rig.rightArmPivot.rotation.x = -1.28;
    rig.leftForearmPivot.rotation.x = -0.65;
    rig.rightForearmPivot.rotation.x = -0.85;
    rig.headGroup.rotation.y = Math.sin(phase * 0.4) * 0.14;
    return;
  }

  const sitB = rig.curSitBlend;
  const walkB = rig.curWalkBlend;
  const talkB = rig.curTalkBlend;

  const strideAmp = options.walkStyle === 'elder' ? 0.36 : options.walkStyle === 'brisk' ? 0.68 : 0.56;
  const swing = Math.sin(phase) * strideAmp * walkB;

  rig.hips.position.y = 0.78 - sitB * 0.32 + Math.abs(Math.cos(phase)) * 0.032 * walkB;
  rig.torsoGroup.rotation.x =
    (options.walkStyle === 'elder' ? 0.12 : 0.04 * walkB) - sitB * 0.06;
  rig.torsoGroup.rotation.y = Math.sin(phase) * 0.05 * walkB;

  rig.leftLegPivot.rotation.x = swing * (1 - sitB) - sitB * Math.PI * 0.48;
  rig.rightLegPivot.rotation.x = -swing * (1 - sitB) - sitB * Math.PI * 0.48;
  rig.leftKneePivot.rotation.x = Math.max(0, -Math.cos(phase) * 0.55) * walkB + sitB * Math.PI * 0.46;
  rig.rightKneePivot.rotation.x = Math.max(0, Math.cos(phase) * 0.55) * walkB + sitB * Math.PI * 0.46;

  const idleArm = Math.sin(phase * 0.45) * 0.04;
  const talkL = -0.28 + Math.sin(phase * 1.45) * 0.24;
  const talkR = -0.42 + Math.cos(phase * 1.65) * 0.28;

  rig.leftArmPivot.rotation.x =
    (-swing * 0.85) * walkB + talkL * talkB + idleArm * (1 - walkB - talkB) - sitB * 0.25;
  rig.rightArmPivot.rotation.x =
    (swing * 0.85) * walkB + talkR * talkB - idleArm * (1 - walkB - talkB) - sitB * 0.25;

  rig.leftForearmPivot.rotation.x = -0.18 * walkB - 0.62 * talkB - 0.3 * sitB - 0.12;
  rig.rightForearmPivot.rotation.x = -0.18 * walkB - 0.78 * talkB - 0.3 * sitB - 0.12;

  rig.headGroup.rotation.y =
    talkB * Math.sin(phase * 0.9) * 0.22 + (1 - walkB - talkB) * Math.sin(phase * 0.35) * 0.14;
  rig.headGroup.rotation.x = talkB * Math.sin(phase * 1.3) * 0.08;

  if (rig.dupattaMesh) {
    rig.dupattaMesh.rotation.x = 0.04 * walkB + Math.sin(phase * 1.2) * 0.03;
  }
}

export const animateStickman = animateCharacter;

export function countDistinctAppearancePresets(): number {
  const set = new Set<string>();
  const roles: NPCRole[] = [
    'shopkeeper', 'pedestrian', 'friend', 'tourist', 'vendor',
    'elder', 'student', 'family', 'office', 'child', 'autodriver',
  ];
  let seed = 101;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 200; i++) {
    const app = generateCharacterAppearance(roles[i % roles.length], rng, i, i % 2 === 0 ? 'male' : 'female');
    set.add(`${app.gender}|${app.demographic}|${app.outfit}|${app.hairStyle}|${app.facialHair}|${app.topColor}`);
  }
  return set.size;
}
