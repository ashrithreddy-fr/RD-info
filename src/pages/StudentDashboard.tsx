import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { CalendarDays, ListTodo, CheckCircle, Clock, TableProperties } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format, isSameDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { ReminderSettings } from "@/components/ReminderSettings";
import { useAssignmentReminders } from "@/hooks/useAssignmentReminders";

interface Todo {
  id: string;
  title: string;
  subject: string;
  deadline: string;
  completed?: boolean;
  completed_at?: string | null;
}

interface CalEvent {
  id: string;
  title: string;
  event_type: string;
  start_date: string;
  description: string | null;
}

const TYPE_COLORS: Record<string, string> = {
  holiday: "bg-success/15 text-success",
  exam: "bg-destructive/15 text-destructive",
  event: "bg-primary/15 text-primary",
  deadline: "bg-warning/15 text-warning",
  meeting: "bg-primary/15 text-primary",
  assignment: "bg-accent/15 text-accent",
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  useAssignmentReminders(user?.id);


  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: allTodos } = await supabase.from("todos").select("*").order("deadline", { ascending: true }).limit(10);
      if (!allTodos) return;
      const { data: statuses } = await supabase.from("todo_student_status").select("*").eq("student_id", user.id);
      const statusMap = new Map((statuses || []).map(s => [s.todo_id, s]));
      setTodos(allTodos.map(t => ({
        ...t,
        completed: statusMap.get(t.id)?.completed || false,
        completed_at: statusMap.get(t.id)?.completed_at,
      })));
    })();
    (async () => {
      const { data: calData } = await supabase.from("calendar_events").select("*").order("start_date");
      const demoEvents: CalEvent[] = JSON.parse(localStorage.getItem("demo_calendar_events") || "[]");
      const { data: dbAssignments } = await supabase.from("assignments").select("*");
      const demoAssignments = JSON.parse(localStorage.getItem("demo_assignments") || "[]");
      const idSet = new Set((dbAssignments || []).map((a: any) => a.id));
      const allAssign = [...(dbAssignments || []), ...demoAssignments.filter((a: any) => !idSet.has(a.id))];
      const assignmentEvents: CalEvent[] = allAssign.map((a: any) => ({
        id: `assignment-${a.id}`,
        title: `Assignment: ${a.title}`,
        event_type: "assignment",
        start_date: a.due_date,
        description: `${a.subject}${a.class_section ? ` • Section ${a.class_section}` : ""}`,
      }));
      setEvents([...demoEvents, ...(calData || []), ...assignmentEvents]);
    })();
  }, [user]);

  const eventsOnDate = selectedDate ? events.filter(e => isSameDay(new Date(e.start_date), selectedDate)) : [];
  const eventDates = events.map(e => new Date(e.start_date));

  const getStatusColor = (todo: Todo) => {
    const deadline = new Date(todo.deadline);
    const now = new Date();
    if (todo.completed && todo.completed_at) {
      return new Date(todo.completed_at) <= deadline ? "bg-success/15 text-success" : "bg-warning/15 text-warning";
    }
    if (!todo.completed && deadline < now) return "bg-destructive/15 text-destructive";
    return "bg-primary/15 text-primary";
  };

  const getStatusLabel = (todo: Todo) => {
    const deadline = new Date(todo.deadline);
    const now = new Date();
    if (todo.completed && todo.completed_at) {
      return new Date(todo.completed_at) <= deadline ? "Completed" : "Late";
    }
    if (!todo.completed && deadline < now) return "Overdue";
    return "Pending";
  };

  return (
    <AppLayout requiredRole="student">
      <div className="space-y-8">
        <div className="animate-fade-in flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Welcome, {user?.name} 👋</h1>
            <p className="text-muted-foreground mt-1">Student Dashboard</p>
          </div>
          <div className="sm:w-80"><ReminderSettings userId={user?.id} /></div>
        </div>

        {/* Top Row: Timetable + Calendar side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: My Timetable card */}
          <button
            onClick={() => navigate("/student/timetable")}
            className="glass-card-glow glass-shimmer p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left group animate-fade-in"
            style={{ animationDelay: "100ms", animationFillMode: "backwards" }}
          >
            <TableProperties className="h-6 w-6 text-primary mb-4 group-hover:scale-125 transition-transform duration-300" />
            <p className="font-display text-xl font-bold text-foreground">My Timetable</p>
            <p className="text-sm text-muted-foreground mt-1">View your weekly class schedule</p>
          </button>

          {/* Right: My Tasks card */}
          <button
            onClick={() => navigate("/student/todos")}
            className="glass-card p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left group animate-fade-in"
            style={{ animationDelay: "200ms", animationFillMode: "backwards" }}
          >
            <ListTodo className="h-6 w-6 text-accent mb-4 group-hover:scale-125 transition-transform duration-300" />
            <p className="font-display text-xl font-bold text-foreground">My Tasks</p>
            <p className="text-sm text-muted-foreground mt-1">{todos.filter(t => !t.completed).length} pending tasks</p>
          </button>
        </div>

        {/* Calendar + Events Row */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 animate-fade-in" style={{ animationDelay: "300ms", animationFillMode: "backwards" }}>
          {/* Calendar */}
          <div className="lg:col-span-2 glass-card-glow p-4 flex flex-col items-center">
            <div className="flex items-center gap-2 mb-3 self-start px-2">
              <CalendarDays className="h-5 w-5 text-primary" />
              <h2 className="font-display text-lg font-semibold text-foreground">Calendar</h2>
            </div>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="pointer-events-auto"
              modifiers={{ event: eventDates }}
              modifiersClassNames={{ event: "bg-primary/20 rounded-full font-bold" }}
            />

            {/* Events for selected date */}
            <div className="w-full mt-4 border-t border-border/50 pt-4 space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
                {selectedDate ? format(selectedDate, "MMMM d, yyyy") : "Select a date"}
              </p>
              {eventsOnDate.length === 0 && (
                <p className="text-xs text-muted-foreground px-1">No events on this date</p>
              )}
              {eventsOnDate.map(ev => (
                <div key={ev.id} className="glass-card p-3 flex items-start gap-3">
                  <div className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase shrink-0 ${TYPE_COLORS[ev.event_type] || "bg-muted text-muted-foreground"}`}>
                    {ev.event_type}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground">{ev.title}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">
                      Date: {format(new Date(ev.start_date), "MMM d")}
                    </p>
                    {ev.description && <p className="text-[10px] text-muted-foreground">{ev.description}</p>}
                    <span className={`inline-block mt-1 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${TYPE_COLORS[ev.event_type] || "bg-muted text-muted-foreground"}`}>
                      {new Date(ev.start_date) >= new Date() ? "Upcoming" : "Past"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Tasks */}
          <div className="lg:col-span-3 space-y-3">
            <div className="flex items-center gap-2">
              <ListTodo className="h-5 w-5 text-accent" />
              <h2 className="font-display text-lg font-semibold text-foreground">Recent Tasks</h2>
            </div>
            <div className="space-y-2">
              {todos.slice(0, 6).map((todo, i) => (
                <div
                  key={todo.id}
                  className="glass-card p-4 flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 animate-fade-in"
                  style={{ animationDelay: `${400 + i * 80}ms`, animationFillMode: "backwards" }}
                >
                  <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${getStatusColor(todo)}`}>
                    {todo.completed ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{todo.title}</p>
                    <p className="text-xs text-muted-foreground">{todo.subject} • Due {format(new Date(todo.deadline), "MMM d")}</p>
                  </div>
                  <span className={`text-[11px] font-bold uppercase px-2 py-1 rounded-lg shrink-0 ${getStatusColor(todo)}`}>
                    {getStatusLabel(todo)}
                  </span>
                </div>
              ))}
              {todos.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No tasks yet</p>}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
