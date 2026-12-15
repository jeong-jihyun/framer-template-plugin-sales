"use client";
import { createBrowserClient } from "@supabase/ssr";
import { SB_KEY, SB_URL } from "./env";
export const supabaseBrowser = () => createBrowserClient(SB_URL, SB_KEY);
