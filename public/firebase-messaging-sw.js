// This file should be in the public folder

// Scripts for firebase and firebase messaging
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

// Initialize the Firebase app in the service worker
// Be sure to replace the config values with your own
const firebaseConfig = {
  apiKey: "AIzaSyALeN2g1VdclvmNhrQEZcnfrvHG4Zhrzmg",
  authDomain: "studio-3933233513-c80cd.firebaseapp.com",
  projectId: "studio-3933233513-c80cd",
  storageBucket: "studio-3933233513-c80cd.appspot.com",
  messagingSenderId: "366329561407",
  appId: "1:366329561407:web:6aad70577370167290138a"
};


firebase.initializeApp(firebaseConfig);

// Retrieve an instance of Firebase Messaging so that it can handle background messages.
const messaging = firebase.messaging();

messaging.onBackgroundMessage(function(payload) {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  // Customize notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/firebase-logo.png' // you might want to change this
  };

  self.registration.showNotification(notificationTitle,
    notificationOptions);
});
