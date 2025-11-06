'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';

// Export hooks and providers
export * from './provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';

// A custom hook for memoizing firestore queries.
import { useMemo } from 'react';
export function useMemoFirebase<T>(factory: () => T, deps: React.DependencyList): T {
    // `as any` is a workaround for a limitation in React's type definitions.
    const instance = useMemo(factory, deps);
    if(instance && typeof instance === 'object') {
        // Here we're "tagging" the object with a property that the useDoc/useCollection hooks can check for
        // to make sure that the object was created with this hook.  This is a bit of a hack, but it's
        // a reliable way to enforce the use of this hook.
        (instance as any).__memo = true;
    }
    return instance as T;
}


// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase(): { firebaseApp: FirebaseApp, auth: Auth, firestore: Firestore | null, storage: FirebaseStorage } {
  if (!getApps().length) {
    let firebaseApp;
    try {
      firebaseApp = initializeApp();
    } catch (e) {
      if (process.env.NODE_ENV === "production") {
        console.warn('Automatic initialization failed. Falling back to firebase config object.', e);
      }
      firebaseApp = initializeApp(firebaseConfig);
    }
    return getSdks(firebaseApp);
  }
  return getSdks(getApp());
}

export function getSdks(firebaseApp: FirebaseApp) {
  try {
    return {
      firebaseApp,
      auth: getAuth(firebaseApp),
      firestore: getFirestore(firebaseApp),
      storage: getStorage(firebaseApp)
    };
  } catch (e) {
     return {
      firebaseApp,
      auth: getAuth(firebaseApp),
      firestore: null,
      storage: getStorage(firebaseApp)
    };
  }
}
