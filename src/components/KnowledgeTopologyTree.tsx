import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  LESSONS,
  LESSON_MAP,
  SUBJECTS,
  getLessonChapters,
  getLessonConnections,
  type LessonConnections,
} from '../data/curriculum';
import {
  SecondaryAtomNode,
  TertiaryFormulaNode,
  getLessonDeepBranches,
  getSubjectTopologyStats,
} from '../data/deepTopology';
import { useExamBank } from '../data/examBank';
import { getLessonDeepGuide } from '../data/lessonEnrichment';
import {
  Lesson,
  RealExamItem,
  SichuanDrillItem,
  SubjectKey,
  WorkbenchState,
} from '../types/workbench';
import {
  TopologyCanvas,
  type TopologyCanvasHandle,
} from './topology/TopologyCanvas';
import { TopologyInspector } from './topology/TopologyInspector';
import { TopologyToolbar } from './topology/TopologyToolbar';
import {
  MasteryFilter,
  SimLink,
  TopologyDepth,
  TreeScope,
  buildGraphData,
  buildMasteryMap,
  computeExamRelevance,
  computeTopologyHeat,
  summarizeConceptLine,
} from './topology/topologyHelpers';

interface KnowledgeTopologyTreeProps {
  state: WorkbenchState;
  initialLessonId?: string | null;
  onSelectLesson: (id: string) => void;
  onToggleLessonDone: (id: string) => void;
  onTogglePoint?: (chapId: string, ptIdx: number) => void;
  onAnswerDrill?: (item: SichuanDrillItem, pickedIdx: number) => void;
  onAnswerRealMcq?: (item: RealExamItem, year: number, picked: number | number[]) => void;
  onOpenRealExam?: (year: string, lessonId: string) => void;
  onOpenSyllabus?: (subj: SubjectKey) => void;
  onScopeChange?: (scope: 'all' | SubjectKey) => void;
  onActiveSubjectChange?: (subj: SubjectKey) => void;
}

export const KnowledgeTopologyTree: React.FC<KnowledgeTopologyTreeProps> = React.memo(
  ({
    state,
    initialLessonId,
    onSelectLesson,
    onToggleLessonDone,
    onTogglePoint,
    onAnswerDrill,
    onAnswerRealMcq,
    onOpenRealExam,
    onOpenSyllabus,
    onScopeChange,
    onActiveSubjectChange,
  }) => {
    const { bank } = useExamBank();
    const [scope, setScope] = useState<TreeScope>('all');
    const [depth, setDepth] = useState<TopologyDepth>(1);
    const [masteryFilter, setMasteryFilter] = useState<MasteryFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [collapsedSubjects, setCollapsedSubjects] = useState<Record<string, boolean>>({});
    const [expandedLessonIds, setExpandedLessonIds] = useState<Record<string, boolean>>(() => {
      const initId = initialLessonId && LESSON_MAP[initialLessonId] ? initialLessonId : 'p1';
      return { [initId]: true };
    });
    const [expandedBranchIds, setExpandedBranchIds] = useState<Record<string, boolean>>({});
    const [showDependencies, setShowDependencies] = useState(false);

    // Consolidated inspector UI state (keeps hook count <= 10 cleanly)
    const [inspectorState, setInspectorState] = useState<{
      tab: 'overview' | 'atoms' | 'links';
      expandedExamKey: string | null;
      blindExam: boolean;
      multiDraft: Record<string, number[]>;
      branchFilterByLesson: { lessonId: string; branchId: string | null };
      showAllExamsLessonId: string | null;
      selectedEdgeId: string | null;
      selectedBranch: SecondaryAtomNode | null;
      selectedAtom: TertiaryFormulaNode | null;
    }>({
      tab: 'overview',
      expandedExamKey: null,
      blindExam: false,
      multiDraft: {},
      branchFilterByLesson: { lessonId: '', branchId: null },
      showAllExamsLessonId: null,
      selectedEdgeId: null,
      selectedBranch: null,
      selectedAtom: null,
    });

    const canvasRef = useRef<TopologyCanvasHandle | null>(null);
    const inspectorRef = useRef<HTMLDivElement | null>(null);
    const subjectStats = useMemo(() => getSubjectTopologyStats(), []);

    const masteryMap = useMemo(() => buildMasteryMap(state), [state]);

    const masteryCounts = useMemo(() => {
      const counts = { mastered: 0, in_progress: 0, weak: 0, unstarted: 0 };
      LESSONS.forEach((l) => {
        const st = masteryMap[l.id]?.status;
        if (st) counts[st] += 1;
      });
      return counts;
    }, [masteryMap]);

    const { lessonHeatMap, subjectHeatMap, drillSummary } = useMemo(
      () => computeTopologyHeat(state, masteryMap, bank),
      [state, masteryMap, bank]
    );

    const connCache = useMemo(() => {
      const map: Record<string, LessonConnections> = {};
      LESSONS.forEach((l) => {
        map[l.id] = getLessonConnections(l.id, bank?.realExams);
      });
      return map;
    }, [bank]);

    const lessonBranchStatsMap = useMemo(() => {
      const map: Record<string, { branchCount: number; atomTotal: number }> = {};
      LESSONS.forEach((l) => {
        const brs = getLessonDeepBranches(l);
        map[l.id] = {
          branchCount: brs.length,
          atomTotal: brs.reduce((acc, b) => acc + b.atoms.length, 0),
        };
      });
      return map;
    }, []);

    const examRelevanceMap = useMemo(() => computeExamRelevance(connCache), [connCache]);

    const defaultSelectedId = useMemo(() => {
      if (initialLessonId && LESSON_MAP[initialLessonId]) return initialLessonId;
      const activeWeak = LESSONS.find((l) => masteryMap[l.id]?.status === 'weak');
      if (activeWeak) return activeWeak.id;
      const activeProg = LESSONS.find((l) => masteryMap[l.id]?.status === 'in_progress');
      if (activeProg) return activeProg.id;
      return LESSONS[0]?.id || 'p1';
    }, [initialLessonId, masteryMap]);

    const [selectedLessonId, setSelectedLessonId] = useState<string>(defaultSelectedId);

    const lessonIntuitionMap = useMemo(() => {
      const map: Record<string, string> = {};
      LESSONS.forEach((l) => {
        const guide = getLessonDeepGuide(l.id, l.chain);
        const raw = guide.firstPrinciple || l.nail || l.sub;
        map[l.id] = summarizeConceptLine(raw, 17);
      });
      return map;
    }, []);

    const selectedLesson = LESSON_MAP[selectedLessonId] || LESSONS[0];
    const selectedMastery = selectedLesson ? masteryMap[selectedLesson.id] : undefined;
    const selectedConns = selectedLesson ? connCache[selectedLesson.id] : undefined;
    const selectedDeepGuide = useMemo(
      () => (selectedLesson ? getLessonDeepGuide(selectedLesson.id, selectedLesson.chain) : null),
      [selectedLesson]
    );
    const selectedBranches = useMemo(
      () => (selectedLesson ? getLessonDeepBranches(selectedLesson) : []),
      [selectedLesson]
    );
    const selectedChapters = useMemo(
      () => (selectedLesson ? getLessonChapters(selectedLesson.id) : []),
      [selectedLesson]
    );

    const graphData = useMemo(
      () =>
        buildGraphData(
          scope,
          depth,
          collapsedSubjects,
          expandedLessonIds,
          expandedBranchIds,
          false,
          showDependencies
        ),
      [scope, depth, collapsedSubjects, expandedLessonIds, expandedBranchIds, showDependencies]
    );

    const linkById = useMemo(() => {
      const m: Record<string, SimLink> = {};
      graphData.links.forEach((l) => {
        m[l.id] = l;
      });
      return m;
    }, [graphData]);

    const { nodeDepthMap, weakNodeIds } = useMemo(() => {
      const depths: Record<string, number> = {};
      const weaks = new Set<string>();
      graphData.nodes.forEach((n) => {
        if (n.kind === 'subject') {
          depths[n.id] = subjectHeatMap[n.subjectKey]?.avgDepth ?? 0;
        } else if (n.kind === 'lesson' && n.lesson) {
          const lh = lessonHeatMap[n.lesson.id];
          depths[n.id] = lh?.depthScore ?? 0;
          if (lh?.isWeakHeat) weaks.add(n.id);
        } else if (n.kind === 'branch' && n.branch) {
          const lh = lessonHeatMap[n.branch.lessonId];
          depths[n.id] = lh?.depthScore ?? 0;
          if (lh?.isWeakHeat) weaks.add(n.id);
        } else if (n.kind === 'atom' && n.atom) {
          const lh = lessonHeatMap[n.atom.lessonId];
          const ptVal =
            n.atom.chapId !== undefined && n.atom.ptIdx !== undefined
              ? state.pts[`${n.atom.chapId}:${n.atom.ptIdx}`] || 0
              : 0;
          const ptDepth = ptVal === 2 ? 1 : ptVal === 1 ? 0.52 : 0;
          depths[n.id] =
            ptVal > 0 ? Math.max(ptDepth, (lh?.depthScore ?? 0) * 0.85) : (lh?.depthScore ?? 0) * 0.72;
          if (lh?.isWeakHeat) weaks.add(n.id);
        }
      });
      return { nodeDepthMap: depths, weakNodeIds: weaks };
    }, [graphData.nodes, lessonHeatMap, subjectHeatMap, state.pts]);

    const selectedEdge = inspectorState.selectedEdgeId
      ? linkById[inspectorState.selectedEdgeId] || null
      : null;

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const isFilterActive = masteryFilter !== 'all' || normalizedQuery.length > 0;

    const doesLessonMatch = useCallback(
      (l: Lesson) => {
        const m = masteryMap[l.id];
        if (masteryFilter !== 'all' && m?.status !== masteryFilter) return false;
        if (normalizedQuery) {
          const branchesText = getLessonDeepBranches(l)
            .map(
              (b) =>
                `${b.label} ${b.textbookRef.book} ${b.textbookRef.pages} ${b.atoms
                  .map(
                    (a) =>
                      `${a.label} ${a.formula} ${a.applicationRule} ${a.textbookRef.pages} ${a.visualPlaceholder.slotTag} ${a.highFreqExams.examTags.join(' ')} ${a.highFreqExams.sichuanFocus} ${a.highFreqExams.linkedYears.join(' ')}`
                  )
                  .join(' ')}`
            )
            .join(' ');
          const hay = `${l.no} ${l.title} ${l.short || ''} ${l.sub} ${SUBJECTS[l.chain].name} ${branchesText}`.toLowerCase();
          if (!hay.includes(normalizedQuery)) return false;
        }
        return true;
      },
      [masteryFilter, masteryMap, normalizedQuery]
    );

    const matchedLessons = useMemo(
      () => LESSONS.filter((l) => (scope === 'all' || l.chain === scope) && doesLessonMatch(l)),
      [scope, doesLessonMatch]
    );

    const highlightSets = useMemo(() => {
      const activeNodes = new Set<string>();
      const activeEdges = new Set<string>();
      const edgeRelationByNode: Record<string, 'incoming' | 'outgoing' | 'cross' | 'edge-end'> = {};

      if (selectedEdge) {
        activeNodes.add(selectedEdge.sourceId);
        activeNodes.add(selectedEdge.targetId);
        activeEdges.add(selectedEdge.id);
        edgeRelationByNode[selectedEdge.sourceId] = 'edge-end';
        edgeRelationByNode[selectedEdge.targetId] = 'edge-end';
        return { activeNodes, activeEdges, edgeRelationByNode };
      }

      if (!selectedLesson) return { activeNodes, activeEdges, edgeRelationByNode };
      activeNodes.add(selectedLesson.id);
      const activeLessonBranches = new Set<string>(
        getLessonDeepBranches(selectedLesson).map((b) => b.id)
      );
      if (inspectorState.selectedBranch) activeNodes.add(inspectorState.selectedBranch.id);
      if (inspectorState.selectedAtom) {
        activeNodes.add(inspectorState.selectedAtom.branchId);
        activeNodes.add(inspectorState.selectedAtom.id);
      }

      graphData.links.forEach((lk) => {
        const touchesLesson = lk.sourceId === selectedLesson.id || lk.targetId === selectedLesson.id;
        const touchesBranch =
          lk.kind === 'sub' &&
          (activeLessonBranches.has(lk.sourceId) || activeLessonBranches.has(lk.targetId));
        const touchesSelectedBranch =
          inspectorState.selectedBranch &&
          (lk.sourceId === inspectorState.selectedBranch.id ||
            lk.targetId === inspectorState.selectedBranch.id);
        const touchesSelectedAtom =
          inspectorState.selectedAtom &&
          (lk.sourceId === inspectorState.selectedAtom.branchId ||
            lk.targetId === inspectorState.selectedAtom.id);

        if (touchesLesson) {
          activeEdges.add(lk.id);
          const peer = lk.sourceId === selectedLesson.id ? lk.targetId : lk.sourceId;
          activeNodes.add(peer);
          if (lk.kind === 'cross') {
            edgeRelationByNode[peer] = 'cross';
          } else if (lk.kind === 'causal' || lk.kind === 'dep') {
            edgeRelationByNode[peer] = lk.targetId === selectedLesson.id ? 'incoming' : 'outgoing';
          }
        } else if (touchesBranch || touchesSelectedBranch || touchesSelectedAtom) {
          activeEdges.add(lk.id);
          activeNodes.add(lk.sourceId);
          activeNodes.add(lk.targetId);
        }
      });

      return { activeNodes, activeEdges, edgeRelationByNode };
    }, [
      selectedEdge,
      selectedLesson,
      inspectorState.selectedBranch,
      inspectorState.selectedAtom,
      graphData.links,
    ]);

    const handleScopeSelect = useCallback(
      (nextScope: TreeScope) => {
        setScope(nextScope);
        onScopeChange?.(nextScope);
        setInspectorState((p) => ({
          ...p,
          selectedEdgeId: null,
          selectedBranch: null,
          selectedAtom: null,
        }));
        if (nextScope === 'all') {
          setDepth(1);
        } else {
          setDepth((prev) => (prev < 2 ? 2 : prev));
          const firstInSubj = LESSONS.find((l) => l.chain === nextScope);
          if (firstInSubj && selectedLesson?.chain !== nextScope) {
            setSelectedLessonId(firstInSubj.id);
            setExpandedLessonIds((p) => ({ ...p, [firstInSubj.id]: true }));
          }
          onActiveSubjectChange?.(nextScope);
        }
      },
      [onScopeChange, onActiveSubjectChange, selectedLesson?.chain]
    );

    const toggleLessonExpand = useCallback((lessonId: string) => {
      setExpandedLessonIds((prev) => ({ ...prev, [lessonId]: !prev[lessonId] }));
    }, []);

    const toggleBranchExpand = useCallback((branchId: string) => {
      setExpandedBranchIds((prev) => ({ ...prev, [branchId]: !prev[branchId] }));
    }, []);

    const handleFocusKnowledgeNode = useCallback(
      (
        kind: 'lesson' | 'branch' | 'atom',
        opts: { lessonId: string; branch?: SecondaryAtomNode; atom?: TertiaryFormulaNode }
      ) => {
        const { lessonId, branch, atom } = opts;
        const targetLesson = LESSON_MAP[lessonId];
        if (!targetLesson) return;

        const primaryId =
          kind === 'atom' && atom ? atom.id : kind === 'branch' && branch ? branch.id : lessonId;

        setSelectedLessonId(lessonId);
        onActiveSubjectChange?.(targetLesson.chain);
        setInspectorState((p) => ({
          ...p,
          selectedEdgeId: null,
          selectedBranch: kind === 'branch' && branch ? branch : null,
          selectedAtom: kind === 'atom' && atom ? atom : null,
          expandedExamKey: null,
          tab: kind !== 'lesson' ? 'atoms' : p.tab,
        }));

        const childIds: string[] = [];
        let willExpandGraph = false;

        if (kind === 'lesson') {
          getLessonDeepBranches(targetLesson).forEach((b) => childIds.push(b.id));
          if (depth === 1) {
            const alreadyOnlyThis =
              !!expandedLessonIds[lessonId] &&
              Object.keys(expandedLessonIds).filter((k) => expandedLessonIds[k]).length === 1;
            if (!alreadyOnlyThis) {
              willExpandGraph = true;
              setExpandedLessonIds({ [lessonId]: true });
            }
          }
        } else if (kind === 'branch' && branch) {
          childIds.push(lessonId, ...branch.atoms.map((a) => a.id));
          if (depth < 3 && !expandedBranchIds[branch.id]) {
            willExpandGraph = true;
            setExpandedBranchIds((prev) => ({ ...prev, [branch.id]: true }));
          }
          if (depth === 1 && !expandedLessonIds[lessonId]) {
            willExpandGraph = true;
            setExpandedLessonIds((prev) => ({ ...prev, [lessonId]: true }));
          }
        } else if (kind === 'atom' && atom) {
          childIds.push(atom.branchId, atom.lessonId);
        }

        if (willExpandGraph) {
          canvasRef.current?.scheduleFocusOnLayout(primaryId, childIds);
        } else {
          canvasRef.current?.reheatClusterPhysics();
          window.requestAnimationFrame(() => {
            canvasRef.current?.focusClusterInView(primaryId, childIds);
          });
        }
      },
      [depth, expandedLessonIds, expandedBranchIds, onActiveSubjectChange]
    );

    const handleJumpToNode = useCallback(
      (lessonId: string) => {
        const target = LESSON_MAP[lessonId];
        if (!target) return;
        const childIds = getLessonDeepBranches(target).map((b) => b.id);
        canvasRef.current?.scheduleFocusOnLayout(lessonId, childIds);
        setSelectedLessonId(lessonId);
        onActiveSubjectChange?.(target.chain);
        setInspectorState((p) => ({
          ...p,
          selectedEdgeId: null,
          selectedBranch: null,
          selectedAtom: null,
          expandedExamKey: null,
        }));
        setExpandedLessonIds((p) => ({ ...p, [lessonId]: true }));
        if (scope !== 'all' && scope !== target.chain) {
          setScope(target.chain);
          setDepth((d) => (d < 2 ? 2 : d));
        } else if (scope === 'all' && collapsedSubjects[target.chain]) {
          setCollapsedSubjects((p) => ({ ...p, [target.chain]: false }));
        } else {
          window.setTimeout(() => {
            canvasRef.current?.focusClusterInView(lessonId, childIds);
          }, 90);
        }
      },
      [scope, collapsedSubjects, onActiveSubjectChange]
    );

    const handleSelectEdge = useCallback((edge: SimLink) => {
      setInspectorState((p) => ({
        ...p,
        selectedEdgeId: edge.id,
        selectedBranch: null,
        selectedAtom: null,
        expandedExamKey: null,
      }));
    }, []);

    const edgeDetailInfo = useMemo(() => {
      if (!selectedEdge) return null;
      const srcLesson = LESSON_MAP[selectedEdge.sourceId] || null;
      const tgtLesson = LESSON_MAP[selectedEdge.targetId] || null;
      const srcChaps = srcLesson ? getLessonChapters(srcLesson.id) : [];
      const tgtChaps = tgtLesson ? getLessonChapters(tgtLesson.id) : [];

      const examPairs: { year: number; item: RealExamItem; owner: Lesson }[] = [];
      const seenExamIds = new Set<string>();
      [srcLesson, tgtLesson].forEach((les) => {
        if (!les) return;
        (connCache[les.id]?.allRealItems || []).slice(0, 3).forEach((entry) => {
          if (!seenExamIds.has(entry.item.id)) {
            seenExamIds.add(entry.item.id);
            examPairs.push({ year: entry.year, item: entry.item, owner: les });
          }
        });
      });

      return { edge: selectedEdge, srcLesson, tgtLesson, srcChaps, tgtChaps, examPairs };
    }, [selectedEdge, connCache]);

    const totalBranchCount = useMemo(
      () =>
        scope === 'all'
          ? Object.values(subjectStats).reduce((a, b) => a + b.branches, 0)
          : subjectStats[scope].branches,
      [scope, subjectStats]
    );

    const totalAtomCount = useMemo(
      () =>
        scope === 'all'
          ? Object.values(subjectStats).reduce((a, b) => a + b.atoms, 0)
          : subjectStats[scope].atoms,
      [scope, subjectStats]
    );

    if (!selectedLesson || !selectedMastery || !selectedConns || !selectedDeepGuide) {
      return null;
    }

    const activeBranchFilterId =
      inspectorState.branchFilterByLesson.lessonId === selectedLesson.id
        ? inspectorState.branchFilterByLesson.branchId
        : null;

    return (
      <div className="space-y-4">
        <TopologyToolbar
          scope={scope}
          depth={depth}
          masteryFilter={masteryFilter}
          searchQuery={searchQuery}
          subjectStats={subjectStats}
          masteryCounts={masteryCounts}
          totalBranchCount={totalBranchCount}
          totalAtomCount={totalAtomCount}
          matchedLessons={matchedLessons}
          selectedLesson={selectedLesson}
          selectedConns={selectedConns}
          selectedBranches={selectedBranches}
          firstPrinciple={selectedDeepGuide.firstPrinciple}
          mutationPath={selectedDeepGuide.mutationPath}
          onScopeSelect={handleScopeSelect}
          onChangeDepth={(d) => {
            if (scope === 'all' && d === 3) setScope(selectedLesson.chain);
            setDepth(d);
          }}
          onChangeMasteryFilter={setMasteryFilter}
          onChangeSearchQuery={setSearchQuery}
          onJumpToNode={handleJumpToNode}
        />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 items-start">
          <TopologyCanvas
            ref={canvasRef}
            graphData={graphData}
            scope={scope}
            depth={depth}
            showDependencies={showDependencies}
            onToggleDependencies={() => {
              setInspectorState((p) => ({ ...p, selectedEdgeId: null }));
              setShowDependencies((v) => !v);
            }}
            selectedEdgeId={inspectorState.selectedEdgeId}
            selectedEdge={selectedEdge}
            highlightSets={highlightSets}
            nodeDepthMap={nodeDepthMap}
            weakNodeIds={weakNodeIds}
            selectedLesson={selectedLesson}
            selectedBranch={inspectorState.selectedBranch}
            selectedAtom={inspectorState.selectedAtom}
            selectedBranches={selectedBranches}
            collapsedSubjects={collapsedSubjects}
            expandedLessonIds={expandedLessonIds}
            expandedBranchIds={expandedBranchIds}
            subjectStats={subjectStats}
            subjectHeatMap={subjectHeatMap}
            lessonHeatMap={lessonHeatMap}
            masteryMap={masteryMap}
            examRelevanceMap={examRelevanceMap}
            connCache={connCache}
            lessonBranchStatsMap={lessonBranchStatsMap}
            lessonIntuitionMap={lessonIntuitionMap}
            doesLessonMatch={doesLessonMatch}
            isFilterActive={isFilterActive}
            pts={state.pts}
            drillSummary={drillSummary}
            onClearSelection={() =>
              setInspectorState((p) => ({
                ...p,
                selectedEdgeId: null,
                selectedBranch: null,
                selectedAtom: null,
              }))
            }
            onSelectEdge={handleSelectEdge}
            onFocusKnowledgeNode={handleFocusKnowledgeNode}
            onToggleSubjectCollapse={(sk) =>
              setCollapsedSubjects((p) => ({ ...p, [sk]: !p[sk] }))
            }
            onToggleLessonExpand={toggleLessonExpand}
            onSelectLessonOnly={setSelectedLessonId}
            onScrollToInspectorOnMobile={() => {
              if (window.innerWidth < 1280 && inspectorRef.current) {
                inspectorRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }
            }}
          />

          <TopologyInspector
            inspectorRef={inspectorRef}
            state={state}
            edgeDetailInfo={edgeDetailInfo}
            selectedLesson={selectedLesson}
            selectedMastery={selectedMastery}
            selectedConns={selectedConns}
            selectedDeepGuide={selectedDeepGuide}
            selectedBranches={selectedBranches}
            selectedChapters={selectedChapters}
            selectedBranch={inspectorState.selectedBranch}
            selectedAtom={inspectorState.selectedAtom}
            expandedLessonIds={expandedLessonIds}
            expandedBranchIds={expandedBranchIds}
            depth={depth}
            inspectorTab={inspectorState.tab}
            expandedExamKey={inspectorState.expandedExamKey}
            blindExamInInspector={inspectorState.blindExam}
            multiDraft={inspectorState.multiDraft}
            inspectorBranchFilterId={activeBranchFilterId}
            showAllInspectorExams={inspectorState.showAllExamsLessonId === selectedLesson.id}
            linkById={linkById}
            onClearEdge={() => setInspectorState((p) => ({ ...p, selectedEdgeId: null }))}
            onClearAtom={() => setInspectorState((p) => ({ ...p, selectedAtom: null }))}
            onChangeInspectorTab={(tab) => setInspectorState((p) => ({ ...p, tab }))}
            onToggleExamExpand={(key) =>
              setInspectorState((p) => ({ ...p, expandedExamKey: key }))
            }
            onToggleBlindExam={() =>
              setInspectorState((p) => ({ ...p, blindExam: !p.blindExam }))
            }
            onToggleMultiDraft={(itemId, oi) =>
              setInspectorState((p) => {
                const cur = p.multiDraft[itemId] || [];
                const next = cur.includes(oi)
                  ? cur.filter((x) => x !== oi)
                  : [...cur, oi].sort((a, b) => a - b);
                return { ...p, multiDraft: { ...p.multiDraft, [itemId]: next } };
              })
            }
            onChangeBranchFilter={(branchId) =>
              setInspectorState((p) => ({
                ...p,
                branchFilterByLesson: { lessonId: selectedLesson.id, branchId },
              }))
            }
            onToggleShowAllExams={() =>
              setInspectorState((p) => ({
                ...p,
                showAllExamsLessonId:
                  p.showAllExamsLessonId === selectedLesson.id ? null : selectedLesson.id,
              }))
            }
            onExpandBranchInGraph={(br) => {
              setDepth((d) => (d < 2 ? 2 : d));
              setExpandedLessonIds((p) => ({ ...p, [br.lessonId]: true }));
              toggleBranchExpand(br.id);
              setInspectorState((p) => ({ ...p, selectedBranch: br }));
            }}
            onSelectAtomInTab={(atom, br) =>
              setInspectorState((p) => ({ ...p, selectedAtom: atom, selectedBranch: br }))
            }
            onSelectEdge={handleSelectEdge}
            onJumpToNode={handleJumpToNode}
            onSelectLesson={onSelectLesson}
            onToggleLessonExpand={toggleLessonExpand}
            onToggleLessonDone={onToggleLessonDone}
            onTogglePoint={onTogglePoint}
            onAnswerDrill={onAnswerDrill}
            onAnswerRealMcq={onAnswerRealMcq}
            onOpenRealExam={onOpenRealExam}
            onOpenSyllabus={onOpenSyllabus}
          />
        </div>
      </div>
    );
  }
);
