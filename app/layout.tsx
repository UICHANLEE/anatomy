import type { Metadata } from "next";
import "./globals.css";

const metadataBase = process.env.VERCEL_URL
  ? new URL(`https://${process.env.VERCEL_URL}`)
  : new URL("http://localhost:3000");

export const metadata: Metadata = {
  metadataBase,
  title: "Anatomy Viewer — 3D 인체 해부도",
  description: "근육, 인대, 골격을 클릭해 이름과 간단한 설명을 확인하는 3D 인체 해부도입니다.",
  openGraph: {
    title: "Anatomy Viewer",
    description: "3D 인체 해부도에서 근육과 인대를 클릭해 확인하세요.",
    images: [{ url: "/og.png", width: 1536, height: 1024, alt: "3D 인체 해부도" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
