import type { Metadata } from "next";
import { Special_Elite } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import MusicPlayer from "./components/music-player";
import VisitTracker from "./components/visit-tracker";
import LoadingScreen from "./components/loading-screen";
import "./globals.css";

const specialElite = Special_Elite({
  variable: "--font-special-elite",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Minha vitrine | Andriw",
  description: "Filmes, músicas e jogos que fazem parte da minha vitrine.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={specialElite.variable}>
      <body>
        {children}
        <LoadingScreen />
        <MusicPlayer />
        <VisitTracker />
        <Analytics />
      </body>
    </html>
  );
}
