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
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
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

export function createCampusTextures(maxAnisotropy: number): TextureBundle {
  const aniso = Math.min(maxAnisotropy || 4, 8);

  // 1. 3-Lane Campus Asphalt Road
  const [roadCanvas, roadCtx] = makeCanvas(512, 512);
  roadCtx.fillStyle = '#2d3138';
  roadCtx.fillRect(0, 0, 512, 512);

  // Asphalt aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 36 + Math.floor(Math.random() * 28);
    roadCtx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    roadCtx.fillRect(x, y, 2, 2);
  }

  // Subtle tire wear tracks in each of the 3 lanes
  const laneCenters = [85, 256, 427];
  laneCenters.forEach((cx) => {
    const grad = roadCtx.createLinearGradient(cx - 48, 0, cx + 48, 0);
    grad.addColorStop(0, 'rgba(20,22,26,0)');
    grad.addColorStop(0.5, 'rgba(18,20,24,0.28)');
    grad.addColorStop(1, 'rgba(20,22,26,0)');
    roadCtx.fillStyle = grad;
    roadCtx.fillRect(cx - 48, 0, 96, 512);
  });

  // Edge yellow/white road boundary lines
  roadCtx.fillStyle = '#e5b93b';
  roadCtx.fillRect(10, 0, 8, 512);
  roadCtx.fillRect(494, 0, 8, 512);

  // Dashed white lane dividers separating 3 lanes (x ~ 170 and 341)
  roadCtx.fillStyle = '#f3f4f6';
  for (let y = 16; y < 512; y += 96) {
    roadCtx.fillRect(166, y, 10, 54);
    roadCtx.fillRect(336, y, 10, 54);
  }
  const road = finalizeTexture(roadCanvas, aniso, 1, 2);

  // 2. Sidewalk paving blocks
  const [swCanvas, swCtx] = makeCanvas(256, 256);
  swCtx.fillStyle = '#d4cab8';
  swCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const tint = 200 + Math.floor(Math.random() * 18);
      swCtx.fillStyle = `rgb(${tint}, ${tint - 8}, ${tint - 22})`;
      swCtx.fillRect(x + 2, y + 2, 60, 60);
    }
  }
  const sidewalk = finalizeTexture(swCanvas, aniso, 1, 4);

  // 3. Tropical Campus Lawn / Laterite blend
  const [grCanvas, grCtx] = makeCanvas(256, 256);
  grCtx.fillStyle = '#3f7a38';
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 95 + Math.floor(Math.random() * 48);
    grCtx.fillStyle = `rgb(${Math.floor(g * 0.52)}, ${g}, ${Math.floor(g * 0.44)})`;
    grCtx.fillRect(x, y, 3, 3);
  }
  const grass = finalizeTexture(grCanvas, aniso, 4, 4);

  // 4. Ghana Flag (Red, Gold, Green + Black Star)
  const [flagCanvas, flagCtx] = makeCanvas(512, 340);
  const bandH = 340 / 3;
  flagCtx.fillStyle = '#ce1126';
  flagCtx.fillRect(0, 0, 512, bandH);
  flagCtx.fillStyle = '#fcd116';
  flagCtx.fillRect(0, bandH, 512, bandH);
  flagCtx.fillStyle = '#006b3f';
  flagCtx.fillRect(0, bandH * 2, 512, bandH + 2);

  // Five-pointed black star centered in gold band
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
  const ghanaFlag = finalizeTexture(flagCanvas, aniso);

  // 5. Akuafo Hall Signboard (no university name on initial campus)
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
  const akuafoSign = finalizeTexture(akCanvas, aniso);

  // 6. Lecture Hall Signboard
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
  const lectureSign = finalizeTexture(lhCanvas, aniso);

  // 7. Trotro Destination Placard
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
  const trotroDestination = finalizeTexture(tdCanvas, aniso);

  // 8. Trotro Side Livery (Yellow, Blue & White iconic commercial sprinter stripes)
  const [tsCanvas, tsCtx] = makeCanvas(512, 256);
  tsCtx.fillStyle = '#f4f1ea';
  tsCtx.fillRect(0, 0, 512, 256);
  tsCtx.fillStyle = '#eab308';
  tsCtx.fillRect(0, 125, 512, 65);
  tsCtx.fillStyle = '#1d4ed8';
  tsCtx.fillRect(0, 190, 512, 66);
  tsCtx.fillStyle = '#dc2626';
  tsCtx.fillRect(0, 118, 512, 8);
  tsCtx.fillStyle = '#111827';
  tsCtx.font = '800 26px sans-serif';
  tsCtx.textAlign = 'center';
  tsCtx.fillText('TROTRO EXPRESS', 256, 166);
  const trotroSide = finalizeTexture(tsCanvas, aniso);

  // 9. Past Questions Cover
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
  // Ruled lines
  pqCtx.fillStyle = '#cbd5e1';
  pqCtx.fillRect(36, 254, 184, 4);
  pqCtx.fillRect(36, 272, 140, 4);
  const pastQuestions = finalizeTexture(pqCanvas, aniso);

  // 10. Pure Water Sachet Texture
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
  const pureWater = finalizeTexture(pwCanvas, aniso);

  // 11. Hazard Stripes (Red/White or Yellow/Black for barriers)
  const [hzCanvas, hzCtx] = makeCanvas(256, 64);
  hzCtx.fillStyle = '#fef08a';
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
  const hazardStripes = finalizeTexture(hzCanvas, aniso);

  // 12. Radial Contact Shadow
  const [shCanvas, shCtx] = makeCanvas(128, 128);
  const shGrad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(10,12,16,0.62)');
  shGrad.addColorStop(0.55, 'rgba(10,12,16,0.28)');
  shGrad.addColorStop(1, 'rgba(10,12,16,0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = finalizeTexture(shCanvas, aniso);

  return {
    road,
    sidewalk,
    grass,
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
      sidewalk.dispose();
      grass.dispose();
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

  return finalizeTexture(canvas, 4);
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

  return finalizeTexture(canvas, 4);
}


