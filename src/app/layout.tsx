import type { Metadata, Viewport } from "next";
import "@/styles/fonts.css";
import "@/styles/styles.css";
import "@/styles/experience.css";
import "@/styles/mobile-compose.css";
import "@/styles/additions.css";
import "@/styles/circle.css";
import "@/styles/together.css";
import "@/styles/lounge.css";
import "@/styles/studio.css";
import "@/styles/login.css";
import { IconSprite } from "@/components/ui/Icon";
import { OverlayProvider } from "@/components/ui/Overlay";
import { PreviewStateProvider } from "@/lib/preview-state";
import { NetlifyBadgeSpace } from "@/components/shell/NetlifyBadgeSpace";

export const metadata: Metadata = {
  title: { default: "with soo — A little more together", template: "%s — with soo" },
  description: "Do a little of life with Soo. Try her everyday challenges, share your own take, and make a moment together.",
};

export const viewport: Viewport = { themeColor: "#6a579b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <IconSprite />
        <NetlifyBadgeSpace />
        <PreviewStateProvider>
          <OverlayProvider>
            {children}
          </OverlayProvider>
        </PreviewStateProvider>
      </body>
    </html>
  );
}
