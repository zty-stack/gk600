import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { Modal } from './Modal';

export const PWAInstallWidget: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const isOnline = useOnlineStatus();

  return (
    <>
      {!isOnline && (
        <div className="fixed bottom-16 left-4 z-40 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-sm">
          <WifiOff className="h-3.5 w-3.5 text-amber-700" />
          <span>离线模式 · 本地缓存题库可用</span>
        </div>
      )}

      {isInstalled ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs text-emerald-900">
          当前已安装为独立客户端应用，支持离线刷题与卡片复习。
        </div>
      ) : isInstallable ? (
        <button
          type="button"
          onClick={install}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>安装客户端 App</span>
        </button>
      ) : isIOS ? (
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          <span>查看苹果桌面安装指引</span>
        </button>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          可使用浏览器地址栏「安装应用」按钮或添加到主屏幕，离线也能打开刷题。
        </div>
      )}

      <Modal
        open={showIOSGuide}
        title="在 iPhone / iPad 上安装 App"
        onClose={() => setShowIOSGuide(false)}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">
            1. 点击 Safari 浏览器底部的 <strong className="text-slate-900">“分享”</strong> 图标。<br />
            2. 在菜单中向下滚动并点击 <strong className="text-slate-900">“添加到主屏幕”</strong>。<br />
            3. 点击右上角“添加”，即可获得离线全屏刷题体验。
          </p>
          <button
            type="button"
            onClick={() => setShowIOSGuide(false)}
            className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            我知道了
          </button>
        </div>
      </Modal>
    </>
  );
};
