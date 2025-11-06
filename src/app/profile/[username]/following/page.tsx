
"use client";

import Link from "next/link";
import { useParams } from 'next/navigation';
import { SiteHeader } from "@/components/site-header";
import { MobileNav } from "@/components/mobile-nav";
import { User as VideoUser } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, doc, limit, writeBatch } from 'firebase/firestore';
import { Follow } from "@/lib/types";


function FollowingItem({ following, profileUserId }: { following: Follow, profileUserId: string }) {
    const firestore = useFirestore();
    const { user: authUser } = useUser();
    
    const isOwnProfile = authUser?.uid === profileUserId;

    const handleUnfollow = async () => {
        if (!firestore || !authUser || !following.id) return;

        const userFollowingRef = doc(firestore, `users/${authUser.uid}/following`, following.id);
        const otherUserFollowerRef = doc(firestore, `users/${following.id}/followers`, authUser.uid);
        
        const batch = writeBatch(firestore);
        batch.delete(userFollowingRef);
        batch.delete(otherUserFollowerRef);
        await batch.commit();
    }

    if (!following) return <div>Loading user...</div>

    return (
        <div className="flex items-center justify-between">
            <Link href={`/profile/${following.username}`} className="flex items-center gap-4">
                <Avatar className="h-12 w-12">
                    <AvatarImage src={following.avatarUrl} alt={following.name} />
                    <AvatarFallback>{following.name?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{following.name}</p>
                    <p className="text-sm text-muted-foreground">@{following.username}</p>
                </div>
            </Link>
            {isOwnProfile && <Button variant="outline" onClick={handleUnfollow}>Following</Button>}
        </div>
    )
}


function FollowingPageContent({ username }: { username: string }) {
    const firestore = useFirestore();
    
    const profileQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'users'), where('username', '==', username), limit(1)) : null, [firestore, username]);
    const { data: profileUsers, isLoading: isProfileLoading } = useCollection<VideoUser>(profileQuery);
    const profileUser = profileUsers?.[0];

    const followingQuery = useMemoFirebase(() => 
        firestore && profileUser ? query(collection(firestore, `users/${profileUser.id}/following`)) : null,
        [firestore, profileUser]
    );
    const { data: following, isLoading: isFollowingLoading } = useCollection<Follow>(followingQuery);

    if (isProfileLoading) {
        return (
            <div className="flex min-h-screen w-full flex-col items-center justify-center">
                <p>Loading...</p>
            </div>
        )
    }

    if (!profileUser) {
        return (
            <div className="flex min-h-screen w-full flex-col items-center justify-center">
                <p>User not found.</p>
            </div>
        )
    }

    return (
        <div className="flex min-h-screen w-full flex-col">
          <SiteHeader />
          <main className="flex-1 pb-16 md:pb-0">
            <div className="container mx-auto max-w-2xl px-4 py-8">
               <Link href={`/profile/${username}`} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Profile
               </Link>
              <Card>
                <CardHeader>
                  <CardTitle>Following</CardTitle>
                </CardHeader>
                <CardContent>
                    {isFollowingLoading ? <p>Loading...</p> : (
                        <div className="space-y-4">
                            {following && following.length > 0 ? (
                                following.map((user) => (
                                    <FollowingItem key={user.id} following={user} profileUserId={profileUser.id} />
                                ))
                            ) : (
                                <p className="text-muted-foreground">Not following anyone yet.</p>
                            )}
                        </div>
                    )}
                </CardContent>
              </Card>
            </div>
          </main>
          <MobileNav />
        </div>
    );
}

export default function FollowingPage() {
    const params = useParams();
    const username = params.username as string;

    if (!username) {
        return (
            <div className="flex min-h-screen w-full flex-col items-center justify-center">
                <p>Loading...</p>
            </div>
        )
    }

    return <FollowingPageContent username={username} />;
}
