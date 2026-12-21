import type { Metadata } from "next";
import { Chakra_Petch } from "next/font/google";
import MusicPlayer from "./components/music-player";
import "./globals.css";

const chakraPetch = Chakra_Petch({
  variable: "--font-chakra-petch",
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Minha vitrine | Andriw",
  description: "Filmes, músicas e jogos que fazem parte da minha vitrine.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={chakraPetch.variable}>
      <body>
        {children}
        <MusicPlayer />
      </body>
    </html>
  );
}
