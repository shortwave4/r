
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
import { collection, query, where, limit } from 'firebase/firestore';
import { Follow } from "@/lib/types";


function FollowerItem({ follower, isOwnProfile }: { follower: Follow, isOwnProfile: boolean }) {
    const handleRemoveFollower = async () => {
        // This is complex - it would require the follower to unfollow. 
        // For simplicity, we'll just log it. A better UX would be to "block" the user.
        console.log(`Request to remove follower: ${follower.id}`);
    }

    if (!follower) return <div>Loading follower...</div>

    return (
        <div className="flex items-center justify-between">
            <Link href={`/profile/${follower.username}`} className="flex items-center gap-4">
                <Avatar className="h-12 w-12">
                    <AvatarImage src={follower.avatarUrl} alt={follower.name} />
                    <AvatarFallback>{follower.name?.[0]}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{follower.name}</p>
                    <p className="text-sm text-muted-foreground">@{follower.username}</p>
                </div>
            </Link>
            {isOwnProfile && <Button variant="secondary" onClick={handleRemoveFollower}>Remove</Button>}
        </div>
    )
}

function FollowersPageContent({ username }: { username: string }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  
  const profileQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'users'), where('username', '==', username), limit(1)) : null, [firestore, username]);
  const { data: profileUsers, isLoading: isProfileLoading } = useCollection<VideoUser>(profileQuery);
  const profileUser = profileUsers?.[0];

  const followersQuery = useMemoFirebase(() => 
    firestore && profileUser ? query(collection(firestore, `users/${profileUser.id}/followers`)) : null,
    [firestore, profileUser]
  );
  const { data: followers, isLoading: isFollowersLoading } = useCollection<Follow>(followersQuery);

  const isOwnProfile = authUser?.uid === profileUser?.id;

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
              <CardTitle>Followers</CardTitle>
            </CardHeader>
            <CardContent>
                {isFollowersLoading ? <p>Loading...</p> : (
                    <div className="space-y-4">
                        {followers && followers.length > 0 ? (
                           followers.map((follower) => (
                               <FollowerItem key={follower.id} follower={follower} isOwnProfile={isOwnProfile} />
                           ))
                        ) : (
                           <p className="text-muted-foreground">No followers yet.</p>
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

export default function FollowersPage() {
    const params = useParams();
    const username = params.username as string;

    if (!username) {
        return (
            <div className="flex min-h-screen w-full flex-col items-center justify-center">
                <p>Loading...</p>
            </div>
        )
    }

    return <FollowersPageContent username={username} />;
}
