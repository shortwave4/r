import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProfilePageClient } from '@/components/profile-page-client';

// This is a server-side function to generate dynamic metadata for SEO.
// NOTE: This is a placeholder implementation. To make this work, you would need
// to set up server-side data fetching with the Firebase Admin SDK.
export async function generateMetadata({ params }: { params: { username: string } }): Promise<Metadata> {
    const username = params.username;

    // In a real app with server-side fetching, you would fetch the user profile here.
    // const userProfile = await fetchUserProfileFromServer(username);
    // if (!userProfile) {
    //   return { title: 'User Not Found' };
    // }
    // return {
    //   title: `${userProfile.name} (@${userProfile.username})'s Profile`,
    //   description: `Check out the videos from ${userProfile.name} on ShortWave.`,
    // };

    return {
        title: `${username}'s Profile | ShortWave`,
        description: `Check out the videos from ${username} on ShortWave.`
    }
}


export default function ProfilePage({ params }: { params: { username: string } }) {
  const username = params.username;

  if (!username) {
    notFound();
  }

  return <ProfilePageClient username={username} />;
}
