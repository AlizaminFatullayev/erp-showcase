import localFont from "next/font/local";

/** IBM Plex Sans with weight and width axes. Headlines use the condensed end of the width axis. */
export const plex = localFont({
  src: "./ibm-plex-sans-latin-standard-normal.woff2",
  weight: "100 700",
  variable: "--font-plex",
  display: "swap",
  // Metric-matched fallbacks are declared in globals.css, one per width.
  adjustFontFallback: false,
  declarations: [{ prop: "font-stretch", value: "85% 100%" }],
});

/** Extended Latin, including Azerbaijani ə, ğ, ı, ş. Loaded only when a page uses it. */
export const plexExt = localFont({
  src: "./ibm-plex-sans-latin-ext-standard-normal.woff2",
  weight: "100 700",
  variable: "--font-plex-ext",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "font-stretch", value: "85% 100%" },
    { prop: "unicode-range", value: "U+100-24F, U+259, U+2BC, U+1E80-1EF9, U+20A0-20BF" },
  ],
});
