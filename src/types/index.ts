export type UserRole = 'student' | 'faculty' | 'admin';

export interface UserSettings {
  darkMode: boolean;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  studentId?: string;
  profilePicture?: string;
  createdAt: number;
  settings: UserSettings;
}

export interface GPSCoordinates {
  lat: number;
  lng: number;
}

export interface ItemLocation {
  campusLocation: string;
  building: string;
  floor: string;
  gps?: GPSCoordinates;
}

export type LostItemStatus = 'lost' | 'matched' | 'returned';

export interface LostItem {
  id: string;
  name: string;
  category: string;
  color: string;
  brand?: string;
  description: string;
  location: ItemLocation;
  status: LostItemStatus;
  qrCodeData: string; // Dynamic QR content string
  imageUrls: string[];
  timestamp: number;
  userId: string; // Reporter user ID
  metadata?: Record<string, any>;
  verifiedBy?: string;
  returnedAt?: number;
}

export type FoundItemStatus = 'found' | 'matched' | 'returned';

export interface FoundItem {
  id: string;
  detectedName: string;
  category: string;
  color: string;
  foundLocation: string;
  gps?: GPSCoordinates;
  imageUrl: string;
  notes: string;
  status: FoundItemStatus;
  confidenceScore: number;
  timestamp: number;
  userId: string; // Reporter user ID
  ocrText?: string;
  metadata?: Record<string, any>;
  verifiedBy?: string;
  returnedAt?: number;
}

export type MatchStatus = 'pending' | 'verified' | 'rejected';

export interface MatchResult {
  id: string;
  lostItemId: string;
  foundItemId: string;
  score: number; // 0 to 100
  breakdown: {
    nameMatch: number;      // max 25
    categoryMatch: number;  // max 15
    colorMatch: number;     // max 10
    locationMatch: number;  // max 15
    ocrMatch: number;       // max 10
    imageMatch: number;     // max 25
  };
  status: MatchStatus;
  createdAt: number;
  updatedAt: number;
}

export type NotificationType = 'match_found' | 'item_returned' | 'status_changed' | 'admin_announcement';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: number;
  itemId?: string;
  matchId?: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;
  details: string;
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export interface ChatSession {
  id: string;
  lostItemId: string;
  foundItemId: string;
  participants: string[]; // [ownerUid, finderUid]
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface VerificationDetails {
  method: 'qr' | 'security_question' | 'description' | 'admin_manual';
  securityQuestionAnswer?: string;
  descriptionMatchNotes?: string;
  verifiedByUserId: string;
}
