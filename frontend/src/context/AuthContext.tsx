import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  AuthContextValue,
  AuthState,
  LoginCredentials,
  RegisterCredentials,
  User,
} from "@/types";
import { authService } from "../services/authService";

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
  });

  // Rehydrate from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem("fin_advisor_user");
    if (stored) {
      try {
        const user: User = JSON.parse(stored);
        setState({ user, isAuthenticated: true, isLoading: false });
      } catch {
        localStorage.removeItem("fin_advisor_user");
        localStorage.removeItem("fin_advisor_token");
        setState((s) => ({ ...s, isLoading: false }));
      }
    } else {
      setState((s) => ({ ...s, isLoading: false }));
    }
  }, []);

  const login = async (creds: LoginCredentials) => {
    const { user, token } = await authService.login(creds);
    localStorage.setItem("fin_advisor_user", JSON.stringify(user));
    localStorage.setItem("fin_advisor_token", token);
    setState({ user, isAuthenticated: true, isLoading: false });
  };

  const register = async (creds: RegisterCredentials) => {
    const { user, token } = await authService.register(creds);
    localStorage.setItem("fin_advisor_user", JSON.stringify(user));
    localStorage.setItem("fin_advisor_token", token);
    setState({ user, isAuthenticated: true, isLoading: false });
  };

  const logout = () => {
    authService.logout();
    localStorage.removeItem("fin_advisor_user");
    localStorage.removeItem("fin_advisor_token");
    setState({ user: null, isAuthenticated: false, isLoading: false });
  };

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
