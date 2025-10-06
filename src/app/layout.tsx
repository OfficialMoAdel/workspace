import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Token Analytics Dashboard",
  description: "Real-time token usage and cost analysis from Google Sheets",
  keywords: ["Token Analytics", "Google Sheets", "Dashboard", "Next.js", "TypeScript"],
  authors: [{ name: "Analytics Team" }],
  openGraph: {
    title: "Token Analytics Dashboard",
    description: "Real-time token usage and cost analysis from Google Sheets",
    url: "https://localhost:3000",
    siteName: "Analytics Dashboard",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Token Analytics Dashboard",
    description: "Real-time token usage and cost analysis from Google Sheets",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
