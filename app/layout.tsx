import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI 旅行计划生成器',
  description: '填写目的地与偏好，由豆包大模型生成按天分时段的可执行行程',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
