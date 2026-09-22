const fs = require('fs');
const path = require('path');

const targetDir = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\src\\components\\Portals\\Live2D';
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

// 1. Write EnEnVectorParts.tsx
const partsFile = path.join(targetDir, 'EnEnVectorParts.tsx');
const partsContent = `import React from 'react';
import { motion } from 'motion/react';
import { EyeState } from '../SkeletalEnEn';

// SECTION 1A: HEAD BASE (SKIN)
export const HeadBase: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* Pink Head Base Shape with Smooth Contour */}
    <path
      d="M 160 88 C 202 88, 230 116, 230 150 C 230 184, 198 208, 160 208 C 122 208, 90 184, 90 150 C 90 116, 118 88, 160 88 Z"
      fill="url(#enen-pink-skin-head)"
      stroke="#4A2E18"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
  </g>
);

// SECTION 1B: FACE MASK (WHITE PATCH & BLUSH)
export const FaceMask: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* White Inner Face Mask */}
    <path
      d="M 160 125 C 188 125, 206 138, 206 156 C 206 174, 188 187, 160 187 C 132 187, 114 174, 114 156 C 114 138, 132 125, 160 125 Z"
      fill="#FFFFFF"
      stroke="#4A2E18"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    {/* Soft Rosy Blushing Cheeks */}
    <ellipse cx="130" cy="166" rx="7.5" ry="4.5" fill="#FDA4AF" opacity="0.8" />
    <ellipse cx="190" cy="166" rx="7.5" ry="4.5" fill="#FDA4AF" opacity="0.8" />
  </g>
);

// SECTION 1C: FACE ITEMS (EYES & MOUTH)
export const FaceFeatures: React.FC<{
  eyeState: EyeState;
  eyeOffsetX?: any;
  eyeOffsetY?: any;
}> = ({ eyeState }) => {
  // Render mouth based on expression
  const renderMouth = () => {
    switch (eyeState) {
      case 'happy':
      case 'wink_happy':
      case 'love':
      case 'star':
        return (
          <path
            d="M 152 167 Q 160 178 168 167 Z"
            fill="#E11D48"
            stroke="#4A2E18"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        );
      case 'surprised':
        return (
          <ellipse
            cx="160"
            cy="172"
            rx="4.5"
            ry="6"
            fill="#E11D48"
            stroke="#4A2E18"
            strokeWidth="2"
          />
        );
      case 'worried':
        return (
          <path
            d="M 154 172 Q 160 167 166 172"
            fill="none"
            stroke="#4A2E18"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        );
      case 'normal':
      default:
        return (
          <path
            d="M 153 168 Q 160 174 167 168"
            fill="none"
            stroke="#4A2E18"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        );
    }
  };

  // Render left and right eyes
  const renderEyes = () => {
    switch (eyeState) {
      case 'happy':
      case 'love':
        return (
          <>
            <path
              d="M 137 154 Q 144 146 151 154"
              fill="none"
              stroke="#3B1E08"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M 169 154 Q 176 146 183 154"
              fill="none"
              stroke="#3B1E08"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        );
      case 'wink_left':
        return (
          <>
            {/* Left closed wink */}
            <path
              d="M 137 154 Q 144 146 151 154"
              fill="none"
              stroke="#3B1E08"
              strokeWidth="3"
              strokeLinecap="round"
            />
            {/* Right open eye */}
            <circle cx="176" cy="153" r="4.2" fill="#3B1E08" />
            <circle cx="174.8" cy="151.6" r="1.4" fill="#FFFFFF" />
            {/* Eyelashes */}
            <path d="M 180 150 L 183 148" stroke="#3B1E08" strokeWidth="1.6" strokeLinecap="round" />
          </>
        );
      case 'wink_right':
      case 'wink_happy':
        return (
          <>
            {/* Left open eye */}
            <circle cx="144" cy="153" r="4.2" fill="#3B1E08" />
            <circle cx="142.8" cy="151.6" r="1.4" fill="#FFFFFF" />
            <path d="M 140 150 L 137 148" stroke="#3B1E08" strokeWidth="1.6" strokeLinecap="round" />
            {/* Right closed wink */}
            <path
              d="M 169 154 Q 176 146 183 154"
              fill="none"
              stroke="#3B1E08"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </>
        );
      case 'surprised':
        return (
          <>
            <circle cx="144" cy="152" r="5.5" fill="#3B1E08" />
            <circle cx="142.5" cy="150" r="2" fill="#FFFFFF" />
            <circle cx="176" cy="152" r="5.5" fill="#3B1E08" />
            <circle cx="174.5" cy="150" r="2" fill="#FFFFFF" />
          </>
        );
      case 'star':
        return (
          <>
            {/* Star left */}
            <path
              d="M 144 147 L 145.5 151 L 149.5 151.5 L 146.5 154 L 147.5 158 L 144 155.5 L 140.5 158 L 141.5 154 L 138.5 151.5 L 142.5 151 Z"
              fill="#F59E0B"
              stroke="#B45309"
              strokeWidth="1"
            />
            {/* Star right */}
            <path
              d="M 176 147 L 177.5 151 L 181.5 151.5 L 178.5 154 L 179.5 158 L 176 155.5 L 172.5 158 L 173.5 154 L 170.5 151.5 L 174.5 151 Z"
              fill="#F59E0B"
              stroke="#B45309"
              strokeWidth="1"
            />
          </>
        );
      case 'dizzy':
        return (
          <>
            <path
              d="M 141 153 A 3 3 0 0 1 147 153 A 2 2 0 0 1 143 153"
              fill="none"
              stroke="#3B1E08"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 173 153 A 3 3 0 0 1 179 153 A 2 2 0 0 1 175 153"
              fill="none"
              stroke="#3B1E08"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        );
      case 'sleeping':
        return (
          <>
            <line x1="138" y1="154" x2="150" y2="154" stroke="#3B1E08" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="170" y1="154" x2="182" y2="154" stroke="#3B1E08" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case 'look_left':
        return (
          <>
            <circle cx="140" cy="153" r="4.2" fill="#3B1E08" />
            <circle cx="138.8" cy="151.6" r="1.4" fill="#FFFFFF" />
            <circle cx="172" cy="153" r="4.2" fill="#3B1E08" />
            <circle cx="170.8" cy="151.6" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'look_right':
        return (
          <>
            <circle cx="148" cy="153" r="4.2" fill="#3B1E08" />
            <circle cx="146.8" cy="151.6" r="1.4" fill="#FFFFFF" />
            <circle cx="180" cy="153" r="4.2" fill="#3B1E08" />
            <circle cx="178.8" cy="151.6" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'look_up':
        return (
          <>
            <circle cx="144" cy="150" r="4.2" fill="#3B1E08" />
            <circle cx="142.8" cy="148.6" r="1.4" fill="#FFFFFF" />
            <circle cx="176" cy="150" r="4.2" fill="#3B1E08" />
            <circle cx="174.8" cy="148.6" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'look_down':
        return (
          <>
            <circle cx="144" cy="156" r="4.2" fill="#3B1E08" />
            <circle cx="142.8" cy="154.6" r="1.4" fill="#FFFFFF" />
            <circle cx="176" cy="156" r="4.2" fill="#3B1E08" />
            <circle cx="174.8" cy="154.6" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'normal':
      default:
        return (
          <>
            {/* Left standard eye dot with gloss */}
            <circle cx="144" cy="153" r="4.2" fill="#3B1E08" />
            <circle cx="142.6" cy="151.4" r="1.4" fill="#FFFFFF" />
            {/* Right standard eye dot with gloss */}
            <circle cx="176" cy="153" r="4.2" fill="#3B1E08" />
            <circle cx="174.6" cy="151.4" r="1.4" fill="#FFFFFF" />
          </>
        );
    }
  };

  return (
    <g>
      {renderEyes()}
      {renderMouth()}
    </g>
  );
};

// SECTION 1D: HEADWEAR (HAT BASE & HAT CROSS)
export const HatBase: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* Pale Cream/Ivory Curved Halo Veil Base */}
    <path
      d="M 94 142 C 90 78, 230 78, 226 142 C 206 102, 114 102, 94 142 Z"
      fill="url(#enen-cream-hat)"
      stroke="#4A2E18"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
  </g>
);

export const HatCross: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* Golden Christian Cross Centered on Hat */}
    <g filter="url(#enen-soft-shadow)">
      {/* Vertical Stem */}
      <rect
        x="155.5"
        y="62"
        width="9"
        height="32"
        rx="2"
        fill="#FBBF24"
        stroke="#92400E"
        strokeWidth="1.8"
      />
      {/* Horizontal Crossbar */}
      <rect
        x="147"
        y="70"
        width="26"
        height="9"
        rx="2"
        fill="#FBBF24"
        stroke="#92400E"
        strokeWidth="1.8"
      />
      {/* Golden Highlight */}
      <rect x="157" y="63" width="3" height="30" rx="1" fill="#FEF08A" opacity="0.6" />
      <rect x="148" y="71.5" width="24" height="3" rx="1" fill="#FEF08A" opacity="0.6" />
    </g>
  </g>
);

// SECTION 2A: MAIN TORSO (SKIN)
export const MainTorso: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* Pink Plump Pear-Shaped Body */}
    <path
      d="M 125 182 C 102 210, 84 252, 88 290 C 92 328, 122 334, 160 334 C 198 334, 228 328, 232 290 C 236 252, 218 210, 195 182 Z"
      fill="url(#enen-pink-skin-body)"
      stroke="#4A2E18"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
  </g>
);

// SECTION 2B: CENTRAL CHEST (HEART & "GRAT" TEXT)
export const CentralChest: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* Red Heart */}
    <path
      d="M 160 252 C 160 242, 138 236, 128 250 C 116 266, 138 288, 160 306 C 182 288, 204 266, 192 250 C 182 236, 160 242, 160 252 Z"
      fill="url(#enen-heart-red)"
      stroke="#4A2E18"
      strokeWidth="2.8"
      strokeLinejoin="round"
      filter="url(#enen-heart-glow)"
    />
    {/* Bold Stylized Typography "GRAT" */}
    <text
      x="160"
      y="273"
      textAnchor="middle"
      dominantBaseline="middle"
      fill="#FFFFFF"
      fontWeight="900"
      fontSize="12.5"
      fontFamily="'Comic Sans MS', 'Fredoka', 'Quicksand', -apple-system, sans-serif"
      letterSpacing="1.2"
      stroke="#7F1D1D"
      strokeWidth="0.8"
    >
      GRAT
    </text>
  </g>
);

// SECTION 2C(i): BREAD LOAF (3 SCORE SLITS)
export const BreadLoaf: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className} transform="rotate(-16 106 262)">
    {/* Baked Golden Loaf Base */}
    <path
      d="M 96 216 C 114 216, 128 238, 122 284 C 118 304, 96 306, 90 288 C 82 256, 84 216, 96 216 Z"
      fill="url(#enen-bread-gradient)"
      stroke="#4A2E18"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    {/* 3 Distinct Diagonal Slits (Score Marks) */}
    {/* Slit 1 */}
    <path d="M 94 238 Q 104 242 114 246" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M 94 238 Q 104 242 114 246" stroke="#92400E" strokeWidth="1.6" strokeLinecap="round" />
    {/* Slit 2 */}
    <path d="M 92 258 Q 102 262 112 266" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M 92 258 Q 102 262 112 266" stroke="#92400E" strokeWidth="1.6" strokeLinecap="round" />
    {/* Slit 3 */}
    <path d="M 90 278 Q 100 282 108 286" stroke="#FEF3C7" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M 90 278 Q 100 282 108 286" stroke="#92400E" strokeWidth="1.6" strokeLinecap="round" />
  </g>
);

// SECTION 2C(ii) & (iii): BIBLE BOOK & BOOK CROSS
export const BibleBook: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className} transform="rotate(14 214 262)">
    {/* Leather Book Cover */}
    <rect
      x="196"
      y="232"
      width="38"
      height="54"
      rx="4.5"
      fill="url(#enen-leather-book)"
      stroke="#4A2E18"
      strokeWidth="2.8"
    />
    {/* White/Cream Page Edges Rim */}
    <rect x="197" y="234" width="6" height="50" rx="1.5" fill="#FEF3C7" stroke="#4A2E18" strokeWidth="1" />
    {/* Golden Cross on Cover */}
    <g>
      <rect x="216" y="246" width="4.5" height="24" rx="1" fill="#FBBF24" stroke="#92400E" strokeWidth="1" />
      <rect x="210.5" y="252" width="15.5" height="4.5" rx="1" fill="#FBBF24" stroke="#92400E" strokeWidth="1" />
    </g>
  </g>
);

// SECTION 3A: ARMS (SKIN)
export const ArmsHolding: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* 3A(i) Right Arm (wrapping Bread) */}
    <path
      d="M 134 254 C 128 270, 106 276, 96 268 C 90 263, 93 255, 102 254 C 114 253, 126 246, 134 254 Z"
      fill="url(#enen-pink-skin-arm)"
      stroke="#4A2E18"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
    {/* 3A(ii) Left Arm (wrapping Bible) */}
    <path
      d="M 186 254 C 192 270, 214 276, 224 268 C 230 263, 227 255, 218 254 C 206 253, 194 246, 186 254 Z"
      fill="url(#enen-pink-skin-arm)"
      stroke="#4A2E18"
      strokeWidth="2.8"
      strokeLinejoin="round"
    />
  </g>
);

// SECTION 3B: WINGS (LEFT & RIGHT)
export const LeftWing: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* Left Angel Wing (viewer's left / character's right) */}
    <path
      d="M 108 230 C 85 240, 50 245, 30 220 C 16 198, 36 178, 56 182 C 72 186, 86 198, 96 188 C 106 178, 124 186, 120 206 Z"
      fill="url(#enen-wing-grad)"
      stroke="#4A2E18"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    {/* Feather lines */}
    <path d="M 52 195 Q 64 212 88 218" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    <path d="M 38 215 Q 52 228 76 232" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
  </g>
);

export const RightWing: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    {/* Right Angel Wing (viewer's right / character's left) */}
    <path
      d="M 212 230 C 235 240, 270 245, 290 220 C 304 198, 284 178, 264 182 C 248 186, 234 198, 224 188 C 214 178, 196 186, 200 206 Z"
      fill="url(#enen-wing-grad)"
      stroke="#4A2E18"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    {/* Feather lines */}
    <path d="M 268 195 Q 256 212 232 218" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    <path d="M 282 215 Q 268 228 244 232" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
  </g>
);

// SECTION 4: GROUND CONTACT SHADOW
export const ContactShadow: React.FC<{ className?: string }> = ({ className = '' }) => (
  <g className={className}>
    <ellipse cx="160" cy="336" rx="84" ry="14" fill="rgba(74, 46, 24, 0.16)" />
    <ellipse cx="160" cy="336" rx="56" ry="8" fill="rgba(74, 46, 24, 0.22)" />
  </g>
);

// SVG GRADIENTS & FILTERS DEFINITION
export const EnEnSvgDefs: React.FC = () => (
  <defs>
    {/* Pink Skin Gradients */}
    <linearGradient id="enen-pink-skin-head" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stopColor="#FED7AA" stopOpacity="0.4" />
      <stop offset="15%" stopColor="#FDBA74" stopOpacity="0.1" />
      <stop offset="50%" stopColor="#FCA5B9" />
      <stop offset="100%" stopColor="#FB7185" />
    </linearGradient>

    <linearGradient id="enen-pink-skin-body" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stopColor="#FECDD3" />
      <stop offset="40%" stopColor="#FCA5B9" />
      <stop offset="100%" stopColor="#F43F5E" />
    </linearGradient>

    <linearGradient id="enen-pink-skin-arm" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#FECDD3" />
      <stop offset="100%" stopColor="#FB7185" />
    </linearGradient>

    {/* Cream Hat Gradient */}
    <linearGradient id="enen-cream-hat" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stopColor="#FFFBEB" />
      <stop offset="100%" stopColor="#FDE68A" />
    </linearGradient>

    {/* Ruby Red Heart Gradient */}
    <linearGradient id="enen-heart-red" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#F43F5E" />
      <stop offset="50%" stopColor="#E11D48" />
      <stop offset="100%" stopColor="#BE123C" />
    </linearGradient>

    {/* Baked Bread Loaf Gradient */}
    <linearGradient id="enen-bread-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#FDE68A" />
      <stop offset="35%" stopColor="#F59E0B" />
      <stop offset="85%" stopColor="#D97706" />
      <stop offset="100%" stopColor="#92400E" />
    </linearGradient>

    {/* Leather Bible Gradient */}
    <linearGradient id="enen-leather-book" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#B45309" />
      <stop offset="100%" stopColor="#78350F" />
    </linearGradient>

    {/* Angel Wing Gradient */}
    <linearGradient id="enen-wing-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stopColor="#FFFFFF" />
      <stop offset="75%" stopColor="#F8FAFC" />
      <stop offset="100%" stopColor="#E2E8F0" />
    </linearGradient>

    {/* Soft Drop Shadow Filter */}
    <filter id="enen-soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#4A2E18" floodOpacity="0.25" />
    </filter>

    <filter id="enen-heart-glow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#E11D48" floodOpacity="0.35" />
    </filter>
  </defs>
);
`;

fs.writeFileSync(partsFile, partsContent, 'utf8');
console.log("EnEnVectorParts.tsx written successfully!");

// 2. Write upgraded SkeletalEnEn.tsx
const skeletalFile = 'C:\\Users\\Jerry\\.gemini\\antigravity\\scratch\\moodtracker\\src\\components\\Portals\\SkeletalEnEn.tsx';
const skeletalContent = `import React from 'react';
import { motion, useTransform, useSpring } from 'motion/react';
import {
  EnEnSvgDefs,
  ContactShadow,
  LeftWing,
  RightWing,
  MainTorso,
  HeadBase,
  HatBase,
  HatCross,
  FaceMask,
  FaceFeatures,
  BreadLoaf,
  BibleBook,
  ArmsHolding,
  CentralChest
} from './Live2D/EnEnVectorParts';

export type EyeState = 
  | 'normal' 
  | 'wink_left' 
  | 'wink_right' 
  | 'look_left' 
  | 'look_right' 
  | 'look_up' 
  | 'look_down'
  | 'happy' 
  | 'surprised'
  | 'dizzy'
  | 'love'
  | 'star'
  | 'thinking'
  | 'worried'
  | 'wink_happy'
  | 'sleeping';

export interface SkeletalEnEnProps {
  isWiggling: boolean;
  mascotX: any;
  mascotY: any;
  mouseX: any;
  mouseY: any;
  isHovered: boolean;
  eyeState: EyeState;
  width?: number | string;
  height?: number | string;
  className?: string;
}

const SkeletalEnEnComponent: React.FC<SkeletalEnEnProps> = ({
  isWiggling,
  mascotX,
  mascotY,
  mouseX,
  mouseY,
  isHovered,
  eyeState,
  width = '240px',
  height = '270px',
  className = 'mb-4'
}) => {
  // Smooth spring physics for 2.5D parallax cursor tracking
  const springConfig = { stiffness: 200, damping: 20 };
  const smoothMouseX = useSpring(mouseX || 0, springConfig);
  const smoothMouseY = useSpring(mouseY || 0, springConfig);

  // Parallax offsets
  const eyeOffsetX = useTransform(smoothMouseX, [-0.5, 0.5], [-4, 4]);
  const eyeOffsetY = useTransform(smoothMouseY, [-0.5, 0.5], [-3, 3]);

  // Head and Hat depth parallax
  const headX = useTransform(smoothMouseX, [-0.5, 0.5], [-3.5, 3.5]);
  const headY = useTransform(smoothMouseY, [-0.5, 0.5], [-2.5, 2.5]);
  const headRotate = useTransform(smoothMouseX, [-0.5, 0.5], [-3, 3]);

  // Halo floating parallax (slight independent float)
  const haloX = useTransform(smoothMouseX, [-0.5, 0.5], [-4.5, 4.5]);
  const haloY = useTransform(smoothMouseY, [-0.5, 0.5], [-4, 4]);

  // Torso parallax (shifts in cursor direction)
  const bodyX = useTransform(smoothMouseX, [-0.5, 0.5], [-2, 2]);
  const bodyY = useTransform(smoothMouseY, [-0.5, 0.5], [-1.5, 1.5]);
  const bodyRotate = useTransform(smoothMouseX, [-0.5, 0.5], [-1.8, 1.8]);

  // Wing depth parallax (counter-parallax creates strong 3D depth)
  const wingsX = useTransform(smoothMouseX, [-0.5, 0.5], [6, -6]);
  const wingsY = useTransform(smoothMouseY, [-0.5, 0.5], [4, -4]);

  return (
    <motion.div 
      className={\`relative select-none pointer-events-none transform-gpu will-change-transform \${className}\`}
      style={{
        width: typeof width === 'number' ? \`\${width}px\` : width,
        height: typeof height === 'number' ? \`\${height}px\` : height
      }}
      animate={isWiggling ? {
        scale: [1, 1.1, 0.94, 1.06, 1],
        y: [0, -16, 2, -6, 0],
        rotate: [0, -7, 6, -3, 0]
      } : isHovered ? {
        scale: 1.05,
        y: -8,
        rotate: [0, -1.5, 1.5, 0]
      } : {
        scale: 1,
        y: [0, -6, 0],
        rotate: [-1.2, 1.2, -1.2]
      }}
      transition={isWiggling ? {
        duration: 0.65,
        ease: "easeInOut"
      } : isHovered ? {
        duration: 1.2,
        repeat: Infinity,
        ease: "easeInOut"
      } : {
        duration: 3.2,
        repeat: Infinity,
        ease: "easeInOut"
      }}
    >
      <svg
        viewBox="0 0 320 360"
        className="w-full h-full overflow-visible pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* SVG Gradient & Filter Definitions */}
        <EnEnSvgDefs />

        {/* ========================================================= */}
        {/* SECTION 4: FULL CHARACTER LAYERING GUIDE (Z-ORDER 1 TO 14) */}
        {/* ========================================================= */}

        {/* LAYER 13 & 14: GROUND CONTACT SHADOW */}
        <motion.g
          animate={{
            scaleX: isWiggling ? [1, 0.78, 1.12, 0.88, 1] : isHovered ? [0.9, 0.96, 0.9] : [1, 0.92, 1],
            opacity: isWiggling ? [0.8, 0.45, 0.9, 0.6, 0.8] : isHovered ? 0.7 : [0.85, 0.65, 0.85]
          }}
          transition={{
            duration: isWiggling ? 0.65 : isHovered ? 1.2 : 3.2,
            repeat: isWiggling ? 0 : Infinity,
            ease: "easeInOut"
          }}
          style={{ transformOrigin: "160px 336px" }}
        >
          <ContactShadow />
        </motion.g>

        {/* LAYER 6: WINGS (SECTION 3B: BEHIND BODY) */}
        {/* 3B(i) Left Wing with Root Flap Rotation */}
        <motion.g
          style={{
            x: wingsX,
            y: wingsY,
            transformOrigin: "108px 225px"
          }}
          animate={isWiggling ? {
            rotate: [-18, 26, -20, 22, 0],
            scale: [1, 1.15, 0.92, 1.1, 1]
          } : isHovered ? {
            rotate: [-16, 22, -16],
            scale: [1, 1.08, 1]
          } : {
            rotate: [-6, 14, -6],
            scale: [1, 1.04, 1]
          }}
          transition={{
            duration: isWiggling ? 0.45 : isHovered ? 0.55 : 1.8,
            repeat: isWiggling ? 1 : Infinity,
            ease: "easeInOut"
          }}
        >
          <LeftWing />
        </motion.g>

        {/* 3B(ii) Right Wing with Root Flap Rotation */}
        <motion.g
          style={{
            x: wingsX,
            y: wingsY,
            transformOrigin: "212px 225px"
          }}
          animate={isWiggling ? {
            rotate: [18, -26, 20, -22, 0],
            scale: [1, 1.15, 0.92, 1.1, 1]
          } : isHovered ? {
            rotate: [16, -22, 16],
            scale: [1, 1.08, 1]
          } : {
            rotate: [6, -14, 6],
            scale: [1, 1.04, 1]
          }}
          transition={{
            duration: isWiggling ? 0.45 : isHovered ? 0.55 : 1.8,
            repeat: isWiggling ? 1 : Infinity,
            ease: "easeInOut"
          }}
        >
          <RightWing />
        </motion.g>

        {/* LAYER 7: MAIN TORSO (SECTION 2A: SKIN) WITH IDLE BREATHING */}
        <motion.g
          style={{
            x: bodyX,
            y: bodyY,
            rotate: bodyRotate,
            transformOrigin: "160px 290px"
          }}
          animate={{
            scaleY: [1, 1.02, 1],
            scaleX: [1, 0.99, 1]
          }}
          transition={{
            duration: 2.8,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <MainTorso />
        </motion.g>

        {/* LAYER 5: HEAD BASE (SECTION 1A: SKIN) */}
        <motion.g
          style={{
            x: headX,
            y: headY,
            rotate: headRotate,
            transformOrigin: "160px 180px"
          }}
          animate={{
            y: [0, -2.5, 0],
            rotate: [-0.6, 0.6, -0.6]
          }}
          transition={{
            duration: 3.2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <HeadBase />

          {/* LAYER 2: HAT BASE (SECTION 1D-i: HEADWEAR) */}
          <motion.g
            style={{
              x: haloX,
              y: haloY,
              transformOrigin: "160px 115px"
            }}
            animate={{
              y: [0, -3.5, 0],
              rotate: [-1, 1, -1]
            }}
            transition={{
              duration: 2.6,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          >
            <HatBase />
            {/* LAYER 1: HAT CROSS (SECTION 1D-ii: GOLDEN CROSS) */}
            <HatCross />
          </motion.g>

          {/* LAYER 4: FACE MASK (SECTION 1B: WHITE PATCH) */}
          <FaceMask />

          {/* LAYER 3: FACE ITEMS (SECTION 1C: EYES & MOUTH) WITH MOUSE OFFSET */}
          <motion.g
            style={{
              x: eyeOffsetX,
              y: eyeOffsetY,
              transformOrigin: "160px 156px"
            }}
          >
            <FaceFeatures
              eyeState={eyeState}
              eyeOffsetX={eyeOffsetX}
              eyeOffsetY={eyeOffsetY}
            />
          </motion.g>
        </motion.g>

        {/* LAYER 8 & 9 & 10: ITEMS IN HANDS (SECTION 2C) */}
        {/* 2C(i) Bread Loaf held in character's right hand */}
        <motion.g
          style={{
            x: bodyX,
            y: bodyY,
            transformOrigin: "106px 262px"
          }}
          animate={{
            rotate: [-2, 2, -2],
            y: [0, -2, 0]
          }}
          transition={{
            duration: 2.8,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <BreadLoaf />
        </motion.g>

        {/* 2C(ii) & (iii) Bible Book with Golden Cross held in left hand */}
        <motion.g
          style={{
            x: bodyX,
            y: bodyY,
            transformOrigin: "214px 262px"
          }}
          animate={{
            rotate: [2, -2, 2],
            y: [0, -2, 0]
          }}
          transition={{
            duration: 2.8,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <BibleBook />
        </motion.g>

        {/* LAYER 11: ARMS (SECTION 3A: SKIN WRAPPING ITEMS) */}
        <motion.g
          style={{
            x: bodyX,
            y: bodyY,
            transformOrigin: "160px 254px"
          }}
        >
          <ArmsHolding />
        </motion.g>

        {/* LAYER 11 & 12: CENTRAL CHEST HEART WITH "GRAT" TEXT (SECTION 2B) */}
        {/* Heart pulses with authentic loving heartbeat */}
        <motion.g
          style={{
            x: bodyX,
            y: bodyY,
            transformOrigin: "160px 272px"
          }}
          animate={{
            scale: [1, 1.07, 1, 1.05, 1],
            rotate: [-0.5, 0.5, -0.5]
          }}
          transition={{
            duration: 1.6,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        >
          <CentralChest />
        </motion.g>
      </svg>

      {/* CELEBRATION FLOATING PARTICLES (ON HOVER OR CLICK WIGGLE) */}
      {(isHovered || isWiggling) && (
        <>
          <motion.div
            className="absolute -top-4 -right-2 text-xl pointer-events-none transform-gpu"
            style={{ zIndex: 30 }}
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: [1, 1.3, 1], rotate: [0, 15, -10, 0], y: [-2, -8, -2] }}
            transition={{ duration: 1, repeat: Infinity }}
          >
            ✨
          </motion.div>
          <motion.div
            className="absolute -top-3 -left-2 text-lg pointer-events-none transform-gpu"
            style={{ zIndex: 30 }}
            initial={{ scale: 0, rotate: 20 }}
            animate={{ scale: [1, 1.2, 1], rotate: [0, -15, 10, 0], y: [-1, -6, -1] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
          >
            🍞
          </motion.div>
          <motion.div
            className="absolute top-1/2 -right-4 text-base pointer-events-none transform-gpu"
            style={{ zIndex: 30 }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0.8, 1.2, 0.8], opacity: [0.6, 1, 0.6], y: [-4, -12, -4] }}
            transition={{ duration: 1.4, repeat: Infinity, delay: 0.4 }}
          >
            ❤️
          </motion.div>
        </>
      )}
    </motion.div>
  );
};

export const SkeletalEnEn = React.memo(SkeletalEnEnComponent);
`;

fs.writeFileSync(skeletalFile, skeletalContent, 'utf8');
console.log("SkeletalEnEn.tsx updated successfully!");
