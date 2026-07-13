import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

const ROLE_REDIRECTS: Record<string, string> = {
  student: "/student/dashboard",
  teacher: "/teacher/dashboard",
  faculty: "/dashboard",
  parent: "/parent/dashboard",
};

const Index = () => {
  const { isAuthenticated, user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (isAuthenticated && user) {
      navigate(ROLE_REDIRECTS[user.role] || "/dashboard");
    } else {
      navigate("/login");
    }
  }, [isAuthenticated, user, navigate, loading]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-pulse text-muted-foreground">Loading...</div>
    </div>
  );
};

export default Index;
