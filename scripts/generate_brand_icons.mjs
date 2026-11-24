import fs from 'node:fs';
import path from 'node:path';

// Generate WhatIf Brand SVG Mark
export function generateWhatIfSvg({
  size = 512,
  includeBackground = true,
  bgRadius = 112,
} = {}) {
  const bg = includeBackground
    ? `
  <!-- Squircle Dark Canvas -->
  <rect width="512" height="512" rx="${bgRadius}" fill="url(#whatif-bg)" />
  <rect width="510" height="510" x="1" y="1" rx="${bgRadius - 1}" fill="none" stroke="url(#whatif-border)" stroke-width="2" opacity="0.6" />
  <rect width="508" height="508" x="2" y="2" rx="${bgRadius - 2}" fill="none" stroke="url(#whatif-inner-glow)" stroke-width="1.5" opacity="0.4" />
`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}">
  <defs>
    <!-- Background Gradients -->
    <linearGradient id="whatif-bg" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="50%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#05070D" />
    </linearGradient>

    <linearGradient id="whatif-border" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.4" />
      <stop offset="40%" stop-color="#6366F1" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#1E293B" stop-opacity="0.6" />
    </linearGradient>

    <linearGradient id="whatif-inner-glow" x1="256" y1="0" x2="256" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.2" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </linearGradient>

    <!-- Radial Ambient Glow behind the Network -->
    <radialGradient id="whatif-ambient" cx="256" cy="240" r="220" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.2" />
      <stop offset="45%" stop-color="#6366F1" stop-opacity="0.1" />
      <stop offset="80%" stop-color="#8B5CF6" stop-opacity="0.04" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>

    <!-- Catalyst Origin Glow -->
    <radialGradient id="catalyst-glow" cx="256" cy="230" r="50" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.8" />
      <stop offset="40%" stop-color="#0284C7" stop-opacity="0.3" />
      <stop offset="100%" stop-color="#0284C7" stop-opacity="0" />
    </radialGradient>

    <!-- Edge Gradients (Propagating from center outward) -->
    <!-- Center to Left Valley -->
    <linearGradient id="edge-center-left" x1="256" y1="230" x2="186" y2="360" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#3B82F6" />
    </linearGradient>

    <!-- Left Valley to Left Peak -->
    <linearGradient id="edge-left-up" x1="186" y1="360" x2="116" y2="146" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#818CF8" />
    </linearGradient>

    <!-- Center to Right Valley -->
    <linearGradient id="edge-center-right" x1="256" y1="230" x2="326" y2="360" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#6366F1" />
    </linearGradient>

    <!-- Right Valley to Right Peak -->
    <linearGradient id="edge-right-up" x1="326" y1="360" x2="396" y2="146" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6366F1" />
      <stop offset="100%" stop-color="#A855F7" />
    </linearGradient>

    <!-- Cross Circuit Edge -->
    <linearGradient id="edge-cross" x1="186" y1="360" x2="326" y2="360" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="50%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#6366F1" />
    </linearGradient>

    <!-- Ripple Wave Gradients -->
    <linearGradient id="ripple-grad-1" x1="170" y1="230" x2="342" y2="230" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.1" />
      <stop offset="50%" stop-color="#38BDF8" stop-opacity="0.4" />
      <stop offset="100%" stop-color="#6366F1" stop-opacity="0.1" />
    </linearGradient>

    <linearGradient id="ripple-grad-2" x1="120" y1="230" x2="392" y2="230" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#818CF8" stop-opacity="0.05" />
      <stop offset="50%" stop-color="#38BDF8" stop-opacity="0.25" />
      <stop offset="100%" stop-color="#A855F7" stop-opacity="0.05" />
    </linearGradient>

    <!-- Drop Shadow Filter for Nodes -->
    <filter id="node-glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  ${bg}

  <!-- Ambient Light Dome -->
  <circle cx="256" cy="240" r="210" fill="url(#whatif-ambient)" />

  <!-- Ripple Propagation Wavefronts (Cause & Effect Radii from Catalyst Node) -->
  <!-- Wavefront 1 (Inner Pulse) -->
  <circle cx="256" cy="230" r="82" fill="none" stroke="url(#ripple-grad-1)" stroke-width="2.5" stroke-dasharray="14 8" opacity="0.6" />
  <!-- Wavefront 2 (Outer Propagation Front) -->
  <circle cx="256" cy="230" r="148" fill="none" stroke="url(#ripple-grad-2)" stroke-width="2" stroke-dasharray="20 12" opacity="0.35" />

  <!-- Cross-Coupling Interconnect (The Interconnected System) -->
  <path d="M 186 360 Q 256 385 326 360" fill="none" stroke="url(#edge-cross)" stroke-width="6" stroke-dasharray="10 8" opacity="0.5" stroke-linecap="round" />

  <!-- Primary Graph Edges forming the "W" Propagation Trajectory -->
  <!-- Left Wing Down: Center (256,230) -> Left Valley (186,360) -->
  <line x1="256" y1="230" x2="186" y2="360" stroke="url(#edge-center-left)" stroke-width="16" stroke-linecap="round" />
  <!-- Left Wing Up: Left Valley (186,360) -> Left Output (116,146) -->
  <line x1="186" y1="360" x2="116" y2="146" stroke="url(#edge-left-up)" stroke-width="16" stroke-linecap="round" />

  <!-- Right Wing Down: Center (256,230) -> Right Valley (326,360) -->
  <line x1="256" y1="230" x2="326" y2="360" stroke="url(#edge-center-right)" stroke-width="16" stroke-linecap="round" />
  <!-- Right Wing Up: Right Valley (326,360) -> Right Output (396,146) -->
  <line x1="326" y1="360" x2="396" y2="146" stroke="url(#edge-right-up)" stroke-width="16" stroke-linecap="round" />

  <!-- Secondary Glow Overlay on Central Wings -->
  <line x1="256" y1="230" x2="186" y2="360" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.4" />
  <line x1="256" y1="230" x2="326" y2="360" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.4" />

  <!-- ================= NODES ================= -->
  <!-- 1. Left Output Node (116, 146) -->
  <circle cx="116" cy="146" r="26" fill="#0B0F19" stroke="#818CF8" stroke-width="6" />
  <circle cx="116" cy="146" r="14" fill="#818CF8" />
  <circle cx="116" cy="146" r="6" fill="#EEF2FF" />

  <!-- 2. Right Output Node (396, 146) -->
  <circle cx="396" cy="146" r="26" fill="#0B0F19" stroke="#A855F7" stroke-width="6" />
  <circle cx="396" cy="146" r="14" fill="#A855F7" />
  <circle cx="396" cy="146" r="6" fill="#FAF5FF" />

  <!-- 3. Left Valley Node (186, 360) -->
  <circle cx="186" cy="360" r="28" fill="#0B0F19" stroke="#3B82F6" stroke-width="7" />
  <circle cx="186" cy="360" r="15" fill="#3B82F6" />
  <circle cx="186" cy="360" r="7" fill="#EFF6FF" />

  <!-- 4. Right Valley Node (326, 360) -->
  <circle cx="326" cy="360" r="28" fill="#0B0F19" stroke="#6366F1" stroke-width="7" />
  <circle cx="326" cy="360" r="15" fill="#6366F1" />
  <circle cx="326" cy="360" r="7" fill="#EEF2FF" />

  <!-- 5. THE CATALYST NODE (Center: 256, 230) - "Change One Thing" -->
  <!-- Outward Catalyst Pulse Halo -->
  <circle cx="256" cy="230" r="54" fill="url(#catalyst-glow)" />
  <circle cx="256" cy="230" r="36" fill="#06080F" stroke="#38BDF8" stroke-width="8" filter="url(#node-glow)" />
  <circle cx="256" cy="230" r="22" fill="#38BDF8" />
  <circle cx="256" cy="230" r="11" fill="#FFFFFF" />
</svg>`;
}

// Generate files for inspection
const svgContent = generateWhatIfSvg({ size: 512, includeBackground: true });
fs.writeFileSync(path.join(process.cwd(), 'scripts', 'test_symbol.svg'), svgContent, 'utf8');
console.log('Generated test_symbol.svg successfully');
