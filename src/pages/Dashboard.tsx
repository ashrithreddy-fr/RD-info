import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "@/contexts/DataContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Users, BookOpen, Layers, BarChart3, Calendar, ListTodo, ClipboardList, CalendarDays, UserCheck } from "lucide-react";
import { AppLayout } from "@/components/AppLayout";

const workloadLimits = [
  { role: "Assistant Professor", hours: 8, color: "bg-primary/10 text-primary" },
  { role: "Associate Professor", hours: 6, color: "bg-accent/10 text-accent" },
  { role: "Professor", hours: 5, color: "bg-warning/10 text-warning" },
];

export default function Dashboard() {
  const { faculty, subjects } = useData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const sections = [...new Set(subjects.flatMap(s => s.sections))];
  const [dbStats, setDbStats] = useState({ todos: 0, assignments: 0, events: 0 });

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("todos").select("id", { count: "exact", head: true }).eq("assigned_by", user.id),
      supabase.from("assignments").select("id", { count: "exact", head: true }).eq("created_by", user.id),
      supabase.from("calendar_events").select("id", { count: "exact", head: true }),
    ]).then(([t, a, e]) => {
      setDbStats({ todos: t.count || 0, assignments: a.count || 0, events: e.count || 0 });
    });
  }, [user]);

  const summaryCards = [
    { label: "Faculty Members", value: faculty.length, icon: Users, color: "text-primary" },
    { label: "Subjects", value: subjects.length, icon: BookOpen, color: "text-accent" },
    { label: "Sections", value: sections.length, icon: Layers, color: "text-warning" },
    { label: "Avg Workload", value: faculty.length ? `${Math.round(faculty.reduce((a, f) => a + f.assignedHours, 0) / faculty.length)}h` : "0h", icon: BarChart3, color: "text-success" },
  ];

  const activityCards = [
    { label: "Assigned Tasks", value: dbStats.todos, icon: ListTodo, color: "text-primary", path: "/faculty/todos" },
    { label: "Assignments", value: dbStats.assignments, icon: ClipboardList, color: "text-accent", path: "/faculty/assignments" },
    { label: "Calendar Events", value: dbStats.events, icon: CalendarDays, color: "text-warning", path: "/faculty/calendar" },
  ];

  return (
    <AppLayout requiredRole={["faculty", "teacher"]}>
      <div className="space-y-8">
        <div className="animate-fade-in">
          <h1 className="font-display text-3xl font-bold text-foreground">Welcome, {user?.name} 👋</h1>
          <p className="text-muted-foreground mt-1">Faculty Dashboard</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryCards.map((card, i) => (
            <div
              key={card.label}
              className="glass-card-glow glass-shimmer p-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-fade-in"
              style={{ animationDelay: `${(i + 1) * 100}ms`, animationFillMode: "backwards" }}
            >
              <div className="flex items-center justify-between mb-3">
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </div>
              <p className="font-display text-2xl font-bold text-foreground">{card.value}</p>
              <p className="text-sm text-muted-foreground mt-0.5">{card.label}</p>
            </div>
          ))}
        </div>

        {/* Activity Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {activityCards.map((c, i) => (
            <button
              key={c.label}
              onClick={() => navigate(c.path)}
              className="glass-card p-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left group animate-fade-in"
              style={{ animationDelay: `${500 + i * 100}ms`, animationFillMode: "backwards" }}
            >
              <c.icon className={`h-5 w-5 ${c.color} mb-3 group-hover:scale-125 transition-transform duration-300`} />
              <p className="font-display text-2xl font-bold text-foreground">{c.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{c.label}</p>
            </button>
          ))}
        </div>

        {/* Workload Limits */}
        <div className="glass-card-glow p-6 animate-fade-in" style={{ animationDelay: "800ms", animationFillMode: "backwards" }}>
          <h2 className="font-display text-lg font-semibold text-foreground mb-4">Workload Limits by Designation</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {workloadLimits.map((w, i) => (
              <div
                key={w.role}
                className={`rounded-xl p-4 ${w.color} hover:scale-[1.03] transition-transform duration-200 animate-fade-in`}
                style={{ animationDelay: `${900 + i * 100}ms`, animationFillMode: "backwards" }}
              >
                <p className="font-medium text-sm">{w.role}</p>
                <p className="font-display text-2xl font-bold mt-1">{w.hours} <span className="text-sm font-normal opacity-70">hrs/week</span></p>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[
            { onClick: () => navigate("/timetable"), icon: Calendar, color: "text-primary", label: "Create Timetable" },
            { onClick: () => navigate("/faculty"), icon: Users, color: "text-accent", label: "Manage Faculty" },
            { onClick: () => navigate("/workload"), icon: BarChart3, color: "text-warning", label: "Workload Tracker" },
            { onClick: () => navigate("/subjects"), icon: BookOpen, color: "text-primary", label: "Subjects" },
          ].map((action, i) => (
            <button
              key={action.label}
              onClick={action.onClick}
              className="glass-card p-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left group animate-fade-in"
              style={{ animationDelay: `${1200 + i * 80}ms`, animationFillMode: "backwards" }}
            >
              <action.icon className={`h-5 w-5 ${action.color} mb-3 group-hover:scale-125 transition-transform duration-300`} />
              <p className="font-medium text-foreground text-sm">{action.label}</p>
            </button>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
