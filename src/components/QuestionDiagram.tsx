import React from 'react';

interface QuestionDiagramProps {
  questionNumber: number;
  className?: string;
}

const DIAGRAM_ASSETS: Record<number, { src: string; alt: string; caption: string; maxWidth: string }> = {
  60: {
    src: '/assets/diagrams/q60.png',
    alt: '3 by 3 number matrix with rows 59, 76, 43; 84, 60, 36; 26, 34, question mark',
    caption: 'Find the missing value (?) in the matrix',
    maxWidth: 'max-w-[210px]',
  },
  62: {
    src: '/assets/diagrams/q62.png',
    alt: 'Geometric polygon divided by straight line segments for counting triangles',
    caption: 'Count all distinct triangles formed in this figure',
    maxWidth: 'max-w-[260px]',
  },
  67: {
    src: '/assets/diagrams/q67.png',
    alt: 'Venn diagram of cricket player followers: Dhoni rectangle (45, 12, 24), Virat triangle (23, 12, 18), AB de Villiers circle (35, 24, 18)',
    caption: 'Followers overlap across Dhoni (rectangle), Virat (triangle), and AB de Villiers (circle)',
    maxWidth: 'max-w-[300px]',
  },
};

export const QuestionDiagram: React.FC<QuestionDiagramProps> = ({
  questionNumber,
  className = '',
}) => {
  const asset = DIAGRAM_ASSETS[questionNumber];
  if (!asset) return null;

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
};
