import React from 'react';
import { Layers, Link2, Target } from 'lucide-react';
import { Lesson, RealExamItem } from '../../types/workbench';
import { type MappedChapterInfo } from '../../data/curriculum';
import { SciText } from '../../utils/sciText';
import { LessonDiagramThumb } from '../SubjectDiagrams';
import { SimLink } from './topologyHelpers';

export interface EdgeDetailInfo {
  edge: SimLink;
  srcLesson: Lesson | null;
  tgtLesson: Lesson | null;
  srcChaps: MappedChapterInfo[];
  tgtChaps: MappedChapterInfo[];
  examPairs: { year: number; item: RealExamItem; owner: Lesson }[];
}

interface TopologyEdgeDetailPanelProps {
  edgeDetailInfo: EdgeDetailInfo;
  onClearEdge: () => void;
  onJumpToNode: (lessonId: string) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
}

export const TopologyEdgeDetailPanel: React.FC<TopologyEdgeDetailPanelProps> = ({
  edgeDetailInfo,
  onClearEdge,
  onJumpToNode,
  onOpenRealExam,
}) => (
  <div className="divide-y divide-slate-100">
    <div className="p-4 sm:p-5 bg-blue-50/40 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800">
          <Link2 className="h-4 w-4" />
          <span>
            {edgeDetailInfo.edge.kind === 'dep'
              ? '四川高考章节前置知识依赖弧'
              : edgeDetailInfo.edge.kind === 'cross'
                ? '跨学科底层同构连接线详情'
                : edgeDetailInfo.edge.kind === 'sub'
                  ? '细分知识树节点关联详情'
                  : '知识点因果演化连接线详情'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClearEdge}
          className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
        >
          返回节点总览
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {edgeDetailInfo.srcLesson ? (
          <button
            type="button"
            onClick={() => onJumpToNode(edgeDetailInfo.srcLesson!.id)}
            className="rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:border-blue-400 cursor-pointer flex items-center gap-2"
          >
            <LessonDiagramThumb
              lessonId={edgeDetailInfo.srcLesson.id}
              subject={edgeDetailInfo.srcLesson.chain}
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500">
                {edgeDetailInfo.edge.kind === 'dep' ? '前置支撑章节' : '起点'}
              </div>
              <div className="text-xs font-bold text-blue-700 truncate">
                第{edgeDetailInfo.srcLesson.no}讲{' '}
                {edgeDetailInfo.srcLesson.short || edgeDetailInfo.srcLesson.title}
              </div>
            </div>
          </button>
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs font-bold text-slate-800">
            学科枢纽入口
          </div>
        )}

        {edgeDetailInfo.tgtLesson && (
          <button
            type="button"
            onClick={() => onJumpToNode(edgeDetailInfo.tgtLesson!.id)}
            className="rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:border-blue-400 cursor-pointer flex items-center gap-2"
          >
            <LessonDiagramThumb
              lessonId={edgeDetailInfo.tgtLesson.id}
              subject={edgeDetailInfo.tgtLesson.chain}
            />
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-500">
                {edgeDetailInfo.edge.kind === 'dep' ? '后续受支撑章节' : '终点'}
              </div>
              <div className="text-xs font-bold text-emerald-700 truncate">
                第{edgeDetailInfo.tgtLesson.no}讲{' '}
                {edgeDetailInfo.tgtLesson.short || edgeDetailInfo.tgtLesson.title}
              </div>
            </div>
          </button>
        )}
      </div>
    </div>

    <div className="max-h-[540px] overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
      {edgeDetailInfo.edge.kind === 'dep' && edgeDetailInfo.edge.supportStrength !== undefined && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-indigo-900">
              四川高考前置支撑度 · {edgeDetailInfo.edge.supportTier}
            </span>
            <span className="font-mono-num font-bold text-indigo-700">
              {Math.round(edgeDetailInfo.edge.supportStrength * 100)}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${Math.round(edgeDetailInfo.edge.supportStrength * 100)}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 font-mono-num">
            <span>
              物理引力系数{' '}
              {(0.12 + Math.pow(edgeDetailInfo.edge.supportStrength, 1.35) * 0.78).toFixed(2)}
            </span>
            <span>
              目标间距 {Math.round(285 - edgeDetailInfo.edge.supportStrength * 140)} px
            </span>
            <span>
              关联考纲分重{' '}
              {edgeDetailInfo.srcChaps.reduce((s, c) => s + c.chapter.w, 0) +
                edgeDetailInfo.tgtChaps.reduce((s, c) => s + c.chapter.w, 0)}
            </span>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-blue-200 bg-white p-3.5 space-y-1.5">
        <div className="font-bold text-slate-900">具体关联知识点脉络</div>
        <p className="leading-relaxed text-slate-700">
          <SciText text={edgeDetailInfo.edge.why} />
        </p>
      </div>

      {edgeDetailInfo.edge.crossLink && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2.5">
          <div className="font-bold text-amber-900 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5" />
            <span>
              第一性原理同构：<SciText text={edgeDetailInfo.edge.crossLink.concept} />
            </span>
          </div>
          <p className="leading-relaxed text-slate-700">
            <SciText text={edgeDetailInfo.edge.crossLink.insight} />
          </p>
          <div className="grid grid-cols-1 gap-2 rounded-lg border border-amber-200/80 bg-white p-2.5">
            <div>
              <span className="font-bold text-blue-700">
                {edgeDetailInfo.edge.crossLink.formulaMap.leftLabel}：
              </span>
              <span className="font-mono-num text-slate-800">
                <SciText text={edgeDetailInfo.edge.crossLink.formulaMap.leftExpr} />
              </span>
            </div>
            <div>
              <span className="font-bold text-emerald-700">
                {edgeDetailInfo.edge.crossLink.formulaMap.rightLabel}：
              </span>
              <span className="font-mono-num text-slate-800">
                <SciText text={edgeDetailInfo.edge.crossLink.formulaMap.rightExpr} />
              </span>
            </div>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-white p-2.5 text-emerald-900 font-medium">
            考场迁移破题术：<SciText text={edgeDetailInfo.edge.crossLink.examTransfer} />
          </div>
        </div>
      )}

      {edgeDetailInfo.examPairs.length > 0 && (
        <div className="space-y-2">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5 text-orange-700" /> 该知识链高频真题实证
          </div>
          {edgeDetailInfo.examPairs.map(({ year, item, owner }) => (
            <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-blue-700">
                  {year} 真题第 {item.no} 题（第 {owner.no} 讲）
                </span>
                {onOpenRealExam && (
                  <button
                    type="button"
                    onClick={() => onOpenRealExam(String(year), owner.id)}
                    className="font-semibold text-cyan-700 hover:underline cursor-pointer"
                  >
                    去盲做 →
                  </button>
                )}
              </div>
              <p className="text-slate-800 line-clamp-2 leading-relaxed">
                <SciText text={item.q} />
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
);
