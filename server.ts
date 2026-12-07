import 'dotenv/config';
import http from 'http';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const OCR_MODEL = process.env.GEMINI_OCR_MODEL || 'gemini-4-hydrogen';

const ocrRateBuckets = new Map<string, number[]>();
const OCR_RATE_WINDOW_MS = 60_000;
const OCR_RATE_MAX = 10;

function checkOcrRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = (ocrRateBuckets.get(ip) || []).filter((ts) => now - ts < OCR_RATE_WINDOW_MS);
  if (prev.length >= OCR_RATE_MAX) {
    ocrRateBuckets.set(ip, prev);
    return false;
  }
  prev.push(now);
  ocrRateBuckets.set(ip, prev);
  return true;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/ocr', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'local';
    if (!checkOcrRateLimit(clientIp)) {
      return res.status(429).json({
        ok: false,
        message: 'OCR 请求过于频繁（每分钟最多 10 次），请稍后再试或使用本地文本录入。',
      });
    }
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        ok: false,
        offlineFallback: true,
        message: '未配置 GEMINI_API_KEY，已启用本地拍照对比与语音/公式快捷录题。',
      });
    }

    const { imageBase64, mimeType, mode } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      mode?: 'question' | 'answer';
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ ok: false, message: '缺少图片数据' });
    }

    const safeMime =
      typeof mimeType === 'string' && /^image\/(png|jpeg|jpg|webp)$/i.test(mimeType)
        ? mimeType
        : 'image/jpeg';

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      if (mode === 'answer') {
        const response = await ai.models.generateContent({
          model: OCR_MODEL,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: safeMime,
                    data: cleanBase64,
                  },
                },
                {
                  text: '请原封不动地逐行转录这张学生手写答题卡/草稿图片中的作答内容。关键要求：不要替学生补全或纠正错误（如学生漏写单位、未配平、跳步只写结果、未写适用条件或用了合并公式，请如实转录原貌；化学离子请用 MnO4-、Fe2+、NH3 等易读文本格式，数学分式用 a/b）。',
                },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                text: {
                  type: Type.STRING,
                  description: '按行原样转录的学生作答文本（保留跳步、漏单位、未配平等原始写法）',
                },
                subj: {
                  type: Type.STRING,
                  description: '推测学科代号：仅限 chinese, math, english, phy, chem, bio 之一',
                },
              },
              required: ['text'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{}') as Record<string, string>;
        return res.json({
          ok: true,
          result: {
            text: String(parsed.text || ''),
            subj: parsed.subj || 'phy',
            trap: '推导跳步',
            keyFormula: '',
            sourceHint: '学生作答拍照 OCR 转录',
          },
        });
      }

      const response = await ai.models.generateContent({
        model: OCR_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: safeMime,
                  data: cleanBase64,
                },
              },
              {
                text: '请精准识别这张中国高中高考题目或错题截图中的所有题干、选项、物理量与化学式（化学离子符号请保留如 MnO4-、Fe2+、Cr2O7^2- 格式，数学分数请保留如 a/b 格式）。同时判断最匹配的学科代号与易错原因。',
              },
            ],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              text: {
                type: Type.STRING,
                description: '完整识别出的题目正文与关键条件，保留数学/化学符号',
              },
              subj: {
                type: Type.STRING,
                description: '学科代号：仅限 chinese, math, english, phy, chem, bio 之一',
              },
              trap: {
                type: Type.STRING,
                description:
                  '常见错因：仅限 概念混淆, 公式记错, 推导跳步, 单位与符号, 审题失误, 以偏概全, 经验误用, 计算失误 之一',
              },
              keyFormula: {
                type: Type.STRING,
                description: '题中出现的核心公式或反应方程式（没有可留空）',
              },
              sourceHint: {
                type: Type.STRING,
                description: '题号或试卷来源特征，例如：拍照录题 · 力学大题',
              },
            },
            required: ['text', 'subj', 'trap'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as Record<string, string>;
      return res.json({
        ok: true,
        result: {
          text: String(parsed.text || ''),
          subj: parsed.subj || 'phy',
          trap: parsed.trap || '概念混淆',
          keyFormula: parsed.keyFormula || '',
          sourceHint: parsed.sourceHint || '拍照 OCR 识别',
        },
      });
    } catch (err) {
      return res.status(502).json({
        ok: false,
        offlineFallback: true,
        message: err instanceof Error ? err.message : 'OCR 服务调用失败',
      });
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
    console.log(`[750-workbench] server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
