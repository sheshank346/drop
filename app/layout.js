import './globals.css';
export const metadata = {
  title: 'Drop',
  description: 'Paste a YouTube link. Get a release page.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}