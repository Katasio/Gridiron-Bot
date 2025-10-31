import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/nav";

// ADD: modern sans
import { Plus_Jakarta_Sans } from "next/font/google";
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: { default: "Gridiron Coach", template: "%s • Gridiron Coach" },
  description: "Chat + fast knowledge for learning American football.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="bg-[#F7F8FB] text-neutral-900 antialiased">
        <Nav />
        {/* Wider container + comfy padding */}
        <div className="mx-auto w-full max-w-[1600px] md:max-w-[1500px] 2xl:max-w-[1680px] px-4 sm:px-6 lg:px-8">
  {children}
  
  </div>
  </body>
 </html>
  );
}
