
import { SiteHeader } from "@/components/site-header";
import { MobileNav } from "@/components/mobile-nav";
import { VideoFeed } from "@/components/video-feed";

export default function Home() {
  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-black">
      <SiteHeader />
      <VideoFeed />
      <MobileNav />
    </div>
  );
}
