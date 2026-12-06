import React, { useEffect, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { SciText } from '../../utils/sciText';

export const DiagramSvgDefs: React.FC<{ prefix?: string }> = ({ prefix = 'dg' }) => (
  <defs>
    <pattern id={`${prefix}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" strokeWidth="0.8" />
    </pattern>
    {[
      { id: 'slate', color: '#475569' },
      { id: 'blue', color: '#1d4ed8' },
      { id: 'cyan', color: '#0e7490' },
      { id: 'emerald', color: '#15803d' },
      { id: 'amber', color: '#b45309' },
      { id: 'red', color: '#dc2626' },
      { id: 'orange', color: '#c2410c' },
      { id: 'violet', color: '#6d28d9' },
    ].map((m) => (
      <React.Fragment key={m.id}>
        <marker
          id={`${prefix}-arr-${m.id}`}
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={m.color} />
        </marker>
      </React.Fragment>
    ))}
  </defs>
);

export const DiagramModeTabs: React.FC<{
  tabs: { key: string; label: string }[];
  active: string;
  onChange: (key: string) => void;
  tone?: 'emerald' | 'cyan' | 'blue' | 'orange';
}> = ({ tabs, active, onChange, tone = 'blue' }) => {
  const activeCls =
    tone === 'emerald'
      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-bold'
      : tone === 'cyan'
      ? 'border-cyan-700 bg-cyan-50 text-cyan-900 font-bold'
      : tone === 'orange'
      ? 'border-orange-600 bg-orange-50 text-orange-900 font-bold'
      : 'border-blue-600 bg-blue-50 text-blue-900 font-bold';

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {tabs.map((tab) => {
        const isOn = tab.key === active;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onChange(tab.key)}
            className={`rounded-lg border px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
              isOn
                ? activeCls
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            <SciText text={tab.label} bold={false} />
          </button>
        );
      })}
    </div>
  );
};

export const DiagramLightboxModal: React.FC<{
  open: boolean;
  onClose: () => void;
  title?: string;
  caption?: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, caption, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2.5">
          <div className="min-w-0">
            <h4 className="text-sm sm:text-base font-bold text-slate-900">
              {title ? <SciText text={title} /> : '高清矢量图解大图视图'}
            </h4>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
            <span>关闭</span>
          </button>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 sm:p-4">
          {children}
        </div>
        {caption && (
          <p className="text-xs leading-relaxed text-slate-600">
            <SciText text={caption} />
          </p>
        )}
      </div>
    </div>
  );
};

export const DiagramStage: React.FC<{
  children: React.ReactNode;
  maxWidthClass?: string;
  allowZoom?: boolean;
  zoomTitle?: string;
  zoomCaption?: string;
}> = ({
  children,
  maxWidthClass = 'max-w-[760px]',
  allowZoom = false,
  zoomTitle,
  zoomCaption,
}) => {
  const [zoomOpen, setZoomOpen] = useState(false);

  return (
    <>
      <div className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-2 sm:p-3">
        {allowZoom && (
          <div className="mb-1.5 flex justify-end">
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:border-blue-400 hover:text-blue-700 cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
              <span>放大细节</span>
            </button>
          </div>
        )}
        <div className={`mx-auto w-full ${maxWidthClass}`}>{children}</div>
      </div>

      {allowZoom && (
        <DiagramLightboxModal
          open={zoomOpen}
          onClose={() => setZoomOpen(false)}
          title={zoomTitle}
          caption={zoomCaption}
        >
          <div className="mx-auto w-full">{children}</div>
        </DiagramLightboxModal>
      )}
    </>
  );
};
