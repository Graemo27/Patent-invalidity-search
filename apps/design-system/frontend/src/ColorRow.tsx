import React from 'react';

interface SwatchProps {
  hex: string;
  step: number;
}

function needsBorder(hex: string) {
  const h = hex.toLowerCase().replace('#', '').slice(0, 6);
  if (h.length < 6) return false;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return r > 230 && g > 230 && b > 230;
}

function Swatch({ hex, step }: SwatchProps) {
  return (
    <div className="ds-sw">
      <div
        className="ds-sw-chip"
        style={{
          background: hex,
          border: needsBorder(hex) ? '1px solid rgba(0,0,0,0.1)' : '1px solid transparent',
        }}
      />
      <span className="ds-sw-step">{step}</span>
      <span className="ds-sw-hex">{hex.toLowerCase()}</span>
    </div>
  );
}

interface ColorRowProps {
  label: string;
  colors: readonly string[];
  mode: 'light' | 'dark';
}

export function ColorRow({ label, colors, mode }: ColorRowProps) {
  return (
    <div className="ds-color-row" data-theme={mode}>
      <span className="ds-row-label">{label}</span>
      <div className="ds-swatches">
        {colors.map((hex, i) => (
          <Swatch key={i} hex={hex} step={i + 1} />
        ))}
      </div>
    </div>
  );
}
