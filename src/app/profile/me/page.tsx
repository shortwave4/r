'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { User as VideoUser } from '@/lib/types';
import { doc } from 'firebase/firestore';

/**
 * This page is a server-side redirect based on the authenticated user's profile.
 * It fetches the user's profile, gets their username, and then redirects
 * to the dynamic route /profile/[username].
 * This is more robust than doing it on a client-only /profile page.
 */
export default function MyProfilePage() {
  const router = useRouter();
  const { user, isAuthResolved } = useUser();
  const firestore = useFirestore();

  // 1. Get the current authenticated user's profile document.
  const userProfileRef = useMemoFirebase(() => 
    user && firestore ? doc(firestore, 'users', user.uid) : null, 
    [firestore, user]
  );
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<VideoUser>(userProfileRef);

  useEffect(() => {
    // 2. Wait until we know for sure if a user is logged in or not.
    if (!isAuthResolved) {
      return; // Still authenticating, do nothing.
    }

    // 3. If authentication is resolved and there's no user, redirect to login.
    if (isAuthResolved && !user) {
      router.replace('/login');
      return;
    }
    
    // 4. If we are done loading the profile and we have a user and a profile...
    if (!isProfileLoading && user && userProfile) {
        // 5. ...and the profile has a username, redirect to their public page.
        if (userProfile.username) {
            router.replace(`/profile/${userProfile.username}`);
        } else {
            // This case can happen if the user profile document is malformed.
            // A more robust app might redirect to an error page or a setup page.
            console.error("User profile is missing a username.");
            // For now, we could redirect to a generic error page or home
            router.replace('/'); 
        }
    }

    // 6. Handle the case where the profile is done loading but was not found.
    if (isAuthResolved && user && !isProfileLoading && !userProfile) {
        console.error("User is authenticated but profile document not found.");
        // This might happen for a new user if profile creation fails.
        router.replace('/'); // Go home as a fallback
    }

  }, [user, userProfile, isAuthResolved, isProfileLoading, router]);

  // Render a loading indicator while the logic above is working.
  return (
    <div className="h-screen w-full flex items-center justify-center">
      <p>Loading your profile...</p>
    </div>
  );
}
