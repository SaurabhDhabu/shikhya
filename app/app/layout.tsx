import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Oriya } from "next/font/google";
import Nav from "@/components/Nav";
import FooterNote from "@/components/FooterNote";
import OfflineSupport from "@/components/OfflineSupport";
import "./globals.css";

const notoSans = Noto_Sans({ subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });
const notoOriya = Noto_Sans_Oriya({
  subsets: ["oriya"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-oriya",
  display: "swap",
});

const TITLE = "Shikhya (ଶିକ୍ଷା): Odia training and home-visit support for ASHA workers";
const DESCRIPTION =
  "An Odia AI tutor for ASHA workers in Odisha that measures its own accuracy, checks every home visit against NHM danger signs, and always says when to refer to the ANM. A training aid, not a diagnosis tool.";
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
        <OfflineSupport />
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
