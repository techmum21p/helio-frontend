import { Manrope, Cormorant_Garamond } from "next/font/google";

// Centralized here (rather than only in layout.tsx) so client components
// like `app/login/page.tsx` can import the font object without pulling
// `app/layout.tsx` — and its server-only `metadata` export — into the
// client bundle graph.
export const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["300", "500", "600"],
});

export const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400"],
});
