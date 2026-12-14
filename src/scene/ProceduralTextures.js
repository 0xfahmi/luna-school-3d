import * as THREE from 'three';

function makeCanvas(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createWoodFloorTexture(repeatX = 6, repeatY = 6) {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c89b6c';
    ctx.fillRect(0, 0, w, h);
    const plankH = 64;
    for (let y = 0; y < h; y += plankH) {
      const shade = ((y / plankH) % 2 === 0) ? 10 : -8;
      ctx.fillStyle = `rgb(${198 + shade}, ${150 + shade}, ${102 + shade})`;
      ctx.fillRect(0, y, w, plankH - 2);
      ctx.fillStyle = 'rgba(92, 56, 28, 0.25)';
      ctx.fillRect(0, y + plankH - 2, w, 2);

      // Wood grain lines
      ctx.strokeStyle = 'rgba(110, 68, 32, 0.14)';
      ctx.lineWidth = 1.2;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const gy = y + 8 + g * 9;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(w * 0.33, gy + 3, w * 0.66, gy - 3, w, gy);
        ctx.stroke();
      }

      // Plank vertical joint
      const jx = ((y / plankH) * 190) % w;
      ctx.fillStyle = 'rgba(85, 50, 24, 0.32)';
      ctx.fillRect(jx, y, 2, plankH);
    }
  });
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createTileFloorTexture(repeatX = 8, repeatY = 8) {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, w, h);
    const step = 128;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const alt = ((x + y) / step) % 2 === 0;
        ctx.fillStyle = alt ? '#e8eef5' : '#dce4ee';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    for (let i = 0; i <= w; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
  });
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function createWallTexture(repeatX = 4) {
  const tex = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f6f1e7';
    ctx.fillRect(0, 0, w, h * 0.68);
    // Warm wood wainscoting
    ctx.fillStyle = '#b78658';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.fillStyle = '#8b5e34';
    ctx.fillRect(0, h * 0.67, w, 8);
    for (let x = 0; x < w; x += 48) {
      ctx.fillStyle = 'rgba(70, 42, 18, 0.16)';
      ctx.fillRect(x, h * 0.69, 3, h * 0.31);
    }
  });
  tex.repeat.set(repeatX, 1);
  return tex;
}

export function createChalkboardTexture() {
  return makeCanvas(1024, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#164e36');
    grad.addColorStop(1, '#113c29');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle chalk dust
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc((i * 73) % w, (i * 47) % h, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    ctx.font = 'bold 46px Nunito, sans-serif';
    ctx.fillText('Selamat Pagi — Kelas 10-A', 70, 120);

    ctx.font = '28px Nunito, sans-serif';
    ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.fillText('• Jadwal Hari Ini: Matematika & Seni Visual 3D', 70, 200);
    ctx.fillStyle = 'rgba(147, 197, 253, 0.85)';
    ctx.fillText('• E = mc²   |   f(x) = sin(x) + cos(x)', 70, 265);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    ctx.fillText('• Tetap semangat belajar & berkarya!', 70, 330);
  });
}
