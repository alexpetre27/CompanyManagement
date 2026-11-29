import "./globals.css";
import { Mona_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { auth } from "@/auth";
import { Providers } from "@/components/Providers";
import { getCurrentUserServer } from "@/lib/server/data";
import { cn } from "@/lib/utils";

// Exposed as --font-mona, which globals.css maps to Tailwind's font-sans. The width axis
// powers the expanded headings (type-display / type-wide); latin-ext covers names like Ștefan.
const mona = Mona_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-mona",
  axes: ["wdth"],
});

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // The theme is part of the user's saved preferences; rendering the class on the
  // server avoids a light flash before hydration. Signed-out pages stay light.
  const session = await auth();
  const user = session?.user ? await getCurrentUserServer() : null;
  const dark = user?.themePreference === "DARK";

  return (
    // suppressHydrationWarning: Settings toggles the class on the client immediately.
    <html lang="en" className={cn(mona.variable, dark && "dark")} suppressHydrationWarning>
      <body className="font-sans">
        <Providers>{children}</Providers>
        <Toaster position="top-right" richColors theme={dark ? "dark" : "light"} />
      </body>
    </html>
  );
}
