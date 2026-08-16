import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";
import { manrope, cormorantGaramond } from "@/lib/fonts";

export { cormorantGaramond };

export const metadata: Metadata = {
  title: "Helio — Solar Opportunity Explorer",
  description: "Solar opportunity explorer for Philippine municipalities",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${cormorantGaramond.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
