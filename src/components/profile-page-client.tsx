
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { MobileNav } from '@/components/mobile-nav';
import { Video, User as VideoUser } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Bookmark } from 'lucide-react';
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, writeBatch, serverTimestamp, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';


function ProfileHeader({ userProfile }: { userProfile: VideoUser }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const authUserProfileRef = useMemoFirebase(() => authUser && firestore ? doc(firestore, 'users', authUser.uid) : null, [firestore, authUser]);
  const { data: authUserProfile } = useDoc<VideoUser>(authUserProfileRef);

  const followingQuery = useMemoFirebase(() => firestore ? query(collection(firestore, `users/${userProfile.id}/following`)) : null, [firestore, userProfile.id]);
  const { data: following, isLoading: isFollowingLoading } = useCollection(followingQuery);

  const followersQuery = useMemoFirebase(() => firestore ? query(collection(firestore, `users/${userProfile.id}/followers`)) : null, [firestore, userProfile.id]);
  const { data: followers, isLoading: isFollowersLoading } = useCollection(followersQuery);

  const amIFollowingRef = useMemoFirebase(() => firestore && authUser ? doc(firestore, `users/${userProfile.id}/followers/${authUser.uid}`) : null, [firestore, userProfile.id, authUser]);
  const { data: amIFollowingDoc, isLoading: isAmIFollowingLoading } = useDoc(amIFollowingRef);
  
  const isFollowing = !!amIFollowingDoc;
  const isOwnProfile = authUser?.uid === userProfile.id;

  const handleFollowToggle = async () => {
    if (!authUser || !firestore || isOwnProfile || !authUserProfile) return;

    const userFollowingRef = doc(firestore, `users/${authUser.uid}/following`, userProfile.id);
    const profileFollowerRef = doc(firestore, `users/${userProfile.id}/followers`, authUser.uid);

    const batch = writeBatch(firestore);

    if (isFollowing) {
      batch.delete(userFollowingRef);
      batch.delete(profileFollowerRef);
    } else {
       const userFollowData = {
        id: userProfile.id,
        name: userProfile.name,
        username: userProfile.username,
        avatarUrl: userProfile.avatarUrl,
        followedAt: serverTimestamp(),
      };
      const profileFollowerData = {
        id: authUserProfile.id,
        name: authUserProfile.name,
        username: authUserProfile.username,
        avatarUrl: authUserProfile.avatarUrl,
        followedAt: serverTimestamp(),
      };
      batch.set(userFollowingRef, userFollowData);
      batch.set(profileFollowerRef, profileFollowerData);
    }
    await batch.commit();
  };

  const stats = [
    { label: 'Following', value: isFollowingLoading ? '...' : following?.length ?? 0, href: `/profile/${userProfile.username}/following` },
    { label: 'Followers', value: isFollowersLoading ? '...' : followers?.length ?? 0, href: `/profile/${userProfile.username}/followers` },
    { label: 'Likes', value: userProfile.totalLikes || 0 },
  ];

  return (
    <>
      <div className="flex flex-col items-center gap-4 md:flex-row">
        <Avatar className="h-24 w-24 border-4 border-primary">
          <AvatarImage src={userProfile.avatarUrl} alt={userProfile.name} />
          <AvatarFallback className="text-3xl">{userProfile.name?.[0]}</AvatarFallback>
        </Avatar>
        <div className="text-center md:text-left">
          <h1 className="text-3xl font-bold tracking-tight">{userProfile.name}</h1>
          <p className="text-muted-foreground">@{userProfile.username}</p>
          {isOwnProfile ? (
            <Button variant="outline" className="mt-4">
              Edit Profile
            </Button>
          ) : (
            <Button className="mt-4" onClick={handleFollowToggle} disabled={!authUser || !authUserProfile || isAmIFollowingLoading}>
              {isFollowing ? 'Following' : 'Follow'}
            </Button>
          )}
        </div>
      </div>
      <div className="mt-8 flex justify-center gap-8 border-t border-b py-4 md:justify-start">
        {stats.map((stat, index) => (
          <div key={index} className="text-center">
            {stat.href ? (
                <Link href={stat.href}>
                    <p className="text-xl font-bold">{stat.value}</p>
                    <p className="text-sm text-muted-foreground hover:underline">{stat.label}</p>
                </Link>
            ) : (
                <>
                    <p className="text-xl font-bold">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function UserVideos({ userId }: { userId: string }) {
  const firestore = useFirestore();
  const videosQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'videos'), where('userId', '==', userId)) : null,
    [firestore, userId]
  );
  const { data: userVideos, isLoading } = useCollection<Video>(videosQuery);

  if (isLoading) return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="aspect-[9/16] relative">
                <Skeleton className="w-full h-full" />
            </div>
        ))}
    </div>
  );
  if (!userVideos || userVideos.length === 0) return <div className="mt-8 text-center text-muted-foreground">No videos yet.</div>

  return (
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {userVideos?.map((video) => (
        <Link href={`/#${video.id}`} key={video.id}>
          <Card className="overflow-hidden transition-transform hover:scale-105">
            <CardContent className="p-0">
              <div className="aspect-[9/16] relative">
                <Image
                  src={video.posterUrl}
                  alt={video.description}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 20vw"
                  className="object-cover"
                />
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  );
}

function SavedVideos({ userId }: { userId: string }) {
    const firestore = useFirestore();
    const savedVideosQuery = useMemoFirebase(() => 
      firestore ? query(collection(firestore, `users/${userId}/saved_videos`)) : null,
      [firestore, userId]
    );
    const { data: savedVideoRefs, isLoading } = useCollection<{videoId: string}>(savedVideosQuery);
  
    if (isLoading) return (
       <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="aspect-[9/16] relative">
                  <Skeleton className="w-full h-full" />
              </div>
          ))}
      </div>
    );
    if (!savedVideoRefs || savedVideoRefs.length === 0) return <div className="mt-8 text-center text-muted-foreground">No saved videos yet.</div>
  
    return (
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {savedVideoRefs.map((savedVideo) => (
          <SavedVideoItem key={savedVideo.id} videoId={savedVideo.id} />
        ))}
      </div>
    );
  }
  
  function SavedVideoItem({ videoId }: { videoId: string }) {
    const firestore = useFirestore();
    const videoRef = useMemoFirebase(() => firestore ? doc(firestore, 'videos', videoId) : null, [firestore, videoId]);
    const { data: video, isLoading } = useDoc<Video>(videoRef);
  
    if (isLoading || !video) return (
      <div className="aspect-[9/16] relative">
          <Skeleton className="w-full h-full" />
      </div>
    );
  
    return (
      <Link href={`/#${video.id}`} key={video.id}>
        <Card className="overflow-hidden transition-transform hover:scale-105">
          <CardContent className="p-0">
            <div className="aspect-[9/16] relative">
              <Image
                src={video.posterUrl}
                alt={video.description}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 20vw"
                className="object-cover"
              />
            </div>
          </CardContent>
        </Card>
      </Link>
    );
  }

export function ProfilePageClient({ username }: { username: string }) {
  const { user: authUser } = useUser();
  const firestore = useFirestore();

  const profileQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'users'), where('username', '==', username), limit(1)) : null,
    [firestore, username]
  );
  const { data: profileData, isLoading } = useCollection<VideoUser>(profileQuery);
  const userProfile = profileData?.[0];

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full flex-col">
        <SiteHeader />
        <main className="flex-1 pb-16 md:pb-0">
          <div className="container mx-auto max-w-4xl px-4 py-8">
            <div className="flex flex-col items-center gap-4 md:flex-row">
                <Skeleton className="h-24 w-24 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-8 w-32" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-28 mt-2" />
                </div>
            </div>
             <div className="mt-8 flex justify-center gap-8 border-t border-b py-4 md:justify-start">
                <Skeleton className="h-10 w-20" />
                <Skeleton className="h-10 w-20" />
                <Skeleton className="h-10 w-20" />
            </div>
             <Skeleton className="h-10 w-full mt-8" />
             <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="aspect-[9/16] relative">
                        <Skeleton className="w-full h-full" />
                    </div>
                ))}
            </div>
          </div>
        </main>
        <MobileNav />
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="flex min-h-screen w-full flex-col">
       <SiteHeader />
        <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
                <h1 className="text-2xl font-bold">User Not Found</h1>
                <p className="text-muted-foreground">Sorry, we couldn't find a profile for @{username}.</p>
                <Button asChild className="mt-4">
                    <Link href="/">Go Home</Link>
                </Button>
            </div>
        </main>
        <MobileNav />
      </div>
    );
  }

  const isOwnProfile = authUser?.uid === userProfile.id;

  return (
    <div className="flex min-h-screen w-full flex-col">
      <SiteHeader />
      <main className="flex-1 pb-16 md:pb-0">
        <div className="container mx-auto max-w-4xl px-4 py-8">
          <ProfileHeader userProfile={userProfile} />
          <Tabs defaultValue="videos" className="mt-8">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="videos">
                <Heart className="mr-2 h-4 w-4" />
                Videos
              </TabsTrigger>
              {isOwnProfile && (
                <TabsTrigger value="saved">
                  <Bookmark className="mr-2 h-4 w-4" />
                  Saved
                </TabsTrigger>
              )}
            </TabsList>
            <TabsContent value="videos">
              <UserVideos userId={userProfile.id} />
            </TabsContent>
            {isOwnProfile && (
              <TabsContent value="saved">
                <SavedVideos userId={userProfile.id} />
              </TabsContent>
            )}
          </Tabs>
        </div>
      </main>
      <MobileNav />
    </div>
  );
}

    