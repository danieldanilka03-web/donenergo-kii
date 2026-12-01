import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "cyrillic"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "ДонЭнерго КИИ-Связь — ИС контроля защищённых каналов связи ЗОКИИ",
  description:
    "Автоматизированная информационная система организации, эксплуатации и контроля защищённых каналов связи значимых объектов КИИ АО «Донэнерго»",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ru"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-100 text-slate-800">
        {children}
      </body>
    </html>
  );
}
