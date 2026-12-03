import * as THREE from 'three';
import { SECTOR_ANGLE, WHEEL_COLORS, WHEEL_SECTORS } from '../constants/wheel';
import { WHEEL_METRICS } from './roulettePhysics';

function configureTexture(tex: THREE.CanvasTexture, srgb = true): THREE.CanvasTexture {
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates high-resolution 2048x2048 texture for the rotating European number ring.
 * Mapped onto a RingGeometry rotated -PI/2 around X so sector `i` at `a_canvas = +i * SECTOR_ANGLE`
 * aligns identically with 3D polar angle `phi = -i * SECTOR_ANGLE`.
 */
export function createNumberRingTexture(): THREE.CanvasTexture {
  const size = 2048;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  const outerR = size * 0.5;
  const innerR = outerR * (WHEEL_METRICS.numberRingInnerRadius / WHEEL_METRICS.rotorOuterRadius);

  // Fill background gold border base
  ctx.fillStyle = '#19140E';
  ctx.fillRect(0, 0, size, size);

  for (const sector of WHEEL_SECTORS) {
    const centerAngle = sector.index * SECTOR_ANGLE;
    const startAngle = centerAngle - SECTOR_ANGLE / 2;
    const endAngle = centerAngle + SECTOR_ANGLE / 2;

    // Radial gradient per pocket wedge for subtle casino lacquer depth
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    if (sector.color === 'green') {
      grad.addColorStop(0, '#065A34');
      grad.addColorStop(0.5, WHEEL_COLORS.green);
      grad.addColorStop(1, '#0B8E52');
    } else if (sector.color === 'red') {
      grad.addColorStop(0, '#8E091F');
      grad.addColorStop(0.5, WHEEL_COLORS.red);
      grad.addColorStop(1, '#DC1737');
    } else {
      grad.addColorStop(0, '#09090B');
      grad.addColorStop(0.5, '#131317');
      grad.addColorStop(1, '#1E1E24');
    }

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startAngle, endAngle);
    ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle metallic gold radial divider line between sectors
    ctx.beginPath();
    ctx.moveTo(cx + innerR * Math.cos(startAngle), cy + innerR * Math.sin(startAngle));
    ctx.lineTo(cx + outerR * Math.cos(startAngle), cy + outerR * Math.sin(startAngle));
    ctx.strokeStyle = 'rgba(229, 193, 88, 0.85)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Crisp white number centered in wedge, base facing inward
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(centerAngle + Math.PI / 2);

    const textRadius = (innerR + outerR) * 0.51;
    ctx.font = '700 76px "Cinzel", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Subtle crisp drop shadow for contrast
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillText(String(sector.number), 0, -textRadius + 3);

    ctx.fillStyle = '#F7F3E9';
    ctx.fillText(String(sector.number), 0, -textRadius);
    ctx.restore();
  }

  // Outer & inner metallic gold bevel rings
  ctx.beginPath();
  ctx.arc(cx, cy, outerR - 5, 0, Math.PI * 2);
  ctx.strokeStyle = WHEEL_COLORS.gold;
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 4, 0, Math.PI * 2);
  ctx.strokeStyle = WHEEL_COLORS.goldBright;
  ctx.lineWidth = 8;
  ctx.stroke();

  return configureTexture(new THREE.CanvasTexture(canvas), true);
}

/**
 * Generates high-resolution 1024x1024 texture for the recessed pocket wells
 * matching the 37 sectors seamlessly inside the number ring.
 */
export function createPocketFloorTexture(): THREE.CanvasTexture {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const outerR = size * 0.5;
  const innerR = outerR * (WHEEL_METRICS.pocketInnerRadius / WHEEL_METRICS.pocketOuterRadius);

  ctx.fillStyle = '#0D0D10';
  ctx.fillRect(0, 0, size, size);

  for (const sector of WHEEL_SECTORS) {
    const centerAngle = sector.index * SECTOR_ANGLE;
    const startAngle = centerAngle - SECTOR_ANGLE / 2;
    const endAngle = centerAngle + SECTOR_ANGLE / 2;

    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    if (sector.color === 'green') {
      grad.addColorStop(0, '#044225');
      grad.addColorStop(1, '#076C3D');
    } else if (sector.color === 'red') {
      grad.addColorStop(0, '#6F0618');
      grad.addColorStop(1, '#B30D28');
    } else {
      grad.addColorStop(0, '#070709');
      grad.addColorStop(1, '#141418');
    }

    ctx.beginPath();
    ctx.arc(cx, cy, outerR, startAngle, endAngle);
    ctx.arc(cx, cy, innerR, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }

  return configureTexture(new THREE.CanvasTexture(canvas), true);
}

/**
 * Generates rich Las Vegas lacquered mahogany wood grain texture.
 */
export function createMahoganyTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base deep mahogany
  const baseGrad = ctx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, '#2B0D09');
  baseGrad.addColorStop(0.5, '#471811');
  baseGrad.addColorStop(1, '#260B08');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric / organic wood grain streaks
  for (let i = 0; i < 220; i += 1) {
    const y = (i / 220) * size;
    const alpha = 0.04 + (i % 5) * 0.015;
    ctx.strokeStyle = i % 2 === 0 ? `rgba(18, 5, 3, ${alpha})` : `rgba(128, 48, 28, ${alpha})`;
    ctx.lineWidth = 1.5 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 64) {
      const wave = Math.sin(x * 0.012 + i * 0.35) * 7 + Math.cos(x * 0.025 - i * 0.2) * 3;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Generates subtle deep emerald/obsidian casino baize felt texture for table surface.
 */
export function createCasinoFeltTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#073B23';
  ctx.fillRect(0, 0, size, size);

  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.random() - 0.5) * 16;
    data[i] = Math.max(0, Math.min(255, data[i] + n * 0.6));
    data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + n));
    data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + n * 0.7));
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = configureTexture(new THREE.CanvasTexture(canvas), true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}
