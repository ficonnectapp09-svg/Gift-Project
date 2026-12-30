import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { AppHeader } from './Cards';

function useKeyboardScrollHelper(enabled, externalRef) {
  const internalRef = useRef(null);
  const scrollRef = externalRef || internalRef;
  const scrollYRef = useRef(0);
  const kbHeightRef = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const scrollToFocusedInput = useCallback((kbHeight) => {
    const activeKb = kbHeight ?? kbHeightRef.current;
    if (!enabled || !activeKb || !scrollRef.current?.scrollTo) return;
    const focused = TextInput.State?.currentlyFocusedInput?.();
    if (!focused || typeof focused.measureInWindow !== 'function') return;

    focused.measureInWindow((_x, y, _w, h) => {
      if (typeof y !== 'number' || typeof h !== 'number') return;
      const winHeight = Dimensions.get('window').height;
      const visibleBottom = winHeight - activeKb - 24;
      const inputBottom = y + h;
      if (inputBottom > visibleBottom) {
        const delta = inputBottom - visibleBottom + 16;
        scrollRef.current?.scrollTo({ y: Math.max(0, scrollYRef.current + delta), animated: true });
      } else if (y < 80) {
        const delta = 80 - y;
        scrollRef.current?.scrollTo({ y: Math.max(0, scrollYRef.current - delta), animated: true });
      }
    });
  }, [enabled, scrollRef]);

  useEffect(() => {
    if (!enabled) return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const subShow = Keyboard.addListener(showEvent, (e) => {
      const h = e?.endCoordinates?.height || 0;
      kbHeightRef.current = h;
      setKeyboardHeight(h);
      setTimeout(() => scrollToFocusedInput(h), 80);
    });
    const subHide = Keyboard.addListener(hideEvent, () => {
      kbHeightRef.current = 0;
      setKeyboardHeight(0);
    });
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, [enabled, scrollToFocusedInput]);

  const onScroll = useCallback((e) => {
    scrollYRef.current = e?.nativeEvent?.contentOffset?.y || 0;
  }, []);

  const onTouchEndCapture = useCallback(() => {
    if (kbHeightRef.current > 0) {
      setTimeout(() => scrollToFocusedInput(kbHeightRef.current), 110);
    }
  }, [scrollToFocusedInput]);

  return { scrollRef, keyboardHeight, onScroll, onTouchEndCapture };
}

export default function ScreenWrapper({
  title,
  subtitle,
  onBack,
  rightElement,
  headerVariant = 'light',
  showHeader = true,
  scrollable = true,
  keyboardAware = false,
  bottomSafeArea = false,
  refreshControl,
  contentContainerStyle,
  scrollRef: externalScrollRef,
  children,
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { scrollRef, keyboardHeight, onScroll, onTouchEndCapture } = useKeyboardScrollHelper(
    keyboardAware,
    externalScrollRef
  );

  const baseBottom = bottomSafeArea ? Math.max(24, insets.bottom + 16) : 24;
  const bottomPad =
    Platform.OS === 'android' && keyboardAware && keyboardHeight > 0
      ? Math.max(baseBottom, keyboardHeight + 32)
      : baseBottom;

  const body = scrollable ? (
    <ScrollView
      ref={scrollRef}
      style={styles.flex}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: bottomPad },
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onTouchEndCapture={onTouchEndCapture}
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex, contentContainerStyle]}>{children}</View>
  );

  const wrappedBody =
    keyboardAware && Platform.OS === 'ios' ? (
      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={showHeader ? 12 : 0}>
        {body}
      </KeyboardAvoidingView>
    ) : (
      body
    );

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: theme.colors.background,
          paddingTop: showHeader ? 0 : insets.top,
        },
      ]}
    >
      {showHeader && (
        <AppHeader
          title={title}
          subtitle={subtitle}
          onBack={onBack}
          rightElement={rightElement}
          variant={headerVariant}
        />
      )}
      {wrappedBody}
    </View>
  );
}

export function KeyboardAwareScreen(props) {
  return <ScreenWrapper keyboardAware bottomSafeArea {...props} />;
}

export function KeyboardAwareModal({ visible, onRequestClose, children, containerStyle, cardStyle }) {
  const { theme } = useTheme();
  const { scrollRef, keyboardHeight, onScroll, onTouchEndCapture } = useKeyboardScrollHelper(visible);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onRequestClose}>
      <Pressable style={[styles.modalOverlay, containerStyle]} onPress={onRequestClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalKav}
        >
          <Pressable
            onPress={() => {}}
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                marginBottom: Platform.OS === 'android' && keyboardHeight > 0 ? Math.min(keyboardHeight, 220) : 0,
              },
              cardStyle,
            ]}
          >
            <ScrollView
              ref={scrollRef}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              onScroll={onScroll}
              scrollEventThrottle={16}
              onTouchEndCapture={onTouchEndCapture}
              contentContainerStyle={{ gap: 12 }}
            >
              {children}
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 16, gap: 16 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  modalKav: { width: '100%' },
  modalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    maxHeight: '85%',
  },
});
