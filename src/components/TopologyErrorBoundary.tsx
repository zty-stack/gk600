import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onFallbackAction?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class TopologyErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[TopologyErrorBoundary] caught an error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onFallbackAction) {
      this.props.onFallbackAction();
    }
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-6 text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-red-700 font-bold text-sm">
            <AlertCircle className="h-5 w-5" />
            <span>知识拓扑渲染发生异常，已启动保护机制</span>
          </div>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {this.state.error?.message || '移动端或图形环境加载受限，您可以点击下方按钮重置拓扑图，或切换到「跨科同构桥」与「单科因果链」浏览完整考点知识链。'}
          </p>
          <div className="flex justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重新加载拓扑图</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
