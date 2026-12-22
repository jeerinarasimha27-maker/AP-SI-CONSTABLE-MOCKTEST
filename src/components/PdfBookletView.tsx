import React, { useState } from 'react';
import { ArrowLeft, Download, FileUp } from 'lucide-react';
import { AP_SI_SECTION_BLUEPRINT, ATTACHED_SI_PDF_PATH } from '../data/blueprintPaper';
import {
  AP_CONSTABLE_MT10_SECTION_BLUEPRINT,
  ATTACHED_CONSTABLE_PDF_PATH,
} from '../data/buildApConstablePaper';

interface PdfBookletViewProps {
  onBack: () => void;
  onExtractAttachedPdf: () => void;
}

type BookletId = 'ap-si' | 'ap-constable';

const BOOKLETS: Record<
  BookletId,
  {
    label: string;
    title: string;
    setCode: string;
    bookletCode: string;
    meta: string;
    pdfUrl: string;
    downloadName: string;
    sections: ReadonlyArray<{ section: string; range: string; count: number }>;
  }
> = {
  'ap-si': {
    label: 'AP SI Mock Test - 7',
    title: 'AP SI Prelims Mock Test - 7 (Original PDF)',
    setCode: 'B-1',
    bookletCode: 'B',
    meta: '66 pages · 200 questions · 180 min · No negative marks',
    pdfUrl: ATTACHED_SI_PDF_PATH,
    downloadName: 'AP_SI_Prelims_Mock_Test_7.pdf',
    sections: AP_SI_SECTION_BLUEPRINT,
  },
  'ap-constable': {
    label: 'AP Constable MT - 10',
    title: 'AP Constable Prelims MT - 10 (Original PDF)',
    setCode: 'C-1',
    bookletCode: 'C',
    meta: '56 pages · 200 questions · 180 min · No negative marks',
    pdfUrl: ATTACHED_CONSTABLE_PDF_PATH,
    downloadName: 'AP_Constable_Prelims_MT_10.pdf',
    sections: AP_CONSTABLE_MT10_SECTION_BLUEPRINT,
  },
};

export const PdfBookletView: React.FC<PdfBookletViewProps> = ({
  onBack,
  onExtractAttachedPdf,
}) => {
  const [selected, setSelected] = useState<BookletId>('ap-constable');
  const booklet = BOOKLETS[selected];

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Papers
          </button>

          <div className="flex flex-wrap items-center gap-2 mb-3">
            {(['ap-si', 'ap-constable'] as BookletId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelected(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  selected === id
                    ? 'bg-blue-700 border-blue-700 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {BOOKLETS[id].label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Attached Booklet</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">SET CODE {booklet.setCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Booklet {booklet.bookletCode}</span>
            <span aria-hidden="true">·</span>
            <span>{booklet.meta}</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-slate-900 tracking-tight">
            {booklet.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={booklet.pdfUrl}
            download={booklet.downloadName}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download PDF
          </a>
          <button
            onClick={onExtractAttachedPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            Import Another PDF
          </button>
        </div>
      </div>

      {/* Section Map */}
      <div
        className={`mt-6 grid grid-cols-2 sm:grid-cols-3 ${
          booklet.sections.length === 9 ? 'lg:grid-cols-9' : 'lg:grid-cols-8'
        } gap-3`}
      >
        {booklet.sections.map((item) => (
          <div
            key={item.section}
            className="rounded-lg border border-slate-200 bg-white p-3"
          >
            <p className="text-[11px] font-mono text-slate-500">{item.range}</p>
            <p className="mt-1 text-xs font-semibold text-slate-900 truncate" title={item.section}>
              {item.section}
            </p>
            <p className="mt-0.5 text-xs font-mono tabular-nums text-blue-700 font-medium">
              {item.count} Qs
            </p>
          </div>
        ))}
      </div>

      {/* Embedded PDF viewer */}
      <div className="mt-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
        <iframe
          key={booklet.pdfUrl}
          src={booklet.pdfUrl}
          title={booklet.title}
          className="w-full h-[76vh] min-h-[600px] border-0"
        />
      </div>
    </div>
  );
};
