import * as THREE from 'three';
import { getAllSignCatalogEntries } from './buildingCatalog';

export interface TextureBundle {
  asphaltMap: THREE.CanvasTexture;
  asphaltNormalMap: THREE.CanvasTexture;
  asphaltRoughnessMap: THREE.CanvasTexture;
  cobbleMap: THREE.CanvasTexture;
  cobbleNormalMap: THREE.CanvasTexture;
  charminarStoneMap: THREE.CanvasTexture;
  charminarStoneNormalMap: THREE.CanvasTexture;
  charminarRoughnessMap: THREE.CanvasTexture;
  charminarOrnamentMap: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  plasterNormalMap: THREE.CanvasTexture;
  weatheredWallMap: THREE.CanvasTexture;
  brickWallMap: THREE.CanvasTexture;
  brickNormalMap: THREE.CanvasTexture;
  stoneWallMap: THREE.CanvasTexture;
  stoneNormalMap: THREE.CanvasTexture;
  concreteWallMap: THREE.CanvasTexture;
  facadeWindowsMap: THREE.CanvasTexture;
  facadeModernMap: THREE.CanvasTexture;
  facadeArcadeMap: THREE.CanvasTexture;
  shutterMap: THREE.CanvasTexture;
  shutterNormalMap: THREE.CanvasTexture;
  woodDoorMap: THREE.CanvasTexture;
  ceramicTileMap: THREE.CanvasTexture;
  fabricPatterns: {
    checks: THREE.CanvasTexture;
    silkZari: THREE.CanvasTexture;
    floralKurti: THREE.CanvasTexture;
    khadi: THREE.CanvasTexture;
  };
  contactShadowMap: THREE.CanvasTexture;
  shopSignTextures: Map<string, THREE.CanvasTexture>;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createPrng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Converts a grayscale height canvas into a tangent-space normal map canvas. */
function heightCanvasToNormalCanvas(src: HTMLCanvasElement, strength = 2.2): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const sctx = src.getContext('2d')!;
  const srcData = sctx.getImageData(0, 0, w, h).data;

  const [out, octx] = makeCanvas(w, h);
  const outImg = octx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hU = sample(x, y - 1);
      const hD = sample(x, y + 1);

      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  octx.putImageData(outImg, 0, 0);
  return out;
}

export function createProceduralTextures(maxAnisotropy: number): TextureBundle {
  const allTextures: THREE.Texture[] = [];

  const registerColorTex = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    allTextures.push(tex);
    return tex;
  };

  const registerDataTex = (canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    allTextures.push(tex);
    return tex;
  };

  // =========================================================================
  // 1. Cracked & Patched Indian Asphalt Road (Albedo + Normal + Roughness)
  // =========================================================================
  const [asphaltCanvas, actx] = makeCanvas(256, 256);
  const [asphaltHCanvas, ahctx] = makeCanvas(256, 256);
  const [asphaltRCanvas, arctx] = makeCanvas(256, 256);

  actx.fillStyle = '#383b41';
  actx.fillRect(0, 0, 256, 256);
  ahctx.fillStyle = '#808080';
  ahctx.fillRect(0, 0, 256, 256);
  arctx.fillStyle = '#d4d4d4';
  arctx.fillRect(0, 0, 256, 256);

  const roadRand = createPrng(4219);
  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(roadRand() * 256);
    const y = Math.floor(roadRand() * 256);
    const v = 44 + Math.floor(roadRand() * 30);
    actx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    actx.fillRect(x, y, 2, 2);

    const hv = 116 + Math.floor(roadRand() * 28);
    ahctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    ahctx.fillRect(x, y, 2, 2);
  }

  for (let p = 0; p < 6; p++) {
    const px = 24 + roadRand() * 175;
    const py = 12 + roadRand() * 210;
    const pw = 18 + roadRand() * 26;
    const ph = 14 + roadRand() * 24;
    actx.fillStyle = 'rgba(29, 31, 35, 0.58)';
    actx.fillRect(px, py, pw, ph);
    arctx.fillStyle = '#989898';
    arctx.fillRect(px, py, pw, ph);
    ahctx.fillStyle = '#969696';
    ahctx.fillRect(px, py, pw, ph);
  }

  actx.strokeStyle = 'rgba(18, 19, 22, 0.72)';
  actx.lineWidth = 1.2;
  ahctx.strokeStyle = '#383838';
  ahctx.lineWidth = 1.5;
  for (let c = 0; c < 7; c++) {
    let cx = 20 + roadRand() * 216;
    let cy = roadRand() * 256;
    actx.beginPath();
    ahctx.beginPath();
    actx.moveTo(cx, cy);
    ahctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (roadRand() - 0.5) * 26;
      cy += 8 + roadRand() * 14;
      actx.lineTo(cx, cy);
      ahctx.lineTo(cx, cy);
    }
    actx.stroke();
    ahctx.stroke();
  }

  const leftDust = actx.createLinearGradient(0, 0, 24, 0);
  leftDust.addColorStop(0, 'rgba(154, 138, 114, 0.52)');
  leftDust.addColorStop(1, 'rgba(154, 138, 114, 0)');
  actx.fillStyle = leftDust;
  actx.fillRect(0, 0, 24, 256);

  const rightDust = actx.createLinearGradient(256, 0, 232, 0);
  rightDust.addColorStop(0, 'rgba(154, 138, 114, 0.52)');
  rightDust.addColorStop(1, 'rgba(154, 138, 114, 0)');
  actx.fillStyle = rightDust;
  actx.fillRect(232, 0, 24, 256);

  actx.fillStyle = 'rgba(232, 220, 185, 0.52)';
  actx.fillRect(126.5, 16, 3, 72);
  actx.fillRect(126.5, 144, 3, 72);

  const asphaltMap = registerColorTex(asphaltCanvas, 1, 1);
  const asphaltNormalMap = registerDataTex(heightCanvasToNormalCanvas(asphaltHCanvas, 1.9), 1, 1);
  const asphaltRoughnessMap = registerDataTex(asphaltRCanvas, 1, 1);

  // =========================================================================
  // 2. Granite Cobblestone Plaza Texture (Albedo + Normal)
  // =========================================================================
  const [cobbleCanvas, cctx] = makeCanvas(256, 256);
  const [cobbleHCanvas, chctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#756a5b';
  cctx.fillRect(0, 0, 256, 256);
  chctx.fillStyle = '#484848';
  chctx.fillRect(0, 0, 256, 256);

  const cobbleRand = createPrng(8801);
  const cw = 32;
  const ch = 32;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const offsetX = r % 2 === 0 ? 0 : cw * 0.5;
      const x = (c * cw + offsetX) % 256;
      const y = r * ch;
      const shade = 144 + Math.floor((cobbleRand() - 0.5) * 28);
      cctx.fillStyle = `rgb(${shade + 8}, ${shade}, ${shade - 12})`;
      cctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
      const hv = 175 + Math.floor(cobbleRand() * 45);
      chctx.fillStyle = `rgb(${hv}, ${hv}, ${hv})`;
      chctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
      if (x + cw > 256) {
        cctx.fillRect(x - 256 + 2, y + 2, cw - 4, ch - 4);
        chctx.fillRect(x - 256 + 2, y + 2, cw - 4, ch - 4);
      }
    }
  }
  const cobbleMap = registerColorTex(cobbleCanvas, 16, 16);
  const cobbleNormalMap = registerDataTex(heightCanvasToNormalCanvas(cobbleHCanvas, 2.0), 16, 16);

  // =========================================================================
  // 3. Hero Charminar Qutb Shahi Weathered Lime-Stucco Stone PBR Maps
  // =========================================================================
  const [cmC, cmCtx] = makeCanvas(256, 256);
  const [cmH, cmHCtx] = makeCanvas(256, 256);
  const [cmR, cmRCtx] = makeCanvas(256, 256);
  cmCtx.fillStyle = '#dfd1b8';
  cmCtx.fillRect(0, 0, 256, 256);
  cmHCtx.fillStyle = '#909090';
  cmHCtx.fillRect(0, 0, 256, 256);
  cmRCtx.fillStyle = '#c8c8c8';
  cmRCtx.fillRect(0, 0, 256, 256);

  const cmRand = createPrng(1591);
  // Ashlar stone course lines & subtle color shifts
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const cols = 4;
    const bw = 256 / cols;
    const shift = (row % 2) * (bw * 0.5);
    for (let col = 0; col < cols; col++) {
      const x = (col * bw + shift) % 256;
      const v = Math.floor((cmRand() - 0.5) * 18);
      cmCtx.fillStyle = `rgb(${222 + v}, ${206 + v}, ${180 + v})`;
      cmCtx.fillRect(x + 1, y + 1, bw - 2, 30);
      const rv = 185 + Math.floor(cmRand() * 35);
      cmRCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      cmRCtx.fillRect(x + 1, y + 1, bw - 2, 30);
      if (x + bw > 256) {
        cmCtx.fillRect(x - 256 + 1, y + 1, bw - 2, 30);
      }
    }
    cmCtx.fillStyle = 'rgba(116, 98, 76, 0.28)';
    cmCtx.fillRect(0, y, 256, 1.5);
    cmHCtx.fillStyle = '#525252';
    cmHCtx.fillRect(0, y, 256, 2);
  }
  // Fine lime-plaster pores & vertical monsoon ageing streaks
  for (let i = 0; i < 4200; i++) {
    const px = Math.floor(cmRand() * 256);
    const py = Math.floor(cmRand() * 256);
    const d = (cmRand() - 0.5) * 26;
    cmCtx.fillStyle = d < 0 ? 'rgba(98, 84, 65, 0.14)' : 'rgba(248, 240, 224, 0.15)';
    cmCtx.fillRect(px, py, 2, 2);
    const hv = 128 + Math.floor(d * 1.4);
    cmHCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    cmHCtx.fillRect(px, py, 2, 2);
  }
  for (let s = 0; s < 14; s++) {
    const sx = cmRand() * 256;
    const sw = 2 + cmRand() * 6;
    const sy = cmRand() * 110;
    const sh = 40 + cmRand() * 110;
    cmCtx.fillStyle = 'rgba(104, 90, 72, 0.14)';
    cmCtx.fillRect(sx, sy, sw, sh);
  }

  // Carved ornamental stucco cornice / frieze tile for Charminar bands
  const [cmOrn, cmOCtx] = makeCanvas(256, 64);
  cmOCtx.fillStyle = '#cab796';
  cmOCtx.fillRect(0, 0, 256, 64);
  cmOCtx.strokeStyle = '#8b7355';
  cmOCtx.lineWidth = 2;
  for (let x = 0; x < 256; x += 32) {
    // Pointed Qutb Shahi trefoil-arch niche motif
    cmOCtx.fillStyle = '#6f5a42';
    cmOCtx.beginPath();
    cmOCtx.arc(x + 16, 28, 10, Math.PI, 0);
    cmOCtx.lineTo(x + 26, 54);
    cmOCtx.lineTo(x + 6, 54);
    cmOCtx.closePath();
    cmOCtx.fill();
    cmOCtx.strokeStyle = '#efe5d2';
    cmOCtx.strokeRect(x + 2, 4, 28, 56);
  }

  const charminarStoneMap = registerColorTex(cmC, 2, 3);
  const charminarStoneNormalMap = registerDataTex(heightCanvasToNormalCanvas(cmH, 2.1), 2, 3);
  const charminarRoughnessMap = registerDataTex(cmR, 2, 3);
  const charminarOrnamentMap = registerColorTex(cmOrn, 6, 1);

  // =========================================================================
  // 4. Deccan Lime Plaster, Brick, Stone & Concrete Architectural Materials
  // =========================================================================
  const [bumpCanvas, bctx] = makeCanvas(256, 256);
  const [weatherCanvas, wtctx] = makeCanvas(256, 256);
  const plasterRand = createPrng(3197);

  bctx.fillStyle = '#828282';
  bctx.fillRect(0, 0, 256, 256);
  wtctx.fillStyle = '#f2ede4';
  wtctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 5500; i++) {
    const x = Math.floor(plasterRand() * 256);
    const y = Math.floor(plasterRand() * 256);
    const g = 108 + Math.floor(plasterRand() * 40);
    bctx.fillStyle = `rgb(${g},${g},${g})`;
    bctx.fillRect(x, y, 2 + Math.floor(plasterRand() * 2), 2);
  }
  const dampGrad = wtctx.createLinearGradient(0, 165, 0, 256);
  dampGrad.addColorStop(0, 'rgba(92, 82, 70, 0)');
  dampGrad.addColorStop(1, 'rgba(78, 68, 56, 0.36)');
  wtctx.fillStyle = dampGrad;
  wtctx.fillRect(0, 165, 256, 91);
  for (let s = 0; s < 16; s++) {
    wtctx.fillStyle = 'rgba(105, 92, 76, 0.14)';
    wtctx.fillRect(plasterRand() * 256, plasterRand() * 140, 3 + plasterRand() * 9, 35 + plasterRand() * 90);
  }
  for (let p = 0; p < 10; p++) {
    const px = plasterRand() * 230;
    const py = 30 + plasterRand() * 200;
    const pw = 6 + plasterRand() * 18;
    const ph = 4 + plasterRand() * 12;
    wtctx.fillStyle = 'rgba(130, 108, 86, 0.25)';
    wtctx.fillRect(px, py, pw, ph);
    bctx.fillStyle = '#565656';
    bctx.fillRect(px, py, pw, ph);
  }

  const plasterBump = registerDataTex(bumpCanvas, 2, 2);
  const plasterNormalMap = registerDataTex(heightCanvasToNormalCanvas(bumpCanvas, 1.9), 2, 2);
  const weatheredWallMap = registerColorTex(weatherCanvas, 1, 1);

  // Brick Wall (Old City exposed brick / terracotta houses)
  const [brickC, brCtx] = makeCanvas(256, 256);
  const [brickH, brHCtx] = makeCanvas(256, 256);
  brCtx.fillStyle = '#a39789';
  brCtx.fillRect(0, 0, 256, 256);
  brHCtx.fillStyle = '#525252';
  brHCtx.fillRect(0, 0, 256, 256);
  const brRand = createPrng(612);
  for (let r = 0; r < 16; r++) {
    const y = r * 16;
    const off = (r % 2) * 16;
    for (let c = 0; c < 8; c++) {
      const x = (c * 32 + off) % 256;
      const tint = Math.floor((brRand() - 0.5) * 32);
      brCtx.fillStyle = `rgb(${156 + tint}, ${84 + Math.floor(tint * 0.5)}, ${62 + Math.floor(tint * 0.4)})`;
      brCtx.fillRect(x + 1.5, y + 1.5, 29, 13);
      brHCtx.fillStyle = `rgb(${168 + tint}, ${168 + tint}, ${168 + tint})`;
      brHCtx.fillRect(x + 1.5, y + 1.5, 29, 13);
      if (x + 32 > 256) brCtx.fillRect(x - 256 + 1.5, y + 1.5, 29, 13);
    }
  }
  const brickWallMap = registerColorTex(brickC, 2, 2);
  const brickNormalMap = registerDataTex(heightCanvasToNormalCanvas(brickH, 2.3), 2, 2);

  // Deccan Rough Granite Stone Wall
  const [stoneC, stCtx] = makeCanvas(256, 256);
  const [stoneH, stHCtx] = makeCanvas(256, 256);
  stCtx.fillStyle = '#8b8378';
  stCtx.fillRect(0, 0, 256, 256);
  stHCtx.fillStyle = '#606060';
  stHCtx.fillRect(0, 0, 256, 256);
  const stRand = createPrng(991);
  for (let r = 0; r < 8; r++) {
    const y = r * 32;
    for (let c = 0; c < 4; c++) {
      const x = (c * 64 + (r % 2) * 32) % 256;
      const g = 148 + Math.floor((stRand() - 0.5) * 28);
      stCtx.fillStyle = `rgb(${g + 6}, ${g}, ${g - 8})`;
      stCtx.fillRect(x + 2, y + 2, 60, 28);
      stHCtx.fillStyle = `rgb(${g + 35}, ${g + 35}, ${g + 35})`;
      stHCtx.fillRect(x + 2, y + 2, 60, 28);
      if (x + 64 > 256) stCtx.fillRect(x - 256 + 2, y + 2, 60, 28);
    }
  }
  const stoneWallMap = registerColorTex(stoneC, 2, 2);
  const stoneNormalMap = registerDataTex(heightCanvasToNormalCanvas(stoneH, 2.1), 2, 2);

  // Painted Concrete Wall
  const [concC, ccCtx] = makeCanvas(256, 256);
  ccCtx.fillStyle = '#e8e4dc';
  ccCtx.fillRect(0, 0, 256, 256);
  const ccRand = createPrng(404);
  for (let i = 0; i < 3200; i++) {
    const g = 212 + Math.floor((ccRand() - 0.5) * 26);
    ccCtx.fillStyle = `rgba(${g},${g - 2},${g - 6}, 0.35)`;
    ccCtx.fillRect(ccRand() * 256, ccRand() * 256, 3, 3);
  }
  const concreteWallMap = registerColorTex(concC, 1, 1);

  // =========================================================================
  // 5. Three Distinct Window Facade Atlases (Arched Heritage, Modern Commercial, Colonnade Arcade)
  // =========================================================================
  // 5A. Arched Old City Facade
  const [winCanvas, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#f8f5ef';
  wctx.fillRect(0, 0, 256, 256);
  wctx.fillStyle = 'rgba(120, 102, 84, 0.28)';
  wctx.fillRect(0, 122, 256, 8);
  wctx.fillRect(0, 246, 256, 10);

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 20 + col * 80;
      const wy = 22 + row * 124;
      wctx.fillStyle = '#5a4636';
      wctx.beginPath();
      wctx.arc(wx + 24, wy + 24, 24, Math.PI, 0);
      wctx.lineTo(wx + 48, wy + 80);
      wctx.lineTo(wx, wy + 80);
      wctx.closePath();
      wctx.fill();

      const isLitWarm = (row + col) % 3 === 1;
      wctx.fillStyle = isLitWarm ? '#43382e' : (row + col) % 2 === 0 ? '#273a48' : '#355046';
      wctx.beginPath();
      wctx.arc(wx + 24, wy + 26, 18, Math.PI, 0);
      wctx.lineTo(wx + 42, wy + 74);
      wctx.lineTo(wx + 6, wy + 74);
      wctx.closePath();
      wctx.fill();

      wctx.fillStyle = '#261e18';
      wctx.fillRect(wx + 22.5, wy + 12, 3, 62);
      wctx.fillRect(wx + 7, wy + 44, 34, 2.5);
      wctx.fillRect(wx + 7, wy + 58, 34, 2);

      wctx.fillStyle = '#9c8c79';
      wctx.fillRect(wx - 4, wy + 78, 56, 7);
      wctx.fillStyle = '#756756';
      wctx.fillRect(wx, wy + 85, 8, 5);
      wctx.fillRect(wx + 40, wy + 85, 8, 5);
    }
  }
  const facadeWindowsMap = registerColorTex(winCanvas, 1, 1);

  // 5B. Modern Concrete Mixed-Use Rectangular Sliding Windows & Chajja Shades
  const [modC, mctx] = makeCanvas(256, 256);
  mctx.fillStyle = '#f2f0ec';
  mctx.fillRect(0, 0, 256, 256);
  mctx.fillStyle = 'rgba(71, 85, 105, 0.25)';
  mctx.fillRect(0, 124, 256, 7);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 18 + col * 80;
      const wy = 24 + row * 124;
      mctx.fillStyle = '#64748b';
      mctx.fillRect(wx - 3, wy - 6, 56, 7); // concrete chajja sunshade
      mctx.fillStyle = '#1e293b';
      mctx.fillRect(wx, wy + 2, 50, 62);
      mctx.fillStyle = (row + col) % 2 === 0 ? '#334155' : '#283f4f';
      mctx.fillRect(wx + 4, wy + 6, 20, 54);
      mctx.fillRect(wx + 26, wy + 6, 20, 54);
      mctx.fillStyle = '#94a3b8';
      mctx.fillRect(wx + 4, wy + 22, 42, 2);
      mctx.fillRect(wx + 4, wy + 42, 42, 2);
    }
  }
  const facadeModernMap = registerColorTex(modC, 1, 1);

  // 5C. Pathergatti / Historic Arcade Colonnade Facade
  const [arcC, actx2] = makeCanvas(256, 256);
  actx2.fillStyle = '#efe8d8';
  actx2.fillRect(0, 0, 256, 256);
  actx2.fillStyle = '#a8967d';
  actx2.fillRect(0, 118, 256, 12);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const wx = 18 + col * 122;
      const wy = 18 + row * 126;
      actx2.fillStyle = '#8b7355';
      actx2.beginPath();
      actx2.arc(wx + 48, wy + 34, 38, Math.PI, 0);
      actx2.lineTo(wx + 86, wy + 92);
      actx2.lineTo(wx + 10, wy + 92);
      actx2.closePath();
      actx2.fill();
      actx2.fillStyle = '#2d3748';
      actx2.beginPath();
      actx2.arc(wx + 48, wy + 36, 30, Math.PI, 0);
      actx2.lineTo(wx + 78, wy + 88);
      actx2.lineTo(wx + 18, wy + 88);
      actx2.closePath();
      actx2.fill();
    }
  }
  const facadeArcadeMap = registerColorTex(arcC, 1, 1);

  // =========================================================================
  // 6. Corrugated Rolling Shop Shutter (Albedo + Normal), Wood Door & Ceramic Tile
  // =========================================================================
  const [shutCanvas, shctx] = makeCanvas(128, 128);
  const [shutHCanvas, shhctx] = makeCanvas(128, 128);
  for (let y = 0; y < 128; y += 8) {
    shctx.fillStyle = '#5c6670';
    shctx.fillRect(0, y, 128, 4);
    shctx.fillStyle = '#404852';
    shctx.fillRect(0, y + 4, 128, 4);

    shhctx.fillStyle = '#c8c8c8';
    shhctx.fillRect(0, y, 128, 4);
    shhctx.fillStyle = '#585858';
    shhctx.fillRect(0, y + 4, 128, 4);
  }
  shctx.fillStyle = 'rgba(20, 24, 28, 0.35)';
  shctx.fillRect(0, 0, 5, 128);
  shctx.fillRect(123, 0, 5, 128);
  shctx.fillStyle = 'rgba(72, 58, 42, 0.38)';
  shctx.fillRect(0, 108, 128, 20);
  shctx.fillStyle = '#1e293b';
  shctx.fillRect(54, 114, 20, 8);

  const shutterMap = registerColorTex(shutCanvas, 1, 1);
  const shutterNormalMap = registerDataTex(heightCanvasToNormalCanvas(shutHCanvas, 2.6), 1, 1);

  const [doorCanvas, dctx] = makeCanvas(128, 256);
  dctx.fillStyle = '#5a3822';
  dctx.fillRect(0, 0, 128, 256);
  dctx.strokeStyle = '#382012';
  dctx.lineWidth = 4;
  dctx.strokeRect(4, 4, 120, 248);
  dctx.fillRect(62, 6, 4, 244);
  for (const px of [14, 72]) {
    for (const py of [20, 96, 172]) {
      dctx.fillStyle = '#472a18';
      dctx.fillRect(px, py, 42, 60);
      dctx.strokeStyle = '#734a2e';
      dctx.lineWidth = 2;
      dctx.strokeRect(px + 4, py + 4, 34, 52);
    }
  }
  dctx.strokeStyle = '#d9a441';
  dctx.lineWidth = 3;
  dctx.beginPath();
  dctx.arc(52, 134, 6, 0, Math.PI * 2);
  dctx.arc(76, 134, 6, 0, Math.PI * 2);
  dctx.stroke();
  const woodDoorMap = registerColorTex(doorCanvas, 1, 1);

  // Ceramic Indoor Tile Floor (Irani cafes, biryani hotels, shops)
  const [tileC, tileCtx] = makeCanvas(128, 128);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      tileCtx.fillStyle = (r + c) % 2 === 0 ? '#e7dfd3' : '#cbbfae';
      tileCtx.fillRect(c * 32, r * 32, 31, 31);
    }
  }
  const ceramicTileMap = registerColorTex(tileC, 4, 4);

  // =========================================================================
  // 7. Authentic Indian Fabric Patterns
  // =========================================================================
  const [checksC, checksCtx] = makeCanvas(64, 64);
  checksCtx.fillStyle = '#e5e7eb';
  checksCtx.fillRect(0, 0, 64, 64);
  checksCtx.fillStyle = 'rgba(30, 58, 138, 0.38)';
  for (let i = 0; i < 64; i += 16) {
    checksCtx.fillRect(i, 0, 6, 64);
    checksCtx.fillRect(0, i, 64, 6);
  }
  checksCtx.fillStyle = 'rgba(180, 83, 9, 0.25)';
  for (let i = 8; i < 64; i += 16) {
    checksCtx.fillRect(i, 0, 2, 64);
    checksCtx.fillRect(0, i, 64, 2);
  }

  const [zariC, zariCtx] = makeCanvas(64, 64);
  zariCtx.fillStyle = '#f8fafc';
  zariCtx.fillRect(0, 0, 64, 64);
  zariCtx.fillStyle = '#f59e0b';
  zariCtx.fillRect(0, 50, 64, 8);
  zariCtx.fillStyle = '#fef3c7';
  for (let x = 4; x < 64; x += 8) {
    zariCtx.fillRect(x, 52, 4, 4);
    zariCtx.fillRect(x, 45, 3, 3);
  }

  const [floralC, floralCtx] = makeCanvas(64, 64);
  floralCtx.fillStyle = '#f5f5f4';
  floralCtx.fillRect(0, 0, 64, 64);
  const fRand = createPrng(909);
  for (let i = 0; i < 18; i++) {
    const fx = fRand() * 64;
    const fy = fRand() * 64;
    floralCtx.fillStyle = i % 2 === 0 ? 'rgba(244, 114, 182, 0.55)' : 'rgba(250, 204, 21, 0.55)';
    floralCtx.beginPath();
    floralCtx.arc(fx, fy, 3.2, 0, Math.PI * 2);
    floralCtx.fill();
  }

  const [khadiC, khadiCtx] = makeCanvas(64, 64);
  khadiCtx.fillStyle = '#f7f5f0';
  khadiCtx.fillRect(0, 0, 64, 64);
  const kRand = createPrng(515);
  for (let y = 0; y < 64; y += 2) {
    khadiCtx.fillStyle = `rgba(120, 113, 108, ${0.06 + kRand() * 0.08})`;
    khadiCtx.fillRect(0, y, 64, 1);
  }
  for (let x = 0; x < 64; x += 2) {
    khadiCtx.fillStyle = `rgba(120, 113, 108, ${0.05 + kRand() * 0.07})`;
    khadiCtx.fillRect(x, 0, 1, 64);
  }

  const fabricPatterns = {
    checks: registerColorTex(checksC, 2, 2),
    silkZari: registerColorTex(zariC, 1, 1),
    floralKurti: registerColorTex(floralC, 2, 2),
    khadi: registerColorTex(khadiC, 3, 3),
  };

  // =========================================================================
  // 8. Soft Radial Contact Shadow Disc
  // =========================================================================
  const [shadCanvas, sctx] = makeCanvas(128, 128);
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(12, 10, 8, 0.72)');
  grad.addColorStop(0.55, 'rgba(12, 10, 8, 0.34)');
  grad.addColorStop(1, 'rgba(12, 10, 8, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  allTextures.push(contactShadowMap);

  // =========================================================================
  // 9. Category-Accurate Non-Repeating Shop Signboards
  // =========================================================================
  const shopSignTextures = new Map<string, THREE.CanvasTexture>();
  const catalogEntries = getAllSignCatalogEntries();
  for (const info of catalogEntries) {
    const [sc, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = info.bgColor;
    ctx.fillRect(0, 0, 512, 128);

    const sheen = ctx.createLinearGradient(0, 0, 0, 128);
    sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = info.accentColor;
    ctx.lineWidth = 5;
    ctx.strokeRect(7, 7, 498, 114);

    ctx.fillStyle = info.textColor;
    ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(info.businessName, 256, 44);

    ctx.fillStyle = info.accentColor;
    ctx.font = '600 20px sans-serif';
    ctx.fillText(info.localScripts, 256, 90);

    const tex = new THREE.CanvasTexture(sc);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    allTextures.push(tex);
    shopSignTextures.set(info.key, tex);
  }

  return {
    asphaltMap,
    asphaltNormalMap,
    asphaltRoughnessMap,
    cobbleMap,
    cobbleNormalMap,
    charminarStoneMap,
    charminarStoneNormalMap,
    charminarRoughnessMap,
    charminarOrnamentMap,
    plasterBump,
    plasterNormalMap,
    weatheredWallMap,
    brickWallMap,
    brickNormalMap,
    stoneWallMap,
    stoneNormalMap,
    concreteWallMap,
    facadeWindowsMap,
    facadeModernMap,
    facadeArcadeMap,
    shutterMap,
    shutterNormalMap,
    woodDoorMap,
    ceramicTileMap,
    fabricPatterns,
    contactShadowMap,
    shopSignTextures,
    dispose: () => {
      for (const t of allTextures) t.dispose();
    },
  };
}
