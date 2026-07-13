import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { CalendarDays, CheckCircle, Clock, TableProperties, ClipboardList, GraduationCap } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { format, isSameDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { ReminderSettings } from "@/components/ReminderSettings";
import { useAssignmentReminders } from "@/hooks/useAssignmentReminders";

interface ChildInfo {
  student_id: string;
  name: string;
}

interface Assignment {
  id: string;
  title: string;
  subject: string;
  due_date: string;
  total_marks: number | null;
  status: string;
  marks: number | null;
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

export default function ParentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [children, setChildren] = useState<ChildInfo[]>([]);
  const [selectedChild, setSelectedChild] = useState("");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [attendanceStats, setAttendanceStats] = useState({ total: 0, present: 0, absent: 0 });

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: links } = await supabase.from("parent_student_links").select("student_id").eq("parent_id", user.id);
      if (!links || links.length === 0) { setChildren([]); return; }
      const studentIds = links.map(l => l.student_id);
      const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", studentIds);
      const childList = (profiles || []).map(p => ({ student_id: p.user_id, name: p.full_name }));
      setChildren(childList);
      if (childList.length > 0) setSelectedChild(childList[0].student_id);
    })();
    (async () => {
      const { data: calData } = await supabase.from("calendar_events").select("*").order("start_date");
      const demoEvents = JSON.parse(localStorage.getItem("demo_calendar_events") || "[]");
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

  useEffect(() => {
    if (!selectedChild) return;
    // Fetch attendance
    supabase.from("attendance").select("*").eq("student_id", selectedChild).then(({ data }) => {
      const records = data || [];
      setAttendanceStats({
        total: records.length,
        present: records.filter(r => r.status === "present").length,
        absent: records.filter(r => r.status === "absent").length,
      });
    });
    // Fetch assignments + submissions
    (async () => {
      const { data: allAssignments } = await supabase.from("assignments").select("*").order("due_date", { ascending: true }).limit(10);
      const { data: submissions } = await supabase.from("assignment_submissions").select("*").eq("student_id", selectedChild);
      const subMap = new Map((submissions || []).map(s => [s.assignment_id, s]));

      // Also check localStorage demo assignments
      let demoAssignments: any[] = [];
      try {
        demoAssignments = JSON.parse(localStorage.getItem("demo_assignments") || "[]");
      } catch {}

      const dbList = (allAssignments || []).map(a => {
        const sub = subMap.get(a.id);
        return {
          id: a.id,
          title: a.title,
          subject: a.subject,
          due_date: a.due_date,
          total_marks: a.total_marks,
          status: sub?.status || (new Date(a.due_date) < new Date() ? "overdue" : "pending"),
          marks: sub?.marks || null,
        };
      });

      const demoList = demoAssignments.map((a: any) => ({
        id: a.id,
        title: a.title,
        subject: a.subject,
        due_date: a.due_date,
        total_marks: a.total_marks,
        status: new Date(a.due_date) < new Date() ? "overdue" : "pending",
        marks: null,
      }));

      const existingIds = new Set(dbList.map(a => a.id));
      setAssignments([...dbList, ...demoList.filter((a: any) => !existingIds.has(a.id))]);
    })();
  }, [selectedChild]);

  const childName = children.find(c => c.student_id === selectedChild)?.name || "Student";
  useAssignmentReminders(user?.id, childName);

  const attendancePct = attendanceStats.total > 0 ? Math.round((attendanceStats.present / attendanceStats.total) * 100) : 0;
  const eventsOnDate = selectedDate ? events.filter(e => isSameDay(new Date(e.start_date), selectedDate)) : [];
  const eventDates = events.map(e => new Date(e.start_date));

  const getStatusColor = (a: Assignment) => {
    if (a.status === "graded" || a.status === "submitted") return "bg-success/15 text-success";
    if (a.status === "late") return "bg-warning/15 text-warning";
    if (a.status === "overdue" || (a.status === "pending" && new Date(a.due_date) < new Date())) return "bg-destructive/15 text-destructive";
    return "bg-primary/15 text-primary";
  };

  const getStatusLabel = (a: Assignment) => {
    if (a.status === "graded") return "Graded";
    if (a.status === "submitted") return "Submitted";
    if (a.status === "late") return "Late";
    if (a.status === "overdue" || (a.status === "pending" && new Date(a.due_date) < new Date())) return "Overdue";
    return "Pending";
  };

  return (
    <AppLayout requiredRole="parent">
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Welcome, {user?.name} 👋</h1>
            <p className="text-muted-foreground mt-1">Monitor your child's academic activity</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            {children.length > 1 && (
              <select value={selectedChild} onChange={e => setSelectedChild(e.target.value)} className="glass-input text-sm">
                {children.map(c => <option key={c.student_id} value={c.student_id}>{c.name}</option>)}
              </select>
            )}
            <div className="sm:w-80"><ReminderSettings userId={user?.id} /></div>
          </div>
        </div>

        {children.length === 0 ? (
          <div className="glass-card p-12 text-center animate-fade-in" style={{ animationDelay: "150ms", animationFillMode: "backwards" }}>
            <GraduationCap className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No linked student accounts. Please contact the administrator.</p>
          </div>
        ) : (
          <>
            {/* Top Row: Quick Nav Cards - matching student dashboard */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <button
                onClick={() => navigate("/parent/timetable")}
                className="glass-card-glow glass-shimmer p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left group animate-fade-in"
                style={{ animationDelay: "100ms", animationFillMode: "backwards" }}
              >
                <TableProperties className="h-6 w-6 text-primary mb-4 group-hover:scale-125 transition-transform duration-300" />
                <p className="font-display text-xl font-bold text-foreground">{childName}'s Timetable</p>
                <p className="text-sm text-muted-foreground mt-1">View weekly class schedule</p>
              </button>

              <button
                onClick={() => navigate("/parent/assignments")}
                className="glass-card-glow glass-shimmer p-6 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left group animate-fade-in"
                style={{ animationDelay: "200ms", animationFillMode: "backwards" }}
              >
                <ClipboardList className="h-6 w-6 text-accent mb-4 group-hover:scale-125 transition-transform duration-300" />
                <p className="font-display text-xl font-bold text-foreground">Assignments</p>
                <p className="text-sm text-muted-foreground mt-1">{assignments.filter(a => a.status === "pending").length} pending assignments</p>
              </button>
            </div>

            {/* Attendance Stats Row */}
            <div className="grid grid-cols-3 gap-4 animate-fade-in" style={{ animationDelay: "250ms", animationFillMode: "backwards" }}>
              <button
                onClick={() => navigate("/parent/attendance")}
                className="glass-card p-5 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-center group"
              >
                <GraduationCap className="h-5 w-5 text-primary mx-auto mb-2 group-hover:scale-125 transition-transform duration-300" />
                <p className="font-display text-2xl font-bold text-foreground">{attendancePct}%</p>
                <p className="text-sm text-muted-foreground">Attendance</p>
              </button>
              <div className="glass-card p-5 text-center">
                <CheckCircle className="h-5 w-5 text-success mx-auto mb-2" />
                <p className="font-display text-2xl font-bold text-foreground">{attendanceStats.present}</p>
                <p className="text-sm text-muted-foreground">Present</p>
              </div>
              <div className="glass-card p-5 text-center">
                <Clock className="h-5 w-5 text-destructive mx-auto mb-2" />
                <p className="font-display text-2xl font-bold text-foreground">{attendanceStats.absent}</p>
                <p className="text-sm text-muted-foreground">Absent</p>
              </div>
            </div>

            {/* Calendar + Recent Assignments Row - mirroring student layout */}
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

              {/* Recent Assignments */}
              <div className="lg:col-span-3 space-y-3">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-accent" />
                  <h2 className="font-display text-lg font-semibold text-foreground">Recent Assignments</h2>
                </div>
                <div className="space-y-2">
                  {assignments.slice(0, 6).map((a, i) => (
                    <div
                      key={a.id}
                      className="glass-card p-4 flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 animate-fade-in"
                      style={{ animationDelay: `${400 + i * 80}ms`, animationFillMode: "backwards" }}
                    >
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${getStatusColor(a)}`}>
                        {a.status === "graded" || a.status === "submitted" ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{a.title}</p>
                        <p className="text-xs text-muted-foreground">{a.subject} • Due {format(new Date(a.due_date), "MMM d")}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`text-[11px] font-bold uppercase px-2 py-1 rounded-lg ${getStatusColor(a)}`}>
                          {getStatusLabel(a)}
                        </span>
                        {a.marks != null && a.total_marks && (
                          <p className="text-xs text-muted-foreground mt-1">{a.marks}/{a.total_marks}</p>
                        )}
                      </div>
                    </div>
                  ))}
                  {assignments.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No tasks yet</p>}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
