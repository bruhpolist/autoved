import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoVed | Автомобили в Минске",
  description:
    "AutoVed помогает выбрать, купить, привезти или продать автомобиль в Беларуси.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-sand text-ink">
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
