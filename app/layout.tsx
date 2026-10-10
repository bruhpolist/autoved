import type { Metadata } from "next";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://autoved.by"),
  title: "AutoVed | Автомобили в Минске",
  description:
    "AutoVed помогает выбрать, купить, привезти или продать автомобиль в Беларуси.",
  openGraph: {
    title: "AutoVed | Автомобили в Минске",
    description:
      "Подбор, покупка, пригон и продажа автомобилей в Беларуси.",
    url: "/",
    siteName: "AutoVed",
    locale: "ru_BY",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AutoVed | Автомобили в Минске",
    description:
      "Подбор, покупка, пригон и продажа автомобилей в Беларуси.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased" data-scroll-behavior="smooth">
      <body className="min-h-full flex flex-col bg-sand text-ink">
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
