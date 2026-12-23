import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-be-vietnam",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "NhaTro · Quản lý nhà trọ gọn nhẹ",
    template: "%s · NhaTro",
  },
  description:
    "Ứng dụng quản lý nhà trọ, chốt điện nước, xuất hoá đơn VietQR và theo dõi thu chi.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-screen bg-[#f8f9fa] text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}
