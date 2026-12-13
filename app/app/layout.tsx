import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Oriya } from "next/font/google";
import Nav from "@/components/Nav";
import FooterNote from "@/components/FooterNote";
import "./globals.css";

const notoSans = Noto_Sans({ subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });
const notoOriya = Noto_Sans_Oriya({
  subsets: ["oriya"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-oriya",
  display: "swap",
});

const TITLE = "Shikhya (ଶିକ୍ଷା): closing the AI language gap for Odia-medium students";
const DESCRIPTION = "AI is measurably worse in Odia than in English. Shikhya measures the gap and is built to close it.";
export const metadata: Metadata = {
  metadataBase: new URL("https://shikhya.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", siteName: "Shikhya", type: "website", locale: "or_IN" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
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
            <FooterNote />
          </div>
        </footer>
      </body>
    </html>
  );
}
