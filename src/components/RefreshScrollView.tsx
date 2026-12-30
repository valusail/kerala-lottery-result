/** 列表下拉刷新及触底加载，Figma 1997:5799 / 1997:6174；正文保持原位。 */
import { createContext, useCallback, useEffect, useRef, type ComponentProps } from 'react';
import { Platform, StyleSheet, type NativeScrollEvent, type ScrollViewProps, type ViewStyle } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView, type GestureType } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { PullRefreshIndicator } from '@/src/components/PullRefreshIndicator';

// 防止移动浏览器把顶部下拉继续传给文档并触发整页刷新。
const WEB_SCROLL_STYLE = { overscrollBehaviorY: 'contain' } as ViewStyle;
const HIDDEN_TOP = -64;
const MAX_TOP = 140;
const REFRESH_TOP = 140;
const SPRING = { damping: 24, stiffness: 240, overshootClamping: true };

type RefreshScrollViewProps = Omit<ScrollViewProps, 'onScroll'> & {
  ref?: ComponentProps<typeof Animated.ScrollView>['ref'];
  onRefresh: () => Promise<unknown>;
  isActive: boolean;
  enablePullToRefresh: boolean;
  enableLoadMore: boolean;
  scrollOffset?: SharedValue<number>;
  onEndReached?: () => void;
};

export const ParentScrollGestureContext = createContext<GestureType | null>(null);

export function RefreshScrollView({
  onRefresh,
  isActive,
  enablePullToRefresh,
  enableLoadMore,
  scrollOffset,
  onEndReached,
  children,
  ...props
}: RefreshScrollViewProps) {
  const internalOffset = useSharedValue(0);
  const scrollY = scrollOffset ?? internalOffset;
  const top = useSharedValue(HIDDEN_TOP);
  const rotation = useSharedValue(0);
  const isBusy = useSharedValue(false);
  const isPulling = useSharedValue(false);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const isMounted = useRef(true);
  const generation = useRef(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      generation.current += 1;
      cancelAnimation(top);
      cancelAnimation(rotation);
    };
  }, [rotation, top]);

  useEffect(() => {
    if (!isActive || !enablePullToRefresh) {
      generation.current += 1;
      cancelAnimation(top);
      cancelAnimation(rotation);
      top.set(HIDDEN_TOP);
      isBusy.set(false);
      isPulling.set(false);
    }
  }, [enablePullToRefresh, isActive, isBusy, isPulling, rotation, top]);

  const refresh = useCallback(async () => {
    const currentGeneration = ++generation.current;
    try {
      await onRefresh();
    } catch {
      // 请求错误由页面的原有错误态展示；失败也必须收起刷新圈，允许重试。
    } finally {
      if (isMounted.current && generation.current === currentGeneration) {
        top.set(
          withTiming(HIDDEN_TOP, { duration: 220 }, (finished) => {
            if (finished) {
              cancelAnimation(rotation);
              isBusy.set(false);
            }
          }),
        );
      }
    }
  }, [isBusy, onRefresh, rotation, top]);

  const recordScroll = (event: NativeScrollEvent) => {
    'worklet';
    const offset = Math.max(0, event.contentOffset.y);
    const previousOffset = scrollY.get();
    scrollY.set(offset);
    if (!isActive || !enableLoadMore || !onEndReached) return;
    const viewport = event.layoutMeasurement.height;
    const nearEnd = viewport > 0 && event.contentSize.height - viewport - offset <= viewport / 4;
    if (nearEnd && offset > previousOffset && !isBusy.get()) {
      scheduleOnRN(onEndReached);
    }
  };
  const scrollHandler = useAnimatedScrollHandler((event) => recordScroll(event));
  function beginPull() {
    'worklet';
    cancelAnimation(top);
    cancelAnimation(rotation);
    isPulling.set(true);
  }
  function updatePull(distance: number) {
    'worklet';
    top.set(Math.min(MAX_TOP, HIDDEN_TOP + Math.max(0, distance)));
    rotation.set(Math.max(0, distance) * 1.5);
  }
  function finishPull(success: boolean) {
    'worklet';
    isPulling.set(false);
    if (!isActive || !enablePullToRefresh) {
      top.set(withSpring(HIDDEN_TOP, SPRING));
      return;
    }
    if (!success || top.get() < MAX_TOP) {
      top.set(withSpring(HIDDEN_TOP, SPRING));
      return;
    }
    isBusy.set(true);
    top.set(
      withSpring(REFRESH_TOP, SPRING, (finished) => {
        if (finished) scheduleOnRN(refresh);
      }),
    );
    if (!reduceMotion) {
      rotation.set(withRepeat(withTiming(rotation.get() + 360, { duration: 800, easing: Easing.linear }), -1));
    }
  }

  const nativeScroll = Gesture.Native();
  const pull = Gesture.Pan()
    .enabled(isActive && enablePullToRefresh)
    .manualActivation(true)
    .maxPointers(1)
    .blocksExternalGesture(nativeScroll)
    .onTouchesDown((event, manager) => {
      if (isBusy.get() || scrollY.get() > 0.5 || event.numberOfTouches !== 1) {
        manager.fail();
        return;
      }
      const touch = event.allTouches[0];
      if (!touch) {
        manager.fail();
        return;
      }
      startX.set(touch.absoluteX);
      startY.set(touch.absoluteY);
    })
    .onTouchesMove((event, manager) => {
      if (isBusy.get() || isPulling.get()) return;
      const touch = event.allTouches[0];
      if (!touch) return;
      const dx = touch.absoluteX - startX.get();
      const dy = touch.absoluteY - startY.get();
      if (dy < -8 || (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) || scrollY.get() > 0.5) {
        manager.fail();
      } else if (dy > 8) {
        manager.activate();
      }
    })
    .onStart(beginPull)
    .onUpdate((event) => updatePull(event.translationY))
    .onEnd((_event, success) => finishPull(success))
    .onFinalize(() => {
      if (isPulling.get()) finishPull(false);
    });

  // 浏览器滚动时会取消 pointer 事件。只观察顶部手指的 touch 事件，把纵向滚动和横向卡片滑动交给浏览器。
  const webStart = useRef<{ x: number; y: number } | null>(null);
  function endWebPull(success: boolean) {
    webStart.current = null;
    if (isPulling.get()) finishPull(success && isActive);
  }
  function startWebPull(x: number, y: number) {
    endWebPull(false);
    if (enablePullToRefresh && isActive && scrollY.get() <= 0.5 && !isBusy.get()) {
      webStart.current = { x, y };
    }
  }
  function moveWebPull(x: number, y: number) {
    const start = webStart.current;
    if (!start) return;
    if (!enablePullToRefresh || !isActive || scrollY.get() > 0.5) return endWebPull(false);
    const dx = Math.abs(x - start.x);
    const dy = y - start.y;
    if (!isPulling.get()) {
      if (dy < -8 || (dx > 8 && dx > Math.abs(dy))) return endWebPull(false);
      if (dy <= 8) return;
      beginPull();
    }
    updatePull(dy);
  }

  const position = useAnimatedStyle(() => ({ transform: [{ translateY: top.get() }] }));
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.get()}deg` }] }));

  const isWeb = Platform.OS === 'web';
  const scrollView = (
    <Animated.ScrollView
      {...props}
      style={isWeb ? [props.style, WEB_SCROLL_STYLE] : props.style}
      onScroll={isWeb ? (event) => recordScroll(event.nativeEvent) : scrollHandler}
      scrollEventThrottle={16}
      bounces={false}
      overScrollMode="never"
    >
      {children}
    </Animated.ScrollView>
  );
  const indicator = (
    <Animated.View pointerEvents="none" accessible={false} style={[styles.indicator, position]}>
      <Animated.View style={[styles.asset, spin]}>
        <PullRefreshIndicator />
      </Animated.View>
    </Animated.View>
  );
  if (isWeb) {
    return (
      <Animated.View
        style={styles.root}
        onTouchStart={({ nativeEvent: { touches } }) => {
          if (touches.length === 1) startWebPull(touches[0].pageX, touches[0].pageY);
          else endWebPull(false);
        }}
        onTouchMove={({ nativeEvent: { touches } }) => {
          if (touches.length === 1) moveWebPull(touches[0].pageX, touches[0].pageY);
        }}
        onPointerDown={({ nativeEvent: e }) => {
          if (e.pointerType === 'mouse' && e.button === 0) startWebPull(e.clientX, e.clientY);
        }}
        onPointerMove={({ nativeEvent: e }) => {
          if (e.pointerType === 'mouse' && e.buttons === 1) moveWebPull(e.clientX, e.clientY);
        }}
        onPointerUp={({ nativeEvent: e }) => {
          if (e.pointerType === 'mouse') endWebPull(true);
        }}
        onPointerLeave={({ nativeEvent: e }) => {
          if (e.pointerType === 'mouse') endWebPull(false);
        }}
        onTouchEnd={() => endWebPull(true)}
        onTouchCancel={() => endWebPull(false)}
      >
        {scrollView}
        {indicator}
      </Animated.View>
    );
  }
  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={pull}>
        <Animated.View style={styles.root} collapsable={false}>
          <GestureDetector gesture={nativeScroll}>
            <ParentScrollGestureContext.Provider value={nativeScroll}>{scrollView}</ParentScrollGestureContext.Provider>
          </GestureDetector>
          {indicator}
        </Animated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  indicator: { position: 'absolute', top: 0, left: '50%', marginLeft: -22, width: 44, height: 44, zIndex: 2 },
  asset: { position: 'absolute', left: -20, top: -20, width: 84, height: 84 },
});
