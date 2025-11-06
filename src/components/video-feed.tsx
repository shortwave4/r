
'use client';

import { useState, useEffect, useRef, Fragment } from 'react';
import { Video } from '@/lib/types';
import { VideoCard } from '@/components/video-card';
import { AdCard } from '@/components/ad-card';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';

const AD_INTERVAL = 3;

export function VideoFeed() {
  const firestore = useFirestore();
  const videosQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'videos'), orderBy('uploadDate', 'desc'), limit(10)) : null,
    [firestore]
  );
  const { data: videos, isLoading } = useCollection<Video>(videosQuery);
  
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const observer = useRef<IntersectionObserver | null>(null);
  const videoRefs = useRef<Map<string, HTMLElement>>(new Map());

  // This effect sets up the IntersectionObserver to track which video is visible
  useEffect(() => {
    observer.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const videoId = (entry.target as HTMLElement).dataset.videoId;
            if (videoId) {
              setActiveVideoId(videoId);
              // Update URL hash without adding to browser history
              window.history.replaceState(null, '', `#${videoId}`);
            }
          }
        });
      },
      { threshold: 0.5 } // 50% of the video must be visible
    );

    const currentObserver = observer.current;
    
    // Cleanup: Disconnect the observer when the component unmounts.
    return () => {
      if (currentObserver) {
        currentObserver.disconnect();
      }
    };
  }, []); // Run only once on component mount

  // This effect runs when the videos are loaded to observe the new elements
  useEffect(() => {
    if (!videos || videos.length === 0 || !observer.current) return;

    const currentObserver = observer.current;
    
    // Disconnect old observer to re-observe new elements
    currentObserver.disconnect();
    
    // Observe all the video elements
    videoRefs.current.forEach(videoEl => {
      if (videoEl) {
        currentObserver.observe(videoEl);
      }
    });

    // Handle initial load: check URL hash or default to the first video.
    const urlHash = window.location.hash.substring(1);
    const videoIdToActivate = videos.find(v => v.id === urlHash)?.id || videos[0]?.id;

    if (videoIdToActivate) {
      if (!activeVideoId) { // Only set initial active video if not already set
        setActiveVideoId(videoIdToActivate);
      }
      const targetElement = document.getElementById(videoIdToActivate);
      if (targetElement) {
        // Use a timeout to ensure the element is scrollable after render
        setTimeout(() => {
          targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
      }
    }
  }, [videos]); // Re-run when videos data changes

  if (isLoading) {
    return <div className="h-full w-full flex items-center justify-center text-white bg-black">Loading videos...</div>;
  }
  
  if (!videos || videos.length === 0) {
    return <div className="h-full w-full flex items-center justify-center text-white bg-black">No videos found.</div>;
  }

  return (
    <div className="h-full w-full snap-y snap-mandatory overflow-y-scroll">
      {videos.map((video, index) => (
        <Fragment key={video.id}>
          <div
            id={video.id}
            ref={(el) => {
                if (el) {
                    videoRefs.current.set(video.id, el);
                } else {
                    videoRefs.current.delete(video.id);
                }
            }}
            data-video-id={video.id}
            className="h-full w-full snap-start flex-shrink-0"
          >
            <VideoCard video={video} isActive={activeVideoId === video.id} />
          </div>
          {(index + 1) % AD_INTERVAL === 0 && (
            <div className="h-full w-full snap-start flex-shrink-0">
                <AdCard />
            </div>
          )}
        </Fragment>
      ))}
    </div>
  );
}
