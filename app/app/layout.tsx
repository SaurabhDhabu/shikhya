import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Oriya } from "next/font/google";
import Nav from "@/components/Nav";
import "./globals.css";

const notoSans = Noto_Sans({ subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });
const notoOriya = Noto_Sans_Oriya({
  subsets: ["oriya"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-oriya",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Shikhya (ଶିକ୍ଷା): closing the AI language gap for Odia-medium students",
  description: "AI is worse in Odia than English. Shikhya measures the gap and closes it.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f6b5f",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="or" className={`${notoSans.variable} ${notoOriya.variable}`}>
      <body className="min-h-dvh flex flex-col font-sans antialiased">
        <Nav />
        <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 sm:py-10">{children}</main>
        <footer className="border-t border-black/5 bg-white/60">
          <div className="max-w-3xl mx-auto px-4 py-4 text-sm text-muted text-center">
            Explanations are AI-generated; check with your teacher.
          </div>
        </footer>
      </body>
    </html>
  );
}
