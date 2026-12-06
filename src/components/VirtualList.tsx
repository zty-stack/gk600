import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface VirtualListProps<T> {
  items: T[];
  height?: number;
  estimatedItemHeight?: number;
  overscan?: number;
  itemKey: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => React.ReactNode;
  className?: string;
}

export function VirtualList<T>({
  items,
  height = 560,
  estimatedItemHeight = 140,
  overscan = 3,
  itemKey,
  renderItem,
  className = '',
}: VirtualListProps<T>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [heightsVersion, setHeightsVersion] = useState(0);
  const heightsRef = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    heightsRef.current.clear();
    setScrollTop(0);
    if (containerRef.current) containerRef.current.scrollTop = 0;
    setHeightsVersion((v) => v + 1);
  }, [items.length]);

  const measureRef = useCallback((idx: number, el: HTMLDivElement | null) => {
    if (!el) return;
    const h = el.getBoundingClientRect().height;
    if (h > 0 && Math.abs((heightsRef.current.get(idx) ?? -1) - h) > 2) {
      heightsRef.current.set(idx, h);
      setHeightsVersion((v) => v + 1);
    }
  }, []);

  const { offsets, totalHeight } = useMemo(() => {
    const offs = new Float64Array(items.length + 1);
    for (let i = 0; i < items.length; i++) {
      offs[i + 1] = offs[i] + (heightsRef.current.get(i) ?? estimatedItemHeight);
    }
    return { offsets: offs, totalHeight: offs[items.length] || 0 };
  }, [items.length, estimatedItemHeight, heightsVersion]);

  // Binary search start index
  let lo = 0;
  let hi = Math.max(0, items.length - 1);
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (offsets[mid + 1] <= scrollTop) lo = mid + 1;
    else hi = mid;
  }
  const startIdx = Math.max(0, lo - overscan);

  const viewBottom = scrollTop + height;
  let endIdx = startIdx;
  while (endIdx < items.length && offsets[endIdx] < viewBottom) {
    endIdx++;
  }
  endIdx = Math.min(items.length, endIdx + overscan);

  const visibleSlice = items.slice(startIdx, endIdx);

  return (
    <div
      ref={containerRef}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      style={{ height, overflowY: 'auto', contain: 'strict' }}
      className={`relative rounded-xl border border-slate-200 bg-[#F8F6F1]/50 p-2 ${className}`}
    >
      <div style={{ height: totalHeight, position: 'relative', width: '100%' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            transform: `translateY(${offsets[startIdx] || 0}px)`,
          }}
          className="space-y-2"
        >
          {visibleSlice.map((item, localIdx) => {
            const globalIdx = startIdx + localIdx;
            return (
              <div
                key={itemKey(item, globalIdx)}
                ref={(el) => measureRef(globalIdx, el)}
              >
                {renderItem(item, globalIdx)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
