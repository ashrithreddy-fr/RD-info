import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ListTodo, ClipboardList, CalendarDays, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format, isSameDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";

const TYPE_COLORS: Record<string, string> = {
  holiday: "bg-success/15 text-success",
  exam: "bg-destructive/15 text-destructive",
  event: "bg-primary/15 text-primary",
  deadline: "bg-warning/15 text-warning",
  meeting: "bg-primary/15 text-primary",
  assignment: "bg-accent/15 text-accent",
};

export default function TeacherDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ todos: 0, assignments: 0, events: 0 });
  const [events, setEvents] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from("todos").select("id", { count: "exact", head: true }).eq("assigned_by", user.id),
      supabase.from("assignments").select("id", { count: "exact", head: true }).eq("created_by", user.id),
      supabase.from("calendar_events").select("id", { count: "exact", head: true }),
    ]).then(([t, a, e]) => {
      setStats({ todos: t.count || 0, assignments: a.count || 0, events: e.count || 0 });
    });
    (async () => {
      const { data: calData } = await supabase.from("calendar_events").select("*").order("start_date");
      const demoEvents = JSON.parse(localStorage.getItem("demo_calendar_events") || "[]");
      const { data: dbA } = await supabase.from("assignments").select("*");
      const demoA = JSON.parse(localStorage.getItem("demo_assignments") || "[]");
      const idSet = new Set((dbA || []).map((a: any) => a.id));
      const allA = [...(dbA || []), ...demoA.filter((a: any) => !idSet.has(a.id))];
      const assignEvents = allA.map((a: any) => ({
        id: `assignment-${a.id}`,
        title: `Assignment: ${a.title}`,
        event_type: "assignment",
        start_date: a.due_date,
        description: `${a.subject}${a.class_section ? ` • Section ${a.class_section}` : ""}`,
      }));
      setEvents([...demoEvents, ...(calData || []), ...assignEvents]);
    })();
  }, [user]);

  const cards = [
    { label: "Assigned Tasks", value: stats.todos, icon: ListTodo, color: "text-primary", path: "/teacher/todos" },
    { label: "Assignments", value: stats.assignments, icon: ClipboardList, color: "text-accent", path: "/teacher/assignments" },
    { label: "Calendar Events", value: stats.events, icon: CalendarDays, color: "text-warning", path: "/teacher/calendar" },
  ];

  const eventsOnDate = selectedDate ? events.filter(e => isSameDay(new Date(e.start_date), selectedDate)) : [];
  const eventDates = events.map(e => new Date(e.start_date));

  return (
    <AppLayout requiredRole="teacher">
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Welcome, {user?.name}</h1>
          <p className="text-muted-foreground mt-1">Teacher Dashboard</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {cards.map(c => (
            <button key={c.label} onClick={() => navigate(c.path)} className="glass-card-glow glass-shimmer p-5 hover:shadow-xl transition-all text-left group">
              <c.icon className={`h-5 w-5 ${c.color} mb-3 group-hover:scale-110 transition-transform`} />
              <p className="font-display text-2xl font-bold text-foreground">{c.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{c.label}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 glass-card-glow p-4 flex flex-col items-center">
            <div className="flex items-center gap-2 mb-3 self-start px-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <h2 className="font-display text-lg font-semibold text-foreground">Academic Calendar</h2>
            </div>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="pointer-events-auto"
              modifiers={{ event: eventDates }}
              modifiersClassNames={{ event: "bg-primary/20 rounded-full font-bold" }}
            />
          </div>
          <div className="lg:col-span-3 space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
              {selectedDate ? format(selectedDate, "MMMM d, yyyy") : "Select a date"}
            </p>
            {eventsOnDate.length === 0 && (
              <p className="text-sm text-muted-foreground py-4">No events on this date</p>
            )}
            {eventsOnDate.map((ev: any) => (
              <div key={ev.id} className="glass-card p-3 flex items-start gap-3">
                <div className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase shrink-0 ${TYPE_COLORS[ev.event_type] || "bg-muted text-muted-foreground"}`}>
                  {ev.event_type}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{ev.title}</p>
                  {ev.description && <p className="text-xs text-muted-foreground">{ev.description}</p>}
                </div>
              </div>
            ))}
            <h3 className="font-display text-sm font-semibold text-foreground mt-6">Upcoming</h3>
            {events.filter(e => new Date(e.start_date) >= new Date()).slice(0, 5).map((ev: any) => (
              <div key={ev.id} className="glass-card p-2.5 flex items-center gap-3">
                <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${TYPE_COLORS[ev.event_type] || "bg-muted text-muted-foreground"}`}>
                  {ev.event_type}
                </div>
                <p className="text-xs font-medium text-foreground flex-1">{ev.title}</p>
                <p className="text-[10px] text-muted-foreground">{format(new Date(ev.start_date), "MMM d")}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
