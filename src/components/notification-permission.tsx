'use client';

import { useEffect } from 'react';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { useToast } from '@/hooks/use-toast';
import { useFirebaseApp, useUser, useFirestore } from '@/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export function NotificationPermission() {
  const firebaseApp = useFirebaseApp();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && firebaseApp) {
      const messaging = getMessaging(firebaseApp);

      onMessage(messaging, (payload) => {
        console.log('Message received. ', payload);
        toast({
          title: payload.notification?.title,
          description: payload.notification?.body,
        });
      });

      const requestPermissionAndSaveToken = async () => {
        if (!user || !firestore) return;

        try {
          const permission = await Notification.requestPermission();
          if (permission === 'granted') {
            console.log('Notification permission granted.');
            const currentToken = await getToken(messaging, {
              vapidKey: 'BILe4Tm_R4vTCF4VY_yoFTy1p4l1wk8yJ-gnrGCH6kc8Hoqch35kc4n6rvHAyRith96bXii5Kul-oheheaB5HT8', // Replace with your VAPID key
            });

            if (currentToken) {
              console.log('FCM Token:', currentToken);
              const tokenRef = doc(firestore, `users/${user.uid}/fcmTokens`, currentToken);
              await setDoc(tokenRef, {
                token: currentToken,
                createdAt: serverTimestamp(),
              });
            } else {
              console.log('No registration token available. Request permission to generate one.');
            }
          } else {
            console.log('Unable to get permission to notify.');
          }
        } catch (err) {
          console.error('An error occurred while retrieving token. ', err);
        }
      };
      
      requestPermissionAndSaveToken();

    }
  }, [firebaseApp, user, firestore, toast]);

  return null;
}
