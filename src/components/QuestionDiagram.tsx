import React from 'react';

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

type DiagramAsset = SingleDiagram | OptionsDiagram;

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

export const QuestionDiagram: React.FC<QuestionDiagramProps> = ({
  questionNumber,
  questionId = '',
  className = '',
}) => {
  const isConstable = questionId.startsWith('ap-constable-');
  const asset: DiagramAsset | undefined = isConstable
    ? CONSTABLE_DIAGRAMS[questionNumber]
    : SI_DIAGRAMS[questionNumber];

  if (!asset) return null;

  if (asset.kind === 'single') {
    return (
      <figure
        className={`my-4 inline-flex flex-col items-center rounded-lg border border-slate-200 bg-white p-4 ${className}`}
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

  return (
    <figure
      className={`my-4 rounded-lg border border-slate-200 bg-white p-4 space-y-4 ${className}`}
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
