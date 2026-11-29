import { SariSariDB } from './db';
import { ConnectionState } from '../hooks/useConnectionStatus';
import { getUserProfile, fetchAllUserProfiles } from '../firebase';

export async function findUserByCredentials(db: SariSariDB, usernameOrEmail: string, password: string, connection: ConnectionState) {
   const isEmail = /@/.test(usernameOrEmail);

   if (connection === 'live') {
      try {
         // Prefer Firebase RTDB when live
         if (isEmail) {
            const profile = await getUserProfile(usernameOrEmail);
            if (profile && (!password || profile.password === password)) return profile;
         } else {
            const all = await fetchAllUserProfiles();
            const match = all.find((p: any) => (p.username || '').toLowerCase() === usernameOrEmail.toLowerCase());
            if (match && (!password || match.password === password)) return match;
         }
      } catch (e) {
         // Fall through to Dexie
         console.warn('[login] Firebase lookup failed, falling back:', e);
      }
   }

   // Offline or fallback: Dexie
   if (isEmail) {
      const local = await db.users.where('email').equalsIgnoreCase(usernameOrEmail).first();
      if (local && (!password || local.password === password)) return local;
   } else {
      const local = await db.users.where('username').equalsIgnoreCase(usernameOrEmail).first();
      if (local && (!password || local.password === password)) return local;
   }
   return null;
}
