/**
 * 通用弹框（移植自 remittance Popup 实现，按本项目 theme 适配）。
 * Modal + 遮罩 fade in + 内容区底部 slide up。
 *
 * 用法:
 *   <Popup visible={show} onClose={() => setShow(false)} title="Select draw">
 *     ...content...
 *   </Popup>
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Modal,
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
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Colors, FontSize, FontWeight } from '@/src/theme';
import { useI18n } from '@/src/i18n';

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
}: PopupProps) {
  const { t } = useI18n();
  // 底部统一避让系统导航栏: 取 safe-area 实时 insets、启动时系统窗口 insets(initialWindowMetrics,
  // Android edge-to-edge 下含导航栏高度, Modal 内 useSafeAreaInsets 可能取不到时兜底)、最小 16 三者最大
  const { bottom: safeBottom } = useSafeAreaInsets();
  const sysBottom = initialWindowMetrics?.insets.bottom ?? 0;
  const bottom = Math.max(safeBottom, sysBottom, 16);
  const [showModal, setShowModal] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [keyboardTop, setKeyboardTop] = useState<number>();
  const keyboardOffset = keyboardTop === undefined ? 0 : Math.max(0, viewportHeight - keyboardTop);
  const contentMaxHeight = keyboardTop === undefined ? maxHeight : Math.min(maxHeight, Math.max(0, keyboardTop - 52));

  const overlayAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);
  const modalOpenRef = useRef(false);

  const handleShow = useCallback(() => {
    if (modalOpenRef.current) return;
    modalOpenRef.current = true;
    isClosingRef.current = false;
    overlayAnim.setValue(0);
    contentAnim.setValue(0);
    setKeyboardTop(undefined);
    setShowModal(true);
  }, [overlayAnim, contentAnim]);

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
        isClosingRef.current = false;
        modalOpenRef.current = false;
        setShowModal(false);
        onClose();
        afterClose?.();
      });
    },
    [duration, overlayAnim, contentAnim, onClose],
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
      <View
        style={styles.overlay}
        onLayout={avoidKeyboard ? (event) => setViewportHeight(event.nativeEvent.layout.height) : undefined}
      >
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: overlayAnim, backgroundColor: overlayColor }]}
        />
        {/* 遮罩层: 仅暴露内容区之外的区域, 点内容区不触发关闭 */}
        <Pressable
          style={styles.shim}
          accessibilityRole="button"
          accessibilityLabel={t('language.close')}
          onPress={closePopup}
        />
        <Animated.View
          style={[
            styles.content,
            styles.contentAbs,
            contentFullHeight && styles.contentFullHeight,
            {
              backgroundColor: contentBg,
              paddingBottom: contentFullHeight ? 0 : bottom,
              opacity: contentOpacity,
              transform: [{ translateY: contentTranslateY }],
            },
            contentStyle,
            avoidKeyboard && keyboardTop !== undefined ? { bottom: keyboardOffset, paddingBottom: 12 } : null,
          ]}
        >
          {renderHandle ? (
            <View style={styles.handleWrap}>
              <View style={styles.handle} />
            </View>
          ) : null}

          {title ? (
            <View style={[styles.header, headerStyle]}>
              <Text style={[styles.title, titleStyle]}>{title}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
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
    </Modal>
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
    paddingTop: 12,
    paddingBottom: 4,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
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
