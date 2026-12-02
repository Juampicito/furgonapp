import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'FurgonApp · Un buen viaje empieza aquí',
  description: 'Encuentra y gestiona transporte escolar para tu comunidad.',
};
// Envuelve todas las páginas con html y body; lang=es declara el idioma para lectores de pantalla y
// navegador.
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Devuelve el árbol de componentes que React mostrará. Las expresiones entre llaves usan el
  // estado y los datos calculados arriba.
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
