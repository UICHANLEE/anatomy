import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Anatomy Load Lab — 3D 근골격 부하 시뮬레이션",
  description: "움직임과 외부 하중에 따른 근육 활성도와 관절 모멘트를 3D로 탐색합니다.",
  openGraph: {
    title: "Anatomy Load Lab",
    description: "움직임에 따라 근육 부하가 이동하는 방식을 3D로 탐색하세요.",
    images: [{ url: "/og.png", width: 1536, height: 1024, alt: "Anatomy Load Lab의 바벨 스쿼트 근육 부하 시각화" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
