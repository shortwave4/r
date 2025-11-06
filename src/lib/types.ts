
import { Timestamp } from "firebase/firestore";

export interface User {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  email?: string;
  totalLikes?: number;
  createdAt?: Timestamp;
}

export interface Comment {
  id: string;
  userId: string;
  username: string;
  userAvatarUrl: string;
  commentText: string;
  commentDate: Timestamp;
  likes: number;
}

export interface Video {
  id: string;
  userId: string;
  username: string;
  userAvatarUrl: string;
  videoUrl: string;
  posterUrl: string;
  description: string;
  likes: number;
  commentCount: number;
  shares: number;
  views: number;
  uploadDate: Timestamp;
}

export interface Follow {
    id: string;
    name: string;
    username: string;
    avatarUrl: string;
    followedAt: Timestamp;
}
