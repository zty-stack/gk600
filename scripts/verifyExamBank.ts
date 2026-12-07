import {
  ALL_SUBJECT_KEYS,
  PROVENANCE_LABELS,
  cleanExamStemForSimilarity,
  computeExamStemSimilarity,
  getBaseMergedRealExams,
  normalizeExamNo,
  normalizeProvenance,
} from '../src/data/examTemplateGenerator';
import { CHAPTER_MAP, LESSON_SUMMARY_MAP } from '../src/data/meta';
import type { SubjectKey } from '../src/types/workbench';

function main() {
  const papers = getBaseMergedRealExams();
  const errors: string[] = [];
  const noSet = new Set<string>();

  let totalItems = 0;
  let stemDupPairs = 0;

  console.log('=== 750 作战台 · 真题库一致性校验 ===\n');
  console.log('年份 × 科目 × 题数 × 来源分布：');

  const years = Object.keys(papers).sort((a, b) => Number(b) - Number(a));
  years.forEach((yr) => {
    const paper = papers[yr];
    if (!paper) return;
    const bySubj: Record<SubjectKey, number> = {
      chinese: 0,
      math: 0,
      english: 0,
      phy: 0,
      chem: 0,
      bio: 0,
    };
    const provCounts: Record<string, number> = {};
    const stemsBySubj: Record<string, { id: string; q: string; opts?: string[] }[]> = {};

    paper.items.forEach((it) => {
      totalItems += 1;
      bySubj[it.subj] = (bySubj[it.subj] || 0) + 1;
      const prov = normalizeProvenance(it, { year: yr });
      provCounts[prov] = (provCounts[prov] || 0) + 1;

      const noKey = `${yr}|${it.subj}|${normalizeExamNo(it.no)}`;
      if (noSet.has(noKey)) {
        errors.push(`题号冲突: ${noKey} (id=${it.id}, no=${it.no})`);
      }
      noSet.add(noKey);

      if (!it.q || !it.q.trim()) {
        errors.push(`空题干: ${yr} ${it.id}`);
      }

      if (it.type !== 'open') {
        const optsLen = it.opts?.length || 0;
        if (optsLen < 2) {
          errors.push(`非主观题选项不足 2 项: ${yr} ${it.id} (opts=${optsLen})`);
        } else if (typeof it.a === 'number') {
          if (it.a < 0 || it.a >= optsLen) {
            errors.push(`单选答案越界: ${yr} ${it.id} (a=${it.a}, opts=${optsLen})`);
          }
        } else if (Array.isArray(it.a)) {
          const bad = it.a.some((idx) => typeof idx !== 'number' || idx < 0 || idx >= optsLen);
          if (bad || it.a.length === 0) {
            errors.push(`多选答案越界: ${yr} ${it.id} (a=${JSON.stringify(it.a)}, opts=${optsLen})`);
          }
        } else {
          errors.push(`非主观题答案类型异常: ${yr} ${it.id}`);
        }
      }

      if (it.lesson && !LESSON_SUMMARY_MAP[it.lesson]) {
        errors.push(`无效 lesson 引用: ${yr} ${it.id} -> ${it.lesson}`);
      }
      if (it.chapId && !CHAPTER_MAP[it.chapId]) {
        errors.push(`无效 chapId 引用: ${yr} ${it.id} -> ${it.chapId}`);
      }

      const arr = (stemsBySubj[it.subj] ||= []);
      for (const prev of arr) {
        const sim = computeExamStemSimilarity(prev.q, it.q);
        if (sim >= 0.9) {
          // If both have options and share 0 options (e.g. cloze blanks sharing a sentence), skip counting as duplicate
          const prevOpts = new Set((prev.opts || []).map(cleanExamStemForSimilarity));
          const curOpts = it.opts || [];
          const sharedOpts = curOpts.filter((o) => prevOpts.has(cleanExamStemForSimilarity(o))).length;
          if (!(prev.opts?.length && curOpts.length && sharedOpts === 0)) {
            stemDupPairs += 1;
            errors.push(`同 year+subj 题干高重复 (${(sim * 100).toFixed(1)}%): ${yr} ${it.subj} ${prev.id} vs ${it.id}`);
          }
        }
      }
      arr.push({ id: it.id, q: it.q, opts: it.opts });
    });

    const subjLine = ALL_SUBJECT_KEYS.map((sk) => `${sk}:${bySubj[sk]}`).join(' | ');
    const provLine = Object.entries(provCounts)
      .map(([p, c]) => `${PROVENANCE_LABELS[p as keyof typeof PROVENANCE_LABELS] || p}:${c}`)
      .join(' / ');
    console.log(`${yr} (${paper.items.length}题) => ${subjLine}  [${provLine}]`);
  });

  const dupRatePct = totalItems > 0 ? (stemDupPairs / totalItems) * 100 : 0;
  console.log(`\n总题数: ${totalItems} | 疑似重复题干对: ${stemDupPairs} (${dupRatePct.toFixed(2)}%)`);

  if (dupRatePct >= 2) {
    errors.push(`同 year+subj 题干重复率超标: ${dupRatePct.toFixed(2)}% >= 2%`);
  }

  // Verify specific collisions noted in spec
  const q1No = Object.values(papers)
    .flatMap((p) => p.items)
    .filter((it) => it.no === '全国I语 17');
  const q3No = Object.values(papers)
    .flatMap((p) => p.items)
    .filter((it) => it.no === '全国III语 17');
  if (q1No.length !== 1) errors.push(`全国I语 17 应仅剩 1 条，实际 ${q1No.length} 条`);
  if (q3No.length !== 1) errors.push(`全国III语 17 应仅剩 1 条，实际 ${q3No.length} 条`);

  if (errors.length > 0) {
    console.error('\n校验失败，发现以下问题:');
    errors.forEach((e) => console.error(` - ${e}`));
    process.exit(1);
  }

  console.log('\nPASS: 所有真题库结构、题号唯一性、答案越界、归属引用与去重校验均通过。');
}

main();
