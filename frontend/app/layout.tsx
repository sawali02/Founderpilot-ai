import "./globals.css";
import type { ReactNode } from "react";
import Nav from "@/components/Nav";

export const metadata = { title: "FounderPilot AI", description: "From startup idea to evidence-backed MVP." };

const themeScript = "try{document.documentElement.dataset.theme=localStorage.getItem('founder-theme')==='light'?'light':'dark'}catch{}";

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body><a href="#main" className="skip-link">Skip to content</a><Nav />
      <main id="main">{children}</main>
      <footer className="site-footer"><span>FounderPilot AI</span><span>Built for founders who want evidence before they build.</span></footer>
    </body>
  </html>;
}
