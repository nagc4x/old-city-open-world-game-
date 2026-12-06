import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHARMINAR_LAT,
  CHARMINAR_LON,
  clampToPlayableBounds,
  formatTimeHours,
  getLightingStateForTime,
  latLonToWorld,
  resolveCircleAABB,
  worldToLatLon,
} from './spatialMath';
import {
  generateOldCityLayout,
  getNeighborhoodAt,
  LANDMARKS,
  ROAD_NODES_BY_ID,
  ROAD_SEGMENTS,
} from './geoData';
import { getAllSignCatalogEntries } from './buildingCatalog';
import {
  HYDERABADI_DIALOGUES,
  pickRandomDialogue,
  pickRandomDialogueEntry,
} from './dialogues';
import { countDistinctAppearancePresets } from './builders/characterBuilder';
import {
  computeVoiceAttenuation,
  getDemographicVoiceProfile,
} from './voiceEngine';
import type { NPCRole, ShopCategory } from './types';

test('Charminar coordinates project to exact origin (0, 0)', () => {
  const origin = latLonToWorld(CHARMINAR_LAT, CHARMINAR_LON);
  assert.equal(Math.round(origin.x), 0);
  assert.equal(Math.round(origin.z), 0);

  const back = worldToLatLon(0, 0);
  assert.ok(Math.abs(back.lat - CHARMINAR_LAT) < 1e-6);
  assert.ok(Math.abs(back.lon - CHARMINAR_LON) < 1e-6);
});

test('Landmark relative cardinal layout matches real Hyderabad Old City', () => {
  const byId = new Map(LANDMARKS.map((l) => [l.id, l]));
  const cm = byId.get('charminar')!;
  const gh = byId.get('gulzar_houz')!;
  const laad = byId.get('laad_bazaar')!;
  const mecca = byId.get('mecca_masjid')!;
  const chow = byId.get('chowmahalla_palace')!;
  const sardar = byId.get('sardar_mahal')!;
  const madina = byId.get('madina_circle')!;

  assert.equal(cm.x, 0);
  assert.equal(cm.z, 0);
  assert.ok(gh.z < cm.z, 'Gulzar Houz must be North (-Z) of Charminar');
  assert.ok(madina.z < gh.z, 'Madina Circle must be North (-Z) of Gulzar Houz');
  assert.ok(laad.x < cm.x, 'Laad Bazaar must be West (-X) of Charminar');
  assert.ok(mecca.x < cm.x && mecca.z > cm.z, 'Mecca Masjid must be SW of Charminar');
  assert.ok(chow.x < mecca.x && chow.z > mecca.z, 'Chowmahalla Palace must be further SW');
  assert.ok(sardar.x > cm.x, 'Sardar Mahal must be East (+X) of Charminar');
});

test('Generated Old City layout keeps player spawn at (0, 72) clear, populates enterable buildings and category-matched signage', () => {
  const layout = generateOldCityLayout();
  assert.ok(layout.buildings.length > 250, `Expected >250 buildings, got ${layout.buildings.length}`);
  for (const box of layout.buildingAABBs) {
    const res = resolveCircleAABB(0, 72, 1.5, box);
    assert.equal(res.collided, false, 'Player spawn (0, 72) must not intersect any building');
  }
  for (const seg of ROAD_SEGMENTS) {
    assert.ok(ROAD_NODES_BY_ID.has(seg.from), `Missing node ${seg.from}`);
    assert.ok(ROAD_NODES_BY_ID.has(seg.to), `Missing node ${seg.to}`);
  }

  const seenCats = new Set(layout.buildings.map((b) => b.shopCategory).filter(Boolean));
  assert.ok(seenCats.size >= 14, `Expected >=14 shop categories placed, got ${seenCats.size}`);

  const entries = getAllSignCatalogEntries();
  const entryCats = new Set(entries.map((e) => e.category));
  const requiredCats: ShopCategory[] = [
    'bangles', 'pearls', 'chai', 'biryani', 'bakery', 'clothing',
    'shoes', 'mobile', 'electronics', 'grocery', 'sweets', 'fruit',
    'vegetables', 'meat', 'paan', 'flowers', 'perfume', 'general',
  ];
  for (const c of requiredCats) {
    assert.ok(entryCats.has(c), `Missing signboard catalog for ${c}`);
  }

  const enterableBuildings = layout.buildings.filter((b) => b.enterable && b.interiorType);
  assert.ok(
    enterableBuildings.length >= 15,
    `Expected >= 15 enterable buildings, got ${enterableBuildings.length}`,
  );
});

test('Playable bounds clamp strictly to 1km x 1km (-500..+500)', () => {
  const clamped = clampToPlayableBounds(700, -800, 10);
  assert.equal(clamped.x, 490);
  assert.equal(clamped.z, -490);
});

test('Lighting state transitions cleanly across Morning, Afternoon, Evening, and Night', () => {
  const morning = getLightingStateForTime(8.5);
  const afternoon = getLightingStateForTime(13.5);
  const evening = getLightingStateForTime(18.1);
  const night = getLightingStateForTime(21.5);

  assert.equal(morning.phaseLabel, 'Morning');
  assert.equal(afternoon.phaseLabel, 'Afternoon');
  assert.equal(evening.phaseLabel, 'Evening');
  assert.equal(night.phaseLabel, 'Night');
  assert.ok(afternoon.sunIntensity > night.sunIntensity);
  assert.ok(afternoon.envIntensity > night.envIntensity);
  assert.ok(night.nightFactor > 0.9);
  assert.equal(formatTimeHours(8.5), '08:30 AM');
  assert.equal(formatTimeHours(21.25), '09:15 PM');
});

test('Character generator produces 50+ distinct Indian demographic & outfit presets across both genders', () => {
  const count = countDistinctAppearancePresets();
  assert.ok(count >= 50, `Expected >= 50 distinct character variations, got ${count}`);
});

test('Strict Hyderabadi Hindi (hi-IN) & Telugu (te-IN) gendered dialogue pools and voice attenuation', () => {
  assert.equal(computeVoiceAttenuation(1.5, 18), 1);
  assert.equal(computeVoiceAttenuation(20, 18), 0);
  assert.ok(computeVoiceAttenuation(8, 18) > computeVoiceAttenuation(14, 18));

  const elderMale = getDemographicVoiceProfile('male_elder', 'elder');
  const youngFemale = getDemographicVoiceProfile('female_young', 'student');
  const childBoy = getDemographicVoiceProfile('child_boy', 'child');

  assert.ok(elderMale.pitch < youngFemale.pitch);
  assert.ok(youngFemale.pitch < childBoy.pitch);

  const roles: NPCRole[] = [
    'shopkeeper', 'pedestrian', 'friend', 'tourist', 'vendor',
    'elder', 'student', 'family', 'office', 'child', 'autodriver',
  ];
  for (const r of roles) {
    const pool = HYDERABADI_DIALOGUES[r];
    for (const g of ['male', 'female'] as const) {
      for (const kind of ['ambient', 'interact'] as const) {
        assert.ok(pool[g][kind].length > 0, `Missing ${g} ${kind} dialogue for ${r}`);
        for (const item of pool[g][kind]) {
          assert.ok(
            item.lang === 'hi-IN' || item.lang === 'te-IN',
            `Invalid language ${item.lang} in ${r}.${g}.${kind}`,
          );
        }
      }
    }
    const entryM = pickRandomDialogueEntry(r, 'interact', 'male');
    const entryF = pickRandomDialogueEntry(r, 'interact', 'female');
    assert.ok(entryM.lang === 'hi-IN' || entryM.lang === 'te-IN');
    assert.ok(entryF.lang === 'hi-IN' || entryF.lang === 'te-IN');
  }
  const line1 = pickRandomDialogue('shopkeeper', 'ambient', undefined, () => 0.1, 'male');
  const line2 = pickRandomDialogue('shopkeeper', 'ambient', line1, () => 0.1, 'male');
  assert.notEqual(line1, line2, 'Dialogue picker should avoid repeating the exact last line');
});

test('Neighborhood resolver identifies Old City districts accurately', () => {
  assert.equal(getNeighborhoodAt(0, 0), 'Charminar Plaza');
  assert.equal(getNeighborhoodAt(-148, -18), 'Laad Bazaar (Choodi Bazaar)');
  assert.equal(getNeighborhoodAt(0, -165), 'Gulzar Houz · Char Kaman');
  assert.equal(getNeighborhoodAt(-72, 40), 'Nimrah Cafe · Charminar');
});
