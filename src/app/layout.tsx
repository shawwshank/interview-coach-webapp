import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    template: "%s · Interview Coach",
    default: "Interview Coach",
  },
  description:
    "A personal interview coach and resume tailor. Paste a JD, get a tailored resume with a JD-grounded rationale for every change.",
  openGraph: {
    title: "Interview Coach",
    description:
      "A personal interview coach and resume tailor. Paste a JD, get a tailored resume with a JD-grounded rationale for every change.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Interview Coach",
    description: "Tailor your resume to any JD with rationale-per-change.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[400px] bg-gradient-to-b from-zinc-100/60 to-transparent" />
        <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-900 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              Interview Coach
            </Link>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <Link href="/resume" className="hover:text-foreground transition-colors">
                Resume
              </Link>
              <Link href="/resume/tailor" className="hover:text-foreground transition-colors">
                Tailor
              </Link>
              <Link href="/prep" className="hover:text-foreground transition-colors">
                Prep
              </Link>
              <Link href="/about" className="hover:text-foreground transition-colors">
                About
              </Link>
            </div>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">{children}</main>
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
