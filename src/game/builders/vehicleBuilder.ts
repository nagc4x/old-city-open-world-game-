import * as THREE from 'three';

export type VehicleKind =
  | 'auto_classic'
  | 'auto_weathered'
  | 'auto_passenger'
  | 'auto_share'
  | 'bike_commuter'
  | 'bike_sport'
  | 'bike_cruiser'
  | 'scooter'
  | 'delivery_moped'
  | 'bicycle'
  | 'car_hatchback'
  | 'car_sedan'
  | 'car_suv'
  | 'car_classic'
  | 'bus'
  | 'goods_carrier'
  | 'pushcart';

export interface BuiltVehicle {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  kind: VehicleKind;
  length: number;
  width: number;
  wheelRadius: number;
  wheels: THREE.Object3D[];
  steerPivots: THREE.Object3D[];
  headlightMat: THREE.MeshStandardMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
}

const tireMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.86 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.7 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.14, metalness: 0.45 });
const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.85 });
const riderSkinMat = new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.72 });
const khakiMat = new THREE.MeshStandardMaterial({ color: 0xbca16d, roughness: 0.78 });
const helmetMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.25 });
const yellowPlateMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
const whitePlateMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
const seatMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85 });

function makeWheel(radius: number, width: number): THREE.Group {
  const wGroup = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 14),
    tireMat,
  );
  tire.rotation.z = Math.PI * 0.5;
  wGroup.add(tire);

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width + 0.015, 10),
    rimMat,
  );
  hub.rotation.z = Math.PI * 0.5;
  wGroup.add(hub);
  return wGroup;
}

function addNumberPlate(parent: THREE.Object3D, x: number, y: number, z: number, isCommercial: boolean) {
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.11, 0.03),
    isCommercial ? yellowPlateMat : whitePlateMat,
  );
  plate.position.set(x, y, z);
  parent.add(plate);
}

function addRider(
  parent: THREE.Object3D,
  yOffset: number,
  zOffset: number,
  shirtColor: number,
  hasHelmet: boolean,
  leanForward = 0.12,
  xOffset = 0,
) {
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.75 });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.48, 8), shirtMat);
  torso.position.set(xOffset, yOffset, zOffset);
  torso.rotation.x = leanForward;
  parent.add(torso);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    hasHelmet ? helmetMat : riderSkinMat,
  );
  head.position.set(xOffset, yOffset + 0.34, zOffset + leanForward * 0.4);
  parent.add(head);

  if (hasHelmet) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.06), glassMat);
    visor.position.set(xOffset, yOffset + 0.34, zOffset + leanForward * 0.4 + 0.12);
    parent.add(visor);
  }
}

export function createVehicleMesh(
  kind: VehicleKind,
  shadowMap: THREE.Texture,
  variantIndex = 0,
): BuiltVehicle {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const wheels: THREE.Object3D[] = [];
  const steerPivots: THREE.Object3D[] = [];

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: new THREE.Color(0xfde047),
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: new THREE.Color(0xef4444),
    emissiveIntensity: 0.15,
    roughness: 0.3,
  });

  const shadowScale =
    kind === 'bus' ? [4.2, 8.2]
    : kind === 'goods_carrier' ? [2.1, 4.1]
    : kind === 'auto_share' ? [1.85, 3.35]
    : kind.startsWith('car_') ? [2.25, 4.3]
    : kind.startsWith('auto_') ? [1.65, 2.75]
    : kind === 'pushcart' ? [1.5, 2.4]
    : [0.9, 1.9];

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(shadowScale[0], shadowScale[1]),
    new THREE.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.38,
    }),
  );
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = 0.02;
  group.add(shadow);

  // =========================================================================
  // 1. HYDERABAD AUTO-RICKSHAWS (Classic / Weathered / Passenger / 7-Seater Share Auto)
  // =========================================================================
  if (
    kind === 'auto_classic' ||
    kind === 'auto_weathered' ||
    kind === 'auto_passenger' ||
    kind === 'auto_share'
  ) {
    const isWeathered = kind === 'auto_weathered';
    const isShare = kind === 'auto_share';
    const lenFactor = isShare ? 1.24 : 1.0;

    const greenMat = new THREE.MeshStandardMaterial({
      color: isShare ? 0x0f766e : isWeathered ? 0x1f5c35 : 0x15803d,
      roughness: isWeathered ? 0.58 : 0.35,
      metalness: 0.2,
    });
    const yellowMat = new THREE.MeshStandardMaterial({
      color: isShare ? 0xf59e0b : isWeathered ? 0xd4a92a : 0xfacc15,
      roughness: isWeathered ? 0.6 : 0.38,
      metalness: 0.15,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: isWeathered ? 0x2c2e33 : 0x18181b,
      roughness: 0.85,
    });

    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(isShare ? 1.48 : 1.34, 0.58, 2.35 * lenFactor),
      greenMat,
    );
    chassis.position.set(0, 0.5, 0);
    chassis.castShadow = true;
    bodyPivot.add(chassis);

    const frontApron = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.72, 0.74), yellowMat);
    frontApron.position.set(0, 0.66, 0.94 * lenFactor);
    frontApron.rotation.x = -0.22;
    bodyPivot.add(frontApron);

    const mudguard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.42), yellowMat);
    mudguard.position.set(0, 0.46, 1.06 * lenFactor);
    bodyPivot.add(mudguard);

    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(isShare ? 1.5 : 1.36, 0.88, 1.98 * lenFactor),
      canopyMat,
    );
    canopy.position.set(0, 1.24, -0.14 * lenFactor);
    canopy.castShadow = true;
    bodyPivot.add(canopy);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.54, 0.08), glassMat);
    windshield.position.set(0, 1.28, 0.82 * lenFactor);
    windshield.rotation.x = -0.22;
    bodyPivot.add(windshield);

    for (const sx of [-0.66, 0.66]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.05), chromeMat);
      mirror.position.set(sx, 1.24, 0.82 * lenFactor);
      bodyPivot.add(mirror);
    }

    const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.24, 0.52), seatMat);
    rearSeat.position.set(0, 0.78, -0.68 * lenFactor);
    bodyPivot.add(rearSeat);

    if (isWeathered || isShare) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.12, 1.35 * lenFactor), chromeMat);
      rack.position.set(0, 1.72, -0.25);
      bodyPivot.add(rack);
    }

    // Khaki driver + passengers
    const driver = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.48, 8), khakiMat);
    driver.position.set(0, 0.96, 0.35 * lenFactor);
    bodyPivot.add(driver);
    const dHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), riderSkinMat);
    dHead.position.set(0, 1.32, 0.35 * lenFactor);
    bodyPivot.add(dHead);

    if (kind === 'auto_passenger' || isShare) {
      const paxColors = [0xb91c1c, 0x0284c7, 0xd97706, 0x7c3aed, 0x15803d];
      const paxSlots: [number, number][] = isShare
        ? [[-0.36, -0.78], [0.36, -0.78], [-0.42, -0.22], [0.42, -0.22]]
        : [[-0.28, -0.58], [0.28, -0.58]];
      paxSlots.forEach(([px, pz], idx) => {
        addRider(bodyPivot, 1.02, pz, paxColors[(variantIndex + idx) % paxColors.length], false, 0, px);
      });
    }

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), headlightMat);
    hl.position.set(0, 0.62, 1.32 * lenFactor);
    bodyPivot.add(hl);
    for (const bx of [-0.52, 0.52]) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.05), brakeLightMat);
      bl.position.set(bx, 0.56, -1.19 * lenFactor);
      bodyPivot.add(bl);
    }
    addNumberPlate(bodyPivot, 0, 0.36, 1.24 * lenFactor, true);
    addNumberPlate(bodyPivot, 0, 0.42, -1.2 * lenFactor, true);

    const wheelR = isShare ? 0.26 : 0.24;
    const frontSteer = new THREE.Group();
    frontSteer.position.set(0, wheelR, 1.05 * lenFactor);
    const fw = makeWheel(wheelR, 0.14);
    frontSteer.add(fw);
    group.add(frontSteer);
    steerPivots.push(frontSteer);
    wheels.push(fw);

    for (const wx of [isShare ? -0.72 : -0.66, isShare ? 0.72 : 0.66]) {
      const rw = makeWheel(wheelR, 0.14);
      rw.position.set(wx, wheelR, -0.82 * lenFactor);
      group.add(rw);
      wheels.push(rw);
    }

    return {
      group,
      bodyPivot,
      kind,
      length: 2.6 * lenFactor,
      width: isShare ? 1.56 : 1.42,
      wheelRadius: wheelR,
      wheels,
      steerPivots,
      headlightMat,
      brakeLightMat,
    };
  }

  // =========================================================================
  // 2. MOTORCYCLES (Commuter, Sport, Cruiser), SCOOTERS, DELIVERY MOPEDS & BICYCLES
  // =========================================================================
  if (
    kind === 'bike_commuter' ||
    kind === 'bike_sport' ||
    kind === 'bike_cruiser' ||
    kind === 'scooter' ||
    kind === 'delivery_moped' ||
    kind === 'bicycle'
  ) {
    const isBicycle = kind === 'bicycle';
    const isDelivery = kind === 'delivery_moped';
    const isCruiser = kind === 'bike_cruiser';
    const isScooter = kind === 'scooter' || isDelivery;

    const bikeColors = [0x991b1b, 0x1d4ed8, 0x1e293b, 0x0f766e, 0xd97706];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isDelivery
        ? (variantIndex % 2 === 0 ? 0xe11d48 : 0xf97316)
        : isCruiser
          ? (variantIndex % 2 === 0 ? 0x171717 : 0x5c3822)
          : isBicycle
            ? 0x15803d
            : isScooter
              ? [0xf8fafc, 0x334155, 0x7f1d1d, 0x0f766e][variantIndex % 4]
              : bikeColors[variantIndex % bikeColors.length],
      roughness: isBicycle ? 0.5 : 0.28,
      metalness: isCruiser ? 0.62 : 0.42,
    });

    const wheelR = isBicycle ? 0.31 : isScooter ? 0.22 : 0.27;
    const wheelW = isBicycle ? 0.05 : 0.11;
    const frontSteer = new THREE.Group();
    frontSteer.position.set(0, wheelR, 0.62);
    const fw = makeWheel(wheelR, wheelW);
    frontSteer.add(fw);
    group.add(frontSteer);
    steerPivots.push(frontSteer);
    wheels.push(fw);

    const rw = makeWheel(wheelR, wheelW);
    rw.position.set(0, wheelR, -0.62);
    group.add(rw);
    wheels.push(rw);

    if (isBicycle) {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.15), bodyMat);
      topBar.position.set(0, 0.72, 0);
      bodyPivot.add(topBar);
      const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), chromeMat);
      seatPost.position.set(0, 0.58, -0.22);
      bodyPivot.add(seatPost);
      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.24), seatMat);
      basket.position.set(0, 0.82, 0.62);
      bodyPivot.add(basket);
    } else if (isScooter) {
      const apron = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.66, 0.34), bodyMat);
      apron.position.set(0, 0.62, 0.46);
      apron.rotation.x = -0.15;
      bodyPivot.add(apron);

      const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.56), seatMat);
      floorboard.position.set(0, 0.32, 0.08);
      bodyPivot.add(floorboard);

      const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.72), bodyMat);
      rearBody.position.set(0, 0.52, -0.4);
      bodyPivot.add(rearBody);

      if (isDelivery) {
        const boxColor = variantIndex % 2 === 0 ? 0xe11d48 : 0xf97316;
        const deliveryBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.44, 0.48),
          new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.45 }),
        );
        deliveryBox.position.set(0, 1.0, -0.56);
        bodyPivot.add(deliveryBox);
      }
    } else {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 1.24), bodyMat);
      frame.position.set(0, 0.56, 0);
      bodyPivot.add(frame);

      const tank = new THREE.Mesh(
        new THREE.BoxGeometry(kind === 'bike_sport' || isCruiser ? 0.36 : 0.28, 0.24, 0.5),
        bodyMat,
      );
      tank.position.set(0, 0.82, 0.22);
      bodyPivot.add(tank);

      if (kind === 'bike_sport') {
        const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), bodyMat);
        cowl.position.set(0, 0.84, 0.52);
        cowl.rotation.x = 0.25;
        bodyPivot.add(cowl);
      } else if (isCruiser) {
        // Chrome tank badge & twin peashooter exhausts
        const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.34), chromeMat);
        engineBlock.position.set(0, 0.46, 0.05);
        bodyPivot.add(engineBlock);
        for (const ex of [-0.18, 0.18]) {
          const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.88, 8), chromeMat);
          exhaust.rotation.x = Math.PI * 0.5;
          exhaust.position.set(ex, 0.33, -0.35);
          bodyPivot.add(exhaust);
        }
      }

      if (!isCruiser) {
        const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.76, 8), chromeMat);
        exhaust.rotation.x = Math.PI * 0.5;
        exhaust.position.set(0.16, 0.35, -0.35);
        bodyPivot.add(exhaust);
      }
    }

    const seat = new THREE.Mesh(new THREE.BoxGeometry(isBicycle ? 0.18 : 0.28, 0.1, isBicycle ? 0.26 : 0.62), seatMat);
    seat.position.set(0, isBicycle ? 0.82 : 0.75, -0.22);
    bodyPivot.add(seat);

    const handlebar = new THREE.Mesh(
      new THREE.BoxGeometry(isCruiser ? 0.78 : 0.66, 0.05, 0.06),
      isCruiser ? chromeMat : tireMat,
    );
    handlebar.position.set(0, 0.96, 0.44);
    bodyPivot.add(handlebar);

    if (!isBicycle) {
      for (const sx of [-0.24, 0.24]) {
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.03), chromeMat);
        mirror.position.set(sx, 1.06, 0.44);
        bodyPivot.add(mirror);
      }
      const hl = new THREE.Mesh(
        isCruiser ? new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10) : new THREE.SphereGeometry(0.09, 8, 8),
        headlightMat,
      );
      if (isCruiser) hl.rotation.x = Math.PI * 0.5;
      hl.position.set(0, 0.84, 0.63);
      bodyPivot.add(hl);

      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.04), brakeLightMat);
      bl.position.set(0, 0.72, -0.78);
      bodyPivot.add(bl);
    }

    const riderColors = [0x1e293b, 0x0f766e, 0xf8fafc, 0xb91c1c, 0x1d4ed8];
    addRider(
      bodyPivot,
      1.04,
      isDelivery ? 0.05 : -0.12,
      isDelivery ? (variantIndex % 2 === 0 ? 0xe11d48 : 0xf97316) : riderColors[variantIndex % riderColors.length],
      !isBicycle && variantIndex % 3 !== 0,
      kind === 'bike_sport' ? 0.32 : isScooter ? 0.08 : 0.18,
    );

    return {
      group,
      bodyPivot,
      kind,
      length: 1.85,
      width: 0.72,
      wheelRadius: wheelR,
      wheels,
      steerPivots,
      headlightMat,
      brakeLightMat,
    };
  }

  // =========================================================================
  // 3. TSRTC HYDERABAD CITY BUS
  // =========================================================================
  if (kind === 'bus') {
    const isMetro = variantIndex % 2 === 0;
    const lowerMat = new THREE.MeshStandardMaterial({
      color: isMetro ? 0x15803d : 0xb91c1c,
      roughness: 0.38,
      metalness: 0.22,
    });
    const upperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.25, 7.65), lowerMat);
    lowerBody.position.y = 1.05;
    lowerBody.castShadow = true;
    bodyPivot.add(lowerBody);

    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.28, 7.6), upperMat);
    upperBody.position.y = 2.28;
    upperBody.castShadow = true;
    bodyPivot.add(upperBody);

    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.49, 0.74, 7.22), glassMat);
    winBand.position.y = 2.16;
    bodyPivot.add(winBand);

    const routeBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.24, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0xf59e0b, emissiveIntensity: 0.45 }),
    );
    routeBoard.position.set(0, 2.74, 3.82);
    bodyPivot.add(routeBoard);

    for (const sx of [-1.32, 1.32]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.14), tireMat);
      mirror.position.set(sx, 2.05, 3.72);
      bodyPivot.add(mirror);
    }

    for (const hx of [-0.88, 0.88]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headlightMat);
      hl.position.set(hx, 0.72, 3.84);
      bodyPivot.add(hl);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.08), brakeLightMat);
      bl.position.set(hx, 0.88, -3.84);
      bodyPivot.add(bl);
    }
    addNumberPlate(bodyPivot, 0, 0.48, 3.85, true);
    addNumberPlate(bodyPivot, 0, 0.55, -3.85, true);

    const wheelR = 0.42;
    for (const wz of [-2.4, 2.4]) {
      for (const wx of [-1.15, 1.15]) {
        const w = makeWheel(wheelR, 0.24);
        if (wz > 0) {
          const piv = new THREE.Group();
          piv.position.set(wx, wheelR, wz);
          piv.add(w);
          group.add(piv);
          steerPivots.push(piv);
        } else {
          w.position.set(wx, wheelR, wz);
          group.add(w);
        }
        wheels.push(w);
      }
    }

    return { group, bodyPivot, kind, length: 7.8, width: 2.52, wheelRadius: wheelR, wheels, steerPivots, headlightMat, brakeLightMat };
  }

  // =========================================================================
  // 4. TATA ACE GOODS CARRIER (Mini Truck)
  // =========================================================================
  if (kind === 'goods_carrier') {
    const cabColors = [0xf8fafc, 0xfacc15, 0x0284c7];
    const cabMat = new THREE.MeshStandardMaterial({
      color: cabColors[variantIndex % cabColors.length],
      roughness: 0.42,
      metalness: 0.25,
    });
    const cargoMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.56, 1.25, 1.35), cabMat);
    cab.position.set(0, 0.98, 1.05);
    cab.castShadow = true;
    bodyPivot.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.56, 0.08), glassMat);
    windshield.position.set(0, 1.24, 1.73);
    bodyPivot.add(windshield);

    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.56, 2.25), cargoMat);
    bed.position.set(0, 0.68, -0.78);
    bed.castShadow = true;
    bodyPivot.add(bed);

    const crateMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xd6c29f, roughness: 0.9 });
    for (let i = 0; i < 3; i++) {
      const load = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.42, 0.62),
        i % 2 === 0 ? sackMat : crateMat,
      );
      load.position.set(i === 1 ? 0.35 : -0.35, 1.12, -0.2 - i * 0.6);
      bodyPivot.add(load);
    }

    for (const hx of [-0.55, 0.55]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.07), headlightMat);
      hl.position.set(hx, 0.64, 1.74);
      bodyPivot.add(hl);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.06), brakeLightMat);
      bl.position.set(hx, 0.56, -1.92);
      bodyPivot.add(bl);
    }
    addNumberPlate(bodyPivot, 0, 0.42, 1.74, true);

    const wheelR = 0.28;
    for (const wz of [-1.15, 1.15]) {
      for (const wx of [-0.76, 0.76]) {
        const w = makeWheel(wheelR, 0.17);
        if (wz > 0) {
          const piv = new THREE.Group();
          piv.position.set(wx, wheelR, wz);
          piv.add(w);
          group.add(piv);
          steerPivots.push(piv);
        } else {
          w.position.set(wx, wheelR, wz);
          group.add(w);
        }
        wheels.push(w);
      }
    }

    return { group, bodyPivot, kind, length: 3.7, width: 1.7, wheelRadius: wheelR, wheels, steerPivots, headlightMat, brakeLightMat };
  }

  // =========================================================================
  // 5. INDIAN WOODEN PUSHCART (Thela)
  // =========================================================================
  if (kind === 'pushcart') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.78 });
    const tray = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.24, 1.95), woodMat);
    tray.position.set(0, 0.72, 0);
    tray.castShadow = true;
    bodyPivot.add(tray);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), woodMat);
    handle.position.set(0, 0.92, -1.18);
    bodyPivot.add(handle);

    const produceColors = [0xf59e0b, 0x84cc16, 0xdc2626, 0xfde047];
    for (let i = 0; i < 4; i++) {
      const mound = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 8, 8),
        new THREE.MeshStandardMaterial({ color: produceColors[(i + variantIndex) % produceColors.length], roughness: 0.65 }),
      );
      mound.position.set((i % 2 === 0 ? -0.28 : 0.28), 0.96, i < 2 ? 0.35 : -0.35);
      bodyPivot.add(mound);
    }

    const wheelR = 0.28;
    for (const wz of [-0.65, 0.65]) {
      for (const wx of [-0.66, 0.66]) {
        const w = makeWheel(wheelR, 0.08);
        w.position.set(wx, wheelR, wz);
        group.add(w);
        wheels.push(w);
      }
    }

    return { group, bodyPivot, kind, length: 2.3, width: 1.38, wheelRadius: wheelR, wheels, steerPivots, headlightMat, brakeLightMat };
  }

  // =========================================================================
  // 6. INDIAN CAR VARIANTS (Hatchback / Sedan / SUV / Classic Ambassador)
  // =========================================================================
  const carColors = [0xf8fafc, 0x94a3b8, 0x1e3a8a, 0x991b1b, 0x334155, 0xd97706, 0x0f766e];
  const carColor =
    kind === 'car_classic'
      ? (variantIndex % 2 === 0 ? 0xf5f5f4 : 0x171717)
      : carColors[variantIndex % carColors.length];
  const carMat = new THREE.MeshStandardMaterial({
    color: carColor,
    roughness: kind === 'car_classic' ? 0.42 : 0.26,
    metalness: 0.44,
  });

  const isSUV = kind === 'car_suv';
  const isHatch = kind === 'car_hatchback';
  const isClassic = kind === 'car_classic';

  const bodyLen = isHatch ? 3.45 : isSUV ? 4.15 : 3.95;
  const bodyH = isSUV ? 0.78 : isClassic ? 0.72 : 0.64;
  const bodyW = isSUV ? 1.86 : 1.72;

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyLen), carMat);
  chassis.position.y = bodyH * 0.5 + 0.26;
  chassis.castShadow = true;
  bodyPivot.add(chassis);

  const cabinLen = isSUV ? 2.45 : isHatch ? 1.95 : 1.85;
  const cabinZ = isHatch ? -0.35 : isSUV ? -0.25 : -0.15;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW - 0.22, isSUV ? 0.62 : 0.54, cabinLen),
    glassMat,
  );
  cabin.position.set(0, bodyH + 0.52, cabinZ);
  cabin.castShadow = true;
  bodyPivot.add(cabin);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW - 0.24, 0.08, cabinLen - 0.14),
    carMat,
  );
  roof.position.set(0, bodyH + (isSUV ? 0.84 : 0.8), cabinZ);
  bodyPivot.add(roof);

  if (isSUV) {
    for (const rx of [-0.62, 0.62]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.95), chromeMat);
      rail.position.set(rx, bodyH + 0.9, cabinZ);
      bodyPivot.add(rail);
    }
  }

  for (const mx of [-bodyW * 0.5 - 0.05, bodyW * 0.5 + 0.05]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.14), carMat);
    mirror.position.set(mx, bodyH + 0.34, cabinZ + cabinLen * 0.35);
    bodyPivot.add(mirror);
  }

  const grille = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.52, 0.24, 0.06), chromeMat);
  grille.position.set(0, 0.54, bodyLen * 0.5 + 0.01);
  bodyPivot.add(grille);

  for (const hx of [-bodyW * 0.35, bodyW * 0.35]) {
    const hl = new THREE.Mesh(
      isClassic ? new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10) : new THREE.BoxGeometry(0.26, 0.13, 0.07),
      headlightMat,
    );
    if (isClassic) hl.rotation.x = Math.PI * 0.5;
    hl.position.set(hx, 0.62, bodyLen * 0.5 + 0.01);
    bodyPivot.add(hl);

    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.07), brakeLightMat);
    bl.position.set(hx, 0.64, -bodyLen * 0.5 - 0.01);
    bodyPivot.add(bl);
  }
  addNumberPlate(bodyPivot, 0, 0.38, bodyLen * 0.5 + 0.03, isClassic && variantIndex % 3 === 0);
  addNumberPlate(bodyPivot, 0, 0.42, -bodyLen * 0.5 - 0.03, isClassic && variantIndex % 3 === 0);

  const wheelR = isSUV ? 0.34 : 0.29;
  const wzOffset = bodyLen * 0.31;
  for (const wz of [-wzOffset, wzOffset]) {
    for (const wx of [-bodyW * 0.48, bodyW * 0.48]) {
      const w = makeWheel(wheelR, 0.18);
      if (wz > 0) {
        const piv = new THREE.Group();
        piv.position.set(wx, wheelR, wz);
        piv.add(w);
        group.add(piv);
        steerPivots.push(piv);
      } else {
        w.position.set(wx, wheelR, wz);
        group.add(w);
      }
      wheels.push(w);
    }
  }

  return { group, bodyPivot, kind, length: bodyLen + 0.12, width: bodyW + 0.08, wheelRadius: wheelR, wheels, steerPivots, headlightMat, brakeLightMat };
}
