import React, { useEffect, useRef } from 'react';

// Helper to convert hex or rgba to specified alpha
const hexToRgba = (color: string, alpha: number): string => {
  if (color.startsWith('#')) {
    let c = color.slice(1);
    if (c.length === 3) {
      c = c.split('').map((char) => char + char).join('');
    }
    const num = parseInt(c, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (color.startsWith('rgba')) {
    return color.replace(/[\d\.]+\)$/, `${alpha})`);
  }
  if (color.startsWith('rgb')) {
    return color.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
  }
  return color;
};

interface Star {
  x: number;
  y: number;
  size: number;
  baseAlpha: number;
  alpha: number;
  twinkleSpeed: number;
  color: string;
  depth: number;
  vx: number;
  vy: number;
}

interface ConstellationNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  glowColor: string;
  pulsePhase: number;
}

interface ShootingStar {
  x: number;
  y: number;
  length: number;
  speed: number;
  angle: number;
  alpha: number;
  color: string;
  width: number;
  active: boolean;
}

interface NebulaCloud {
  x: number;
  y: number;
  radius: number;
  r: number;
  g: number;
  b: number;
  baseAlpha: number;
  vx: number;
  vy: number;
  pulsePhase: number;
  pulseSpeed: number;
}

export const CosmicBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Starlight palette
    const starColors = [
      '#ffffff',
      '#e0e7ff',
      '#c084fc',
      '#38bdf8',
      '#f472b6',
      '#93c5fd',
      '#fbcfe8',
      '#fef08a',
    ];

    // Initialize stars
    const starCount = Math.min(Math.floor((width * height) / 3800), 280);
    const stars: Star[] = [];

    for (let i = 0; i < starCount; i++) {
      const depth = Math.random();
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.8 * (depth * 0.8 + 0.4) + 0.4,
        baseAlpha: Math.random() * 0.6 + 0.25,
        alpha: Math.random() * 0.8 + 0.2,
        twinkleSpeed: (Math.random() * 0.02 + 0.006) * (Math.random() > 0.5 ? 1 : -1),
        color: starColors[Math.floor(Math.random() * starColors.length)],
        depth: depth,
        vx: (Math.random() - 0.5) * 0.04 * (depth + 0.2),
        vy: (Math.random() - 0.5) * 0.04 * (depth + 0.2),
      });
    }

    // Initialize Floating Constellation Geometric Mesh Nodes (Inspired by bankme.top/bmv3)
    const nodeCount = Math.min(Math.floor((width * height) / 45000) + 12, 38);
    const constellationNodes: ConstellationNode[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const isCyan = Math.random() > 0.45;
      const col = isCyan ? 'rgba(56, 189, 248, 0.6)' : 'rgba(192, 132, 252, 0.6)';
      const glow = isCyan ? 'rgba(56, 189, 248, 0.08)' : 'rgba(192, 132, 252, 0.08)';
      constellationNodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        radius: Math.random() * 1.6 + 1.2,
        color: col,
        glowColor: glow,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    // Initialize Nebula Dust Clouds
    const nebulaColors = [
      { r: 139, g: 92, b: 246, a: 0.048 }, // Violet
      { r: 236, g: 72, b: 153, a: 0.042 }, // Pink/Magenta
      { r: 56, g: 189, b: 248, a: 0.038 }, // Cyan
      { r: 99, g: 102, b: 241, a: 0.045 }, // Indigo
      { r: 192, g: 132, b: 252, a: 0.035 }, // Light purple
    ];

    const nebulae: NebulaCloud[] = [];
    const nebulaCount = 5;
    for (let i = 0; i < nebulaCount; i++) {
      const col = nebulaColors[i % nebulaColors.length];
      nebulae.push({
        x: (width * (i + 0.5)) / nebulaCount + (Math.random() - 0.5) * 150,
        y: Math.random() * height,
        radius: Math.min(width, height) * (0.35 + Math.random() * 0.25),
        r: col.r,
        g: col.g,
        b: col.b,
        baseAlpha: col.a,
        vx: (Math.random() - 0.5) * 0.08,
        vy: (Math.random() - 0.5) * 0.08,
        pulsePhase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.005 + Math.random() * 0.005,
      });
    }

    // Shooting stars array
    const shootingStars: ShootingStar[] = [];
    let lastMeteorTime = Date.now();

    const spawnShootingStar = () => {
      const colors = ['#ffffff', '#38bdf8', '#c084fc', '#f472b6', '#67e8f9'];
      shootingStars.push({
        x: Math.random() * (width * 0.8) + width * 0.1,
        y: Math.random() * (height * 0.4),
        length: Math.random() * 90 + 70,
        speed: Math.random() * 7 + 8,
        angle: Math.PI / 4 + (Math.random() - 0.5) * 0.35,
        alpha: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        width: Math.random() * 1.5 + 1.2,
        active: true,
      });
    };

    // Resize handler
    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('resize', handleResize);

    // Animation Loop
    const render = () => {
      // Draw deep cosmic night space background
      ctx.fillStyle = '#040612';
      ctx.fillRect(0, 0, width, height);

      // 1. Draw Nebulae Dust Glows
      nebulae.forEach((nebula) => {
        nebula.x += nebula.vx;
        nebula.y += nebula.vy;
        nebula.pulsePhase += nebula.pulseSpeed;

        if (nebula.x < -nebula.radius) nebula.x = width + nebula.radius;
        if (nebula.x > width + nebula.radius) nebula.x = -nebula.radius;
        if (nebula.y < -nebula.radius) nebula.y = height + nebula.radius;
        if (nebula.y > height + nebula.radius) nebula.y = -nebula.radius;

        const currentRadius = nebula.radius * (1 + Math.sin(nebula.pulsePhase) * 0.12);
        const grad = ctx.createRadialGradient(
          nebula.x,
          nebula.y,
          0,
          nebula.x,
          nebula.y,
          currentRadius
        );
        grad.addColorStop(0, `rgba(${nebula.r}, ${nebula.g}, ${nebula.b}, ${nebula.baseAlpha})`);
        grad.addColorStop(0.5, `rgba(${nebula.r}, ${nebula.g}, ${nebula.b}, 0.015)`);
        grad.addColorStop(1, 'rgba(4, 6, 18, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(nebula.x, nebula.y, currentRadius, 0, Math.PI * 2);
        ctx.fill();
      });

      // 2. Draw Distant Stars
      stars.forEach((star) => {
        star.x += star.vx;
        star.y += star.vy;

        if (star.x < 0) star.x = width;
        if (star.x > width) star.x = 0;
        if (star.y < 0) star.y = height;
        if (star.y > height) star.y = 0;

        star.alpha += star.twinkleSpeed;
        if (star.alpha > 1 || star.alpha < 0.15) {
          star.twinkleSpeed = -star.twinkleSpeed;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0.1, Math.min(1, star.alpha));
        ctx.fillStyle = star.color;

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();

        // Extra soft starlight halo for larger stars
        if (star.size > 1.4) {
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size * 2.4, 0, Math.PI * 2);
          ctx.fillStyle = star.color;
          ctx.globalAlpha = star.alpha * 0.22;
          ctx.fill();
        }
        ctx.restore();
      });

      // 3. Draw Geometric Constellation Mesh & Connected Polygon Edges (bankme.top/bmv3 style)
      const maxConnectDistance = 150;
      for (let i = 0; i < constellationNodes.length; i++) {
        const nodeA = constellationNodes[i];
        nodeA.x += nodeA.vx;
        nodeA.y += nodeA.vy;
        nodeA.pulsePhase += 0.015;

        // Bounce or wrap edges
        if (nodeA.x < 0 || nodeA.x > width) nodeA.vx = -nodeA.vx;
        if (nodeA.y < 0 || nodeA.y > height) nodeA.vy = -nodeA.vy;

        // Draw connecting lines between nearby constellation nodes
        for (let j = i + 1; j < constellationNodes.length; j++) {
          const nodeB = constellationNodes[j];
          const dx = nodeA.x - nodeB.x;
          const dy = nodeA.y - nodeB.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxConnectDistance) {
            const lineAlpha = (1 - dist / maxConnectDistance) * 0.18;
            ctx.save();
            ctx.strokeStyle = `rgba(56, 189, 248, ${lineAlpha})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(nodeA.x, nodeA.y);
            ctx.lineTo(nodeB.x, nodeB.y);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Draw constellation vertex point
        ctx.save();
        const pulse = 1 + Math.sin(nodeA.pulsePhase) * 0.25;
        ctx.fillStyle = nodeA.color;
        ctx.beginPath();
        ctx.arc(nodeA.x, nodeA.y, nodeA.radius * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Node glow
        ctx.beginPath();
        ctx.arc(nodeA.x, nodeA.y, nodeA.radius * 3, 0, Math.PI * 2);
        ctx.fillStyle = nodeA.glowColor;
        ctx.fill();
        ctx.restore();
      }

      // 4. Periodic Shooting Star / Meteor Spawning
      const now = Date.now();
      if (now - lastMeteorTime > 3200 + Math.random() * 2800) {
        spawnShootingStar();
        lastMeteorTime = now;
      }

      // Update & Render Shooting Stars
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const meteor = shootingStars[i];
        if (!meteor.active) {
          shootingStars.splice(i, 1);
          continue;
        }

        const headX = meteor.x;
        const headY = meteor.y;
        const tailX = meteor.x - Math.cos(meteor.angle) * meteor.length;
        const tailY = meteor.y - Math.sin(meteor.angle) * meteor.length;

        // Meteor Trail Gradient (Safe color parsing)
        const trailGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
        trailGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        trailGrad.addColorStop(0.6, hexToRgba(meteor.color, 0.4));
        trailGrad.addColorStop(1, meteor.color);

        ctx.save();
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = meteor.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(headX, headY);
        ctx.stroke();

        // Meteor Head Spark
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(headX, headY, meteor.width * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Advance Meteor
        meteor.x += Math.cos(meteor.angle) * meteor.speed;
        meteor.y += Math.sin(meteor.angle) * meteor.speed;
        meteor.alpha -= 0.012;

        if (meteor.x > width + 100 || meteor.y > height + 100 || meteor.alpha <= 0) {
          meteor.active = false;
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div
      id="cosmic-galaxy-canvas-container"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
      {/* Galaxy Atmospheric Overlays (Celestial Radial Ambient Light & Stardust Veil) */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,58,237,0.18),rgba(255,255,255,0))]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_85%_75%,rgba(236,72,153,0.12),rgba(255,255,255,0))]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_50%_at_15%_65%,rgba(56,189,248,0.12),rgba(255,255,255,0))]" />
      {/* Subtle Interstellar Grid / Constellation Horizon Tint */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#040612]/30 to-[#03040d]/95" />
    </div>
  );
};


