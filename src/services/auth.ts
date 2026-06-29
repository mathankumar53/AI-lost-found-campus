import { isFirebaseConfigured, auth } from '../firebase/config';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail as fbSendResetEmail
} from 'firebase/auth';
import { UserProfile, UserRole } from '../types';
import { getUserProfile, saveUserProfile } from './db';

const SESSION_KEY = 'campusfind_current_uid';

// --- AUTH LISTENER SYSTEM ---
let authStateListener: ((user: UserProfile | null) => void) | null = null;
let currentUser: UserProfile | null = null;

// Initial loading of active session
if (typeof window !== 'undefined') {
  const savedUid = localStorage.getItem(SESSION_KEY);
  if (savedUid) {
    getUserProfile(savedUid).then((profile) => {
      if (profile) {
        currentUser = profile;
        if (authStateListener) authStateListener(currentUser);
      }
    });
  }
}

export function subscribeToAuth(callback: (user: UserProfile | null) => void): () => void {
  authStateListener = callback;
  // Trigger immediate current state
  callback(currentUser);

  if (isFirebaseConfigured && auth) {
    const unsub = auth.onAuthStateChanged(async (fbUser: any) => {
      if (fbUser) {
        const profile = await getUserProfile(fbUser.uid);
        if (profile) {
          currentUser = profile;
          localStorage.setItem(SESSION_KEY, fbUser.uid);
          callback(currentUser);
        }
      } else {
        currentUser = null;
        localStorage.removeItem(SESSION_KEY);
        callback(null);
      }
    });
    return unsub;
  }

  // Local unsub
  return () => {
    authStateListener = null;
  };
}

export function getCurrentUser(): UserProfile | null {
  return currentUser;
}

export async function signIn(email: string, password: string): Promise<UserProfile> {
  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const profile = await getUserProfile(cred.user.uid);
    if (!profile) {
      throw new Error('User profile record not found in database.');
    }
    currentUser = profile;
    localStorage.setItem(SESSION_KEY, cred.user.uid);
    if (authStateListener) authStateListener(currentUser);
    return profile;
  } else {
    // Local Simulation
    const rawUsers = localStorage.getItem('campusfind_users');
    let usersList: UserProfile[] = [];
    if (rawUsers) {
      usersList = JSON.parse(rawUsers);
    }
    
    // Check if user exists
    let user = usersList.find((u) => u.email === email.toLowerCase());
    
    // For local ease of testing: if any user attempts login with any email, 
    // and they aren't seeded, we create a student profile for them automatically!
    if (!user) {
      const name = email.split('@')[0].replace(/[0-9.]/g, ' ');
      const capitalize = name.charAt(0).toUpperCase() + name.slice(1);
      
      user = {
        uid: `user_${Date.now()}`,
        name: capitalize || 'Guest User',
        email: email.toLowerCase(),
        role: email.toLowerCase().includes('admin') ? 'admin' : email.toLowerCase().includes('faculty') ? 'faculty' : 'student',
        department: 'General Studies',
        studentId: `ST-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: Date.now(),
        settings: { darkMode: true, notificationsEnabled: true, emailNotifications: true }
      };
      
      usersList.push(user);
      localStorage.setItem('campusfind_users', JSON.stringify(usersList));
    }

    currentUser = user;
    localStorage.setItem(SESSION_KEY, user.uid);
    if (authStateListener) authStateListener(currentUser);
    return user;
  }
}

export async function signUp(
  email: string,
  password: string,
  name: string,
  role: UserRole,
  department: string,
  studentId: string
): Promise<UserProfile> {
  if (isFirebaseConfigured && auth) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const profile: UserProfile = {
      uid: cred.user.uid,
      name,
      email: email.toLowerCase(),
      role,
      department,
      studentId,
      createdAt: Date.now(),
      settings: { darkMode: true, notificationsEnabled: true, emailNotifications: true }
    };
    await saveUserProfile(profile);
    currentUser = profile;
    localStorage.setItem(SESSION_KEY, cred.user.uid);
    if (authStateListener) authStateListener(currentUser);
    return profile;
  } else {
    // Local Simulation
    const rawUsers = localStorage.getItem('campusfind_users');
    let usersList: UserProfile[] = [];
    if (rawUsers) {
      usersList = JSON.parse(rawUsers);
    }

    const exists = usersList.some((u) => u.email === email.toLowerCase());
    if (exists) {
      throw new Error('Email address already registered.');
    }

    const profile: UserProfile = {
      uid: `user_${Date.now()}`,
      name,
      email: email.toLowerCase(),
      role,
      department,
      studentId,
      createdAt: Date.now(),
      settings: { darkMode: true, notificationsEnabled: true, emailNotifications: true }
    };

    usersList.push(profile);
    localStorage.setItem('campusfind_users', JSON.stringify(usersList));
    
    currentUser = profile;
    localStorage.setItem(SESSION_KEY, profile.uid);
    if (authStateListener) authStateListener(currentUser);
    return profile;
  }
}

export async function signOut(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await fbSignOut(auth);
  }
  currentUser = null;
  localStorage.removeItem(SESSION_KEY);
  if (authStateListener) authStateListener(null);
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await fbSendResetEmail(auth, email);
  } else {
    // Local Simulation
    const rawUsers = localStorage.getItem('campusfind_users');
    let usersList: UserProfile[] = [];
    if (rawUsers) {
      usersList = JSON.parse(rawUsers);
    }
    const exists = usersList.some((u) => u.email === email.toLowerCase());
    if (!exists) {
      throw new Error('Email address not registered.');
    }
    // Simulate email success
    console.log(`Password reset link sent to ${email}`);
  }
}
