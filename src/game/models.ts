import * as THREE from 'three';
import { SkinId } from './skins';
import { TextureBundle } from './textures';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee?: THREE.Group;
  rightKnee?: THREE.Group;
  shadow: THREE.Mesh;
}

function createRoundedPropGeo(width: number, height: number, depth: number, radius: number): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - r * 0.5),
    bevelEnabled: true,
    bevelThickness: r * 0.35,
    bevelSize: r * 0.35,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geo.center();
  return geo;
}

export function createContactShadow(
  textures: TextureBundle,
  width: number,
  depth: number,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.025;
  mesh.renderOrder = 1;
  return mesh;
}

export function createPlayerRig(textures: TextureBundle, skinId: SkinId = 'default'): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.86; // smooth Pixar hip pivot height
  root.add(body);

  // Per-skin color & material palette
  const skinColors = {
    default: {
      torso: 0x8fb86d,
      trim: 0x769f56,
      sleeve: 0x8fb86d,
      pants: 0x6f9852,
      shoe: 0x222328,
      sole: 0x111215,
      pack: 0x4e7436,
      packTrim: 0x3b5828,
    },
    lab_coat: {
      torso: 0xf8fafc,
      trim: 0x0284c7,
      sleeve: 0xf8fafc,
      pants: 0x1e293b,
      shoe: 0xf1f5f9,
      sole: 0x334155,
      pack: 0x334155,
      packTrim: 0x0f172a,
    },
    sports_kit: {
      torso: 0xdc2626,
      trim: 0xfacc15,
      sleeve: 0xdc2626,
      pants: 0x111827,
      shoe: 0xdc2626,
      sole: 0xfacc15,
      pack: 0x991b1b,
      packTrim: 0xfacc15,
    },
    engineering: {
      torso: 0xea580c,
      trim: 0xe2e8f0,
      sleeve: 0x1d4ed8,
      pants: 0x78553a,
      shoe: 0x451a03,
      sole: 0x1c1917,
      pack: 0x1e293b,
      packTrim: 0xfacc15,
    },
    kente_grad: {
      torso: 0x18181b,
      trim: 0xeab308,
      sleeve: 0x18181b,
      pants: 0x09090b,
      shoe: 0x111111,
      sole: 0x27272a,
      pack: 0x27272a,
      packTrim: 0xeab308,
    },
  }[skinId];

  const torsoMat = new THREE.MeshStandardMaterial({
    color: skinColors.torso,
    roughness: 0.72,
    metalness: 0.03,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: skinColors.trim,
    roughness: 0.62,
    metalness: skinId === 'engineering' ? 0.35 : 0.05,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: skinColors.sleeve,
    roughness: 0.74,
  });
  const undershirtMat = new THREE.MeshStandardMaterial({
    color: skinId === 'lab_coat' ? 0x0284c7 : 0xa1a1aa,
    roughness: 0.76,
  });
  const joggersMat = new THREE.MeshStandardMaterial({
    color: skinColors.pants,
    roughness: 0.8,
    metalness: 0.02,
  });
  const backpackMat = new THREE.MeshStandardMaterial({
    color: skinColors.pack,
    roughness: 0.6,
    metalness: 0.06,
  });
  const backpackStrapMat = new THREE.MeshStandardMaterial({
    color: skinColors.packTrim,
    roughness: 0.72,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x724024,
    roughness: 0.48,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x17120f,
    roughness: 0.9,
  });
  const fadeCapMat = new THREE.MeshStandardMaterial({
    color: 0x261d18,
    roughness: 0.88,
  });
  const sneakerMat = new THREE.MeshStandardMaterial({
    color: skinColors.shoe,
    roughness: 0.4,
    metalness: 0.08,
  });
  const sneakerSoleMat = new THREE.MeshStandardMaterial({
    color: skinColors.sole,
    roughness: 0.65,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
  });

  // 1. Smooth Capsule Torso & Pelvis
  const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 0.3, 14, 24), torsoMat);
  torsoMesh.position.set(0, 0.35, 0);
  torsoMesh.scale.set(1.12, 1.0, 0.78);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  body.add(torsoMesh);

  // Smooth rounded hip base so legs blend seamlessly
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), joggersMat);
  pelvis.position.set(0, 0.08, 0);
  pelvis.scale.set(1.1, 0.75, 0.8);
  pelvis.castShadow = true;
  body.add(pelvis);

  // Skin-specific Torso Details (all smooth capsules/cylinders/tori)
  if (skinId === 'default') {
    // Ribbed rounded hoodie hem
    const waistRib = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.052, 12, 24), trimMat);
    waistRib.rotation.x = Math.PI / 2;
    waistRib.scale.set(1.12, 0.78, 1.0);
    waistRib.position.y = 0.09;
    waistRib.castShadow = true;
    body.add(waistRib);

    // Smooth rounded kangaroo pouch pocket
    const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.14, 10, 18), trimMat);
    pocket.rotation.z = Math.PI / 2;
    pocket.scale.set(0.95, 1.0, 0.55);
    pocket.position.set(0, 0.21, -0.175);
    pocket.castShadow = true;
    body.add(pocket);

    // Soft grey tee collar peek
    const undershirt = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.075, 18), undershirtMat);
    undershirt.position.set(0, 0.64, -0.01);
    body.add(undershirt);

    // Soft rolled hoodie collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.055, 12, 24), torsoMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.635, 0.01);
    collar.castShadow = true;
    body.add(collar);

    // Sculpted rounded hood draped behind the neck
    const hoodCowl = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.15, 12, 20), torsoMat);
    hoodCowl.rotation.z = Math.PI / 2;
    hoodCowl.rotation.x = -0.35;
    hoodCowl.scale.set(1.05, 1.0, 0.85);
    hoodCowl.position.set(0, 0.63, 0.17);
    hoodCowl.castShadow = true;
    body.add(hoodCowl);

    for (const hx of [-0.11, 0.11]) {
      const hoodFold = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), torsoMat);
      hoodFold.position.set(hx, 0.625, 0.12);
      hoodFold.scale.set(0.9, 0.85, 1.05);
      body.add(hoodFold);
    }

    // Rounded drawstrings with sphere aglet tips
    for (const sx of [-0.055, 0.055]) {
      const stringMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.17, 6, 10), trimMat);
      stringMesh.position.set(sx, 0.49, -0.2);
      stringMesh.rotation.z = sx < 0 ? 0.06 : -0.06;
      body.add(stringMesh);

      const aglet = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), whiteMat);
      aglet.position.set(sx, 0.39, -0.205);
      body.add(aglet);
    }
  } else if (skinId === 'lab_coat') {
    const shirtFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 10, 18), undershirtMat);
    shirtFront.scale.set(1.15, 1.0, 0.35);
    shirtFront.position.set(0, 0.41, -0.17);
    body.add(shirtFront);

    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.31, 0.36, 22), torsoMat);
    coatSkirt.scale.set(1.05, 1.0, 0.78);
    coatSkirt.position.set(0, 0.01, 0.01);
    coatSkirt.castShadow = true;
    body.add(coatSkirt);

    for (const lx of [-0.11, 0.11]) {
      const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.26, 8, 14), torsoMat);
      lapel.position.set(lx, 0.45, -0.185);
      lapel.rotation.z = lx < 0 ? 0.14 : -0.14;
      body.add(lapel);
    }

    const labPocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.05, 8, 12), whiteMat);
    labPocket.scale.set(1.1, 1.0, 0.45);
    labPocket.position.set(0.15, 0.38, -0.19);
    body.add(labPocket);
  } else if (skinId === 'sports_kit') {
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.268, 0.11, 22), trimMat);
    stripe.scale.set(1.06, 1.0, 0.78);
    stripe.position.set(0, 0.38, 0);
    body.add(stripe);

    const vCollar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 10, 20), trimMat);
    vCollar.rotation.x = Math.PI / 2;
    vCollar.position.set(0, 0.63, 0);
    body.add(vCollar);
  } else if (skinId === 'engineering') {
    for (const sy of [0.22, 0.42]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.026, 10, 24), trimMat);
      band.rotation.x = Math.PI / 2;
      band.scale.set(1.14, 0.8, 1.0);
      band.position.set(0, sy, 0);
      body.add(band);
    }
    for (const sx of [-0.14, 0.14]) {
      const vBand = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.32, 8, 12), trimMat);
      vBand.position.set(sx, 0.36, -0.165);
      vBand.rotation.x = 0.08;
      body.add(vBand);
    }
  } else if (skinId === 'kente_grad') {
    const gownSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.38, 0.48, 22), torsoMat);
    gownSkirt.scale.set(1.06, 1.0, 0.82);
    gownSkirt.position.set(0, -0.04, 0);
    gownSkirt.castShadow = true;
    body.add(gownSkirt);

    const kenteRed = new THREE.MeshStandardMaterial({ color: 0xce1126, roughness: 0.48 });
    const kenteGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 });
    const kenteGreen = new THREE.MeshStandardMaterial({ color: 0x006b3f, roughness: 0.48 });

    for (const sx of [-0.125, 0.125]) {
      const stole = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.42, 8, 14), kenteGold);
      stole.scale.set(1.1, 1.0, 0.45);
      stole.position.set(sx, 0.35, -0.175);
      body.add(stole);

      const stripeR = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 8, 14), kenteRed);
      stripeR.rotation.x = Math.PI / 2;
      stripeR.scale.set(1.1, 0.55, 1.0);
      stripeR.position.set(sx, 0.24, -0.175);
      body.add(stripeR);

      const stripeG = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 8, 14), kenteGreen);
      stripeG.rotation.x = Math.PI / 2;
      stripeG.scale.set(1.1, 0.55, 1.0);
      stripeG.position.set(sx, 0.46, -0.175);
      body.add(stripeG);
    }
  }

  // 2. Smooth Rounded Green Backpack (on +Z back side)
  if (skinId !== 'kente_grad') {
    const packMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.22, 12, 20), backpackMat);
    packMain.scale.set(1.15, 1.0, 0.68);
    packMain.position.set(0, 0.36, 0.235);
    packMain.castShadow = true;
    body.add(packMain);

    const packPocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.09, 10, 16), backpackStrapMat);
    packPocket.scale.set(1.22, 0.9, 0.56);
    packPocket.position.set(0, 0.25, 0.335);
    packPocket.castShadow = true;
    body.add(packPocket);

    const packLoop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.014, 8, 14), backpackStrapMat);
    packLoop.position.set(0, 0.57, 0.24);
    body.add(packLoop);

    for (const sx of [-0.15, 0.15]) {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.026, 8, 18, Math.PI * 1.1), backpackStrapMat);
      strap.rotation.y = Math.PI / 2;
      strap.rotation.z = -Math.PI * 0.05;
      strap.position.set(sx, 0.39, 0.04);
      body.add(strap);
    }
  }

  // 3. Cute Rounded Pixar Head + Big Eyes + Curly Sphere Afro
  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.08, 10, 16), skinMat);
  neck.position.y = 0.03;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.245, 28, 24), skinMat);
  skull.position.y = 0.265;
  skull.scale.set(1.0, 1.04, 0.98);
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  for (const ex of [-0.238, 0.238]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), skinMat);
    ear.position.set(ex, 0.255, 0.02);
    ear.scale.set(0.62, 1.0, 0.8);
    head.add(ear);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 12), skinMat);
  nose.position.set(0, 0.22, -0.238);
  nose.scale.set(1.25, 0.88, 0.95);
  head.add(nose);

  // Cute curved smiling mouth (smooth torus arc)
  const smileMat = new THREE.MeshStandardMaterial({ color: 0x3b180e, roughness: 0.6 });
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 8, 16, Math.PI * 0.78), smileMat);
  smile.position.set(0, 0.18, -0.215);
  smile.rotation.z = Math.PI + Math.PI * 0.11;
  head.add(smile);

  const irisMat = new THREE.MeshStandardMaterial({ color: 0x3b1d0e, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0a0908, roughness: 0.12 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x16110e, roughness: 0.82 });

  // Big cartoon eyes in front (-Z) with white sclera, warm iris, black pupil & catchlight
  for (const ex of [-0.084, 0.084]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 16), whiteMat);
    sclera.position.set(ex, 0.28, -0.205);
    sclera.scale.set(1.05, 1.15, 0.58);
    head.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 14), irisMat);
    iris.position.set(ex, 0.278, -0.222);
    iris.scale.set(1.0, 1.1, 0.58);
    head.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 12), pupilMat);
    pupil.position.set(ex, 0.278, -0.232);
    pupil.scale.set(1.0, 1.05, 0.62);
    head.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), whiteMat);
    catchlight.position.set(ex - 0.01, 0.292, -0.241);
    head.add(catchlight);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.058, 6, 10), browMat);
    brow.position.set(ex, 0.352, -0.214);
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? 0.1 : -0.1);
    head.add(brow);
  }

  // Tapered fade base + lush curly black hair made of many small spheres
  const fadeCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.246, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    fadeCapMat,
  );
  fadeCap.position.set(0, 0.28, 0.02);
  fadeCap.rotation.x = 0.22;
  head.add(fadeCap);

  const curlCrown: [number, number, number, number][] = [
    // Top crown layer
    [0, 0.5, 0, 0.095],
    [-0.085, 0.495, -0.02, 0.085],
    [0.085, 0.495, -0.02, 0.085],
    [-0.055, 0.48, -0.11, 0.082],
    [0.055, 0.48, -0.11, 0.082],
    [0, 0.485, -0.145, 0.078],
    // Forehead curls
    [-0.12, 0.455, -0.095, 0.074],
    [0.12, 0.455, -0.095, 0.074],
    [-0.09, 0.435, -0.165, 0.068],
    [0.09, 0.435, -0.165, 0.068],
    [-0.03, 0.455, -0.185, 0.066],
    [0.03, 0.455, -0.185, 0.066],
    // Side & temple curls
    [-0.155, 0.445, -0.015, 0.08],
    [0.155, 0.445, -0.015, 0.08],
    [-0.17, 0.39, -0.06, 0.066],
    [0.17, 0.39, -0.06, 0.066],
    [-0.165, 0.405, 0.06, 0.076],
    [0.165, 0.405, 0.06, 0.076],
    // Upper back & crown curls
    [-0.11, 0.47, 0.095, 0.085],
    [0.11, 0.47, 0.095, 0.085],
    [0, 0.49, 0.11, 0.09],
    [-0.075, 0.42, 0.165, 0.08],
    [0.075, 0.42, 0.165, 0.08],
    [0, 0.43, 0.18, 0.082],
    // Lower back curls
    [-0.12, 0.35, 0.165, 0.07],
    [0.12, 0.35, 0.165, 0.07],
    [-0.055, 0.34, 0.2, 0.072],
    [0.055, 0.34, 0.2, 0.072],
    [0, 0.29, 0.21, 0.066],
  ];
  for (const [cx, cy, cz, cr] of curlCrown) {
    const curl = new THREE.Mesh(new THREE.SphereGeometry(cr, 12, 10), hairMat);
    curl.position.set(cx, cy, cz);
    curl.castShadow = true;
    head.add(curl);
  }

  // Skin-specific Headwear (smooth rounded geometry)
  if (skinId === 'lab_coat') {
    const goggleLensMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.1,
      metalness: 0.25,
      transparent: true,
      opacity: 0.72,
    });
    const goggleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.018, 8, 24), trimMat);
    goggleStrap.rotation.x = Math.PI / 2 - 0.14;
    goggleStrap.position.set(0, 0.38, 0.01);
    head.add(goggleStrap);

    const goggleVisor = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.2, 10, 16), goggleLensMat);
    goggleVisor.rotation.z = Math.PI / 2;
    goggleVisor.scale.set(1.0, 1.0, 0.65);
    goggleVisor.position.set(0, 0.385, -0.22);
    head.add(goggleVisor);
  } else if (skinId === 'sports_kit') {
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.03, 10, 24), trimMat);
    headband.rotation.x = Math.PI / 2 - 0.14;
    headband.position.set(0, 0.365, 0.01);
    head.add(headband);
  } else if (skinId === 'engineering') {
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.12 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.275, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      helmetMat,
    );
    dome.position.set(0, 0.37, 0);
    dome.castShadow = true;
    head.add(dome);

    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.032, 24), helmetMat);
    brim.position.set(0, 0.37, -0.04);
    head.add(brim);
  } else if (skinId === 'kente_grad') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.68 });
    const tasselMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.3 });

    const capBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.11, 20), capMat);
    capBase.position.set(0, 0.49, 0);
    head.add(capBase);

    const boardGeo = createRoundedPropGeo(0.46, 0.46, 0.03, 0.04);
    boardGeo.rotateX(Math.PI / 2);
    const board = new THREE.Mesh(boardGeo, capMat);
    board.position.set(0, 0.55, 0);
    board.rotation.y = Math.PI / 4;
    board.castShadow = true;
    head.add(board);

    const button = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), tasselMat);
    button.position.set(0, 0.57, 0);
    head.add(button);

    const tassel = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.16, 6, 10), tasselMat);
    tassel.position.set(0.21, 0.45, -0.14);
    head.add(tassel);
  }

  // 4. Smooth Capsule Arms with Shoulder Spheres & Rounded Hands
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.335, 0.56, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), sleeveMat);
    shoulder.castShadow = true;
    armPivot.add(shoulder);

    const isShortSleeve = skinId === 'sports_kit';
    if (isShortSleeve) {
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.1, 10, 16), sleeveMat);
      sleeve.position.y = -0.09;
      sleeve.castShadow = true;
      armPivot.add(sleeve);

      const armSkin = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 10, 16), skinMat);
      armSkin.position.y = -0.27;
      armSkin.castShadow = true;
      armPivot.add(armSkin);
    } else {
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.26, 10, 18), sleeveMat);
      sleeve.position.y = -0.19;
      sleeve.castShadow = true;
      armPivot.add(sleeve);

      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 10, 18), trimMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.355;
      armPivot.add(cuff);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), skinMat);
    hand.position.y = -0.43;
    hand.scale.set(0.95, 1.05, 0.95);
    hand.castShadow = true;
    armPivot.add(hand);

    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
    thumb.position.set(-side * 0.042, -0.41, -0.038);
    armPivot.add(thumb);

    body.add(armPivot);
    return armPivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // 5. Smooth Articulated Capsule Legs & Rounded Sneakers
  const buildLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.145, 0.04, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), joggersMat);
    hipCap.position.y = -0.02;
    legPivot.add(hipCap);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.104, 0.2, 10, 18), joggersMat);
    thigh.position.y = -0.17;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.36, 0);
    legPivot.add(kneePivot);

    if (skinId === 'sports_kit') {
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.074, 0.14, 10, 16), skinMat);
      calf.position.y = -0.12;
      calf.castShadow = true;
      kneePivot.add(calf);

      const sock = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.11, 10, 16), whiteMat);
      sock.position.y = -0.29;
      kneePivot.add(sock);
    } else {
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.21, 10, 18), joggersMat);
      calf.position.y = -0.175;
      calf.castShadow = true;
      kneePivot.add(calf);

      const ankleCuff = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 10, 18), joggersMat);
      ankleCuff.rotation.x = Math.PI / 2;
      ankleCuff.position.y = -0.35;
      kneePivot.add(ankleCuff);
    }

    // Smooth rounded sneaker (Capsule + Sphere toe + rounded sole)
    const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.13, 10, 18), sneakerMat);
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.scale.set(0.95, 1.0, 0.72);
    shoeBody.position.set(0, -0.43, -0.045);
    shoeBody.castShadow = true;
    kneePivot.add(shoeBody);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 12), sneakerMat);
    toeCap.scale.set(0.95, 0.7, 1.05);
    toeCap.position.set(0, -0.44, -0.125);
    toeCap.castShadow = true;
    kneePivot.add(toeCap);

    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.14, 8, 16), sneakerSoleMat);
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.0, 1.0, 0.34);
    sole.position.set(0, -0.485, -0.05);
    kneePivot.add(sole);

    body.add(legPivot);
    return { hip: legPivot, knee: kneePivot };
  };

  const leftLegBuilt = buildLeg(-1);
  const rightLegBuilt = buildLeg(1);

  const shadow = createContactShadow(textures, 1.2, 1.2);
  root.add(shadow);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg: leftLegBuilt.hip,
    rightLeg: rightLegBuilt.hip,
    leftKnee: leftLegBuilt.knee,
    rightKnee: rightLegBuilt.knee,
    shadow,
  };
}

export function createLecturerRig(textures: TextureBundle): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 1.0; // Tall man stature
  root.add(body);

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x172554, // Dark blue suit
    roughness: 0.68,
    metalness: 0.06,
  });
  const suitDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.74,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.5,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.42,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0x5c331c,
    roughness: 0.5,
  });
  const glassesFrameMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.85,
    roughness: 0.18,
  });
  const glassLensMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.22,
    metalness: 0.18,
  });
  const bagLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x6b3a1e,
    roughness: 0.52,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.85,
    roughness: 0.22,
  });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 });

  // 1. Dark Blue Suit as Smooth Capsule + Tailored Lapels
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.38, 14, 24), suitMat);
  torso.position.y = 0.39;
  torso.scale.set(1.12, 1.0, 0.78);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 14), suitDarkMat);
  pelvis.position.set(0, 0.08, 0);
  pelvis.scale.set(1.12, 0.75, 0.8);
  body.add(pelvis);

  // White Shirt Bib & Collar (facing -Z)
  const shirtFront = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 10, 18), shirtMat);
  shirtFront.scale.set(1.15, 1.0, 0.36);
  shirtFront.position.set(0, 0.52, -0.175);
  body.add(shirtFront);

  const shirtCollar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 10, 20), shirtMat);
  shirtCollar.rotation.x = Math.PI / 2;
  shirtCollar.position.set(0, 0.71, 0);
  body.add(shirtCollar);

  // Suit lapels & brass buttons
  for (const lx of [-0.095, 0.095]) {
    const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.26, 8, 14), suitMat);
    lapel.position.set(lx, 0.52, -0.195);
    lapel.rotation.z = lx < 0 ? 0.16 : -0.16;
    body.add(lapel);
  }
  for (const by of [0.27, 0.17]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), brassMat);
    btn.position.set(0, by, -0.222);
    body.add(btn);
  }

  // Tie as Flattened Cone + Knot
  const tieKnot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), tieMat);
  tieKnot.scale.set(1.0, 0.95, 0.65);
  tieKnot.position.set(0, 0.635, -0.215);
  body.add(tieKnot);

  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.054, 0.34, 16), tieMat);
  tie.rotation.x = Math.PI;
  tie.scale.set(1.0, 1.0, 0.26);
  tie.position.set(0, 0.445, -0.22);
  body.add(tie);

  // 2. Rounded Head + Glasses (Torus + Transparent Circles) + Angry Expression
  const head = new THREE.Group();
  head.position.set(0, 0.76, 0);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.08, 10, 16), skinMat);
  neck.position.y = 0.03;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 28, 22), skinMat);
  skull.position.y = 0.255;
  skull.scale.set(0.98, 1.06, 0.98);
  skull.castShadow = true;
  skull.receiveShadow = true;
  head.add(skull);

  for (const ex of [-0.225, 0.225]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), skinMat);
    ear.position.set(ex, 0.25, 0.015);
    ear.scale.set(0.6, 1.0, 0.8);
    head.add(ear);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
  nose.position.set(0, 0.225, -0.225);
  nose.scale.set(1.05, 1.05, 1.1);
  head.add(nose);

  // Neatly trimmed rounded hair (side/back/crown spheres)
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.82 });
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.234, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.46),
    hairMat,
  );
  hairTop.position.set(0, 0.275, 0.035);
  hairTop.rotation.x = 0.22;
  head.add(hairTop);

  // Angry eyes, furrowed capsule brows & yelling rounded mouth
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.15 });
  const browMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.78 });

  for (const ex of [-0.078, 0.078]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), whiteMat);
    sclera.position.set(ex, 0.268, -0.198);
    sclera.scale.set(1.05, 1.0, 0.58);
    head.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.019, 12, 10), pupilMat);
    pupil.position.set(ex, 0.266, -0.218);
    head.add(pupil);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.068, 6, 10), browMat);
    brow.position.set(ex, 0.326, -0.205);
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? -0.3 : 0.3);
    head.add(brow);
  }

  const mouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.6 }),
  );
  mouth.scale.set(1.25, 0.72, 0.45);
  mouth.position.set(0, 0.145, -0.208);
  head.add(mouth);

  // Glasses: Torus frames + Transparent Circle lenses + Cylinder bridge & arms
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.048, 8), glassesFrameMat);
  bridge.rotation.z = Math.PI / 2;
  bridge.position.set(0, 0.272, -0.236);
  head.add(bridge);

  for (const gx of [-0.078, 0.078]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 10, 24), glassesFrameMat);
    rim.position.set(gx, 0.268, -0.234);
    head.add(rim);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.052, 24), glassLensMat);
    lens.position.set(gx, 0.268, -0.234);
    head.add(lens);

    const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.19, 8), glassesFrameMat);
    temple.rotation.x = Math.PI / 2;
    temple.position.set(gx + (gx < 0 ? -0.055 : 0.055), 0.268, -0.14);
    head.add(temple);
  }

  // 3. Swinging Smooth Capsule Arms + Brown Bag + Beveled Books
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.37, 0.62, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), suitMat);
    shoulder.castShadow = true;
    armPivot.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.34, 10, 18), suitMat);
    sleeve.position.y = -0.24;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 8, 16), shirtMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.44;
    armPivot.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), skinMat);
    hand.position.y = -0.5;
    hand.castShadow = true;
    armPivot.add(hand);

    body.add(armPivot);
    return armPivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Brown Leather Bag held in Left Hand (smooth rounded Extrude + Torus handle)
  const bagGroup = new THREE.Group();
  bagGroup.position.set(-0.04, -0.62, -0.02);

  const bagBody = new THREE.Mesh(createRoundedPropGeo(0.16, 0.26, 0.34, 0.04), bagLeatherMat);
  bagBody.castShadow = true;
  bagGroup.add(bagBody);

  const bagFlap = new THREE.Mesh(createRoundedPropGeo(0.175, 0.13, 0.345, 0.03), bagLeatherMat);
  bagFlap.position.set(0, 0.075, 0);
  bagGroup.add(bagFlap);

  const bagHandle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.016, 8, 16, Math.PI), bagLeatherMat);
  bagHandle.rotation.y = Math.PI / 2;
  bagHandle.position.set(0, 0.13, 0);
  bagGroup.add(bagHandle);

  const buckle = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), brassMat);
  buckle.position.set(-0.085, 0.02, 0);
  bagGroup.add(buckle);

  leftArm.add(bagGroup);

  // Stack of Beveled Books held in Right Hand (no BoxGeometry)
  const bookColors = [0xb91c1c, 0x15803d, 0xca8a04];
  const bookCoverGeo = createRoundedPropGeo(0.24, 0.055, 0.3, 0.015);
  const bookPagesGeo = createRoundedPropGeo(0.21, 0.04, 0.27, 0.01);
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.85 });

  bookColors.forEach((col, i) => {
    const book = new THREE.Mesh(
      bookCoverGeo,
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.58 }),
    );
    book.position.set(-0.02, -0.44 + i * 0.062, -0.14);
    book.rotation.y = (i - 1) * 0.1;
    book.castShadow = true;
    rightArm.add(book);

    const pages = new THREE.Mesh(bookPagesGeo, pageMat);
    pages.position.set(-0.03, -0.44 + i * 0.062, -0.14);
    pages.rotation.y = (i - 1) * 0.1;
    rightArm.add(pages);
  });

  // 4. Articulated Tall Suit Legs & Polished Rounded Dress Shoes
  const buildLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group } => {
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.16, 0.04, 0);

    const hipCap = new THREE.Mesh(new THREE.SphereGeometry(0.112, 14, 12), suitDarkMat);
    hipCap.position.y = -0.02;
    legPivot.add(hipCap);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.104, 0.26, 10, 18), suitDarkMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.43, 0);
    legPivot.add(kneePivot);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.25, 10, 18), suitDarkMat);
    calf.position.y = -0.2;
    calf.castShadow = true;
    kneePivot.add(calf);

    const shoeBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.15, 10, 18), shoeMat);
    shoeBody.rotation.x = Math.PI / 2;
    shoeBody.scale.set(0.92, 1.0, 0.68);
    shoeBody.position.set(0, -0.5, -0.055);
    shoeBody.castShadow = true;
    kneePivot.add(shoeBody);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.074, 14, 12), shoeMat);
    toeCap.scale.set(0.9, 0.68, 1.1);
    toeCap.position.set(0, -0.51, -0.14);
    kneePivot.add(toeCap);

    body.add(legPivot);
    return { hip: legPivot, knee: kneePivot };
  };

  const leftLegBuilt = buildLeg(-1);
  const rightLegBuilt = buildLeg(1);

  const shadow = createContactShadow(textures, 1.3, 1.3);
  root.add(shadow);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg: leftLegBuilt.hip,
    rightLeg: rightLegBuilt.hip,
    leftKnee: leftLegBuilt.knee,
    rightKnee: rightLegBuilt.knee,
    shadow,
  };
}

// ---------- OBSTACLES ----------

export function createTrotroObstacle(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    map: textures.trotroSide,
    roughness: 0.38,
    metalness: 0.15,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.42 });
  const frontMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.35, metalness: 0.15 });
  const blueTrimMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.12, metalness: 0.45 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.22 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.9,
  });

  // Main van hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.65, 4.4), bodyMat);
  hull.position.set(0, 1.2, 0);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Lower blue bumper skirt
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.32, 4.52), blueTrimMat);
  bumper.position.set(0, 0.45, 0);
  group.add(bumper);

  // Front hood & cabin facing +Z (toward approaching player)
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.85, 0.55), frontMat);
  nose.position.set(0, 0.86, 2.25);
  nose.castShadow = true;
  group.add(nose);

  // Front windshield
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.64, 0.08), glassMat);
  windshield.position.set(0, 1.54, 2.21);
  windshield.rotation.x = -0.14;
  group.add(windshield);

  // Side windows
  for (const sx of [-1.03, 1.03]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 3.3), glassMat);
    win.position.set(sx, 1.5, -0.1);
    group.add(win);
  }

  // Destination sign board on front forehead ("LEGON - MADINA")
  const destBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.45, 0.3, 0.08),
    new THREE.MeshStandardMaterial({ map: textures.trotroDestination, roughness: 0.3 }),
  );
  destBoard.position.set(0, 1.98, 2.22);
  group.add(destBoard);

  // Roof + Luggage rack
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 4.3), roofMat);
  roof.position.set(0, 2.08, 0);
  group.add(roof);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 2.8), rimMat);
  rack.position.set(0, 2.22, -0.35);
  group.add(rack);

  // Headlights
  for (const hx of [-0.72, 0.72]) {
    const light = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), headlightMat);
    light.rotation.x = Math.PI / 2;
    light.position.set(hx, 0.76, 2.52);
    group.add(light);
  }

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12);
  hubGeo.rotateZ(Math.PI / 2);

  for (const wx of [-0.98, 0.98]) {
    for (const wz of [-1.45, 1.45]) {
      const tire = new THREE.Mesh(wheelGeo, tireMat);
      tire.position.set(wx, 0.36, wz);
      tire.castShadow = true;
      group.add(tire);

      const hub = new THREE.Mesh(hubGeo, rimMat);
      hub.position.set(wx, 0.36, wz);
      group.add(hub);
    }
  }

  const shadow = createContactShadow(textures, 2.45, 4.9);
  group.add(shadow);
  return group;
}

export function createWoodenBarrierObstacle(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const stripeMat = new THREE.MeshStandardMaterial({ map: textures.hazardStripes, roughness: 0.65 });

  // Two A-frame supports
  for (const sx of [-0.82, 0.82]) {
    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.02, 0.12), woodMat);
    frontLeg.position.set(sx, 0.48, 0.18);
    frontLeg.rotation.x = -0.22;
    frontLeg.castShadow = true;
    group.add(frontLeg);

    const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.02, 0.12), woodMat);
    backLeg.position.set(sx, 0.48, -0.18);
    backLeg.rotation.x = 0.22;
    backLeg.castShadow = true;
    group.add(backLeg);
  }

  // Two horizontal wooden warning rails
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.24, 0.12), stripeMat);
  topRail.position.set(0, 0.86, 0);
  topRail.castShadow = true;
  group.add(topRail);

  const midRail = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 0.1), woodMat);
  midRail.position.set(0, 0.48, 0);
  midRail.castShadow = true;
  group.add(midRail);

  const shadow = createContactShadow(textures, 2.25, 0.9);
  group.add(shadow);
  return group;
}

export function createPotholeObstacle(): THREE.Group {
  const group = new THREE.Group();

  // Outer broken asphalt rim (slightly raised)
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    roughness: 0.94,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.06, 0.08, 18), rimMat);
  rim.scale.set(1.05, 1, 0.88);
  rim.position.y = 0.04;
  group.add(rim);

  // Dark inner crater floor
  const holeMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const crater = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.06, 16), holeMat);
  crater.scale.set(1.05, 1, 0.88);
  crater.position.y = 0.055;
  group.add(crater);

  // Glossy muddy rainwater puddle inside
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x3f2e21,
    roughness: 0.1,
    metalness: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.58, 16), puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(1.05, 0.88, 1);
  puddle.position.y = 0.09;
  group.add(puddle);

  // 5 small broken gravel chunks around rim
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.92 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12 + (i % 2) * 0.05, 0), rockMat);
    chunk.position.set(Math.cos(a) * 0.9, 0.08, Math.sin(a) * 0.78);
    chunk.rotation.set(i, i * 0.7, 0);
    group.add(chunk);
  }

  return group;
}

export function createLowBarrierObstacle(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45, metalness: 0.35 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.4 });
  const beamMat = new THREE.MeshStandardMaterial({ map: textures.hazardStripes, roughness: 0.5 });

  // Side uprights with heavy footplates (clear gap in center from y=0 to y=1.12 to SLIDE under!)
  for (const sx of [-1.05, 1.05]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.45), baseMat);
    foot.position.set(sx, 0.05, 0);
    group.add(foot);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 2.05, 10), postMat);
    pole.position.set(sx, 1.025, 0);
    pole.castShadow = true;
    group.add(pole);
  }

  // Overhead crossbar beam (y = 1.15 to 1.65)
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.42, 0.18), beamMat);
  crossBeam.position.set(0, 1.4, 0);
  crossBeam.castShadow = true;
  group.add(crossBeam);

  // Top red warning rail
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.12, 0.22), postMat);
  topCap.position.set(0, 1.98, 0);
  group.add(topCap);

  const shadow = createContactShadow(textures, 2.4, 0.7);
  group.add(shadow);
  return group;
}

// ---------- COLLECTIBLES ----------

export function createCoinCollectible(): THREE.Group {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.92,
    roughness: 0.16,
    emissive: 0x854d0e,
    emissiveIntensity: 0.28,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    metalness: 0.88,
    roughness: 0.22,
    emissive: 0xa16207,
    emissiveIntensity: 0.25,
  });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 20), goldMat);
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  group.add(disc);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 10, 20), innerMat);
  group.add(rim);

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.13), innerMat);
  core.rotation.z = Math.PI / 4;
  group.add(core);

  return group;
}

export function createPastQuestionsCollectible(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({
    map: textures.pastQuestions,
    roughness: 0.45,
    emissive: 0x14532d,
    emissiveIntensity: 0.18,
  });
  const pagesMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.85 });
  const spineMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });

  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.16), pagesMat);
  pages.castShadow = true;
  group.add(pages);

  const frontCover = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78), coverMat);
  frontCover.position.z = 0.085;
  group.add(frontCover);

  const backCover = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.78), coverMat);
  backCover.position.z = -0.085;
  backCover.rotation.y = Math.PI;
  group.add(backCover);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.79, 0.18), spineMat);
  spine.position.x = -0.3;
  group.add(spine);

  return group;
}

export function createPureWaterCollectible(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const pouchMat = new THREE.MeshPhysicalMaterial({
    map: textures.pureWater,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    emissive: 0x0284c7,
    emissiveIntensity: 0.22,
  });
  const sealMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.3,
    transparent: true,
    opacity: 0.88,
  });

  // Pillowy water sachet
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.24), pouchMat);
  pouch.scale.set(1, 1, 0.95);
  pouch.castShadow = true;
  group.add(pouch);

  // Crimped top & bottom plastic seals
  for (const sy of [-0.39, 0.39]) {
    const crimp = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.06), sealMat);
    crimp.position.y = sy;
    group.add(crimp);
  }

  return group;
}

// ---------- UNIVERSITY OF GHANA CAMPUS ARCHITECTURE ----------

export function createAkuafoHall(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7f2e7, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.74 }); // Classic Legon terracotta roof
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.75 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.2 });
  const balconyMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.8 });

  // Main 2-story hall wing
  const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(8.5, 8.2, 18), wallMat);
  mainBlock.position.set(0, 4.1, 0);
  mainBlock.castShadow = true;
  mainBlock.receiveShadow = true;
  group.add(mainBlock);

  // Pitched terracotta roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.8, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.0, 1.0, 2.05);
  roof.position.set(0, 9.6, 0);
  group.add(roof);

  // Front verandah colonnade facing the road (+X side since Akuafo Hall is on left)
  const verandahFloor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.32, 17.8), balconyMat);
  verandahFloor.position.set(5.1, 4.0, 0);
  group.add(verandahFloor);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 17.8), trimMat);
  rail.position.set(6.0, 4.6, 0);
  group.add(rail);

  // Colonnade pillars along verandah
  for (let pz = -7.5; pz <= 7.5; pz += 3.0) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 8.0, 0.45), wallMat);
    pillar.position.set(5.9, 4.0, pz);
    pillar.castShadow = true;
    group.add(pillar);
  }

  // Dormitory windows
  for (let wz = -6.0; wz <= 6.0; wz += 3.0) {
    for (const wy of [2.2, 5.8]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.4, 1.3), windowMat);
      win.position.set(4.28, wy, wz);
      group.add(win);
    }
  }

  // Hall signboard (hidden until player enters that campus area)
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.75, 7.2),
    new THREE.MeshStandardMaterial({ map: textures.akuafoSign, roughness: 0.45 }),
  );
  sign.position.set(6.15, 7.35, 0);
  sign.rotation.y = 0;
  sign.visible = false;
  group.add(sign);
  group.userData.signMesh = sign;

  return group;
}

export function createLectureHall(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.8 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65 });
  const louverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18, metalness: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.72 });

  // Main academic block
  const block = new THREE.Mesh(new THREE.BoxGeometry(9.0, 9.2, 18), wallMat);
  block.position.set(0, 4.6, 0);
  block.castShadow = true;
  block.receiveShadow = true;
  group.add(block);

  // Green & gold modernist roof overhang
  const overhang = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.65, 19), roofMat);
  overhang.position.set(-0.4, 9.5, 0);
  group.add(overhang);

  // Portico steps facing road (-X side since Lecture Hall is on right)
  const portico = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 7.0), louverMat);
  portico.position.set(-5.4, 0.275, 0);
  group.add(portico);

  // Tall academic columns & brise-soleil louvers
  for (let lz = -7.2; lz <= 7.2; lz += 2.4) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.6, 0.26), louverMat);
    fin.position.set(-4.85, 4.4, lz);
    fin.castShadow = true;
    group.add(fin);
  }

  // Continuous horizontal window bands
  for (const wy of [2.5, 5.8]) {
    const glassBand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 15.6), glassMat);
    glassBand.position.set(-4.52, wy, 0);
    group.add(glassBand);
  }

  // Academic blue frieze + "LECTURE HALL" Signboard
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 18.1), accentMat);
  frieze.position.set(-4.65, 8.5, 0);
  group.add(frieze);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.75, 7.2),
    new THREE.MeshStandardMaterial({ map: textures.lectureSign, roughness: 0.42 }),
  );
  sign.position.set(-5.1, 7.6, 0);
  sign.visible = false;
  group.add(sign);
  group.userData.signMesh = sign;

  return group;
}

export function createPalmTree(): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.92 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x2f7a32,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });

  // Ringed slightly curved trunk
  const segments = 7;
  let curY = 0;
  let curX = 0;
  for (let i = 0; i < segments; i++) {
    const rBottom = 0.28 - i * 0.022;
    const rTop = 0.26 - i * 0.022;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, 0.95, 8), trunkMat);
    curX += i * 0.025;
    seg.position.set(curX, curY + 0.45, 0);
    seg.rotation.z = -i * 0.025;
    seg.castShadow = true;
    group.add(seg);
    curY += 0.88;
  }

  // Coconuts cluster under crown
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.85 });
  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), cocoMat);
    coco.position.set(curX + Math.cos(ca) * 0.22, curY - 0.1, Math.sin(ca) * 0.22);
    group.add(coco);
  }

  // 8 Arching Palm Fronds
  const crown = new THREE.Group();
  crown.position.set(curX, curY, 0);
  for (let f = 0; f < 8; f++) {
    const frondGroup = new THREE.Group();
    frondGroup.rotation.y = (f / 8) * Math.PI * 2 + (f % 2) * 0.15;
    frondGroup.rotation.z = -0.35 - (f % 2) * 0.18;

    const leaf1 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.3, 4), frondMat);
    leaf1.rotation.z = -Math.PI / 2;
    leaf1.scale.set(0.22, 1, 0.85);
    leaf1.position.set(1.15, 0.1, 0);
    frondGroup.add(leaf1);

    const leafTip = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.5, 4), frondMat);
    leafTip.rotation.z = -Math.PI / 2 - 0.35;
    leafTip.scale.set(0.18, 1, 0.75);
    leafTip.position.set(2.45, -0.3, 0);
    frondGroup.add(leafTip);

    crown.add(frondGroup);
  }
  group.add(crown);
  return group;
}

export interface AnimatedFlag {
  group: THREE.Group;
  cloth: THREE.Mesh;
  basePositions: Float32Array;
}

export function createGhanaFlag(textures: TextureBundle): AnimatedFlag {
  const group = new THREE.Group();
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.72, roughness: 0.25 });
  const goldBallMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.18 });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.58, 0.45, 12), plinthMat);
  plinth.position.y = 0.225;
  group.add(plinth);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 6.8, 10), poleMat);
  pole.position.y = 3.6;
  pole.castShadow = true;
  group.add(pole);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), goldBallMat);
  finial.position.y = 7.05;
  group.add(finial);

  const clothGeo = new THREE.PlaneGeometry(2.6, 1.7, 14, 6);
  // Shift cloth so left edge attaches to flagpole at x=0
  clothGeo.translate(1.32, 0, 0);
  const basePositions = new Float32Array(clothGeo.attributes.position.array);

  const clothMat = new THREE.MeshStandardMaterial({
    map: textures.ghanaFlag,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  cloth.position.set(0, 6.05, 0);
  cloth.castShadow = true;
  group.add(cloth);

  return { group, cloth, basePositions };
}

export function createSpectatorStudent(shirtColor: number, pantsColor: number, faceTowardRoadX: number): THREE.Group {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.52 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181512, roughness: 0.88 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f0d0c, roughness: 0.15 });

  // Smooth capsule legs + rounded shoes
  for (const lx of [-0.115, 0.115]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.54, 8, 14), pantsMat);
    leg.position.set(lx, 0.4, 0);
    leg.castShadow = true;
    group.add(leg);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.1, 8, 12), shoeMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.scale.set(0.95, 1.0, 0.7);
    shoe.position.set(lx, 0.055, 0.04);
    group.add(shoe);
  }

  // Smooth capsule torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.205, 0.26, 10, 18), shirtMat);
  torso.scale.set(1.08, 1.0, 0.78);
  torso.position.y = 1.02;
  torso.castShadow = true;
  group.add(torso);

  // Rounded head + eyes + curly sphere hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), skinMat);
  head.position.y = 1.48;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.186, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.y = 1.5;
  group.add(hair);

  for (const [cx, cy, cz] of [
    [0, 1.66, 0],
    [-0.08, 1.64, 0.03],
    [0.08, 1.64, 0.03],
    [0, 1.63, -0.07],
  ]) {
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hairMat);
    curl.position.set(cx, cy, cz);
    group.add(curl);
  }

  for (const ex of [-0.062, 0.062]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), whiteMat);
    eye.position.set(ex, 1.49, 0.155);
    eye.scale.set(1.0, 1.1, 0.6);
    group.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), pupilMat);
    pupil.position.set(ex, 1.49, 0.172);
    group.add(pupil);
  }

  // Smooth capsule cheering arm + resting arm + sphere hands
  const cheerArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.3, 8, 14), shirtMat);
  cheerArm.position.set(0.27, 1.38, 0);
  cheerArm.rotation.z = -0.55;
  group.add(cheerArm);

  const cheerHand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
  cheerHand.position.set(0.12, 0.21, 0);
  cheerArm.add(cheerHand);
  group.userData.cheerArm = cheerArm;

  const restArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 8, 14), shirtMat);
  restArm.position.set(-0.27, 1.03, 0);
  restArm.rotation.z = 0.18;
  group.add(restArm);

  const restHand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
  restHand.position.set(0, -0.2, 0);
  restArm.add(restHand);

  // Face toward the road
  group.rotation.y = faceTowardRoadX > 0 ? Math.PI / 2 : -Math.PI / 2;
  return group;
}

export function createCampusGate(signTexture: THREE.Texture, pillarColor: number): THREE.Group {
  const group = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({ color: pillarColor, roughness: 0.65 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 });
  const signMat = new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.4 });

  // Tall columns on either side of the 3-lane road (outside sidewalks at x = ±5.4)
  for (const sx of [-5.4, 5.4]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 1.1), baseMat);
    plinth.position.set(sx, 0.3, 0);
    group.add(plinth);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.78, 5.6, 0.78), pillarMat);
    col.position.set(sx, 3.1, 0);
    col.castShadow = true;
    group.add(col);
  }

  // Overhead span beam + Campus Name Signboard facing approaching player (+Z)
  const span = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.7, 0.6), pillarMat);
  span.position.set(0, 5.85, 0);
  span.castShadow = true;
  group.add(span);

  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.45), signMat);
  signFace.position.set(0, 5.85, 0.32);
  group.add(signFace);

  return group;
}

