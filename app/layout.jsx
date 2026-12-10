import './globals.css';

export const metadata = {
  title: '智能报修小助手',
  description: '小组内部提交报修、跟踪处理状态并获取 AI 排查建议',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
