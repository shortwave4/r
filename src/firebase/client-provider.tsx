'use client';

import React from 'react';
import { initializeFirebase } from '@/firebase';
import { FirebaseProvider } from '@/firebase/provider';

// This provider is a client component that ensures Firebase is initialized only once.
export function FirebaseClientProvider({ children }: { children: React.ReactNode }) {
    const { firebaseApp, auth, firestore } = initializeFirebase();

    if (!firebaseApp || !auth || !firestore) {
        // You can return a loading state or null here if needed
        return <div>Loading Firebase...</div>;
    }

    return (
        <FirebaseProvider firebaseApp={firebaseApp} auth={auth} firestore={firestore}>
            {children}
        </FirebaseProvider>
    );
}
