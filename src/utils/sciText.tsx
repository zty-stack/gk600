import React from 'react';
import { SciToken, TokenizeSciOptions, tokenizeSci } from './sciTextTokenizer';

export type { SciToken, TokenizeSciOptions };
export { tokenizeSci };

export interface RenderSciOptions {
  bold?: boolean;
  strongClassName?: string;
  subClassName?: string;
  supClassName?: string;
}

function renderTokensDom(
  tokens: SciToken[],
  keyPrefix: string,
  options: RenderSciOptions
): React.ReactNode {
  const subCls =
    options.subClassName ??
    'align-baseline relative -bottom-[0.19em] text-[0.73em] leading-none';
  const supCls =
    options.supClassName ??
    'align-baseline relative -top-[0.40em] text-[0.73em] leading-none';
  const strongCls = options.strongClassName ?? 'font-bold text-slate-950';

  return tokens.map((tok, idx) => {
    const k = `${keyPrefix}-${idx}`;
    switch (tok.type) {
      case 'text':
        return <React.Fragment key={k}>{tok.value}</React.Fragment>;
      case 'sub':
        return (
          <sub key={k} className={subCls}>
            {renderTokensDom(tok.children, k, options)}
          </sub>
        );
      case 'sup':
        return (
          <sup key={k} className={supCls}>
            {renderTokensDom(tok.children, k, options)}
          </sup>
        );
      case 'bold':
        return (
          <strong key={k} className={strongCls}>
            {renderTokensDom(tok.children, k, options)}
          </strong>
        );
      case 'frac':
        return (
          <span
            key={k}
            className="inline-flex flex-col items-center align-middle text-center mx-0.5 leading-none text-[0.88em]"
          >
            <span className="border-b border-current pb-[0.08em] px-0.5 w-full">
              {renderTokensDom(tok.num, `${k}-num`, options)}
            </span>
            <span className="pt-[0.08em] px-0.5 w-full">
              {renderTokensDom(tok.den, `${k}-den`, options)}
            </span>
          </span>
        );
    }
  });
}

export function renderSciText(text: string, options: RenderSciOptions = {}): React.ReactNode {
  if (!text) return null;
  const tokens = tokenizeSci(text, { bold: options.bold ?? true });
  return renderTokensDom(tokens, 'sci', options);
}

export interface SciTextProps {
  text?: string | null;
  bold?: boolean;
  className?: string;
  strongClassName?: string;
  as?: 'span' | 'div' | 'p';
}

export const SciText: React.FC<SciTextProps> = ({
  text,
  bold = true,
  className,
  strongClassName,
  as = 'span',
}) => {
  if (!text) return null;
  const content = renderSciText(text, { bold, strongClassName });
  if (as === 'div') return <div className={className}>{content}</div>;
  if (as === 'p') return <p className={className}>{content}</p>;
  if (className) return <span className={className}>{content}</span>;
  return <>{content}</>;
};

function renderTokensSvg(
  tokens: SciToken[],
  keyPrefix: string,
  depth = 0
): React.ReactNode {
  return tokens.map((tok, idx) => {
    const k = `${keyPrefix}-${idx}`;
    switch (tok.type) {
      case 'text':
        return <React.Fragment key={k}>{tok.value}</React.Fragment>;
      case 'sub':
        return (
          <tspan
            key={k}
            baselineShift="sub"
            fontSize={depth === 0 ? '74%' : '82%'}
          >
            {renderTokensSvg(tok.children, k, depth + 1)}
          </tspan>
        );
      case 'sup':
        return (
          <tspan
            key={k}
            baselineShift="super"
            fontSize={depth === 0 ? '74%' : '82%'}
          >
            {renderTokensSvg(tok.children, k, depth + 1)}
          </tspan>
        );
      case 'bold':
        return (
          <tspan key={k} fontWeight="700">
            {renderTokensSvg(tok.children, k, depth)}
          </tspan>
        );
      case 'frac':
        return (
          <tspan key={k}>
            <tspan baselineShift="super" fontSize="78%">
              {renderTokensSvg(tok.num, `${k}-num`, depth + 1)}
            </tspan>
            <tspan fontSize="85%">⁄</tspan>
            <tspan baselineShift="sub" fontSize="78%">
              {renderTokensSvg(tok.den, `${k}-den`, depth + 1)}
            </tspan>
          </tspan>
        );
    }
  });
}

export function renderSciSvgSpans(text: string): React.ReactNode {
  if (!text) return null;
  const tokens = tokenizeSci(text, { bold: false });
  return renderTokensSvg(tokens, 'svg');
}

export const SciSvgText: React.FC<{ text?: string | null }> = ({ text }) => {
  if (!text) return null;
  return <>{renderSciSvgSpans(text)}</>;
};

function tokenVisualLength(tokens: SciToken[]): number {
  let len = 0;
  for (const tok of tokens) {
    if (tok.type === 'text') len += tok.value.length;
    else if (tok.type === 'frac') len += tokenVisualLength(tok.num) + 1 + tokenVisualLength(tok.den);
    else len += tokenVisualLength(tok.children);
  }
  return len;
}

function sliceTokens(tokens: SciToken[], maxLen: number): { tokens: SciToken[]; truncated: boolean } {
  const out: SciToken[] = [];
  let remaining = maxLen;

  for (const tok of tokens) {
    if (remaining <= 0) {
      return { tokens: out, truncated: true };
    }
    if (tok.type === 'text') {
      if (tok.value.length <= remaining) {
        out.push(tok);
        remaining -= tok.value.length;
      } else {
        out.push({ type: 'text', value: tok.value.slice(0, remaining) });
        return { tokens: out, truncated: true };
      }
    } else {
      const tokLen =
        tok.type === 'frac'
          ? tokenVisualLength(tok.num) + 1 + tokenVisualLength(tok.den)
          : tokenVisualLength(tok.children);
      if (tokLen <= remaining) {
        out.push(tok);
        remaining -= tokLen;
      } else {
        return { tokens: out, truncated: true };
      }
    }
  }
  return { tokens: out, truncated: false };
}

function serializeTokensToRaw(tokens: SciToken[]): string {
  return tokens
    .map((tok) => {
      if (tok.type === 'text') return tok.value;
      if (tok.type === 'frac') return `${serializeTokensToRaw(tok.num)}/${serializeTokensToRaw(tok.den)}`;
      const inner = serializeTokensToRaw(tok.children);
      if (tok.type === 'sub') return `_{${inner}}`;
      if (tok.type === 'sup') return `^{${inner}}`;
      return `**${inner}**`;
    })
    .join('');
}

export function truncateSciLabel(text: string, maxVisualLen: number): string {
  if (!text) return '';
  const tokens = tokenizeSci(text, { bold: false });
  if (tokenVisualLength(tokens) <= maxVisualLen) return text;
  const { tokens: sliced, truncated } = sliceTokens(tokens, Math.max(1, maxVisualLen - 1));
  const raw = serializeTokensToRaw(sliced).replace(/[_^\s]+$/, '');
  return truncated ? `${raw}…` : text;
}
