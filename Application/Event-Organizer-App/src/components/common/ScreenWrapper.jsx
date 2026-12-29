import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WifiOff } from 'lucide-react-native';
import { useTheme } from '../../context/ThemeContext';
import { useNetwork } from '../../context/NetworkContext';
import { SPACING, TYPOGRAPHY } from '../../styles/theme';

/**
 * Standard screen container with safe-area handling, keyboard auto-scroll,
 * offline banner, and optional scrollable pull-to-refresh layout.
 */
const ScreenWrapper = ({
  children,
  scrollable = false,
  refreshing = false,
  onRefresh = null,
  contentContainerStyle,
  edges = ['top', 'left', 'right'],
  keyboardAvoiding = true,
}) => {
  const { theme, isDark } = useTheme();
  const { isConnected } = useNetwork();
  const scrollRef = useRef(null);
  const scrollYRef = useRef(0);
  const kbHeightRef = useRef(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const scrollToFocusedInput = useCallback(
    (kbHeight) => {
      const activeKb = kbHeight ?? kbHeightRef.current;
      if (!keyboardAvoiding || !activeKb || !scrollRef.current?.scrollTo) return;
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
        }
      });
    },
    [keyboardAvoiding],
  );

  useEffect(() => {
    if (!keyboardAvoiding) return;
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s = Keyboard.addListener(showEv, (e) => {
      const h = e?.endCoordinates?.height || 0;
      kbHeightRef.current = h;
      setKeyboardHeight(h);
      setTimeout(() => scrollToFocusedInput(h), 80);
    });
    const h = Keyboard.addListener(hideEv, () => {
      kbHeightRef.current = 0;
      setKeyboardHeight(0);
    });
    return () => {
      s.remove();
      h.remove();
    };
  }, [keyboardAvoiding, scrollToFocusedInput]);

  const innerContent = scrollable ? (
    <ScrollView
      ref={scrollRef}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      onScroll={(e) => {
        scrollYRef.current = e?.nativeEvent?.contentOffset?.y || 0;
      }}
      scrollEventThrottle={16}
      onTouchEndCapture={() => {
        if (kbHeightRef.current > 0) {
          setTimeout(() => scrollToFocusedInput(kbHeightRef.current), 110);
        }
      }}
      contentContainerStyle={[
        styles.scrollContent,
        Platform.OS === 'android' && keyboardAvoiding && keyboardHeight > 0
          ? { paddingBottom: keyboardHeight + 32 }
          : null,
        contentContainerStyle,
      ]}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        ) : undefined
      }>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flex1, contentContainerStyle]}>{children}</View>
  );

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.flex1, { backgroundColor: theme.colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={theme.colors.background}
      />
      {!isConnected && (
        <View style={[styles.offlineBanner, { backgroundColor: theme.colors.warningBg }]}>
          <WifiOff size={14} color={theme.colors.warning} />
          <Text style={[TYPOGRAPHY.captionMedium, { color: theme.colors.warning, marginLeft: SPACING.xs }]}>
            No internet connection. Showing last loaded state.
          </Text>
        </View>
      )}
      {keyboardAvoiding && Platform.OS === 'ios' ? (
        <KeyboardAvoidingView style={styles.flex1} behavior="padding">
          {innerContent}
        </KeyboardAvoidingView>
      ) : (
        innerContent
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1 },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
    flexGrow: 1,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
  },
});

export default ScreenWrapper;
