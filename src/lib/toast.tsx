/**
 * 全局 Toast 单例：Toast.show / Toast.loading / Toast.hide。
 * 用法：
 *   import { Toast } from '@/src/lib/toast';
 *   Toast.show('Copied');
 *   Toast.loading('Checking…');  await task(); Toast.hide();
 *
 * 宿主组件 <ToastHost /> 挂一次（根布局），全局任意位置调用。
 * 页内浮层、自动消失、无外部依赖。
 */
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/src/theme';

interface ToastState {
  visible: boolean;
  message: string | null;
  loading: boolean;
}

type Listener = (state: ToastState) => void;

let state: ToastState = { visible: false, message: null, loading: false };
const listeners = new Set<Listener>();
let timer: ReturnType<typeof setTimeout> | null = null;

function setState(next: ToastState) {
  state = next;
  listeners.forEach((l) => l(state));
}

function clearTimer() {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

function scheduleHide(durationMs: number) {
  clearTimer();
  timer = setTimeout(() => setState({ visible: false, message: null, loading: false }), durationMs);
}

export const Toast = {
  /** 普通提示，自动消失（默认 2200ms）。 */
  show(message: string, durationMs = 2200) {
    setState({ visible: true, message, loading: false });
    scheduleHide(durationMs);
  },
  /** 加载态浮层，需手动 hide。可选文案。 */
  loading(message?: string) {
    clearTimer();
    setState({ visible: true, message: message ?? null, loading: true });
  },
  /** 关闭（loading 结束 / 手动关闭）。 */
  hide() {
    clearTimer();
    setState({ visible: false, message: null, loading: false });
  },
};

/** 挂一次的全局宿主。水平 + 垂直居中，不拦截触摸。 */
export function ToastHost() {
  const [s, setS] = useState<ToastState>(state);
  useEffect(() => {
    const listener: Listener = (next) => setS(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  if (!s.visible) return null;
  return (
    <View style={styles.overlay} pointerEvents="none">
      <View style={[styles.toast, s.loading ? styles.loading : null]} accessibilityRole="alert">
        {s.loading ? <ActivityIndicator size="small" color={Colors.white} /> : null}
        {s.message ? <Text style={styles.toastText}>{s.message}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  toast: {
    maxWidth: '82%',
    borderRadius: 10,
    backgroundColor: 'rgba(20,20,20,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  loading: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  toastText: {
    color: Colors.white,
    fontSize: 13,
    textAlign: 'center',
  },
});
