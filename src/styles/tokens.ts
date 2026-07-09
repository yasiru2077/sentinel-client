// Design token constants (mirrors CSS custom properties for use in inline styles)
export const T = {
  bg:         "#0B0F14",
  surface:    "#121821",
  surface2:   "#1A222D",
  border:     "#232C38",
  borderSoft: "#1C2430",
  text:       "#E7EDF3",
  muted:      "#7F8B99",
  faint:      "#4B5666",
  mint:       "#6EE7B7",
  blue:       "#7AA6F7",
  amber:      "#F5A75C",
  red:        "#F2726C",
  violet:     "#B79AF7",
} as const;

export type ThemeColor = keyof typeof T;
