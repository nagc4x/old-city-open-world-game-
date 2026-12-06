import * as THREE from 'three';

export type AnimalKind = 'dog' | 'puppy' | 'cat' | 'pigeon' | 'crow' | 'sparrow' | 'cow';

export interface AnimalRig {
  group: THREE.Group;
  kind: AnimalKind;
  bodyGroup: THREE.Group;
  leftWing?: THREE.Mesh;
  rightWing?: THREE.Mesh;
  tail?: THREE.Mesh;
  legs?: THREE.Mesh[];
}

export function createAnimalRig(kind: AnimalKind, shadowMap: THREE.Texture, variant = 0): AnimalRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const shadowRadius =
    kind === 'cow' ? 0.85 : kind === 'dog' ? 0.42 : kind === 'puppy' ? 0.26 : 0.2;
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(shadowRadius, 10),
    new THREE.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.32,
    }),
  );
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.015;
  group.add(shadow);

  if (kind === 'pigeon' || kind === 'crow' || kind === 'sparrow') {
    const s = kind === 'sparrow' ? 0.65 : kind === 'crow' ? 1.08 : 1.0;
    const bodyColor =
      kind === 'pigeon'
        ? (variant % 2 === 0 ? 0x7c8594 : 0x9ca3af)
        : kind === 'sparrow'
          ? (variant % 2 === 0 ? 0x8b5a2b : 0xa17347)
          : 0x18181b;
    const mat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.72 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 8, 8), mat);
    body.scale.set(0.85, 0.85, 1.45);
    body.position.y = 0.14 * s;
    bodyGroup.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.065 * s, 8, 8), mat);
    head.position.set(0, 0.23 * s, 0.13 * s);
    bodyGroup.add(head);

    if (kind === 'pigeon') {
      const neckRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.052, 0.014, 6, 10),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.25 }),
      );
      neckRing.rotation.x = Math.PI * 0.5;
      neckRing.position.set(0, 0.19, 0.1);
      bodyGroup.add(neckRing);
    }

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022 * s, 0.06 * s, 6), beakMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.22 * s, 0.2 * s);
    bodyGroup.add(beak);

    const wingGeo = new THREE.BoxGeometry(0.22 * s, 0.02 * s, 0.14 * s);
    const leftWing = new THREE.Mesh(wingGeo, mat);
    leftWing.position.set(-0.12 * s, 0.17 * s, 0);
    bodyGroup.add(leftWing);

    const rightWing = new THREE.Mesh(wingGeo, mat);
    rightWing.position.set(0.12 * s, 0.17 * s, 0);
    bodyGroup.add(rightWing);

    return { group, kind, bodyGroup, leftWing, rightWing };
  }

  if (kind === 'dog' || kind === 'puppy' || kind === 'cat') {
    const isDog = kind === 'dog' || kind === 'puppy';
    const dogColors = [0xc28e5b, 0x8d5b34, 0xd6c7b2, 0x3b2f2f, 0x9a6235];
    const catColors = [0xea580c, 0xf5f5f4, 0x475569, 0x1e293b];
    const mat = new THREE.MeshStandardMaterial({
      color: isDog ? dogColors[variant % dogColors.length] : catColors[variant % catColors.length],
      roughness: 0.8,
    });
    const s = kind === 'dog' ? 1 : kind === 'puppy' ? 0.54 : 0.58;

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.24 * s, 0.58 * s), mat);
    torso.position.y = 0.32 * s;
    bodyGroup.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2 * s, 0.2 * s, 0.22 * s), mat);
    head.position.set(0, 0.44 * s, 0.34 * s);
    bodyGroup.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.11 * s, 0.09 * s, 0.12 * s), mat);
    snout.position.set(0, 0.4 * s, 0.46 * s);
    bodyGroup.add(snout);

    const earGeo = new THREE.ConeGeometry(0.05 * s, 0.1 * s, 4);
    for (const ex of [-0.07 * s, 0.07 * s]) {
      const ear = new THREE.Mesh(earGeo, mat);
      ear.position.set(ex, 0.57 * s, 0.32 * s);
      if (kind === 'puppy') ear.rotation.z = ex < 0 ? 0.55 : -0.55;
      bodyGroup.add(ear);
    }

    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * s, 0.02 * s, 0.28 * s, 6), mat);
    tail.position.set(0, 0.4 * s, -0.34 * s);
    tail.rotation.x = -0.7;
    bodyGroup.add(tail);

    const legs: THREE.Mesh[] = [];
    const legGeo = new THREE.CylinderGeometry(0.038 * s, 0.03 * s, 0.26 * s, 6);
    for (const [lx, lz] of [
      [-0.09 * s, 0.2 * s],
      [0.09 * s, 0.2 * s],
      [-0.09 * s, -0.2 * s],
      [0.09 * s, -0.2 * s],
    ]) {
      const leg = new THREE.Mesh(legGeo, mat);
      leg.position.set(lx, 0.13 * s, lz);
      bodyGroup.add(leg);
      legs.push(leg);
    }
    return { group, kind, bodyGroup, tail, legs };
  }

  // Indian Desi Cow (with hump, drooping ears, horns, tail)
  const cowColors = [0xf5f5f4, 0xa16207, 0x57534e, 0xd6d3d1];
  const mat = new THREE.MeshStandardMaterial({ color: cowColors[variant % cowColors.length], roughness: 0.82 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.4 });
  const patchMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.82 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 1.45), mat);
  torso.position.y = 0.88;
  bodyGroup.add(torso);

  if (variant % 2 === 0) {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.67, 0.34, 0.48), patchMat);
    patch.position.set(0, 0.94, -0.15);
    bodyGroup.add(patch);
  }

  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), mat);
  hump.position.set(0, 1.24, 0.38);
  bodyGroup.add(hump);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.48), mat);
  head.position.set(0, 1.02, 0.88);
  bodyGroup.add(head);

  for (const ex of [-0.21, 0.21]) {
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.08), mat);
    ear.position.set(ex, 1.06, 0.78);
    ear.rotation.z = ex < 0 ? 0.35 : -0.35;
    bodyGroup.add(ear);
  }

  for (const hx of [-0.14, 0.14]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), hornMat);
    horn.position.set(hx, 1.25, 0.85);
    horn.rotation.z = hx < 0 ? 0.35 : -0.35;
    bodyGroup.add(horn);
  }

  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.58, 6), mat);
  tail.position.set(0, 0.72, -0.76);
  tail.rotation.x = 0.25;
  bodyGroup.add(tail);

  const legs: THREE.Mesh[] = [];
  const legGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.68, 6);
  for (const [lx, lz] of [
    [-0.22, 0.52],
    [0.22, 0.52],
    [-0.22, -0.52],
    [0.22, -0.52],
  ]) {
    const leg = new THREE.Mesh(legGeo, mat);
    leg.position.set(lx, 0.34, lz);
    bodyGroup.add(leg);
    legs.push(leg);
  }

  return { group, kind, bodyGroup, tail, legs };
}
