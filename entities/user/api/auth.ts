import { apiFetch } from "@/shared/api/http";
import type { UserProfile } from "../model/types";

export type { UserProfile };

export type SignUpInput = {
  email: string;
  password: string;
  lastName: string;
  firstName: string;
  middleName: string;
};

export async function signIn(email: string, password: string): Promise<string> {
  const res = await apiFetch<{ accessToken: string }>("/auth/sign-in", {
    method: "POST",
    auth: false,
    body: { email, password },
  });
  return res.accessToken;
}

export async function signUp(input: SignUpInput): Promise<string> {
  const res = await apiFetch<{ accessToken: string }>("/auth/sign-up", {
    method: "POST",
    auth: false,
    body: {
      email: input.email.trim(),
      password: input.password,
      lastName: input.lastName.trim(),
      firstName: input.firstName.trim(),
      middleName: input.middleName.trim(),
    },
  });
  return res.accessToken;
}

export async function getMe(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/auth/me");
}
