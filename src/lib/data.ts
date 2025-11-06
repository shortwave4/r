
import type { ImagePlaceholder } from './placeholder-images';
import { PlaceHolderImages } from './placeholder-images';
import type { User, Video, Comment } from '@/lib/types';

const imageMap = new Map<string, ImagePlaceholder>(
  PlaceHolderImages.map((img) => [img.id, img])
);

export const mockUsers: User[] = [
    {
        id: 'user-1',
        name: 'Jane Doe',
        username: 'janedoe',
        avatarUrl: imageMap.get('user-avatar-1')?.imageUrl || '',
        totalLikes: 12345,
    },
    {
        id: 'user-2',
        name: 'John Smith',
        username: 'johnsmith',
        avatarUrl: imageMap.get('user-avatar-2')?.imageUrl || '',
        totalLikes: 5432,
    },
    {
        id: 'user-3',
        name: 'City Explorer',
        username: 'cityexplorer',
        avatarUrl: imageMap.get('user-avatar-3')?.imageUrl || '',
        totalLikes: 9876,
    }
]

export const mockComments: Comment[] = [
    {
        id: 'comment-1',
        userId: 'user-2',
        commentText: 'This is so cool!',
        commentDate: { seconds: 1700000000, nanoseconds: 0 } as any,
        likes: 15,
    },
    {
        id: 'comment-2',
        userId: 'user-3',
        commentText: 'Amazing skills!',
        commentDate: { seconds: 1700000100, nanoseconds: 0 } as any,
        likes: 2,
    }
];

export const mockVideos: Video[] = [
    {
        id: 'video-1',
        userId: 'user-1',
        videoUrl: 'https://res.cloudinary.com/demo/video/upload/dog.mp4',
        posterUrl: imageMap.get('video-poster-1')?.imageUrl || '',
        description: 'A cute dog playing in the park!',
        likes: 1234,
        commentCount: 2,
        shares: 56,
        views: 15234,
        uploadDate: { seconds: 1700000000, nanoseconds: 0 } as any,
    },
    {
        id: 'video-2',
        userId: 'user-2',
        videoUrl: 'https://storage.googleapis.com/static-firebase-studio-app/videos/food.mp4',
        posterUrl: imageMap.get('video-poster-2')?.imageUrl || '',
        description: 'Cooking up a delicious meal',
        likes: 5678,
        commentCount: 0,
        shares: 123,
        views: 45890,
        uploadDate: { seconds: 1700000000, nanoseconds: 0 } as any,
    },
    {
        id: 'video-3',
        userId: 'user-3',
        videoUrl: 'https://storage.googleapis.com/static-firebase-studio-app/videos/mountain.mp4',
        posterUrl: imageMap.get('video-poster-3')?.imageUrl || '',
        description: 'Hiking to the top of the mountain',
        likes: 9101,
        commentCount: 0,
        shares: 245,
        views: 89012,
        uploadDate: { seconds: 1700000000, nanoseconds: 0 } as any,
    },
    {
        id: 'video-4',
        userId: 'user-1',
        videoUrl: 'https://storage.googleapis.com/static-firebase-studio-app/videos/guitar.mp4',
        posterUrl: imageMap.get('video-poster-4')?.imageUrl || '',
        description: 'Acoustic guitar session',
        likes: 4321,
        commentCount: 0,
        shares: 88,
        views: 34567,
        uploadDate: { seconds: 1700000000, nanoseconds: 0 } as any,
    },
     {
        id: 'video-5',
        userId: 'user-2',
        videoUrl: 'https://storage.googleapis.com/static-firebase-studio-app/videos/night-city.mp4',
        posterUrl: imageMap.get('video-poster-5')?.imageUrl || '',
        description: 'Exploring the city at night',
        likes: 7890,
        commentCount: 0,
        shares: 210,
        views: 76543,
        uploadDate: { seconds: 1700000000, nanoseconds: 0 } as any,
    }
];
