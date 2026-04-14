import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'WikiRace — Corrida no Wikipedia',
  description: 'Jogo multiplayer onde você compete para navegar entre artigos do Wikipedia. O primeiro a chegar ao destino vence!',
  keywords: ['wikirace', 'wikipedia', 'game', 'multiplayer', 'corrida'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>
        <div className="bg-gradient" />
        {children}
      </body>
    </html>
  );
}
