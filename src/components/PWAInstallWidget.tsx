import React, { useState } from 'react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWA';
import { Download, WifiOff } from 'lucide-react';

export const PWAInstallWidget: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const isOnline = useOnlineStatus();

  return (
    <>
      {/* 离线状态轻提示 */}
      {!isOnline && (
        <div className="fixed bottom-16 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-sm">
          <WifiOff className="h-3.5 w-3.5 text-amber-700" />
          <span>离线模式 · 本地缓存题库可用</span>
        </div>
      )}

      {/* 安装按钮（未安装且支持时显示） */}
      {!isInstalled && (isInstallable || isIOS) && (
        <div className="px-2 pt-1">
          {isInstallable ? (
            <button
              type="button"
              onClick={install}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>安装客户端 App</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>安装到苹果桌面</span>
            </button>
          )}
        </div>
      )}

      {/* iOS 安装指引弹窗 */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-slate-900">在 iPhone / iPad 上安装 App</h3>
            <p className="text-xs leading-relaxed text-slate-600">
              1. 点击 Safari 浏览器底部的 <strong className="text-slate-900">“分享”</strong> 图标。<br />
              2. 在菜单中向下滚动并点击 <strong className="text-slate-900">“添加到主屏幕”</strong>。<br />
              3. 点击右上角“添加”，即可获得和原生 App 完全一样的全屏离线刷题体验！
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </>
  );
};
