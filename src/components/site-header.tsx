'use client';

import Link from 'next/link';
import { Logo } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useRouter } from 'next/navigation';
import { signOut as firebaseSignOut } from 'firebase/auth';
import { useAuth, useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { User as VideoUser } from '@/lib/types';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useEffect } from 'react';


export function SiteHeader() {
  const auth = useAuth();
  const { user, isAuthResolved } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const userProfileRef = useMemoFirebase(() => user && firestore ? doc(firestore, `users/${user.uid}`) : null, [firestore, user]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<VideoUser>(userProfileRef);

  useEffect(() => {
    const ensureUserProfile = async () => {
      if (isAuthResolved && user && !isProfileLoading && !userProfile && firestore) {
        // User is logged in, but their profile document doesn't exist.
        // This can happen if signup was interrupted. Let's create it now.
        console.log(`User ${user.uid} is authenticated but has no profile. Creating one.`);
        const userRef = doc(firestore, 'users', user.uid);

        // Double check it doesn't exist to avoid race conditions
        const docSnap = await getDoc(userRef);
        if (!docSnap.exists()) {
          const newUserProfile: VideoUser = {
            id: user.uid,
            name: user.displayName || 'Anonymous User',
            username: (user.displayName || user.email?.split('@')[0] || `user_${user.uid.substring(0,5)}`).replace(/\s+/g, '').toLowerCase(),
            avatarUrl: user.photoURL || `https://i.pravatar.cc/150?u=${user.uid}`,
            email: user.email || undefined,
            createdAt: serverTimestamp(),
            totalLikes: 0,
          };
          try {
            await setDoc(userRef, newUserProfile);
            console.log(`Profile created for user ${user.uid}`);
          } catch (error) {
            console.error("Error creating user profile on the fly:", error);
          }
        }
      }
    };
    ensureUserProfile();
  }, [user, isAuthResolved, userProfile, isProfileLoading, firestore]);

  const handleLogout = async () => {
    if (auth) {
      await firebaseSignOut(auth);
      router.push('/login');
    }
  };

  const getAvatarFallback = (name: string | null | undefined) => {
    if (!name) return 'U';
    const nameParts = name.split(' ');
    if (nameParts.length > 1) {
      return `${nameParts[0][0]}${nameParts[1][0]}`;
    }
    return name[0];
  };
  
  const profileUrl = '/profile/me';

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-20">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 pointer-events-auto">
          <Logo className="h-6 w-6 text-foreground" />
          <span className="text-xl font-bold text-foreground">ShortWave</span>
        </Link>
        <div className="flex items-center gap-2 pointer-events-auto">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar className="h-10 w-10 border-2 border-primary">
                    <AvatarImage src={user.photoURL || userProfile?.avatarUrl || ''} alt={user.displayName || 'User'} />
                    <AvatarFallback>{getAvatarFallback(user.displayName || userProfile?.name)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.displayName || userProfile?.name || 'Anonymous User'}</p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email || 'No email'}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => router.push(profileUrl)}>
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push('/upload')}>
                  Upload
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link href="/login">
              <Button variant="secondary" className="bg-white/20 text-white backdrop-blur-sm hover:bg-white/30">Login</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
