import { isFirebaseConfigured, db } from '../firebase/config';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  deleteDoc
} from 'firebase/firestore';
import { LostItem, FoundItem, MatchResult, Notification, ActivityLog, ChatSession, UserProfile } from '../types';
import { calculateMatchScore } from './ai';

// --- MOCK SEED DATA ---
const INITIAL_USERS: UserProfile[] = [
  {
    uid: 'user_alex',
    name: 'Alex Mercer',
    email: 'alex@campusfind.edu',
    role: 'student',
    department: 'Computer Science',
    studentId: 'CS-2026-9812',
    profilePicture: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200',
    createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
    settings: { darkMode: true, notificationsEnabled: true, emailNotifications: true }
  },
  {
    uid: 'user_evelyn',
    name: 'Dr. Evelyn Reed',
    email: 'evelyn@campusfind.edu',
    role: 'faculty',
    department: 'Physics & Astronomy',
    studentId: 'FAC-7412',
    profilePicture: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=200',
    createdAt: Date.now() - 60 * 24 * 60 * 60 * 1000,
    settings: { darkMode: false, notificationsEnabled: true, emailNotifications: false }
  },
  {
    uid: 'user_admin',
    name: 'Dean Sarah Jenkins',
    email: 'admin@campusfind.edu',
    role: 'admin',
    department: 'Office of Student Life',
    studentId: 'ADM-0001',
    profilePicture: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200',
    createdAt: Date.now() - 90 * 24 * 60 * 60 * 1000,
    settings: { darkMode: true, notificationsEnabled: true, emailNotifications: true }
  }
];

const INITIAL_LOST_ITEMS: LostItem[] = [
  {
    id: 'lost_1',
    name: 'Space Grey MacBook Pro',
    category: 'Laptop',
    color: 'Grey',
    brand: 'Apple',
    description: '14-inch MacBook Pro with a stickers of Github and React on the lid. Left in a study cubicle on the 3rd floor.',
    location: {
      campusLocation: 'Main Library',
      building: 'Main Library Block',
      floor: '3rd Floor',
      gps: { lat: 37.7749, lng: -122.4194 }
    },
    status: 'lost',
    qrCodeData: 'CAMPUSFIND_lost_1',
    imageUrls: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&q=80&w=400'],
    timestamp: Date.now() - 2 * 24 * 60 * 60 * 1000,
    userId: 'user_alex'
  },
  {
    id: 'lost_2',
    name: 'Brown Leather Wallet',
    category: 'Wallet',
    color: 'Brown',
    brand: 'Fossil',
    description: 'Contains student ID card, some cash, and bus pass. Lost near the food stalls.',
    location: {
      campusLocation: 'Student Union',
      building: 'Student Cafe Plaza',
      floor: '1st Floor',
      gps: { lat: 37.7752, lng: -122.4189 }
    },
    status: 'matched',
    qrCodeData: 'CAMPUSFIND_lost_2',
    imageUrls: ['https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&q=80&w=400'],
    timestamp: Date.now() - 4 * 24 * 60 * 60 * 1000,
    userId: 'user_alex'
  }
];

const INITIAL_FOUND_ITEMS: FoundItem[] = [
  {
    id: 'found_1',
    detectedName: 'Apple Laptop M3',
    category: 'Laptop',
    color: 'Grey',
    foundLocation: 'Library Room 308 Cubicles',
    gps: { lat: 37.7749, lng: -122.4194 },
    imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&q=80&w=400',
    notes: 'Found closed laptop on desk. Handed to librarian counter.',
    status: 'found',
    confidenceScore: 92,
    timestamp: Date.now() - 1 * 24 * 60 * 60 * 1000,
    userId: 'user_evelyn',
    ocrText: 'MACBOOK PRO M3 STICKERS DETECTED'
  },
  {
    id: 'found_2',
    detectedName: 'Leather Fossil Wallet',
    category: 'Wallet',
    color: 'Brown',
    foundLocation: 'Cafeteria table near exit',
    gps: { lat: 37.7752, lng: -122.4189 },
    imageUrl: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&q=80&w=400',
    notes: 'Found wallet lying on the floor. Kept with security office.',
    status: 'matched',
    confidenceScore: 95,
    timestamp: Date.now() - 3 * 24 * 60 * 60 * 1000,
    userId: 'user_evelyn',
    ocrText: 'STUDENT ID ALEX MERCER CS DEPT'
  }
];

const INITIAL_LOGS: ActivityLog[] = [
  {
    id: 'log_1',
    userId: 'user_alex',
    userName: 'Alex Mercer',
    role: 'student',
    action: 'Report Lost Item',
    details: 'Reported Space Grey MacBook Pro in Main Library',
    timestamp: Date.now() - 2 * 24 * 60 * 60 * 1000
  },
  {
    id: 'log_2',
    userId: 'user_evelyn',
    userName: 'Dr. Evelyn Reed',
    role: 'faculty',
    action: 'Report Found Item',
    details: 'Reported Apple Laptop M3 in Library Room 308',
    timestamp: Date.now() - 1 * 24 * 60 * 60 * 1000
  }
];

// Helper to initialize local storage mock DB
function getLocalData<T>(key: string, initial: T[]): T[] {
  if (typeof window === 'undefined') return initial;
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(initial));
    return initial;
  }
  return JSON.parse(data);
}

function setLocalData<T>(key: string, data: T[]): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(data));
  }
}

// Generate dynamic local matches from seeded lost & found
function generateInitialMatches(lostItems: LostItem[], foundItems: FoundItem[]): MatchResult[] {
  const matches: MatchResult[] = [];
  lostItems.forEach((lost) => {
    foundItems.forEach((found) => {
      const matchScoreData = calculateMatchScore(lost, found);
      if (matchScoreData.score >= 70) {
        matches.push({
          id: `match_${lost.id}_${found.id}`,
          ...matchScoreData,
          status: 'pending',
          createdAt: Math.max(lost.timestamp, found.timestamp) + 1000,
          updatedAt: Math.max(lost.timestamp, found.timestamp) + 1000
        } as MatchResult);
      }
    });
  });
  return matches;
}

// Global state variables for local fallback
let localUsers: UserProfile[] = [];
let localLostItems: LostItem[] = [];
let localFoundItems: FoundItem[] = [];
let localMatches: MatchResult[] = [];
let localNotifications: Notification[] = [];
let localLogs: ActivityLog[] = [];
let localChats: ChatSession[] = [];

if (typeof window !== 'undefined') {
  localUsers = getLocalData('campusfind_users', INITIAL_USERS);
  localLostItems = getLocalData('campusfind_lost_items', INITIAL_LOST_ITEMS);
  localFoundItems = getLocalData('campusfind_found_items', INITIAL_FOUND_ITEMS);
  localMatches = getLocalData('campusfind_matches', generateInitialMatches(localLostItems, localFoundItems));
  localLogs = getLocalData('campusfind_logs', INITIAL_LOGS);
  localNotifications = getLocalData('campusfind_notifications', [
    {
      id: 'notif_1',
      userId: 'user_alex',
      type: 'match_found',
      title: 'Strong Match Found!',
      message: 'Your Brown Leather Wallet has a 95% match with an item found in the Cafeteria.',
      read: false,
      createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
      itemId: 'lost_2',
      matchId: 'match_lost_2_found_2'
    }
  ]);
  localChats = getLocalData('campusfind_chats', [
    {
      id: 'chat_1',
      lostItemId: 'lost_2',
      foundItemId: 'found_2',
      participants: ['user_alex', 'user_evelyn'],
      messages: [
        {
          id: 'm1',
          senderId: 'user_evelyn',
          senderName: 'Dr. Evelyn Reed',
          text: 'Hi Alex, I found your Fossil wallet at the cafeteria. I submitted it to the security desk.',
          timestamp: Date.now() - 10 * 60 * 1000
        },
        {
          id: 'm2',
          senderId: 'user_alex',
          senderName: 'Alex Mercer',
          text: 'Thank you so much Dr. Evelyn! I will head over to the security office right away.',
          timestamp: Date.now() - 5 * 60 * 1000
        }
      ],
      createdAt: Date.now() - 12 * 60 * 1000,
      updatedAt: Date.now() - 5 * 60 * 1000
    }
  ]);
}

// --- DATABASE SERVICE INTERFACES ---

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (isFirebaseConfigured) {
    const docRef = doc(db, 'users', uid);
    const snap = await getDoc(docRef);
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } else {
    const user = localUsers.find((u) => u.uid === uid);
    return user || null;
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  if (isFirebaseConfigured) {
    await setDoc(doc(db, 'users', profile.uid), profile);
  } else {
    const idx = localUsers.findIndex((u) => u.uid === profile.uid);
    if (idx >= 0) localUsers[idx] = profile;
    else localUsers.push(profile);
    setLocalData('campusfind_users', localUsers);
  }
}

export async function getLostItems(filters?: { status?: string; userId?: string }): Promise<LostItem[]> {
  if (isFirebaseConfigured) {
    const constraints: any[] = [];
    if (filters?.status) constraints.push(where('status', '==', filters.status));
    if (filters?.userId) constraints.push(where('userId', '==', filters.userId));
    const q = query(collection(db, 'lost_items'), ...constraints, orderBy('timestamp', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LostItem);
  } else {
    let items = [...localLostItems];
    if (filters?.status) items = items.filter((i) => i.status === filters.status);
    if (filters?.userId) items = items.filter((i) => i.userId === filters.userId);
    return items.sort((a, b) => b.timestamp - a.timestamp);
  }
}

export async function getLostItemById(id: string): Promise<LostItem | null> {
  if (isFirebaseConfigured) {
    const snap = await getDoc(doc(db, 'lost_items', id));
    return snap.exists() ? (snap.data() as LostItem) : null;
  } else {
    return localLostItems.find((i) => i.id === id) || null;
  }
}

export async function saveLostItem(item: LostItem): Promise<void> {
  if (isFirebaseConfigured) {
    await setDoc(doc(db, 'lost_items', item.id), item);
  } else {
    localLostItems.push(item);
    setLocalData('campusfind_lost_items', localLostItems);
    
    // Log Activity
    await logActivity({
      id: `log_${Date.now()}`,
      userId: item.userId,
      userName: (localUsers.find(u => u.uid === item.userId)?.name) || 'Student',
      role: (localUsers.find(u => u.uid === item.userId)?.role) || 'student',
      action: 'Report Lost Item',
      details: `Reported lost ${item.name} at ${item.location.campusLocation}`,
      timestamp: Date.now()
    });

    // Run dynamic matching engine
    await runMatchingForLostItem(item);
  }
}

export async function getFoundItems(filters?: { status?: string; userId?: string }): Promise<FoundItem[]> {
  if (isFirebaseConfigured) {
    const constraints: any[] = [];
    if (filters?.status) constraints.push(where('status', '==', filters.status));
    if (filters?.userId) constraints.push(where('userId', '==', filters.userId));
    const q = query(collection(db, 'found_items'), ...constraints, orderBy('timestamp', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as FoundItem);
  } else {
    let items = [...localFoundItems];
    if (filters?.status) items = items.filter((i) => i.status === filters.status);
    if (filters?.userId) items = items.filter((i) => i.userId === filters.userId);
    return items.sort((a, b) => b.timestamp - a.timestamp);
  }
}

export async function getFoundItemById(id: string): Promise<FoundItem | null> {
  if (isFirebaseConfigured) {
    const snap = await getDoc(doc(db, 'found_items', id));
    return snap.exists() ? (snap.data() as FoundItem) : null;
  } else {
    return localFoundItems.find((i) => i.id === id) || null;
  }
}

export async function saveFoundItem(item: FoundItem): Promise<void> {
  if (isFirebaseConfigured) {
    await setDoc(doc(db, 'found_items', item.id), item);
  } else {
    localFoundItems.push(item);
    setLocalData('campusfind_found_items', localFoundItems);

    // Log Activity
    await logActivity({
      id: `log_${Date.now()}`,
      userId: item.userId,
      userName: (localUsers.find(u => u.uid === item.userId)?.name) || 'Faculty',
      role: (localUsers.find(u => u.uid === item.userId)?.role) || 'faculty',
      action: 'Report Found Item',
      details: `Reported found ${item.detectedName} at ${item.foundLocation}`,
      timestamp: Date.now()
    });

    // Run matching engine
    await runMatchingForFoundItem(item);
  }
}

export async function updateItemStatus(type: 'lost' | 'found', id: string, status: string): Promise<void> {
  if (isFirebaseConfigured) {
    const docRef = doc(db, type === 'lost' ? 'lost_items' : 'found_items', id);
    await updateDoc(docRef, { status });
  } else {
    if (type === 'lost') {
      const idx = localLostItems.findIndex((i) => i.id === id);
      if (idx >= 0) localLostItems[idx].status = status as any;
      setLocalData('campusfind_lost_items', localLostItems);
    } else {
      const idx = localFoundItems.findIndex((i) => i.id === id);
      if (idx >= 0) localFoundItems[idx].status = status as any;
      setLocalData('campusfind_found_items', localFoundItems);
    }
  }
}

export async function getMatches(filters?: { status?: string }): Promise<MatchResult[]> {
  if (isFirebaseConfigured) {
    const constraints: any[] = [];
    if (filters?.status) constraints.push(where('status', '==', filters.status));
    const q = query(collection(db, 'matches'), ...constraints, orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as MatchResult);
  } else {
    let matches = [...localMatches];
    if (filters?.status) matches = matches.filter((m) => m.status === filters.status);
    return matches.sort((a, b) => b.updatedAt - a.updatedAt);
  }
}

export async function getMatchById(id: string): Promise<MatchResult | null> {
  if (isFirebaseConfigured) {
    const snap = await getDoc(doc(db, 'matches', id));
    return snap.exists() ? (snap.data() as MatchResult) : null;
  } else {
    return localMatches.find((m) => m.id === id) || null;
  }
}

export async function updateMatchStatus(matchId: string, status: 'pending' | 'verified' | 'rejected'): Promise<void> {
  if (isFirebaseConfigured) {
    await updateDoc(doc(db, 'matches', matchId), { status, updatedAt: Date.now() });
  } else {
    const idx = localMatches.findIndex((m) => m.id === matchId);
    if (idx >= 0) {
      localMatches[idx].status = status;
      localMatches[idx].updatedAt = Date.now();
      setLocalData('campusfind_matches', localMatches);

      // Trigger automatic status synchronization on items if verified
      if (status === 'verified') {
        const match = localMatches[idx];
        await updateItemStatus('lost', match.lostItemId, 'returned');
        await updateItemStatus('found', match.foundItemId, 'returned');

        // Notify owners
        const lostItem = localLostItems.find(i => i.id === match.lostItemId);
        const foundItem = localFoundItems.find(i => i.id === match.foundItemId);
        if (lostItem) {
          await createNotification({
            id: `notif_${Date.now()}`,
            userId: lostItem.userId,
            type: 'item_returned',
            title: 'Item Recovered & Returned!',
            message: `Your ${lostItem.name} has been verified and marked as returned!`,
            read: false,
            createdAt: Date.now(),
            itemId: lostItem.id,
            matchId
          });
        }
      }
    }
  }
}

export async function getNotifications(userId: string): Promise<Notification[]> {
  if (isFirebaseConfigured) {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Notification);
  } else {
    return localNotifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt);
  }
}

export async function createNotification(notification: Notification): Promise<void> {
  if (isFirebaseConfigured) {
    await setDoc(doc(db, 'notifications', notification.id), notification);
  } else {
    localNotifications.unshift(notification);
    setLocalData('campusfind_notifications', localNotifications);
  }
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (isFirebaseConfigured) {
    const q = query(collection(db, 'notifications'), where('userId', '==', userId), where('read', '==', false));
    const snap = await getDocs(q);
    const promises = snap.docs.map((d) => updateDoc(d.ref, { read: true }));
    await Promise.all(promises);
  } else {
    localNotifications.forEach((n) => {
      if (n.userId === userId) n.read = true;
    });
    setLocalData('campusfind_notifications', localNotifications);
  }
}

export async function deleteNotification(id: string): Promise<void> {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, 'notifications', id));
  } else {
    localNotifications = localNotifications.filter((n) => n.id !== id);
    setLocalData('campusfind_notifications', localNotifications);
  }
}

export async function getLogs(): Promise<ActivityLog[]> {
  if (isFirebaseConfigured) {
    const q = query(collection(db, 'activity_logs'), orderBy('timestamp', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ActivityLog);
  } else {
    return [...localLogs].sort((a, b) => b.timestamp - a.timestamp);
  }
}

export async function logActivity(log: ActivityLog): Promise<void> {
  if (isFirebaseConfigured) {
    await setDoc(doc(db, 'activity_logs', log.id), log);
  } else {
    localLogs.unshift(log);
    setLocalData('campusfind_logs', localLogs);
  }
}

export async function getChats(userId: string): Promise<ChatSession[]> {
  if (isFirebaseConfigured) {
    const q = query(collection(db, 'chats'), where('participants', 'array-contains', userId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ChatSession);
  } else {
    return localChats.filter((c) => c.participants.includes(userId));
  }
}

export async function saveChatSession(chat: ChatSession): Promise<void> {
  if (isFirebaseConfigured) {
    await setDoc(doc(db, 'chats', chat.id), chat);
  } else {
    const idx = localChats.findIndex((c) => c.id === chat.id);
    if (idx >= 0) {
      localChats[idx] = chat;
    } else {
      localChats.push(chat);
    }
    setLocalData('campusfind_chats', localChats);
  }
}

// Moderation methods (Admin control)
export async function getAllUsers(): Promise<UserProfile[]> {
  if (isFirebaseConfigured) {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } else {
    return localUsers;
  }
}

export async function suspendUser(uid: string): Promise<void> {
  // Flag user settings or delete
  if (isFirebaseConfigured) {
    await updateDoc(doc(db, 'users', uid), { 'settings.notificationsEnabled': false });
  } else {
    const idx = localUsers.findIndex(u => u.uid === uid);
    if (idx >= 0) {
      localUsers[idx].name = `[Suspended] ${localUsers[idx].name}`;
      setLocalData('campusfind_users', localUsers);
      
      await logActivity({
        id: `log_${Date.now()}`,
        userId: 'user_admin',
        userName: 'Dean Sarah Jenkins',
        role: 'admin',
        action: 'Suspend User',
        details: `Suspended user account with UID ${uid}`,
        timestamp: Date.now()
      });
    }
  }
}

export async function deleteUser(uid: string): Promise<void> {
  if (isFirebaseConfigured) {
    await deleteDoc(doc(db, 'users', uid));
  } else {
    localUsers = localUsers.filter(u => u.uid !== uid);
    setLocalData('campusfind_users', localUsers);

    await logActivity({
      id: `log_${Date.now()}`,
      userId: 'user_admin',
      userName: 'Dean Sarah Jenkins',
      role: 'admin',
      action: 'Delete User',
      details: `Permanently deleted user account with UID ${uid}`,
      timestamp: Date.now()
    });
  }
}

// --- DYNAMIC AI MATCH GENERATOR FOR LOCAL DB ---

async function runMatchingForLostItem(lost: LostItem) {
  localFoundItems.forEach(async (found) => {
    if (found.status === 'returned') return;
    const matchDetails = calculateMatchScore(lost, found);
    if (matchDetails.score >= 70) { // Possible or strong match threshold
      const matchId = `match_${lost.id}_${found.id}`;
      const matchResult: MatchResult = {
        id: matchId,
        ...matchDetails,
        status: 'pending',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      localMatches.unshift(matchResult);
      setLocalData('campusfind_matches', localMatches);

      // Trigger automatic item statuses
      lost.status = 'matched';
      found.status = 'matched';
      setLocalData('campusfind_lost_items', localLostItems);
      setLocalData('campusfind_found_items', localFoundItems);

      // Create Notification
      const matchType = matchDetails.score >= 85 ? 'Strong Match Found (AI)' : 'Possible Match Found (AI)';
      await createNotification({
        id: `notif_${Date.now()}_${lost.userId}`,
        userId: lost.userId,
        type: 'match_found',
        title: 'New Item Match!',
        message: `Your lost ${lost.name} has a ${matchDetails.score}% similarity score with a found ${found.detectedName}.`,
        read: false,
        createdAt: Date.now(),
        itemId: lost.id,
        matchId
      });
    }
  });
}

async function runMatchingForFoundItem(found: FoundItem) {
  localLostItems.forEach(async (lost) => {
    if (lost.status === 'returned') return;
    const matchDetails = calculateMatchScore(lost, found);
    if (matchDetails.score >= 70) {
      const matchId = `match_${lost.id}_${found.id}`;
      const matchResult: MatchResult = {
        id: matchId,
        ...matchDetails,
        status: 'pending',
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      localMatches.unshift(matchResult);
      setLocalData('campusfind_matches', localMatches);

      // Trigger automatic item statuses
      lost.status = 'matched';
      found.status = 'matched';
      setLocalData('campusfind_lost_items', localLostItems);
      setLocalData('campusfind_found_items', localFoundItems);

      // Create Notification
      await createNotification({
        id: `notif_${Date.now()}_${lost.userId}`,
        userId: lost.userId,
        type: 'match_found',
        title: 'AI Smart Match detected!',
        message: `Your lost ${lost.name} was matches with a found ${found.detectedName} with ${matchDetails.score}% confidence.`,
        read: false,
        createdAt: Date.now(),
        itemId: lost.id,
        matchId
      });
    }
  });
}
