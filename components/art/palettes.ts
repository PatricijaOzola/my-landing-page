export type Palette = {
  bg: string; bg2: string      // the paper, and its shadow side
  main: string; main2: string  // the subject, lit and in shadow
  acc: string; acc2: string    // the accent
  leaf: string; leaf2: string
  light: string; ink: string   // highlights; lettering
}

export const PALETTES: Record<string, Palette> = {
  blush:    { bg: '#efc9c0', bg2: '#e4b2a9', main: '#a83e52', main2: '#7f2a40', acc: '#f7e3d2', acc2: '#d98d8b', leaf: '#6f7a52', leaf2: '#525e3d', light: '#fff6ea', ink: '#6b1f32' },
  burgundy: { bg: '#6b1f32', bg2: '#561527', main: '#e3a49a', main2: '#c47f7b', acc: '#d9ab5f', acc2: '#b58640', leaf: '#a6a06a', leaf2: '#858050', light: '#fbeedd', ink: '#fbe6d3' },
  ivory:    { bg: '#fbf1df', bg2: '#f0dfc4', main: '#c4616a', main2: '#9e4454', acc: '#e0b067', acc2: '#c08c43', leaf: '#7d8558', leaf2: '#5f6840', light: '#ffffff', ink: '#6b2a34' },
  sage:     { bg: '#cdd0b0', bg2: '#b6bb95', main: '#f6e7d0', main2: '#e0c8a6', acc: '#b4505a', acc2: '#8f3a47', leaf: '#6d7850', leaf2: '#525c39', light: '#fffaf0', ink: '#3f4a2c' },
  night:    { bg: '#2b2a44', bg2: '#201f36', main: '#e9c27c', main2: '#c69a53', acc: '#d98d8b', acc2: '#b4656c', leaf: '#4c5a5c', leaf2: '#39474b', light: '#fdf3e1', ink: '#f8e3c0' },
  plum:     { bg: '#4b2540', bg2: '#3a1a32', main: '#eac58a', main2: '#c99c5b', acc: '#dd9b9a', acc2: '#b86f77', leaf: '#6b4560', leaf2: '#58364e', light: '#fdf0e0', ink: '#fae2c8' },
  ochre:    { bg: '#e5b566', bg2: '#d59f4d', main: '#8a2f3f', main2: '#6b1f32', acc: '#fbecd2', acc2: '#e8cda0', leaf: '#6d7040', leaf2: '#52562d', light: '#fff7e6', ink: '#5a1b2b' },
  sky:      { bg: '#bccdd2', bg2: '#a3b9c1', main: '#b34c59', main2: '#8b3446', acc: '#f8e6cd', acc2: '#e3bb8b', leaf: '#62766a', leaf2: '#4a5d52', light: '#ffffff', ink: '#2f4350' },
}
