import fs from 'fs';
import path from 'path';
import {
  ALL_SUBJECT_KEYS,
  auditExamCoverageMatrix,
  generateSichuanExamTemplates,
  mergeRealExamsWithInjected,
} from '../src/data/examTemplateGenerator';
import { REAL_EXAMS } from '../src/data/curriculum';

const isFullMode = process.argv.includes('--full');
const mode = isFullMode ? 'full_matrix' : 'fill_gaps';

const beforeAudit = auditExamCoverageMatrix(REAL_EXAMS);
const generated = generateSichuanExamTemplates({ mode });
const mergedAfter = mergeRealExamsWithInjected(REAL_EXAMS, generated.papers);
const afterAudit = auditExamCoverageMatrix(mergedAfter);

const outDir = path.resolve(process.cwd(), 'src/data/generated');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'exam_templates_2020_2026.json');

const payload = {
  meta: {
    mode,
    generatedAt: generated.generatedAt,
    generatedCount: generated.generatedCount,
    coveredYears: generated.coveredYears,
    coveredLessons: `${afterAudit.coveredLessonCount}/${afterAudit.totalLessons}`,
    coveredChapters: `${afterAudit.coveredChapterCount}/${afterAudit.totalChapters}`,
    missingSlotsBefore: beforeAudit.missingSlots.length,
    missingSlotsAfter: afterAudit.missingSlots.length,
  },
  injectedExams: generated.papers,
};

fs.writeFileSync(outFile, JSON.stringify(payload, null, 2), 'utf8');

console.log('=== 2020-2026 四川高考真题模板生成脚本执行完成 ===');
console.log(`模式: ${mode}`);
console.log(`新增模板题数: ${generated.generatedCount}`);
console.log(
  `缺口变化: ${beforeAudit.missingSlots.length} 个缺失空位 -> ${afterAudit.missingSlots.length} 个缺失空位`
);
console.log(
  `考点覆盖: ${afterAudit.coveredLessonCount}/${afterAudit.totalLessons} 讲 | ${afterAudit.coveredChapterCount}/${afterAudit.totalChapters} 章`
);
console.log('\n年份 × 六科 × 题型（单选/多选/主观）覆盖矩阵：');
afterAudit.matrix.forEach((row) => {
  const cols = ALL_SUBJECT_KEYS.map((sk) => {
    const c = row.bySubj[sk];
    return `${sk}:${c.single}/${c.multi}/${c.open}`;
  }).join(' | ');
  console.log(`${row.year} (${row.total}题) => ${cols}`);
});
console.log(`\n已写入 JSON 模板快照: ${path.relative(process.cwd(), outFile)}`);
