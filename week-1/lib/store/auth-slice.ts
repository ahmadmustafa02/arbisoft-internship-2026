import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthUser } from '@/types/auth';

export const AUTH_SESSION_KEY = 'arbisoft.auth';

export interface AuthCredentials {
  token: string;
  user: AuthUser;
}

export interface AuthState {
  token: string | null;
  user: AuthUser | null;
  /** False until client has tried to read sessionStorage (avoids guard flash). */
  hydrated: boolean;
}

const initialState: AuthState = {
  token: null,
  user: null,
  hydrated: false,
};

export function loadAuthFromSession(): AuthCredentials | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = sessionStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as AuthCredentials;
    if (
      typeof parsed?.token !== 'string' ||
      typeof parsed?.user?.email !== 'string'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveAuthToSession(credentials: AuthCredentials): void {
  if (typeof window === 'undefined') {
    return;
  }
  sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(credentials));
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') {
    return;
  }
  sessionStorage.removeItem(AUTH_SESSION_KEY);
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<AuthCredentials>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
    },
    clearCredentials(state) {
      state.token = null;
      state.user = null;
    },
    setHydrated(state, action: PayloadAction<boolean>) {
      state.hydrated = action.payload;
    },
  },
});

export const { setCredentials, clearCredentials, setHydrated } =
  authSlice.actions;
export const authReducer = authSlice.reducer;

export function selectAuthToken(state: {
  auth: { token: string | null };
}): string | null {
  return state.auth.token;
}

export function selectAuthUser(state: { auth: AuthState }): AuthUser | null {
  return state.auth.user;
}

export function selectAuthHydrated(state: { auth: AuthState }): boolean {
  return state.auth.hydrated;
}
