import React from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Layers,
  Settings,
  Target,
} from 'lucide-react';

export type RouteId =
  | 'today'
  | 'learn'
  | 'practice'
  | 'review'
  | 'exam'
  | 'settings';

export type LearnSubTab = 'lesson' | 'tree' | 'diag' | 'principles';
export type PracticeSubTab = 'real' | 'genes' | 'solver' | 'trend';
export type ReviewSubTab = 'cards' | 'mistakes' | 'immunity' | 'kc';
export type ExamSubTab = 'strategy' | 'sim' | 'plan';
export type SettingsSubTab = 'profile' | 'data' | 'about';

export interface RouteMeta {
  title: string;
  sub: string;
}

export const NAV_ITEMS: {
  id: RouteId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'today', label: '今日作战', icon: Calendar },
  { id: 'learn', label: '讲授与图谱', icon: BookOpen },
  { id: 'practice', label: '真题与变式', icon: Target },
  { id: 'review', label: '记忆与复盘', icon: Layers },
  { id: 'exam', label: '考场与推演', icon: Clock },
  { id: 'settings', label: '设置与数据', icon: Settings },
];

export const ROUTE_META: Record<RouteId, RouteMeta> = {
  today: {
    title: '今日作战',
    sub: '单主线节奏推进 · 极简专注计时 · 提分性价比直达',
  },
  learn: {
    title: '讲授与知识图谱',
    sub: '三段式精讲（读懂 / 自查 / 练透） · 知识拓扑 · 考纲诊断与第一性原理',
  },
  practice: {
    title: '真题、母题与表达',
    sub: '四川与全国卷真题/模考 · 36 母题六轴变式 · 采分阅卷 · 学科校验 · 表达与考情',
  },
  review: {
    title: '记忆调度与错因复盘',
    sub: 'FSRS 到期队列 · 错题四档评级 · 六大因果阻断免疫 · KC 遥测与错因底座',
  },
  exam: {
    title: '考场策略与仿真',
    sub: '分科分钟预算与止损线 · 限时套题训练 · 双轨分数推演',
  },
  settings: {
    title: '设置与数据安全',
    sub: '基线目标与冲刺日历 · JSON 差异导入/快照回滚/安全重置 · 安装与说明',
  },
};

export interface ResolvedNavTarget {
  route: RouteId;
  learnSub?: LearnSubTab;
  practiceSub?: PracticeSubTab;
  reviewSub?: ReviewSubTab;
  examSub?: ExamSubTab;
  settingsSub?: SettingsSubTab;
  diagSub?: 'diag' | 'syllabus' | 'twin';
  realMode?: 'sichuan' | 'real' | 'municipal';
  known: boolean;
}

export function resolveNavigationTarget(raw: string): ResolvedNavTarget {
  const key = raw.trim().toLowerCase();
  switch (key) {
    case 'today':
      return { route: 'today', known: true };
    case 'learn':
    case 'teach':
    case 'onepager':
      return { route: 'learn', learnSub: 'lesson', known: true };
    case 'learn:tree':
      return { route: 'learn', learnSub: 'tree', known: true };
    case 'principles':
    case 'learn:principles':
      return { route: 'learn', learnSub: 'principles', known: true };
    case 'diag':
    case 'learn:diag':
      return { route: 'learn', learnSub: 'diag', diagSub: 'diag', known: true };
    case 'diag:syllabus':
      return { route: 'learn', learnSub: 'diag', diagSub: 'syllabus', known: true };
    case 'diag:twin':
      return { route: 'learn', learnSub: 'diag', diagSub: 'twin', known: true };
    case 'practice':
    case 'real':
      return { route: 'practice', practiceSub: 'real', known: true };
    case 'genes':
    case 'variants':
    case 'practice:genes':
      return { route: 'practice', practiceSub: 'genes', known: true };
    case 'solver':
    case 'practice:solver':
      return { route: 'practice', practiceSub: 'solver', known: true };
    case 'expression':
    case 'expression:trend':
    case 'trend':
    case 'practice:trend':
      return { route: 'practice', practiceSub: 'trend', known: true };
    case 'review':
    case 'cards':
      return { route: 'review', reviewSub: 'cards', known: true };
    case 'mistakes':
    case 'review:mistakes':
      return { route: 'review', reviewSub: 'mistakes', known: true };
    case 'cards:immunity':
    case 'immunity':
    case 'review:immunity':
      return { route: 'review', reviewSub: 'immunity', known: true };
    case 'review:kc':
    case 'review:playback':
    case 'review:network':
    case 'kc':
      return { route: 'review', reviewSub: 'kc', known: true };
    case 'exam':
    case 'strategy':
    case 'exam:strategy':
      return { route: 'exam', examSub: 'strategy', known: true };
    case 'sim':
    case 'exam:sim':
      return { route: 'exam', examSub: 'sim', known: true };
    case 'plan':
    case 'exam:plan':
      return { route: 'exam', examSub: 'plan', known: true };
    case 'settings':
    case 'settings:profile':
      return { route: 'settings', settingsSub: 'profile', known: true };
    case 'settings:data':
      return { route: 'settings', settingsSub: 'data', known: true };
    case 'settings:about':
      return { route: 'settings', settingsSub: 'about', known: true };
    default:
      return { route: 'today', known: false };
  }
}
