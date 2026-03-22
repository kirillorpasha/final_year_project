/**
 * authService — real authentication service.
 *
 * API contracts:
 *   POST /api/auth/login    → { success, data: { user, token } }
 *   POST /api/auth/register → { success, data: { user, token } }
 *   GET  /api/auth/me       → { success, data: user }
 */

import { http } from "@/lib/http";
import type { LoginCredentials, RegisterCredentials, User } from "@/types";

const TOKEN_KEY = "fin_advisor_token";

export const authService = {
  /** POST /api/auth/login */
  async login(creds: LoginCredentials): Promise<{ user: User; token: string }> {
    return http.post<{ user: User; token: string }>("/auth/login", {
      email: creds.email,
      password: creds.password,
    });
  },

  /** POST /api/auth/register */
  async register(
    creds: RegisterCredentials,
  ): Promise<{ user: User; token: string }> {
    if (creds.password !== creds.confirmPassword) {
      throw new Error("Passwords do not match.");
    }
    return http.post<{ user: User; token: string }>("/auth/register", {
      fullName: creds.fullName,
      email: creds.email,
      password: creds.password,
    });
  },

  /** GET /api/auth/me — fetch current user from the server */
  async getMe(): Promise<User> {
    return http.get<User>("/auth/me");
  },

  saveToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  },

  clearToken(): void {
    localStorage.removeItem(TOKEN_KEY);
  },

  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  /** Called by AuthContext on logout */
  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
  },
};
