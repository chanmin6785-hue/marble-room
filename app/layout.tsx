import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MARBLE ROOM · 부루마불 온라인",
  description: "방 코드로 모여 함께 떠나는 2~4인 부루마불 세계여행. 공식 설명서와 공개자료를 대조한 비공식 베타.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
