import { createContext, useContext } from 'react';
import { Text as RNText, type TextProps, StyleSheet, type TextStyle } from 'react-native';

import { fonts } from '../constants/theme';

const Nested = createContext(false);

// Picks the brand font for a style. Big bold text becomes a Poppins heading.
export function fontFor(style: TextStyle): string {
  const weight = Number(style.fontWeight === 'bold' ? 700 : style.fontWeight ?? 400);
  if (weight >= 700 && (style.fontSize ?? 14) >= 20) return fonts.heading;
  if (weight >= 800) return fonts.heavy;
  if (weight >= 700) return fonts.bold;
  if (weight >= 600) return fonts.semibold;
  return fonts.regular;
}

// Drop-in for React Native's Text that applies Nunito and Poppins.
export function Text({ style, ...props }: TextProps) {
  const nested = useContext(Nested);
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  // Nested text inherits its parent's font unless it sets its own weight.
  const family =
    flat.fontFamily ?? (nested && flat.fontWeight == null ? undefined : fontFor(flat));
  const text = (
    <RNText
      {...props}
      style={[flat, family ? { fontFamily: family, fontWeight: 'normal' } : null]}
    />
  );
  return nested ? text : <Nested.Provider value>{text}</Nested.Provider>;
}
