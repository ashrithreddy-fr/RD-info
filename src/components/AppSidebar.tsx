import { LayoutDashboard, Calendar, Users, BookOpen, BarChart3, LogOut, ListTodo, CalendarDays, ClipboardList, UserCheck } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const linksByRole: Record<UserRole, { title: string; url: string; icon: typeof LayoutDashboard }[]> = {
  faculty: [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "Timetable Builder", url: "/timetable", icon: Calendar },
    { title: "Faculty Members", url: "/faculty", icon: Users },
    { title: "Subjects & Sections", url: "/subjects", icon: BookOpen },
    { title: "Workload Tracker", url: "/workload", icon: BarChart3 },
    { title: "Assignments", url: "/faculty/assignments", icon: ClipboardList },
    { title: "Tasks", url: "/faculty/todos", icon: ListTodo },
    { title: "Calendar", url: "/faculty/calendar", icon: CalendarDays },
  ],
  teacher: [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "Timetable Builder", url: "/timetable", icon: Calendar },
    { title: "Faculty Members", url: "/faculty", icon: Users },
    { title: "Subjects & Sections", url: "/subjects", icon: BookOpen },
    { title: "Workload Tracker", url: "/workload", icon: BarChart3 },
    { title: "Assignments", url: "/faculty/assignments", icon: ClipboardList },
    { title: "Tasks", url: "/faculty/todos", icon: ListTodo },
    { title: "Calendar", url: "/faculty/calendar", icon: CalendarDays },
  ],
  student: [
    { title: "Dashboard", url: "/student/dashboard", icon: LayoutDashboard },
    { title: "Timetable", url: "/student/timetable", icon: CalendarDays },
    { title: "Assignments", url: "/student/assignments", icon: ClipboardList },
    { title: "Tasks", url: "/student/todos", icon: ListTodo },
    { title: "Calendar", url: "/student/calendar", icon: CalendarDays },
  ],
  parent: [
    { title: "Dashboard", url: "/parent/dashboard", icon: LayoutDashboard },
    { title: "Timetable", url: "/parent/timetable", icon: Calendar },
    { title: "Assignments", url: "/parent/assignments", icon: ClipboardList },
    { title: "Tasks", url: "/parent/todos", icon: ListTodo },
    { title: "Attendance", url: "/parent/attendance", icon: UserCheck },
    { title: "Calendar", url: "/parent/calendar", icon: CalendarDays },
  ],
};

export function AppSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = user ? linksByRole[user.role] || [] : [];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <aside className="w-64 h-screen glass-card-glow flex flex-col py-6 px-4 border-r border-border/50 shrink-0">
      <div className="mb-8 px-2">
        <h2 className="font-display text-lg font-bold text-foreground">📚 Timetable</h2>
        <p className="text-xs text-muted-foreground mt-1">Management System</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto">
        {links.map((link) => (
          <NavLink
            key={link.url}
            to={link.url}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted-foreground hover:bg-primary/5 hover:text-foreground transition-all duration-200"
            activeClassName="bg-primary/10 text-primary font-medium shadow-sm"
          >
            <link.icon className="h-4 w-4" />
            <span>{link.title}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border/50 pt-4 mt-4">
        <div className="px-3 mb-3">
          <p className="text-sm font-medium text-foreground truncate">{user?.name}</p>
          <p className="text-xs text-muted-foreground capitalize">{user?.role === "teacher" ? "Faculty" : user?.role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-destructive hover:bg-destructive/10 transition-all duration-200 w-full"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
