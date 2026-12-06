import {
  assignBusinessRecordForBuilding,
  getSignKeyForBusiness,
} from './buildingCatalog';
import { aabbIntersects, isPointNearAnyRoad, pointToSegmentDistance } from './spatialMath';
import type {
  AABB,
  BenchDef,
  BuildingFootprint,
  BuildingStyle,
  InteriorType,
  LandmarkDef,
  RoadNode,
  RoadSegment,
  ShopCategory,
  StallDef,
} from './types';

// Real Hyderabad Old City Road Nodes (1000m x 1000m centered at Charminar 17.3616, 78.4747)
export const ROAD_NODES: RoadNode[] = [
  // Central Spine (North-South: Madina Circle -> Pathergatti -> Char Kaman -> Charminar -> Shalibanda)
  { id: 'charminar_c', x: 0, z: 0, isIntersection: true },
  { id: 'charminar_n', x: 0, z: -36, isIntersection: true },
  { id: 'charminar_s', x: 0, z: 36, isIntersection: true },
  { id: 'charminar_w', x: -36, z: -4, isIntersection: true },
  { id: 'charminar_e', x: 36, z: 4, isIntersection: true },

  // Char Kaman & Gulzar Houz
  { id: 'kaman_s', x: 0, z: -92, isIntersection: true },
  { id: 'gulzar_houz', x: 0, z: -165, isIntersection: true },
  { id: 'kaman_n', x: 0, z: -238, isIntersection: true },
  { id: 'kaman_w', x: -78, z: -165, isIntersection: true },
  { id: 'kaman_e', x: 78, z: -165, isIntersection: true },

  // Pathergatti -> Madina Circle -> Afzal Gunj Edge
  { id: 'pathergatti_mid', x: 10, z: -310 },
  { id: 'madina_circle', x: 55, z: -385, isIntersection: true },
  { id: 'madina_north', x: 85, z: -495 },

  // South: Shah Ali Banda Road
  { id: 'mecca_east', x: 0, z: 145, isIntersection: true },
  { id: 'mecca_se', x: 0, z: 205, isIntersection: true },
  { id: 'shalibanda_mid', x: 6, z: 345, isIntersection: true },
  { id: 'shalibanda_south', x: 12, z: 495 },

  // West: Laad Bazaar -> Motigalli -> Hussaini Alam West
  { id: 'laad_mid', x: -148, z: -18, isIntersection: true },
  { id: 'laad_end', x: -260, z: -30, isIntersection: true },
  { id: 'west_bazaar', x: -390, z: -45 },
  { id: 'west_edge', x: -495, z: -58 },

  // South-West: Nimrah Cafe -> Mecca Masjid -> Khilwat -> Chowmahalla Palace
  { id: 'nimrah_corner', x: -68, z: 34, isIntersection: true },
  { id: 'mecca_ne', x: -125, z: 62, isIntersection: true },
  { id: 'motigalli_mid', x: -205, z: 158, isIntersection: true },
  { id: 'khilwat_junc', x: -255, z: 250, isIntersection: true },
  { id: 'chowmahalla_gate', x: -295, z: 312, isIntersection: true },
  { id: 'chowmahalla_west', x: -475, z: 250 },
  { id: 'mecca_south', x: -125, z: 208 },
  { id: 'chowmahalla_se', x: -140, z: 350 },

  // East: Sardar Mahal Road -> Yakutpura
  { id: 'sardar_mid', x: 135, z: 10, isIntersection: true },
  { id: 'sardar_palace', x: 220, z: 15, isIntersection: true },
  { id: 'east_yakut', x: 375, z: 26 },
  { id: 'east_edge', x: 495, z: 35 },

  // North-West & North-East Grid Connectors (Patel Market, Hussaini Alam, Kotla Alijah)
  { id: 'patel_w', x: -245, z: -165, isIntersection: true },
  { id: 'hussaini_nw', x: -245, z: -335, isIntersection: true },
  { id: 'nw_edge', x: -485, z: -335 },
  { id: 'nw_far_w', x: -485, z: -165 },

  { id: 'kotla_e', x: 235, z: -165, isIntersection: true },
  { id: 'kotla_far', x: 485, z: -165 },
  { id: 'miralam_ne', x: 255, z: -365, isIntersection: true },
  { id: 'ne_far', x: 485, z: -350 },

  // Inner Bazaar Connectors
  { id: 'laad_to_kaman', x: -148, z: -165, isIntersection: true },
  { id: 'sardar_to_kaman', x: 135, z: -165, isIntersection: true },
  { id: 'laad_to_motigalli', x: -255, z: 65 },

  // South-East: Moghalpura Residential & Market Lanes
  { id: 'moghal_mid', x: 220, z: 175, isIntersection: true },
  { id: 'moghal_south', x: 220, z: 345, isIntersection: true },
  { id: 'moghal_edge', x: 220, z: 495 },
  { id: 'moghal_cross_w', x: 115, z: 175 },
  { id: 'moghal_cross_e', x: 385, z: 175 },
  { id: 'moghal_s_e', x: 485, z: 345 },
];

export const ROAD_SEGMENTS: RoadSegment[] = [
  // Charminar North -> Gulzar Houz -> Pathergatti -> Madina Circle
  { id: 'r_cm_kaman_s', from: 'charminar_n', to: 'kaman_s', name: 'Charminar North Approach', type: 'arterial', width: 14 },
  { id: 'r_kaman_s_gh', from: 'kaman_s', to: 'gulzar_houz', name: 'Char Kaman Plaza', type: 'arterial', width: 15 },
  { id: 'r_gh_kaman_n', from: 'gulzar_houz', to: 'kaman_n', name: 'Gulzar Houz Road', type: 'arterial', width: 15 },
  { id: 'r_pathergatti', from: 'kaman_n', to: 'pathergatti_mid', name: 'Pathergatti Road', type: 'arterial', width: 16, hasArcade: true },
  { id: 'r_pathergatti_madina', from: 'pathergatti_mid', to: 'madina_circle', name: 'Pathergatti Boulevard', type: 'arterial', width: 16, hasArcade: true },
  { id: 'r_madina_n', from: 'madina_circle', to: 'madina_north', name: 'Madina – Afzal Gunj Road', type: 'arterial', width: 16 },

  // South: Shah Ali Banda Road
  { id: 'r_cm_s1', from: 'charminar_s', to: 'mecca_east', name: 'Mecca Masjid Road', type: 'arterial', width: 14 },
  { id: 'r_cm_s2', from: 'mecca_east', to: 'mecca_se', name: 'Shah Ali Banda Road', type: 'arterial', width: 14 },
  { id: 'r_cm_s3', from: 'mecca_se', to: 'shalibanda_mid', name: 'Shah Ali Banda Road', type: 'arterial', width: 14 },
  { id: 'r_cm_s4', from: 'shalibanda_mid', to: 'shalibanda_south', name: 'Shalibanda Main Road', type: 'arterial', width: 14 },

  // West: Laad Bazaar (pedestrianized main bangle market!)
  { id: 'r_laad_1', from: 'charminar_w', to: 'laad_mid', name: 'Laad Bazaar', type: 'bazaar', width: 11, pedestrianOnly: true },
  { id: 'r_laad_2', from: 'laad_mid', to: 'laad_end', name: 'Laad Bazaar', type: 'bazaar', width: 11, pedestrianOnly: true },
  { id: 'r_laad_3', from: 'laad_end', to: 'west_bazaar', name: 'Choodi Bazaar West', type: 'bazaar', width: 10 },
  { id: 'r_laad_4', from: 'west_bazaar', to: 'west_edge', name: 'Hussaini Alam Road', type: 'arterial', width: 12 },

  // East: Sardar Mahal Road
  { id: 'r_sardar_1', from: 'charminar_e', to: 'sardar_mid', name: 'Sardar Mahal Road', type: 'arterial', width: 13 },
  { id: 'r_sardar_2', from: 'sardar_mid', to: 'sardar_palace', name: 'Sardar Mahal Road', type: 'arterial', width: 13 },
  { id: 'r_sardar_3', from: 'sardar_palace', to: 'east_yakut', name: 'Sardar Mahal – Yakutpura Rd', type: 'arterial', width: 13 },
  { id: 'r_sardar_4', from: 'east_yakut', to: 'east_edge', name: 'Yakutpura Main Road', type: 'arterial', width: 13 },

  // Char Kaman East-West Axis
  { id: 'r_ck_w1', from: 'gulzar_houz', to: 'kaman_w', name: 'Sher-e-Batil Kaman Road', type: 'bazaar', width: 12 },
  { id: 'r_ck_w2', from: 'kaman_w', to: 'laad_to_kaman', name: 'Patel Market Lane', type: 'bazaar', width: 10 },
  { id: 'r_ck_w3', from: 'laad_to_kaman', to: 'patel_w', name: 'Panch Mohalla Road', type: 'bazaar', width: 11 },
  { id: 'r_ck_w4', from: 'patel_w', to: 'nw_far_w', name: 'Hussaini Alam Cross Rd', type: 'lane', width: 10 },

  { id: 'r_ck_e1', from: 'gulzar_houz', to: 'kaman_e', name: 'Kali Kaman Road', type: 'bazaar', width: 12 },
  { id: 'r_ck_e2', from: 'kaman_e', to: 'sardar_to_kaman', name: 'Kali Kaman East', type: 'bazaar', width: 11 },
  { id: 'r_ck_e3', from: 'sardar_to_kaman', to: 'kotla_e', name: 'Kotla Alijah Road', type: 'arterial', width: 12 },
  { id: 'r_ck_e4', from: 'kotla_e', to: 'kotla_far', name: 'Mir Alam Mandi Road', type: 'arterial', width: 12 },

  // SW: Nimrah Cafe -> Mecca Masjid -> Motigalli -> Chowmahalla
  { id: 'r_sw_1', from: 'charminar_s', to: 'nimrah_corner', name: 'Nimrah Cafe Plaza', type: 'bazaar', width: 11, pedestrianOnly: true },
  { id: 'r_sw_2', from: 'charminar_w', to: 'nimrah_corner', name: 'Charminar West Walk', type: 'bazaar', width: 10, pedestrianOnly: true },
  { id: 'r_sw_3', from: 'nimrah_corner', to: 'mecca_ne', name: 'Mecca Masjid Lane', type: 'bazaar', width: 11 },
  { id: 'r_sw_4', from: 'mecca_ne', to: 'motigalli_mid', name: 'Motigalli Road', type: 'bazaar', width: 11 },
  { id: 'r_sw_5', from: 'motigalli_mid', to: 'khilwat_junc', name: 'Khilwat Road', type: 'arterial', width: 12 },
  { id: 'r_sw_6', from: 'khilwat_junc', to: 'chowmahalla_gate', name: 'Chowmahalla Palace Approach', type: 'bazaar', width: 12 },

  // Mecca Masjid South & Khilwat links
  { id: 'r_mecca_s1', from: 'mecca_se', to: 'mecca_south', name: 'Mecca Masjid South Lane', type: 'lane', width: 9 },
  { id: 'r_mecca_s2', from: 'mecca_south', to: 'khilwat_junc', name: 'Khilwat Link Road', type: 'lane', width: 10 },
  { id: 'r_khilwat_w', from: 'khilwat_junc', to: 'chowmahalla_west', name: 'Khilwat West Road', type: 'arterial', width: 11 },
  { id: 'r_chow_se1', from: 'shalibanda_mid', to: 'chowmahalla_se', name: 'Shalibanda – Khilwat Lane', type: 'lane', width: 9 },
  { id: 'r_chow_se2', from: 'chowmahalla_se', to: 'chowmahalla_gate', name: 'Chowmahalla East Lane', type: 'lane', width: 9 },

  // Inner Bazaar Connectors
  { id: 'r_conn_laad_ck', from: 'laad_mid', to: 'laad_to_kaman', name: 'Chelapura Bazaar Lane', type: 'lane', width: 8 },
  { id: 'r_conn_sardar_ck', from: 'sardar_mid', to: 'sardar_to_kaman', name: 'Machli Kaman Side Lane', type: 'lane', width: 8 },
  { id: 'r_conn_laad_moti', from: 'laad_end', to: 'laad_to_motigalli', name: 'Motigalli Cross Lane', type: 'lane', width: 8 },
  { id: 'r_conn_moti_2', from: 'laad_to_motigalli', to: 'motigalli_mid', name: 'Motigalli Bazaar', type: 'lane', width: 8 },

  // North Grid
  { id: 'r_nw_ns', from: 'patel_w', to: 'hussaini_nw', name: 'Panch Mohalla – Madina Lane', type: 'lane', width: 10 },
  { id: 'r_nw_ew1', from: 'nw_edge', to: 'hussaini_nw', name: 'Madina West Road', type: 'arterial', width: 12 },
  { id: 'r_nw_ew2', from: 'hussaini_nw', to: 'madina_circle', name: 'Madina Market Road', type: 'arterial', width: 13 },
  { id: 'r_ne_ns', from: 'kotla_e', to: 'miralam_ne', name: 'Mir Alam Mandi Lane', type: 'lane', width: 10 },
  { id: 'r_ne_ew1', from: 'madina_circle', to: 'miralam_ne', name: 'Madina – Mir Alam Road', type: 'arterial', width: 13 },
  { id: 'r_ne_ew2', from: 'miralam_ne', to: 'ne_far', name: 'Chaderghat Link Road', type: 'arterial', width: 13 },

  // South-East Moghalpura Grid
  { id: 'r_mog_ns1', from: 'sardar_palace', to: 'moghal_mid', name: 'Moghalpura Main Lane', type: 'lane', width: 10 },
  { id: 'r_mog_ns2', from: 'moghal_mid', to: 'moghal_south', name: 'Moghalpura Road', type: 'lane', width: 10 },
  { id: 'r_mog_ns3', from: 'moghal_south', to: 'moghal_edge', name: 'Moghalpura South Road', type: 'lane', width: 10 },
  { id: 'r_mog_ew1', from: 'mecca_se', to: 'moghal_cross_w', name: 'Volta Hotel Lane', type: 'lane', width: 8 },
  { id: 'r_mog_ew2', from: 'moghal_cross_w', to: 'moghal_mid', name: 'Moghalpura Cross Lane', type: 'lane', width: 8 },
  { id: 'r_mog_ew3', from: 'moghal_mid', to: 'moghal_cross_e', name: 'Bibi Bazar Lane', type: 'lane', width: 9 },
  { id: 'r_mog_s1', from: 'shalibanda_mid', to: 'moghal_south', name: 'Shalibanda – Moghalpura Rd', type: 'lane', width: 10 },
  { id: 'r_mog_s2', from: 'moghal_south', to: 'moghal_s_e', name: 'Lal Darwaza Link Road', type: 'lane', width: 10 },
];

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'charminar',
    name: 'Charminar',
    localName: 'چار مینار · चारमीनार · చార్మినార్',
    x: 0,
    z: 0,
    radius: 20,
    interactRadius: 27,
    era: '1591 CE · Qutb Shahi',
    summary: 'The iconic four-minaret monument at the exact geographical heart of Hyderabad.',
    details:
      'Built in 1591 by Sultan Muhammad Quli Qutb Shah to mark the founding of Hyderabad. Four grand arches face the cardinal streets, crowned by 48.7-metre minarets, stucco floral balustrades, and an upper mosque.',
    lat: 17.3616,
    lon: 78.4747,
  },
  {
    id: 'nimrah_cafe',
    name: 'Nimrah Cafe & Bakery',
    localName: 'نمرہ کیفے · निमराह कैफ़े · నిమ్రా కేఫ్',
    x: -72,
    z: 40,
    radius: 10,
    interactRadius: 15,
    era: 'Est. 1993 · Old City Landmark',
    summary: 'Legendary Irani chai and freshly baked Osmania biscuits right beside Charminar.',
    details:
      'From dawn till midnight, locals, students, and travellers gather around marble-topped tables for simmering Irani chai, crisp salted-sweet Osmania biscuits, tie biscuits, and warm Old City conversation.',
    lat: 17.3613,
    lon: 78.474,
  },
  {
    id: 'mecca_masjid',
    name: 'Mecca Masjid',
    localName: 'مکہ مسجد · मक्का मस्जिद · మక్కా మసీదు',
    x: -125,
    z: 132,
    radius: 56,
    width: 96,
    depth: 82,
    interactRadius: 58,
    era: '1617–1694 CE · Qutb Shahi / Mughal',
    summary: 'One of India’s oldest and largest mosques, famed for its vast granite courtyard and serene pigeon-filled hauz.',
    details:
      'Commissioned by Muhammad Qutb Shah and completed under Aurangzeb, Mecca Masjid features bricks shaped from soil brought from Mecca, towering monolithic granite arches, and a tranquil stone ablution pool.',
    lat: 17.3604,
    lon: 78.4735,
  },
  {
    id: 'laad_bazaar',
    name: 'Laad Bazaar',
    localName: 'لاڈ بازار · लाड़ बाज़ार · లాడ్ బజార్',
    x: -148,
    z: -18,
    radius: 10,
    interactRadius: 20,
    era: '16th Century · Choodi Bazaar',
    summary: 'Hyderabad’s bustling historic lane of colourful lac bangles, pearls, attar, and bridal finery.',
    details:
      'Stretching west from Charminar, Laad Bazaar has echoed with bangle sellers’ calls for over four centuries. Craftsmen embed sparkling stones into heated lac resin along narrow shopfronts draped in vibrant fabrics.',
    lat: 17.3618,
    lon: 78.4733,
  },
  {
    id: 'gulzar_houz',
    name: 'Gulzar Houz',
    localName: 'گلزار حوض · गुलज़ार हौज़ · గుల్జార్ హౌజ్',
    x: 0,
    z: -165,
    radius: 13,
    interactRadius: 19,
    era: '16th Century · Historic Cistern',
    summary: 'The historic octagonal fountain plaza framed by the four arches of Char Kaman.',
    details:
      'Originally built as an octagonal water reservoir to refresh travellers and royal processions entering the walled city, Gulzar Houz remains a bustling roundabout lined with pearl and spice merchants.',
    lat: 17.3631,
    lon: 78.4747,
  },
  {
    id: 'char_kaman',
    name: 'Char Kaman',
    localName: 'چار کمان · चार कमान · చార్ కమాన్',
    x: 0,
    z: -92,
    radius: 11,
    interactRadius: 18,
    era: '1592 CE · Four Ceremonial Arches',
    summary: 'Four majestic Qutb Shahi arches—Charminar Kaman, Machli Kaman, Kali Kaman, and Sher-e-Batil Kaman.',
    details:
      'Erected shortly after Charminar in 1592, the four arches stand at the four cardinal approaches around Gulzar Houz, once serving as ceremonial gateways to the royal Qutb Shahi quarters.',
    lat: 17.3624,
    lon: 78.4747,
  },
  {
    id: 'pathergatti',
    name: 'Pathergatti',
    localName: 'پتھر گٹی · पत्थरगट्टी · పత్తర్ గట్టి',
    x: 8,
    z: -295,
    radius: 12,
    interactRadius: 20,
    era: 'Early 20th Century · Nizam Era',
    summary: 'Stone-arcaded commercial boulevard famous for pearl houses, silk stores, and heritage facades.',
    details:
      'Constructed with symmetrical granite arches and continuous shaded colonnades during the reign of the Nizams, Pathergatti connects Machli Kaman to Madina Circle as the Old City’s grand shopping spine.',
    lat: 17.3643,
    lon: 78.4748,
  },
  {
    id: 'madina_circle',
    name: 'Madina Circle',
    localName: 'مدینہ سرکل · मदीना सर्कल · మదీనా సర్కిల్',
    x: 55,
    z: -385,
    radius: 18,
    interactRadius: 24,
    era: 'Historic Junction · North Old City',
    summary: 'A vibrant five-way junction humming with autos, buses, biryani houses, and spice markets.',
    details:
      'Anchored by the iconic Madina Mansion built by the Nizam’s trust, Madina Circle marks the bustling northern gateway of the Old City where buses, cycles, and autos converge.',
    lat: 17.3651,
    lon: 78.4752,
  },
  {
    id: 'chowmahalla_palace',
    name: 'Chowmahalla Palace',
    localName: 'چومحلہ پیلس · चौमहल्ला पैलेस · చౌమహల్లా ప్యాలెస్',
    x: -295,
    z: 385,
    radius: 70,
    width: 125,
    depth: 105,
    interactRadius: 72,
    era: '1750–1869 CE · Asaf Jahi Nizams',
    summary: 'The grand official residence of the Nizams of Hyderabad, crowned by the Khilwat clock tower.',
    details:
      'Meaning "Four Palaces", Chowmahalla blends Mughal, Persian, and European neoclassical arches around tranquil fountain courtyards and the grand Khilwat Mubarak Durbar Hall.',
    lat: 17.3581,
    lon: 78.4719,
  },
  {
    id: 'sardar_mahal',
    name: 'Sardar Mahal',
    localName: 'سردار محل · सरदार महल · సర్దార్ మహల్',
    x: 220,
    z: 46,
    radius: 22,
    width: 34,
    depth: 26,
    interactRadius: 26,
    era: '1900 CE · Nizam Heritage',
    summary: 'An ornate Indo-European heritage mansion built by Nizam Mahbub Ali Khan east of Charminar.',
    details:
      'Constructed in 1900 in classical European style along Sardar Mahal Road, its stately colonnaded facade stands in vivid contrast to the bustling lanes stretching toward Yakutpura.',
    lat: 17.3612,
    lon: 78.4768,
  },
];

export const BENCHES: BenchDef[] = [
  { id: 'bench_cm_ne', x: 24, z: -24, rotation: -Math.PI * 0.75, label: 'Charminar Plaza Bench' },
  { id: 'bench_cm_se', x: 24, z: 24, rotation: Math.PI * 0.75, label: 'Charminar Courtyard Bench' },
  { id: 'bench_cm_nw', x: -24, z: -24, rotation: -Math.PI * 0.25, label: 'Charminar West Bench' },
  { id: 'bench_nimrah', x: -60, z: 46, rotation: -Math.PI * 0.5, label: 'Nimrah Chai Bench' },
  { id: 'bench_gh_1', x: 16, z: -152, rotation: -Math.PI * 0.75, label: 'Gulzar Houz Fountain Bench' },
  { id: 'bench_gh_2', x: -16, z: -178, rotation: Math.PI * 0.25, label: 'Gulzar Houz Shade Bench' },
  { id: 'bench_mecca', x: -68, z: 120, rotation: Math.PI * 0.5, label: 'Mecca Masjid Courtyard Bench' },
  { id: 'bench_chow', x: -295, z: 325, rotation: 0, label: 'Chowmahalla Garden Bench' },
];

export const STALLS: StallDef[] = [
  {
    id: 'stall_nimrah_tea',
    x: -64,
    z: 30,
    rotation: 0.3,
    kind: 'chai',
    name: 'Nimrah Chai Counter',
    greeting: 'Garam Irani chai aur Osmania biscuit lo miyaan! Ekdum kadak bani hai aaj!',
  },
  {
    id: 'stall_laad_bangles_1',
    x: -88,
    z: -8,
    rotation: 0,
    kind: 'bangles',
    name: 'Raju Lac Bangles Cart',
    greeting: 'Aao baaji! Laal, hara, sunehra—haath bhar ke lac ki choodiyaan dekho!',
  },
  {
    id: 'stall_laad_bangles_2',
    x: -182,
    z: -16,
    rotation: 0.1,
    kind: 'bangles',
    name: 'Nizami Choodi Stall',
    greeting: 'Asli stone-work bangle hai ji, seedha karkhane se laaye hain!',
  },
  {
    id: 'stall_cm_fruit',
    x: 28,
    z: 10,
    rotation: -Math.PI * 0.5,
    kind: 'fruit',
    name: 'Charminar Fruit Cart',
    greeting: 'Meetha amrood, anar aur taaza aam! Khaake dekho miyaan!',
  },
  {
    id: 'stall_gh_paan',
    x: 18,
    z: -145,
    rotation: -Math.PI * 0.5,
    kind: 'paan',
    name: 'Gulzar Shahi Paan',
    greeting: 'Meetha paan khilau kya miyaan? Gulkand aur saunf ekdum shahi hai!',
  },
  {
    id: 'stall_shalibanda_haleem',
    x: 14,
    z: 185,
    rotation: -Math.PI * 0.5,
    kind: 'haleem',
    name: 'Shahi Haleem & Kebab',
    greeting: 'Asli ghee ka Hyderabadi haleem aur sheekh kebab garam garam taiyar hai!',
  },
  {
    id: 'stall_madina_chai',
    x: 34,
    z: -372,
    rotation: 0.6,
    kind: 'chai',
    name: 'Madina Chai Corner',
    greeting: 'Madina Circle ki sabse tez chai! Ek cup peeke safar aasaan karo!',
  },
  {
    id: 'stall_cm_flowers',
    x: -30,
    z: 16,
    rotation: 0.8,
    kind: 'flowers',
    name: 'Charminar Phool Bazaar',
    greeting: 'Taaza genda, mogra aur gulab ke haar hain ji! Ekdum mehek rahe hain!',
  },
  {
    id: 'stall_mecca_snacks',
    x: -76,
    z: 78,
    rotation: -0.4,
    kind: 'snacks',
    name: 'Irani Samosa & Lukhmi Cart',
    greeting: 'Garam garam keema lukhmi aur pyaaz samosa! Chutney ke saath khao miyaan!',
  },
  {
    id: 'stall_patel_veg',
    x: -135,
    z: -158,
    rotation: 0,
    kind: 'vegetables',
    name: 'Patel Market Subzi Cart',
    greeting: 'Taaza tamatar, mirchi aur kothmir lelo baaji! Subah ki sabzi aayi!',
  },
  {
    id: 'stall_sardar_fruit',
    x: 112,
    z: 18,
    rotation: Math.PI,
    kind: 'fruit',
    name: 'Sardar Mahal Mango & Guava',
    greeting: 'Banganapalli aam aur laal amrood! Ek piece chakh ke dekho bhai!',
  },
  {
    id: 'stall_cm_snacks',
    x: 26,
    z: -16,
    rotation: -Math.PI * 0.65,
    kind: 'snacks',
    name: 'Charminar Mirchi & Samosa Cart',
    greeting: 'Garam mirchi bhajji aur pyaaz samosa lo miyaan!',
  },
  {
    id: 'stall_laad_paan',
    x: -118,
    z: -24,
    rotation: 0.2,
    kind: 'paan',
    name: 'Laad Bazaar Shahi Paan',
    greeting: 'Aao bhai, meetha paan aur gulkand leke jao!',
  },
  {
    id: 'stall_char_kaman_chai',
    x: -16,
    z: -102,
    rotation: 0.4,
    kind: 'chai',
    name: 'Char Kaman Chai & Bun',
    greeting: 'Kadak Irani chai aur bun maska ready hai bhai!',
  },
  {
    id: 'stall_pathergatti_bangles',
    x: -2,
    z: -270,
    rotation: 1.4,
    kind: 'bangles',
    name: 'Pathergatti Kangan Cart',
    greeting: 'Randi amma, manchi lac bangles unnayi choodandi!',
  },
  {
    id: 'stall_shalibanda_fruit',
    x: -12,
    z: 95,
    rotation: 1.5,
    kind: 'fruit',
    name: 'Shalibanda Watermelon & Anar',
    greeting: 'Taaza tarbooz aur meetha anar lo anna!',
  },
];

export const ROAD_NODES_BY_ID = new Map<string, RoadNode>(ROAD_NODES.map((n) => [n.id, n]));

// Deterministic PRNG so the 1km x 1km city is identical and reproducible every load
function createRng(seed = 1591) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const DECCAN_WALL_COLORS = [
  0xe7dcc8, // warm lime plaster
  0xdac7aa, // heritage sandstone
  0xcfb89a, // ochre buff
  0xe2d4c2, // pale ivory
  0xd5b391, // terracotta cream
  0xc9d3cc, // muted mint-wash Old City house
  0xdcc7b9, // faded rosewash
  0xc8c0b4, // weathered granite grey
  0xd9c2a3, // warm limestone
  0xbfc8d1, // urban concrete wash
];

const TRIM_COLORS = [0x8c5a3c, 0x5c4332, 0x2d4f43, 0x6b2d2d, 0x3b4d63, 0x7c6244];
const AWNING_COLORS = [0xb91c1c, 0x15803d, 0x1d4ed8, 0xd97706, 0x7e22ce, 0x0f766e];

function pickCategoryForZone(x: number, z: number, rng: () => number): ShopCategory {
  if (x < -38 && x > -280 && Math.abs(z + 20) < 48) {
    const r = rng();
    if (r < 0.44) return 'bangles';
    if (r < 0.64) return 'clothing';
    if (r < 0.78) return 'shoes';
    if (r < 0.9) return 'perfume';
    return 'pearls';
  }
  if (Math.abs(x) < 60 && z < -80 && z > -360) {
    const r = rng();
    if (r < 0.28) return 'pearls';
    if (r < 0.48) return 'clothing';
    if (r < 0.62) return 'mobile';
    if (r < 0.74) return 'shoes';
    if (r < 0.86) return 'sweets';
    return 'chai';
  }
  if (z < -340 || z > 150) {
    const r = rng();
    if (r < 0.18) return 'biryani';
    if (r < 0.32) return 'chai';
    if (r < 0.44) return 'bakery';
    if (r < 0.56) return 'electronics';
    if (r < 0.68) return 'grocery';
    if (r < 0.8) return 'vegetables';
    if (r < 0.9) return 'meat';
    return 'sweets';
  }
  const all: ShopCategory[] = [
    'pearls',
    'bangles',
    'chai',
    'biryani',
    'bakery',
    'clothing',
    'shoes',
    'mobile',
    'electronics',
    'grocery',
    'sweets',
    'fruit',
    'vegetables',
    'flowers',
    'paan',
    'general',
  ];
  return all[Math.floor(rng() * all.length)];
}

function pickBuildingStyle(
  x: number,
  z: number,
  height: number,
  hasShop: boolean,
  rng: () => number,
): BuildingStyle {
  if (Math.abs(x) < 48 && z < -190 && z > -360) return 'commercial_arcade';
  if (Math.hypot(x, z) < 175 && hasShop) {
    const r = rng();
    if (r < 0.45) return 'historic_deccan';
    if (r < 0.72) return 'stone_heritage';
    return 'corner_shop';
  }
  if (!hasShop) {
    return rng() < 0.68 ? 'old_city_house' : 'stone_heritage';
  }
  const styles: BuildingStyle[] = [
    'historic_deccan',
    'commercial_arcade',
    'modern_concrete',
    'corner_shop',
    'stone_heritage',
  ];
  if (height > 11 && rng() < 0.5) return 'modern_concrete';
  return styles[Math.floor(rng() * styles.length)];
}

export interface CityLayout {
  buildings: BuildingFootprint[];
  buildingAABBs: AABB[];
  trees: { x: number; z: number; scale: number }[];
  streetLights: { x: number; z: number; yaw: number }[];
  parkedBikes: { x: number; z: number; yaw: number; color: number }[];
}

export function generateOldCityLayout(): CityLayout {
  const rng = createRng(1591);
  const buildings: BuildingFootprint[] = [];
  const buildingAABBs: AABB[] = [];
  const trees: { x: number; z: number; scale: number }[] = [];
  const streetLights: { x: number; z: number; yaw: number }[] = [];
  const parkedBikes: { x: number; z: number; yaw: number; color: number }[] = [];

  const categorySeq = new Map<ShopCategory, number>();
  let enterableCount = 0;
  let residentialEnterableCount = 0;
  const seenEnterableTypes = new Set<InteriorType>();

  const isBlockedByLandmarkOrPlaza = (cx: number, cz: number, hw: number, hd: number): boolean => {
    if (Math.hypot(cx, cz) < 38 + Math.max(hw, hd)) return true;
    if (Math.hypot(cx, cz + 165) < 25 + Math.max(hw, hd)) return true;
    if (Math.hypot(cx - 55, cz + 385) < 26 + Math.max(hw, hd)) return true;
    if (Math.hypot(cx + 72, cz - 40) < 16 + Math.max(hw, hd)) return true;

    for (const lm of LANDMARKS) {
      if (lm.width && lm.depth) {
        if (
          Math.abs(cx - lm.x) < lm.width * 0.5 + hw + 4 &&
          Math.abs(cz - lm.z) < lm.depth * 0.5 + hd + 4
        ) {
          return true;
        }
      } else {
        if (Math.hypot(cx - lm.x, cz - lm.z) < lm.radius + Math.max(hw, hd) + 3) {
          return true;
        }
      }
    }
    return false;
  };

  const canPlaceBox = (cx: number, cz: number, w: number, d: number, roadClearance = 2.8): boolean => {
    const hw = w * 0.5;
    const hd = d * 0.5;
    if (Math.abs(cx) + hw > 492 || Math.abs(cz) + hd > 492) return false;
    if (isBlockedByLandmarkOrPlaza(cx, cz, hw, hd)) return false;

    const testPts: [number, number][] = [
      [cx, cz],
      [cx - hw, cz - hd],
      [cx + hw, cz - hd],
      [cx - hw, cz + hd],
      [cx + hw, cz + hd],
    ];
    for (const [px, pz] of testPts) {
      if (isPointNearAnyRoad(px, pz, ROAD_NODES_BY_ID, ROAD_SEGMENTS, roadClearance)) {
        return false;
      }
    }

    const box: AABB = { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd };
    for (const existing of buildingAABBs) {
      if (aabbIntersects(box, existing, 0.55)) return false;
    }
    return true;
  };

  const tryAddBuilding = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    h: number,
    rotation: number,
    hasShop: boolean,
    blockKey: string,
    forceCategory?: ShopCategory,
    forceEnterable?: boolean,
  ) => {
    const cos = Math.abs(Math.cos(rotation));
    const sin = Math.abs(Math.sin(rotation));
    const effW = w * cos + d * sin;
    const effD = w * sin + d * cos;
    if (!canPlaceBox(cx, cz, effW, effD, 2.7)) return false;

    const id = `bld_${buildings.length}`;
    const distFromCenter = Math.hypot(cx, cz);
    const category = hasShop ? (forceCategory ?? pickCategoryForZone(cx, cz, rng)) : undefined;
    const wallColor = DECCAN_WALL_COLORS[Math.floor(rng() * DECCAN_WALL_COLORS.length)];
    const trimColor = TRIM_COLORS[Math.floor(rng() * TRIM_COLORS.length)];
    const awningColor = AWNING_COLORS[Math.floor(rng() * AWNING_COLORS.length)];
    const buildingStyle = pickBuildingStyle(cx, cz, h, hasShop, rng);

    let shopName: string | undefined;
    let shopScript: string | undefined;
    let signKey: string | undefined;
    let interiorType: InteriorType | undefined;
    let enterable = false;

    if (hasShop && category) {
      const seq = categorySeq.get(category) ?? 0;
      categorySeq.set(category, seq + 1);

      const candidateRecord = assignBusinessRecordForBuilding(id, category, seq, false);
      const needsType = !seenEnterableTypes.has(candidateRecord.interiorType);
      enterable =
        Boolean(forceEnterable) ||
        (distFromCenter < 280 &&
          enterableCount < 22 &&
          (needsType || (seq % 5 === 0 && w >= 8.5)));

      const record = assignBusinessRecordForBuilding(id, category, seq, enterable);
      shopName = record.businessName;
      shopScript = record.signboardLocal;
      signKey = getSignKeyForBusiness(category, seq);
      interiorType = record.interiorType;

      if (enterable) {
        enterableCount++;
        seenEnterableTypes.add(interiorType);
      }
    } else if (!hasShop && distFromCenter < 220 && residentialEnterableCount < 4 && blockKey !== 'interior_block') {
      enterable = true;
      interiorType = 'residential_house';
      shopName = `Old City Deccan House ${residentialEnterableCount + 1}`;
      residentialEnterableCount++;
    }

    buildings.push({
      id,
      x: cx,
      z: cz,
      width: w,
      depth: d,
      height: h,
      rotation,
      wallColor,
      trimColor,
      buildingStyle,
      hasShop,
      shopCategory: category,
      shopName,
      shopScript,
      signKey,
      enterable,
      interiorType,
      hasBalcony: h > 7 && rng() > 0.25,
      hasAC: rng() > 0.4,
      hasRoofTank: rng() > 0.32,
      isWeathered: rng() > 0.32,
      shutterOpen: enterable ? true : rng() > 0.14,
      awningColor: hasShop ? awningColor : undefined,
      blockKey,
    });
    buildingAABBs.push({
      minX: cx - effW * 0.5,
      maxX: cx + effW * 0.5,
      minZ: cz - effD * 0.5,
      maxZ: cz + effD * 0.5,
    });
    return true;
  };

  // Pass 1: Line every street edge densely with authentic Old City shops & varied facades!
  for (const seg of ROAD_SEGMENTS) {
    const a = ROAD_NODES_BY_ID.get(seg.from);
    const b = ROAD_NODES_BY_ID.get(seg.to);
    if (!a || !b) continue;

    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 12) continue;

    const ux = dx / len;
    const uz = dz / len;
    const nx = -uz;
    const nz = ux;
    const roadYaw = Math.atan2(ux, uz);

    const step = seg.type === 'bazaar' ? 10.2 : 12.2;
    for (let dist = 9; dist < len - 9; dist += step) {
      const px = a.x + ux * dist;
      const pz = a.z + uz * dist;

      // Streetlights every ~24m on arterial/bazaar roads
      if (Math.floor(dist / step) % 2 === 0 && Math.hypot(px, pz) > 36) {
        const lightOffset = seg.width * 0.5 + 1.1;
        const side = Math.floor(dist / step) % 4 === 0 ? 1 : -1;
        const lx = px + nx * lightOffset * side;
        const lz = pz + nz * lightOffset * side;
        if (Math.hypot(lx, lz) < 490) {
          streetLights.push({
            x: lx,
            z: lz,
            yaw: Math.atan2(-nx * side, -nz * side),
          });
        }
      }

      for (const side of [-1, 1]) {
        const bWidth = seg.type === 'bazaar' ? 8.2 + rng() * 3.0 : 9.2 + rng() * 4.5;
        const bDepth = 9.0 + rng() * 5.2;
        const offset = seg.width * 0.5 + 3.0 + bDepth * 0.5;
        const bx = px + nx * offset * side;
        const bz = pz + nz * offset * side;

        const isNearCore = Math.hypot(bx, bz) < 270;
        const stories = isNearCore ? 2 + Math.floor(rng() * 2) : 1 + Math.floor(rng() * 3);
        const bHeight = stories * 3.8 + 1.4;
        const hasShop = seg.type !== 'lane' || rng() < 0.72;
        const faceYaw = Math.atan2(-nx * side, -nz * side);

        // Guarantee key accessible shops right near Charminar South Approach spawn (Shah Ali Banda)
        let forceCat: ShopCategory | undefined;
        let forceEnter = false;
        if (seg.id === 'r_cm_s1' && dist < 35) {
          if (side === 1) {
            forceCat = 'chai';
            forceEnter = true;
          } else {
            forceCat = 'biryani';
            forceEnter = true;
          }
        } else if (seg.id === 'r_laad_1' && dist < 35) {
          forceCat = side === 1 ? 'bangles' : 'clothing';
          forceEnter = true;
        }

        const placed = tryAddBuilding(
          bx,
          bz,
          bWidth,
          bDepth,
          bHeight,
          faceYaw,
          hasShop,
          seg.id,
          forceCat,
          forceEnter,
        );

        // Frequently park motorcycles & scooters along market curbs
        if (placed && rng() < 0.38 && !seg.pedestrianOnly) {
          const curbX = px + nx * (seg.width * 0.5 + 1.15) * side + ux * (rng() - 0.5) * 3.4;
          const curbZ = pz + nz * (seg.width * 0.5 + 1.15) * side + uz * (rng() - 0.5) * 3.4;
          if (!isBlockedByLandmarkOrPlaza(curbX, curbZ, 1.4, 1.4)) {
            parkedBikes.push({
              x: curbX,
              z: curbZ,
              yaw: roadYaw + (rng() - 0.5) * 0.45,
              color: rng() < 0.45 ? 0x1e293b : rng() < 0.5 ? 0x991b1b : 0x1d4ed8,
            });
          }
        }
      }
    }
  }

  // Pass 2: Dense inner-block residential & courtyard buildings + shade trees
  for (let gx = -460; gx <= 460; gx += 20) {
    for (let gz = -460; gz <= 460; gz += 20) {
      const jx = gx + (rng() - 0.5) * 7;
      const jz = gz + (rng() - 0.5) * 7;

      if (rng() < 0.16) {
        if (
          !isPointNearAnyRoad(jx, jz, ROAD_NODES_BY_ID, ROAD_SEGMENTS, 2.2) &&
          !isBlockedByLandmarkOrPlaza(jx, jz, 2.5, 2.5)
        ) {
          let hitsBuilding = false;
          const treeBox: AABB = { minX: jx - 2.2, maxX: jx + 2.2, minZ: jz - 2.2, maxZ: jz + 2.2 };
          for (const b of buildingAABBs) {
            if (aabbIntersects(treeBox, b, 0.5)) {
              hitsBuilding = true;
              break;
            }
          }
          if (!hitsBuilding) {
            trees.push({ x: jx, z: jz, scale: 0.8 + rng() * 0.55 });
          }
        }
        continue;
      }

      const w = 10.5 + rng() * 7.5;
      const d = 10.5 + rng() * 7.5;
      const stories = 1 + Math.floor(rng() * 3);
      const h = stories * 3.6 + 1.2;
      const rot = (Math.floor(rng() * 4) * Math.PI) / 2;
      tryAddBuilding(jx, jz, w, d, h, rot, false, 'interior_block');
    }
  }

  return { buildings, buildingAABBs, trees, streetLights, parkedBikes };
}

export function getNeighborhoodAt(x: number, z: number): string {
  // Check landmark proximity first
  if (Math.hypot(x, z) < 42) return 'Charminar Plaza';
  if (Math.hypot(x + 72, z - 40) < 26) return 'Nimrah Cafe · Charminar';
  if (Math.hypot(x + 125, z - 132) < 68) return 'Mecca Masjid';
  if (Math.hypot(x, z + 165) < 32) return 'Gulzar Houz · Char Kaman';
  if (Math.hypot(x, z + 92) < 24) return 'Char Kaman';
  if (Math.hypot(x - 55, z + 385) < 42) return 'Madina Circle';
  if (Math.hypot(x + 295, z - 385) < 88) return 'Chowmahalla Palace';
  if (Math.hypot(x - 220, z - 46) < 42) return 'Sardar Mahal';

  // Bazaar / street corridors
  if (x < -36 && x > -275 && Math.abs(z + 18) < 36) return 'Laad Bazaar (Choodi Bazaar)';
  if (Math.abs(x - 8) < 40 && z < -220 && z > -355) return 'Pathergatti';
  if (Math.abs(x) < 45 && z > 42) return 'Shah Ali Banda Road';
  if (x > 40 && Math.abs(z - 15) < 45) return 'Sardar Mahal Road';
  if (x < -120 && z > 80 && z < 310) return 'Motigalli · Khilwat';

  // Quadrant neighborhoods
  if (x < -100 && z < -120) return 'Hussaini Alam · Patel Market';
  if (x > 80 && z < -120) return 'Kotla Alijah · Mir Alam Mandi';
  if (x > 80 && z > 60) return 'Moghalpura';
  if (x < -100 && z > 240) return 'Khilwat · Chowmahalla';
  return 'Old City · Hyderabad';
}

export function findNearestRoadPoint(
  x: number,
  z: number,
): { segment: RoadSegment; dist: number; closestX: number; closestZ: number } | null {
  let best: { segment: RoadSegment; dist: number; closestX: number; closestZ: number } | null = null;
  for (const seg of ROAD_SEGMENTS) {
    const a = ROAD_NODES_BY_ID.get(seg.from);
    const b = ROAD_NODES_BY_ID.get(seg.to);
    if (!a || !b) continue;
    const res = pointToSegmentDistance(x, z, a.x, a.z, b.x, b.z);
    if (!best || res.dist < best.dist) {
      best = { segment: seg, dist: res.dist, closestX: res.closestX, closestZ: res.closestZ };
    }
  }
  return best;
}
