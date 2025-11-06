'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/icons";
import { Separator } from "@/components/ui/separator";
import { useToast } from '@/hooks/use-toast';
import { GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { useAuth, useUser, useFirestore } from '@/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export default function SignupPage() {
  const auth = useAuth();
  const firestore = useFirestore();
  const { user, isAuthResolved } = useUser();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (isAuthResolved && user) {
      router.push('/');
    }
  }, [user, isAuthResolved, router]);

  const createUserProfileDocument = async (user: any, additionalData?: object) => {
    if (!firestore) return;
    const userRef = doc(firestore, `users/${user.uid}`);
    
    const userData = {
      id: user.uid,
      email: user.email,
      name: user.displayName || username,
      username: (user.displayName || username).replace(/\s+/g, '').toLowerCase(),
      avatarUrl: user.photoURL || `https://i.pravatar.cc/150?u=${user.uid}`,
      createdAt: serverTimestamp(),
      totalLikes: 0,
      ...additionalData
    };
    
    await setDoc(userRef, userData);
  };

  const handleGoogleSignUp = async () => {
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await createUserProfileDocument(result.user);
      toast({ title: "Signed up successfully!" });
      router.push('/');
    } catch (error: any) {
      console.error("Google Sign-Up Error: ", error);
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: error.message || "Failed to sign up with Google.",
      });
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !username.trim()) {
        toast({
            variant: "destructive",
            title: "Sign-up Error",
            description: "Please enter a username.",
        });
        return;
    };
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, {
        displayName: username,
      });

      await createUserProfileDocument(userCredential.user);

      toast({ title: "Signed up successfully!" });
      router.push('/');
    } catch (error: any) {
      console.error("Email Sign-Up Error: ", error);
      let description = "An unexpected error occurred.";
      if (error.code === 'auth/email-already-in-use') {
        description = "This email is already in use. Please sign in instead.";
      } else if (error.code === 'auth/weak-password') {
        description = "The password is too weak. Please use at least 6 characters.";
      } else {
        description = error.message;
      }
      toast({
        variant: "destructive",
        title: "Sign-up Error",
        description,
      });
    }
  };

  if (!isAuthResolved || user) {
    return (
        <div className="flex min-h-screen w-full items-center justify-center bg-background">
            <p>Loading...</p>
        </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background">
      <div className="w-full max-w-sm rounded-lg border border-border bg-card p-8 shadow-lg">
        <div className="flex flex-col items-center text-center">
          <Logo className="h-12 w-12 text-primary" />
          <h1 className="mt-4 text-3xl font-bold text-foreground">
            Create an Account
          </h1>
          <p className="mt-2 text-muted-foreground">
            Join ShortWave to share your videos
          </p>
        </div>

        <form onSubmit={handleEmailSignUp} className="mt-8 flex flex-col gap-4">
            <div className="grid gap-2">
                <Label htmlFor="username">Username</Label>
                <Input
                    id="username"
                    type="text"
                    placeholder="yourusername"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                />
            </div>
            <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </div>
            <Button type="submit" className="w-full">
                Sign up with Email
            </Button>
        </form>
        
        <div className="my-4 flex items-center">
          <Separator className="flex-1" />
          <span className="mx-4 text-xs text-muted-foreground">OR</span>
          <Separator className="flex-1" />
        </div>

        <div className="flex flex-col gap-2">
            <Button className="w-full" variant="outline" onClick={handleGoogleSignUp}>
                <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 23.4 172.9 61.9l-76.2 74.9C307.2 104 258.2 96 248 96c-106 0-192 86-192 192s86 192 192 192c9.2 0 17.2-1.3 25.3-2.6C302.3 430.8 351.5 381.7 353.4 320H248V256h239.8c.3 15.6.5 31.4.5 47.8z"></path></svg>
                Sign up with Google
            </Button>
        </div>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>

      </div>
    </div>
  );
}
