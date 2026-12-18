import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  colorScheme: "light",
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  title: "EcoPrev — Ecoclinic Medicina do Trabalho",
  description:
    "Plataforma de perícia médica documental e emissão de pareceres ocupacionais da Ecoclinic Medicina do Trabalho.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#f3f6fa] text-[#0f172a] font-sans antialiased selection:bg-[#1b72b8]/15 selection:text-[#124e82]">
        <div className="flex min-h-screen supports-[min-height:100dvh]:min-h-dvh flex-col lg:flex-row">
          <Sidebar />
          <main className="flex-1 min-w-0 min-h-screen supports-[min-height:100dvh]:min-h-dvh">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
