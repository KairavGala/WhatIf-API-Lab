import fs from 'node:fs';
import path from 'node:path';

export function buildIconSvg({
  size = 512,
  includeBackground = true,
  bgRadius = 112,
} = {}) {
  const bg = includeBackground
    ? `
  <!-- Squircle Base for High Contrast on both Light and Dark Browser Bars -->
  <rect width="512" height="512" rx="${bgRadius}" fill="url(#whatif-bg)" />
  <rect width="510" height="510" x="1" y="1" rx="${bgRadius - 1}" fill="none" stroke="url(#whatif-border)" stroke-width="2.5" opacity="0.65" />
  <rect width="506" height="506" x="3" y="3" rx="${bgRadius - 3}" fill="none" stroke="url(#whatif-inner-glow)" stroke-width="2" opacity="0.4" />
`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}">
  <defs>
    <!-- Background Gradients -->
    <linearGradient id="whatif-bg" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="45%" stop-color="#0B0F19" />
      <stop offset="100%" stop-color="#04060A" />
    </linearGradient>

    <linearGradient id="whatif-border" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.6" />
      <stop offset="45%" stop-color="#818CF8" stop-opacity="0.3" />
      <stop offset="100%" stop-color="#1E293B" stop-opacity="0.7" />
    </linearGradient>

    <linearGradient id="whatif-inner-glow" x1="256" y1="0" x2="256" y2="512" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.3" />
      <stop offset="60%" stop-color="#6366F1" stop-opacity="0.05" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </linearGradient>

    <!-- Ambient Glow behind the Network Core -->
    <radialGradient id="whatif-ambient" cx="256" cy="245" r="230" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.28" />
      <stop offset="35%" stop-color="#3B82F6" stop-opacity="0.18" />
      <stop offset="65%" stop-color="#6366F1" stop-opacity="0.08" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>

    <!-- Catalyst Origin Radiant Glow -->
    <radialGradient id="catalyst-glow" cx="256" cy="236" r="64" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.9" />
      <stop offset="35%" stop-color="#0284C7" stop-opacity="0.4" />
      <stop offset="70%" stop-color="#0284C7" stop-opacity="0.1" />
      <stop offset="100%" stop-color="#0284C7" stop-opacity="0" />
    </radialGradient>

    <!-- Edge Gradients (Propagating from center outward) -->
    <!-- Center (256,236) to Left Valley (176,376) -->
    <linearGradient id="edge-center-left" x1="256" y1="236" x2="176" y2="376" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#3B82F6" />
    </linearGradient>

    <!-- Left Valley (176,376) to Left Peak (96,136) -->
    <linearGradient id="edge-left-up" x1="176" y1="376" x2="96" y2="136" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="100%" stop-color="#818CF8" />
    </linearGradient>

    <!-- Center (256,236) to Right Valley (336,376) -->
    <linearGradient id="edge-center-right" x1="256" y1="236" x2="336" y2="376" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#6366F1" />
    </linearGradient>

    <!-- Right Valley (336,376) to Right Peak (416,136) -->
    <linearGradient id="edge-right-up" x1="336" y1="376" x2="416" y2="136" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#6366F1" />
      <stop offset="100%" stop-color="#A855F7" />
    </linearGradient>

    <!-- Cross Circuit Interconnect -->
    <linearGradient id="edge-cross" x1="176" y1="376" x2="336" y2="376" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#3B82F6" />
      <stop offset="50%" stop-color="#38BDF8" />
      <stop offset="100%" stop-color="#6366F1" />
    </linearGradient>

    <!-- Ripple Wavefront Gradients -->
    <linearGradient id="ripple-grad-1" x1="160" y1="236" x2="352" y2="236" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.15" />
      <stop offset="50%" stop-color="#38BDF8" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#6366F1" stop-opacity="0.15" />
    </linearGradient>

    <linearGradient id="ripple-grad-2" x1="90" y1="236" x2="422" y2="236" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#818CF8" stop-opacity="0.08" />
      <stop offset="50%" stop-color="#38BDF8" stop-opacity="0.3" />
      <stop offset="100%" stop-color="#A855F7" stop-opacity="0.08" />
    </linearGradient>

    <!-- Filter for Node Pulse Glow -->
    <filter id="glow-filter" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="6" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
  </defs>

  ${bg}

  <!-- Ambient Light Dome behind Graph -->
  <circle cx="256" cy="245" r="220" fill="url(#whatif-ambient)" />

  <!-- Ripple Propagation Wavefronts (Cause & Effect Expanding Waves) -->
  <!-- Inner Ripple Wavefront -->
  <circle cx="256" cy="236" r="92" fill="none" stroke="url(#ripple-grad-1)" stroke-width="3" stroke-dasharray="16 10" opacity="0.65" />
  <!-- Outer Ripple Wavefront -->
  <circle cx="256" cy="236" r="164" fill="none" stroke="url(#ripple-grad-2)" stroke-width="2.5" stroke-dasharray="24 14" opacity="0.4" />

  <!-- Interconnected System Cross-Coupling Bridge -->
  <path d="M 176 376 Q 256 406 336 376" fill="none" stroke="url(#edge-cross)" stroke-width="7" stroke-dasharray="12 10" opacity="0.55" stroke-linecap="round" />

  <!-- Primary Graph Edges forming the "W" Dependency Engine -->
  <!-- Left Wing Down: Center (256,236) -> Left Valley (176,376) -->
  <line x1="256" y1="236" x2="176" y2="376" stroke="url(#edge-center-left)" stroke-width="22" stroke-linecap="round" />
  <!-- Left Wing Up: Left Valley (176,376) -> Left Peak (96,136) -->
  <line x1="176" y1="376" x2="96" y2="136" stroke="url(#edge-left-up)" stroke-width="22" stroke-linecap="round" />

  <!-- Right Wing Down: Center (256,236) -> Right Valley (336,376) -->
  <line x1="256" y1="236" x2="336" y2="376" stroke="url(#edge-center-right)" stroke-width="22" stroke-linecap="round" />
  <!-- Right Wing Up: Right Valley (336,376) -> Right Peak (416,136) -->
  <line x1="336" y1="376" x2="416" y2="136" stroke="url(#edge-right-up)" stroke-width="22" stroke-linecap="round" />

  <!-- Luminous Inner Core Paths (Refined High-Tech Core) -->
  <line x1="256" y1="236" x2="176" y2="376" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.45" />
  <line x1="176" y1="376" x2="96" y2="136" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.3" />
  <line x1="256" y1="236" x2="336" y2="376" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.45" />
  <line x1="336" y1="376" x2="416" y2="136" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.3" />

  <!-- ================= GRAPH NODES ================= -->
  <!-- 1. Left Output Node (96, 136) -->
  <circle cx="96" cy="136" r="30" fill="#0B0F19" stroke="#818CF8" stroke-width="7" />
  <circle cx="96" cy="136" r="16" fill="#818CF8" />
  <circle cx="96" cy="136" r="7" fill="#EEF2FF" />

  <!-- 2. Right Output Node (416, 136) -->
  <circle cx="416" cy="136" r="30" fill="#0B0F19" stroke="#A855F7" stroke-width="7" />
  <circle cx="416" cy="136" r="16" fill="#A855F7" />
  <circle cx="416" cy="136" r="7" fill="#FAF5FF" />

  <!-- 3. Left Valley Intermediate Node (176, 376) -->
  <circle cx="176" cy="376" r="32" fill="#0B0F19" stroke="#3B82F6" stroke-width="8" />
  <circle cx="176" cy="376" r="18" fill="#3B82F6" />
  <circle cx="176" cy="376" r="8" fill="#EFF6FF" />

  <!-- 4. Right Valley Intermediate Node (336, 376) -->
  <circle cx="336" cy="376" r="32" fill="#0B0F19" stroke="#6366F1" stroke-width="8" />
  <circle cx="336" cy="376" r="18" fill="#6366F1" />
  <circle cx="336" cy="376" r="8" fill="#EEF2FF" />

  <!-- 5. THE CATALYST NUCLEUS (Center: 256, 236) - "Change One Thing" -->
  <!-- Ambient Origin Glow Halo -->
  <circle cx="256" cy="236" r="64" fill="url(#catalyst-glow)" />
  <circle cx="256" cy="236" r="42" fill="#04060A" stroke="#38BDF8" stroke-width="9" filter="url(#glow-filter)" />
  <circle cx="256" cy="236" r="26" fill="#38BDF8" />
  <circle cx="256" cy="236" r="13" fill="#FFFFFF" />
</svg>`;
}

const svg = buildIconSvg({ size: 512, includeBackground: true });

// Also generate preview HTML
const previewHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>WhatIf Brand Symbol & Favicon Preview</title>
  <style>
    body {
      margin: 0;
      padding: 40px;
      background: #06090e;
      color: #e2e8f0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    h1 {
      font-size: 28px;
      font-weight: 700;
      margin-bottom: 8px;
      background: linear-gradient(135deg, #38bdf8, #818cf8);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .subtitle {
      font-size: 15px;
      color: #94a3b8;
      margin-bottom: 32px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 24px;
      margin-bottom: 40px;
    }
    .card {
      background: #0e1422;
      border: 1px solid #1e293b;
      border-radius: 12px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .card-title {
      font-size: 14px;
      font-weight: 600;
      color: #94a3b8;
      margin-bottom: 16px;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .preview-box {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      border-radius: 8px;
      width: 100%;
      box-sizing: border-box;
    }
    .dark-bg { background: #0b0f19; }
    .light-bg { background: #f8fafc; border: 1px solid #cbd5e1; }
    .chrome-dark { background: #202124; border-bottom: 2px solid #38bdf8; }
    .chrome-light { background: #dee1e6; border-bottom: 2px solid #38bdf8; }
    
    .tab-sim {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 14px;
      border-radius: 8px 8px 0 0;
      font-size: 12px;
      font-weight: 500;
    }
    .tab-dark { background: #292a2d; color: #e8eaed; }
    .tab-light { background: #ffffff; color: #202124; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }

    .scale-row {
      display: flex;
      align-items: flex-end;
      gap: 20px;
      margin-top: 10px;
    }
    .scale-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      font-size: 11px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <h1>WhatIf &mdash; Brand Symbol &amp; Favicon</h1>
  <p class="subtitle">"Change one thing. See what happens to everything else."</p>

  <div class="grid">
    <!-- Hero 512x512 -->
    <div class="card" style="grid-column: span 2;">
      <span class="card-title">Brand Mark Master (512&times;512)</span>
      <div class="preview-box dark-bg">
        ${buildIconSvg({ size: 256, includeBackground: true })}
      </div>
    </div>

    <!-- Scaled Icons -->
    <div class="card">
      <span class="card-title">Multi-Resolution Scaling (180, 64, 32, 16)</span>
      <div class="preview-box dark-bg">
        <div class="scale-row">
          <div class="scale-item">
            ${buildIconSvg({ size: 90, includeBackground: true })}
            <span>180px (iOS)</span>
          </div>
          <div class="scale-item">
            ${buildIconSvg({ size: 64, includeBackground: true })}
            <span>64px</span>
          </div>
          <div class="scale-item">
            ${buildIconSvg({ size: 32, includeBackground: true })}
            <span>32px</span>
          </div>
          <div class="scale-item">
            ${buildIconSvg({ size: 16, includeBackground: true })}
            <span>16px (Tab)</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Browser Tab Dark -->
    <div class="card">
      <span class="card-title">Dark Browser Tab Simulation</span>
      <div class="preview-box chrome-dark">
        <div class="tab-sim tab-dark">
          ${buildIconSvg({ size: 16, includeBackground: true })}
          <span>WhatIf &mdash; System Simulation Platform</span>
          <span style="margin-left: 8px; opacity: 0.6; font-size: 10px;">&times;</span>
        </div>
      </div>
    </div>

    <!-- Browser Tab Light -->
    <div class="card">
      <span class="card-title">Light Browser Tab Simulation</span>
      <div class="preview-box chrome-light">
        <div class="tab-sim tab-light">
          ${buildIconSvg({ size: 16, includeBackground: true })}
          <span>WhatIf &mdash; System Simulation Platform</span>
          <span style="margin-left: 8px; opacity: 0.6; font-size: 10px;">&times;</span>
        </div>
      </div>
    </div>

    <!-- Light Theme Background Test -->
    <div class="card">
      <span class="card-title">Pure Light Background Contrast</span>
      <div class="preview-box light-bg">
        <div class="scale-row">
          <div class="scale-item" style="color: #475569;">
            ${buildIconSvg({ size: 64, includeBackground: true })}
            <span>64px</span>
          </div>
          <div class="scale-item" style="color: #475569;">
            ${buildIconSvg({ size: 32, includeBackground: true })}
            <span>32px</span>
          </div>
          <div class="scale-item" style="color: #475569;">
            ${buildIconSvg({ size: 16, includeBackground: true })}
            <span>16px</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync(path.join(process.cwd(), 'scripts', 'preview.html'), previewHtml, 'utf8');
console.log('preview.html generated successfully');
