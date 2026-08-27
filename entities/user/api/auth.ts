import { apiFetch } from "@/shared/api/http";
import type { UserProfile } from "../model/types";

export type { UserProfile };

export async function signIn(email: string, password: string): Promise<string> {
  const res = await apiFetch<{ accessToken: string }>("/auth/sign-in", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
  return res.accessToken;
}

export async function signUp(
  email: string,
  password: string,
  name: string,
): Promise<string> {
  const res = await apiFetch<{ accessToken: string }>("/auth/sign-up", {
    method: "POST",
    auth: false,
    body: { email, password, name },
  });
  return res.accessToken;
}

export async function getMe(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/auth/me");
}
