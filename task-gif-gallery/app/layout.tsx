import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Task GIF Gallery",
  description: "Upload, view, and download GIFs by task id",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
