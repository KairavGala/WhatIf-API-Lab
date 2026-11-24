import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const publicDir = path.join(projectRoot, 'public');

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

export function getWhatIfSvgString() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <defs>
    <!-- Background Gradient (Deep Navy Obsidian) -->
    <linearGradient id="whatif-bg" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0E1526" />
      <stop offset="50%" stop-color="#090D18" />
      <stop offset="100%" stop-color="#04060A" />
    </linearGradient>

    <!-- Edge Rim Gradient -->
    <linearGradient id="whatif-border" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.85" />
      <stop offset="30%" stop-color="#818CF8" stop-opacity="0.5" />
      <stop offset="70%" stop-color="#6366F1" stop-opacity="0.3" />
      <stop offset="100%" stop-color="#1E293B" stop-opacity="0.85" />
    </linearGradient>

    <!-- Subtle Inner Border Highlight -->
    <linearGradient id="whatif-inner-glow" x1="256" y1="0" x2="256" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.4" />
      <stop offset="50%" stop-color="#6366F1" stop-opacity="0.08" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </linearGradient>

    <!-- Center Ambient Glow Dome -->
    <radialGradient id="whatif-ambient" cx="256" cy="240" r="230" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.32" />
      <stop offset="35%" stop-color="#3B82F6" stop-opacity="0.22" />
      <stop offset="65%" stop-color="#6366F1" stop-opacity="0.1" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>

    <!-- Catalyst Origin Radiant Glow -->
    <radialGradient id="catalyst-glow" cx="256" cy="230" r="76" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="1" />
      <stop offset="32%" stop-color="#0284C7" stop-opacity="0.55" />
      <stop offset="65%" stop-color="#0284C7" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#0284C7" stop-opacity="0" />
    </radialGradient>

    <!-- Primary Propagation Vector Gradients -->
    <!-- Center (256,230) to Left Valley (168,368) -->
    <linearGradient id="edge-center-left" x1="256" y1="230" x2="168" y2="368" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#3B82F6" />
    </linearGradient>

    <!-- Left Valley (168,368) to Left Peak (84,148) -->
    <linearGradient id="edge-left-up" x1="168" y1="368" x2="84" y2="148" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#818CF8" />
    </linearGradient>

    <!-- Center (256,230) to Right Valley (344,368) -->
    <linearGradient id="edge-center-right" x1="256" y1="230" x2="344" y2="368" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#6366F1" />
    </linearGradient>

    <!-- Right Valley (344,368) to Right Peak (428,148) -->
    <linearGradient id="edge-right-up" x1="344" y1="368" x2="428" y2="148" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6366F1" />
      <stop offset="100%" stop-color="#A855F7" />
    </linearGradient>

    <!-- Direct Tension Coupling Rays (Catalyst -> Upper Outcomes) -->
    <linearGradient id="ray-left" x1="256" y1="230" x2="84" y2="148" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#818CF8" stop-opacity="0.12" />
    </linearGradient>

    <linearGradient id="ray-right" x1="256" y1="230" x2="428" y2="148" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#A855F7" stop-opacity="0.12" />
    </linearGradient>

    <!-- Ripple Wavefront Gradients -->
    <radialGradient id="ripple-wave-1" cx="256" cy="230" r="100" gradientUnits="userSpaceOnUse">
      <stop offset="85%" stop-color="#38BDF8" stop-opacity="0" />
      <stop offset="95%" stop-color="#38BDF8" stop-opacity="0.65" />
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0" />
    </radialGradient>

    <radialGradient id="ripple-wave-2" cx="256" cy="230" r="175" gradientUnits="userSpaceOnUse">
      <stop offset="88%" stop-color="#818CF8" stop-opacity="0" />
      <stop offset="96%" stop-color="#6366F1" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#6366F1" stop-opacity="0" />
    </radialGradient>

    <!-- Filter for Luminous Core Glow -->
    <filter id="core-glow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="8" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  <!-- Squircle Base for Universal High-Contrast on All Browser Tab Themes -->
  <rect width="512" height="512" rx="112" fill="url(#whatif-bg)" />
  <rect width="510" height="510" x="1" y="1" rx="111" fill="none" stroke="url(#whatif-border)" stroke-width="2.5" opacity="0.75" />
  <rect width="506" height="506" x="3" y="3" rx="109" fill="none" stroke="url(#whatif-inner-glow)" stroke-width="2" opacity="0.4" />

  <!-- Ambient Light Dome -->
  <circle cx="256" cy="240" r="225" fill="url(#whatif-ambient)" />

  <!-- Ripple Propagation Wavefronts (Radial Shockwaves from the Catalyst) -->
  <!-- Wavefront 1 (Inner Concentric Pulse) -->
  <circle cx="256" cy="230" r="96" fill="url(#ripple-wave-1)" stroke="#38BDF8" stroke-width="2.5" stroke-dasharray="14 10" opacity="0.65" />
  <!-- Wavefront 2 (Outer Concentric Wavefront) -->
  <circle cx="256" cy="230" r="170" fill="url(#ripple-wave-2)" stroke="#818CF8" stroke-width="2" stroke-dasharray="22 14" opacity="0.4" />

  <!-- Direct Propagation Tension Rays (Catalyst -> Upper Outcomes) -->
  <line x1="256" y1="230" x2="84" y2="148" stroke="url(#ray-left)" stroke-width="3" stroke-dasharray="8 8" opacity="0.5" />
  <line x1="256" y1="230" x2="428" y2="148" stroke="url(#ray-right)" stroke-width="3" stroke-dasharray="8 8" opacity="0.5" />

  <!-- Primary Graph Edges forming the "W" Dependency Graph -->
  <!-- Left Wing Down: Center (256,230) -> Left Valley (168,368) -->
  <line x1="256" y1="230" x2="168" y2="368" stroke="url(#edge-center-left)" stroke-width="24" stroke-linecap="round" />
  <!-- Left Wing Up: Left Valley (168,368) -> Left Peak (84,148) -->
  <line x1="168" y1="368" x2="84" y2="148" stroke="url(#edge-left-up)" stroke-width="24" stroke-linecap="round" />

  <!-- Right Wing Down: Center (256,230) -> Right Valley (344,368) -->
  <line x1="256" y1="230" x2="344" y2="368" stroke="url(#edge-center-right)" stroke-width="24" stroke-linecap="round" />
  <!-- Right Wing Up: Right Valley (344,368) -> Right Peak (428,148) -->
  <line x1="344" y1="368" x2="428" y2="148" stroke="url(#edge-right-up)" stroke-width="24" stroke-linecap="round" />

  <!-- Luminous High-Tech Core Paths -->
  <line x1="256" y1="230" x2="168" y2="368" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.45" />
  <line x1="168" y1="368" x2="84" y2="148" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.3" />
  <line x1="256" y1="230" x2="344" y2="368" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.45" />
  <line x1="344" y1="368" x2="428" y2="148" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.3" />

  <!-- ================= GRAPH NODES ================= -->
  <!-- 1. Left Output KPI Node (84, 148) -->
  <circle cx="84" cy="148" r="32" fill="#090D18" stroke="#818CF8" stroke-width="8" />
  <circle cx="84" cy="148" r="17" fill="#818CF8" />
  <circle cx="84" cy="148" r="7" fill="#EEF2FF" />

  <!-- 2. Right Output KPI Node (428, 148) -->
  <circle cx="428" cy="148" r="32" fill="#090D18" stroke="#A855F7" stroke-width="8" />
  <circle cx="428" cy="148" r="17" fill="#A855F7" />
  <circle cx="428" cy="148" r="7" fill="#FAF5FF" />

  <!-- 3. Left Valley Intermediate Constraint Node (168, 368) -->
  <circle cx="168" cy="368" r="34" fill="#090D18" stroke="#3B82F6" stroke-width="9" />
  <circle cx="168" cy="368" r="19" fill="#3B82F6" />
  <circle cx="168" cy="368" r="8" fill="#EFF6FF" />

  <!-- 4. Right Valley Intermediate Constraint Node (344, 368) -->
  <circle cx="344" cy="368" r="34" fill="#090D18" stroke="#6366F1" stroke-width="9" />
  <circle cx="344" cy="368" r="19" fill="#6366F1" />
  <circle cx="344" cy="368" r="8" fill="#EEF2FF" />

  <!-- 5. THE CENTRAL CATALYST NUCLEUS (Center: 256, 230) - "Change One Thing" -->
  <!-- Radiant Energy Aura -->
  <circle cx="256" cy="230" r="72" fill="url(#catalyst-glow)" />
  <circle cx="256" cy="230" r="46" fill="#030508" stroke="#38BDF8" stroke-width="10" filter="url(#core-glow)" />
  <circle cx="256" cy="230" r="28" fill="#38BDF8" />
  <circle cx="256" cy="230" r="14" fill="#FFFFFF" />
</svg>`;
}

// 1. Write public/favicon.svg
const svgContent = getWhatIfSvgString();
fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgContent, 'utf8');
console.log('✓ Wrote public/favicon.svg');

// 2. Write public/site.webmanifest
const manifest = {
  name: 'WhatIf — System Simulation Platform',
  short_name: 'WhatIf',
  description: 'Deterministic multi-domain simulation and scenario analysis platform',
  start_url: '/',
  display: 'standalone',
  background_color: '#090D18',
  theme_color: '#090D18',
  icons: [
    {
      src: '/icon-192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any maskable',
    },
    {
      src: '/icon-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any maskable',
    },
    {
      src: '/favicon.svg',
      sizes: 'any',
      type: 'image/svg+xml',
    },
  ],
};
fs.writeFileSync(
  path.join(publicDir, 'site.webmanifest'),
  JSON.stringify(manifest, null, 2),
  'utf8'
);
console.log('✓ Wrote public/site.webmanifest');
