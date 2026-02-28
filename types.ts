
export interface Candle {
  datetime: string;
  open: number;
  high: number;
  low: number;
  close: number;
  psar?: number;
  ema20?: number;
  rsi14?: number;
}

export type SignalType = 'CALL' | 'PUT' | null;

export interface Reactions {
  thumbsUp: number;
  fire: number;
  rocket: number;
  money: number;
}

export interface MediaContent {
  type: 'video' | 'image' | 'text';
  url?: string;
  content?: string;
  timestamp: number;
}

export interface EduContent {
  id: string;
  title: string;
  type: 'video' | 'article';
  url?: string;
  description?: string;
  timestamp: number;
}

export interface AuditLog {
  id: string;
  adminId: string;
  admin: string;
  action: string;
  target?: string;
  details?: string;
  timestamp: number;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  target: 'all' | 'approved' | 'pending';
  timestamp: number;
}

export type SignalStatus = 'active' | 'win' | 'loss' | 'recovery';

export interface Signal {
  id: string;
  pair: string;
  type: SignalType;
  entryTime: string;
  expiryTime: string;
  martingale1: string;
  martingale2: string;
  date: string; // YYYY-MM-DD
  status: SignalStatus;
  timestamp: number; // For sorting
  resultImage?: string; // Base64 string for screenshot
  reactions: Reactions;
}

export interface DailyStats {
  total: number;
  wins: number;
  losses: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  photo?: string;
  uid?: string;
  isApproved: boolean;
  isAdmin: boolean;
  isBlocked: boolean;
}

export interface UnlockRequest {
  userId: string;
  email: string;
  uid: string;
  timestamp: string;
  status: 'pending' | 'approved' | 'blocked';
}

export const PAIRS = [
  "EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "USD/CAD", 
  "EUR/JPY", "GBP/JPY", "AUD/JPY", "NZD/USD", "USD/CHF",
  "EUR/GBP", "EUR/AUD", "GBP/AUD", "AUD/CAD", "CAD/JPY",
  "EUR/USD (OTC)", "GBP/USD (OTC)", "USD/JPY (OTC)", 
  "AUD/USD (OTC)", "NZD/USD (OTC)", "USD/BRL (OTC)",
  "BTC/USD", "ETH/USD"
];

export const REGISTRATION_LINK = "https://broker-qx.pro/sign-up/?lid=2016075";
export const BROKER_LINK = "https://broker-qx.pro/sign-up/fast/?lid=1714793";

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: number;
  isAdmin?: boolean;
}

export interface Broadcast {
  id: string;
  text: string;
  type: 'info' | 'warning' | 'success';
  timestamp: number;
}
