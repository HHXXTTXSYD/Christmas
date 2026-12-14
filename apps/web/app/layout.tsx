import "./style.css";
export const metadata = {
  title: "GiftMoment · 心意时刻",
  description: "用照片和祝福，点亮一棵属于你们的圣诞树。",
  robots: { index: false, follow: false },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
