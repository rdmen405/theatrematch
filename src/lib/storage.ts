import { User, ActorProfile, Notification } from '@/types';

const USERS_KEY = 'theater_app_users';
const CURRENT_USER_KEY = 'theater_app_current_user';
const PROFILES_KEY = 'theater_app_profiles';
const NOTIFICATIONS_KEY = 'theater_app_notifications';

export function getUsers(): User[] {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveUsers(users: User[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function getCurrentUser(): User | null {
  const data = localStorage.getItem(CURRENT_USER_KEY);
  return data ? JSON.parse(data) : null;
}

export function setCurrentUser(user: User | null): void {
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

export function getProfiles(): ActorProfile[] {
  const data = localStorage.getItem(PROFILES_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveProfile(profile: ActorProfile): void {
  const profiles = getProfiles();
  const index = profiles.findIndex((p) => p.userId === profile.userId);
  if (index >= 0) {
    profiles[index] = profile;
  } else {
    profiles.push(profile);
  }
  localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
}

export function getProfileByUserId(userId: string): ActorProfile | null {
  const profiles = getProfiles();
  return profiles.find((p) => p.userId === userId) || null;
}

export function getNotifications(): Notification[] {
  const data = localStorage.getItem(NOTIFICATIONS_KEY);
  return data ? JSON.parse(data) : [];
}

export function saveNotification(notification: Notification): void {
  const notifications = getNotifications();
  notifications.push(notification);
  localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
}

export function getNotificationsByUserId(userId: string): Notification[] {
  return getNotifications()
    .filter((n) => n.userId === userId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function generateId(): string {
  return 'id-' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}
