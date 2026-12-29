import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { SPACING, TYPOGRAPHY } from '../../theme/theme';

const LOGO_IMG = require('../../assets/logo.png');

const FamilyLogo = ({
  size = 64,
  showTitle = true,
  title = 'Family',
  subtitle = 'Gift Project — Family',
  lightText = false,
}) => {
  const { theme } = useTheme();
  const titleColor = lightText ? theme.colors.heroText : theme.colors.text;
  const subColor = lightText ? theme.colors.heroTextMuted : theme.colors.textSecondary;

  return (
    <View style={styles.wrap}>
      <Image
        source={LOGO_IMG}
        style={{ width: size, height: size, borderRadius: 14, backgroundColor: '#fff' }}
        resizeMode="contain"
      />
      {showTitle && (
        <View style={styles.textWrap}>
          <Text style={[TYPOGRAPHY.h1, styles.title, { color: titleColor }]}>{title}</Text>
          {Boolean(subtitle) && (
            <Text style={[TYPOGRAPHY.captionMedium, styles.subtitle, { color: subColor }]}>
              {subtitle}
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
  },
  textWrap: {
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  title: {
    letterSpacing: 0.4,
  },
  subtitle: {
    marginTop: 2,
  },
});

export default FamilyLogo;
