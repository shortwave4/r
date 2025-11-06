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
import { GoogleAuthProvider, signInWithPopup, signInAnonymously, signInWithEmailAndPassword } from 'firebase/auth';
import { useAuth, useUser } from '@/firebase';

export default function LoginPage() {
  const auth = useAuth();
  const { user, isAuthResolved } = useUser();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (isAuthResolved && user) {
      router.push('/');
    }
  }, [user, isAuthResolved, router]);

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast({ title: "Signed in successfully!" });
      router.push('/');
    } catch (error: any) {
      console.error("Google Sign-In Error: ", error);
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: error.message || "Failed to sign in with Google.",
      });
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast({ title: "Signed in successfully!" });
      router.push('/');
    } catch (error: any) {
      console.error("Email Sign-In Error: ", error);
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: "Invalid email or password.",
      });
    }
  };

  const handleAnonymousSignIn = async () => {
    if (!auth) return;
    try {
        await signInAnonymously(auth);
        toast({ title: "Continuing as guest." });
        router.push('/');
    } catch (error: any) {
        console.error("Anonymous Sign-In Error: ", error);
        toast({
            variant: "destructive",
            title: "Authentication Error",
            description: error.message || "Failed to sign in anonymously.",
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
            Welcome Back
          </h1>
          <p className="mt-2 text-muted-foreground">
            Sign in to continue to ShortWave
          </p>
        </div>

        <form onSubmit={handleEmailSignIn} className="mt-8 flex flex-col gap-4">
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
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />
            </div>
            <Button type="submit" className="w-full">
                Sign in with Email
            </Button>
        </form>
        
        <div className="my-4 flex items-center">
          <Separator className="flex-1" />
          <span className="mx-4 text-xs text-muted-foreground">OR</span>
          <Separator className="flex-1" />
        </div>

        <div className="flex flex-col gap-2">
            <Button className="w-full" variant="outline" onClick={handleGoogleSignIn}>
                <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 23.4 172.9 61.9l-76.2 74.9C307.2 104 258.2 96 248 96c-106 0-192 86-192 192s86 192 192 192c9.2 0 17.2-1.3 25.3-2.6C302.3 430.8 351.5 381.7 353.4 320H248V256h239.8c.3 15.6.5 31.4.5 47.8z"></path></svg>
                Sign in with Google
            </Button>
            <Button variant="secondary" className="w-full" onClick={handleAnonymousSignIn}>
                Continue as Anonymous
            </Button>
        </div>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          Don't have an account?{' '}
          <Link href="/signup" className="font-semibold text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
