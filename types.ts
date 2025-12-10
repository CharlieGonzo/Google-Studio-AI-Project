import { User } from 'firebase/auth';
import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  createdAt: Timestamp;
}

export interface InteractionMetadata {
  sessionId: string;
  title?: string;
  model?: string;
}

// Represents a document in the 'sessions' collection
export interface Interaction {
  id?: string;
  userId: string;
  prompt: string;
  response: string;
  createdAt: Timestamp;
  metadata: InteractionMetadata;
}

export interface AppState {
  user: User | null;
  loading: boolean;
}