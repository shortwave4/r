
'use client';

import { useState } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Video, Comment, User as VideoUser } from '@/lib/types';
import { Send, Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFirestore, useUser, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc, writeBatch, serverTimestamp } from 'firebase/firestore';

interface CommentSheetProps {
  video: Video;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

function CommentItem({ comment }: { comment: Comment }) {
  const { user: authUser } = useUser();

  const [isLiked, setIsLiked] = useState(false); // This would also come from Firestore in a real app
  const [likeCount, setLikeCount] = useState(comment.likes || 0);

  const handleLike = () => {
    if (!authUser) return;
    setIsLiked(!isLiked);
    setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
    // In a real app, you would update the like count in Firestore here.
  };

  if (!comment.username) {
    return null; // Or a loading skeleton
  }

  return (
    <div className="flex items-start gap-3">
      <Avatar className="h-8 w-8">
        <AvatarImage src={comment.userAvatarUrl} alt={comment.username} />
        <AvatarFallback>{comment.username?.[0]}</AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <p className="text-xs text-muted-foreground">@{comment.username}</p>
        <p className="text-sm">{comment.commentText}</p>
        <div className="flex items-center gap-4 mt-2">
            <p className="text-xs text-muted-foreground">
            {comment.commentDate?.seconds
                ? new Date(comment.commentDate.seconds * 1000).toLocaleDateString()
                : 'Just now'}
            </p>
            <div className="flex items-center gap-1">
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 group disabled:opacity-100"
                    onClick={handleLike}
                    disabled={!authUser}
                >
                    <Heart
                    className={cn(
                        'h-4 w-4 text-muted-foreground transition-all group-hover:text-red-500',
                        isLiked ? 'fill-red-500 text-red-500' : ''
                    )}
                    />
                </Button>
                <span className="text-xs text-muted-foreground font-medium">{likeCount > 0 ? likeCount : ''}</span>
            </div>
        </div>
      </div>
    </div>
  );
}

export function CommentSheet({ video, isOpen, onOpenChange }: CommentSheetProps) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const [newComment, setNewComment] = useState('');

  const userProfileRef = useMemoFirebase(() => authUser && firestore ? doc(firestore, 'users', authUser.uid) : null, [firestore, authUser]);
  const { data: userProfile } = useDoc<VideoUser>(userProfileRef);

  const commentsQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, `videos/${video.id}/comments`), orderBy('commentDate', 'desc')) : null,
    [firestore, video.id]
  );
  const { data: comments, isLoading } = useCollection<Comment>(commentsQuery);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim() && authUser && firestore && userProfile) {
        const batch = writeBatch(firestore);
        const commentRef = doc(collection(firestore, `videos/${video.id}/comments`));
        const videoRef = doc(firestore, 'videos', video.id);

        batch.set(commentRef, {
            userId: authUser.uid,
            username: userProfile.username,
            userAvatarUrl: userProfile.avatarUrl,
            commentText: newComment,
            commentDate: serverTimestamp(),
            likes: 0
        });

        batch.update(videoRef, {
            commentCount: (video.commentCount || 0) + 1
        });
        
        await batch.commit();
        setNewComment('');
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[75vh] flex flex-col bg-background">
        <SheetHeader className="text-center">
          <SheetTitle>{video.commentCount || 0} Comments</SheetTitle>
          <Separator />
        </SheetHeader>
        <ScrollArea className="flex-1 pr-4 -mr-6">
          <div className="space-y-4 py-4">
            {isLoading && <p>Loading comments...</p>}
            {comments && comments.map((comment) => (
                <CommentItem key={comment.id} comment={comment} />
            ))}
             {comments?.length === 0 && !isLoading && <p className="text-center text-sm text-muted-foreground py-4">No comments yet. Be the first!</p>}
          </div>
        </ScrollArea>
        <Separator />
        {authUser ? (
          <form onSubmit={handleAddComment} className="flex items-center gap-2 py-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={userProfile?.avatarUrl || ''} alt={userProfile?.name || ''} />
              <AvatarFallback>{userProfile?.name?.[0]}</AvatarFallback>
            </Avatar>
            <Input
              placeholder="Add a comment..."
              className="flex-1"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            <Button type="submit" size="icon" disabled={!newComment.trim() || !userProfile}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        ) : (
          <p className='text-center text-sm text-muted-foreground py-4'>You must be logged in to comment.</p>
        )}
      </SheetContent>
    </Sheet>
  );
}

    