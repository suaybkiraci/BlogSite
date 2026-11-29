import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import "./globals.css";
import Footer from "@/components/Footer";
import ConditionalNavbar from "@/components/ConditionalNavbar";
import AuthProvider from "./providers/AuthProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "700", "800"],
});

// Runs before paint: dark is the default, a saved "light" choice switches it off.
const themeInit = `(() => { try { if (localStorage.getItem('theme') === 'light') document.documentElement.classList.remove('dark'); } catch (_) {} })();`;

export const metadata: Metadata = {
  title: {
    default: "Şuayb – AI Engineer",
    template: "%s | Şuayb",
  },
  description: "AI engineer building intelligent applications, LLM integrations and backend systems. Blog, projects and experiments.",
  keywords: ["ai engineer", "machine learning", "llm", "backend", "fastapi", "blog", "portfolio"],
  authors: [{ name: "Şuayb" }],
  creator: "Şuayb",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://suayb.com",
    title: "Şuayb – AI Engineer",
    description: "AI engineer building intelligent applications, LLM integrations and backend systems.",
    siteName: "suayb.com",
  },
  twitter: {
    card: "summary_large_image",
    title: "Şuayb – AI Engineer",
    description: "AI engineer building intelligent applications, LLM integrations and backend systems.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className={`${inter.variable} ${jetbrainsMono.variable} antialiased bg-background text-foreground`}>
        <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "hsl(var(--card))",
                color: "hsl(var(--foreground))",
                border: "1px solid hsl(var(--border))",
                fontFamily: "var(--font-jetbrains-mono)",
                fontSize: "14px",
              },
            }}
          />
          <ConditionalNavbar />
          <main className="flex-1 w-full">{children}</main>
          <Footer />
        </div>
        </AuthProvider>
      </body>
    </html>
  );
}
