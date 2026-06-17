import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LUMIVON Appointment Bot",
  description: "Telegram appointment automation for LUMIVON.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" className="dark">
      <body>{children}</body>
    </html>
  );
}
