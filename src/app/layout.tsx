
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Covenant Chapel International (CCI)",
    template: "%s | Covenant Chapel International",
  },
  description:
    "Official website of Covenant Chapel International (CCI), Nigeria.",
  icons: {
    icon: "/images/cci-logo.png",
    shortcut: "/images/cci-logo.png",
    apple: "/images/cci-logo.png",
  },
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="cci-page-enter flex min-h-full flex-1 flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
