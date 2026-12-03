import 'dotenv/config';
import http from 'http';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_TEXT = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('服务器未配置 GEMINI_API_KEY，请在 AI Studio Secrets 面板设置后重试。');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function safeStr(v: unknown, max = 6000): string {
  if (typeof v !== 'string') return '';
  return v.slice(0, max).trim();
}

const TUTOR_SYSTEM_PROMPT = `你是「600 作战台」的高考全科特级教研导师，专攻【四川新高考 3+1+2（物化生）】与【全国新课标 II 卷（语数英）】。
必须严格遵守以下学科教材与命题边界（严禁混淆教材版本或编造不存在的考纲）：
1. 物理：教科版（必修1-3 + 选必1-3），四川自主命题（100分原始分）。重受力/过程图解与步骤分。
2. 化学：人教版（必修1-2 + 选必1-3），四川自主命题（100分赋分；15道单选×3=45分 + 4道非选55分）。
3. 生物：人教版（必修1-2 + 选必1-3），四川自主命题（100分赋分），选择题紧扣教材黑体字与小字原话，大题重「因为…所以…导致…」因果长句。
4. 数学：人教 A 版，全国新课标 II 卷（150分；19题结构：8单选40 + 3多选18 + 3填空15 + 5解答77）。
5. 语文：统编版，全国新课标 II 卷（150分）。
6. 英语：外研版，全国新课标 II 卷（150分）。

教学铁律（学生目前基础：数学100/语文100/英语100/物理50/化学45/生物45，目标1月1日前裸分冲刺600）：
- 先讲底层逻辑和推导来源，绝不让学生死记孤立公式；
- 主动揭示「知识点内部联系」与「跨科同构」（如物理斜率/面积 ↔ 数学导数/积分、化学平衡 ↔ 生物负反馈、能量守恒贯穿物化生）；
- 用最凝练、高信息密度、直接入脑的表达，绝不输出废话、客套或未经核验的偏方；
- 每次回答末尾给出 1 个检验理解的「一句话反问」或「避坑提醒」。`;

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. 随堂深挖助教（知识链 + 跨科同构 + 推导追问）
  app.post('/api/ai/tutor', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const lessonTitle = safeStr(req.body?.lessonTitle, 200);
      const lessonSub = safeStr(req.body?.lessonSub, 400);
      const subjectName = safeStr(req.body?.subjectName, 40);
      const textbook = safeStr(req.body?.textbook, 200);
      const blocksSummary = safeStr(req.body?.blocksSummary, 4000);
      const weakTraps = safeStr(req.body?.weakTraps, 500);
      const studentMessage = safeStr(req.body?.studentMessage, 2000);
      const history = Array.isArray(req.body?.history)
        ? req.body.history.slice(-8).map((m: { role?: unknown; text?: unknown }) => ({
            role: m?.role === 'model' ? 'model' : 'user',
            parts: [{ text: safeStr(m?.text, 2000) }],
          }))
        : [];

      if (!studentMessage) {
        res.status(400).json({ error: '请输入你想追问的知识点或问题。' });
        return;
      }

      const contextBlock = [
        `【当前讲义】${subjectName ? `${subjectName} · ` : ''}${lessonTitle || '全科综合诊断'}`,
        lessonSub ? `【核心主旨】${lessonSub}` : '',
        textbook ? `【四川对应教材】${textbook}` : '',
        weakTraps ? `【学生高频错因画像】${weakTraps}` : '',
        blocksSummary ? `【讲义核心脉络】\n${blocksSummary}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const contents = [
        ...history,
        {
          role: 'user',
          parts: [{ text: `${contextBlock}\n\n【学生提问】\n${studentMessage}` }],
        },
      ];

      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents,
        config: {
          systemInstruction: TUTOR_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      res.json({ reply: response.text ?? '' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI 助教调用失败';
      res.status(500).json({ error: message });
    }
  });

  // 2. 合书白纸默写 AI 实时批改官
  app.post('/api/ai/recall-check', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const lessonTitle = safeStr(req.body?.lessonTitle, 200);
      const subjectName = safeStr(req.body?.subjectName, 40);
      const textbook = safeStr(req.body?.textbook, 200);
      const expectedPoints = safeStr(req.body?.expectedPoints, 4000);
      const studentRecall = safeStr(req.body?.studentRecall, 4000);

      if (!studentRecall) {
        res.status(400).json({ error: '请先写下你合书后记住的核心框架与公式，再提交批改。' });
        return;
      }

      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `科目：${subjectName}\n讲义：${lessonTitle}\n教材：${textbook}\n\n【标准 MECE 骨架与核心要点】\n${expectedPoints}\n\n【学生合书默写内容】\n${studentRecall}\n\n请严格对照标准要点，诊断学生究竟哪些真懂了、哪些遗漏了、哪些公式/前提条件写错或模糊了。`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: TUTOR_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              scorePercent: {
                type: Type.INTEGER,
                description: '默写完整度与准确度百分制评分 0-100',
              },
              verdict: {
                type: Type.STRING,
                description: '一句话总评（直击痛点）',
              },
              masteredPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '已经准确回忆出的核心点',
              },
              missedPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '遗漏的关键推导、适用条件或得分点',
              },
              misconceptionFixes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '默写中的概念错误或前提条件缺失纠偏',
              },
              followUpQuestion: {
                type: Type.STRING,
                description: '针对遗漏点出 1 个最致命的追问（不直接给答案，逼学生想通）',
              },
            },
            required: [
              'scorePercent',
              'verdict',
              'masteredPoints',
              'missedPoints',
              'misconceptionFixes',
              'followUpQuestion',
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : '合书默写批改失败';
      res.status(500).json({ error: message });
    }
  });

  // 3. 四川卷主观题 / 长句 / 作文踩分批改
  app.post('/api/ai/grade-open', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const subjectName = safeStr(req.body?.subjectName, 40);
      const questionStem = safeStr(req.body?.questionStem, 3000);
      const referenceAnswer = safeStr(req.body?.referenceAnswer, 3000);
      const studentAnswer = safeStr(req.body?.studentAnswer, 4000);

      if (!studentAnswer) {
        res.status(400).json({ error: '请先写下你的作答过程或要点，再让 AI 按踩分点批改。' });
        return;
      }

      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `科目：${subjectName}\n【原题】\n${questionStem}\n\n【官方参考答案/要点】\n${referenceAnswer}\n\n【学生作答】\n${studentAnswer}\n\n请按四川新高考/新课标II卷阅卷采分点逐项批改。`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: TUTOR_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              estimatedScore: { type: Type.NUMBER, description: '预估得分' },
              maxScore: { type: Type.NUMBER, description: '本题参考满分（默认按题干估算，如10或12或15）' },
              rubricBreakdown: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    criterion: { type: Type.STRING, description: '采分点' },
                    hit: { type: Type.BOOLEAN, description: '是否踩中' },
                    feedback: { type: Type.STRING, description: '具体批注' },
                  },
                  required: ['criterion', 'hit', 'feedback'],
                },
              },
              missingKeywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '漏写的关键词/公式/踩分表述',
              },
              polishedVersion: {
                type: Type.STRING,
                description: '在学生答案基础上改写出的高分规范作答范本',
              },
              suggestedTrap: {
                type: Type.STRING,
                description: '若扣分，归入八大错因中的哪一项（概念混淆/公式记错/推导跳步/单位与符号/审题失误/以偏概全/经验误用/计算失误）',
              },
            },
            required: [
              'estimatedScore',
              'maxScore',
              'rubricBreakdown',
              'missingKeywords',
              'polishedVersion',
              'suggestedTrap',
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : '主观题批改失败';
      res.status(500).json({ error: message });
    }
  });

  // 4. MECE 靶向命题与错因诊断生成器
  app.post('/api/ai/mece-drill', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const subjectName = safeStr(req.body?.subjectName, 40);
      const chapterName = safeStr(req.body?.chapterName, 200);
      const textbook = safeStr(req.body?.textbook, 200);
      const weakTraps = safeStr(req.body?.weakTraps, 400);
      const focusTopic = safeStr(req.body?.focusTopic, 300);

      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `请为四川新高考 3+1+2 复读生生成 3 道高质量、经过严格数值与逻辑自检的诊断单选题（分别对应：易-概念基石、中-教材变形、难-高频易错）。
科目：${subjectName}
章节：${chapterName}
教材出处：${textbook}
重点攻克错因：${weakTraps || '概念混淆、公式记错、审题失误'}
指定细分考点：${focusTopic || '本章最高频核心考点'}

出题铁律（必须自己验算 2 遍再输出）：
1. 绝不出现题意不清、多解、自相矛盾或依赖外部插图的题干；所有几何/函数/电路/化学结构条件全部用纯文字严谨描述清楚；
2. 正确选项下标 ans 必须与你的验算结论严格一致（3道题的正确答案下标尽量分散，不要全选同一个字母）；
3. 每个错误选项必须对应真实常见的误解，并在 traps 数组里精准标注错误原因类型（必须是：概念混淆/公式记错/推导跳步/单位与符号/审题失误/以偏概全/经验误用/计算失误 之一）。`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: TUTOR_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    difficulty: { type: Type.STRING, description: '易 / 中 / 难' },
                    q: { type: Type.STRING, description: '完整题干' },
                    opts: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '4个选项文本（不要带 A./B. 前缀）',
                    },
                    a: { type: Type.INTEGER, description: '正确答案索引 0-3' },
                    why: { type: Type.STRING, description: '完整推导与排错解析' },
                    pitfall: { type: Type.STRING, description: '本题最阴险的坑一句话点破' },
                    traps: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '长度4的字符串数组，正确选项为空字符串 ""，错误选项填对应错因标签',
                    },
                  },
                  required: ['difficulty', 'q', 'opts', 'a', 'why', 'pitfall', 'traps'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI 靶向命题生成失败';
      res.status(500).json({ error: message });
    }
  });

  // 5. 知识点内部脉络与跨科同构深度解剖
  app.post('/api/ai/deep-connect', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const lessonTitle = safeStr(req.body?.lessonTitle, 200);
      const subjectName = safeStr(req.body?.subjectName, 40);
      const textbook = safeStr(req.body?.textbook, 200);
      const blocksSummary = safeStr(req.body?.blocksSummary, 3500);
      const linkedTitles = safeStr(req.body?.linkedTitles, 800);
      const targetFocus = safeStr(req.body?.targetFocus, 300);

      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `请对以下高考知识节点做一次「底层机理—内部逻辑链—跨科同构—考场迁徙」的深度解剖，把零散公式串成一张能直接秒推的思维网。
当前讲义：${subjectName} · ${lessonTitle}
四川对应教材：${textbook}
讲义骨架：\n${blocksSummary}
已关联的上下游节点：${linkedTitles || '全科主干'}
学生特别想打通的卡点：${targetFocus || '把本讲公式来历、内部因果与跨科同构完全贯通'}`,
              },
            ],
          },
        ],
        config: {
          systemInstruction: TUTOR_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              firstPrinciple: {
                type: Type.STRING,
                description: '统领本讲的唯一底层第一性原理（一句话讲透本质）',
              },
              causalChain: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    step: { type: Type.STRING, description: '环节名称（如：定义原点/数学桥梁/核心定理/边界失效）' },
                    logic: { type: Type.STRING, description: '这一步如何从上一步严格推出来' },
                  },
                  required: ['step', 'logic'],
                },
                description: '4步内部严格因果推导链',
              },
              isomorphisms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    otherSubject: { type: Type.STRING, description: '关联的另一科目与章节' },
                    sharedStructure: { type: Type.STRING, description: '共同的数学或物理结构' },
                    mapping: { type: Type.STRING, description: '具体公式/思维一一对应关系' },
                  },
                  required: ['otherSubject', 'sharedStructure', 'mapping'],
                },
                description: '2-3组深度跨科或跨章同构映射',
              },
              examKillMove: {
                type: Type.STRING,
                description: '考场遇到变形综合题时的 10 秒破题切入动作',
              },
            },
            required: ['firstPrinciple', 'causalChain', 'isomorphisms', 'examKillMove'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : '深度联结分析失败';
      res.status(500).json({ error: message });
    }
  });

  // 6. 成都/绵阳等真题与模拟题大题解析模版 AI 生成器
  app.post('/api/ai/big-question-template', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const subjectName = safeStr(req.body?.subjectName, 40);
      const questionStem = safeStr(req.body?.questionStem, 3500);
      const knowledgeTags = Array.isArray(req.body?.knowledgeTags)
        ? req.body.knowledgeTags.map((t: unknown) => safeStr(t, 100)).filter(Boolean)
        : [];
      const city = safeStr(req.body?.city, 50);
      const round = safeStr(req.body?.round, 50);
      const referenceAnswer = safeStr(req.body?.referenceAnswer, 3000);
      const studentThoughts = safeStr(req.body?.studentThoughts, 3000);

      const prompt = `请针对以下【${city || '四川各市'}${round ? ` · ${round}` : ''}】的高考仿真/诊断大题，根据知识点标签生成极其严谨、可直接用于高考踩分书写的“大题解析模版”与“分步踩分范本”。
科目：${subjectName}
考点标签：${knowledgeTags.join('、') || '高考压轴核心要点'}
【大题题干】
${questionStem}
${referenceAnswer ? `【参考答案/采分依据】\n${referenceAnswer}` : ''}
${studentThoughts ? `【学生已有解题思考/草稿】\n${studentThoughts}` : ''}

要求：
1. 第一步切入（题眼定位）：清晰指出在考场上读完题后前 15 秒必须锁定的题眼与第一步必须动笔的方程/图形/定义；
2. 核心考点与原理定律：列出该大题所考察的底层定律或定理适用条件（严谨无误）；
3. 结构化分步采分模版：按高考阅卷踩分标准划分为 3~4 个关键步骤，每个步骤标明步骤名、规范表达内容与步骤分值；
4. 高频陷阱与失分点：明确指出成都/绵阳/全省阅卷中学生最容易丢分的扣分点；
5. 考场杀招迁移口诀：提炼 1-2 句可直接迁移到同类型大题的实战秒破套路；
6. 归入八大错因（概念混淆/公式记错/推导跳步/单位与符号/审题失误/以偏概全/经验误用/计算失误）之一。`;

      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          systemInstruction: TUTOR_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              templateTitle: { type: Type.STRING, description: '模版标题，如：导数极值点与恒成立3步踩分规范' },
              firstAction: { type: Type.STRING, description: '题眼定位与第一步动笔动作' },
              coreTheorems: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '核心原理、定理与适用条件',
              },
              scoringSteps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepName: { type: Type.STRING, description: '步骤名称，如：步骤一：定义域与求导基准' },
                    content: { type: Type.STRING, description: '标准踩分书写范式' },
                    scoreWeight: { type: Type.STRING, description: '分值权重，如：3分' },
                  },
                  required: ['stepName', 'content', 'scoreWeight'],
                },
                description: '分步踩分规范步骤',
              },
              pitfalls: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '高频失分陷阱',
              },
              methodTransfer: { type: Type.STRING, description: '考场杀招与迁移口诀' },
              suggestedTrap: { type: Type.STRING, description: '八大错因之一' },
            },
            required: [
              'templateTitle',
              'firstAction',
              'coreTheorems',
              'scoringSteps',
              'pitfalls',
              'methodTransfer',
              'suggestedTrap',
            ],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : '大题解析模版生成失败';
      res.status(500).json({ error: message });
    }
  });

  // 7. 今日错题优先级与核心知识点突破链条生成（基于 wrongs 的 nextReviewAt 与 mastered）
  app.post('/api/ai/daily-focus', async (req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const today = safeStr(req.body?.today, 20) || new Date().toISOString().slice(0, 10);
      const rawWrongs = Array.isArray(req.body?.wrongs) ? req.body.wrongs.slice(0, 45) : [];
      const sanitizedWrongs = rawWrongs.map((w: Record<string, unknown>) => ({
        id: safeStr(w?.id, 80),
        subj: safeStr(w?.subj, 20),
        chapId: safeStr(w?.chapId, 40),
        lessonId: safeStr(w?.lessonId, 40),
        source: safeStr(w?.source, 120),
        trap: safeStr(w?.trap, 40),
        nextReviewAt: safeStr(w?.nextReviewAt, 20),
        mastered: Boolean(w?.mastered),
        reviewCount: Number.isFinite(Number(w?.reviewCount)) ? Number(w.reviewCount) : 0,
        q: safeStr(w?.q, 180),
      }));

      const rawLessons = Array.isArray(req.body?.lessonCatalog)
        ? req.body.lessonCatalog.slice(0, 120)
        : [];
      const sanitizedLessons = rawLessons.map((l: Record<string, unknown>) => ({
        id: safeStr(l?.id, 30),
        no: safeStr(l?.no, 20),
        chain: safeStr(l?.chain, 20),
        title: safeStr(l?.title, 80),
        links: Array.isArray(l?.links)
          ? l.links.slice(0, 4).map((lk: unknown) => safeStr(lk, 30)).filter(Boolean)
          : [],
      }));

      const rawWeakChapters = Array.isArray(req.body?.weakChapters)
        ? req.body.weakChapters.slice(0, 10)
        : [];
      const sanitizedWeak = rawWeakChapters.map((c: Record<string, unknown>) => ({
        chapId: safeStr(c?.chapId, 40),
        subj: safeStr(c?.subj, 20),
        name: safeStr(c?.name, 80),
        masteryPct: Number.isFinite(Number(c?.masteryPct)) ? Number(c.masteryPct) : 0,
        weight: Number.isFinite(Number(c?.weight)) ? Number(c.weight) : 0,
      }));

      const unmasteredDue = sanitizedWrongs.filter(
        (w: { mastered: boolean; nextReviewAt: string }) =>
          !w.mastered && w.nextReviewAt && w.nextReviewAt <= today
      );
      const unmasteredFuture = sanitizedWrongs.filter(
        (w: { mastered: boolean; nextReviewAt: string }) =>
          !w.mastered && (!w.nextReviewAt || w.nextReviewAt > today)
      );
      const masteredCount = sanitizedWrongs.filter(
        (w: { mastered: boolean }) => w.mastered
      ).length;

      const prompt = `今天日期：${today}
学生错题本（wrongs）统计：
- 总记录（采样传入）：${sanitizedWrongs.length} 条
- 未掌握且已到期/逾期（mastered=false 且 nextReviewAt <= ${today}，最高优先级）：${unmasteredDue.length} 条
- 未掌握且待复习（mastered=false 且 nextReviewAt > ${today}）：${unmasteredFuture.length} 条
- 已掌握（mastered=true，已完成闭环，不要占用今日突破名额，仅可作为基础锚点参考）：${masteredCount} 条

【错题详情列表（含 id / subj / lessonId / chapId / trap / nextReviewAt / mastered / reviewCount）】
${JSON.stringify(sanitizedWrongs, null, 0)}

【高性价比薄弱章节补充参考（当未掌握错题不足 3 个核心节点时用于补齐 3-5 节点突破链）】
${JSON.stringify(sanitizedWeak, null, 0)}

【课程可选讲义目录（输出节点的 lessonId 必须严格从此目录 id 中选取，并参考 links 建立前后依赖链条）】
${JSON.stringify(sanitizedLessons, null, 0)}

任务要求：
1. 严格根据 wrongs 中每条记录的 mastered（必须优先聚焦 mastered: false）和 nextReviewAt（nextReviewAt <= ${today} 的逾期/今日到期错题优先级最高，其次是即将到期的未掌握错题），提炼出今日最需要优先突破的 3 到 5 个核心知识点，并编排成一条「先筑基/先拆解前置依赖 → 再攻克高危综合/跨科压轴」的可执行突破链条（nodes 数量严格控制在 3~5 个）。
2. 每个节点必须绑定目录中真实存在的 lessonId 与准确 subj（chinese|math|english|phy|chem|bio），尽量把关联的未掌握错题 id 填入 linkedWrongIds。
3. 构建 nodes 之间的依赖连线 edges（至少包含主链 order 1->2->3...，如存在跨科前置支撑可增加 1 条支线依赖，保证有向无环图 DAG）。
4. 节点标题精炼（8-18字），actionStep 与 breakthroughTarget 给出今日就能落地的具体动作（如：重推某公式+限时做几道变式），严禁空话套话。`;

      const response = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          systemInstruction: TUTOR_SYSTEM_PROMPT,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: '1-2 句话诊断今日错题到期态势与突破主线',
              },
              strategyNote: {
                type: Type.STRING,
                description: '为何按此顺序推进这 3-5 个知识点链条的策略逻辑',
              },
              totalEstimatedMins: {
                type: Type.INTEGER,
                description: '整条突破链预计耗时（分钟）',
              },
              nodes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: '唯一节点 ID，如 node-1' },
                    order: { type: Type.INTEGER, description: '突破顺序 1..5' },
                    lessonId: { type: Type.STRING, description: '严格匹配课程目录中的 lesson id' },
                    chapId: { type: Type.STRING, description: '匹配章节 ID（如有）' },
                    subj: {
                      type: Type.STRING,
                      description: 'chinese | math | english | phy | chem | bio 之一',
                    },
                    title: { type: Type.STRING, description: '核心知识点名称（8-18字）' },
                    urgency: {
                      type: Type.STRING,
                      description: 'overdue | due_today | upcoming | foundation 之一',
                    },
                    urgencyLabel: {
                      type: Type.STRING,
                      description: '简短状态标签，如 逾期必破 / 今日到期 / 薄弱筑基',
                    },
                    wrongCount: {
                      type: Type.INTEGER,
                      description: '该节点关联的未掌握错题数',
                    },
                    nearestReviewAt: {
                      type: Type.STRING,
                      description: '关联错题最早的 nextReviewAt 日期，无则填今天日期',
                    },
                    coreGap: {
                      type: Type.STRING,
                      description: '当前卡点与高频错因一句话点破',
                    },
                    actionStep: {
                      type: Type.STRING,
                      description: '15-25分钟可执行突破动作',
                    },
                    breakthroughTarget: {
                      type: Type.STRING,
                      description: '验收过关标准',
                    },
                    linkedWrongIds: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: '关联的 wrongs id 列表',
                    },
                  },
                  required: [
                    'id',
                    'order',
                    'lessonId',
                    'subj',
                    'title',
                    'urgency',
                    'urgencyLabel',
                    'wrongCount',
                    'nearestReviewAt',
                    'coreGap',
                    'actionStep',
                    'breakthroughTarget',
                    'linkedWrongIds',
                  ],
                },
              },
              edges: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    fromId: { type: Type.STRING, description: '起点节点 id' },
                    toId: { type: Type.STRING, description: '终点节点 id' },
                    relation: {
                      type: Type.STRING,
                      description: '前置支撑 / 错因迁移 / 跨科同构 / 压轴串联 之一',
                    },
                    reason: {
                      type: Type.STRING,
                      description: '为什么先突破起点能打通终点（12-28字）',
                    },
                  },
                  required: ['fromId', 'toId', 'relation', 'reason'],
                },
              },
            },
            required: ['summary', 'strategyNote', 'totalEstimatedMins', 'nodes', 'edges'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as {
        summary?: string;
        strategyNote?: string;
        totalEstimatedMins?: number;
        nodes?: Array<Record<string, unknown>>;
        edges?: Array<Record<string, unknown>>;
      };

      const validSubjs = new Set(['chinese', 'math', 'english', 'phy', 'chem', 'bio']);
      const validLessonMap = new Map<string, { id: string; chain: string; title: string }>(
        sanitizedLessons.map((l: { id: string; chain: string; title: string }) => [l.id, l])
      );
      const rawNodes = Array.isArray(parsed.nodes) ? parsed.nodes.slice(0, 5) : [];
      const normalizedNodes = rawNodes.map((n, idx) => {
        const lid = safeStr(n.lessonId, 30);
        const matchedLesson = validLessonMap.get(lid) || sanitizedLessons[idx] || {
          id: 'p1',
          chain: 'phy',
          title: '核心主干专题',
        };
        const rawSubj = safeStr(n.subj, 20);
        const subj = validSubjs.has(rawSubj)
          ? rawSubj
          : validSubjs.has(matchedLesson.chain)
          ? matchedLesson.chain
          : 'math';
        const rawUrgency = safeStr(n.urgency, 20);
        const urgency = ['overdue', 'due_today', 'upcoming', 'foundation'].includes(rawUrgency)
          ? rawUrgency
          : 'due_today';
        return {
          id: safeStr(n.id, 30) || `node-${idx + 1}`,
          order: idx + 1,
          lessonId: matchedLesson.id,
          chapId: safeStr(n.chapId, 40) || undefined,
          subj,
          title: safeStr(n.title, 60) || matchedLesson.title,
          urgency,
          urgencyLabel: safeStr(n.urgencyLabel, 24) || '优先突破',
          wrongCount: Math.max(0, Number(n.wrongCount) || 0),
          nearestReviewAt: safeStr(n.nearestReviewAt, 20) || today,
          coreGap: safeStr(n.coreGap, 240) || '围绕高危错因重新梳理底层逻辑与边界条件',
          actionStep: safeStr(n.actionStep, 260) || '复盘错题并完成对应专题精讲推导',
          breakthroughTarget: safeStr(n.breakthroughTarget, 200) || '独立重做同类题全对且能默写判定条件',
          linkedWrongIds: Array.isArray(n.linkedWrongIds)
            ? n.linkedWrongIds.map((id) => safeStr(id, 80)).filter(Boolean)
            : [],
        };
      });

      const nodeIdSet = new Set(normalizedNodes.map((n) => n.id));
      const normalizedEdges = (Array.isArray(parsed.edges) ? parsed.edges : [])
        .map((e) => ({
          fromId: safeStr(e.fromId, 30),
          toId: safeStr(e.toId, 30),
          relation: safeStr(e.relation, 24) || '前置支撑',
          reason: safeStr(e.reason, 120) || '打通前置概念后可降低后续综合题失误率',
        }))
        .filter((e) => nodeIdSet.has(e.fromId) && nodeIdSet.has(e.toId) && e.fromId !== e.toId);

      // Ensure consecutive primary progression edges exist so the flowchart is always connected
      for (let i = 0; i < normalizedNodes.length - 1; i++) {
        const a = normalizedNodes[i].id;
        const b = normalizedNodes[i + 1].id;
        if (!normalizedEdges.some((e) => e.fromId === a && e.toId === b)) {
          normalizedEdges.push({
            fromId: a,
            toId: b,
            relation: '递进突破',
            reason: '完成本节清障后立即衔接下一高权重核心模块',
          });
        }
      }

      res.json({
        generatedAt: new Date().toISOString(),
        summary:
          safeStr(parsed.summary, 300) ||
          `已结合 ${today} 到期错题与未掌握记录，规划今日 ${normalizedNodes.length} 个核心知识点突破链。`,
        strategyNote:
          safeStr(parsed.strategyNote, 360) || '按“到期高危先清障 → 依赖概念顺次串联”顺序推进。',
        totalEstimatedMins: Math.max(20, Math.min(240, Number(parsed.totalEstimatedMins) || 65)),
        nodes: normalizedNodes,
        edges: normalizedEdges,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '今日核心突破链生成失败';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const clientDist = path.basename(__dirname) === 'dist' ? __dirname : distDir;
    app.use(express.static(clientDist));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`[600-workbench] server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
