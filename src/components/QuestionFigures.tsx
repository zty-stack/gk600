import React, { useId, useState } from 'react';
import { ChevronDown, ChevronRight, Maximize2 } from 'lucide-react';
import { SubjectKey } from '../types/workbench';
import { SciText } from '../utils/sciText';
import { DiagramLightboxModal } from './diagrams/DiagramShell';
import {
  getAdditionalBespokeFigure,
  getOriginalSupplementFigure,
  getSubjectContextualFigure,
  QuestionFigureContext,
} from './diagrams/SubjectContextualFigures';
import { FigureEntry, getBioQuestionFigureEntry } from './figures/QuestionBioFigures';
import { getPhyQuestionFigureEntry } from './figures/QuestionPhyFigures';
import { getMathChemQuestionFigureEntry } from './figures/QuestionMathChemFigures';

function getFigureEntry(itemId: string): FigureEntry | null {
  return (
    getBioQuestionFigureEntry(itemId) ??
    getPhyQuestionFigureEntry(itemId) ??
    getMathChemQuestionFigureEntry(itemId)
  );
}

export function hasQuestionFigure(
  itemId: string,
  _subject?: SubjectKey,
  item?: QuestionFigureContext
): boolean {
  return (
    getFigureEntry(itemId) !== null ||
    getOriginalSupplementFigure(itemId, item) !== null
  );
}

const FigureCardShell: React.FC<{
  badgeLabel: string;
  entry: FigureEntry;
  defaultOpen?: boolean;
  variant?: 'stem' | 'explanation';
}> = ({ badgeLabel, entry, defaultOpen = true, variant = 'stem' }) => {
  const rawId = useId().replace(/:/g, '');
  const prefix = `qf-${rawId}`;
  const [open, setOpen] = useState(defaultOpen);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const shellCls =
    variant === 'explanation'
      ? 'rounded-lg border border-blue-200/80 bg-white/90 p-2.5 space-y-2'
      : 'rounded-xl border border-slate-200 bg-slate-50/75 p-2.5 sm:p-3 space-y-2';

  return (
    <>
      <div className={shellCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-blue-700 cursor-pointer"
          >
            {open ? (
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            )}
            <span>
              {badgeLabel} · <SciText text={entry.title} bold={false} />
            </span>
          </button>

          {open && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
              <span>放大看大图</span>
            </button>
          )}
        </div>

        {open && (
          <div className="mx-auto w-full max-w-[680px] rounded-lg border border-slate-200 bg-white p-1.5 sm:p-2">
            {entry.render(prefix)}
          </div>
        )}

        {open && entry.caption && (
          <p className="text-[11px] leading-relaxed text-slate-500 px-0.5">
            <SciText text={entry.caption} bold={false} />
          </p>
        )}
      </div>

      <DiagramLightboxModal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={entry.title}
        caption={entry.caption}
      >
        <div className="mx-auto w-full max-w-[920px]">{entry.render(`${prefix}-zoom`)}</div>
      </DiagramLightboxModal>
    </>
  );
};

export const QuestionFigure: React.FC<{
  itemId: string;
  subject?: SubjectKey;
  item?: QuestionFigureContext;
  defaultOpen?: boolean;
}> = ({ itemId, item, defaultOpen = true }) => {
  const entry = getFigureEntry(itemId) || getOriginalSupplementFigure(itemId, item);
  if (!entry) return null;
  return <FigureCardShell badgeLabel="题目原图" entry={entry} defaultOpen={defaultOpen} variant="stem" />;
};

export const QuestionExplanationFigure: React.FC<{
  itemId: string;
  subject?: SubjectKey;
  item?: QuestionFigureContext;
  defaultOpen?: boolean;
}> = ({ itemId, subject, item, defaultOpen = true }) => {
  if (getFigureEntry(itemId) || getOriginalSupplementFigure(itemId, item)) {
    return null;
  }
  const entry =
    getAdditionalBespokeFigure(itemId, item) ||
    (subject ? getSubjectContextualFigure(subject, item) : null);
  if (!entry) return null;
  return (
    <FigureCardShell
      badgeLabel="解析图解"
      entry={entry}
      defaultOpen={defaultOpen}
      variant="explanation"
    />
  );
};
