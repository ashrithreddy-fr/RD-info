import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import { GraduationCap, Users } from "lucide-react";

const ROLES: { role: UserRole; icon: typeof GraduationCap; label: string }[] = [
  { role: "student", icon: GraduationCap, label: "Student" },
  { role: "faculty", icon: Users, label: "Faculty" },
];

const ROLE_REDIRECTS: Record<UserRole, string> = {
  student: "/student/dashboard",
  teacher: "/dashboard",
  faculty: "/dashboard",
  parent: "/parent/dashboard",
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { demoLogin, login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setError("");

    demoLogin(email, role);
    setTimeout(() => {
      navigate(ROLE_REDIRECTS[role]);
    }, 300);
  };

  return (
    <div className="min-h-screen apple-mesh-bg apple-orbs relative flex items-center justify-center p-4">
      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8 animate-fade-in">
          <h1 className="font-display text-3xl font-bold text-foreground">📚 College Timetable</h1>
          <p className="text-muted-foreground mt-2">Management System</p>
        </div>

        <div className="glass-card p-8 animate-fade-in" style={{ animationDelay: "100ms", animationFillMode: "backwards" }}>
          {/* Role Selection */}
          <div className="mb-6">
            <div className="grid grid-cols-2 gap-2 border-slate-100">
              {ROLES.map(r => (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => setRole(r.role)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all duration-200 ${
                    role === r.role
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border/50 text-muted-foreground hover:border-border"
                  }`}
                >
                  <r.icon className="h-5 w-5" />
                  <span className="text-[11px] font-medium">{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="glass-input w-full"
                placeholder="you@college.edu"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="glass-input w-full"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p className="text-xs text-center text-destructive font-medium">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading || !email || !password}
              className="glass-button w-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>

            <p className="text-xs text-center text-muted-foreground italic">
              Demo Mode: Enter any email and password to continue.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
