import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Loader2,
  Mic,
  MicOff,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { SUBJECTS, SUBJECT_ORDER } from '../data/meta';
import { QuickCaptureResult, SubjectKey, TRAP_ADVICE, TrapType } from '../types/workbench';
import { Modal } from './Modal';

interface QuickCaptureModalProps {
  open: boolean;
  onClose: () => void;
  onSaveMistake: (payload: {
    subj: SubjectKey;
    source: string;
    q: string;
    correctChoice: string;
    why: string;
    trap: string;
  }) => void;
  onSearchInPalette: (query: string) => void;
  onOpenSolver: () => void;
}

const VALID_SUBJS: SubjectKey[] = ['chinese', 'math', 'english', 'phy', 'chem', 'bio'];
const VALID_TRAPS = Object.keys(TRAP_ADVICE) as TrapType[];

export function normalizeSpokenStem(raw: string): string {
  return raw
    .replace(/高锰酸钾|高锰酸根/g, 'MnO4-')
    .replace(/重铬酸钾|重铬酸根/g, 'Cr2O7^2-')
    .replace(/亚铁离子/g, 'Fe2+')
    .replace(/三价铁离子|铁离子/g, 'Fe3+')
    .replace(/过氧化氢|双氧水/g, 'H2O2')
    .replace(/氢离子/g, 'H+')
    .replace(/氢氧根/g, 'OH-')
    .replace(/碳酸氢根/g, 'HCO3-')
    .replace(/碳酸氢钠/g, 'NaHCO3')
    .replace(/的平方/g, '^2')
    .replace(/平方/g, '^2')
    .replace(/根号下?/g, 'sqrt(')
    .replace(/除以/g, '/')
    .replace(/乘以/g, '*')
    .replace(/等于/g, '=')
    .replace(/生成/g, ' -> ')
    .replace(/加/g, ' + ')
    .trim();
}

export function autoClassifyCapturedText(text: string): {
  subj: SubjectKey;
  trap: TrapType;
} {
  const low = text.toLowerCase();
  let subj: SubjectKey = 'phy';
  if (/mno4|cr2o7|fe2\+|h2o2|ph|mol|电离|水解|氧化还原|原电池|电解|化学/i.test(low)) {
    subj = 'chem';
  } else if (/遗传|基因|光补偿|呼吸|激素|免疫|下丘脑|伴x|胚胎|dna|rna|细胞/.test(low)) {
    subj = 'bio';
  } else if (/导数|切线|双曲线|椭圆|抛物线|数列|法向量|概率|函数|不等式/.test(low)) {
    subj = 'math';
  } else if (/古诗|文言|修辞|主旨|散文|小说/.test(low)) {
    subj = 'chinese';
  } else if (/非谓语|从句|compared|tense|grammar|reading/.test(low)) {
    subj = 'english';
  }

  let trap: TrapType = '概念混淆';
  if (/单位|量纲|正方向|符号/.test(low)) trap = '单位与符号';
  else if (/至少|最多|不正确|错误|标况/.test(low)) trap = '审题失误';
  else if (/公式|半径|周期|焦点/.test(low)) trap = '公式记错';
  else if (/配平|计算|约分|联立/.test(low)) trap = '计算失误';

  return { subj, trap };
}

async function compressImageFile(file: File): Promise<{ base64: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onload = () => {
        const maxW = 1400;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ base64: dataUrl, previewUrl: dataUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        resolve({ base64: compressed, previewUrl: compressed });
      };
      img.onerror = () => resolve({ base64: dataUrl, previewUrl: dataUrl });
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('读取图片失败'));
    reader.readAsDataURL(file);
  });
}

interface SpeechRecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const QuickCaptureModal: React.FC<QuickCaptureModalProps> = ({
  open,
  onClose,
  onSaveMistake,
  onSearchInPalette,
  onOpenSolver,
}) => {
  const [captureUi, setCaptureUi] = useState<{
    tab: 'photo' | 'voice';
    previewUrl: string | null;
    ocrLoading: boolean;
    ocrOffline: boolean;
    ocrNotice: string | null;
    listening: boolean;
    interimVoice: string;
  }>({
    tab: 'photo',
    previewUrl: null,
    ocrLoading: false,
    ocrOffline: false,
    ocrNotice: null,
    listening: false,
    interimVoice: '',
  });
  const [form, setForm] = useState<{
    stemText: string;
    correctText: string;
    whyText: string;
    subj: SubjectKey;
    trap: TrapType;
    sourceHint: string;
    keyFormula: string;
  }>({
    stemText: '',
    correctText: '',
    whyText: '',
    subj: 'phy',
    trap: '概念混淆',
    sourceHint: '拍照 / 语音速录错题',
    keyFormula: '',
  });

  const { tab: captureTab, previewUrl, ocrLoading, ocrOffline, ocrNotice, listening, interimVoice } = captureUi;
  const { stemText, correctText, whyText, subj, trap, sourceHint, keyFormula } = form;
  const recRef = useRef<SpeechRecLike | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open && recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore stop error
      }
      setCaptureUi((p) => ({ ...p, listening: false }));
    }
  }, [open]);

  if (!open) return null;

  const processImageFile = async (file: File) => {
    setCaptureUi((p) => ({ ...p, ocrLoading: true, ocrNotice: null }));
    try {
      const { base64, previewUrl: url } = await compressImageFile(file);
      setCaptureUi((p) => ({ ...p, previewUrl: url }));

      const resp = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: 'image/jpeg',
        }),
      });
      const json = (await resp.json()) as {
        ok?: boolean;
        offlineFallback?: boolean;
        message?: string;
        result?: QuickCaptureResult;
      };

      if (json.ok && json.result) {
        const res = json.result;
        setForm((p) => ({
          ...p,
          stemText: res.text,
          subj: VALID_SUBJS.includes(res.subj) ? res.subj : p.subj,
          trap: VALID_TRAPS.includes(res.trap) ? res.trap : p.trap,
          keyFormula: res.keyFormula || p.keyFormula,
          sourceHint: res.sourceHint || p.sourceHint,
        }));
        setCaptureUi((p) => ({
          ...p,
          ocrOffline: false,
          ocrNotice: '已完成题目图文识图并自动标注科目与错因标签，可直接微调保存。',
        }));
      } else {
        setCaptureUi((p) => ({
          ...p,
          ocrOffline: true,
          ocrNotice:
            json.message ||
            '未配置 OCR，可用手动/语音录入（已显示预览图供对照）。',
        }));
      }
    } catch {
      setCaptureUi((p) => ({
        ...p,
        ocrOffline: true,
        ocrNotice: '未配置 OCR，可用手动/语音录入（已保留题图对照预览）。',
      }));
    } finally {
      setCaptureUi((p) => ({ ...p, ocrLoading: false }));
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item && item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) {
          setCaptureUi((p) => ({ ...p, tab: 'photo' }));
          void processImageFile(f);
          break;
        }
      }
    }
  };

  const toggleVoice = () => {
    if (listening && recRef.current) {
      recRef.current.stop();
      setCaptureUi((p) => ({ ...p, listening: false }));
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setCaptureUi((p) => ({
        ...p,
        ocrNotice: '当前浏览器不支持内置语音识别 API（建议使用 Chrome/Edge），你可直接粘贴题干或使用拍照 OCR。',
      }));
      return;
    }

    const rec = new Ctor();
    rec.lang = 'zh-CN';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      let full = '';
      for (let i = 0; i < ev.results.length; i++) {
        full += ev.results[i]?.[0]?.transcript || '';
      }
      const normalized = normalizeSpokenStem(full);
      const cls = autoClassifyCapturedText(normalized);
      setCaptureUi((p) => ({ ...p, interimVoice: normalized }));
      setForm((p) => ({
        ...p,
        stemText: normalized,
        subj: cls.subj,
        trap: cls.trap,
      }));
    };
    rec.onerror = () => {
      setCaptureUi((p) => ({
        ...p,
        listening: false,
        ocrNotice: '语音录制已停止（请确认麦克风权限已放行）。',
      }));
    };
    rec.onend = () => {
      setCaptureUi((p) => ({ ...p, listening: false }));
    };

    recRef.current = rec;
    rec.start();
    setCaptureUi((p) => ({
      ...p,
      listening: true,
      ocrNotice: '正在聆听（支持中文题干 + 口述公式自动转为 MnO4-、Fe2+、^2、sqrt(...) 等格式）...',
    }));
  };

  const handleApplyStemChange = (v: string) => {
    if (v.trim().length >= 6) {
      const cls = autoClassifyCapturedText(v);
      setForm((p) => ({ ...p, stemText: v, subj: cls.subj, trap: cls.trap }));
    } else {
      setForm((p) => ({ ...p, stemText: v }));
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stemText.trim()) return;
    onSaveMistake({
      subj,
      source: sourceHint.trim() || '速录错题',
      q: stemText.trim(),
      correctChoice: correctText.trim() || keyFormula.trim() || '见对照解析',
      why: whyText.trim() || TRAP_ADVICE[trap],
      trap,
    });
    setForm((p) => ({ ...p, stemText: '', correctText: '', whyText: '' }));
    setCaptureUi((p) => ({ ...p, previewUrl: null, ocrNotice: null }));
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="零摩擦快速录题"
      subtitle="拍照 OCR / Ctrl+V 截图粘贴 / 语音转化学与数学公式"
      maxWidthClass="max-w-2xl"
    >
      <div onPaste={handlePaste}>
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          {/* Capture Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-[#F8F6F1] p-0.5">
              <button
                type="button"
                onClick={() => setCaptureUi((p) => ({ ...p, tab: 'photo' }))}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                  captureTab === 'photo'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>拍照 / 截图 OCR</span>
              </button>
              <button
                type="button"
                onClick={() => setCaptureUi((p) => ({ ...p, tab: 'voice' }))}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold cursor-pointer ${
                  captureTab === 'voice'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>语音口述转公式</span>
              </button>
            </div>
            <span className="text-[11px] text-slate-500">
              提示：打开本窗口时可直接按 Ctrl+V / Cmd+V 粘贴截图
            </span>
          </div>

          {/* Photo OCR Dropzone / Preview */}
          {captureTab === 'photo' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-dashed border-slate-300 bg-[#F8F6F1] p-4 flex flex-col items-center justify-center text-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void processImageFile(f);
                    e.target.value = '';
                  }}
                />
                {ocrLoading ? (
                  <div className="flex flex-col items-center gap-2 py-2 text-blue-700 font-semibold">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>正在压缩图片并识图提取…</span>
                  </div>
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-slate-500" />
                    <div className="font-semibold text-slate-800">
                      拍照 / 选择错题照片，或 Ctrl+V 粘贴
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      选择图片或呼起相机
                    </button>
                  </>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center min-h-[120px] max-h-[180px] overflow-hidden p-2">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="题目截图预览"
                    className="max-h-[164px] w-auto object-contain rounded"
                  />
                ) : (
                  <span className="text-[11px] text-slate-400">题目图片对照预览区</span>
                )}
              </div>
            </div>
          )}

          {/* Voice Recording Panel */}
          {captureTab === 'voice' && (
            <div className="rounded-xl border border-slate-200 bg-[#F8F6F1] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="font-bold text-slate-900">
                  {listening ? '正在实时转写（点击停止）' : '点击麦克风口述错题题干与关键词'}
                </div>
                <div className="text-[11px] text-slate-500">
                  支持口语映射：高锰酸钾→MnO4- · 亚铁离子→Fe2+ · 根号→sqrt(...) · 平方→^2
                </div>
                {interimVoice && (
                  <div className="text-[11px] text-blue-800 font-mono-num">
                    实时转写：{interimVoice}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={toggleVoice}
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
                  listening
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>{listening ? '停止口述' : '开始语音录题'}</span>
              </button>
            </div>
          )}

          {ocrOffline && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/75 px-3 py-2 text-[11px] font-medium text-amber-900">
              未配置 OCR，可用手动/语音录入
            </div>
          )}

          {ocrNotice && !ocrOffline && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-[11px] text-blue-900">
              {ocrNotice}
            </div>
          )}

          {/* Extracted / Editable Structured Form */}
          <div className="space-y-3">
            <label className="block font-semibold text-slate-700">
              题目正文与关键条件（自动识图或语音填入，也可手动补充）
              <textarea
                rows={3}
                required
                value={stemText}
                onChange={(e) => handleApplyStemChange(e.target.value)}
                placeholder="例：MnO4- + Fe2+ + H+ -> Mn2+ + Fe3+ + H2O 配平，或物理有界磁场临界条件…"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="font-medium text-slate-600">
                自动匹配科目
                <select
                  value={subj}
                  onChange={(e) => setForm((p) => ({ ...p, subj: e.target.value as SubjectKey }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  {SUBJECT_ORDER.map((sk) => (
                    <option key={sk} value={sk}>
                      {SUBJECTS[sk].name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="font-medium text-slate-600">
                归因错因标签
                <select
                  value={trap}
                  onChange={(e) => setForm((p) => ({ ...p, trap: e.target.value as TrapType }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                >
                  {VALID_TRAPS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="font-medium text-slate-600">
                题源备注
                <input
                  type="text"
                  value={sourceHint}
                  onChange={(e) => setForm((p) => ({ ...p, sourceHint: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={correctText}
                onChange={(e) => setForm((p) => ({ ...p, correctText: e.target.value }))}
                placeholder="正确结论 / 核心方程式（选填）"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
              <input
                type="text"
                value={whyText}
                onChange={(e) => setForm((p) => ({ ...p, whyText: e.target.value }))}
                placeholder="卡壳原因或下次第一眼盯哪一条件（选填）"
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap gap-2">
              {stemText.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSearchInPalette(stemText.trim().slice(0, 18));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5 text-blue-700" />
                  <span>在本地全文库搜同源讲义/母题</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSolver();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>转可验证推理台验算</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={!stemText.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>一键入错题回炉</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
