import "./globals.css";

export const metadata = {
  title: "BuildStamp — Café loyalty studio",
  description: "Create digital café loyalty cards, share them with customers and manage rewards.",
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
