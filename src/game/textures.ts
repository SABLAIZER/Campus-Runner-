import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface TextureBundle {
  road: THREE.CanvasTexture;
  roadBump: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  sidewalkBump: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  stuccoWall: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  terracottaRoof: THREE.CanvasTexture;
  terracottaBump: THREE.CanvasTexture;
  woodGrain: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  palmBark: THREE.CanvasTexture;
  palmBarkBump: THREE.CanvasTexture;
  glassReflect: THREE.CanvasTexture;
  ghanaFlag: THREE.CanvasTexture;
  akuafoSign: THREE.CanvasTexture;
  lectureSign: THREE.CanvasTexture;
  trotroDestination: THREE.CanvasTexture;
  trotroSide: THREE.CanvasTexture;
  pastQuestions: THREE.CanvasTexture;
  pureWater: THREE.CanvasTexture;
  hazardStripes: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

// Deterministic pseudo-random so textures look consistent & artifact-free
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCampusTextures(maxAnisotropy: number): TextureBundle {
  const aniso = Math.min(maxAnisotropy || 4, 8);
  const rand = mulberry32(20261221);

  // 1. 3-Lane Campus Asphalt Road (Color + Bump + Roughness)
  const [roadCanvas, roadCtx] = makeCanvas(512, 512);
  const [roadBumpC, roadBumpCtx] = makeCanvas(512, 512);
  const [roadRoughC, roadRoughCtx] = makeCanvas(512, 512);

  roadCtx.fillStyle = '#32363c';
  roadCtx.fillRect(0, 0, 512, 512);
  roadBumpCtx.fillStyle = '#808080';
  roadBumpCtx.fillRect(0, 0, 512, 512);
  roadRoughCtx.fillStyle = '#dcdcdc'; // mostly matte asphalt
  roadRoughCtx.fillRect(0, 0, 512, 512);

  // Subtle sun-bleached asphalt patches
  for (let i = 0; i < 18; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const rx = 28 + rand() * 64;
    const ry = 40 + rand() * 90;
    const g = roadCtx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    const dark = rand() > 0.5;
    g.addColorStop(0, dark ? 'rgba(20,22,26,0.22)' : 'rgba(84,88,94,0.16)');
    g.addColorStop(1, 'rgba(50,54,60,0)');
    roadCtx.fillStyle = g;
    roadCtx.fillRect(px - rx, py - ry, rx * 2, ry * 2);
  }

  // Fine mineral aggregate speckle + bump grain
  for (let i = 0; i < 16000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const shade = 34 + Math.floor(rand() * 38);
    const warm = Math.floor(rand() * 4);
    roadCtx.fillStyle = `rgb(${shade + warm},${shade + 1},${shade})`;
    roadCtx.fillRect(x, y, 2, 2);

    const b = 85 + Math.floor(rand() * 95);
    roadBumpCtx.fillStyle = `rgb(${b},${b},${b})`;
    roadBumpCtx.fillRect(x, y, 2, 2);
  }

  // Tire wear tracks (slightly darker + smoother sheen in golden sunlight)
  const laneCenters = [85, 256, 427];
  laneCenters.forEach((cx) => {
    for (const off of [-24, 24]) {
      const tx = cx + off;
      const colGrad = roadCtx.createLinearGradient(tx - 18, 0, tx + 18, 0);
      colGrad.addColorStop(0, 'rgba(18,20,24,0)');
      colGrad.addColorStop(0.5, 'rgba(18,20,24,0.34)');
      colGrad.addColorStop(1, 'rgba(18,20,24,0)');
      roadCtx.fillStyle = colGrad;
      roadCtx.fillRect(tx - 18, 0, 36, 512);

      const roughGrad = roadRoughCtx.createLinearGradient(tx - 16, 0, tx + 16, 0);
      roughGrad.addColorStop(0, 'rgba(120,120,120,0)');
      roughGrad.addColorStop(0.5, 'rgba(115,115,115,0.55)');
      roughGrad.addColorStop(1, 'rgba(120,120,120,0)');
      roadRoughCtx.fillStyle = roughGrad;
      roadRoughCtx.fillRect(tx - 16, 0, 32, 512);
    }
  });

  // Hairline tarred asphalt cracks
  roadCtx.strokeStyle = 'rgba(18,20,24,0.65)';
  roadBumpCtx.strokeStyle = '#282828';
  for (let c = 0; c < 6; c++) {
    let cx = 36 + rand() * 440;
    let cy = rand() * 512;
    roadCtx.lineWidth = 1 + rand() * 1.2;
    roadBumpCtx.lineWidth = 1.6;
    roadCtx.beginPath();
    roadBumpCtx.beginPath();
    roadCtx.moveTo(cx, cy);
    roadBumpCtx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (rand() - 0.5) * 28;
      cy += 14 + rand() * 24;
      roadCtx.lineTo(cx, cy);
      roadBumpCtx.lineTo(cx, cy);
    }
    roadCtx.stroke();
    roadBumpCtx.stroke();
  }

  // Slight dusty Ghanaian laterite shoulder blend along curb edges
  for (const [start, end] of [
    [0, 38],
    [512, 474],
  ]) {
    const dustGrad = roadCtx.createLinearGradient(start, 0, end, 0);
    dustGrad.addColorStop(0, 'rgba(138, 92, 56, 0.34)');
    dustGrad.addColorStop(1, 'rgba(138, 92, 56, 0)');
    roadCtx.fillStyle = dustGrad;
    roadCtx.fillRect(Math.min(start, end), 0, 38, 512);
  }

  // Weathered edge yellow road boundary lines
  roadCtx.fillStyle = '#e0b034';
  roadCtx.fillRect(10, 0, 8, 512);
  roadCtx.fillRect(494, 0, 8, 512);
  for (let i = 0; i < 400; i++) {
    const sx = rand() > 0.5 ? 10 + rand() * 8 : 494 + rand() * 8;
    const sy = rand() * 512;
    roadCtx.fillStyle = 'rgba(50,54,60,0.45)';
    roadCtx.fillRect(sx, sy, 2, 3);
  }

  // Dashed weathered white lane dividers
  for (let y = 16; y < 512; y += 96) {
    roadCtx.fillStyle = '#ebeae6';
    roadCtx.fillRect(166, y, 10, 54);
    roadCtx.fillRect(336, y, 10, 54);
    roadRoughCtx.fillStyle = '#b4b4b4';
    roadRoughCtx.fillRect(166, y, 10, 54);
    roadRoughCtx.fillRect(336, y, 10, 54);
  }
  const road = finalizeTexture(roadCanvas, aniso, 1, 2, true);
  const roadBump = finalizeTexture(roadBumpC, aniso, 1, 2, false);
  const roadRoughness = finalizeTexture(roadRoughC, aniso, 1, 2, false);

  // 2. Sidewalk paving blocks with recessed grout bump map
  const [swCanvas, swCtx] = makeCanvas(256, 256);
  const [swBumpC, swBumpCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#9e9585';
  swCtx.fillRect(0, 0, 256, 256);
  swBumpCtx.fillStyle = '#383838';
  swBumpCtx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 64) {
    const rowShift = (y / 64) % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 288; x += 64) {
      const tint = 192 + Math.floor(rand() * 24);
      const warm = Math.floor(rand() * 10);
      swCtx.fillStyle = `rgb(${tint + warm}, ${tint + warm - 10}, ${tint - 22})`;
      swCtx.fillRect(x + rowShift + 2, y + 2, 60, 60);

      swBumpCtx.fillStyle = '#cfcfcf';
      swBumpCtx.fillRect(x + rowShift + 3, y + 3, 58, 58);
    }
  }
  for (let i = 0; i < 3600; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    swCtx.fillStyle = rand() > 0.5 ? 'rgba(90,78,64,0.12)' : 'rgba(255,248,232,0.14)';
    swCtx.fillRect(x, y, 2, 2);
    const b = 155 + Math.floor(rand() * 60);
    swBumpCtx.fillStyle = `rgb(${b},${b},${b})`;
    swBumpCtx.fillRect(x, y, 2, 2);
  }
  const sidewalk = finalizeTexture(swCanvas, aniso, 1, 4, true);
  const sidewalkBump = finalizeTexture(swBumpC, aniso, 1, 4, false);

  // 3. Tropical Campus Lawn (grass + subtle warm laterite soil patches)
  const [grCanvas, grCtx] = makeCanvas(256, 256);
  const [grBumpC, grBumpCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = '#477234';
  grCtx.fillRect(0, 0, 256, 256);
  grBumpCtx.fillStyle = '#707070';
  grBumpCtx.fillRect(0, 0, 256, 256);

  for (let p = 0; p < 16; p++) {
    const px = rand() * 256;
    const py = rand() * 256;
    const r = 18 + rand() * 34;
    const grad = grCtx.createRadialGradient(px, py, 2, px, py, r);
    grad.addColorStop(0, p % 4 === 0 ? 'rgba(132, 92, 54, 0.36)' : 'rgba(96, 126, 48, 0.32)');
    grad.addColorStop(1, 'rgba(71, 114, 52, 0)');
    grCtx.fillStyle = grad;
    grCtx.fillRect(px - r, py - r, r * 2, r * 2);
  }

  for (let i = 0; i < 6500; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const g = 78 + Math.floor(rand() * 58);
    const r = Math.floor(g * (0.58 + rand() * 0.16));
    const b = Math.floor(g * 0.36);
    grCtx.fillStyle = `rgb(${r},${g},${b})`;
    grCtx.fillRect(x, y, 2, 4);

    const bv = 80 + Math.floor(rand() * 140);
    grBumpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    grBumpCtx.fillRect(x, y, 2, 3);
  }
  const grass = finalizeTexture(grCanvas, aniso, 5, 4, true);
  const grassBump = finalizeTexture(grBumpC, aniso, 5, 4, false);

  // 4. Tropical Stucco Plaster Wall + Weathering (kills flat Roblox building walls!)
  const [stCanvas, stCtx] = makeCanvas(256, 256);
  const [stBumpC, stBumpCtx] = makeCanvas(256, 256);
  stCtx.fillStyle = '#ede5d6';
  stCtx.fillRect(0, 0, 256, 256);
  stBumpCtx.fillStyle = '#828282';
  stBumpCtx.fillRect(0, 0, 256, 256);

  // Subtle vertical rainwater streaks from roofline & damp base darkening
  const baseGrad = stCtx.createLinearGradient(0, 175, 0, 256);
  baseGrad.addColorStop(0, 'rgba(92, 74, 54, 0)');
  baseGrad.addColorStop(1, 'rgba(92, 74, 54, 0.28)');
  stCtx.fillStyle = baseGrad;
  stCtx.fillRect(0, 175, 256, 81);

  const topGrad = stCtx.createLinearGradient(0, 0, 0, 48);
  topGrad.addColorStop(0, 'rgba(70, 62, 50, 0.22)');
  topGrad.addColorStop(1, 'rgba(70, 62, 50, 0)');
  stCtx.fillStyle = topGrad;
  stCtx.fillRect(0, 0, 256, 48);

  // Fine plaster trowel texture
  for (let i = 0; i < 6500; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    stCtx.fillStyle = rand() > 0.5 ? 'rgba(130,115,96,0.09)' : 'rgba(255,250,240,0.12)';
    stCtx.fillRect(x, y, 3, 2);
    const b = 96 + Math.floor(rand() * 72);
    stBumpCtx.fillStyle = `rgb(${b},${b},${b})`;
    stBumpCtx.fillRect(x, y, 3, 2);
  }
  // Faint architectural expansion seams
  stCtx.fillStyle = 'rgba(110, 98, 84, 0.16)';
  stBumpCtx.fillStyle = '#555555';
  for (let y = 64; y < 256; y += 64) {
    stCtx.fillRect(0, y, 256, 1.5);
    stBumpCtx.fillRect(0, y, 256, 2);
  }
  const stuccoWall = finalizeTexture(stCanvas, aniso, 2, 2, true);
  const stuccoBump = finalizeTexture(stBumpC, aniso, 2, 2, false);

  // 5. Terracotta Barrel Roof Tiles
  const [rfCanvas, rfCtx] = makeCanvas(256, 256);
  const [rfBumpC, rfBumpCtx] = makeCanvas(256, 256);
  rfCtx.fillStyle = '#8b3519';
  rfCtx.fillRect(0, 0, 256, 256);
  rfBumpCtx.fillStyle = '#707070';
  rfBumpCtx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    for (let col = 0; col < 12; col++) {
      const x = col * 21.33 + (row % 2 === 0 ? 0 : 10);
      const shade = Math.floor(rand() * 28) - 14;
      const g = rfCtx.createLinearGradient(x, y, x + 21, y);
      g.addColorStop(0, `rgb(${112 + shade}, ${40 + Math.floor(shade * 0.4)}, ${20})`);
      g.addColorStop(0.45, `rgb(${168 + shade}, ${68 + Math.floor(shade * 0.5)}, ${34})`);
      g.addColorStop(1, `rgb(${102 + shade}, ${36 + Math.floor(shade * 0.4)}, ${18})`);
      rfCtx.fillStyle = g;
      rfCtx.fillRect(x, y, 21.5, 15.5);

      // Ridge bump shading
      const bg = rfBumpCtx.createLinearGradient(x, y, x + 21, y);
      bg.addColorStop(0, '#303030');
      bg.addColorStop(0.5, '#eaeaea');
      bg.addColorStop(1, '#303030');
      rfBumpCtx.fillStyle = bg;
      rfBumpCtx.fillRect(x, y, 21.5, 15);
    }
    rfCtx.fillStyle = 'rgba(38,14,6,0.45)';
    rfCtx.fillRect(0, y + 14.5, 256, 2);
  }
  const terracottaRoof = finalizeTexture(rfCanvas, aniso, 4, 2, true);
  const terracottaBump = finalizeTexture(rfBumpC, aniso, 4, 2, false);

  // 6. Weathered Wood Grain (wooden barrier & doors)
  const [wdCanvas, wdCtx] = makeCanvas(256, 128);
  const [wdBumpC, wdBumpCtx] = makeCanvas(256, 128);
  wdCtx.fillStyle = '#8b5122';
  wdCtx.fillRect(0, 0, 256, 128);
  wdBumpCtx.fillStyle = '#808080';
  wdBumpCtx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 2) {
    const tone = Math.sin(y * 0.25) * 14 + (rand() - 0.5) * 20;
    wdCtx.fillStyle = `rgb(${135 + tone}, ${78 + tone * 0.6}, ${34 + tone * 0.3})`;
    wdCtx.fillRect(0, y, 256, 2);
    const bv = 120 + tone * 1.4;
    wdBumpCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    wdBumpCtx.fillRect(0, y, 256, 2);
  }
  const woodGrain = finalizeTexture(wdCanvas, aniso, 1, 1, true);
  const woodBump = finalizeTexture(wdBumpC, aniso, 1, 1, false);

  // 7. Woven Cotton/Fleece Micro-Fabric Bump Map for clothes
  const [fbCanvas, fbCtx] = makeCanvas(128, 128);
  fbCtx.fillStyle = '#808080';
  fbCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const checker = ((x + y) / 2) % 2 === 0;
      const v = checker ? 150 + Math.floor(rand() * 25) : 95 + Math.floor(rand() * 25);
      fbCtx.fillStyle = `rgb(${v},${v},${v})`;
      fbCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricBump = finalizeTexture(fbCanvas, aniso, 4, 4, false);

  // 8. Ringed Palm Bark Texture
  const [pbCanvas, pbCtx] = makeCanvas(128, 256);
  const [pbBumpC, pbBumpCtx] = makeCanvas(128, 256);
  pbCtx.fillStyle = '#73543b';
  pbCtx.fillRect(0, 0, 128, 256);
  pbBumpCtx.fillStyle = '#787878';
  pbBumpCtx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 16) {
    pbCtx.fillStyle = 'rgba(48,32,20,0.52)';
    pbCtx.fillRect(0, y, 128, 5);
    pbCtx.fillStyle = 'rgba(160,132,102,0.28)';
    pbCtx.fillRect(0, y + 6, 128, 4);

    pbBumpCtx.fillStyle = '#2d2d2d';
    pbBumpCtx.fillRect(0, y, 128, 5);
    pbBumpCtx.fillStyle = '#dcdcdc';
    pbBumpCtx.fillRect(0, y + 6, 128, 5);
  }
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 128;
    const y = rand() * 256;
    pbCtx.fillStyle = rand() > 0.5 ? 'rgba(40,26,16,0.2)' : 'rgba(180,154,126,0.16)';
    pbCtx.fillRect(x, y, 2, 4);
  }
  const palmBark = finalizeTexture(pbCanvas, aniso, 3, 1, true);
  palmBark.rotation = Math.PI / 2;
  palmBark.center.set(0.5, 0.5);
  const palmBarkBump = finalizeTexture(pbBumpC, aniso, 3, 1, false);
  palmBarkBump.rotation = Math.PI / 2;
  palmBarkBump.center.set(0.5, 0.5);

  // 9. Sunlit Architectural Sky Reflection Glass (kills dead flat black windows!)
  const [glCanvas, glCtx] = makeCanvas(256, 256);
  const glGrad = glCtx.createLinearGradient(0, 0, 0, 256);
  glGrad.addColorStop(0, '#4f86b5');
  glGrad.addColorStop(0.45, '#8ec2de');
  glGrad.addColorStop(0.55, '#e8cfa6');
  glGrad.addColorStop(0.62, '#2d4554');
  glGrad.addColorStop(1, '#18242e');
  glCtx.fillStyle = glGrad;
  glCtx.fillRect(0, 0, 256, 256);
  // Subtle diagonal glass glare streaks
  glCtx.fillStyle = 'rgba(255,248,232,0.22)';
  glCtx.beginPath();
  glCtx.moveTo(20, 0);
  glCtx.lineTo(80, 0);
  glCtx.lineTo(15, 256);
  glCtx.lineTo(-20, 256);
  glCtx.closePath();
  glCtx.fill();
  const glassReflect = finalizeTexture(glCanvas, aniso, 1, 1, true);

  // 10. Ghana Flag (Red, Gold, Green + Black Star + subtle fabric weave)
  const [flagCanvas, flagCtx] = makeCanvas(512, 340);
  const bandH = 340 / 3;
  flagCtx.fillStyle = '#ce1126';
  flagCtx.fillRect(0, 0, 512, bandH);
  flagCtx.fillStyle = '#fcd116';
  flagCtx.fillRect(0, bandH, 512, bandH);
  flagCtx.fillStyle = '#006b3f';
  flagCtx.fillRect(0, bandH * 2, 512, bandH + 2);

  flagCtx.fillStyle = '#111111';
  flagCtx.beginPath();
  const starCx = 256;
  const starCy = 170;
  const outerR = 46;
  const innerR = 18;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const sx = starCx + Math.cos(angle) * r;
    const sy = starCy + Math.sin(angle) * r;
    if (i === 0) flagCtx.moveTo(sx, sy);
    else flagCtx.lineTo(sx, sy);
  }
  flagCtx.closePath();
  flagCtx.fill();
  const ghanaFlag = finalizeTexture(flagCanvas, aniso, 1, 1, true);

  // 11. Akuafo Hall Signboard (hidden until player enters campus area)
  const [akCanvas, akCtx] = makeCanvas(512, 128);
  akCtx.fillStyle = '#7c2020';
  akCtx.fillRect(0, 0, 512, 128);
  akCtx.strokeStyle = '#f3c64f';
  akCtx.lineWidth = 6;
  akCtx.strokeRect(8, 8, 496, 112);
  akCtx.fillStyle = '#fff9eb';
  akCtx.font = '800 50px sans-serif';
  akCtx.textAlign = 'center';
  akCtx.textBaseline = 'middle';
  akCtx.fillText('AKUAFO HALL', 256, 52);
  akCtx.fillStyle = '#f7d167';
  akCtx.font = '700 20px sans-serif';
  akCtx.fillText('STUDENT RESIDENCE', 256, 94);
  const akuafoSign = finalizeTexture(akCanvas, aniso, 1, 1, true);

  // 12. Lecture Hall Signboard
  const [lhCanvas, lhCtx] = makeCanvas(512, 128);
  lhCtx.fillStyle = '#14325c';
  lhCtx.fillRect(0, 0, 512, 128);
  lhCtx.strokeStyle = '#f3c64f';
  lhCtx.lineWidth = 6;
  lhCtx.strokeRect(8, 8, 496, 112);
  lhCtx.fillStyle = '#ffffff';
  lhCtx.font = '800 50px sans-serif';
  lhCtx.textAlign = 'center';
  lhCtx.textBaseline = 'middle';
  lhCtx.fillText('LECTURE HALL', 256, 52);
  lhCtx.fillStyle = '#9bd1ff';
  lhCtx.font = '700 20px sans-serif';
  lhCtx.fillText('CENTRAL ACADEMIC BLOCK', 256, 94);
  const lectureSign = finalizeTexture(lhCanvas, aniso, 1, 1, true);

  // 13. Trotro Destination Placard
  const [tdCanvas, tdCtx] = makeCanvas(256, 64);
  tdCtx.fillStyle = '#111827';
  tdCtx.fillRect(0, 0, 256, 64);
  tdCtx.strokeStyle = '#facc15';
  tdCtx.lineWidth = 4;
  tdCtx.strokeRect(3, 3, 250, 58);
  tdCtx.fillStyle = '#facc15';
  tdCtx.font = '800 24px sans-serif';
  tdCtx.textAlign = 'center';
  tdCtx.textBaseline = 'middle';
  tdCtx.fillText('CIRCLE · MADINA', 128, 33);
  const trotroDestination = finalizeTexture(tdCanvas, aniso, 1, 1, true);

  // 14. Trotro Side Livery with subtle panel seams & door handles
  const [tsCanvas, tsCtx] = makeCanvas(512, 256);
  tsCtx.fillStyle = '#f2efe9';
  tsCtx.fillRect(0, 0, 512, 256);
  tsCtx.fillStyle = '#eab308';
  tsCtx.fillRect(0, 126, 512, 62);
  tsCtx.fillStyle = '#1d4ed8';
  tsCtx.fillRect(0, 188, 512, 68);
  tsCtx.fillStyle = '#dc2626';
  tsCtx.fillRect(0, 118, 512, 8);
  // Subtle dirt gradient along lower skirt
  const skirtDust = tsCtx.createLinearGradient(0, 215, 0, 256);
  skirtDust.addColorStop(0, 'rgba(92,68,44,0)');
  skirtDust.addColorStop(1, 'rgba(92,68,44,0.34)');
  tsCtx.fillStyle = skirtDust;
  tsCtx.fillRect(0, 215, 512, 41);
  // Panel seam lines
  tsCtx.strokeStyle = 'rgba(15,23,42,0.38)';
  tsCtx.lineWidth = 2.5;
  for (const seamX of [130, 256, 382]) {
    tsCtx.beginPath();
    tsCtx.moveTo(seamX, 8);
    tsCtx.lineTo(seamX, 248);
    tsCtx.stroke();
  }
  tsCtx.fillStyle = '#111827';
  tsCtx.font = '800 26px sans-serif';
  tsCtx.textAlign = 'center';
  tsCtx.fillText('TROTRO EXPRESS', 256, 166);
  const trotroSide = finalizeTexture(tsCanvas, aniso, 1, 1, true);

  // 15. Past Questions Cover
  const [pqCanvas, pqCtx] = makeCanvas(256, 320);
  pqCtx.fillStyle = '#fdfaf1';
  pqCtx.fillRect(0, 0, 256, 320);
  pqCtx.fillStyle = '#14532d';
  pqCtx.fillRect(0, 0, 256, 64);
  pqCtx.fillStyle = '#facc15';
  pqCtx.fillRect(0, 64, 256, 10);
  pqCtx.fillStyle = '#ffffff';
  pqCtx.font = '800 24px sans-serif';
  pqCtx.textAlign = 'center';
  pqCtx.fillText('PAST QUESTIONS', 128, 40);
  pqCtx.fillStyle = '#1f2937';
  pqCtx.font = '800 72px sans-serif';
  pqCtx.fillText('PQ', 128, 165);
  pqCtx.fillStyle = '#dc2626';
  pqCtx.font = '700 22px sans-serif';
  pqCtx.fillText('+50 BONUS', 128, 226);
  pqCtx.fillStyle = '#cbd5e1';
  pqCtx.fillRect(36, 254, 184, 4);
  pqCtx.fillRect(36, 272, 140, 4);
  const pastQuestions = finalizeTexture(pqCanvas, aniso, 1, 1, true);

  // 16. Pure Water Sachet Texture
  const [pwCanvas, pwCtx] = makeCanvas(256, 256);
  const pwGrad = pwCtx.createLinearGradient(0, 0, 256, 256);
  pwGrad.addColorStop(0, '#bae6fd');
  pwGrad.addColorStop(0.5, '#e0f2fe');
  pwGrad.addColorStop(1, '#7dd3fc');
  pwCtx.fillStyle = pwGrad;
  pwCtx.fillRect(0, 0, 256, 256);
  pwCtx.fillStyle = '#0284c7';
  pwCtx.fillRect(0, 82, 256, 92);
  pwCtx.fillStyle = '#ffffff';
  pwCtx.font = '800 28px sans-serif';
  pwCtx.textAlign = 'center';
  pwCtx.fillText('PURE WATER', 128, 122);
  pwCtx.fillStyle = '#bae6fd';
  pwCtx.font = '700 20px sans-serif';
  pwCtx.fillText('500ml · +1 LIFE', 128, 154);
  const pureWater = finalizeTexture(pwCanvas, aniso, 1, 1, true);

  // 17. Hazard Stripes with subtle wear
  const [hzCanvas, hzCtx] = makeCanvas(256, 64);
  hzCtx.fillStyle = '#facc15';
  hzCtx.fillRect(0, 0, 256, 64);
  hzCtx.fillStyle = '#18181b';
  for (let x = -64; x < 320; x += 48) {
    hzCtx.beginPath();
    hzCtx.moveTo(x, 0);
    hzCtx.lineTo(x + 24, 0);
    hzCtx.lineTo(x + 56, 64);
    hzCtx.lineTo(x + 32, 64);
    hzCtx.closePath();
    hzCtx.fill();
  }
  for (let i = 0; i < 450; i++) {
    hzCtx.fillStyle = 'rgba(220,210,190,0.2)';
    hzCtx.fillRect(rand() * 256, rand() * 64, 3, 2);
  }
  const hazardStripes = finalizeTexture(hzCanvas, aniso, 1, 1, true);

  // 18. Soft Radial Contact Shadow
  const [shCanvas, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(12,10,8,0.68)');
  shGrad.addColorStop(0.55, 'rgba(12,10,8,0.28)');
  shGrad.addColorStop(1, 'rgba(12,10,8,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(shCanvas, aniso, 1, 1, true);

  return {
    road,
    roadBump,
    roadRoughness,
    sidewalk,
    sidewalkBump,
    grass,
    grassBump,
    stuccoWall,
    stuccoBump,
    terracottaRoof,
    terracottaBump,
    woodGrain,
    woodBump,
    fabricBump,
    palmBark,
    palmBarkBump,
    glassReflect,
    ghanaFlag,
    akuafoSign,
    lectureSign,
    trotroDestination,
    trotroSide,
    pastQuestions,
    pureWater,
    hazardStripes,
    contactShadow,
    dispose: () => {
      road.dispose();
      roadBump.dispose();
      roadRoughness.dispose();
      sidewalk.dispose();
      sidewalkBump.dispose();
      grass.dispose();
      grassBump.dispose();
      stuccoWall.dispose();
      stuccoBump.dispose();
      terracottaRoof.dispose();
      terracottaBump.dispose();
      woodGrain.dispose();
      woodBump.dispose();
      fabricBump.dispose();
      palmBark.dispose();
      palmBarkBump.dispose();
      glassReflect.dispose();
      ghanaFlag.dispose();
      akuafoSign.dispose();
      lectureSign.dispose();
      trotroDestination.dispose();
      trotroSide.dispose();
      pastQuestions.dispose();
      pureWater.dispose();
      hazardStripes.dispose();
      contactShadow.dispose();
    },
  };
}

export function createHallSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  borderColor: string,
  subtitleColor = '#f7d167',
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  ctx.fillStyle = '#fff9eb';
  ctx.font = '800 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase(), 256, 52, 468);

  ctx.fillStyle = subtitleColor;
  ctx.font = '700 20px sans-serif';
  ctx.fillText(subtitle.toUpperCase(), 256, 94, 468);

  return finalizeTexture(canvas, 4, 1, 1, true);
}

export function createCampusGateTexture(
  campusName: string,
  bannerBg: string,
  accentColor: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(768, 160);
  ctx.fillStyle = bannerBg;
  ctx.fillRect(0, 0, 768, 160);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 748, 140);

  ctx.fillStyle = accentColor;
  ctx.font = '700 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOW ENTERING CAMPUS', 384, 44);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px sans-serif';
  ctx.fillText(campusName.toUpperCase(), 384, 104);

  return finalizeTexture(canvas, 4, 1, 1, true);
}
