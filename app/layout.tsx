import type { Metadata } from "next";
import "./globals.css";
import { AuthProviderWrapper } from "@/components/providers/AuthProviderWrapper";
import { ReduxProvider } from "@/components/providers/ReduxProvider";
import type { CSSProperties } from "react";

const fontVariables = {
  "--font-inter": "Inter, system-ui, -apple-system, Segoe UI, sans-serif",
  "--font-social-sans": "Jost, Inter, system-ui, sans-serif",
  "--font-social-serif": '"Cormorant Garamond", "Times New Roman", serif',
} as CSSProperties;

const LOCALE_BOOT_SCRIPT = `try{var d=document.documentElement;if(localStorage.getItem('gedikpascha-locale')==='tr'){d.lang='tr';d.setAttribute('data-i18n-pending','');setTimeout(function(){d.removeAttribute('data-i18n-pending')},2500)}}catch(e){}`;

export const metadata: Metadata = {
  title: "Gedikpascha - Multi-Sided Marketplace",
  description: "Modern marketplace for wholesale, retail, and social commerce",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Turkish visitors: keep the page hidden until it is translated, so English never flashes. */}
        <script dangerouslySetInnerHTML={{ __html: LOCALE_BOOT_SCRIPT }} />
      </head>
      <body
        className="font-sans antialiased"
        style={fontVariables}
        suppressHydrationWarning
      >
        <ReduxProvider>
          <AuthProviderWrapper>
            {children}
          </AuthProviderWrapper>
        </ReduxProvider>
      </body>
    </html>
  );
}
