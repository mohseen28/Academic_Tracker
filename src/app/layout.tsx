import type { Metadata } from "next";
import "./globals.css";
import SessionProvider from "@/components/providers/SessionProvider";

export const metadata: Metadata = {
  title: "IIITD Tracker — Academic & CP Dashboard",
  description:
    "Track your academic coursework, grades, and competitive programming progress. Built for IIIT Delhi students.",
  keywords: [
    "IIIT Delhi",
    "academic tracker",
    "Codeforces",
    "competitive programming",
    "grade calculator",
    "IIITD",
  ],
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
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Outfit:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <SessionProvider>
          <div className="app-layout">
            {children}
          </div>
        </SessionProvider>
      </body>
    </html>
  );
}

