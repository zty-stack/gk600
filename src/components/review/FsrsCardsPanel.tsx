import React from 'react';
import {
  AlertTriangle,
  Brain,
  GitCompare,
  RotateCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { ALL_CARDS } from '../../data/curriculum';
import { CHAPTER_MAP, SUBJECTS, SUBJECT_INK } from '../../data/meta';
import { FsrsRating, WorkbenchState } from '../../types/workbench';
import {
  ScheduleStrategy,
  ScheduledCardEntry,
  computeRetrievability,
  evaluateActiveRetrieval,
  previewFsrsIntervals,
} from '../../utils/fsrsEngine';
import { SciText } from '../../utils/sciText';

const STRATEGY_META: Record<ScheduleStrategy, { label: string; desc: string }> = {
  interleaved: {
    label: '科学交错调度',
    desc: 'FSRS 到期急迫度优先 + 跨学科/跨章穿插，防机械顺背幻觉',
  },
  interference: {
    label: '易混干扰隔离',
    desc: '优先抽出物理/化学/生物/数学高混淆双胞胎成对辨析',
  },
  blocked: {
    label: '按章顺序',
    desc: '按教材章节从前到后依次推进记忆卡',
  },
};

const FsrsCurveMiniChart: React.FC<{
  curStability: number;
  goodStability: number;
}> = ({ curStability, goodStability }) => {
  const width = 320;
  const height = 96;
  const padL = 26;
  const padR = 10;
  const padT = 10;
  const padB = 18;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const days = [0, 2, 5, 8, 12, 16, 20, 25];
  const toX = (d: number) => padL + (d / 25) * innerW;
  const toY = (r: number) => padT + (1 - r) * innerH;

  const buildPath = (s: number) =>
    days
      .map((d, idx) => {
        const r = computeRetrievability(d, s);
        return `${idx === 0 ? 'M' : 'L'}${toX(d).toFixed(1)},${toY(r).toFixed(1)}`;
      })
      .join(' ');

  const curPath = buildPath(curStability);
  const nextPath = buildPath(goodStability);
  const y90 = toY(0.9);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-24 overflow-visible"
      role="img"
      aria-label="FSRS 遗忘衰减与强化对比曲线"
    >
      <line
        x1={padL}
        y1={y90}
        x2={width - padR}
        y2={y90}
        stroke="#dc2626"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <text x={padL - 3} y={y90 + 3} fontSize="10" fill="#dc2626" textAnchor="end">
        90%
      </text>
      <line
        x1={padL}
        y1={padT + innerH}
        x2={width - padR}
        y2={padT + innerH}
        stroke="#e2e8f0"
        strokeWidth="1"
      />
      <path d={curPath} fill="none" stroke="#94a3b8" strokeWidth="1.6" strokeDasharray="4 2" />
      <path d={nextPath} fill="none" stroke="#1d4ed8" strokeWidth="2.2" />
      {[0, 5, 10, 15, 20, 25].map((d) => (
        <text
          key={d}
          x={toX(d)}
          y={height - 4}
          fontSize="10"
          fill="#64748b"
          textAnchor="middle"
        >
          {d}d
        </text>
      ))}
    </svg>
  );
};

interface FsrsCardsPanelProps {
  state: WorkbenchState;
  cardQueue: ScheduledCardEntry[];
  activeEntry: ScheduledCardEntry | null;
  cursor: number;
  pinnedIdx: number | null;
  dueOnly: boolean;
  strategy: ScheduleStrategy;
  flipped: boolean;
  recallInput: string;
  recallEval: ReturnType<typeof evaluateActiveRetrieval> | null;
  variantPick: number | null;
  fsrsGlobalStats: { reviewed: number; dueCount: number; avgR: number; avgS: string };
  interferenceCount: number;
  intervalPreviews: ReturnType<typeof previewFsrsIntervals> | null;
  inlineVariant: {
    sourceLabel: string;
    stem: string;
    opts: string[];
    correctIdx: number;
    why: string;
  } | null;
  targetRetention: number;
  onChangeStrategy: (st: ScheduleStrategy) => void;
  onToggleDueOnly: () => void;
  onChangeRecallInput: (val: string) => void;
  onCheckActiveRetrieval: () => void;
  onFlip: () => void;
  onPickVariant: (idx: number) => void;
  onGrade: (rating: FsrsRating) => void;
  onPinTwin: (idx: number | null) => void;
}

export const FsrsCardsPanel: React.FC<FsrsCardsPanelProps> = ({
  cardQueue,
  activeEntry,
  cursor,
  pinnedIdx,
  dueOnly,
  strategy,
  flipped,
  recallInput,
  recallEval,
  variantPick,
  fsrsGlobalStats,
  interferenceCount,
  intervalPreviews,
  inlineVariant,
  targetRetention,
  onChangeStrategy,
  onToggleDueOnly,
  onChangeRecallInput,
  onCheckActiveRetrieval,
  onFlip,
  onPickVariant,
  onGrade,
  onPinTwin,
}) => {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">当前队列到期数</div>
            <div className="mt-1 text-lg font-bold font-mono-num text-slate-900">
              {cardQueue.length}
              <span className="ml-1 text-xs font-normal text-slate-500">
                / {ALL_CARDS.length} 张
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">已建档平均可提取率 R</div>
            <div className="mt-1 text-lg font-bold font-mono-num text-blue-700">
              {fsrsGlobalStats.reviewed ? `${fsrsGlobalStats.avgR}%` : '待首次提取'}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">平均记忆稳定性 S</div>
            <div className="mt-1 text-lg font-bold font-mono-num text-slate-900">
              {fsrsGlobalStats.avgS}
              <span className="ml-1 text-xs font-normal text-slate-500">天</span>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] px-3 py-2.5">
            <div className="text-[11px] font-medium text-slate-500">队列高易混干扰卡</div>
            <div className="mt-1 text-lg font-bold font-mono-num text-amber-700">
              {interferenceCount}
              <span className="ml-1 text-xs font-normal text-slate-500">组双胞胎</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 mr-1">
              <Shuffle className="h-3.5 w-3.5 text-blue-700" />
              <span>调度引擎：</span>
            </span>
            {(['interleaved', 'interference', 'blocked'] as ScheduleStrategy[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onChangeStrategy(st)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  strategy === st
                    ? 'border-blue-700 bg-blue-50 text-blue-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {STRATEGY_META[st].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleDueOnly}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            {dueOnly ? '仅看今日到期（点击看全部）' : '查看全部卡片（点击仅看今日到期）'}
          </button>
        </div>
        <p className="text-[11px] text-slate-500">{STRATEGY_META[strategy].desc}</p>
      </div>

      {activeEntry && intervalPreviews ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold" style={{ color: SUBJECT_INK[activeEntry.card.s] }}>
                  {SUBJECTS[activeEntry.card.s].name} ·{' '}
                  <SciText
                    text={
                      CHAPTER_MAP[activeEntry.card.c]?.name.replace(/^[^·]*·\s*/, '') ||
                      activeEntry.card.c
                    }
                  />
                </span>
                <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono-num text-[11px] text-slate-600">
                  调度依据：{activeEntry.scheduleReason}
                </span>
              </div>
              <span className="font-mono-num font-medium text-slate-500">
                {pinnedIdx !== null
                  ? '双胞胎对比查看'
                  : `${(cursor % cardQueue.length) + 1} / ${cardQueue.length}`}
              </span>
            </div>

            <div className="min-h-[110px] flex flex-col justify-center space-y-4">
              <SciText
                as="p"
                className="text-base sm:text-lg font-bold leading-relaxed text-slate-900"
                text={activeEntry.card.q}
              />

              {!flipped && (
                <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Brain className="h-3.5 w-3.5 text-blue-700" />
                      <span>主动提取测试（闭眼写出关键公式/关键词，防“看了就以为会”）</span>
                    </span>
                    <span className="text-[11px] text-slate-500">选填，填完直接核对匹配率</span>
                  </div>
                  <textarea
                    rows={2}
                    value={recallInput}
                    onChange={(e) => onChangeRecallInput(e.target.value)}
                    placeholder="写下关键推导式、临界条件或易混反例结论..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}

              {flipped && (
                <div className="space-y-3">
                  {recallEval && (
                    <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] p-3 text-xs space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          主动提取关键词覆盖率：
                          <span
                            className={`ml-1 font-mono-num ${
                              recallEval.scorePct >= 75
                                ? 'text-emerald-700'
                                : recallEval.scorePct >= 40
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                            }`}
                          >
                            {recallEval.scorePct}%
                          </span>
                        </span>
                        <span className="text-[11px] text-slate-600">
                          系统建议评分：
                          <b className="text-blue-800">
                            {recallEval.suggestedRating === 4
                              ? '4 · 秒杀'
                              : recallEval.suggestedRating === 3
                                ? '3 · 记住'
                                : recallEval.suggestedRating === 2
                                  ? '2 · 困难'
                                  : '1 · 重来'}
                          </b>
                        </span>
                      </div>
                      {recallEval.hitTerms.length > 0 && (
                        <p className="text-[11px] text-emerald-800">
                          已覆盖核心词：{recallEval.hitTerms.join('、')}
                        </p>
                      )}
                      {recallEval.missedTerms.length > 0 && (
                        <p className="text-[11px] text-red-700">
                          漏提/模糊词：{recallEval.missedTerms.join('、')}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-sm leading-relaxed text-slate-800">
                    <SciText text={activeEntry.card.a} />
                  </div>

                  {inlineVariant && (
                    <div className="rounded-xl border border-slate-200 bg-[#FDFBF7] p-3.5 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">
                          第③步：一屏即时变式校验（{inlineVariant.sourceLabel}）
                        </span>
                        <span className="font-mono-num text-[11px] text-slate-500">
                          目标保留率 {Math.round(targetRetention * 100)}%
                        </span>
                      </div>
                      <div className="font-medium text-slate-800 leading-relaxed">
                        <SciText text={inlineVariant.stem} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {inlineVariant.opts.map((opt, oi) => {
                          const picked = variantPick === oi;
                          const isAns = oi === inlineVariant.correctIdx;
                          let cls = 'border-slate-200 bg-white text-slate-700 hover:border-blue-400';
                          if (variantPick !== null) {
                            if (isAns) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                            else if (picked) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                            else cls = 'border-slate-200 bg-slate-50 text-slate-400';
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => onPickVariant(oi)}
                              className={`text-left rounded-lg border px-2.5 py-2 transition-colors cursor-pointer ${cls}`}
                            >
                              <span className="font-mono-num font-bold mr-1">
                                {String.fromCharCode(65 + oi)}.
                              </span>
                              <SciText text={opt} />
                            </button>
                          );
                        })}
                      </div>
                      {variantPick !== null && (
                        <div
                          className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                            variantPick === inlineVariant.correctIdx
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-rose-200 bg-rose-50 text-rose-900'
                          }`}
                        >
                          <b>
                            {variantPick === inlineVariant.correctIdx
                              ? '变式过关 ✓：可放心点下方「3·记住」或「4·秒杀」'
                              : '变式掉坑 ✕：建议点下方「1·重来」或「2·困难」加固'}
                          </b>
                          <div className="mt-0.5 text-slate-700">
                            <SciText text={inlineVariant.why} />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {!flipped ? (
              <div className="flex flex-col sm:flex-row gap-2.5">
                {recallInput.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={onCheckActiveRetrieval}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 py-3 px-4 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>核对主动提取率并翻卡</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onFlip}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-900 py-3 px-4 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>{recallInput.trim() ? '仅翻卡核对' : '先主动默答，再点击翻卡'}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => onGrade(1)}
                  className="rounded-xl border border-red-300 bg-red-50 py-2.5 px-2 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <div>1 · 重来</div>
                  <div className="mt-0.5 font-mono-num text-[11px] font-medium text-red-600">
                    今日回炉 (0d)
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onGrade(2)}
                  className="rounded-xl border border-amber-300 bg-amber-50 py-2.5 px-2 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  <div>2 · 困难</div>
                  <div className="mt-0.5 font-mono-num text-[11px] font-medium text-amber-700">
                    +{intervalPreviews[2].days}d 后复现
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onGrade(3)}
                  className="rounded-xl border border-blue-300 bg-blue-50 py-2.5 px-2 text-xs font-bold text-blue-800 hover:bg-blue-100 cursor-pointer"
                >
                  <div>3 · 记住</div>
                  <div className="mt-0.5 font-mono-num text-[11px] font-medium text-blue-700">
                    +{intervalPreviews[3].days}d (S→{intervalPreviews[3].nextStability}d)
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onGrade(4)}
                  className="rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 px-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                >
                  <div>4 · 秒杀</div>
                  <div className="mt-0.5 font-mono-num text-[11px] font-medium text-emerald-600">
                    +{intervalPreviews[4].days}d (S→{intervalPreviews[4].nextStability}d)
                  </div>
                </button>
              </div>
            )}

            {pinnedIdx !== null && (
              <button
                type="button"
                onClick={() => onPinTwin(null)}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                返回原交错队列 →
              </button>
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">本卡 FSRS 记忆参数</span>
                <span className="font-mono-num text-[11px] text-slate-500">
                  遗忘次数 {activeEntry.metrics.lapses}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] py-2 px-1">
                  <div className="text-[11px] text-slate-500">当前提取率 R</div>
                  <div className="mt-0.5 text-sm font-bold font-mono-num text-blue-700">
                    {activeEntry.metrics.retrievabilityPct}%
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] py-2 px-1">
                  <div className="text-[11px] text-slate-500">稳定性 S</div>
                  <div className="mt-0.5 text-sm font-bold font-mono-num text-slate-900">
                    {activeEntry.metrics.stability}d
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-[#F8F6F1] py-2 px-1">
                  <div className="text-[11px] text-slate-500">难度系数 D</div>
                  <div className="mt-0.5 text-sm font-bold font-mono-num text-slate-900">
                    {activeEntry.metrics.difficulty.toFixed(1)}
                  </div>
                </div>
              </div>
              <FsrsCurveMiniChart
                curStability={activeEntry.metrics.stability}
                goodStability={intervalPreviews[3].nextStability}
              />
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>虚线：当前遗忘轨迹</span>
                <span className="text-blue-700 font-semibold">实线：选“记住”后稳定性跃迁</span>
              </div>
            </div>

            {activeEntry.interference && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/50 p-4 space-y-2.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-950">
                  <GitCompare className="h-4 w-4 text-amber-700 shrink-0" />
                  <span>易混概念干扰防火墙</span>
                </div>
                <div className="font-semibold text-slate-900">
                  {activeEntry.interference.cluster.title}
                </div>
                <SciText
                  as="p"
                  className="text-[11px] leading-relaxed text-slate-700"
                  text={activeEntry.interference.cluster.contrastRule}
                />
                <div className="rounded-lg border border-amber-200 bg-white p-2.5 text-[11px] text-red-800 flex items-start gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-red-600 shrink-0 mt-0.5" />
                  <span>高频扣分：{activeEntry.interference.cluster.examPitfall}</span>
                </div>
                {activeEntry.interference.twinCards.length > 0 && (
                  <div className="pt-1 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-700">
                      点击联动辨析易混双胞胎卡：
                    </div>
                    {activeEntry.interference.twinCards.map((tc) => (
                      <button
                        key={tc.idx}
                        type="button"
                        onClick={() => onPinTwin(tc.idx)}
                        className="w-full text-left rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-[11px] text-slate-800 hover:bg-amber-50 cursor-pointer"
                      >
                        <SciText text={tc.card.q} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <p className="text-sm font-bold text-emerald-700">当前筛选的 FSRS 到期记忆卡已全部过完</p>
          <p className="text-xs text-slate-500">
            可切换上方“查看全部卡片”或换为“易混干扰隔离”模式继续巩固双胞胎考点。
          </p>
        </div>
      )}
    </div>
  );
};
