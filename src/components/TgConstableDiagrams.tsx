import React from 'react';

interface TgConstableDiagramProps {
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

const Q159Cube: React.FC<{ left: string; right: string; bottom: string; label: string }> = ({
  left,
  right,
  bottom,
  label,
}) => (
  <div className="flex flex-col items-center gap-1">
    <svg
      viewBox="0 0 110 128"
      className="w-[104px] h-[120px]"
      role="img"
      aria-label={`${label}: left ${left}, right ${right}, bottom ${bottom}`}
    >
      {/* Outer elongated hexagonal prism matching PDF */}
      <polygon
        points="55,8 96,40 96,86 55,118 14,86 14,40"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Vertical ridge between left and right upper faces */}
      <line x1="55" y1="8" x2="55" y2="62" stroke="#0f172a" strokeWidth="2" />
      {/* Chevron separating bottom face */}
      <polyline
        points="14,86 55,62 96,86"
        fill="none"
        stroke="#0f172a"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <text x="34" y="59" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f172a">
        {left}
      </text>
      <text x="76" y="59" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f172a">
        {right}
      </text>
      <text x="55" y="102" textAnchor="middle" fontSize="22" fontWeight="700" fill="#0f172a">
        {bottom}
      </text>
    </svg>
    <span className="text-[11px] font-medium text-slate-500">{label}</span>
  </div>
);

const Q161Box: React.FC<{
  variant: 'source' | '1' | '2' | '3' | '4';
  label?: string;
}> = ({ variant, label }) => {
  const renderShape = () => {
    switch (variant) {
      case 'source':
        return (
          <>
            {/* W zigzag */}
            <polyline
              points="10,16 14,50 26,20 38,50 42,16"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Inverted-U (top-connected stroke on right) */}
            <polyline
              points="46,50 46,16 58,16 58,50"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        );
      case '1':
        return (
          <>
            {/* M zigzag */}
            <polyline
              points="10,50 14,16 26,46 38,16 42,50"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Right-side U stroke at bottom */}
            <polyline
              points="46,16 46,50 58,50 58,16"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        );
      case '2':
        return (
          <>
            {/* Inverted-U (top-connected stroke moved to left) */}
            <polyline
              points="10,50 10,16 22,16 22,50"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* W zigzag on right */}
            <polyline
              points="26,16 30,50 42,20 54,50 58,16"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        );
      case '3':
        return (
          <>
            {/* W zigzag on left */}
            <polyline
              points="10,16 14,50 26,20 38,50 42,16"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Upright U stroke at bottom on right */}
            <polyline
              points="46,16 46,50 58,50 58,16"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        );
      case '4':
        return (
          <>
            {/* Bottom-connected L/U stroke on left */}
            <polyline
              points="10,16 10,50 22,50 22,16"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* W zigzag on right */}
            <polyline
              points="26,16 30,50 42,20 54,50 58,16"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </>
        );
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg
        viewBox="0 0 68 66"
        className="w-[74px] h-[72px]"
        role="img"
        aria-label={label ?? 'Source figure for mirror image'}
      >
        <rect x="3" y="3" width="62" height="60" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
        {renderShape()}
      </svg>
      {label && <span className="text-[11px] font-semibold text-slate-700">{label}</span>}
    </div>
  );
};

const Q172Tile: React.FC<{
  stripSide: 'bottom' | 'right' | 'top' | 'left';
  dots: number;
  tipDir: 'up' | 'left' | 'down' | 'right';
  oversizedCircle?: boolean;
  label?: string;
}> = ({ stripSide, dots, tipDir, oversizedCircle = false, label }) => {
  // Inner box coordinates when a strip of 16px is reserved on stripSide
  const bx = stripSide === 'left' ? 20 : 4;
  const by = stripSide === 'top' ? 20 : 4;
  const bw = stripSide === 'left' || stripSide === 'right' ? 56 : 72;
  const bh = stripSide === 'top' || stripSide === 'bottom' ? 56 : 72;
  const cx = bx + bw / 2;
  const cy = by + bh / 2;

  const pad = 6;
  const x1 = bx + pad;
  const x2 = bx + bw - pad;
  const y1 = by + pad;
  const y2 = by + bh - pad;

  let triPoints = '';
  let icx = cx;
  let icy = cy;
  let ir = 12;

  if (tipDir === 'up') {
    triPoints = `${cx},${y1} ${x2},${y2} ${x1},${y2}`;
    icy = y2 - 14.5;
    ir = 14.5;
  } else if (tipDir === 'down') {
    triPoints = `${x1},${y1} ${x2},${y1} ${cx},${y2}`;
    icy = y1 + 14.5;
    ir = 14.5;
  } else if (tipDir === 'left') {
    triPoints = `${x1},${cy} ${x2},${y1} ${x2},${y2}`;
    icx = x2 - 14.5;
    ir = 14.5;
  } else {
    triPoints = `${x1},${y1} ${x2},${cy} ${x1},${y2}`;
    icx = x1 + 14.5;
    ir = 14.5;
  }

  const dotPositions: Array<[number, number]> = [];
  for (let i = 0; i < dots; i++) {
    const frac = (i + 1) / (dots + 1);
    if (stripSide === 'bottom') dotPositions.push([4 + frac * 72, 68]);
    else if (stripSide === 'top') dotPositions.push([4 + frac * 72, 12]);
    else if (stripSide === 'right') dotPositions.push([68, 4 + frac * 72]);
    else dotPositions.push([12, 4 + frac * 72]);
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg
        viewBox="0 0 80 80"
        className="w-[80px] h-[80px]"
        role="img"
        aria-label={label ?? `Triangle pointing ${tipDir} with ${dots} dot strip on ${stripSide}`}
      >
        <rect x="4" y="4" width="72" height="72" fill="#ffffff" stroke="#0f172a" strokeWidth="1.6" />
        {/* Strip divider */}
        {stripSide === 'bottom' && <line x1="4" y1="60" x2="76" y2="60" stroke="#0f172a" strokeWidth="1.5" />}
        {stripSide === 'top' && <line x1="4" y1="20" x2="76" y2="20" stroke="#0f172a" strokeWidth="1.5" />}
        {stripSide === 'right' && <line x1="60" y1="4" x2="60" y2="76" stroke="#0f172a" strokeWidth="1.5" />}
        {stripSide === 'left' && <line x1="20" y1="4" x2="20" y2="76" stroke="#0f172a" strokeWidth="1.5" />}

        {/* Circle */}
        <circle
          cx={oversizedCircle ? cx : icx}
          cy={oversizedCircle ? cy : icy}
          r={oversizedCircle ? 23 : ir}
          fill="none"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        {/* Triangle */}
        <polygon
          points={triPoints}
          fill="none"
          stroke="#0f172a"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Dots */}
        {dotPositions.map(([dx, dy], idx) => (
          <circle key={idx} cx={dx} cy={dy} r="3" fill="#0f172a" />
        ))}
      </svg>
      {label && <span className="text-[11px] font-semibold text-slate-700">{label}</span>}
    </div>
  );
};

export const TgConstableDiagram: React.FC<TgConstableDiagramProps> = ({
  questionNumber,
  className = '',
}) => {
  switch (questionNumber) {
    case 157: {
      const cells = 5;
      const size = 40;
      const pad = 16;
      const total = cells * size;
      return (
        <FigureShell
          caption="5 × 5 grid of equal squares (6 horizontal × 6 vertical lines) — count rectangles that are not squares"
          className={className}
        >
          <svg
            viewBox={`0 0 ${total + pad * 2} ${total + pad * 2}`}
            className="w-[228px] h-[228px]"
            role="img"
            aria-label="5 by 5 grid of equal squares"
          >
            {Array.from({ length: cells + 1 }, (_, i) => (
              <React.Fragment key={i}>
                <line
                  x1={pad + i * size}
                  y1={pad}
                  x2={pad + i * size}
                  y2={pad + total}
                  stroke="#0f172a"
                  strokeWidth={i === 0 || i === cells ? '2.4' : '1.8'}
                />
                <line
                  x1={pad}
                  y1={pad + i * size}
                  x2={pad + total}
                  y2={pad + i * size}
                  stroke="#0f172a"
                  strokeWidth={i === 0 || i === cells ? '2.4' : '1.8'}
                />
              </React.Fragment>
            ))}
          </svg>
        </FigureShell>
      );
    }

    case 159:
      return (
        <FigureShell
          caption="Three positions of the same cube labelled A–F — find the face opposite A"
          className={className}
        >
          <Q159Cube left="C" right="B" bottom="A" label="Position 1" />
          <Q159Cube left="A" right="D" bottom="F" label="Position 2" />
          <Q159Cube left="F" right="D" bottom="E" label="Position 3" />
        </FigureShell>
      );

    case 161:
      return (
        <figure
          className={`my-4 rounded-lg border border-slate-200 bg-white p-4 space-y-4 ${className}`}
        >
          <div className="flex flex-col items-center gap-2 border-b border-slate-100 pb-3">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Given Figure &amp; Vertical Mirror
            </span>
            <div className="flex items-center gap-2">
              <Q161Box variant="source" />
              <div className="flex flex-col items-center">
                <svg viewBox="0 0 18 68" className="w-[18px] h-[72px]" aria-label="Mirror line">
                  <line x1="6" y1="2" x2="6" y2="66" stroke="#0f172a" strokeWidth="2.2" />
                  <line x1="6" y1="6" x2="14" y2="12" stroke="#64748b" strokeWidth="1.2" />
                  <line x1="6" y1="16" x2="14" y2="22" stroke="#64748b" strokeWidth="1.2" />
                  <line x1="6" y1="26" x2="14" y2="32" stroke="#64748b" strokeWidth="1.2" />
                  <line x1="6" y1="36" x2="14" y2="42" stroke="#64748b" strokeWidth="1.2" />
                  <line x1="6" y1="46" x2="14" y2="52" stroke="#64748b" strokeWidth="1.2" />
                  <line x1="6" y1="56" x2="14" y2="62" stroke="#64748b" strokeWidth="1.2" />
                </svg>
                <span className="text-[10px] font-medium text-slate-500">(Mirror)</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 justify-items-center">
            <Q161Box variant="1" label="Figure (1)" />
            <Q161Box variant="2" label="Figure (2)" />
            <Q161Box variant="3" label="Figure (3)" />
            <Q161Box variant="4" label="Figure (4)" />
          </div>
          <figcaption className="text-[11px] text-slate-500 text-center">
            Choose the correct mirror image among Figures (1) to (4)
          </figcaption>
        </figure>
      );

    case 168:
      return (
        <FigureShell
          caption="Circle: Cricket · Rectangle: Tennis · Triangle: Hockey · Rhombus: Football"
          className={className}
        >
          <svg
            viewBox="0 0 360 280"
            className="w-full max-w-[360px] h-auto"
            role="img"
            aria-label="Venn diagram of Cricket circle, Tennis rectangle, Hockey triangle, and Football rhombus"
          >
            {/* Triangle (Hockey) */}
            <polygon
              points="190,14 334,238 40,238"
              fill="rgba(241,245,249,0.45)"
              stroke="#0f172a"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Circle (Cricket) */}
            <circle
              cx="198"
              cy="126"
              r="72"
              fill="none"
              stroke="#1d4ed8"
              strokeWidth="2.3"
            />
            {/* Rectangle (Tennis) */}
            <rect
              x="28"
              y="112"
              width="160"
              height="78"
              fill="none"
              stroke="#047857"
              strokeWidth="2.2"
            />
            {/* Rhombus (Football) */}
            <polygon
              points="186,92 288,186 186,272 104,186"
              fill="none"
              stroke="#b45309"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />

            {/* Region numbers matching official PDF page 128 */}
            <text x="190" y="47" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">15</text>
            <text x="184" y="83" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">12</text>
            <text x="247" y="89" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">8</text>
            <text x="58" y="156" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">3</text>
            <text x="115" y="156" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">9</text>
            <text x="148" y="131" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0f172a">7</text>
            <text x="172" y="157" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">4</text>
            <text x="140" y="182" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0f172a">5</text>
            <text x="224" y="177" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">7</text>
            <text x="187" y="220" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">5</text>
            <text x="186" y="258" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0f172a">10</text>
          </svg>
          <div className="w-full flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-slate-600 pt-1 border-t border-slate-100">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-blue-700 inline-block" />
              Cricket (Circle)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 border-2 border-emerald-700 inline-block" />
              Tennis (Rectangle)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-b-[9px] border-l-transparent border-r-transparent border-b-slate-900 inline-block" />
              Hockey (Triangle)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rotate-45 border-2 border-amber-700 inline-block" />
              Football (Rhombus)
            </span>
          </div>
        </FigureShell>
      );

    case 172:
      return (
        <figure
          className={`my-4 rounded-lg border border-slate-200 bg-white p-4 space-y-4 ${className}`}
        >
          <div className="flex flex-wrap items-center justify-center gap-2 border-b border-slate-100 pb-3">
            <Q172Tile stripSide="bottom" dots={1} tipDir="up" />
            <span className="text-xl font-bold text-slate-600 px-1">:</span>
            <Q172Tile stripSide="right" dots={2} tipDir="left" />
            <span className="text-xl font-bold text-slate-600 px-2">::</span>
            <Q172Tile stripSide="top" dots={3} tipDir="down" />
            <span className="text-xl font-bold text-slate-600 px-1">:</span>
            <div className="w-[80px] h-[80px] border-2 border-dashed border-blue-400 bg-blue-50/40 rounded flex items-center justify-center text-2xl font-bold text-blue-700">
              ?
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 justify-items-center">
            <Q172Tile stripSide="right" dots={4} tipDir="left" label="Figure (1)" />
            <Q172Tile stripSide="left" dots={4} tipDir="right" oversizedCircle label="Figure (2)" />
            <Q172Tile stripSide="bottom" dots={4} tipDir="up" oversizedCircle label="Figure (3)" />
            <Q172Tile stripSide="left" dots={4} tipDir="right" label="Figure (4)" />
          </div>
          <figcaption className="text-[11px] text-slate-500 text-center">
            Select the option figure (1 to 4) that completes the analogy
          </figcaption>
        </figure>
      );

    case 173:
      return (
        <figure
          className={`my-4 rounded-lg border border-slate-200 bg-white p-4 space-y-3 ${className}`}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 justify-items-center">
            {/* Option 1 (correct): big circle, two overlapping circles inside, small circle strictly inside left overlapping circle */}
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 110 100" className="w-[104px] h-[94px]" aria-label="Figure 1">
                <circle cx="55" cy="50" r="42" fill="none" stroke="#0f172a" strokeWidth="1.8" />
                <circle cx="44" cy="50" r="24" fill="none" stroke="#0f172a" strokeWidth="1.7" />
                <circle cx="71" cy="50" r="19" fill="none" stroke="#0f172a" strokeWidth="1.7" />
                <circle cx="38" cy="50" r="10" fill="none" stroke="#0f172a" strokeWidth="1.6" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Figure (1)</span>
            </div>

            {/* Option 2: big circle, two overlapping small circles on top and one separate small circle below */}
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 110 100" className="w-[104px] h-[94px]" aria-label="Figure 2">
                <circle cx="55" cy="50" r="42" fill="none" stroke="#0f172a" strokeWidth="1.8" />
                <circle cx="46" cy="36" r="14" fill="none" stroke="#0f172a" strokeWidth="1.7" />
                <circle cx="64" cy="36" r="14" fill="none" stroke="#0f172a" strokeWidth="1.7" />
                <circle cx="55" cy="69" r="13" fill="none" stroke="#0f172a" strokeWidth="1.7" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Figure (2)</span>
            </div>

            {/* Option 3: big circle, three separate small circles */}
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 110 100" className="w-[104px] h-[94px]" aria-label="Figure 3">
                <circle cx="55" cy="50" r="42" fill="none" stroke="#0f172a" strokeWidth="1.8" />
                <circle cx="40" cy="36" r="12" fill="none" stroke="#0f172a" strokeWidth="1.7" />
                <circle cx="70" cy="36" r="12" fill="none" stroke="#0f172a" strokeWidth="1.7" />
                <circle cx="55" cy="68" r="12" fill="none" stroke="#0f172a" strokeWidth="1.7" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Figure (3)</span>
            </div>

            {/* Option 4: two concentric circles with third circle intersecting outside */}
            <div className="flex flex-col items-center gap-1.5">
              <svg viewBox="0 0 110 100" className="w-[104px] h-[94px]" aria-label="Figure 4">
                <circle cx="48" cy="46" r="38" fill="none" stroke="#0f172a" strokeWidth="1.8" />
                <circle cx="48" cy="46" r="22" fill="none" stroke="#0f172a" strokeWidth="1.7" />
                <circle cx="70" cy="68" r="20" fill="none" stroke="#0f172a" strokeWidth="1.7" />
              </svg>
              <span className="text-[11px] font-semibold text-slate-700">Figure (4)</span>
            </div>
          </div>
          <figcaption className="text-[11px] text-slate-500 text-center">
            Select the Venn diagram representing triangles, right-angle triangles, equilateral triangles, and isosceles triangles
          </figcaption>
        </figure>
      );

    default:
      return null;
  }
};
