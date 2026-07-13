import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User as SupabaseUser } from "@supabase/supabase-js";

export type UserRole = "student" | "faculty" | "teacher" | "parent";

interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string, role: UserRole) => Promise<{ success: boolean; error?: string }>;
  signup: (email: string, password: string, name: string, role: UserRole) => Promise<{ success: boolean; error?: string }>;
  demoLogin: (email: string, role: UserRole) => void;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

async function fetchUserRole(userId: string): Promise<UserRole> {
  const { data } = await supabase.rpc("get_user_role", { _user_id: userId });
  return (data as UserRole) || "student";
}

async function buildUser(supabaseUser: SupabaseUser): Promise<User> {
  const role = await fetchUserRole(supabaseUser.id);
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("user_id", supabaseUser.id)
    .maybeSingle();

  return {
    id: supabaseUser.id,
    email: supabaseUser.email || "",
    name: profile?.full_name || supabaseUser.user_metadata?.full_name || supabaseUser.email?.split("@")[0] || "",
    role: role === "teacher" ? "faculty" : role,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("demo_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check existing session
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const appUser = await buildUser(session.user);
        setUser(appUser);
      }
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        const appUser = await buildUser(session.user);
        setUser(appUser);
      } else if (event === "SIGNED_OUT") {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = useCallback(async (email: string, password: string, expectedRole: UserRole) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { success: false, error: error.message };
    
    // Verify role matches selected portal
    const actualRole = await fetchUserRole(data.user.id);
    const normalizedActual = actualRole === "teacher" ? "faculty" : actualRole;
    const normalizedExpected = expectedRole === "teacher" ? "faculty" : expectedRole;
    
    if (normalizedActual !== normalizedExpected) {
      await supabase.auth.signOut();
      return { success: false, error: `This account is registered as ${normalizedActual}. Please select the correct portal.` };
    }
    
    return { success: true };
  }, []);

  const signup = useCallback(async (email: string, password: string, name: string, role: UserRole) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          role: role,
        },
      },
    });
    if (error) return { success: false, error: error.message };
    return { success: true };
  }, []);

  const demoLogin = useCallback((email: string, role: UserRole) => {
    // Check if we already have a demo user with the same email+role to keep consistent UUID
    const existingKey = `demo_user_${email}_${role}`;
    const existingId = localStorage.getItem(existingKey);
    const id = existingId || crypto.randomUUID();
    if (!existingId) localStorage.setItem(existingKey, id);

    const demoUser: User = {
      id,
      email,
      name: email.split("@")[0],
      role: role === "teacher" ? "faculty" : role,
    };
    localStorage.setItem("demo_user", JSON.stringify(demoUser));
    setUser(demoUser);
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    localStorage.removeItem("demo_user");
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, signup, demoLogin, logout, isAuthenticated: !!user, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
