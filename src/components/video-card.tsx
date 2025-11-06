
'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Video, User as VideoUser } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Play,
  Volume2,
  VolumeX,
  Sparkles,
} from 'lucide-react';
import { CommentSheet } from '@/components/comment-sheet';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser, useDoc, useMemoFirebase } from '@/firebase';
import { doc, collection, writeBatch, serverTimestamp, getDoc, deleteDoc, setDoc } from 'firebase/firestore';
import { Skeleton } from './ui/skeleton';

interface VideoCardProps {
  video: Video;
  isActive: boolean;
}

export function VideoCard({ video, isActive }: VideoCardProps) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();
  
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isCommentSheetOpen, setIsCommentSheetOpen] = useState(false);

  // Firestore-backed states
  const likeRef = useMemoFirebase(() => authUser && firestore ? doc(firestore, `users/${authUser.uid}/likes/${video.id}`) : null, [firestore, authUser, video.id]);
  const { data: likeDoc } = useDoc(likeRef);
  const isLiked = !!likeDoc;

  const savedVideoRef = useMemoFirebase(() => authUser && firestore ? doc(firestore, `users/${authUser.uid}/saved_videos/${video.id}`) : null, [firestore, authUser, video.id]);
  const { data: savedVideoDoc } = useDoc(savedVideoRef);
  const isSaved = !!savedVideoDoc;
  
  // Autoplay logic when a video becomes active
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    if (isActive) {
      // Ensure it's muted for autoplay
      videoElement.muted = true;
      setIsMuted(true);
      
      videoElement.play().then(() => {
        setIsPlaying(true);
      }).catch(error => {
        console.error("Autoplay failed:", error);
        setIsPlaying(false);
      });
    } else {
      videoElement.pause();
      videoElement.currentTime = 0; // Reset video to start
      setIsPlaying(false);
    }
  }, [isActive]);

  const togglePlayPause = () => {
    const videoElement = videoRef.current;
    if (videoElement) {
      if (videoElement.paused) {
        videoElement.play().then(() => setIsPlaying(true));
      } else {
        videoElement.pause();
        setIsPlaying(false);
      }
    }
  };

  const handleLike = async () => {
    if (!authUser || !firestore) return;
    const batch = writeBatch(firestore);
    const videoDocRef = doc(firestore, 'videos', video.id);

    if (isLiked) {
      // Unlike
      batch.delete(likeRef!);
      batch.update(videoDocRef, { likes: video.likes - 1 });
    } else {
      // Like
      batch.set(likeRef!, { videoId: video.id, createdAt: serverTimestamp() });
      batch.update(videoDocRef, { likes: video.likes + 1 });
    }
    await batch.commit();
  };

  const handleSave = async () => {
    if (!authUser || !firestore || !savedVideoRef) return;
    if (isSaved) {
      await deleteDoc(savedVideoRef);
    } else {
        const userProfileRef = doc(firestore, `users/${authUser.uid}`);
        const userProfileSnap = await getDoc(userProfileRef);

        const batch = writeBatch(firestore);

        if (!userProfileSnap.exists()) {
            const newUserProfile: VideoUser = {
                id: authUser.uid,
                name: authUser.displayName || 'Anonymous User',
                username: authUser.email?.split('@')[0] || `user_${authUser.uid.substring(0, 5)}`,
                avatarUrl: authUser.photoURL || `https://i.pravatar.cc/150?u=${authUser.uid}`,
                email: authUser.email || undefined,
                totalLikes: 0,
            };
            batch.set(userProfileRef, newUserProfile);
        }

        batch.set(savedVideoRef, { 
            videoId: video.id,
            saveDate: serverTimestamp()
        });

        await batch.commit();
    }
  };

  const handleShare = async () => {
    if (!firestore) return;
    const shareUrl = `${window.location.origin}/#${video.id}`;
    const shareData = {
      title: `Check out this video on ShortWave!`,
      text: `"${video.description}" by @${video.username}`,
      url: shareUrl,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        const videoDocRef = doc(firestore, 'videos', video.id);
        const batch = writeBatch(firestore);
        batch.update(videoDocRef, { shares: (video.shares || 0) + 1 });
        await batch.commit();
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        toast({
          title: 'Link Copied!',
          description: 'The video link has been copied to your clipboard.',
        });
        const videoDocRef = doc(firestore, 'videos', video.id);
        const batch = writeBatch(firestore);
        batch.update(videoDocRef, { shares: (video.shares || 0) + 1 });
        await batch.commit();
      } catch (error) {
        console.error('Error copying to clipboard:', error);
        toast({
          variant: 'destructive',
          title: 'Failed to Copy',
          description: 'Could not copy link to clipboard.',
        });
      }
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const videoElement = videoRef.current;
    if (videoElement) {
        const currentlyMuted = !videoElement.muted;
        videoElement.muted = currentlyMuted;
        setIsMuted(currentlyMuted);
    }
  };

  const formatCount = (count: number) => {
    if (!count) return 0;
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count;
  };

  if (!video.username) {
    return (
        <div className="relative h-full w-full bg-black flex items-center justify-center">
            <div className="w-full h-full">
                <Skeleton className="w-full h-full" />
            </div>
            <div className="absolute bottom-0 left-0 right-0 z-10 p-4 text-white pb-20 md:pb-4">
                <div className="flex items-end">
                    <div className="flex-1 space-y-3">
                       <div className="flex items-center gap-2">
                            <Skeleton className="h-10 w-10 rounded-full" />
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-24" />
                            </div>
                        </div>
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-8 w-24" />
                    </div>
                    <div className="flex flex-col items-center gap-4">
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-8 w-8 rounded-full" />
                        <Skeleton className="h-8 w-8 rounded-full" />
                    </div>
                </div>
            </div>
        </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black">
      <video
        ref={videoRef}
        src={video.videoUrl}
        poster={video.posterUrl}
        loop
        muted={isMuted}
        onClick={togglePlayPause}
        className="h-full w-full object-cover"
        playsInline
      />

      {!isPlaying && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
          <Play className="h-20 w-20 text-white/50" fill="white" />
        </div>
      )}
      
      <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black/50 to-transparent pointer-events-none z-10" />
      <div className="absolute bottom-0 left-0 right-0 h-48 bg-gradient-to-t from-black/50 to-transparent pointer-events-none z-10" />

      <div className="absolute bottom-0 left-0 right-0 z-10 p-4 text-white pb-20 md:pb-4">
        <div className="flex items-end">
          <div className="flex-1">
            <Link href={`/profile/${video.username}`} className="inline-block">
              <div className="flex items-center gap-2">
                <Avatar className="h-10 w-10 border-2 border-white">
                  <AvatarImage src={video.userAvatarUrl} alt={video.username} />
                  <AvatarFallback>{video.username?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-bold">@{video.username}</p>
                </div>
              </div>
            </Link>
            <p className="mt-2 text-sm">{video.description}</p>
             <Link href={`/foryou/${video.id}`} className="inline-flex items-center gap-2 text-sm text-primary font-bold mt-2 py-1 px-2 rounded-full bg-primary/10 hover:bg-primary/20">
                <Sparkles className="h-4 w-4" />
                For You
            </Link>
          </div>

          <div className="flex flex-col items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="group h-14 w-14 flex-col gap-1 text-white hover:bg-transparent disabled:opacity-100"
              onClick={handleLike}
              disabled={!authUser}
            >
              <Heart
                className={cn(
                  'h-8 w-8 transition-all',
                  isLiked ? 'fill-red-500 text-red-500' : 'text-white drop-shadow-md group-hover:text-red-500'
                )}
              />
              <span className="text-xs font-bold">{formatCount(video.likes)}</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="group h-14 w-14 flex-col gap-1 text-white hover:bg-transparent"
              onClick={() => setIsCommentSheetOpen(true)}
            >
              <MessageCircle className="h-8 w-8 text-white drop-shadow-md group-hover:text-accent" />
              <span className="text-xs font-bold">{formatCount(video.commentCount || 0)}</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="group h-14 w-14 flex-col gap-1 text-white hover:bg-transparent"
              onClick={handleShare}
            >
              <Send className="h-8 w-8 text-white drop-shadow-md group-hover:text-primary" />
              <span className="text-xs font-bold">{formatCount(video.shares)}</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="group h-14 w-14 flex-col gap-1 text-white hover:bg-transparent disabled:opacity-100"
              onClick={handleSave}
              disabled={!authUser}
            >
              <Bookmark
                className={cn(
                  'h-8 w-8 transition-all',
                  isSaved
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'text-white drop-shadow-md group-hover:text-yellow-400'
                )}
              />
              <span className="text-xs font-bold">Save</span>
            </Button>
          </div>
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="absolute top-20 right-4 z-10 text-white"
        onClick={toggleMute}
      >
        {isMuted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
      </Button>

      {video && <CommentSheet video={video} isOpen={isCommentSheetOpen} onOpenChange={setIsCommentSheetOpen} />}
    </div>
  );
}
