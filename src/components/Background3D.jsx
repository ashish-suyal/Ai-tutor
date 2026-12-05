import { memo, useEffect, useRef } from 'react';

const CUBE_VERTICES = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1]
];

const CUBE_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7]
];

const CUBE_FACES = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
  [0, 3, 7, 4],
  [1, 2, 6, 5]
];

const OCTA_VERTICES = [
  [0, -1.25, 0],
  [1.1, 0, 0],
  [0, 0, 1.1],
  [-1.1, 0, 0],
  [0, 0, -1.1],
  [0, 1.25, 0]
];

const OCTA_EDGES = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [5, 1], [5, 2], [5, 3], [5, 4],
  [1, 2], [2, 3], [3, 4], [4, 1]
];

const OCTA_FACES = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 4],
  [0, 4, 1],
  [5, 2, 1],
  [5, 3, 2],
  [5, 4, 3],
  [5, 1, 4]
];

function createShapes() {
  return Array.from({ length: 14 }, (_, idx) => {
    const spreadX = ((idx % 5) - 2) * 260 + (idx % 2 === 0 ? 55 : -45);
    const spreadY = (Math.floor(idx / 5) - 1) * 190 + ((idx * 37) % 80) - 40;
    const z = 240 + ((idx * 53) % 680);
    return {
      id: idx,
      kind: idx % 3 === 0 ? 'octa' : 'cube',
      x: spreadX,
      y: spreadY,
      z,
      size: 24 + (idx % 4) * 9,
      rx: (idx * 0.45) % (Math.PI * 2),
      ry: (idx * 0.72) % (Math.PI * 2),
      rz: (idx * 0.31) % (Math.PI * 2),
      vrx: (idx % 2 === 0 ? 1 : -1) * (0.0028 + (idx % 3) * 0.0012),
      vry: (idx % 3 === 0 ? -1 : 1) * (0.0036 + (idx % 4) * 0.0011),
      vrz: 0.0018,
      accentFace: idx % 3 === 0,
      phase: idx * 0.65
    };
  });
}

function rotatePoint([x, y, z], rx, ry, rz) {
  // Rotate X
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;

  // Rotate Y
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;

  // Rotate Z
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x3 = x2 * cz - y1 * sz;
  const y3 = x2 * sz + y1 * cz;

  return [x3, y3, z2];
}

function projectPoint([x, y, z], width, height, fov, camYaw, camPitch) {
  const [rx, ry, rz] = rotatePoint([x, y, z], camPitch, camYaw, 0);
  const depth = rz + fov;
  if (depth <= 20) return null;
  const scale = fov / depth;
  return {
    x: width * 0.5 + rx * scale,
    y: height * 0.5 + ry * scale,
    scale,
    depth
  };
}

export const Background3D = memo(function Background3D({ activeTheme = 'positivus' }) {
  const canvasRef = useRef(null);
  const themeRef = useRef(activeTheme);

  useEffect(() => {
    themeRef.current = activeTheme;
  }, [activeTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let ctx = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      return undefined;
    }
    if (!ctx) return undefined;

    const shapes = createShapes();
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };

    let width = window.innerWidth || 1280;
    let height = window.innerHeight || 720;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animId = null;
    let driftOffset = 0;
    let tick = 0;

    const reducedMotionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let reduceMotion = Boolean(reducedMotionQuery?.matches);

    function resize() {
      width = window.innerWidth || 1280;
      height = window.innerHeight || 720;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawFloorGrid(currentTheme, fov, camYaw, camPitch) {
      const floorY = 230;
      const step = 90;
      const cols = 12;
      const rows = 12;
      const zStart = 120;
      const scroll = driftOffset % step;

      if (currentTheme === 'study') {
        ctx.fillStyle = 'rgba(168, 162, 158, 0.35)';
        for (let iz = 0; iz <= rows; iz += 1) {
          const z = zStart + iz * step - scroll;
          for (let ix = -cols; ix <= cols; ix += 1) {
            const p = projectPoint([ix * step, floorY, z], width, height, fov, camYaw, camPitch);
            if (!p) continue;
            const r = Math.max(1, 2.2 * p.scale);
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        return;
      }

      ctx.lineWidth = 1;
      for (let iz = 0; iz <= rows; iz += 1) {
        const z = zStart + iz * step - scroll;
        const alpha = Math.max(0.03, 0.22 - iz * 0.014);
        ctx.strokeStyle =
          currentTheme === 'obsidian'
            ? `rgba(6, 182, 212, ${alpha})`
            : `rgba(25, 26, 35, ${alpha * 0.48})`;

        const left = projectPoint([-cols * step, floorY, z], width, height, fov, camYaw, camPitch);
        const right = projectPoint([cols * step, floorY, z], width, height, fov, camYaw, camPitch);
        if (left && right) {
          ctx.beginPath();
          ctx.moveTo(left.x, left.y);
          ctx.lineTo(right.x, right.y);
          ctx.stroke();
        }
      }

      for (let ix = -cols; ix <= cols; ix += 1) {
        const x = ix * step;
        ctx.strokeStyle =
          currentTheme === 'obsidian'
            ? 'rgba(59, 130, 246, 0.14)'
            : 'rgba(25, 26, 35, 0.08)';
        const near = projectPoint([x, floorY, zStart], width, height, fov, camYaw, camPitch);
        const far = projectPoint([x, floorY, zStart + rows * step], width, height, fov, camYaw, camPitch);
        if (near && far) {
          ctx.beginPath();
          ctx.moveTo(near.x, near.y);
          ctx.lineTo(far.x, far.y);
          ctx.stroke();
        }
      }
    }

    function drawBackground(currentTheme) {
      if (currentTheme === 'obsidian') {
        ctx.fillStyle = '#050811';
        ctx.fillRect(0, 0, width, height);
        const grad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.18,
          20,
          width * 0.5,
          height * 0.28,
          Math.max(width, height) * 0.72
        );
        grad.addColorStop(0, 'rgba(6, 182, 212, 0.14)');
        grad.addColorStop(0.45, 'rgba(59, 130, 246, 0.07)');
        grad.addColorStop(1, 'rgba(5, 8, 17, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (currentTheme === 'study') {
        ctx.fillStyle = '#FAF9F6';
        ctx.fillRect(0, 0, width, height);
      } else {
        ctx.fillStyle = '#FAFAFA';
        ctx.fillRect(0, 0, width, height);
      }
    }

    function renderFrame() {
      const currentTheme = themeRef.current;
      const fov = 560;

      if (!reduceMotion) {
        pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.06;
        pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.06;
        driftOffset += 0.45;
        tick += 0.016;
      }

      const camYaw = pointerCurrent.x * 0.12;
      const camPitch = pointerCurrent.y * 0.08;

      drawBackground(currentTheme);
      drawFloorGrid(currentTheme, fov, camYaw, camPitch);

      const projectedCenters = [];

      // Sort back-to-front by Z depth
      const ordered = [...shapes].sort((a, b) => b.z - a.z);

      for (const shape of ordered) {
        if (!reduceMotion) {
          shape.rx += shape.vrx;
          shape.ry += shape.vry;
          shape.rz += shape.vrz;
        }

        const bobY = reduceMotion ? 0 : Math.sin(tick + shape.phase) * 10;
        const centerProj = projectPoint(
          [shape.x, shape.y + bobY, shape.z],
          width,
          height,
          fov,
          camYaw,
          camPitch
        );
        if (centerProj) {
          projectedCenters.push({ id: shape.id, ...centerProj });
        }

        const verts = shape.kind === 'octa' ? OCTA_VERTICES : CUBE_VERTICES;
        const edges = shape.kind === 'octa' ? OCTA_EDGES : CUBE_EDGES;
        const faces = shape.kind === 'octa' ? OCTA_FACES : CUBE_FACES;

        const projectedVerts = verts.map((v) => {
          const [rx, ry, rz] = rotatePoint(
            [v[0] * shape.size, v[1] * shape.size, v[2] * shape.size],
            shape.rx,
            shape.ry,
            shape.rz
          );
          return projectPoint(
            [shape.x + rx, shape.y + bobY + ry, shape.z + rz],
            width,
            height,
            fov,
            camYaw,
            camPitch
          );
        });

        // Subtle shaded faces
        for (let fIdx = 0; fIdx < faces.length; fIdx += 1) {
          const face = faces[fIdx];
          const pts = face.map((vi) => projectedVerts[vi]);
          if (pts.some((p) => !p)) continue;

          if (currentTheme === 'positivus' && shape.accentFace && fIdx === 0) {
            ctx.fillStyle = 'rgba(185, 255, 102, 0.36)';
          } else if (currentTheme === 'obsidian') {
            ctx.fillStyle = shape.accentFace
              ? 'rgba(6, 182, 212, 0.08)'
              : 'rgba(59, 130, 246, 0.05)';
          } else if (currentTheme === 'study') {
            ctx.fillStyle = shape.accentFace
              ? 'rgba(37, 99, 235, 0.05)'
              : 'rgba(168, 162, 158, 0.04)';
          } else {
            continue;
          }

          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i += 1) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
          ctx.closePath();
          ctx.fill();
        }

        // Wireframe edges
        ctx.lineWidth = currentTheme === 'positivus' ? 1.25 : 1;
        if (currentTheme === 'obsidian') {
          ctx.strokeStyle = shape.accentFace
            ? 'rgba(6, 182, 212, 0.42)'
            : 'rgba(59, 130, 246, 0.34)';
        } else if (currentTheme === 'study') {
          ctx.strokeStyle = shape.accentFace
            ? 'rgba(37, 99, 235, 0.16)'
            : 'rgba(168, 162, 158, 0.24)';
        } else {
          ctx.strokeStyle = 'rgba(25, 26, 35, 0.28)';
        }

        for (const [a, b] of edges) {
          const pA = projectedVerts[a];
          const pB = projectedVerts[b];
          if (!pA || !pB) continue;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();
        }
      }

      // Faint depth connection lines in Obsidian theme
      if (currentTheme === 'obsidian' && projectedCenters.length > 1) {
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.12)';
        for (let i = 0; i < projectedCenters.length - 1; i += 1) {
          const a = projectedCenters[i];
          const b = projectedCenters[i + 1];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 420) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
    }

    function loop() {
      if (document.hidden || reduceMotion) {
        animId = null;
        return;
      }
      renderFrame();
      animId = window.requestAnimationFrame(loop);
    }

    function startLoop() {
      if (reduceMotion) {
        renderFrame();
        return;
      }
      if (!animId && !document.hidden) {
        animId = window.requestAnimationFrame(loop);
      }
    }

    function handleMouseMove(e) {
      if (reduceMotion) return;
      pointerTarget.x = (e.clientX / (width || 1) - 0.5) * 2;
      pointerTarget.y = (e.clientY / (height || 1) - 0.5) * 2;
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        if (animId) {
          window.cancelAnimationFrame(animId);
          animId = null;
        }
      } else {
        startLoop();
      }
    }

    function handleReducedMotionChange(e) {
      reduceMotion = e.matches;
      if (reduceMotion && animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      }
      renderFrame();
      if (!reduceMotion) startLoop();
    }

    resize();
    renderFrame();
    startLoop();

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    reducedMotionQuery?.addEventListener?.('change', handleReducedMotionChange);

    return () => {
      if (animId) window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionQuery?.removeEventListener?.('change', handleReducedMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 -z-10"
      aria-hidden="true"
    />
  );
});
