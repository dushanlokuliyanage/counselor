import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Serene Horizon Counseling | Evidence-Based Therapy & Telehealth',
    template: '%s | Serene Horizon Counseling',
  },
  description:
    'Evidence-based individual therapy, couples counseling, and anxiety support offered in-person and via secure telehealth.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
        />
      </head>
      <body className="min-h-screen bg-white text-[#2D2338] antialiased">
        {children}
      </body>
    </html>
  );
}
