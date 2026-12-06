export type GamePhase = 'title' | 'playing' | 'paused';

export type CameraMode = 'third-person' | 'isometric';

export type TimePreset = 'morning' | 'afternoon' | 'evening' | 'night';

export type Gender = 'male' | 'female';

export type NPCLanguage = 'hi-IN' | 'te-IN';

export type ShopCategory =
  | 'bangles'
  | 'pearls'
  | 'chai'
  | 'biryani'
  | 'bakery'
  | 'clothing'
  | 'shoes'
  | 'mobile'
  | 'electronics'
  | 'grocery'
  | 'sweets'
  | 'fruit'
  | 'vegetables'
  | 'paan'
  | 'flowers'
  | 'perfume'
  | 'general'
  | 'meat';

export type InteriorType =
  | 'irani_cafe'
  | 'biryani_restaurant'
  | 'bangle_shop'
  | 'pearl_jewellery'
  | 'clothing_store'
  | 'bakery'
  | 'grocery_store'
  | 'general_store'
  | 'residential_house';

export type BuildingStyle =
  | 'historic_deccan'
  | 'old_city_house'
  | 'commercial_arcade'
  | 'modern_concrete'
  | 'corner_shop'
  | 'stone_heritage';

export type RoadType = 'arterial' | 'bazaar' | 'lane';

export interface Vec2 {
  x: number;
  z: number;
}

export interface RoadNode {
  id: string;
  x: number;
  z: number;
  isIntersection?: boolean;
}

export interface RoadSegment {
  id: string;
  from: string;
  to: string;
  name: string;
  type: RoadType;
  width: number;
  pedestrianOnly?: boolean;
  hasArcade?: boolean;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BuildingFootprint {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotation: number; // radians around Y
  wallColor: number;
  trimColor: number;
  buildingStyle: BuildingStyle;
  hasShop: boolean;
  shopCategory?: ShopCategory;
  shopName?: string;
  shopScript?: string;
  signKey?: string;
  enterable?: boolean;
  interiorType?: InteriorType;
  hasBalcony: boolean;
  hasAC: boolean;
  hasRoofTank: boolean;
  isWeathered: boolean;
  shutterOpen: boolean;
  awningColor?: number;
  blockKey: string;
}

export interface LandmarkDef {
  id: string;
  name: string;
  localName: string;
  x: number;
  z: number;
  radius: number;
  width?: number;
  depth?: number;
  interactRadius: number;
  era: string;
  summary: string;
  details: string;
  lat: number;
  lon: number;
}

export interface BenchDef {
  id: string;
  x: number;
  z: number;
  rotation: number;
  label: string;
}

export interface StallDef {
  id: string;
  x: number;
  z: number;
  rotation: number;
  kind: 'chai' | 'fruit' | 'bangles' | 'haleem' | 'paan' | 'flowers' | 'vegetables' | 'snacks';
  name: string;
  greeting: string;
}

export type NPCRole =
  | 'shopkeeper'
  | 'pedestrian'
  | 'friend'
  | 'tourist'
  | 'vendor'
  | 'elder'
  | 'student'
  | 'family'
  | 'office'
  | 'child'
  | 'autodriver';

export type CharacterDemographic =
  | 'male_young'
  | 'male_middle'
  | 'male_elder'
  | 'female_young'
  | 'female_middle'
  | 'female_elder'
  | 'child_boy'
  | 'child_girl';

export type OutfitStyle =
  | 'kurta_pyjama'
  | 'kurta_waistcoat'
  | 'sherwani_vest'
  | 'lungi_kurta'
  | 'shirt_trousers'
  | 'checked_shirt'
  | 'tshirt_jeans'
  | 'polo_shorts'
  | 'khaki_uniform'
  | 'saree'
  | 'salwar_kameez'
  | 'kurti_leggings'
  | 'churidar'
  | 'abaya_hijab'
  | 'jeans_top'
  | 'school_uniform';

export interface ActiveSpeechBubble {
  id: string;
  speaker: string;
  role: string;
  text: string;
  screenX: number;
  screenY: number;
  opacity: number;
}

export interface InteractionTarget {
  id: string;
  kind: 'landmark' | 'npc' | 'stall' | 'bench' | 'enter_building' | 'exit_building';
  title: string;
  subtitle?: string;
  prompt: string;
  description?: string;
  era?: string;
  dialogue?: string;
  speaker?: string;
  x: number;
  z: number;
  rotation?: number;
  buildingId?: string;
  interiorType?: InteriorType;
}

export interface GameSettings {
  cameraMode: CameraMode;
  showMinimap: boolean;
  soundEnabled: boolean;
  soundVolume: number; // Master volume 0..1
  ambienceVolume: number; // 0..1
  dialogueVolume: number; // 0..1
  effectsVolume: number; // 0..1
  timeOfDay: number; // 0..24 hours
  dayCycleSpeed: number; // 0 = paused, 1 = normal
  showTouchControls: boolean;
}

export interface HudSnapshot {
  locationName: string;
  timeHours: number;
  timePhaseLabel: string;
  formattedTime: string;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  isSitting: boolean;
  currentInteriorName: string | null;
  nearbyInteraction: InteractionTarget | null;
  speechBubbles: ActiveSpeechBubble[];
}
