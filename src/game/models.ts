import * as THREE from 'three';
import { CharacterId, isOutfitId, OutfitId, SkinId } from './skins';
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

export function createPlayerRig(
  textures: TextureBundle,
  characterOrSkinId: SkinId = 'default',
  explicitOutfitId?: OutfitId,
): CharacterRig {
  // Support both (textures, characterId, outfitId) and legacy (textures, skinId)
  let resolvedChar: CharacterId = 'default';
  let resolvedOutfit: OutfitId = 'none';
  if (explicitOutfitId !== undefined) {
    resolvedChar = isOutfitId(characterOrSkinId) ? 'default' : (characterOrSkinId as CharacterId);
    resolvedOutfit = explicitOutfitId;
  } else if (isOutfitId(characterOrSkinId)) {
    resolvedChar = 'default';
    resolvedOutfit = characterOrSkinId;
  } else {
    resolvedChar = characterOrSkinId as CharacterId;
    resolvedOutfit = 'none';
  }

  // Clothing/palette follows the worn outfit, or the character's signature look when outfit === 'none'
  const outfitVisualId: SkinId = resolvedOutfit === 'none' ? resolvedChar : resolvedOutfit;

  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.86; // smooth Pixar hip pivot height
  root.add(body);

  // Per-outfit color & material palette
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
    boss_hunter: {
      torso: 0x991b1b,
      trim: 0xfacc15,
      sleeve: 0x18181b,
      pants: 0x1c1917,
      shoe: 0x991b1b,
      sole: 0xfacc15,
      pack: 0x450a0a,
      packTrim: 0xfacc15,
    },
    atu_tech: {
      torso: 0x172554,
      trim: 0xf59e0b,
      sleeve: 0x1e3a8a,
      pants: 0x0f172a,
      shoe: 0xf59e0b,
      sole: 0x172554,
      pack: 0x1e293b,
      packTrim: 0xf59e0b,
    },
    ug_legon: {
      torso: 0x1e3a8a,
      trim: 0xfacc15,
      sleeve: 0x1d4ed8,
      pants: 0x111827,
      shoe: 0xf8fafc,
      sole: 0xfacc15,
      pack: 0x172554,
      packTrim: 0xfacc15,
    },
    knust_tek: {
      torso: 0x14532d,
      trim: 0xfacc15,
      sleeve: 0x166534,
      pants: 0x18181b,
      shoe: 0x15803d,
      sole: 0xfacc15,
      pack: 0x052e16,
      packTrim: 0xfacc15,
    },
    ucc_coastal: {
      torso: 0x9a3412,
      trim: 0xfef08a,
      sleeve: 0xc2410c,
      pants: 0x1c1917,
      shoe: 0xfef3c7,
      sole: 0x9a3412,
      pack: 0x7c2d12,
      packTrim: 0xfde047,
    },
    ashesi_honor: {
      torso: 0x7f1d1d,
      trim: 0xfde68a,
      sleeve: 0x991b1b,
      pants: 0x1c1917,
      shoe: 0xfde68a,
      sole: 0x7f1d1d,
      pack: 0x450a0a,
      packTrim: 0xfde68a,
    },
    upsa_exec: {
      torso: 0x0f172a,
      trim: 0x38bdf8,
      sleeve: 0x1e293b,
      pants: 0x020617,
      shoe: 0x38bdf8,
      sole: 0x0f172a,
      pack: 0x0c4a6e,
      packTrim: 0x38bdf8,
    },
    ama: {
      torso: 0xf59e0b,
      trim: 0xfef3c7,
      sleeve: 0xfef3c7,
      pants: 0x0f766e,
      shoe: 0xf8fafc,
      sole: 0xf59e0b,
      pack: 0x8b5cf6,
      packTrim: 0xfde68a,
    },
    kwame: {
      torso: 0xb91c1c,
      trim: 0xfacc15,
      sleeve: 0xf1f5f9,
      pants: 0x1f2937,
      shoe: 0xdc2626,
      sole: 0xf8fafc,
      pack: 0x111827,
      packTrim: 0xb91c1c,
    },
    efua: {
      torso: 0x7c3aed,
      trim: 0xfb7185,
      sleeve: 0x7c3aed,
      pants: 0x1e1b4b,
      shoe: 0xfb7185,
      sole: 0xf8fafc,
      pack: 0xec4899,
      packTrim: 0xfde047,
    },
    kofi: {
      torso: 0x1d4ed8,
      trim: 0xeab308,
      sleeve: 0x1e3a8a,
      pants: 0x111827,
      shoe: 0x111827,
      sole: 0xeab308,
      pack: 0x18181b,
      packTrim: 0xeab308,
    },
  }[outfitVisualId];

  // Identity ALWAYS belongs to the selected character
  const isAma = resolvedChar === 'ama';
  const isKwame = resolvedChar === 'kwame';
  const isEfua = resolvedChar === 'efua';
  const isKofi = resolvedChar === 'kofi';
  const outfitReplacesHat = resolvedOutfit === 'engineering' || resolvedOutfit === 'kente_grad';

  const skinToneHex =
    isAma ? 0x6b3a1f :
    isKwame ? 0x4b2816 :
    isEfua ? 0x8c5533 :
    isKofi ? 0x5f341b :
    0x724024;
  const hairHex =
    isEfua ? 0x1c120d :
    isKofi ? 0x15110e :
    0x17120f;
  const undershirtHex =
    outfitVisualId === 'lab_coat' ? 0x0284c7 :
    outfitVisualId === 'ama' ? 0xfef3c7 :
    outfitVisualId === 'kwame' ? 0x111827 :
    outfitVisualId === 'kofi' ? 0xfacc15 :
    0xa1a1aa;

  const torsoMat = new THREE.MeshStandardMaterial({
    color: skinColors.torso,
    roughness: 0.78,
    metalness: 0.02,
    bumpMap: textures.fabricBump,
    bumpScale: 0.008,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: skinColors.trim,
    roughness: 0.68,
    metalness: outfitVisualId === 'engineering' ? 0.35 : 0.04,
    bumpMap: textures.fabricBump,
    bumpScale: 0.007,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: skinColors.sleeve,
    roughness: 0.8,
    bumpMap: textures.fabricBump,
    bumpScale: 0.008,
  });
  const undershirtMat = new THREE.MeshStandardMaterial({
    color: undershirtHex,
    roughness: 0.82,
    bumpMap: textures.fabricBump,
    bumpScale: 0.006,
  });
  const joggersMat = new THREE.MeshStandardMaterial({
    color: skinColors.pants,
    roughness: 0.86,
    metalness: 0.01,
    bumpMap: textures.fabricBump,
    bumpScale: 0.009,
  });
  const backpackMat = new THREE.MeshStandardMaterial({
    color: skinColors.pack,
    roughness: 0.66,
    metalness: 0.05,
    bumpMap: textures.fabricBump,
    bumpScale: 0.01,
  });
  const backpackStrapMat = new THREE.MeshStandardMaterial({
    color: skinColors.packTrim,
    roughness: 0.76,
    bumpMap: textures.fabricBump,
    bumpScale: 0.008,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinToneHex,
    roughness: 0.48,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairHex,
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

  // 1. Smooth Capsule Torso & Pelvis (tailored silhouette per character)
  const torsoWidth = isKwame ? 1.22 : isAma ? 0.98 : isEfua ? 1.0 : isKofi ? 1.16 : 1.12;
  const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 0.3, 14, 24), torsoMat);
  torsoMesh.position.set(0, isAma ? 0.38 : 0.35, 0);
  torsoMesh.scale.set(torsoWidth, isAma ? 0.92 : 1.0, 0.78);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  body.add(torsoMesh);

  // Smooth rounded hip base so legs blend seamlessly
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 14), joggersMat);
  pelvis.position.set(0, 0.08, 0);
  pelvis.scale.set(isAma || isEfua ? 1.06 : 1.1, 0.75, 0.8);
  pelvis.castShadow = true;
  body.add(pelvis);

  // Outfit-specific Torso Details (all smooth capsules/cylinders/tori)
  if (outfitVisualId === 'default') {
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
  } else if (outfitVisualId === 'lab_coat') {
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
  } else if (outfitVisualId === 'sports_kit') {
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.268, 0.11, 22), trimMat);
    stripe.scale.set(1.06, 1.0, 0.78);
    stripe.position.set(0, 0.38, 0);
    body.add(stripe);

    const vCollar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 10, 20), trimMat);
    vCollar.rotation.x = Math.PI / 2;
    vCollar.position.set(0, 0.63, 0);
    body.add(vCollar);
  } else if (outfitVisualId === 'engineering') {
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
  } else if (outfitVisualId === 'kente_grad') {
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
  } else if (outfitVisualId === 'boss_hunter') {
    // Crimson & gold Dean Slayer armored collar, shoulder pauldrons & flowing back cape
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.25 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.038, 10, 22), goldMat);
    collar.rotation.x = Math.PI / 2 - 0.12;
    collar.position.set(0, 0.61, 0);
    body.add(collar);

    for (const sx of [-0.28, 0.28]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), torsoMat);
      pauldron.scale.set(1.25, 0.72, 1.0);
      pauldron.position.set(sx, 0.55, 0);
      pauldron.castShadow = true;
      body.add(pauldron);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 8, 16), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(sx, 0.51, 0);
      body.add(rim);
    }

    const capeMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.66, 0.035), capeMat);
    cape.position.set(0, 0.28, 0.22);
    cape.rotation.x = 0.14;
    cape.castShadow = true;
    body.add(cape);

    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), goldMat);
    emblem.position.set(0, 0.44, -0.2);
    body.add(emblem);
  } else if (outfitVisualId === 'ama') {
    // Cropped amber varsity jacket over cream tee + pleated teal skirt
    const cropTee = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.14, 20), undershirtMat);
    cropTee.scale.set(1.06, 1.0, 0.78);
    cropTee.position.set(0, 0.17, 0);
    body.add(cropTee);

    const jacketTrim = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.036, 10, 22), trimMat);
    jacketTrim.rotation.x = Math.PI / 2;
    jacketTrim.scale.set(1.02, 0.8, 1.0);
    jacketTrim.position.set(0, 0.22, 0);
    body.add(jacketTrim);

    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 10, 20), trimMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(0, 0.62, 0);
    body.add(collarRing);

    // Flared pleated campus skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.34, 0.26, 20), joggersMat);
    skirt.scale.set(1.08, 1.0, 0.86);
    skirt.position.set(0, 0.01, 0);
    skirt.castShadow = true;
    body.add(skirt);

    const skirtHem = new THREE.Mesh(new THREE.TorusGeometry(0.328, 0.018, 8, 22), torsoMat);
    skirtHem.rotation.x = Math.PI / 2;
    skirtHem.scale.set(1.08, 0.86, 1.0);
    skirtHem.position.set(0, -0.105, 0);
    body.add(skirtHem);

    // Gold snap buttons down the front
    for (const by of [0.32, 0.43, 0.54]) {
      const snap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), trimMat);
      snap.position.set(0, by, -0.195);
      body.add(snap);
    }
  } else if (outfitVisualId === 'kwame') {
    // Letterman varsity jacket with gold chest stripe, snaps & headphones on neck
    const varsityRib = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.044, 12, 24), sleeveMat);
    varsityRib.rotation.x = Math.PI / 2;
    varsityRib.scale.set(1.2, 0.8, 1.0);
    varsityRib.position.set(0, 0.11, 0);
    body.add(varsityRib);

    const letterPatch = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), trimMat);
    letterPatch.scale.set(0.95, 1.15, 0.25);
    letterPatch.position.set(0.13, 0.44, -0.196);
    body.add(letterPatch);

    const snapMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    for (const by of [0.24, 0.36, 0.48]) {
      const snap = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), snapMat);
      snap.position.set(0, by, -0.206);
      body.add(snap);
    }

    // Over-ear studio headphones resting around Kwame's neck
    const hpMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.4 });
    const hpAccent = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.55 });
    const neckBand = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 10, 22), hpMat);
    neckBand.rotation.x = Math.PI / 2 - 0.18;
    neckBand.position.set(0, 0.63, 0.01);
    body.add(neckBand);
    for (const hx of [-0.14, 0.14]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 14), hpMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.615, -0.09);
      body.add(cup);
      const cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.01, 8, 14), hpAccent);
      cupRing.rotation.y = Math.PI / 2;
      cupRing.position.set(hx + (hx < 0 ? -0.02 : 0.02), 0.615, -0.09);
      body.add(cupRing);
    }
  } else if (outfitVisualId === 'efua') {
    // Cozy oversized purple hoodie dress with coral trim & front pouch
    const dressSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.33, 0.3, 22), torsoMat);
    dressSkirt.scale.set(1.06, 1.0, 0.82);
    dressSkirt.position.set(0, 0.01, 0);
    dressSkirt.castShadow = true;
    body.add(dressSkirt);

    const dressHem = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.026, 10, 24), trimMat);
    dressHem.rotation.x = Math.PI / 2;
    dressHem.scale.set(1.06, 0.82, 1.0);
    dressHem.position.set(0, -0.125, 0);
    body.add(dressHem);

    const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.12, 10, 16), trimMat);
    pocket.rotation.z = Math.PI / 2;
    pocket.scale.set(0.92, 1.0, 0.5);
    pocket.position.set(0, 0.21, -0.175);
    body.add(pocket);

    const hoodCowl = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.14, 12, 20), trimMat);
    hoodCowl.rotation.z = Math.PI / 2;
    hoodCowl.rotation.x = -0.3;
    hoodCowl.scale.set(1.04, 1.0, 0.82);
    hoodCowl.position.set(0, 0.625, 0.15);
    body.add(hoodCowl);

    for (const sx of [-0.05, 0.05]) {
      const draw = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.16, 6, 10), trimMat);
      draw.position.set(sx, 0.49, -0.195);
      body.add(draw);
    }
  } else if (outfitVisualId === 'kofi') {
    // Royal cobalt & Kente-accented bomber jacket with gold zipper & chain
    const kenteRed = new THREE.MeshStandardMaterial({ color: 0xce1126, roughness: 0.48 });
    const kenteGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36, metalness: 0.35 });
    const kenteGreen = new THREE.MeshStandardMaterial({ color: 0x006b3f, roughness: 0.48 });

    const chestBandG = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.022, 8, 24), kenteGreen);
    chestBandG.rotation.x = Math.PI / 2;
    chestBandG.scale.set(1.14, 0.8, 1.0);
    chestBandG.position.set(0, 0.45, 0);
    body.add(chestBandG);

    const chestBandY = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.022, 8, 24), kenteGold);
    chestBandY.rotation.x = Math.PI / 2;
    chestBandY.scale.set(1.14, 0.8, 1.0);
    chestBandY.position.set(0, 0.4, 0);
    body.add(chestBandY);

    const chestBandR = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.022, 8, 24), kenteRed);
    chestBandR.rotation.x = Math.PI / 2;
    chestBandR.scale.set(1.14, 0.8, 1.0);
    chestBandR.position.set(0, 0.35, 0);
    body.add(chestBandR);

    const zipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.44, 6, 10), kenteGold);
    zipper.position.set(0, 0.36, -0.205);
    body.add(zipper);

    const waistRib = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.044, 12, 24), joggersMat);
    waistRib.rotation.x = Math.PI / 2;
    waistRib.scale.set(1.16, 0.8, 1.0);
    waistRib.position.set(0, 0.1, 0);
    body.add(waistRib);

    // Gold chain necklace
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.013, 8, 20), kenteGold);
    chain.rotation.x = Math.PI / 2 - 0.5;
    chain.position.set(0, 0.585, -0.1);
    body.add(chain);
  }

  // 2. Smooth Rounded Backpack (on +Z back side, hidden under graduation gown)
  if (outfitVisualId !== 'kente_grad') {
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

  // Cute rosy blush cheeks for Ama & Efua
  if (isAma || isEfua) {
    const blushMat = new THREE.MeshStandardMaterial({
      color: isAma ? 0xe11d48 : 0xf43f5e,
      roughness: 0.75,
      transparent: true,
      opacity: 0.34,
    });
    for (const bx of [-0.145, 0.145]) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), blushMat);
      blush.scale.set(1.2, 0.7, 0.35);
      blush.position.set(bx, 0.225, -0.195);
      head.add(blush);
    }
  }

  const irisMat = new THREE.MeshStandardMaterial({
    color: isEfua ? 0x5b21b6 : 0x3b1d0e,
    roughness: 0.2,
  });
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
    brow.rotation.z = Math.PI / 2 + (ex < 0 ? (isKwame || isKofi ? -0.06 : 0.1) : (isKwame || isKofi ? 0.06 : -0.1));
    head.add(brow);
  }

  // ---- Character-Specific Hairstyles & Facial Accessories ----
  if (isAma) {
    // Smooth dark base cap + iconic Double Afro Puffs with gold hair ties & hoop earrings
    const hairBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.248, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat,
    );
    hairBase.position.set(0, 0.28, 0.025);
    hairBase.rotation.x = 0.24;
    head.add(hairBase);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.24 });

    for (const px of [-0.21, 0.21]) {
      // Gold hair tie ring
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 10, 18), goldMat);
      tie.position.set(px * 0.9, 0.455, 0.03);
      tie.rotation.y = px < 0 ? 0.75 : -0.75;
      head.add(tie);

      // Lush rounded puff made of clustered spheres
      const mainPuff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), hairMat);
      mainPuff.position.set(px * 1.18, 0.495, 0.035);
      mainPuff.castShadow = true;
      head.add(mainPuff);

      const puffOffsets: [number, number, number, number][] = [
        [0.06, 0.055, 0.02, 0.062],
        [-0.06, 0.055, -0.02, 0.062],
        [0.02, 0.065, -0.055, 0.06],
        [0.02, -0.04, 0.065, 0.058],
        [-0.03, 0.01, 0.07, 0.06],
      ];
      for (const [ox, oy, oz, r] of puffOffsets) {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), hairMat);
        tuft.position.set(px * 1.18 + ox, 0.495 + oy, 0.035 + oz);
        head.add(tuft);
      }

      // Gold hoop earrings
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 8, 18), goldMat);
      hoop.position.set(px < 0 ? -0.245 : 0.245, 0.195, 0.02);
      hoop.rotation.y = Math.PI / 2;
      head.add(hoop);
    }

    // Sweet forehead curly swoops
    for (const fx of [-0.07, 0, 0.07]) {
      const babyCurl = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), hairMat);
      babyCurl.position.set(fx, 0.455, -0.17);
      head.add(babyCurl);
    }
  } else if (isKwame) {
    // Sleek sculpted cornrow ridges sweeping front-to-back + retro dark sunglasses
    const fadeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.246, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      fadeCapMat,
    );
    fadeCap.position.set(0, 0.275, 0.02);
    fadeCap.rotation.x = 0.2;
    head.add(fadeCap);

    const goldBeadMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.28 });
    for (const rx of [-0.135, -0.068, 0, 0.068, 0.135]) {
      const row = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.28, 10, 14), hairMat);
      row.rotation.x = Math.PI / 2 - 0.16;
      row.position.set(rx, 0.47 - Math.abs(rx) * 0.35, 0.035);
      row.castShadow = true;
      head.add(row);

      const endBead = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), goldBeadMat);
      endBead.position.set(rx, 0.38 - Math.abs(rx) * 0.25, 0.2);
      head.add(endBead);
    }

    // Cool rounded sunglasses with silver bridge
    const shadeFrameMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25, metalness: 0.4 });
    const shadeLensMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.08, metalness: 0.75 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 });
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), silverMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.285, -0.244);
    head.add(bridge);

    for (const gx of [-0.084, 0.084]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 10, 22), shadeFrameMat);
      rim.position.set(gx, 0.28, -0.24);
      head.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.056, 20), shadeLensMat);
      lens.position.set(gx, 0.28, -0.24);
      head.add(lens);

      const temple = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.21, 8), shadeFrameMat);
      temple.rotation.x = Math.PI / 2;
      temple.position.set(gx + (gx < 0 ? -0.058 : 0.058), 0.28, -0.135);
      head.add(temple);
    }
  } else if (isEfua) {
    // Stylish braided pigtails with colorful beads + round gold wire glasses
    const hairBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.248, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat,
    );
    hairBase.position.set(0, 0.282, 0.02);
    hairBase.rotation.x = 0.22;
    head.add(hairBase);

    const beadColors = [0xfb7185, 0xfde047, 0x38bdf8];
    for (const side of [-1, 1]) {
      const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.34, 10, 14), hairMat);
      braid.position.set(side * 0.245, 0.18, 0.065);
      braid.rotation.z = side * 0.16;
      braid.castShadow = true;
      head.add(braid);

      const backBraid = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.3, 10, 14), hairMat);
      backBraid.position.set(side * 0.16, 0.16, 0.18);
      backBraid.rotation.z = side * 0.08;
      head.add(backBraid);

      beadColors.forEach((col, bi) => {
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(0.028, 10, 8),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 }),
        );
        bead.position.set(side * (0.255 + bi * 0.01), 0.04 + bi * 0.055, 0.065);
        head.add(bead);
      });
    }

    // Round gold wire glasses
    const goldFrameMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
    const glassLensMat = new THREE.MeshStandardMaterial({
      color: 0xe9d5ff,
      roughness: 0.08,
      metalness: 0.2,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.046, 8), goldFrameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.282, -0.244);
    head.add(bridge);
    for (const gx of [-0.084, 0.084]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 10, 24), goldFrameMat);
      rim.position.set(gx, 0.28, -0.242);
      head.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.056, 22), glassLensMat);
      lens.position.set(gx, 0.28, -0.242);
      head.add(lens);
    }

    // Sleek glowing wireless headphones worn over hair
    const hpMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
    const hpGlow = new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xfb7185, emissiveIntensity: 0.5 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.022, 10, 24, Math.PI), hpMat);
    band.position.set(0, 0.295, 0.01);
    head.add(band);
    for (const hx of [-0.262, 0.262]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.048, 16), hpMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.27, 0.01);
      head.add(cup);
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.009, 8, 16), hpGlow);
      glowRing.rotation.y = Math.PI / 2;
      glowRing.position.set(hx + (hx < 0 ? -0.025 : 0.025), 0.27, 0.01);
      head.add(glowRing);
    }
  } else if (isKofi) {
    // Thick sweeping dreadlocks with gold cuff beads + rounded bucket hat with Ghana band
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.24 });
    const locAngles = [-0.85, -0.55, -0.28, 0, 0.28, 0.55, 0.85];
    locAngles.forEach((ang, idx) => {
      const lx = Math.sin(ang) * 0.22;
      const lz = Math.cos(ang) * 0.2;
      const loc = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.28 + (idx % 2) * 0.05, 8, 12), hairMat);
      loc.position.set(lx, 0.21, lz + 0.03);
      loc.rotation.x = 0.25;
      loc.rotation.z = -ang * 0.14;
      loc.castShadow = true;
      head.add(loc);

      if (idx % 2 === 0) {
        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.032, 10), goldMat);
        cuff.position.set(lx * 1.03, 0.14, lz + 0.045);
        cuff.rotation.x = 0.25;
        head.add(cuff);
      }
    });

    // Soft rounded canvas bucket hat (hidden only when wearing Engineering hard hat or Graduation cap)
    if (!outfitReplacesHat) {
      const hatMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.82 });
      const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.265, 0.18, 24), hatMat);
      hatCrown.position.set(0, 0.455, 0);
      hatCrown.castShadow = true;
      head.add(hatCrown);

      const hatTop = new THREE.Mesh(new THREE.SphereGeometry(0.216, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.35), hatMat);
      hatTop.position.set(0, 0.47, 0);
      hatTop.scale.set(1, 0.38, 1);
      head.add(hatTop);

      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.36, 0.075, 28), hatMat);
      hatBrim.position.set(0, 0.365, -0.01);
      hatBrim.castShadow = true;
      head.add(hatBrim);

      // Ghana tricolour band around the bucket hat
      const bandR = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.268, 0.024, 24), new THREE.MeshStandardMaterial({ color: 0xce1126, roughness: 0.5 }));
      bandR.position.set(0, 0.415, 0);
      head.add(bandR);
      const bandY = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.271, 0.024, 24), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }));
      bandY.position.set(0, 0.394, 0);
      head.add(bandY);
      const bandG = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.274, 0.024, 24), new THREE.MeshStandardMaterial({ color: 0x006b3f, roughness: 0.5 }));
      bandG.position.set(0, 0.373, 0);
      head.add(bandG);
    } else {
      // Dark hair cap under helmet / graduation cap so crown looks full
      const locCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.246, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
        hairMat,
      );
      locCap.position.set(0, 0.28, 0.02);
      locCap.rotation.x = 0.22;
      head.add(locCap);
    }
  } else {
    // Tapered fade base + lush curly black hair made of many small spheres (Aizer)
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
  }

  // Outfit-specific Headwear (worn cleanly on ANY character)
  if (resolvedOutfit === 'lab_coat') {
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
  } else if (resolvedOutfit === 'sports_kit') {
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.03, 10, 24), trimMat);
    headband.rotation.x = Math.PI / 2 - 0.14;
    headband.position.set(0, 0.365, 0.01);
    head.add(headband);
  } else if (resolvedOutfit === 'engineering') {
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
  } else if (resolvedOutfit === 'kente_grad') {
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
  } else if (resolvedOutfit === 'boss_hunter') {
    const crownGold = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.72,
      roughness: 0.22,
    });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.025, 10, 24), crownGold);
    band.rotation.x = Math.PI / 2 - 0.12;
    band.position.set(0, 0.39, 0);
    head.add(band);
    for (const ax of [-0.12, 0, 0.12]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, ax === 0 ? 0.14 : 0.1, 6), crownGold);
      spike.position.set(ax, ax === 0 ? 0.49 : 0.465, -0.22);
      spike.rotation.x = -0.18;
      head.add(spike);
    }
  }

  // 4. Smooth Capsule Arms with Shoulder Spheres & Rounded Hands
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.335, 0.56, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), sleeveMat);
    shoulder.castShadow = true;
    armPivot.add(shoulder);

    const isShortSleeve = outfitVisualId === 'sports_kit';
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

    if (outfitVisualId === 'sports_kit' || outfitVisualId === 'ama') {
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
    roughness: 0.76,
    metalness: 0.04,
    bumpMap: textures.fabricBump,
    bumpScale: 0.008,
  });
  const suitDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.8,
    bumpMap: textures.fabricBump,
    bumpScale: 0.008,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.62,
    bumpMap: textures.fabricBump,
    bumpScale: 0.005,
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

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: textures.trotroSide,
    roughness: 0.34,
    metalness: 0.2,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });
  const roofMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f1ea,
    roughness: 0.4,
    metalness: 0.1,
    clearcoat: 0.4,
    clearcoatRoughness: 0.28,
  });
  const frontMat = new THREE.MeshPhysicalMaterial({
    color: 0xeab308,
    roughness: 0.32,
    metalness: 0.2,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });
  const blueTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.38,
    metalness: 0.18,
    clearcoat: 0.55,
  });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.16,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x272c34,
    metalness: 0.6,
    roughness: 0.48,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: textures.glassReflect,
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.3,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfde047,
    emissiveIntensity: 1.1,
    roughness: 0.12,
  });
  const blinkerMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.65,
    roughness: 0.2,
  });

  // Main beveled van hull (eliminates sharp boxy silhouettes)
  const hull = new THREE.Mesh(createRoundedPropGeo(2.08, 1.62, 4.44, 0.2), bodyMat);
  hull.position.set(0, 1.24, 0);
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  // Lower blue contoured skirt + chrome bumper strip
  const bumper = new THREE.Mesh(createRoundedPropGeo(2.14, 0.34, 4.58, 0.08), blueTrimMat);
  bumper.position.set(0, 0.46, 0);
  bumper.castShadow = true;
  group.add(bumper);

  const frontBumper = new THREE.Mesh(createRoundedPropGeo(2.18, 0.24, 0.28, 0.07), darkMetalMat);
  frontBumper.position.set(0, 0.42, 2.48);
  frontBumper.castShadow = true;
  group.add(frontBumper);

  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.04), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 }));
  frontPlate.position.set(0, 0.42, 2.62);
  group.add(frontPlate);

  // Beveled front hood & engine nose facing +Z
  const nose = new THREE.Mesh(createRoundedPropGeo(2.02, 0.86, 0.62, 0.16), frontMat);
  nose.position.set(0, 0.88, 2.24);
  nose.castShadow = true;
  group.add(nose);

  // Slatted radiator grille
  const grilleBack = new THREE.Mesh(createRoundedPropGeo(1.1, 0.34, 0.08, 0.04), darkMetalMat);
  grilleBack.position.set(0, 0.8, 2.53);
  group.add(grilleBack);
  for (let gy = -0.09; gy <= 0.09; gy += 0.09) {
    const slat = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.98, 8), chromeMat);
    slat.rotation.z = Math.PI / 2;
    slat.position.set(0, 0.8 + gy, 2.57);
    group.add(slat);
  }

  // Front windshield with rubber frame & wipers
  const wsFrame = new THREE.Mesh(createRoundedPropGeo(1.94, 0.68, 0.09, 0.06), rubberMat);
  wsFrame.position.set(0, 1.54, 2.21);
  wsFrame.rotation.x = -0.14;
  group.add(wsFrame);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.82, 0.56), glassMat);
  windshield.position.set(0, 1.54, 2.26);
  windshield.rotation.x = -0.14;
  group.add(windshield);

  for (const wx of [-0.42, 0.28]) {
    const wiper = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.48, 6), rubberMat);
    wiper.position.set(wx, 1.32, 2.31);
    wiper.rotation.z = 1.25;
    group.add(wiper);
  }

  // Side windows divided by dark pillar mullions
  for (const sx of [-1.05, 1.05]) {
    for (const wz of [-1.25, -0.1, 1.05]) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.52), glassMat);
      pane.position.set(sx + (sx > 0 ? 0.015 : -0.015), 1.5, wz);
      pane.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(pane);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.58, 1.06), rubberMat);
      frame.position.set(sx, 1.5, wz);
      group.add(frame);
    }

    // Wing mirror arm + housing
    const mirrorArm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8), darkMetalMat);
    mirrorArm.rotation.z = Math.PI / 2;
    mirrorArm.position.set(sx * 1.09, 1.46, 1.88);
    group.add(mirrorArm);

    const mirrorHead = new THREE.Mesh(createRoundedPropGeo(0.11, 0.26, 0.08, 0.03), rubberMat);
    mirrorHead.position.set(sx * 1.18, 1.48, 1.86);
    group.add(mirrorHead);
  }

  // Destination sign board on forehead
  const destFrame = new THREE.Mesh(createRoundedPropGeo(1.5, 0.34, 0.1, 0.03), darkMetalMat);
  destFrame.position.set(0, 1.98, 2.2);
  group.add(destFrame);
  const destBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 0.28),
    new THREE.MeshStandardMaterial({ map: textures.trotroDestination, roughness: 0.28 }),
  );
  destBoard.position.set(0, 1.98, 2.26);
  group.add(destBoard);

  // Smooth rounded roof cap + open tubular metal luggage rack
  const roof = new THREE.Mesh(createRoundedPropGeo(1.98, 0.18, 4.3, 0.08), roofMat);
  roof.position.set(0, 2.09, 0);
  roof.castShadow = true;
  group.add(roof);

  for (const rx of [-0.76, 0.76]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.8, 8), chromeMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(rx, 2.28, -0.35);
    group.add(rail);
    for (const rz of [-1.6, -0.35, 0.9]) {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.14, 8), darkMetalMat);
      foot.position.set(rx, 2.21, rz);
      group.add(foot);
    }
  }
  for (let rz = -1.6; rz <= 0.9; rz += 0.62) {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.54, 8), chromeMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, 2.28, rz);
    group.add(cross);
  }

  // Headlight bezels, lenses, and amber turn signals
  for (const hx of [-0.74, 0.74]) {
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 10, 16), chromeMat);
    bezel.position.set(hx, 0.8, 2.55);
    group.add(bezel);

    const light = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 14), headlightMat);
    light.rotation.x = Math.PI / 2;
    light.position.set(hx, 0.8, 2.53);
    group.add(light);

    const blinker = new THREE.Mesh(createRoundedPropGeo(0.14, 0.09, 0.06, 0.02), blinkerMat);
    blinker.position.set(hx + (hx > 0 ? 0.18 : -0.18), 0.78, 2.53);
    group.add(blinker);
  }

  // 4 Detailed Wheels (rubber tire + torus tread shoulder + alloy rim + lug hub)
  const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.255, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.28, 10);
  hubGeo.rotateZ(Math.PI / 2);

  const wheels: THREE.Mesh[] = [];
  for (const wx of [-0.99, 0.99]) {
    for (const wz of [-1.45, 1.45]) {
      const tire = new THREE.Mesh(tireGeo, rubberMat);
      tire.position.set(wx, 0.36, wz);
      tire.castShadow = true;
      group.add(tire);
      wheels.push(tire);

      const rim = new THREE.Mesh(rimGeo, chromeMat);
      rim.position.set(wx, 0.36, wz);
      group.add(rim);
      wheels.push(rim);

      const hub = new THREE.Mesh(hubGeo, darkMetalMat);
      hub.position.set(wx, 0.36, wz);
      group.add(hub);
    }
  }

  group.userData.wheels = wheels;
  group.userData.headlightMat = headlightMat;
  group.userData.blinkerMat = blinkerMat;

  const shadow = createContactShadow(textures, 2.65, 5.1);
  group.add(shadow);
  return group;
}

export function createWoodenBarrierObstacle(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodGrain,
    bumpMap: textures.woodBump,
    bumpScale: 0.02,
    roughness: 0.86,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    map: textures.hazardStripes,
    bumpMap: textures.woodBump,
    bumpScale: 0.012,
    roughness: 0.58,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x3f4650,
    metalness: 0.72,
    roughness: 0.38,
  });

  // Two braced A-frame timber supports with bolted metal brackets
  for (const sx of [-0.82, 0.82]) {
    const frontLeg = new THREE.Mesh(createRoundedPropGeo(0.11, 1.02, 0.11, 0.02), woodMat);
    frontLeg.position.set(sx, 0.48, 0.18);
    frontLeg.rotation.x = -0.22;
    frontLeg.castShadow = true;
    group.add(frontLeg);

    const backLeg = new THREE.Mesh(createRoundedPropGeo(0.11, 1.02, 0.11, 0.02), woodMat);
    backLeg.position.set(sx, 0.48, -0.18);
    backLeg.rotation.x = 0.22;
    backLeg.castShadow = true;
    group.add(backLeg);

    // Crossbrace + steel bracket hinge
    const brace = new THREE.Mesh(createRoundedPropGeo(0.08, 0.08, 0.44, 0.015), woodMat);
    brace.position.set(sx, 0.28, 0);
    group.add(brace);

    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 10), steelMat);
    hinge.rotation.z = Math.PI / 2;
    hinge.position.set(sx, 0.9, 0);
    group.add(hinge);
  }

  // Beveled wooden warning rails with reflective stripe & metal bolt caps
  const topRail = new THREE.Mesh(createRoundedPropGeo(2.18, 0.25, 0.11, 0.02), stripeMat);
  topRail.position.set(0, 0.84, 0);
  topRail.castShadow = true;
  group.add(topRail);

  const midRail = new THREE.Mesh(createRoundedPropGeo(2.08, 0.17, 0.09, 0.02), woodMat);
  midRail.position.set(0, 0.46, 0);
  midRail.castShadow = true;
  group.add(midRail);

  for (const bx of [-0.82, 0.82]) {
    for (const by of [0.84, 0.46]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 8), steelMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(bx, by, 0);
      group.add(bolt);
    }
  }

  const shadow = createContactShadow(textures, 2.35, 0.95);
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

  // Glossy muddy rainwater puddle inside (reflects golden sky!)
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x453222,
    roughness: 0.06,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.58, 20), puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(1.05, 0.88, 1);
  puddle.position.y = 0.09;
  group.add(puddle);

  // Broken asphalt rubble chunks around rim
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.92 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + (i % 2) * 0.05, 0), rockMat);
    chunk.position.set(Math.cos(a) * 0.92, 0.08, Math.sin(a) * 0.78);
    chunk.rotation.set(i, i * 0.7, 0);
    group.add(chunk);
  }

  return group;
}

export function createLowBarrierObstacle(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.45 });
  const baseMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    bumpMap: textures.sidewalkBump,
    bumpScale: 0.02,
    color: 0x949ba5,
    roughness: 0.86,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.78 });
  const beamMat = new THREE.MeshStandardMaterial({
    map: textures.hazardStripes,
    roughness: 0.42,
    metalness: 0.12,
  });

  // Side steel pipe uprights with weighted concrete foot blocks (clear slide gap y=0..1.12!)
  for (const sx of [-1.05, 1.05]) {
    const foot = new THREE.Mesh(createRoundedPropGeo(0.36, 0.14, 0.52, 0.04), baseMat);
    foot.position.set(sx, 0.07, 0);
    foot.castShadow = true;
    group.add(foot);

    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 12), steelMat);
    flange.position.set(sx, 0.16, 0);
    group.add(flange);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 1.92, 12), postMat);
    pole.position.set(sx, 1.1, 0);
    pole.castShadow = true;
    group.add(pole);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), steelMat);
    cap.position.set(sx, 2.06, 0);
    group.add(cap);
  }

  // Overhead beveled hazard crossbar beam (y = 1.19 to 1.61)
  const crossBeam = new THREE.Mesh(createRoundedPropGeo(2.38, 0.42, 0.16, 0.03), beamMat);
  crossBeam.position.set(0, 1.4, 0);
  crossBeam.castShadow = true;
  group.add(crossBeam);

  // Top tubular steel guard rail
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.38, 12), postMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(0, 1.96, 0);
  topRail.castShadow = true;
  group.add(topRail);

  const shadow = createContactShadow(textures, 2.5, 0.8);
  group.add(shadow);
  return group;
}

export function createOkadaObstacle(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.3 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfacc15,
    emissiveIntensity: 2.2,
  });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.35 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });

  // Two spinning wheels
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.2, 14);
  const wheels: THREE.Object3D[] = [];
  for (const wz of [-0.68, 0.68]) {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(0, 0.38, wz);
    group.add(wheel);
    wheels.push(wheel);
  }

  // Chassis & fuel tank
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 1.55), bodyMat);
  frame.position.set(0, 0.68, 0);
  group.add(frame);

  // Handlebars facing oncoming (+Z)
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.86, 8), chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.16, 0.45);
  group.add(bar);

  // Bright oncoming headlight facing player (+Z)
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), headlightMat);
  lamp.position.set(0, 0.98, 0.78);
  group.add(lamp);

  // Okada rider (hi-vis vest + yellow helmet)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.42), vestMat);
  torso.position.set(0, 1.24, -0.08);
  group.add(torso);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), helmetMat);
  helmet.position.set(0, 1.8, -0.04);
  group.add(helmet);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.16), darkMat);
  visor.position.set(0, 1.79, 0.14);
  group.add(visor);

  const shadow = createContactShadow(textures, 1.4, 2.1);
  group.add(shadow);
  group.userData.wheels = wheels;
  group.userData.headlightMat = headlightMat;
  return group;
}

export function createJumpPadMesh(): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.38,
    metalness: 0.55,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.3,
  });
  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xfacc15,
    emissiveIntensity: 1.15,
    roughness: 0.22,
  });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 2.6), baseMat);
  pad.position.set(0, 0.06, 0);
  group.add(pad);

  const rim = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.07, 2.78), glowMat);
  rim.position.set(0, 0.035, 0);
  group.add(rim);

  for (const dz of [0.68, 0, -0.68]) {
    const chev = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.65, 3), arrowMat);
    chev.rotation.x = -Math.PI / 2;
    chev.scale.set(1.2, 0.25, 0.85);
    chev.position.set(0, 0.17, dz);
    group.add(chev);
  }
  group.userData.stripMat = glowMat;
  return group;
}

export function createCoinFeverArch(): THREE.Group {
  const group = new THREE.Group();
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.6,
    metalness: 0.65,
    roughness: 0.25,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xfacc15,
    emissiveIntensity: 0.85,
    roughness: 0.22,
    metalness: 0.45,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    emissive: 0x10b981,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });

  for (const sx of [-4.25, 4.25]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 4.8, 10), pillarMat);
    pillar.position.set(sx, 2.4, 0);
    group.add(pillar);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), bannerMat);
    beacon.position.set(sx, 5.25, 0);
    group.add(beacon);
  }
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.58, 0.48), bannerMat);
  topBar.position.set(0, 4.75, 0);
  group.add(topBar);
  const accentStrip = new THREE.Mesh(new THREE.BoxGeometry(9.06, 0.14, 0.52), trimMat);
  accentStrip.position.set(0, 4.46, 0);
  group.add(accentStrip);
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

export function createEnergyDrinkCollectible(): THREE.Group {
  const group = new THREE.Group();

  const canMat = new THREE.MeshPhysicalMaterial({
    color: 0x06b6d4,
    metalness: 0.72,
    roughness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.14,
    emissive: 0x0891b2,
    emissiveIntensity: 0.35,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.92,
    roughness: 0.18,
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0xbef264,
    emissive: 0x84cc16,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.55,
  });

  // Tilted sleek energy drink can body
  const canGroup = new THREE.Group();
  canGroup.rotation.z = -0.18;

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 22), canMat);
  body.castShadow = true;
  canGroup.add(body);

  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 22), silverMat);
  shoulder.position.y = 0.4;
  canGroup.add(shoulder);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.06, 22), silverMat);
  base.position.y = -0.39;
  canGroup.add(base);

  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.022, 8, 22), silverMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 0.44;
  canGroup.add(topRim);

  // Pull tab ring
  const tab = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 12), silverMat);
  tab.rotation.x = Math.PI / 2;
  tab.position.set(0.03, 0.445, 0);
  canGroup.add(tab);

  // Glowing lime accent bands
  for (const by of [-0.18, 0.18]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.244, 0.016, 8, 24), boltMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = by;
    canGroup.add(band);
  }

  // Sculpted lightning bolt floating cleanly on front & back of the can
  const boltShape = new THREE.Shape();
  boltShape.moveTo(0.03, 0.19);
  boltShape.lineTo(-0.09, 0.01);
  boltShape.lineTo(-0.01, 0.01);
  boltShape.lineTo(-0.05, -0.19);
  boltShape.lineTo(0.09, 0.03);
  boltShape.lineTo(0.01, 0.03);
  boltShape.closePath();

  const boltGeo = new THREE.ExtrudeGeometry(boltShape, { depth: 0.03, bevelEnabled: false });
  boltGeo.center();
  for (const side of [-1, 1]) {
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.set(0, 0, side * 0.255);
    canGroup.add(bolt);
  }

  group.add(canGroup);

  // Equatorial glowing energy halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 10, 28), auraMat);
  halo.rotation.x = Math.PI / 2.2;
  halo.position.y = -0.32;
  group.add(halo);

  return group;
}

export function createCoinMagnetCollectible(): THREE.Group {
  const group = new THREE.Group();

  const redMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    metalness: 0.35,
    roughness: 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    emissive: 0xbe123c,
    emissiveIntensity: 0.32,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.92,
    roughness: 0.16,
    emissive: 0x94a3b8,
    emissiveIntensity: 0.18,
  });
  const goldWaveMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.65,
  });

  const magnet = new THREE.Group();
  magnet.rotation.z = Math.PI; // Arch curving upward/outward like classic magnet
  magnet.position.y = 0.04;

  // Smooth rounded U-arc body
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.095, 14, 24, Math.PI), redMat);
  arc.castShadow = true;
  magnet.add(arc);

  // Straight legs + metallic silver pole tips
  for (const sx of [-0.28, 0.28]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.24, 16), redMat);
    leg.position.set(sx, -0.12, 0);
    leg.castShadow = true;
    magnet.add(leg);

    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.13, 16), tipMat);
    tip.position.set(sx, -0.29, 0);
    tip.castShadow = true;
    magnet.add(tip);
  }

  group.add(magnet);

  // Delicate floating magnetic wave ring around poles
  const waveRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 10, 28), goldWaveMat);
  waveRing.rotation.x = Math.PI / 2.2;
  waveRing.position.y = -0.3;
  group.add(waveRing);

  // Two tiny orbiting gold sparks representing pulled coins
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (const sx of [-0.36, 0.36]) {
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), sparkMat);
    spark.position.set(sx, 0.32, 0);
    group.add(spark);
  }

  return group;
}

export function createTimeFreezeCollectible(): THREE.Group {
  const group = new THREE.Group();

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: 0x0284c7,
    emissiveIntensity: 0.42,
    transparent: true,
    opacity: 0.92,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    metalness: 0.85,
    roughness: 0.18,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.25,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
  });

  // Top & bottom hourglass crystal cones
  const topCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 6), iceMat);
  topCone.rotation.x = Math.PI;
  topCone.position.y = 0.2;
  topCone.castShadow = true;
  group.add(topCone);

  const botCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 6), iceMat);
  botCone.position.y = -0.2;
  botCone.castShadow = true;
  group.add(botCone);

  // Metallic chrono end-caps
  for (const sy of [-0.43, 0.43]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 6), capMat);
    cap.position.y = sy;
    cap.castShadow = true;
    group.add(cap);
  }

  // Orbiting frost rings
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 10, 28), ringMat);
  ringA.rotation.x = Math.PI / 2.6;
  ringA.rotation.y = 0.35;
  group.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 8, 24), ringMat);
  ringB.rotation.x = Math.PI / 3;
  ringB.rotation.y = -0.9;
  group.add(ringB);

  // Frost diamond core
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0xf0f9ff }),
  );
  group.add(core);

  return group;
}

export function createGiftBoxCollectible(): THREE.Group {
  const group = new THREE.Group();

  const boxMat = new THREE.MeshPhysicalMaterial({
    color: 0x10b981,
    metalness: 0.25,
    roughness: 0.26,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    emissive: 0x047857,
    emissiveIntensity: 0.28,
  });
  const lidMat = new THREE.MeshPhysicalMaterial({
    color: 0x34d399,
    metalness: 0.25,
    roughness: 0.24,
    clearcoat: 0.9,
    emissive: 0x059669,
    emissiveIntensity: 0.26,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.72,
    roughness: 0.22,
    emissive: 0xd97706,
    emissiveIntensity: 0.36,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.65,
  });

  // Main cube body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.66), boxMat);
  body.position.y = -0.06;
  body.castShadow = true;
  group.add(body);

  // Slightly wider gift lid
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.74), lidMat);
  lid.position.y = 0.28;
  lid.castShadow = true;
  group.add(lid);

  // Crossed gold satin ribbons
  const ribX = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.74, 0.13), ribbonMat);
  ribX.position.y = 0.0;
  group.add(ribX);

  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.74, 0.76), ribbonMat);
  ribZ.position.y = 0.0;
  group.add(ribZ);

  // Festive bow loops on top
  for (const angle of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 8, 16), ribbonMat);
    loop.position.set(Math.cos(angle) * 0.12, 0.44, Math.sin(angle) * 0.12);
    loop.rotation.y = -angle;
    loop.rotation.x = 0.55;
    group.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), ribbonMat);
  knot.position.y = 0.41;
  group.add(knot);

  // Golden surprise halo ring below the gift
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.025, 10, 28), glowMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = -0.34;
  group.add(halo);

  return group;
}

// ---------- UNIVERSITY OF GHANA CAMPUS ARCHITECTURE ----------

export function createAkuafoHall(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.stuccoWall,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.035,
    color: 0xf7efe0,
    roughness: 0.88,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: textures.terracottaRoof,
    bumpMap: textures.terracottaBump,
    bumpScale: 0.055,
    roughness: 0.78,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.015,
    roughness: 0.76,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.stuccoWall,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.025,
    color: 0xcbc2b3,
    roughness: 0.88,
  });
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    map: textures.glassReflect,
    color: 0xe2f0fb,
    roughness: 0.1,
    metalness: 0.3,
    clearcoat: 0.9,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, roughness: 0.65 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.75, roughness: 0.42 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.62, metalness: 0.25 });

  // Grounded stone plinth foundation
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.5, 18.4), concreteMat);
  plinth.position.set(0, 0.25, 0);
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main 2-story textured stucco wing
  const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(8.5, 8.0, 18), wallMat);
  mainBlock.position.set(0, 4.4, 0);
  mainBlock.castShadow = true;
  mainBlock.receiveShadow = true;
  group.add(mainBlock);

  // Horizontal cornice band separating stories
  const midCornice = new THREE.Mesh(new THREE.BoxGeometry(8.85, 0.28, 18.35), concreteMat);
  midCornice.position.set(0, 4.25, 0);
  group.add(midCornice);

  // Terracotta barrel-tiled hip roof with overhanging eaves
  const eaves = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.3, 19.2), trimMat);
  eaves.position.set(0.2, 8.45, 0);
  group.add(eaves);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(7.6, 3.0, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.02, 1.0, 2.02);
  roof.position.set(0, 10.0, 0);
  roof.castShadow = true;
  group.add(roof);

  // Front verandah colonnade facing the road (+X side)
  const verandahFloor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.34, 17.8), concreteMat);
  verandahFloor.position.set(5.15, 4.18, 0);
  verandahFloor.receiveShadow = true;
  group.add(verandahFloor);

  // Balcony top rail + wrought iron balusters
  const railCap = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 17.8), trimMat);
  railCap.position.set(6.05, 5.15, 0);
  group.add(railCap);
  const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 17.8), ironMat);
  railBot.position.set(6.05, 4.42, 0);
  group.add(railBot);
  for (let bz = -8.2; bz <= 8.2; bz += 0.9) {
    const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 6), ironMat);
    picket.position.set(6.05, 4.78, bz);
    group.add(picket);
  }

  // Colonnade pillars with square bases & capitals
  for (let pz = -7.5; pz <= 7.5; pz += 3.0) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.68), concreteMat);
    colBase.position.set(5.9, 0.24, pz);
    group.add(colBase);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 7.9, 0.46), wallMat);
    pillar.position.set(5.9, 4.35, pz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.68), concreteMat);
    capital.position.set(5.9, 8.25, pz);
    group.add(capital);
  }

  // Recessed framed dormitory windows with sky reflection, mullions, sills, and AC units
  for (let wz = -6.0; wz <= 6.0; wz += 3.0) {
    for (const wy of [2.35, 6.05]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.56, 1.46), frameMat);
      frame.position.set(4.24, wy, wz);
      group.add(frame);

      const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.38), windowGlassMat);
      glass.rotation.y = Math.PI / 2;
      glass.position.set(4.36, wy, wz);
      group.add(glass);

      const vMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.42, 0.06), frameMat);
      vMullion.position.set(4.37, wy, wz);
      group.add(vMullion);

      const hMullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.32), frameMat);
      hMullion.position.set(4.37, wy, wz);
      group.add(hMullion);

      const sill = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 1.66), concreteMat);
      sill.position.set(4.35, wy - 0.82, wz);
      group.add(sill);

      // Concrete rain hood above each window
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 1.64), trimMat);
      hood.position.set(4.36, wy + 0.84, wz);
      group.add(hood);
    }

    // Occasional exterior AC condenser box mounted on lower facade
    if (wz === -3.0 || wz === 3.0) {
      const ac = new THREE.Mesh(createRoundedPropGeo(0.36, 0.48, 0.68, 0.04), acMat);
      ac.position.set(4.45, 5.15, wz + 1.1);
      ac.castShadow = true;
      group.add(ac);
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12), ironMat);
      fan.rotation.z = Math.PI / 2;
      fan.position.set(4.63, 5.15, wz + 1.0);
      group.add(fan);
    }
  }

  // Hall signboard (strictly hidden until player enters that campus area)
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.75, 7.2),
    new THREE.MeshStandardMaterial({ map: textures.akuafoSign, roughness: 0.45 }),
  );
  sign.position.set(6.18, 7.35, 0);
  sign.visible = false;
  group.add(sign);
  group.userData.signMesh = sign;

  return group;
}

export function createLectureHall(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    map: textures.stuccoWall,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.032,
    color: 0xeee8dc,
    roughness: 0.86,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    bumpMap: textures.sidewalkBump,
    bumpScale: 0.025,
    color: 0xd0d5dc,
    roughness: 0.85,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.015,
    roughness: 0.64,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: textures.glassReflect,
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1.0,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x164e2e,
    bumpMap: textures.stuccoBump,
    bumpScale: 0.02,
    roughness: 0.72,
  });
  const mullionMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.35,
  });

  // Grounded stone plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.55, 18.4), concreteMat);
  plinth.position.set(0, 0.275, 0);
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main academic block
  const block = new THREE.Mesh(new THREE.BoxGeometry(9.0, 9.0, 18), wallMat);
  block.position.set(0, 4.9, 0);
  block.castShadow = true;
  block.receiveShadow = true;
  group.add(block);

  // Modernist cantilevered roof overhang with dark trim edge
  const overhang = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.58, 19.2), roofMat);
  overhang.position.set(-0.45, 9.65, 0);
  overhang.castShadow = true;
  group.add(overhang);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.16, 19.4), mullionMat);
  roofTrim.position.set(-0.45, 9.95, 0);
  group.add(roofTrim);

  // Stepped entry portico + stainless handrail facing road (-X side)
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.4 - s * 0.45, 0.22, 7.2 - s * 0.4), concreteMat);
    step.position.set(-5.3 + s * 0.22, 0.11 + s * 0.22, 0);
    step.receiveShadow = true;
    group.add(step);
  }
  for (const hz of [-2.4, 2.4]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.2, 8), mullionMat);
    rail.rotation.z = Math.PI / 2 - 0.26;
    rail.position.set(-5.45, 1.05, hz);
    group.add(rail);
  }

  // Tall concrete brise-soleil louver fins
  for (let lz = -7.2; lz <= 7.2; lz += 2.4) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 8.75, 0.28), concreteMat);
    fin.position.set(-4.85, 4.7, lz);
    fin.castShadow = true;
    fin.receiveShadow = true;
    group.add(fin);
  }

  // Continuous horizontal sky-reflective window bands + aluminum mullions
  for (const wy of [2.75, 6.05]) {
    const glassBand = new THREE.Mesh(new THREE.PlaneGeometry(15.6, 1.75), glassMat);
    glassBand.rotation.y = -Math.PI / 2;
    glassBand.position.set(-4.52, wy, 0);
    group.add(glassBand);

    for (let mz = -7.2; mz <= 7.2; mz += 1.2) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.82, 0.06), mullionMat);
      m.position.set(-4.54, wy, mz);
      group.add(m);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 16.0), concreteMat);
    sill.position.set(-4.6, wy - 0.92, 0);
    group.add(sill);
  }

  // Academic blue frieze + signboard (strictly hidden until player enters area)
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 18.1), accentMat);
  frieze.position.set(-4.65, 8.75, 0);
  group.add(frieze);

  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.75, 7.2),
    new THREE.MeshStandardMaterial({ map: textures.lectureSign, roughness: 0.42 }),
  );
  sign.position.set(-5.15, 7.65, 0);
  sign.visible = false;
  group.add(sign);
  group.userData.signMesh = sign;

  return group;
}

export function createPalmTree(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: textures.palmBark,
    bumpMap: textures.palmBarkBump,
    bumpScale: 0.055,
    roughness: 0.94,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a2c,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const frondDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2c5e22,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const spineMat = new THREE.MeshStandardMaterial({ color: 0x4b6e29, roughness: 0.8 });

  // Organic curved tapering trunk via TubeGeometry along a graceful curve
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.22, 1.8, 0.05),
    new THREE.Vector3(0.55, 3.8, -0.06),
    new THREE.Vector3(0.75, 5.75, 0),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 16, 0.25, 10, false);
  // Taper trunk vertices gracefully from thick base to narrow crown neck
  const posAttr = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vy = posAttr.getY(i);
    const t = Math.min(1, Math.max(0, vy / 5.75));
    const center = curve.getPoint(t);
    const scale = 1.28 - t * 0.56;
    posAttr.setXYZ(
      i,
      center.x + (posAttr.getX(i) - center.x) * scale,
      vy,
      center.z + (posAttr.getZ(i) - center.z) * scale,
    );
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Subtle swaying crown anchor at trunk tip
  const crown = new THREE.Group();
  crown.position.set(0.75, 5.72, 0);
  group.add(crown);
  group.userData.crown = crown;

  // Cluster of coconuts tucked beneath fronds
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x4f2a10, roughness: 0.88 });
  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2 + 0.4;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), cocoMat);
    coco.scale.set(1, 1.15, 1);
    coco.position.set(Math.cos(ca) * 0.22, -0.14, Math.sin(ca) * 0.22);
    crown.add(coco);
  }

  // 11 Arching feathered palm fronds (curved spine + individual leaflet blades!)
  const frondCount = 11;
  const leafletGeo = new THREE.PlaneGeometry(0.95, 0.16);
  for (let f = 0; f < frondCount; f++) {
    const isUpper = f % 2 === 0;
    const frondGroup = new THREE.Group();
    frondGroup.rotation.y = (f / frondCount) * Math.PI * 2 + (isUpper ? 0 : 0.18);
    frondGroup.rotation.z = isUpper ? 0.14 : -0.22;

    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1.1, isUpper ? 0.72 : 0.35, 0),
      new THREE.Vector3(2.35, isUpper ? 0.42 : -0.35, 0),
      new THREE.Vector3(3.3, isUpper ? -0.58 : -1.45, 0),
    ]);
    const spineMesh = new THREE.Mesh(
      new THREE.TubeGeometry(spineCurve, 10, 0.032, 5, false),
      spineMat,
    );
    frondGroup.add(spineMesh);

    const leafMat = isUpper ? frondMat : frondDarkMat;
    // Feathered pairs of angled leaflets along the curved spine
    for (let l = 1; l <= 9; l++) {
      const t = l / 10;
      const pt = spineCurve.getPoint(t);
      const bladeScale = Math.sin(t * Math.PI * 0.92 + 0.12) * 0.95;
      for (const side of [-1, 1] as const) {
        const blade = new THREE.Mesh(leafletGeo, leafMat);
        blade.position.set(pt.x, pt.y - 0.04, pt.z + side * 0.36 * bladeScale);
        blade.scale.set(bladeScale, bladeScale * 1.1, 1);
        blade.rotation.y = side * 0.92;
        blade.rotation.x = side * 0.42;
        blade.rotation.z = -0.35;
        frondGroup.add(blade);
      }
    }

    crown.add(frondGroup);
  }

  return group;
}

export function createStreetLamp(): THREE.Group {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, metalness: 0.78, roughness: 0.36 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.8 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7d6,
    emissive: 0xffd27d,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.36, 10), baseMat);
  plinth.position.y = 0.18;
  group.add(plinth);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 5.4, 10), poleMat);
  post.position.y = 3.0;
  post.castShadow = true;
  group.add(post);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.5, 0),
    new THREE.Vector3(0.45, 5.95, 0),
    new THREE.Vector3(1.15, 5.9, 0),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.045, 8, false), poleMat);
  group.add(arm);

  const hood = new THREE.Mesh(createRoundedPropGeo(0.56, 0.14, 0.28, 0.04), poleMat);
  hood.position.set(1.25, 5.92, 0);
  group.add(hood);

  const diffuser = new THREE.Mesh(createRoundedPropGeo(0.42, 0.07, 0.2, 0.02), bulbMat);
  diffuser.position.set(1.25, 5.83, 0);
  group.add(diffuser);

  group.userData.bulbMat = bulbMat;
  return group;
}

export function createRoadsideShrub(textures: TextureBundle): THREE.Group {
  const group = new THREE.Group();
  const curbMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    bumpMap: textures.sidewalkBump,
    bumpScale: 0.02,
    color: 0xc2b8a8,
    roughness: 0.88,
  });
  const bushDark = new THREE.MeshStandardMaterial({
    color: 0x2a5c24,
    bumpMap: textures.grassBump,
    bumpScale: 0.03,
    roughness: 0.9,
  });
  const bushLight = new THREE.MeshStandardMaterial({
    color: 0x3e7830,
    bumpMap: textures.grassBump,
    bumpScale: 0.03,
    roughness: 0.86,
  });

  // Low concrete border planter
  const planter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 3.6), curbMat);
  planter.position.y = 0.12;
  planter.receiveShadow = true;
  group.add(planter);

  // Layered organic foliage spheres
  const puffs = [
    [0, 0.56, -1.15, 0.52, bushDark],
    [0.14, 0.66, -0.5, 0.58, bushLight],
    [-0.1, 0.52, 0.18, 0.5, bushDark],
    [0.08, 0.64, 0.82, 0.56, bushLight],
    [-0.08, 0.5, 1.32, 0.44, bushDark],
  ] as const;
  for (const [px, py, pz, r, mat] of puffs) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    puff.position.set(px, py, pz);
    puff.scale.set(1.0, 0.78, 1.08);
    puff.castShadow = true;
    puff.receiveShadow = true;
    group.add(puff);
  }
  return group;
}

export function createStormGrate(): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x292d32, metalness: 0.75, roughness: 0.58 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.88), ironMat);
  plate.position.y = 0.015;
  group.add(plate);
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.95 });
  for (let sz = -0.3; sz <= 0.3; sz += 0.15) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.055), slotMat);
    slot.position.set(0, 0.018, sz);
    group.add(slot);
  }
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
  const pillarMat = new THREE.MeshStandardMaterial({ color: pillarColor, roughness: 0.68 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.82 });
  const signMat = new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.38 });

  // Tall beveled columns on either side of the 3-lane road (outside sidewalks at x = ±5.4)
  for (const sx of [-5.4, 5.4]) {
    const plinth = new THREE.Mesh(createRoundedPropGeo(1.18, 0.64, 1.18, 0.05), baseMat);
    plinth.position.set(sx, 0.32, 0);
    group.add(plinth);

    const col = new THREE.Mesh(createRoundedPropGeo(0.8, 5.5, 0.8, 0.06), pillarMat);
    col.position.set(sx, 3.25, 0);
    col.castShadow = true;
    group.add(col);

    const cap = new THREE.Mesh(createRoundedPropGeo(1.12, 0.3, 1.12, 0.04), baseMat);
    cap.position.set(sx, 6.05, 0);
    group.add(cap);
  }

  // Overhead beveled span beam + Campus Name Signboard facing approaching player (+Z)
  const span = new THREE.Mesh(createRoundedPropGeo(11.9, 1.76, 0.66, 0.06), pillarMat);
  span.position.set(0, 5.85, 0);
  span.castShadow = true;
  group.add(span);

  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.45), signMat);
  signFace.position.set(0, 5.85, 0.36);
  group.add(signFace);

  return group;
}

// ---------- NEW POWER-UPS: SHIELD & HOVERBOARD ----------

export function createShieldCollectible(): THREE.Group {
  const group = new THREE.Group();

  // Translucent energy shell
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.7,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.42,
  });
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.56, 1), orbMat);
  group.add(orb);

  // Metallic crest shield core inside bubble
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 0.34);
  shieldShape.lineTo(0.28, 0.2);
  shieldShape.lineTo(0.22, -0.1);
  shieldShape.lineTo(0, -0.34);
  shieldShape.lineTo(-0.22, -0.1);
  shieldShape.lineTo(-0.28, 0.2);
  shieldShape.closePath();

  const crestGeo = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  crestGeo.center();
  const crestMat = new THREE.MeshStandardMaterial({
    color: 0xecfdf5,
    emissive: 0x34d399,
    emissiveIntensity: 0.55,
    metalness: 0.75,
    roughness: 0.22,
  });
  const crest = new THREE.Mesh(crestGeo, crestMat);
  group.add(crest);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.85,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.032, 8, 28), ringMat);
  ring.rotation.x = Math.PI / 2.2;
  group.add(ring);

  return group;
}

export function createHoverboardMesh(): THREE.Group {
  const group = new THREE.Group();

  const deckShape = new THREE.Shape();
  deckShape.moveTo(-0.34, -0.82);
  deckShape.quadraticCurveTo(0, -1.16, 0.34, -0.82);
  deckShape.lineTo(0.38, 0.78);
  deckShape.quadraticCurveTo(0, 1.12, -0.38, 0.78);
  deckShape.closePath();

  const deckGeo = new THREE.ExtrudeGeometry(deckShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  deckGeo.rotateX(Math.PI / 2);
  deckGeo.center();

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.65,
    roughness: 0.28,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  group.add(deck);

  // Glowing neon deck stripe
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 1.48), stripeMat);
  stripe.position.y = 0.075;
  group.add(stripe);

  // Dual glowing thruster pads beneath deck
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.9,
  });
  for (const gz of [-0.55, 0.55]) {
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 20), glowMat);
    pad.rotation.x = Math.PI / 2;
    pad.position.set(0, -0.07, gz);
    group.add(pad);
  }

  // Rear cyan exhaust fins
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.35,
    roughness: 0.25,
  });
  for (const fx of [-0.26, 0.26]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.34), finMat);
    fin.position.set(fx, 0.04, 0.85);
    group.add(fin);
  }

  group.userData = {
    deckMat,
    stripeMat,
    glowMat,
    finMat,
  };

  return group;
}

export function createHoverboardCollectible(): THREE.Group {
  const group = new THREE.Group();
  const miniBoard = createHoverboardMesh();
  miniBoard.scale.setScalar(0.68);
  miniBoard.rotation.z = 0.32;
  miniBoard.rotation.x = 0.25;
  group.add(miniBoard);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.64, 0.028, 8, 26),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.78 }),
  );
  halo.rotation.x = Math.PI / 2.3;
  group.add(halo);
  return group;
}

// ---------- LECTURER ATTACK PROJECTILE (Chalk & Red Exam Folio) ----------

export function createLecturerProjectile(): THREE.Group {
  const group = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xfef2f2,
    emissive: 0xef4444,
    emissiveIntensity: 0.55,
    roughness: 0.5,
  });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.84), paperMat);
  group.add(sheet);

  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 1.4,
  });
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.14), bandMat);
  group.add(band);

  const aura = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.04, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 }),
  );
  aura.rotation.x = Math.PI / 2;
  group.add(aura);

  return group;
}

// ---------- DISTINCT CAMPUS ZONE ROADSIDE LANDMARKS ----------

export function createCampusZoneLandmark(zoneIndex: number): THREE.Group {
  const group = new THREE.Group();
  const idx = ((zoneIndex % 6) + 6) % 6;

  if (idx === 0) {
    // Accra Technical University — Twin Navy Technical Pillars with Amber Ring & Golden Spire
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.0, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 }),
    );
    plinth.position.y = 0.5;
    group.add(plinth);
    const leftPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 5.2, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.45, metalness: 0.35 }),
    );
    leftPillar.position.set(-0.68, 3.6, 0);
    leftPillar.castShadow = true;
    group.add(leftPillar);
    const rightPillar = leftPillar.clone();
    rightPillar.position.set(0.68, 3.6, 0);
    group.add(rightPillar);
    const crossBeam = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.55, 1.05),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, metalness: 0.55, roughness: 0.3 }),
    );
    crossBeam.position.y = 5.4;
    group.add(crossBeam);
    const techRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.14, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.8, metalness: 0.7, roughness: 0.2 }),
    );
    techRing.position.y = 3.55;
    techRing.rotation.y = Math.PI / 2;
    group.add(techRing);
    const apex = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.58, 0),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.6, metalness: 0.65, roughness: 0.25 }),
    );
    apex.position.y = 6.55;
    group.add(apex);
  } else if (idx === 1) {
    // University of Ghana — Golden Clock Tower / Balme Dome accent
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.4, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 }),
    );
    base.position.y = 0.7;
    group.add(base);
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 5.2, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6 }),
    );
    tower.position.y = 4.0;
    tower.castShadow = true;
    group.add(tower);
    const dial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.12, 18),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfacc15, emissiveIntensity: 0.6 }),
    );
    dial.rotation.z = Math.PI / 2;
    dial.position.set(0.78, 5.4, 0);
    group.add(dial);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.28, 1.4, 4),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4, roughness: 0.35 }),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 7.3;
    group.add(roof);
  } else if (idx === 2) {
    // KNUST — Giant Engineering Golden Gear Monument
    const ped = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.8, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.7 }),
    );
    ped.position.y = 0.9;
    group.add(ped);
    const gear = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.28, 10, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 }),
    );
    gear.position.y = 3.55;
    gear.rotation.y = Math.PI / 2;
    gear.castShadow = true;
    group.add(gear);
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, 0.42, 12),
      new THREE.MeshStandardMaterial({ color: 0x166534, metalness: 0.4, roughness: 0.35 }),
    );
    inner.rotation.z = Math.PI / 2;
    inner.position.y = 3.55;
    group.add(inner);
  } else if (idx === 3) {
    // UCC — Coastal Lighthouse Tower (terracotta & cream stripes)
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 1.15, 6.2, 14),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 }),
    );
    body.position.y = 3.1;
    body.castShadow = true;
    group.add(body);
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.96, 1.5, 14),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 }),
    );
    stripe.position.y = 3.2;
    group.add(stripe);
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.52, 0.85, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 1.4 }),
    );
    lantern.position.y = 6.6;
    group.add(lantern);
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 0.9, 12),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 }),
    );
    cap.position.y = 7.45;
    group.add(cap);
  } else if (idx === 4) {
    // Ashesi — Modernist Red & Sandstone Courtyard Sculpture
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.5, 0.8, 8),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 }),
    );
    plinth.position.y = 0.4;
    group.add(plinth);
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(1.6, 0.24, 10, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.3 }),
    );
    arc.position.y = 0.9;
    arc.rotation.y = Math.PI / 2;
    arc.castShadow = true;
    group.add(arc);
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.45, metalness: 0.7 }),
    );
    orb.position.y = 2.9;
    group.add(orb);
  } else {
    // UPSA — Sleek Glass Skyline Spire with Cyan Accent
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 6.8, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.18 }),
    );
    glass.position.y = 3.4;
    glass.castShadow = true;
    group.add(glass);
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.32, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.5 }),
    );
    glow.position.y = 5.4;
    group.add(glow);
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 }),
    );
    spire.position.y = 7.9;
    group.add(spire);
  }

  return group;
}

export function createCounterOrbMesh(): THREE.Group {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.9,
    metalness: 0.2,
    roughness: 0.15,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), coreMat);
  group.add(core);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    transparent: true,
    opacity: 0.92,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.055, 8, 24), ringMat);
  group.add(ring);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 24), ringMat);
  ring2.rotation.x = Math.PI / 2;
  group.add(ring2);
  return group;
}

export function createFinishLineArch(): THREE.Group {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.55,
    roughness: 0.3,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.5,
    metalness: 0.6,
    roughness: 0.25,
  });

  for (const px of [-4.7, 4.7]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 6.2, 12), postMat);
    post.position.set(px, 3.1, 0);
    post.castShadow = true;
    group.add(post);

    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), goldMat);
    cap.position.set(px, 6.35, 0);
    group.add(cap);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sq = 32;
    for (let y = 0; y < 128; y += sq) {
      for (let x = 0; x < 512; x += sq) {
        const isBlack = ((x / sq) + (y / sq)) % 2 === 0;
        ctx.fillStyle = isBlack ? '#09090b' : '#f8fafc';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(126, 26, 260, 76);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(126, 26, 260, 76);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', 256, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const bannerMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.35,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.28,
  });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.8, 0.34), bannerMat);
  banner.position.set(0, 5.4, 0);
  banner.castShadow = true;
  group.add(banner);

  const stripTex = new THREE.CanvasTexture(canvas);
  stripTex.colorSpace = THREE.SRGBColorSpace;
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 1.5),
    new THREE.MeshBasicMaterial({ map: stripTex, transparent: true, opacity: 0.94, depthWrite: false }),
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.035, 0);
  group.add(strip);

  return group;
}
