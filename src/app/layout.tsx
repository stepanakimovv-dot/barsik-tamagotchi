import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteHeaderGate } from "@/components/site/SiteHeaderGate";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: 'Cat Program City — интерактивные котики и курсы программирования',
  description:
    'Cat Program City: галерея котиков, 3D-тамагочи и обучающие курсы программирования для новичков.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body
        className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen flex-col antialiased`}
      >
        <SiteHeaderGate>
          <SiteHeader />
        </SiteHeaderGate>
        <div className="flex flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
