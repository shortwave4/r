'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/site-header';
import { MobileNav } from '@/components/mobile-nav';
import { Button } from '@/components/ui/button';
import { UploadCloud, Camera, X } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';
import Image from 'next/image';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, doc } from 'firebase/firestore';
import { User as VideoUser } from '@/lib/types';


export default function UploadPage() {
  const { user: authUser, isAuthResolved } = useUser();
  const firestore = useFirestore();
  
  const userProfileRef = useMemoFirebase(() => authUser && firestore ? doc(firestore, 'users', authUser.uid) : null, [firestore, authUser]);
  const { data: userProfile } = useDoc<VideoUser>(userProfileRef);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnailBlob, setThumbnailBlob] = useState<Blob | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const router = useRouter();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // --- START: Cloudinary Configuration ---
  const CLOUDINARY_CLOUD_NAME = 'dhbytckit';
  const CLOUDINARY_UPLOAD_PRESET = 'Flow_v3';
  const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/video/upload`;
  const CLOUDINARY_THUMBNAIL_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
  // --- END: Cloudinary Configuration ---


  useEffect(() => {
    if (isAuthResolved && !authUser) {
      router.push('/login');
    }
  }, [authUser, isAuthResolved, router]);

  const captureThumbnail = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        setThumbnailUrl(canvas.toDataURL('image/jpeg'));
        canvas.toBlob((blob) => {
            setThumbnailBlob(blob);
        }, 'image/jpeg');
      }
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('video/')) {
      setVideoFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setThumbnailUrl(null);
      setThumbnailBlob(null);
    } else {
      toast({
        variant: 'destructive',
        title: 'Invalid File Type',
        description: 'Please select a valid video file.',
      });
    }
  };

  useEffect(() => {
    if (previewUrl && videoRef.current) {
        videoRef.current.onloadeddata = () => {
            setTimeout(captureThumbnail, 200); 
        };
    }
  }, [previewUrl])

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file && file.type.startsWith('video/')) {
      setVideoFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setThumbnailUrl(null);
      setThumbnailBlob(null);
    }
  };

  const handleRemoveVideo = () => {
    setVideoFile(null);
    setPreviewUrl(null);
    setThumbnailUrl(null);
    setThumbnailBlob(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  const uploadToCloudinary = (file: File | Blob, url: string, onProgress: (progress: number) => void): Promise<string> => {
      return new Promise((resolve, reject) => {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

          const xhr = new XMLHttpRequest();
          xhr.open('POST', url, true);

          xhr.upload.onprogress = (event) => {
              if (event.lengthComputable) {
                  const percentComplete = (event.loaded / event.total) * 100;
                  onProgress(percentComplete);
              }
          };

          xhr.onload = () => {
              if (xhr.status === 200) {
                  const response = JSON.parse(xhr.responseText);
                  resolve(response.secure_url);
              } else {
                  console.error('Cloudinary upload failed:', xhr.responseText);
                  reject(new Error(`Upload failed with status ${xhr.status}: ${xhr.statusText}`));
              }
          };
          
          xhr.onerror = () => {
            reject(new Error('Network error during upload.'));
          }

          xhr.send(formData);
      });
  }


  const handleUpload = async () => {
    if (!videoFile || !description || !thumbnailBlob || !authUser || !firestore || !userProfile) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please select a video, set a thumbnail, and add a description.',
      });
      return;
    }
    
    if (CLOUDINARY_CLOUD_NAME === 'YOUR_CLOUD_NAME' || CLOUDINARY_UPLOAD_PRESET === 'YOUR_UPLOAD_PRESET') {
      toast({
        variant: 'destructive',
        title: 'Cloudinary Not Configured',
        description: 'Please configure your Cloudinary cloud name and upload preset in `src/app/upload/page.tsx`.',
      });
      return;
    }

    setIsUploading(true);
    
    try {
        setUploadProgress(0);
        const videoUrl = await uploadToCloudinary(videoFile, CLOUDINARY_UPLOAD_URL, (progress) => {
            setUploadProgress(progress * 0.9); // Video upload is 90% of the work
        });

        const posterUrl = await uploadToCloudinary(thumbnailBlob, CLOUDINARY_THUMBNAIL_UPLOAD_URL, (progress) => {
             setUploadProgress(90 + (progress * 0.1)); // Thumbnail is last 10%
        });
        
        setUploadProgress(100);

        const videoDoc = {
            userId: authUser.uid,
            username: userProfile.username,
            userAvatarUrl: userProfile.avatarUrl,
            description: description,
            videoUrl: videoUrl,
            posterUrl: posterUrl,
            likes: 0,
            commentCount: 0,
            shares: 0,
            views: 0,
            uploadDate: serverTimestamp(),
        }

        const docRef = await addDoc(collection(firestore, 'videos'), videoDoc);

        toast({
            title: 'Upload Complete!',
            description: `Your video is now live.`,
        });

        router.push(`/#${docRef.id}`);

    } catch (error) {
        console.error("Upload process failed:", error);
        toast({
            variant: 'destructive',
            title: 'Upload Failed',
            description: 'There was an error uploading your video. Please try again.',
        });
    } finally {
        setIsUploading(false);
    }
  };

  if (!isAuthResolved) {
    return <div className="h-screen w-full flex items-center justify-center"><p>Loading...</p></div>
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center pb-16 md:pb-0">
        <div className="container mx-auto flex max-w-lg flex-col items-center justify-center p-4">
          <Card className="w-full">
            <CardHeader>
              <CardTitle>Upload Video</CardTitle>
              <CardDescription>
                Share your short video with the world.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!videoFile ? (
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border p-12 text-center hover:border-primary"
                >
                  <UploadCloud className="h-12 w-12 text-muted-foreground" />
                  <h3 className="mt-4 text-lg font-semibold">
                    Select a video to upload
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Or drag and drop a file
                  </p>
                  <Input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="relative">
                    <video
                      ref={videoRef}
                      src={previewUrl!}
                      controls
                      className="aspect-video w-full rounded-md bg-black"
                      crossOrigin="anonymous"
                    />
                    <Button
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2 h-7 w-7"
                      onClick={handleRemoveVideo}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>

                  {thumbnailUrl && (
                    <div>
                        <p className="text-sm font-medium mb-2">Thumbnail Preview:</p>
                        <Image src={thumbnailUrl} alt="Video thumbnail" width={160} height={90} className="rounded-md border" />
                    </div>
                  )}

                  <Button onClick={captureThumbnail} variant="outline" className="w-full">
                    <Camera className="mr-2 h-4 w-4" />
                    Set Current Frame as Thumbnail
                  </Button>


                  <Textarea
                    placeholder="Add a description for your video..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="h-24"
                  />
                  {isUploading ? (
                    <div className="space-y-2">
                        <Progress value={uploadProgress} />
                        <p className="text-center text-sm text-muted-foreground">Uploading... {Math.round(uploadProgress)}%</p>
                    </div>
                  ) : (
                     <Button
                        onClick={handleUpload}
                        className="w-full"
                        disabled={!description.trim() || !thumbnailBlob || !authUser || !userProfile}
                      >
                        <UploadCloud className="mr-2" /> Upload Video
                      </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          <canvas ref={canvasRef} className="hidden"></canvas>
        </div>
      </main>
      <MobileNav />
    </div>
  );
}
