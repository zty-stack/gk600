import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../App';

vi.mock('../hooks/useTabPreload', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../hooks/useTabPreload')>();
  return {
    ...actual,
    preloadTab: () => undefined,
  };
});

function installBrowserMocks() {
  window.localStorage.clear();

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });

  window.scrollTo = vi.fn();

  if (typeof globalThis.ResizeObserver === 'undefined') {
    class MockResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    Object.defineProperty(globalThis, 'ResizeObserver', {
      writable: true,
      value: MockResizeObserver,
    });
  }
}

describe('GK750 E2E Workbench Flows', () => {
  beforeEach(() => {
    cleanup();
    installBrowserMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('switches primary routes and retains state cleanly', async () => {
    render(<App />);

    expect(screen.getByText(/今日主线：/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '设置与数据' }));
    expect(await screen.findByText('基线与冲刺日历')).toBeTruthy();
    expect(screen.getByText('数据与隐私')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '客户端与说明' }));
    expect(await screen.findByText('关于 750 作战台')).toBeTruthy();
    expect(screen.getByText(/当前收录/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: '今日作战' }));
    expect(await screen.findByText(/今日主线：/)).toBeTruthy();
  });

  it('captures a mistake via QuickCaptureModal and displays it in the mistake review queue', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /快录错题/ }));
    const stemInput = await screen.findByPlaceholderText(/MnO4- \+ Fe2\+/);
    const uniqueStem = '带电粒子在有界匀强磁场中发生偏转时半径 R = mv/(qB) 临界角判定';
    fireEvent.change(stemInput, { target: { value: uniqueStem } });

    const submitBtn = screen.getByRole('button', { name: /一键入错题回炉/ });
    fireEvent.click(submitBtn);

    fireEvent.click(screen.getByRole('button', { name: '记忆与复盘' }));
    const mistakesTab = await screen.findByRole('button', { name: '错题四档复习' });
    fireEvent.click(mistakesTab);

    await waitFor(
      () => {
        expect(screen.getByText(new RegExp(uniqueStem.slice(0, 18)))).toBeTruthy();
      },
      { timeout: 6000 }
    );
  }, 15000);

  it('runs a FullExamSimView timed simulation from lobby to auto-graded report', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: '考场与推演' }));
    const simTab = await screen.findByRole('button', { name: '限时套题训练' });
    fireEvent.click(simTab);

    const startBtn = await screen.findByRole(
      'button',
      { name: '发卷开始限时训练' },
      { timeout: 10000 }
    );
    fireEvent.click(startBtn);

    const submitExamBtn = await screen.findByRole(
      'button',
      { name: /交卷并自动批改/ },
      { timeout: 6000 }
    );
    fireEvent.click(submitExamBtn);

    const confirmBtn = await screen.findByRole('button', { name: '确认立即交卷' });
    fireEvent.click(confirmBtn);

    expect(
      await screen.findByText(/套题阅卷完毕/, {}, { timeout: 6000 })
    ).toBeTruthy();
  }, 15000);
});
