
'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { SiteHeader } from '@/components/site-header';
import { MobileNav } from '@/components/mobile-nav';
import { Input } from '@/components/ui/input';
import { Video, User } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { SearchIcon, User as UserIcon } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

function UserSearchResult({ user }: { user: User }) {
  return (
    <Link href={`/profile/${user.username}`}>
      <Card className="hover:bg-accent">
        <CardContent className="p-4 flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={user.avatarUrl} alt={user.name} />
            <AvatarFallback>{user.name?.[0]}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-bold">{user.name}</p>
            <p className="text-sm text-muted-foreground">@{user.username}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}

export default function SearchPage() {
  const [searchTerm, setSearchTerm] = useState('');
  
  const firestore = useFirestore();

  // Video query
  const videosQuery = useMemoFirebase(() => 
    firestore 
      ? query(
          collection(firestore, 'videos'), 
          orderBy('uploadDate', 'desc'), 
          limit(50)
        ) 
      : null, 
    [firestore]
  );
  const { data: videos, isLoading: isLoadingVideos } = useCollection<Video>(videosQuery);

  // User query
  const usersQuery = useMemoFirebase(() =>
    firestore ? query(collection(firestore, 'users'), limit(50)) : null,
    [firestore]
  );
  const { data: users, isLoading: isLoadingUsers } = useCollection<User>(usersQuery);


  const filteredVideos = videos?.filter(video => 
    video.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredUsers = users?.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex min-h-screen w-full flex-col">
      <SiteHeader />
      <main className="flex-1 pb-16 md:pb-0">
        <div className="container mx-auto max-w-4xl px-4 py-8">
          <h1 className="text-3xl font-bold tracking-tight">Search</h1>
          <div className="relative mt-4">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search for videos or users..."
              className="w-full pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <Tabs defaultValue="videos" className="mt-8">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="videos">
                <SearchIcon className="mr-2 h-4 w-4" />
                Videos ({filteredVideos?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="users">
                <UserIcon className="mr-2 h-4 w-4" />
                Users ({filteredUsers?.length || 0})
              </TabsTrigger>
            </TabsList>
            <TabsContent value="videos">
               {isLoadingVideos ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 mt-4">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <div key={i} className="aspect-[9/16] relative">
                        <Skeleton className="w-full h-full" />
                      </div>
                    ))}
                  </div>
              ) : filteredVideos && filteredVideos.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 mt-4">
                  {filteredVideos.map((video) => (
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
              ) : (
                <div className="text-center py-16">
                  <p className="text-muted-foreground">No videos found{searchTerm ? ` for "${searchTerm}"` : ''}.</p>
                </div>
              )}
            </TabsContent>
            <TabsContent value="users">
                {isLoadingUsers ? (
                     <div className="space-y-4 mt-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Card key={i}>
                                <CardContent className="p-4 flex items-center gap-4">
                                    <Skeleton className="h-12 w-12 rounded-full" />
                                    <div className="space-y-2">
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-4 w-16" />
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : filteredUsers && filteredUsers.length > 0 ? (
                    <div className="space-y-4 mt-4">
                        {filteredUsers.map((user) => (
                            <UserSearchResult key={user.id} user={user} />
                        ))}
                    </div>
                ) : (
                     <div className="text-center py-16">
                        <p className="text-muted-foreground">No users found{searchTerm ? ` for "${searchTerm}"` : ''}.</p>
                    </div>
                )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <MobileNav />
    </div>
  );
}
