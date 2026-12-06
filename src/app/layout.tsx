import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Satark Saathi — Digital Safety for India",
    template: "%s | Satark Saathi",
  },
  applicationName: "Satark Saathi",
  description:
    "Check suspicious messages, links, and screenshots for scam signals. Get practical digital-safety guidance in English, Hindi, and Kannada.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f6f9fc] text-slate-900">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
