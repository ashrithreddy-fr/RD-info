import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import { AppSidebar } from "./AppSidebar";
import { NotificationBell } from "./NotificationBell";

interface AppLayoutProps {
  children: ReactNode;
  requiredRole?: UserRole | UserRole[];
}

export function AppLayout({ children, requiredRole }: AppLayoutProps) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  if (requiredRole) {
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (user && !roles.includes(user.role)) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="glass-card p-12 text-center fade-in">
            <div className="text-6xl mb-4">🚫</div>
            <h1 className="font-display text-2xl font-bold text-foreground mb-2">Access Denied</h1>
            <p className="text-muted-foreground">You don't have permission to view this page.</p>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="flex min-h-screen w-full apple-mesh-bg apple-orbs relative">
      <AppSidebar />
      <main className="flex-1 overflow-auto relative z-10">
        <div className="flex justify-end px-6 lg:px-8 pt-4">
          <NotificationBell />
        </div>
        <div className="p-6 lg:p-8 pt-4 max-w-7xl mx-auto fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
