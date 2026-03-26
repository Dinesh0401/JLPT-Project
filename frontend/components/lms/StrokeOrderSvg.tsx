export default function StrokeOrderSvg({ glyph }: { glyph: string }) {
  return (
    <svg width="180" height="180" viewBox="0 0 180 180" style={{ display: 'block', margin: '0 auto' }}>
      <rect x="10" y="10" width="160" height="160" rx="24" fill="var(--surface2)" stroke="var(--border)" />
      <text
        x="90"
        y="112"
        textAnchor="middle"
        fontSize="92"
        fontFamily="'Noto Serif JP', serif"
        fill="none"
        stroke="var(--accent2)"
        strokeWidth="1.4"
        strokeDasharray="420"
        strokeDashoffset="420"
        style={{ animation: 'strokeDraw 2.4s ease forwards' }}
      >
        {glyph}
      </text>
      <text x="90" y="112" textAnchor="middle" fontSize="92" fontFamily="'Noto Serif JP', serif" fill="rgba(255,255,255,0.08)">
        {glyph}
      </text>
    </svg>
  );
}

