import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Trophy, Award, Flame } from 'lucide-react';
import { GCCPS_ASPECTS, GccpsAspect } from '../data/pointsDbService';

export interface AspectHexagonChartProps {
  scores: Record<string, number>;
  studentName?: string;
  totalPoints?: number;
  className?: string;
}

interface AspectConfig {
  name: GccpsAspect;
  icon: string;
  color: string;
  lightBg: string;
  borderColor: string;
  textColor: string;
  desc: string;
}

const ASPECTS_CONFIG: AspectConfig[] = [
  {
    name: '達成指標',
    icon: '🎯',
    color: '#f97316',
    lightBg: 'bg-orange-50',
    borderColor: 'border-orange-300',
    textColor: 'text-orange-950',
    desc: '樂觀感恩、健康自律、責任擔當',
  },
  {
    name: '語文',
    icon: '🗣️',
    color: '#ec4899',
    lightBg: 'bg-pink-50',
    borderColor: 'border-pink-300',
    textColor: 'text-pink-950',
    desc: '中文、英語、普通話聽說讀寫',
  },
  {
    name: '體藝',
    icon: '🎨',
    color: '#f59e0b',
    lightBg: 'bg-amber-50',
    borderColor: 'border-amber-300',
    textColor: 'text-amber-950',
    desc: '體育運動精神、視覺藝術創作',
  },
  {
    name: '學業',
    icon: '📚',
    color: '#3b82f6',
    lightBg: 'bg-blue-50',
    borderColor: 'border-blue-300',
    textColor: 'text-blue-950',
    desc: '課堂專注篤學、數理探索思維',
  },
  {
    name: '宗德',
    icon: '✝️',
    color: '#8b5cf6',
    lightBg: 'bg-purple-50',
    borderColor: 'border-purple-300',
    textColor: 'text-purple-950',
    desc: '天主仁愛慈悲、校園侍奉祈禱',
  },
  {
    name: '圖書',
    icon: '📖',
    color: '#10b981',
    lightBg: 'bg-emerald-50',
    borderColor: 'border-emerald-300',
    textColor: 'text-emerald-950',
    desc: '博覽群書、借閱模範、閱讀素養',
  },
];

export const AspectHexagonChart: React.FC<AspectHexagonChartProps> = ({
  scores,
  studentName = '同學',
  totalPoints = 0,
  className = '',
}) => {
  // SVG Canvas configuration
  const width = 420;
  const height = 400;
  const cx = width / 2;
  const cy = height / 2;
  const maxR = 125;

  // Find max score among the 6 aspects for proportional scaling
  const values = ASPECTS_CONFIG.map((cfg) => scores[cfg.name] || 0);
  const maxScore = Math.max(20, ...values);
  // Scale ceiling with a gentle headroom
  const scaleCeiling = Math.max(30, Math.ceil(maxScore * 1.15));

  // Compute 6 vertex angles starting from top (12 o'clock, -90deg)
  const angles = ASPECTS_CONFIG.map((_, i) => ((i * 60 - 90) * Math.PI) / 180);

  // Generate regular hexagon points for background grid rings (5 levels: 20%, 40%, 60%, 80%, 100%)
  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1.0];
  const gridPolygons = gridLevels.map((lvl) => {
    const r = maxR * lvl;
    return angles.map((a) => `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`).join(' ');
  });

  // Axis endpoint coords
  const axisEndpoints = angles.map((a) => ({
    x: cx + maxR * Math.cos(a),
    y: cy + maxR * Math.sin(a),
  }));

  // Data polygon points
  const dataPoints = ASPECTS_CONFIG.map((cfg, i) => {
    const val = scores[cfg.name] || 0;
    // Normalized ratio with minimal radius for visibility
    const ratio = Math.max(0.12, Math.min(1.0, val / scaleCeiling));
    const r = maxR * ratio;
    const a = angles[i];
    return {
      x: cx + r * Math.cos(a),
      y: cy + r * Math.sin(a),
      val,
      cfg,
    };
  });

  const dataPolygonString = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  // Label coordinates (positioned slightly outside the max radius)
  const labelPositions = angles.map((a, i) => {
    const labelR = maxR + 32;
    const x = cx + labelR * Math.cos(a);
    const y = cy + labelR * Math.sin(a);
    return { x, y, angle: a, cfg: ASPECTS_CONFIG[i] };
  });

  return (
    <div
      className={`bg-gradient-to-b from-white via-amber-50/40 to-orange-50/30 rounded-3xl p-5 sm:p-6 border-2 border-amber-300 shadow-md ${className}`}
    >
      {/* Chart Title Header */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-4 mb-3 border-b border-amber-200">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 text-white flex items-center justify-center text-2xl shadow-sm">
            🔮
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-1.5">
              <span>六大特質全人成長六邊形雷達圖</span>
              <Sparkles className="w-4 h-4 text-amber-500 fill-amber-400" />
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-500 font-bold">
              全面評估 {studentName} 在校園品德、學業、體藝與服務等六大向度的積點分佈
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-black flex items-center gap-1">
            <Trophy className="w-3.5 h-3.5 text-amber-600" />
            <span>總積點: {totalPoints} 點</span>
          </div>
        </div>
      </div>

      {/* SVG Radar Visual Canvas */}
      <div className="relative flex items-center justify-center overflow-visible py-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full max-w-[420px] h-auto overflow-visible select-none drop-shadow-sm"
        >
          <defs>
            {/* Radial Gradient for Data Fill */}
            <radialGradient id="aspectRadarGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.65" />
              <stop offset="60%" stopColor="#ec4899" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.25" />
            </radialGradient>

            {/* Glowing Drop Shadow Filter */}
            <filter id="radarGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#f59e0b" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Concentric Hexagon Background Rings */}
          {gridPolygons.map((pts, idx) => (
            <polygon
              key={`grid-${idx}`}
              points={pts}
              fill={idx === 4 ? 'rgba(255, 251, 235, 0.45)' : 'none'}
              stroke="#e2e8f0"
              strokeWidth={idx === 4 ? '2' : '1'}
              strokeDasharray={idx === 4 ? undefined : '3 3'}
            />
          ))}

          {/* 6 Axis Radial Spokes from Center */}
          {axisEndpoints.map((pt, idx) => (
            <line
              key={`spoke-${idx}`}
              x1={cx}
              y1={cy}
              x2={pt.x}
              y2={pt.y}
              stroke="#cbd5e1"
              strokeWidth="1.2"
            />
          ))}

          {/* The Data Polygon */}
          <polygon
            points={dataPolygonString}
            fill="url(#aspectRadarGrad)"
            stroke="#f59e0b"
            strokeWidth="3"
            filter="url(#radarGlow)"
            className="transition-all duration-700 ease-out"
          />

          {/* Center Point Badge */}
          <circle cx={cx} cy={cy} r="4" fill="#d97706" />

          {/* Glowing Vertex Dots for each Aspect */}
          {dataPoints.map((pt, idx) => (
            <g key={`vertex-${idx}`}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="6.5"
                fill="#ffffff"
                stroke={pt.cfg.color}
                strokeWidth="3"
                className="filter drop-shadow-xs"
              />
              <circle cx={pt.x} cy={pt.y} r="2.5" fill={pt.cfg.color} />
            </g>
          ))}

          {/* Outside Vertex Labels */}
          {labelPositions.map((lbl, idx) => {
            const score = scores[lbl.cfg.name] || 0;
            return (
              <g key={`label-${idx}`} transform={`translate(${lbl.x}, ${lbl.y})`}>
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="font-black text-[13px] fill-slate-800"
                >
                  {lbl.cfg.icon} {lbl.cfg.name}
                </text>
                <text
                  y="15"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="font-bold text-[11px] fill-amber-700"
                >
                  {score} 點
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 6 Aspect Breakdown Metric Cards (3 cols on md, 2 on sm) */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-amber-200">
        {ASPECTS_CONFIG.map((cfg) => {
          const score = scores[cfg.name] || 0;
          const pct = Math.min(100, Math.round((score / scaleCeiling) * 100));

          return (
            <div
              key={cfg.name}
              className={`p-3 rounded-2xl border ${cfg.borderColor} ${cfg.lightBg} transition-all hover:scale-[1.02] shadow-2xs`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1">
                  <span>{cfg.icon}</span>
                  <span>{cfg.name}</span>
                </span>
                <span
                  className="text-xs font-black px-2 py-0.5 rounded-full text-white shadow-2xs"
                  style={{ backgroundColor: cfg.color }}
                >
                  +{score} 點
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-white/80 rounded-full h-2 overflow-hidden border border-black/5 p-0.5">
                <div
                  className="h-full rounded-full transition-all duration-800"
                  style={{ width: `${Math.max(8, pct)}%`, backgroundColor: cfg.color }}
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mt-1">
                <span className="truncate">{cfg.desc.slice(0, 8)}...</span>
                <span>{pct}% 達成</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
