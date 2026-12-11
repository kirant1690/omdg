
const typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
  },

  fontSize: {
    xs: 10,
    sm: 12,
    body: 14,
    md: 16,
    lg: 18,
    xl: 22,
    heading: 27,
    display: 32,
  },

  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
  },

  lineHeight: {
    body: 22,
    heading: 32,
  },
};

export default typography;
