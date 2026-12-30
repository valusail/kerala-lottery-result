/**
 * 通用弹框（移植自 remittance Popup 实现，按本项目 theme 适配）。
 * Modal + 遮罩 fade in + 内容区底部 slide up。
 *
 * 用法:
 *   <Popup visible={show} onClose={() => setShow(false)} title="Select draw">
 *     ...content...
 *   </Popup>
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  TextStyle,
  type StyleProp,
} from 'react-native';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Colors, FontSize, FontWeight } from '@/src/theme';

type DismissPopup = (afterClose?: () => void) => void;

export interface PopupProps {
  /** 是否显示 */
  visible: boolean;
  /** 点击遮罩/关闭按钮时触发（关闭动画播完后调用） */
  onClose: () => void;
  /** 可选：弹框标题（显示在内容区顶部） */
  title?: string;
  /** 可选：是否显示顶部抓手 */
  renderHandle?: boolean;
  /** 可选：是否支持面板下拖关闭（面板区域内向下拖动, 跟手, 过阈值松手→关闭, 否则回弹；需配 renderHandle） */
  dragToDismiss?: boolean;
  /** 弹框内容 */
  children: React.ReactNode | ((dismiss: DismissPopup) => React.ReactNode);
  /** 显示在弹框内容之上的非交互浮层。 */
  overlayContent?: React.ReactNode;
  /** 是否可滚动 */
  scrollable?: boolean;
  /** 输入弹层按可用空间避让系统键盘。 */
  avoidKeyboard?: boolean;
  /** 最大内容高度（超出后 scrollable 区域滚动） */
  maxHeight?: number;
  /** 自定义内容区背景色 */
  contentBg?: string;
  /** 自定义遮罩背景色 */
  overlayColor?: string;
  /** 动画时长(ms) */
  duration?: number;
  /** 额外样式传给内容区 */
  contentStyle?: StyleProp<ViewStyle>;
  /** 额外样式传给 scrollWrap（内容区容器） */
  contentStyleScroll?: StyleProp<ViewStyle>;
  /** 内容区是否撑满整个弹窗高度（背景延伸到弹窗底部，全屏白底弹层） */
  contentFullHeight?: boolean;
  /** 面板整体附加的 translateY（调用方 Animated.Value/插值驱动）: 与开合 slide、面板下拖位移叠加，
   *  全走 transform 原生管线 —— 用于「面板悬浮上移」类效果（如日历行数变化时整体上移露出遮罩） */
  contentLiftY?: Animated.AnimatedNode | number;
  /** 标题文字样式覆盖 */
  titleStyle?: StyleProp<TextStyle>;
  /** 标题行整体样式覆盖 */
  headerStyle?: StyleProp<ViewStyle>;
  /** 关闭 X 颜色覆盖 */
  closeIconColor?: string;
}

export function Popup({
  visible,
  onClose,
  title,
  renderHandle,
  dragToDismiss = false,
  children,
  overlayContent,
  scrollable = false,
  avoidKeyboard = false,
  maxHeight = 480,
  contentBg = Colors.surface,
  overlayColor = 'rgba(0,0,0,0.35)',
  duration = 200,
  contentStyle,
  contentStyleScroll,
  contentFullHeight = false,
  titleStyle,
  headerStyle,
  closeIconColor = Colors.muted,
  contentLiftY,
}: PopupProps) {
  // 底部 inset 在 Modal 内嵌套的 SafeAreaProvider 子树内读取（见 ContentSheet），
  // 读的是 Modal 自身窗口的 safe-area（Android 含系统导航栏），而非外层根 Provider
  const [showModal, setShowModal] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [keyboardTop, setKeyboardTop] = useState<number>();
  const keyboardOffset = keyboardTop === undefined ? 0 : Math.max(0, viewportHeight - keyboardTop);
  const contentMaxHeight = keyboardTop === undefined ? maxHeight : Math.min(maxHeight, Math.max(0, keyboardTop - 52));

  const overlayAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  /** 面板下拖位移（0=贴底, >0=被拖下）; dragToDismiss 时跟手, 过阈值松手→关闭, 否则回弹 */
  const dragY = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);
  const modalOpenRef = useRef(false);

  const handleShow = useCallback(() => {
    if (modalOpenRef.current) return;
    modalOpenRef.current = true;
    isClosingRef.current = false;
    overlayAnim.setValue(0);
    contentAnim.setValue(0);
    dragY.setValue(0);
    setKeyboardTop(undefined);
    setShowModal(true);
  }, [overlayAnim, contentAnim, dragY]);

  // 原生视图显示后再启动动画，避免挂载时回写初始位置造成先下后上的闪动。
  const handleModalShow = useCallback(() => {
    if (!modalOpenRef.current || isClosingRef.current) return;
    Animated.timing(overlayAnim, {
      toValue: 1,
      duration: Math.min(duration, 200),
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
    Animated.timing(contentAnim, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [duration, overlayAnim, contentAnim]);

  /** 关闭收尾（状态复位 + 回调）: handleHide（遮罩/标题 X）与面板下拖关闭共用。 */
  const finishClose = useCallback(() => {
    isClosingRef.current = false;
    modalOpenRef.current = false;
    setShowModal(false);
    onClose();
  }, [onClose]);

  const handleHide = useCallback<DismissPopup>(
    (afterClose) => {
      if (isClosingRef.current || !modalOpenRef.current) return;
      isClosingRef.current = true;
      Animated.parallel([
        Animated.timing(overlayAnim, {
          toValue: 0,
          duration: Math.min(duration, 200),
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(contentAnim, {
          toValue: 0,
          duration: duration * 0.8,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished) return;
        finishClose();
        afterClose?.();
      });
    },
    [duration, overlayAnim, contentAnim, finishClose],
  );

  // 面板下拖关闭（dragToDismiss）: 手势挂在面板内容容器（整个面板区域, 不含背景遮罩）,
  // 面板内任意位置「向下且纵向为主」的拖动即接管: 跟手位移 dragY 叠加到内容 translateY;
  // 松手过阈值→跟到离屏并淡出遮罩后关闭, 未过阈值→回弹。抓手为独立 Pressable, 点按即关闭（原有行为）。
  const dragResponder = useMemo(
    () =>
      dragToDismiss
        ? PanResponder.create({
            onMoveShouldSetPanResponder: (_e, g) => g.dy > 8 && g.dy > Math.abs(g.dx) * 1.5,
            onPanResponderGrant: () => dragY.setValue(0),
            onPanResponderMove: (_e, g) => dragY.setValue(Math.max(0, g.dy)),
            onPanResponderRelease: (_e, g) => {
              if (g.dy > 120 || g.vy > 0.8) {
                Animated.parallel([
                  Animated.timing(dragY, {
                    toValue: 400,
                    duration: 180,
                    easing: Easing.in(Easing.quad),
                    useNativeDriver: true,
                  }),
                  Animated.timing(overlayAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
                ]).start(() => {
                  dragY.setValue(0);
                  contentAnim.setValue(0);
                  finishClose();
                });
              } else {
                // 未过阈值: 回弹。点按关闭不在此处理 —— 面板内点按（选日期/Clear 等）绝不能误关，
                // 「点按即关」只属于抓手（独立 Pressable）；此处轻点/小位移一律回弹
                Animated.timing(dragY, {
                  toValue: 0,
                  duration: 200,
                  easing: Easing.out(Easing.quad),
                  useNativeDriver: true,
                }).start();
              }
            },
            onPanResponderTerminate: () => {
              dragY.setValue(0);
            },
          })
        : null,
    [dragToDismiss, dragY, overlayAnim, contentAnim, finishClose],
  );

  useEffect(() => {
    if (visible) {
      handleShow();
    } else {
      handleHide();
    }
  }, [visible, handleShow, handleHide]);

  useEffect(() => {
    if (!avoidKeyboard || !showModal) return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : 'keyboardDidShow';
    const show = Keyboard.addListener(showEvent, ({ endCoordinates }) => setKeyboardTop(endCoordinates.screenY));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardTop(undefined));
    return () => {
      show.remove();
      hide.remove();
    };
  }, [avoidKeyboard, showModal]);

  useEffect(
    () => () => {
      overlayAnim.stopAnimation();
      contentAnim.stopAnimation();
    },
    [overlayAnim, contentAnim],
  );

  const closePopup = () => handleHide();
  const content = typeof children === 'function' ? children(handleHide) : children;

  const contentTranslateY = contentAnim.interpolate({ inputRange: [0, 1], outputRange: [400, 0] });
  const contentOpacity = contentAnim.interpolate({ inputRange: [0, 0.05, 1], outputRange: [0, 1, 1] });

  return (
    <Modal
      visible={showModal}
      transparent
      animationType="none"
      onShow={handleModalShow}
      onRequestClose={closePopup}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {/* Modal 是独立原生窗口: 外层 SafeAreaProvider 的 insets 覆盖不到它。嵌套一层 Provider
          (以启动窗口 metrics 为初值避免首帧闪动), PopupOverlay 在其内部读 Modal 自身窗口的
          safe-area insets (Android 下含系统导航栏), 实现统一的底部安全区避让 */}
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <PopupOverlay
          avoidKeyboard={avoidKeyboard}
          content={content}
          contentBg={contentBg}
          contentFullHeight={contentFullHeight}
          contentMaxHeight={contentMaxHeight}
          contentLiftY={contentLiftY}
          contentOpacity={contentOpacity}
          contentStyle={contentStyle}
          contentStyleScroll={contentStyleScroll}
          contentTranslateY={contentTranslateY}
          closePopup={closePopup}
          closeIconColor={closeIconColor}
          dragToDismiss={dragToDismiss}
          dragY={dragY}
          dragResponder={dragResponder}
          headerStyle={headerStyle}
          keyboardOffset={keyboardOffset}
          keyboardTop={keyboardTop}
          overlayAnim={overlayAnim}
          overlayColor={overlayColor}
          overlayContent={overlayContent}
          renderHandle={renderHandle}
          scrollable={scrollable}
          setViewportHeight={setViewportHeight}
          title={title}
          titleStyle={titleStyle}
        />
      </SafeAreaProvider>
    </Modal>
  );
}

/** Modal 内容子树: 必须在嵌套 SafeAreaProvider 内渲染, 才能读到 Modal 窗口自身的 safe-area。 */
function PopupOverlay({
  avoidKeyboard,
  content,
  contentBg,
  contentFullHeight,
  contentLiftY,
  contentMaxHeight,
  contentOpacity,
  contentStyle,
  contentStyleScroll,
  contentTranslateY,
  closePopup,
  closeIconColor,
  dragToDismiss,
  dragY,
  dragResponder,
  headerStyle,
  keyboardOffset,
  keyboardTop,
  overlayAnim,
  overlayColor,
  overlayContent,
  renderHandle,
  scrollable,
  setViewportHeight,
  title,
  titleStyle,
}: {
  avoidKeyboard: boolean;
  content: React.ReactNode;
  contentBg: string;
  contentFullHeight: boolean;
  contentMaxHeight: number;
  contentLiftY?: Animated.AnimatedNode | number;
  contentOpacity: Animated.AnimatedInterpolation<number>;
  contentStyle: StyleProp<ViewStyle>;
  contentStyleScroll: StyleProp<ViewStyle>;
  contentTranslateY: Animated.AnimatedInterpolation<number>;
  closePopup: () => void;
  closeIconColor: string;
  dragToDismiss: boolean;
  dragY: Animated.Value;
  dragResponder: ReturnType<typeof PanResponder.create> | null;
  headerStyle: StyleProp<ViewStyle>;
  keyboardOffset: number;
  keyboardTop: number | undefined;
  overlayAnim: Animated.Value;
  overlayColor: string;
  overlayContent?: React.ReactNode;
  renderHandle?: boolean;
  scrollable: boolean;
  setViewportHeight: (h: number) => void;
  title?: string;
  titleStyle: StyleProp<TextStyle>;
}) {
  // Modal 是独立原生窗口（navigationBarTranslucent 让窗口延伸到系统导航栏之下），外层
  // SafeAreaProvider 的 insets 覆盖不到它 → Modal 内嵌套一层 Provider（以启动窗口 metrics
  // 为初值避免首帧闪动），这里直接读 Modal 自身窗口的安全区 insets（Android 含系统导航栏）。
  const { bottom } = useSafeAreaInsets();
  // 面板下拖跟手位移叠加到内容 translateY（dragToDismiss 时生效, 否则恒 0）
  const dragYv = dragToDismiss ? dragY : null;

  return (
    <View
      style={styles.overlay}
      onLayout={avoidKeyboard ? (event) => setViewportHeight(event.nativeEvent.layout.height) : undefined}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: overlayAnim, backgroundColor: overlayColor }]}
      />
      {/* 遮罩层: 仅暴露内容区之外的区域, 点内容区不触发关闭 */}
      <Pressable style={styles.shim} accessibilityRole="button" accessibilityLabel="Close popup" onPress={closePopup} />
      <Animated.View
        {...(dragResponder ? dragResponder.panHandlers : {})}
        style={[
          styles.content,
          styles.contentAbs,
          contentFullHeight && styles.contentFullHeight,
          {
            backgroundColor: contentBg,
            paddingBottom: contentFullHeight ? 0 : bottom,
            opacity: contentOpacity,
            transform: [
              { translateY: contentTranslateY },
              ...(contentLiftY ? [{ translateY: contentLiftY }] : []),
              ...(dragYv ? [{ translateY: dragYv }] : []),
            ],
          },
          contentStyle,
          avoidKeyboard && keyboardTop !== undefined ? { bottom: keyboardOffset, paddingBottom: 12 } : null,
        ]}
      >
        {renderHandle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={closePopup}
            style={styles.handleWrap}
          >
            <View style={styles.handle} />
          </Pressable>
        ) : null}

        {title ? (
          <View style={[styles.header, headerStyle]}>
            <Text style={[styles.title, titleStyle]}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={closePopup}
              hitSlop={10}
              style={styles.closeBtn}
            >
              <Svg width={24} height={24} viewBox="0 0 24 24">
                <Path d="m6 6 12 12M18 6 6 18" stroke={closeIconColor} strokeWidth={2} strokeLinecap="round" />
              </Svg>
            </Pressable>
          </View>
        ) : null}

        {scrollable ? (
          <ScrollView
            style={[
              styles.scrollWrap,
              { maxHeight: contentMaxHeight, flex: contentFullHeight ? 1 : undefined },
              contentStyleScroll,
            ]}
            contentContainerStyle={{
              paddingVertical: avoidKeyboard ? 0 : 8,
              paddingBottom: contentFullHeight ? 0 : undefined,
            }}
            keyboardShouldPersistTaps={avoidKeyboard ? 'handled' : undefined}
            showsVerticalScrollIndicator={false}
          >
            {content}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.scrollWrap,
              { paddingVertical: 8, flex: contentFullHeight ? 1 : undefined },
              contentStyleScroll,
            ]}
          >
            {content}
          </View>
        )}
      </Animated.View>
      {overlayContent}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    // web 用 fixed 固定到视口, native 用 absolute; RN ViewStyle 不含 'fixed', 需断言
    position: Platform.OS === 'web' ? ('fixed' as const as unknown as 'absolute') : 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
  },
  shim: { flex: 1 },
  content: {
    width: '100%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  /** 内容区绝对定位贴底, 垫在遮罩 Pressable 之上, 阻断内容区点击冒泡 */
  contentAbs: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  contentFullHeight: {
    height: '100%',
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
  },
  /* 抓手条 54×4 r2 #C5C4C5（Figma 45:1209, 时间筛选弹框设计值; 当前全仓仅 TimeFilterPicker 使用 renderHandle） */
  handle: {
    width: 54,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.handle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  closeBtn: {
    padding: 4,
  },
  scrollWrap: {
    paddingHorizontal: 20,
  },
});

export default Popup;
