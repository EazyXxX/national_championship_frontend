import { apiFetch } from "@/shared/api/http";
import { endpoints } from "@/shared/api/endpoints";
import type { UserProfile } from "../model/types";

export type { UserProfile };

export type SignUpInput = {
  email: string;
  password: string;
  lastName: string;
  firstName: string;
  middleName: string;
  /**
   * Согласие на обработку персональных данных (152-ФЗ).
   * Отправляется на бэкенд для фиксации даты согласия; пока эндпоинт не
   * дополнен — бэкенд игнорирует лишнее поле.
   */
  acceptedPolicy?: boolean;
  policyVersion?: string;
};

export async function signIn(email: string, password: string): Promise<string> {
  const res = await apiFetch<{ accessToken: string }>(endpoints.auth.signIn, {
    method: "POST",
    auth: false,
    body: { email: email.trim().toLowerCase(), password },
  });
  return res.accessToken;
}

export async function signUp(input: SignUpInput): Promise<{ email: string }> {
  return apiFetch<{ email: string }>(endpoints.auth.signUp, {
    method: "POST",
    auth: false,
    body: {
      email: input.email.trim().toLowerCase(),
      password: input.password,
      lastName: input.lastName.trim(),
      firstName: input.firstName.trim(),
      middleName: input.middleName.trim(),
      acceptedPolicy: input.acceptedPolicy ?? true,
      policyVersion: input.policyVersion,
    },
  });
}

export async function verifyEmail(token: string): Promise<string> {
  const res = await apiFetch<{ accessToken: string }>(
    endpoints.auth.verifyEmail,
    {
      method: "POST",
      auth: false,
      body: { token },
    },
  );
  return res.accessToken;
}

export async function resendVerification(email: string): Promise<void> {
  await apiFetch<{ ok: true }>(endpoints.auth.resendVerification, {
    method: "POST",
    auth: false,
    body: { email: email.trim() },
  });
}

export async function getMe(): Promise<UserProfile> {
  return apiFetch<UserProfile>(endpoints.auth.me);
}
