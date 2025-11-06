
'use client';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { recommendVideos, RecommendVideosOutput } from '@/ai/flows/recommend-videos-flow';
import { Video } from '@/lib/types';
import { SiteHeader } from '@/components/site-header';
import { MobileNav } from '@/components/mobile-nav';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, doc, limit } from 'firebase/firestore';

export default function ForYouPage() {
  const params = useParams();
  const videoId = params.videoId as string;
  const firestore = useFirestore();

  const currentVideoRef = useMemoFirebase(() => firestore ? doc(firestore, 'videos', videoId) : null, [firestore, videoId]);
  const { data: currentVideo, isLoading: isCurrentVideoLoading } = useDoc<Video>(currentVideoRef);

  const allVideosQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'videos'), limit(50)) : null, [firestore]);
  const { data: allVideos, isLoading: isAllVideosLoading } = useCollection<Video>(allVideosQuery);

  const [recommendations, setRecommendations] = useState<RecommendVideosOutput['recommendations'] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentVideo && allVideos && allVideos.length > 0) {
      setLoading(true);
      const allSerializableVideos = allVideos.map(v => ({
          ...v,
          uploadDate: '' as any, // Not needed for recommendation
          commentCount: v.commentCount || 0,
          shares: v.shares || 0,
          views: v.views || 0,
          likes: v.likes || 0,
          posterUrl: v.posterUrl || '',
          videoUrl: v.videoUrl || '',
          description: v.description || '',
      }));
      
      const serializableCurrentVideo = {
          id: currentVideo.id,
          description: currentVideo.description,
          userId: currentVideo.userId,
      }

      recommendVideos({ 
        currentVideo: serializableCurrentVideo,
        allVideos: allSerializableVideos,
      })
      .then(result => setRecommendations(result.recommendations))
      .catch(console.error)
      .finally(() => setLoading(false));
    } else if (!isAllVideosLoading && !isCurrentVideoLoading) {
      setLoading(false);
    }
  }, [currentVideo, allVideos, isAllVideosLoading, isCurrentVideoLoading]);

  const isDataLoading = isCurrentVideoLoading;

  if (isDataLoading) {
    return (
        <div className="flex min-h-screen w-full flex-col">
            <SiteHeader />
            <main className="flex-1 flex items-center justify-center">
            <p>Loading recommendations...</p>
            </main>
            <MobileNav />
      </div>
    )
  }

  if (!currentVideo) {
    return (
      <div className="flex min-h-screen w-full flex-col">
        <SiteHeader />
        <main className="flex-1 flex items-center justify-center">
          <p>Video not found.</p>
        </main>
        <MobileNav />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <SiteHeader />
      <main className="flex-1 pb-16 md:pb-0">
        <div className="container mx-auto max-w-2xl px-4 py-8">
          <Link href={`/#${videoId}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
            <ArrowLeft className="h-4 w-4" />
            Back to Video
          </Link>

          <Card className="mb-8">
            <CardHeader>
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="h-6 w-6" />
                <CardTitle className="text-2xl">For You</CardTitle>
              </div>
              <CardDescription>Recommendations based on "{currentVideo.description}"</CardDescription>
            </CardHeader>
          </Card>

          <div className="space-y-4">
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="flex gap-4 p-4">
                  <Skeleton className="h-32 w-24 rounded-md" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-8 w-full mt-2" />
                  </div>
                </Card>
              ))
            ) : recommendations && recommendations.length > 0 ? (
                recommendations.map((rec) => (
                    <RecommendedVideoCard key={rec.id} rec={rec} />
                ))
            ) : (
                <div className="text-center py-16 text-muted-foreground">
                    <p>No recommendations found.</p>
                </div>
            )}
          </div>
        </div>
      </main>
      <MobileNav />
    </div>
  );
}


function RecommendedVideoCard({ rec }: { rec: RecommendVideosOutput['recommendations'][0] }) {
    const firestore = useFirestore();

    const videoRef = useMemoFirebase(() => firestore ? doc(firestore, 'videos', rec.id) : null, [firestore, rec.id]);
    const { data: video, isLoading: isVideoLoading } = useDoc<Video>(videoRef);
    
    if (isVideoLoading || !video) {
        return (
            <Card className="flex gap-4 p-4">
                <Skeleton className="h-32 w-24 rounded-md" />
                <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-8 w-full mt-2" />
                </div>
            </Card>
        )
    }

    return (
        <Card>
            <CardContent className="p-4">
            <Link href={`/#${video.id}`} className="flex items-start gap-4">
                <div className="aspect-[9/16] h-32 relative rounded-md overflow-hidden">
                <Image
                    src={video.posterUrl}
                    alt={video.description}
                    fill
                    className="object-cover"
                />
                </div>
                <div className="flex-1">
                <p className="font-semibold text-sm text-muted-foreground">From @{video.username}</p>
                <p className="font-bold">{video.description}</p>
                <div className="mt-2 text-xs text-muted-foreground p-2 bg-secondary rounded-md">
                    <p><span className="font-bold text-primary">Why you'll like it:</span> {rec.reason}</p>
                </div>
                </div>
            </Link>
            </CardContent>
        </Card>
    )
}
