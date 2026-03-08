import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import { SessionProvider } from "@/components/ui/SessionProvider";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Emerald Suites | Boutique Hotels in Bangalore",
  description:
    "Experience luxury redefined at Emerald Suites — boutique hotel stays across Indiranagar, Koramangala, and Whitefield in Bangalore.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${cormorant.variable} ${dmSans.variable} font-sans antialiased bg-near-black text-off-white`}
      >
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
