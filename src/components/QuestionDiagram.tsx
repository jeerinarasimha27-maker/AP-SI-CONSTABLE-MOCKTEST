import React from 'react';
import { TgSiDiagram } from './TgSiDiagrams';
import { TgConstableDiagram } from './TgConstableDiagrams';

interface QuestionDiagramProps {
  questionNumber: number;
  questionId?: string;
  className?: string;
}

interface SingleDiagram {
  kind: 'single';
  src: string;
  alt: string;
  caption: string;
  maxWidth: string;
}

interface OptionsDiagram {
  kind: 'options';
  stemSrc?: string;
  stemAlt?: string;
  caption: string;
  options: Array<{ label: string; src: string; alt: string }>;
}

interface PairDiagram {
  kind: 'pair';
  stemSrc: string;
  stemAlt: string;
  optsSrc: string;
  optsAlt: string;
  caption: string;
}

type DiagramAsset = SingleDiagram | OptionsDiagram | PairDiagram;

const SI_DIAGRAMS: Record<number, SingleDiagram> = {
  60: {
    kind: 'single',
    src: '/assets/diagrams/q60.png',
    alt: '3 by 3 number matrix with rows 59, 76, 43; 84, 60, 36; 26, 34, question mark',
    caption: 'Find the missing value (?) in the matrix',
    maxWidth: 'max-w-[210px]',
  },
  62: {
    kind: 'single',
    src: '/assets/diagrams/q62.png',
    alt: 'Geometric polygon divided by straight line segments for counting triangles',
    caption: 'Count all distinct triangles formed in this figure',
    maxWidth: 'max-w-[260px]',
  },
  67: {
    kind: 'single',
    src: '/assets/diagrams/q67.png',
    alt: 'Venn diagram of cricket player followers: Dhoni rectangle (45, 12, 24), Virat triangle (23, 12, 18), AB de Villiers circle (35, 24, 18)',
    caption: 'Followers overlap across Dhoni (rectangle), Virat (triangle), and AB de Villiers (circle)',
    maxWidth: 'max-w-[300px]',
  },
};

const CONSTABLE_DIAGRAMS: Record<number, DiagramAsset> = {
  56: {
    kind: 'single',
    src: '/assets/diagrams/constable_q56.png',
    alt: 'Three positions of the same dice showing circle, square, triangle, line, and hexagon faces',
    caption: 'Three positions of the same dice — find the symbol opposite the triangle',
    maxWidth: 'max-w-[320px]',
  },
  63: {
    kind: 'single',
    src: '/assets/diagrams/constable_q63.png',
    alt: 'Venn diagram with circle A (28, 14, 12, 8), circle B (76, 14, 16, 8), and circle C (55, 12, 16, 8)',
    caption: 'A: Library · B: School · C: College',
    maxWidth: 'max-w-[260px]',
  },
  64: {
    kind: 'options',
    caption: 'Select the Venn diagram representing Sun, Planets, and Earth',
    options: [
      { label: 'Option 1', src: '/assets/diagrams/constable_q64_1.png', alt: 'Three concentric circles' },
      { label: 'Option 2', src: '/assets/diagrams/constable_q64_2.png', alt: 'Two separate circles inside one larger circle' },
      { label: 'Option 3', src: '/assets/diagrams/constable_q64_3.png', alt: 'Two concentric circles and one separate circle' },
      { label: 'Option 4', src: '/assets/diagrams/constable_q64_4.png', alt: 'Three separate circles' },
    ],
  },
  65: {
    kind: 'options',
    stemSrc: '/assets/diagrams/constable_q65_steps.png',
    stemAlt: 'Circular paper folded into half, quarter, and eighth sector with one elongated oval near the center and two circles along the arc',
    caption: 'Paper folding steps (above) and unfolded option figures (1 to 4)',
    options: [
      { label: 'Option 1', src: '/assets/diagrams/constable_q65_1.png', alt: 'Option 1 unfolded circle with 8 petals and 8 outer circles' },
      { label: 'Option 2', src: '/assets/diagrams/constable_q65_2.png', alt: 'Option 2 unfolded circle with inner circles and 16 outer circles' },
      { label: 'Option 3', src: '/assets/diagrams/constable_q65_3.png', alt: 'Option 3 unfolded circle with 8 petals and 16 outer circles' },
      { label: 'Option 4', src: '/assets/diagrams/constable_q65_4.png', alt: 'Option 4 unfolded circle with diamonds' },
    ],
  },
};

const CONSTABLE_MT11_DIAGRAMS: Record<number, DiagramAsset> = {
  64: {
    kind: 'single',
    src: '/assets/diagrams/constable11_q64.png',
    alt: 'Two rotated positions of a die: left die shows 3 on top, 1 on front-left, 4 on front-right; right die shows 2 on top, 3 on front-left, 6 on front-right',
    caption: 'Two rotated positions of the die — find the number on top when 4 is on the bottom',
    maxWidth: 'max-w-[260px]',
  },
};

const SI_MT8_DIAGRAMS: Record<number, DiagramAsset> = {
  64: {
    kind: 'single',
    src: '/assets/diagrams/si8_q64.png',
    alt: '3 by 3 number table with rows 211, 111, question mark; 40, 20, 55; 6, 2, 9',
    caption: 'Find the missing number (?) in the table',
    maxWidth: 'max-w-[260px]',
  },
  65: {
    kind: 'single',
    src: '/assets/diagrams/si8_q65.png',
    alt: 'Venn diagram with hexagon (Oppo: 21, 13, 26, 40, 11), square (Apple: 40, 11, 29, 44), and triangle (Samsung: 26, 11, 44, 37, 8)',
    caption: 'Hexagon: Oppo · Square: Apple · Triangle: Samsung',
    maxWidth: 'max-w-[220px]',
  },
  92: {
    kind: 'single',
    src: '/assets/diagrams/si8_q92.png',
    alt: '3 by 3 number table with rows 6, 9, 90; 12, 8, 120; 13, 6, question mark',
    caption: 'Find the missing number (?) in the pattern',
    maxWidth: 'max-w-[240px]',
  },
  96: {
    kind: 'options',
    stemSrc: '/assets/diagrams/si8_q96_steps.png',
    stemAlt: 'Figure series showing nested geometric shapes transitioning from outer hexagon to circle to triangle with question mark fourth frame',
    caption: 'Select the figure (1 to 4) that replaces the question mark (?)',
    options: [
      { label: 'Figure 1', src: '/assets/diagrams/si8_q96_1.png', alt: 'Figure 1 with outer diamond and upright triangle' },
      { label: 'Figure 2', src: '/assets/diagrams/si8_q96_2.png', alt: 'Figure 2 with outer circle' },
      { label: 'Figure 3', src: '/assets/diagrams/si8_q96_3.png', alt: 'Figure 3 with outer hexagon' },
      { label: 'Figure 4', src: '/assets/diagrams/si8_q96_4.png', alt: 'Figure 4 with outer diamond and inverted triangle' },
    ],
  },
  98: {
    kind: 'options',
    stemSrc: '/assets/diagrams/si8_q98_steps.png',
    stemAlt: 'Five-frame series of seven symbols (circle, C, diamond, hexagon, 8, arrow, @) with frame 3 missing',
    caption: 'Select the figure (1 to 4) that fills the missing third frame (?)',
    options: [
      { label: 'Figure 1', src: '/assets/diagrams/si8_q98_1.png', alt: 'Figure 1 symbol arrangement' },
      { label: 'Figure 2', src: '/assets/diagrams/si8_q98_2.png', alt: 'Figure 2 symbol arrangement' },
      { label: 'Figure 3', src: '/assets/diagrams/si8_q98_3.png', alt: 'Figure 3 symbol arrangement' },
      { label: 'Figure 4', src: '/assets/diagrams/si8_q98_4.png', alt: 'Figure 4 symbol arrangement' },
    ],
  },
};

const SI_MT9_DIAGRAMS: Record<number, DiagramAsset> = {
  7: {
    kind: 'single',
    src: '/assets/diagrams/si9_q7.png',
    alt: 'Triangle ABC with angle bisector AD where AB = 6 cm, AC = 2x - 3, BD = x - 2, and DC = x',
    caption: 'AD bisects angle BAC — find the length of BD',
    maxWidth: 'max-w-[340px]',
  },
  64: {
    kind: 'single',
    src: '/assets/diagrams/si9_q64.png',
    alt: '3 by 3 number grid with rows 11, 64, 3; 17, 103, 6; 13, question mark, 10',
    caption: 'Find the missing value (?) in the pattern',
    maxWidth: 'max-w-[240px]',
  },
  80: {
    kind: 'single',
    src: '/assets/diagrams/si9_q80.png',
    alt: 'Mirror image question showing KLfG9HvNE7 with mirror on the right and option figures 1 to 4',
    caption: 'Select the correct mirror image (1 to 4) when the mirror is placed to the right',
    maxWidth: 'max-w-[540px]',
  },
  90: {
    kind: 'pair',
    stemSrc: '/assets/diagrams/si9_q90_stem.png',
    stemAlt: 'Figure series with three frames followed by a question mark',
    optsSrc: '/assets/diagrams/si9_q90_opts.png',
    optsAlt: 'Four candidate continuation figures labeled 1 to 4',
    caption: 'Question series (above) and option figures 1 to 4 (below)',
  },
  91: {
    kind: 'single',
    src: '/assets/diagrams/si9_q91.png',
    alt: '3 by 3 number grid with rows 8, 11, 5; 4, 3, question mark; 160, 260, 292',
    caption: 'Find the missing value (?) in the pattern',
    maxWidth: 'max-w-[260px]',
  },
  92: {
    kind: 'single',
    src: '/assets/diagrams/si9_q92.png',
    alt: 'Figure analogy question A to B, C to D with answer figures a through e',
    caption: 'Question figures (A)–(D) and answer figures (a)–(e)',
    maxWidth: 'max-w-[580px]',
  },
  93: {
    kind: 'pair',
    stemSrc: '/assets/diagrams/si9_q93_stem.png',
    stemAlt: 'Five stem figures containing shaded and unshaded geometric shapes inside squares',
    optsSrc: '/assets/diagrams/si9_q93_opts.png',
    optsAlt: 'Four option figures labeled 1 to 4',
    caption: 'Find the odd figure out from options 1 to 4',
  },
  96: {
    kind: 'single',
    src: '/assets/diagrams/si9_q96.png',
    alt: 'Venn diagram for Girls (triangle), Coach (circle), and Players (rectangle) with labeled regions P, Q, R, S, T, U',
    caption: 'Girls (triangle) · Coach (circle) · Players (rectangle)',
    maxWidth: 'max-w-[380px]',
  },
};

const SI_MT10_DIAGRAMS: Record<number, DiagramAsset> = {
  69: {
    kind: 'single',
    src: '/assets/diagrams/si10_q69.png',
    alt: 'Two rotated positions of a die showing faces 6, 5, 4 and 2, 1, 4',
    caption: 'Find the digit opposite face 3',
    maxWidth: 'max-w-[280px]',
  },
  85: {
    kind: 'pair',
    stemSrc: '/assets/diagrams/si10_q85_stem.png',
    stemAlt: 'Three paper folding and punching steps on a square sheet',
    optsSrc: '/assets/diagrams/si10_q85_opts.png',
    optsAlt: 'Four unfolded option figures labeled 1 to 4',
    caption: 'Paper folding steps (above) and unfolded options 1 to 4 (below)',
  },
  91: {
    kind: 'single',
    src: '/assets/diagrams/si10_q91.png',
    alt: '3 by 3 number grid with rows 5, 13, 73; 6, 15, 99; 8, 11, question mark',
    caption: 'Find the missing value (?) in the pattern',
    maxWidth: 'max-w-[260px]',
  },
  96: {
    kind: 'single',
    src: '/assets/diagrams/si10_q96.png',
    alt: 'Venn diagram with circle, rectangle, triangle, and hexagon with a shaded intersection region',
    caption: 'Identify what the shaded region represents',
    maxWidth: 'max-w-[220px]',
  },
  98: {
    kind: 'single',
    src: '/assets/diagrams/si10_q98.png',
    alt: 'Geometric parallelogram grid divided horizontally and vertically with one diagonal',
    caption: 'Count the total number of parallelograms',
    maxWidth: 'max-w-[360px]',
  },
};

export const QuestionDiagram: React.FC<QuestionDiagramProps> = ({
  questionNumber,
  questionId = '',
  className = '',
}) => {
  if (questionId.startsWith('tg-si-2026-')) {
    return <TgSiDiagram questionNumber={questionNumber} className={className} />;
  }
  if (questionId.startsWith('tg-constable-2026-')) {
    return <TgConstableDiagram questionNumber={questionNumber} className={className} />;
  }
  const isConstableMt11 = questionId.startsWith('ap-constable-11-');
  const isConstable = !isConstableMt11 && questionId.startsWith('ap-constable-');
  const isSiMt8 = questionId.startsWith('ap-si-8-');
  const isSiMt9 = questionId.startsWith('ap-si-9-');
  const isSiMt10 = questionId.startsWith('ap-si-10-');
  const asset: DiagramAsset | undefined = isConstableMt11
    ? CONSTABLE_MT11_DIAGRAMS[questionNumber]
    : isConstable
      ? CONSTABLE_DIAGRAMS[questionNumber]
      : isSiMt8
        ? SI_MT8_DIAGRAMS[questionNumber]
        : isSiMt9
          ? SI_MT9_DIAGRAMS[questionNumber]
          : isSiMt10
            ? SI_MT10_DIAGRAMS[questionNumber]
            : SI_DIAGRAMS[questionNumber];

  if (!asset) return null;

  if (asset.kind === 'single') {
    return (
      <figure
        className={`my-4 inline-flex max-w-full overflow-x-auto flex-col items-center rounded-lg border border-slate-200 bg-white p-3 sm:p-4 ${className}`}
      >
        <img
          src={asset.src}
          alt={asset.alt}
          className={`${asset.maxWidth} w-full h-auto object-contain`}
        />
        <figcaption className="mt-2 text-[11px] text-slate-500 text-center">
          {asset.caption}
        </figcaption>
      </figure>
    );
  }

  if (asset.kind === 'pair') {
    return (
      <figure
        className={`my-4 max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-white p-3 sm:p-4 space-y-3 ${className}`}
      >
        <div className="flex justify-center border-b border-slate-100 pb-3">
          <img
            src={asset.stemSrc}
            alt={asset.stemAlt}
            className="max-w-[520px] w-full h-auto object-contain"
          />
        </div>
        <div className="flex justify-center">
          <img
            src={asset.optsSrc}
            alt={asset.optsAlt}
            className="max-w-[580px] w-full h-auto object-contain"
          />
        </div>
        <figcaption className="text-[11px] text-slate-500 text-center">
          {asset.caption}
        </figcaption>
      </figure>
    );
  }

  return (
    <figure
      className={`my-4 max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-white p-3 sm:p-4 space-y-4 ${className}`}
    >
      {asset.stemSrc && (
        <div className="flex justify-center border-b border-slate-100 pb-3">
          <img
            src={asset.stemSrc}
            alt={asset.stemAlt ?? 'Question diagram'}
            className="max-w-[520px] w-full h-auto object-contain"
          />
        </div>
      )}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {asset.options.map((opt) => (
          <div
            key={opt.label}
            className="flex flex-col items-center justify-between rounded-md border border-slate-200 bg-slate-50/50 p-2.5"
          >
            <img
              src={opt.src}
              alt={opt.alt}
              className="h-20 w-full object-contain"
            />
            <span className="mt-2 text-[11px] font-semibold text-slate-700">
              {opt.label}
            </span>
          </div>
        ))}
      </div>
      <figcaption className="text-[11px] text-slate-500 text-center">
        {asset.caption}
      </figcaption>
    </figure>
  );
};
