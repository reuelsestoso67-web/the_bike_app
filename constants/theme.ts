// Ron's "Move Together" palette. Text and button pairs meet 4.5:1.
export const colors = {
  background: '#f7f8f3', // warm cloud
  card: '#ffffff',
  surface: '#e6efe8', // soft sage
  text: '#172521', // midnight pine
  muted: '#4d5e57',
  border: '#7f9088',
  // Card and control outlines; decorative, so contrast can be light.
  line: '#dce5dd',
  primary: '#164e43', // deep forest
  primaryEdge: '#0b2f28',
  onPrimary: '#ffffff',
  primarySoft: '#eaf8c8', // selected states
  accent: '#c8f169', // electric lime: live and highlights, with dark text only
  social: '#ff765e', // warm coral: people, with dark text only
  socialSoft: '#ffe4de',
  gps: '#3c82f6', // routes on maps
  danger: '#b4343b', // alert red, darkened so small text stays readable
  difficulty: { easy: '#e4f4c8', moderate: '#fcebc9', hard: '#fadbdc' },
};

export const space = { sm: 8, md: 16, lg: 24 };

export const radius = { control: 14, card: 18 };

// Minimum touch target.
export const TOUCH = 48;

// Nunito for reading, Poppins for headings. Loaded in app/_layout.tsx.
// Android ignores fontWeight on custom fonts, so each weight is its own family;
// components/Text picks one from fontWeight and fontSize.
export const fonts = {
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  heavy: 'Nunito_800ExtraBold',
  heading: 'Poppins_700Bold',
  headingSemi: 'Poppins_600SemiBold',
};
