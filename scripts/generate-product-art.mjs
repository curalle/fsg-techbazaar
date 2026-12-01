// Generates the illustrated product images used by the demo seed (public/products/*.svg).
// Run: node scripts/generate-product-art.mjs
import { mkdirSync, writeFileSync } from "node:fs";

const out = new URL("../public/products/", import.meta.url);
mkdirSync(out, { recursive: true });

const themes = [
  ["#e0e7ff", "#c7d2fe", "#1e293b", "#6366f1"],
  ["#fee2e2", "#fecaca", "#111827", "#ef4444"],
  ["#dcfce7", "#bbf7d0", "#0f172a", "#10b981"],
  ["#fef3c7", "#fde68a", "#1f2937", "#f59e0b"],
  ["#e0f2fe", "#bae6fd", "#0f172a", "#0ea5e9"],
  ["#f3e8ff", "#e9d5ff", "#18181b", "#a855f7"],
  ["#f1f5f9", "#e2e8f0", "#334155", "#64748b"],
  ["#ffe4e6", "#fecdd3", "#4c0519", "#f43f5e"],
];

const devices = {
  phone: (b, a) => `
    <rect x="300" y="140" width="200" height="420" rx="34" fill="${b}"/>
    <rect x="312" y="152" width="176" height="396" rx="26" fill="url(#scr)"/>
    <rect x="370" y="164" width="60" height="14" rx="7" fill="${b}"/>
    <circle cx="460" cy="210" r="18" fill="${a}" opacity=".35"/>
    <rect x="336" y="430" width="128" height="10" rx="5" fill="#fff" opacity=".7"/>
    <rect x="336" y="452" width="90" height="8" rx="4" fill="#fff" opacity=".45"/>`,
  laptop: (b, a) => `
    <rect x="200" y="190" width="400" height="260" rx="18" fill="${b}"/>
    <rect x="214" y="204" width="372" height="228" rx="8" fill="url(#scr)"/>
    <path d="M150 450 h500 l-30 40 h-440z" fill="${b}"/>
    <rect x="360" y="456" width="80" height="8" rx="4" fill="${a}" opacity=".6"/>
    <rect x="250" y="250" width="160" height="14" rx="7" fill="#fff" opacity=".7"/>
    <rect x="250" y="276" width="110" height="10" rx="5" fill="#fff" opacity=".45"/>`,
  headphones: (b, a) => `
    <path d="M260 380 v-60 a140 140 0 0 1 280 0 v60" fill="none" stroke="${b}" stroke-width="30" stroke-linecap="round"/>
    <rect x="222" y="350" width="86" height="150" rx="38" fill="${b}"/>
    <rect x="492" y="350" width="86" height="150" rx="38" fill="${b}"/>
    <rect x="240" y="372" width="50" height="106" rx="25" fill="${a}"/>
    <rect x="510" y="372" width="50" height="106" rx="25" fill="${a}"/>`,
  watch: (b, a) => `
    <rect x="345" y="120" width="110" height="120" rx="24" fill="${b}" opacity=".85"/>
    <rect x="345" y="460" width="110" height="120" rx="24" fill="${b}" opacity=".85"/>
    <rect x="300" y="210" width="200" height="280" rx="56" fill="${b}"/>
    <rect x="318" y="228" width="164" height="244" rx="44" fill="url(#scr)"/>
    <rect x="502" y="300" width="14" height="50" rx="7" fill="${a}"/>
    <text x="400" y="360" font-family="Arial" font-weight="700" font-size="46" fill="#fff" text-anchor="middle">10:09</text>
    <circle cx="400" cy="410" r="20" fill="none" stroke="${a}" stroke-width="8"/>`,
  camera: (b, a) => `
    <rect x="190" y="240" width="420" height="270" rx="34" fill="${b}"/>
    <rect x="250" y="208" width="120" height="50" rx="14" fill="${b}"/>
    <circle cx="400" cy="375" r="105" fill="#0b1220"/>
    <circle cx="400" cy="375" r="80" fill="url(#scr)"/>
    <circle cx="400" cy="375" r="36" fill="#0b1220"/>
    <circle cx="375" cy="350" r="12" fill="#fff" opacity=".6"/>
    <circle cx="555" cy="280" r="14" fill="${a}"/>`,
  gamepad: (b, a) => `
    <path d="M250 290 h300 a90 90 0 0 1 88 108 l-26 112 a46 46 0 0 1 -80 18 l-52 -64 h-160 l-52 64 a46 46 0 0 1 -80 -18 l-26 -112 a90 90 0 0 1 88 -108z" fill="${b}"/>
    <rect x="270" y="350" width="70" height="22" rx="6" fill="#fff" opacity=".85"/>
    <rect x="294" y="326" width="22" height="70" rx="6" fill="#fff" opacity=".85"/>
    <circle cx="500" cy="335" r="14" fill="${a}"/><circle cx="530" cy="365" r="14" fill="${a}"/>
    <circle cx="470" cy="365" r="14" fill="${a}"/><circle cx="500" cy="395" r="14" fill="${a}"/>
    <circle cx="360" cy="430" r="26" fill="#0b1220"/><circle cx="440" cy="430" r="26" fill="#0b1220"/>`,
  tablet: (b, a) => `
    <rect x="220" y="150" width="360" height="420" rx="30" fill="${b}"/>
    <rect x="236" y="166" width="328" height="388" rx="16" fill="url(#scr)"/>
    <rect x="270" y="210" width="120" height="120" rx="18" fill="#fff" opacity=".35"/>
    <rect x="410" y="210" width="120" height="120" rx="18" fill="${a}" opacity=".45"/>
    <rect x="270" y="350" width="260" height="14" rx="7" fill="#fff" opacity=".6"/>`,
  plug: (b, a) => `
    <rect x="300" y="250" width="200" height="200" rx="40" fill="${b}"/>
    <rect x="345" y="190" width="26" height="70" rx="8" fill="#94a3b8"/>
    <rect x="429" y="190" width="26" height="70" rx="8" fill="#94a3b8"/>
    <path d="M400 450 v60 q0 50 60 50 h80" fill="none" stroke="${b}" stroke-width="18" stroke-linecap="round"/>
    <path d="M392 300 l-30 60 h40 l-14 56 l52 -76 h-40 l20 -40z" fill="${a}"/>`,
  skincare: (b, a) => `
    <rect x="250" y="270" width="130" height="290" rx="30" fill="#fff"/>
    <rect x="250" y="370" width="130" height="110" fill="${a}" opacity=".85"/>
    <rect x="285" y="220" width="60" height="60" rx="10" fill="${b}"/>
    <rect x="430" y="330" width="150" height="230" rx="40" fill="#fff"/>
    <rect x="455" y="290" width="100" height="50" rx="14" fill="${b}"/>
    <circle cx="505" cy="445" r="38" fill="${a}" opacity=".7"/>`,
  household: (b, a) => `
    <path d="M300 300 h200 l40 240 a20 20 0 0 1 -20 24 h-240 a20 20 0 0 1 -20 -24z" fill="${b}"/>
    <rect x="300" y="250" width="200" height="60" rx="18" fill="${a}"/>
    <path d="M500 360 q90 0 90 80 q0 70 -70 70" fill="none" stroke="${b}" stroke-width="24"/>
    <rect x="380" y="210" width="40" height="44" rx="10" fill="${b}"/>
    <circle cx="400" cy="440" r="36" fill="#fff" opacity=".4"/>`,
  food: (b, a) => `
    <path d="M190 400 h420 a210 170 0 0 1 -420 0z" fill="#fff"/>
    <path d="M200 400 h400 a200 150 0 0 1 -400 0z" fill="${a}" opacity=".85"/>
    <circle cx="320" cy="380" r="40" fill="#fde68a"/><circle cx="440" cy="370" r="46" fill="#86efac"/>
    <circle cx="380" cy="350" r="34" fill="#fca5a5"/><circle cx="500" cy="390" r="30" fill="#fde68a"/>
    <rect x="300" y="580" width="200" height="20" rx="10" fill="${b}" opacity=".3"/>
    <path d="M330 260 q20 -40 0 -80 M400 260 q20 -40 0 -80 M470 260 q20 -40 0 -80" stroke="${b}" stroke-width="10" fill="none" opacity=".35" stroke-linecap="round"/>`,
  fashion: (b, a) => `
    <path d="M320 200 l-130 70 l50 110 l50 -25 v245 h220 v-245 l50 25 l50 -110 l-130 -70 q-80 70 -160 0z" fill="${a}"/>
    <path d="M320 200 q80 70 160 0" fill="none" stroke="${b}" stroke-width="14"/>
    <rect x="350" y="380" width="100" height="70" rx="12" fill="#fff" opacity=".55"/>`,
  books: (b, a) => `
    <rect x="230" y="470" width="340" height="70" rx="12" fill="${a}"/>
    <rect x="250" y="400" width="320" height="70" rx="12" fill="${b}"/>
    <rect x="215" y="330" width="330" height="70" rx="12" fill="#fff"/>
    <rect x="240" y="350" width="200" height="12" rx="6" fill="${a}" opacity=".7"/>
    <rect x="560" y="200" width="22" height="300" rx="8" fill="${b}" transform="rotate(18 571 350)"/>
    <path d="M555 205 l16 -40 l16 40z" fill="${a}" transform="rotate(18 571 350)"/>`,
  handmade: (b, a) => `
    <rect x="240" y="330" width="320" height="230" rx="22" fill="${a}"/>
    <rect x="220" y="290" width="360" height="70" rx="18" fill="${b}"/>
    <rect x="385" y="290" width="30" height="270" fill="#fff" opacity=".8"/>
    <path d="M400 290 q-80 -110 -110 -40 q-10 40 110 40 q120 0 110 -40 q-30 -70 -110 40z" fill="#fff" opacity=".9"/>`,
  service: (b, a) => `
    <rect x="230" y="210" width="340" height="360" rx="30" fill="#fff"/>
    <rect x="230" y="210" width="340" height="90" rx="30" fill="${a}"/>
    <rect x="230" y="270" width="340" height="30" fill="${a}"/>
    <rect x="300" y="180" width="24" height="70" rx="10" fill="${b}"/><rect x="476" y="180" width="24" height="70" rx="10" fill="${b}"/>
    ${[0,1,2].map(r=>[0,1,2,3].map(c=>`<rect x="${270+c*70}" y="${330+r*70}" width="50" height="45" rx="10" fill="${(r*4+c)===5?a:b}" opacity="${(r*4+c)===5?1:.15}"/>`).join("")).join("")}
    <circle cx="545" cy="535" r="62" fill="${b}"/>
    <path d="M520 535 l18 18 l34 -38" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`,
};

for (const [name, draw] of Object.entries(devices)) {
  themes.forEach(([bg1, bg2, body, accent], i) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>
    <linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${accent}"/><stop offset="1" stop-color="#0b1220"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <circle cx="400" cy="420" r="320" fill="url(#glow)"/>
  <ellipse cx="400" cy="640" rx="230" ry="24" fill="#0f172a" opacity=".12"/>
  ${draw(body, accent)}
</svg>`;
    writeFileSync(new URL(`${name}-${i + 1}.svg`, out), svg);
  });
}
console.log("Generated", Object.keys(devices).length * themes.length, "images");
