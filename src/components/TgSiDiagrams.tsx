import React from 'react';

interface TgSiDiagramProps {
  questionNumber: number;
  className?: string;
}

const FigureShell: React.FC<{
  caption: string;
  className?: string;
  children: React.ReactNode;
}> = ({ caption, className = '', children }) => (
  <figure
    className={`my-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 ${className}`}
  >
    <div className="flex flex-wrap items-center justify-center gap-4">{children}</div>
    <figcaption className="text-[11px] text-slate-500 text-center">{caption}</figcaption>
  </figure>
);

const Q55Box: React.FC<{ tl: string; tr: string; bl: string; br: string; center: string }> = ({
  tl,
  tr,
  bl,
  br,
  center,
}) => (
  <svg viewBox="0 0 120 112" className="w-[126px] h-[118px]" role="img" aria-label={`Corner box with ${tl}, ${tr}, ${bl}, ${br} and center ${center}`}>
    <rect x="16" y="14" width="88" height="84" fill="none" stroke="#1e293b" strokeWidth="1.6" />
    {/* Top-left */}
    <rect x="4" y="4" width="24" height="20" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
    <text x="16" y="18" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
      {tl}
    </text>
    {/* Top-right */}
    <rect x="92" y="4" width="24" height="20" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
    <text x="104" y="18" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
      {tr}
    </text>
    {/* Bottom-left */}
    <rect x="4" y="88" width="24" height="20" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
    <text x="16" y="102" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
      {bl}
    </text>
    {/* Bottom-right */}
    <rect x="92" y="88" width="24" height="20" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
    <text x="104" y="102" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f172a">
      {br}
    </text>
    {/* Center */}
    <text
      x="60"
      y="62"
      textAnchor="middle"
      fontSize="16"
      fontWeight="700"
      fill={center === '?' ? '#1d4ed8' : '#0f172a'}
    >
      {center}
    </text>
  </svg>
);

const Q65Grid: React.FC<{ tl: string; tr: string; bl: string; br: string }> = ({
  tl,
  tr,
  bl,
  br,
}) => (
  <svg viewBox="0 0 96 96" className="w-[96px] h-[96px]" role="img" aria-label={`Square grid ${tl}, ${tr}, ${bl}, ${br}`}>
    <rect x="4" y="4" width="88" height="88" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
    <line x1="48" y1="4" x2="48" y2="92" stroke="#1e293b" strokeWidth="1.4" />
    <line x1="4" y1="48" x2="92" y2="48" stroke="#1e293b" strokeWidth="1.4" />
    <text x="26" y="31" textAnchor="middle" fontSize="15" fontWeight="600" fill="#0f172a">
      {tl}
    </text>
    <text
      x="70"
      y="31"
      textAnchor="middle"
      fontSize="15"
      fontWeight={tr === '?' ? '700' : '600'}
      fill={tr === '?' ? '#1d4ed8' : '#0f172a'}
    >
      {tr}
    </text>
    <text x="26" y="75" textAnchor="middle" fontSize="15" fontWeight="600" fill="#0f172a">
      {bl}
    </text>
    <text x="70" y="75" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0f172a">
      {br}
    </text>
  </svg>
);

const Q67Circle: React.FC<{ tl: string; tr: string; bl: string; br: string; c: string }> = ({
  tl,
  tr,
  bl,
  br,
  c,
}) => (
  <svg viewBox="0 0 112 112" className="w-[112px] h-[112px]" role="img" aria-label={`Circle with ${tl}, ${tr}, ${bl}, ${br} and center ${c}`}>
    <circle cx="56" cy="56" r="50" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
    <line x1="56" y1="6" x2="56" y2="106" stroke="#1e293b" strokeWidth="1.3" />
    <line x1="6" y1="56" x2="106" y2="56" stroke="#1e293b" strokeWidth="1.3" />
    <circle cx="56" cy="56" r="17" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
    <text x="34" y="39" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0f172a">
      {tl}
    </text>
    <text
      x="78"
      y="39"
      textAnchor="middle"
      fontSize="13"
      fontWeight={tr === '?' ? '700' : '600'}
      fill={tr === '?' ? '#1d4ed8' : '#0f172a'}
    >
      {tr}
    </text>
    <text x="34" y="81" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0f172a">
      {bl}
    </text>
    <text x="78" y="81" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0f172a">
      {br}
    </text>
    <text x="56" y="61" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0f172a">
      {c}
    </text>
  </svg>
);

const Q68Square: React.FC<{
  diag: 'tl-br' | 'bl-tr';
  dots: Array<[number, number]>;
  label?: string;
}> = ({ diag, dots, label }) => (
  <div className="flex flex-col items-center gap-1.5">
    <svg viewBox="0 0 84 84" className="w-[82px] h-[82px]" role="img" aria-label={label ?? 'Water image figure'}>
      <rect x="6" y="6" width="72" height="72" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
      {diag === 'tl-br' ? (
        <line x1="6" y1="6" x2="78" y2="78" stroke="#0f172a" strokeWidth="1.8" />
      ) : (
        <line x1="6" y1="78" x2="78" y2="6" stroke="#0f172a" strokeWidth="1.8" />
      )}
      {dots.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="3.4" fill="#0f172a" />
      ))}
    </svg>
    {label && <span className="text-[11px] font-semibold text-slate-700">{label}</span>}
  </div>
);

const Q69Wheel: React.FC<{
  /** 8 sectors starting clockwise from 12 o'clock: NNE, ENE, ESE, SSE, SSW, WSW, WNW, NNW */
  sectors: [string, string, string, string, string, string, string, string];
  label: string;
}> = ({ sectors, label }) => {
  const cx = 64;
  const cy = 64;
  const r = 56;
  const lr = 38;
  const angles = [-67.5, -22.5, 22.5, 67.5, 112.5, 157.5, 202.5, 247.5];
  const divAngles = [0, 45, 90, 135];
  return (
    <svg viewBox="0 0 128 128" className="w-[128px] h-[128px]" role="img" aria-label={label}>
      <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
      {divAngles.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={cx - r * Math.cos(rad)}
            y1={cy - r * Math.sin(rad)}
            x2={cx + r * Math.cos(rad)}
            y2={cy + r * Math.sin(rad)}
            stroke="#1e293b"
            strokeWidth="1.2"
          />
        );
      })}
      {sectors.map((val, i) => {
        const rad = (angles[i] * Math.PI) / 180;
        const isVar = val === 'x' || val === 'y';
        return (
          <text
            key={i}
            x={cx + lr * Math.cos(rad)}
            y={cy + lr * Math.sin(rad) + 4}
            textAnchor="middle"
            fontSize={val.length >= 3 ? '10.5' : '11.5'}
            fontWeight={isVar ? '700' : '600'}
            fill={isVar ? '#1d4ed8' : '#0f172a'}
          >
            {val}
          </text>
        );
      })}
    </svg>
  );
};

const Q84Triangle: React.FC<{ left: string; right: string; bottom: string }> = ({
  left,
  right,
  bottom,
}) => (
  <svg viewBox="0 0 120 104" className="w-[120px] h-[104px]" role="img" aria-label={`Triangle with ${left}, ${right} and bottom ${bottom}`}>
    <polygon points="60,6 112,96 8,96" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
    <line x1="60" y1="6" x2="60" y2="62" stroke="#1e293b" strokeWidth="1.3" />
    <line x1="8" y1="96" x2="60" y2="62" stroke="#1e293b" strokeWidth="1.3" />
    <line x1="112" y1="96" x2="60" y2="62" stroke="#1e293b" strokeWidth="1.3" />
    <text x="45" y="59" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0f172a">
      {left}
    </text>
    <text x="75" y="59" textAnchor="middle" fontSize="13" fontWeight="600" fill="#0f172a">
      {right}
    </text>
    <text
      x="60"
      y="87"
      textAnchor="middle"
      fontSize="14"
      fontWeight="700"
      fill={bottom === '?' ? '#1d4ed8' : '#0f172a'}
    >
      {bottom}
    </text>
  </svg>
);

const regularPolygonPoints = (sides: number, cx: number, cy: number, r: number, startDeg = -90) =>
  Array.from({ length: sides }, (_, i) => {
    const rad = ((startDeg + (360 * i) / sides) * Math.PI) / 180;
    return `${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`;
  }).join(' ');

export const TgSiDiagram: React.FC<TgSiDiagramProps> = ({ questionNumber, className = '' }) => {
  switch (questionNumber) {
    case 55:
      return (
        <FigureShell caption="Find the missing value (?) in the 3rd figure" className={className}>
          <Q55Box tl="15" tr="2" bl="5" br="6" center="80" />
          <Q55Box tl="9" tr="7" bl="4" br="6" center="65" />
          <Q55Box tl="13" tr="16" bl="11" br="8" center="?" />
        </FigureShell>
      );

    case 65:
      return (
        <FigureShell caption="Find the missing number (?) in the 4th square" className={className}>
          <Q65Grid tl="1" tr="3" bl="5" br="48" />
          <Q65Grid tl="5" tr="6" bl="4" br="210" />
          <Q65Grid tl="5" tr="4" bl="3" br="120" />
          <Q65Grid tl="8" tr="?" bl="11" br="540" />
        </FigureShell>
      );

    case 67:
      return (
        <FigureShell caption="Find the missing number (?) in the 4th circle" className={className}>
          <Q67Circle tl="3" tr="2" bl="1" br="6" c="9" />
          <Q67Circle tl="10" tr="4" bl="5" br="16" c="14" />
          <Q67Circle tl="5" tr="7" bl="11" br="13" c="36" />
          <Q67Circle tl="11" tr="?" bl="12" br="15" c="18" />
        </FigureShell>
      );

    case 68:
      return (
        <figure
          className={`my-4 rounded-lg border border-slate-200 bg-white p-4 space-y-4 ${className}`}
        >
          <div className="flex flex-col items-center gap-2 border-b border-slate-100 pb-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Given Figure
            </span>
            <Q68Square diag="tl-br" dots={[[15, 69], [31, 69]]} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 justify-items-center">
            <Q68Square diag="bl-tr" dots={[[15, 15], [31, 15]]} label="Figure (1)" />
            <Q68Square diag="tl-br" dots={[[15, 15], [31, 15]]} label="Figure (2)" />
            <Q68Square diag="bl-tr" dots={[[15, 15], [15, 31]]} label="Figure (3)" />
            <Q68Square diag="tl-br" dots={[[15, 69], [15, 53]]} label="Figure (4)" />
          </div>
          <figcaption className="text-[11px] text-slate-500 text-center">
            Identify the correct water image (vertical reflection) among Figures (1) to (4)
          </figcaption>
        </figure>
      );

    case 69:
      return (
        <FigureShell
          caption="Find the ordered pair (x, y) in the 3rd circle"
          className={className}
        >
          <Q69Wheel sectors={['6', '48', '4', '5', '9', '180', '2', '4']} label="First wheel diagram" />
          <Q69Wheel sectors={['2', '42', '3', '5', '10', '150', '7', '3']} label="Second wheel diagram" />
          <Q69Wheel sectors={['8', '160', '5', 'x', '12', '240', '10', 'y']} label="Third wheel diagram" />
        </FigureShell>
      );

    case 84:
      return (
        <FigureShell
          caption="Find the missing number (?) in the bottom triangle"
          className={className}
        >
          <Q84Triangle left="8" right="10" bottom="82" />
          <Q84Triangle left="12" right="14" bottom="170" />
          <Q84Triangle left="16" right="18" bottom="290" />
          <Q84Triangle left="20" right="22" bottom="?" />
        </FigureShell>
      );

    case 91:
      return (
        <figure
          className={`my-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 ${className}`}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 justify-items-center">
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 110 70" className="w-[108px] h-[68px]" aria-label="Diagram 1: concentric circles">
                <circle cx="55" cy="35" r="27" fill="none" stroke="#1e293b" strokeWidth="1.6" />
                <circle cx="55" cy="35" r="16" fill="none" stroke="#1e293b" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Diagram (1)</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 110 70" className="w-[108px] h-[68px]" aria-label="Diagram 2: middle circle overlapping two outer circles">
                <circle cx="32" cy="35" r="21" fill="none" stroke="#1e293b" strokeWidth="1.6" />
                <circle cx="55" cy="35" r="21" fill="none" stroke="#1e293b" strokeWidth="1.6" />
                <circle cx="78" cy="35" r="21" fill="none" stroke="#1e293b" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Diagram (2)</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 110 70" className="w-[108px] h-[68px]" aria-label="Diagram 3: two overlapping circles and one separate circle">
                <circle cx="28" cy="35" r="19" fill="none" stroke="#1e293b" strokeWidth="1.6" />
                <circle cx="48" cy="35" r="19" fill="none" stroke="#1e293b" strokeWidth="1.6" />
                <circle cx="86" cy="35" r="16" fill="none" stroke="#1e293b" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Diagram (3)</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 110 70" className="w-[108px] h-[68px]" aria-label="Diagram 4: two concentric circles and one separate circle">
                <circle cx="38" cy="35" r="25" fill="none" stroke="#1e293b" strokeWidth="1.6" />
                <circle cx="38" cy="35" r="15" fill="none" stroke="#1e293b" strokeWidth="1.6" />
                <circle cx="88" cy="22" r="11" fill="none" stroke="#1e293b" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Diagram (4)</span>
            </div>
          </div>
          <figcaption className="text-[11px] text-slate-500 text-center">
            Select the diagram representing herbivores, carnivores, and omnivores
          </figcaption>
        </figure>
      );

    case 99:
      return (
        <figure
          className={`my-4 rounded-lg border border-slate-200 bg-white p-4 space-y-4 ${className}`}
        >
          <div className="flex flex-wrap items-center justify-center gap-2 border-b border-slate-100 pb-3">
            {[8, 7, 6, 5].map((sides) => (
              <div
                key={sides}
                className="w-[68px] h-[62px] border border-slate-400 flex items-center justify-center bg-white"
              >
                <svg viewBox="0 0 60 54" className="w-[54px] h-[48px]" aria-label={`${sides}-sided polygon`}>
                  <polygon
                    points={regularPolygonPoints(sides, 30, 27, 21, sides === 6 ? 0 : -90)}
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="1.6"
                  />
                </svg>
              </div>
            ))}
            <div className="w-[68px] h-[62px] border border-blue-400 bg-blue-50/40 flex items-center justify-center text-lg font-bold text-blue-700">
              ?
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 justify-items-center">
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 64 56" className="w-[64px] h-[56px]" aria-label="Figure 1: rectangle">
                <rect x="10" y="10" width="44" height="36" fill="none" stroke="#0f172a" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Figure (1)</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 64 56" className="w-[64px] h-[56px]" aria-label="Figure 2: irregular pentagon">
                <polygon points="8,14 44,14 56,28 44,42 8,42" fill="none" stroke="#0f172a" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Figure (2)</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 64 56" className="w-[64px] h-[56px]" aria-label="Figure 3: concave pentagon">
                <polygon points="10,8 32,26 54,8 54,48 10,48" fill="none" stroke="#0f172a" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Figure (3)</span>
            </div>
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 64 56" className="w-[64px] h-[56px]" aria-label="Figure 4: triangle">
                <polygon points="32,8 56,48 8,48" fill="none" stroke="#0f172a" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Figure (4)</span>
            </div>
          </div>
          <figcaption className="text-[11px] text-slate-500 text-center">
            Choose the figure (1 to 4) that continues the sequence
          </figcaption>
        </figure>
      );

    default:
      return null;
  }
};
