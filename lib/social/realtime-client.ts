'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { tokenStorage } from '@/lib/auth';

let realtimeClient: SupabaseClient | null = null;

function getSupabaseUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_URL;
}

function getSupabaseAnonKey(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

export function getSocialRealtimeClient(): SupabaseClient | null {
  if (typeof window === 'undefined') return null;
  if (realtimeClient) return realtimeClient;

  const supabaseUrl = getSupabaseUrl();
  const supabaseAnonKey = getSupabaseAnonKey();
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  realtimeClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return realtimeClient;
}

export function syncRealtimeAuth(client: SupabaseClient | null) {
  if (!client) return;
  const accessToken = tokenStorage.getAccessToken();
  if (!accessToken) return;
  client.realtime.setAuth(accessToken);
}

