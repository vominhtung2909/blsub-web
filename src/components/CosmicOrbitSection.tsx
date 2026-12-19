import React, { useState, useEffect, useRef } from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { APP_AVATAR_URL } from '../services/seo';

interface CosmicOrbitSectionProps {
  onSelectCategory?: (type: 'type' | 'genre' | 'country', value: string, label: string) => void;
  onOpenFavorites?: () => void;
}

interface SocialNodeConfig {
  id: string;
  name: string;
  sublabel: string;
  url: string;
  orbitIndex: number; // 0: Inner, 1: Mid-Inner, 2: Mid-Outer, 3: Outer
  initialAngle: number; // in degrees
  bgGradient: string;
  borderColor: string;
  glowShadow: string;
  icon: React.ReactNode;
}

interface OrbitTrackConfig {
  rx: number; // Semi-major axis (width/2)
  ry: number; // Semi-minor axis (height/2) - Elliptical ratio ~ 1.55:1
  baseTilt: number; // Base tilt angle in degrees
  tiltSpeed: number; // Orbit plane rotation speed (rad/sec)
  iconSpeed: number; // Icon movement speed along the ellipse (rad/sec)
  strokeGradId: string;
  dashArray: string;
}

export const CosmicOrbitSection: React.FC<CosmicOrbitSectionProps> = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isHoverPaused, setIsHoverPaused] = useState<boolean>(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Cố định tốc độ quay 2x mượt mà theo yêu cầu
  const speedMultiplier = 2.0;
  const direction = 1;
  const isPlaying = true;

  // 3 Quỹ đạo Elip đồng tâm chuẩn tỷ lệ ~ 1.55 / 1 cho 3 kênh mạng xã hội chính
  const orbits: OrbitTrackConfig[] = [
    {
      rx: 155,
      ry: 100,
      baseTilt: -25,
      tiltSpeed: 0.008,
      iconSpeed: 0.035,
      strokeGradId: 'orbitGrad1',
      dashArray: '5 5',
    },
    {
      rx: 245,
      ry: 158,
      baseTilt: 35,
      tiltSpeed: -0.006,
      iconSpeed: -0.024,
      strokeGradId: 'orbitGrad2',
      dashArray: '7 7',
    },
    {
      rx: 335,
      ry: 215,
      baseTilt: -55,
      tiltSpeed: 0.005,
      iconSpeed: 0.018,
      strokeGradId: 'orbitGrad3',
      dashArray: '8 8',
    },
  ];

  // 3 Kênh mạng xã hội chính: YouTube, Facebook, Telegram
  const socialNodes: SocialNodeConfig[] = [
    {
      id: 'youtube',
      name: 'YouTube',
      sublabel: 'Video 4K, Trailer & Teaser HD',
      url: 'https://www.youtube.com/@tanso0.5',
      orbitIndex: 0,
      initialAngle: 0,
      bgGradient: 'from-red-600 via-rose-600 to-amber-600',
      borderColor: 'border-red-400/80',
      glowShadow: 'shadow-[0_0_30px_rgba(239,68,68,0.75)]',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      ),
    },
    {
      id: 'facebook',
      name: 'Facebook',
      sublabel: 'Cộng đồng Boys Love & Đam Mỹ',
      url: 'https://www.youtube.com/@tanso0.5',
      orbitIndex: 1,
      initialAngle: 120,
      bgGradient: 'from-blue-600 via-indigo-600 to-sky-500',
      borderColor: 'border-blue-400/80',
      glowShadow: 'shadow-[0_0_30px_rgba(59,130,246,0.75)]',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
    },
    {
      id: 'telegram',
      name: 'Telegram',
      sublabel: 'Kênh thông báo & link phim 24/7',
      url: 'https://t.me/+RUjSpNmlar5kMWM1',
      orbitIndex: 2,
      initialAngle: 240,
      bgGradient: 'from-sky-500 via-cyan-500 to-blue-600',
      borderColor: 'border-cyan-400/80',
      glowShadow: 'shadow-[0_0_30px_rgba(56,189,248,0.75)]',
      icon: (
        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      ),
    },
  ];

  // State vị trí thời gian thực cho từng node và góc quay của 3 elip
  const [nodePositions, setNodePositions] = useState<Record<string, { x: number; y: number }>>({});
  const [orbitRotations, setOrbitRotations] = useState<number[]>([0, 0, 0]);

  // Accumulated time ref for smooth requestAnimationFrame
  const accumTimeRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  useEffect(() => {
    let animFrameId: number;

    const loop = (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const delta = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;

      if (isPlaying && !isHoverPaused && delta < 0.2) {
        accumTimeRef.current += delta * speedMultiplier * direction;
      }

      const t = accumTimeRef.current;

      // Kích thước chuẩn viewBox SVG (800 x 520)
      const cx = 400;
      const cy = 260;

      // 1. Cập nhật góc quay của 4 mặt phẳng elip (đổi sang độ)
      const newOrbitRots = orbits.map((orb) => {
        const phiRad = (orb.baseTilt * Math.PI) / 180 + orb.tiltSpeed * t;
        return (phiRad * 180) / Math.PI;
      });
      setOrbitRotations(newOrbitRots);

      // 2. Tính tọa độ chuẩn cho từng icon bám trên đường elip
      const newPositions: Record<string, { x: number; y: number }> = {};

      socialNodes.forEach((node) => {
        const orb = orbits[node.orbitIndex];
        const theta = (node.initialAngle * Math.PI) / 180 + orb.iconSpeed * t;
        const phi = (orb.baseTilt * Math.PI) / 180 + orb.tiltSpeed * t;

        // Điểm (u, v) trên hệ trục elip
        const u = orb.rx * Math.cos(theta);
        const v = orb.ry * Math.sin(theta);

        // Áp dụng ma trận xoay 2D theo góc phi của đường elip
        const x = cx + (u * Math.cos(phi) - v * Math.sin(phi));
        const y = cy + (u * Math.sin(phi) + v * Math.cos(phi));

        // Phần trăm so với viewBox 800x520
        newPositions[node.id] = {
          x: (x / 800) * 100,
          y: (y / 520) * 100,
        };
      });

      setNodePositions(newPositions);
      animFrameId = requestAnimationFrame(loop);
    };

    animFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameId);
  }, [isPlaying, isHoverPaused, speedMultiplier, direction]);

  return (
    <section className="relative w-full max-w-full px-3.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 py-10 sm:py-14 overflow-hidden select-none">
      {/* Background Cosmic Glows */}
      <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-96 h-96 bg-purple-600/15 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 -translate-y-1/2 w-96 h-96 bg-cyan-500/15 rounded-full blur-[100px] pointer-events-none" />

      {/* Section Heading */}
      <div className="text-center space-y-2 mb-6 sm:mb-8 relative z-10">
        <h2 className="text-lg sm:text-3xl md:text-4xl font-semibold text-white tracking-normal font-heading">
          Kết Nối Cùng{' '}
          <span className="bg-gradient-to-r from-violet-400 via-pink-300 to-cyan-300 bg-clip-text text-transparent">
            BLSUB
          </span>
        </h2>
        <div className="w-14 h-1 bg-gradient-to-r from-violet-500 to-cyan-400 rounded-full mx-auto shadow-[0_0_12px_rgba(56,189,248,0.6)]" />
      </div>

      {/* Main Solar System Stage */}
      <div
        ref={containerRef}
        className="relative w-full max-w-4xl mx-auto aspect-[16/11] min-h-[380px] max-h-[580px] flex items-center justify-center my-2"
      >
        {/* SVG Orbital Paths Layer */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 800 520"
          preserveAspectRatio="xMidYMid meet"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="orbitGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#a855f7" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#ec4899" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="orbitGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ec4899" stopOpacity="0.75" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.75" />
            </linearGradient>
            <linearGradient id="orbitGrad3" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#a855f7" stopOpacity="0.7" />
              <stop offset="50%" stopColor="#fbbf24" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.7" />
            </linearGradient>
            <linearGradient id="orbitGrad4" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#6366f1" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.65" />
            </linearGradient>
          </defs>

          {/* 4 Elliptical Concentric Orbital Paths with Real-Time Matrix Rotation */}
          {orbits.map((orb, index) => (
            <g
              key={`orbit-svg-${index}`}
              transform={`rotate(${orbitRotations[index] || 0} 400 260)`}
            >
              <ellipse
                cx="400"
                cy="260"
                rx={orb.rx}
                ry={orb.ry}
                stroke={`url(#${orb.strokeGradId})`}
                strokeWidth="1.5"
                strokeDasharray={orb.dashArray}
                opacity={0.8}
              />
            </g>
          ))}
        </svg>

        {/* Central Core Celestial Logo */}
        <div className="relative z-20 flex flex-col items-center justify-center text-center group cursor-pointer">
          <div className="absolute -inset-5 bg-gradient-to-r from-violet-600 via-pink-600 to-cyan-400 rounded-full blur-xl opacity-60 group-hover:opacity-95 transition-all duration-500 animate-pulse" />

          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-[#0c102a] via-[#12163a] to-[#0a0d24] border-2 border-cyan-400/70 flex items-center justify-center shadow-[0_0_35px_rgba(56,189,248,0.5)] group-hover:scale-110 transition-transform duration-300 p-1">
            <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-tr from-violet-600 via-fuchsia-600 to-cyan-400 p-0.5 shadow-inner flex items-center justify-center">
              <img
                src={APP_AVATAR_URL}
                alt="Channel Celestial Core"
                className="w-full h-full object-cover rounded-full"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80';
                }}
              />
            </div>
          </div>
          <div className="mt-2.5 px-3 py-0.5 rounded-full bg-[#080b1d]/90 border border-purple-500/40 text-[11px] font-bold text-cyan-300 shadow-md flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
            BLSUB
          </div>
        </div>

        {/* Social Nodes Orbiting Strictly on the Ellipses */}
        {socialNodes.map((node) => {
          const pos = nodePositions[node.id] || { x: 50, y: 50 };
          const isHovered = hoveredId === node.id;

          return (
            <div
              key={node.id}
              style={{
                position: 'absolute',
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                transform: 'translate(-50%, -50%)', // KHÓA CHIỀU THẲNG ĐỨNG: translate không xoay
              }}
              className="z-30 transition-transform duration-75"
              onMouseEnter={() => {
                setHoveredId(node.id);
                setIsHoverPaused(true);
              }}
              onMouseLeave={() => {
                setHoveredId(null);
                setIsHoverPaused(false);
              }}
            >
              <a
                href={node.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`relative group flex items-center justify-center w-11 h-11 sm:w-13 sm:h-13 rounded-full bg-[#090d22] border ${
                  node.borderColor
                } transition-all duration-300 cursor-pointer ${
                  isHovered
                    ? `scale-130 ${node.glowShadow} border-white shadow-2xl z-40`
                    : 'hover:scale-115 shadow-lg'
                }`}
                title={node.name}
              >
                <div
                  className={`w-8 h-8 sm:w-9.5 sm:h-9.5 rounded-full bg-gradient-to-tr ${node.bgGradient} flex items-center justify-center text-white shadow-md transition-transform duration-300 group-hover:scale-105`}
                >
                  {node.icon}
                </div>
              </a>

              {/* Floating Tooltip */}
              <div
                className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-2 transition-all duration-200 z-50 ${
                  isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-90 pointer-events-none'
                }`}
              >
                <div className="px-3 py-1.5 rounded-xl bg-[#090d22]/95 border border-purple-500/50 backdrop-blur-xl shadow-2xl text-center whitespace-nowrap min-w-[130px]">
                  <p className="text-xs font-bold text-white flex items-center justify-center gap-1">
                    {node.name}
                    <ExternalLink className="w-2.5 h-2.5 text-cyan-400" />
                  </p>
                  <p className="text-[10px] text-purple-300/80">{node.sublabel}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Direct Social Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl mx-auto mt-6 relative z-10">
        {socialNodes.map((node) => (
          <a
            key={`card-${node.id}`}
            href={node.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 rounded-2xl bg-[#080c24]/85 border border-purple-500/25 hover:border-purple-400/60 hover:bg-[#12183c] hover:shadow-[0_0_20px_rgba(139,92,246,0.3)] transition-all duration-200 group"
          >
            <div
              className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${node.bgGradient} flex items-center justify-center text-white shrink-0 shadow-md group-hover:scale-105 transition-transform`}
            >
              {node.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-white group-hover:text-cyan-300 truncate flex items-center gap-1">
                {node.name}
                <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-cyan-300 shrink-0" />
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                {node.sublabel}
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
};
