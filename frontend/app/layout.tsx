import type { Metadata } from "next";
import "./globals.css";
import PlayerBar from "@/components/player/PlayerBar";

export const metadata: Metadata = {
  title: "SonicAI Studio",
  description: "AI Music Separation & Analysis Suite",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className="dark">
      <body className="min-h-screen bg-surface-900 text-white antialiased pb-[132px]">
        {children}
        <PlayerBar />
      </body>
    </html>
  );
}
