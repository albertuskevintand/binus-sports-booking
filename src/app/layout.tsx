import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import { Suspense } from "react";
import { Navbar } from "@/components/navbar";
import { NoticeToast } from "@/components/notice-toast";
import { Toaster } from "@/components/toaster";
import "./globals.css";

// Font Montserrat (variable font: semua ketebalan 100-900 + italic)
const montserrat = Montserrat({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BINUS @Malang Sports Hall Booking",
    template: "%s | BINUS @Malang Sports Hall",
  },
  description:
    "Booking online fasilitas olahraga BINUS @Malang Multifunction Sports Hall: Basketball, Volleyball, Futsal, dan Badminton Court.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={montserrat.variable}>
      <body>
        <Navbar />
        {children}
        <Toaster />
        <Suspense fallback={null}>
          <NoticeToast />
        </Suspense>
      </body>
    </html>
  );
}
