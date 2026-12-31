import localFont from "next/font/local";

/*
 * Apple devices use their own San Francisco (see --font-sans) and never download these files,
 * so nothing is preloaded. Inter has weight and optical size axes, like San Francisco.
 */
export const inter = localFont({
  src: "./inter-latin-opsz-normal.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
  preload: false,
});

/** Extended Latin, including Azerbaijani ə, ğ, ı, ş. Loaded only when a page uses it. */
export const interExt = localFont({
  src: "./inter-latin-ext-opsz-normal.woff2",
  weight: "100 900",
  variable: "--font-inter-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+100-24F, U+259, U+2BC, U+1E80-1EF9, U+20A0-20BF" }],
});
