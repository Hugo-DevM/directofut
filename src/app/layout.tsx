import type { Metadata } from "next";
import { Saira_Semi_Condensed, Urbanist, Geist_Mono } from "next/font/google";
import "./globals.css";

const sairaSemiCondensed = Saira_Semi_Condensed({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["800"],
});

const urbanist = Urbanist({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "directofut — saca tu liga del grupo de WhatsApp",
  description:
    "Rol, tabla y goleo de tu liga de fútbol amateur en Puerto Vallarta y Bahía de Banderas, todo en un enlace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-MX"
      className={`${sairaSemiCondensed.variable} ${urbanist.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
