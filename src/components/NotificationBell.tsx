import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, differenceInDays, isAfter, subDays } from "date-fns";

interface Notif {
  id: string;
  title: string;
  description: string;
  type: "assignment" | "deadline" | "timetable" | "attendance" | "meeting" | "event";
  date: string;
}

const TYPE_STYLES: Record<string, string> = {
  assignment: "bg-accent/15 text-accent",
  deadline: "bg-warning/15 text-warning",
  timetable: "bg-primary/15 text-primary",
  attendance: "bg-destructive/15 text-destructive",
  meeting: "bg-primary/15 text-primary",
  event: "bg-success/15 text-success",
};

export function NotificationBell() {
  const { user } = useAuth();
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const key = `notif_read_${user.id}`;
    setReadIds(new Set(JSON.parse(localStorage.getItem(key) || "[]")));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const now = new Date();
      const weekAgo = subDays(now, 7);
      const in7 = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const items: Notif[] = [];

      // Assignments — new (last 7d) and upcoming deadlines (next 7d)
      if (user.role === "student" || user.role === "parent" || user.role === "teacher" || user.role === "faculty") {
        const { data: dbA } = await supabase.from("assignments").select("*");
        const demoA = JSON.parse(localStorage.getItem("demo_assignments") || "[]");
        const idSet = new Set((dbA || []).map((a: any) => a.id));
        const all = [...(dbA || []), ...demoA.filter((a: any) => !idSet.has(a.id))];
        for (const a of all) {
          const created = new Date(a.created_at || a.due_date);
          if (isAfter(created, weekAgo)) {
            items.push({
              id: `new-assign-${a.id}`,
              title: `New assignment: ${a.title}`,
              description: `${a.subject}${a.class_section ? ` • Section ${a.class_section}` : ""}`,
              type: "assignment",
              date: a.created_at || a.due_date,
            });
          }
          const due = new Date(a.due_date);
          const days = differenceInDays(due, now);
          if (days >= 0 && days <= 7) {
            items.push({
              id: `due-assign-${a.id}`,
              title: `Due ${days === 0 ? "today" : `in ${days}d`}: ${a.title}`,
              description: `${a.subject} • Due ${format(due, "MMM d")}`,
              type: "deadline",
              date: a.due_date,
            });
          }
        }
      }

      // Calendar events — upcoming meetings, events, timetable changes
      const { data: events } = await supabase.from("calendar_events").select("*");
      const demoEvents = JSON.parse(localStorage.getItem("demo_calendar_events") || "[]");
      const allEvents = [...(events || []), ...demoEvents];
      for (const ev of allEvents) {
        const start = new Date(ev.start_date);
        if (isAfter(start, now) && isAfter(in7, start)) {
          const type: Notif["type"] =
            ev.event_type === "meeting" ? "meeting" :
            ev.event_type === "timetable" ? "timetable" : "event";
          items.push({
            id: `ev-${ev.id}`,
            title: ev.title,
            description: `${ev.event_type} • ${format(start, "MMM d")}`,
            type,
            date: ev.start_date,
          });
        }
      }

      // Attendance alerts — recent absent records
      if (user.role === "student") {
        const { data: att } = await supabase
          .from("attendance")
          .select("*")
          .eq("student_id", user.id)
          .eq("status", "absent")
          .gte("date", weekAgo.toISOString().slice(0, 10));
        (att || []).forEach((a: any) => items.push({
          id: `att-${a.id}`,
          title: `Marked absent`,
          description: `${a.subject || "Class"} • ${format(new Date(a.date), "MMM d")}`,
          type: "attendance",
          date: a.date,
        }));
      } else if (user.role === "parent") {
        const { data: links } = await supabase.from("parent_student_links").select("student_id").eq("parent_id", user.id);
        const ids = (links || []).map(l => l.student_id);
        if (ids.length) {
          const { data: att } = await supabase
            .from("attendance")
            .select("*")
            .in("student_id", ids)
            .eq("status", "absent")
            .gte("date", weekAgo.toISOString().slice(0, 10));
          (att || []).forEach((a: any) => items.push({
            id: `att-${a.id}`,
            title: `Child marked absent`,
            description: `${a.subject || "Class"} • ${format(new Date(a.date), "MMM d")}`,
            type: "attendance",
            date: a.date,
          }));
        }
      }

      items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setNotifs(items.slice(0, 30));
    };
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [user]);

  const unread = notifs.filter(n => !readIds.has(n.id));

  const markAllRead = () => {
    if (!user) return;
    const all = new Set(notifs.map(n => n.id));
    setReadIds(all);
    localStorage.setItem(`notif_read_${user.id}`, JSON.stringify([...all]));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="relative h-10 w-10 rounded-xl glass-card hover:shadow-lg transition-all flex items-center justify-center">
          <Bell className="h-4 w-4 text-foreground" />
          {unread.length > 0 && (
            <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
              {unread.length > 9 ? "9+" : unread.length}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0 glass-card-glow border-border/50">
        <div className="p-4 border-b border-border/50 flex items-center justify-between">
          <div>
            <h3 className="font-display font-semibold text-foreground">Notifications</h3>
            <p className="text-xs text-muted-foreground">{unread.length} unread</p>
          </div>
          {unread.length > 0 && (
            <button onClick={markAllRead} className="text-xs text-primary hover:underline flex items-center gap-1">
              <Check className="h-3 w-3" /> Mark all read
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto">
          {notifs.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No notifications</p>
          )}
          {notifs.map(n => (
            <div key={n.id} className={`p-3 border-b border-border/30 last:border-0 flex gap-3 ${!readIds.has(n.id) ? "bg-primary/5" : ""}`}>
              <div className={`px-2 py-0.5 h-fit rounded text-[10px] font-bold uppercase shrink-0 ${TYPE_STYLES[n.type]}`}>
                {n.type}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-foreground">{n.title}</p>
                <p className="text-xs text-muted-foreground">{n.description}</p>
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
