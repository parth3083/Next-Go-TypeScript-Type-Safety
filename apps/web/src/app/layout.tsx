import type { Metadata } from "next";
import { Google_Sans } from "next/font/google";
import { Sidebar } from "@/components/sidebar";
import "./globals.css";
import "./devboard.css";

const satisfy = Google_Sans({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-satisfy",
});

export const metadata: Metadata = {
  title: "DevBoard",
  description: "Manage your personal projects, tasks and comments.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${satisfy.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-wrap items-stretch">
        <Sidebar />
        <main className="min-w-0 flex-[999_1_560px] px-8 pt-10 pb-16">
          <div className="mx-auto flex max-w-[1180px] flex-col gap-7">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
