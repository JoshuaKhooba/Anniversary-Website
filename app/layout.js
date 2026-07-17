import "./globals.css";

export const metadata = {
  title: "Happy 1 Year, Love",
  description: "A little something for our anniversary.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
