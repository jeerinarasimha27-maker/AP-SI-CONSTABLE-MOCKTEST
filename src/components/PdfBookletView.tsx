import React from 'react';
import { ArrowLeft, Download, FileUp } from 'lucide-react';
import { AP_SI_SECTION_BLUEPRINT, ATTACHED_SI_PDF_PATH } from '../data/blueprintPaper';

interface PdfBookletViewProps {
  onBack: () => void;
  onExtractAttachedPdf: () => void;
}

export const PdfBookletView: React.FC<PdfBookletViewProps> = ({
  onBack,
  onExtractAttachedPdf,
}) => {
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
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Attached Booklet</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">SET CODE B-1</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Booklet B</span>
            <span aria-hidden="true">·</span>
            <span>66 pages · 200 questions · 180 min · No negative marks</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-slate-900 tracking-tight">
            AP SI Prelims Mock Test - 7 (Original PDF)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={ATTACHED_SI_PDF_PATH}
            download="AP_SI_Prelims_Mock_Test_7.pdf"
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
            Extract All 200 Qs into CBT Test
          </button>
        </div>
      </div>

      {/* Section Map */}
      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {AP_SI_SECTION_BLUEPRINT.map((item) => (
          <div
            key={item.section}
            className="rounded-lg border border-slate-200 bg-white p-3"
          >
            <p className="text-[11px] font-mono text-slate-500">{item.range}</p>
            <p className="mt-1 text-xs font-semibold text-slate-900 truncate">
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
          src={ATTACHED_SI_PDF_PATH}
          title="AP SI Prelims Mock Test 7 PDF Booklet"
          className="w-full h-[76vh] min-h-[600px] border-0"
        />
      </div>
    </div>
  );
};
