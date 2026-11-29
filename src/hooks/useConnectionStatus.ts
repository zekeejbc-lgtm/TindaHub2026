import { useState, useEffect, useRef } from 'react';
import { subscribeToUserProfiles, firebaseReady } from '../firebase';

export type ConnectionState = 'live' | 'offline' | 'unknown';

export function useConnectionStatus() {
   const [status, setStatus] = useState<ConnectionState>('unknown');
   const unsubscribeRef = useRef<(() => void) | null>(null);

   useEffect(() => {
      try {
         const unsub = subscribeToUserProfiles((profiles) => {
            if (profiles && profiles.length >= 0) {
               // If we received any array (including empty) via RTDB listener, consider live
               setStatus('live');
            } else {
               setStatus('offline');
            }
         });
         unsubscribeRef.current = unsub;
         // Fallback if RTDB not ready
         if (!firebaseReady) setStatus('offline');
      } catch {
         setStatus('offline');
      }
      return () => {
         if (unsubscribeRef.current) unsubscribeRef.current();
      };
   }, []);

   // Detect absolute offline via browser
   useEffect(() => {
      const onOnline = () => setStatus(firebaseReady ? 'live' : 'offline');
      const onOffline = () => setStatus('offline');
      window.addEventListener('online', onOnline);
      window.addEventListener('offline', onOffline);
      return () => {
         window.removeEventListener('online', onOnline);
         window.removeEventListener('offline', onOffline);
      };
   }, []);

   return status;
}
