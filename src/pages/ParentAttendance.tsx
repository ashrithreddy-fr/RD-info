import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from "date-fns";

interface AttendanceRecord {
  date: string;
  status: string;
  subject: string | null;
}

export default function ParentAttendance() {
  const { user } = useAuth();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [childId, setChildId] = useState<string>("");
  const [childName, setChildName] = useState("");
  const [month, setMonth] = useState(new Date());

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: links } = await supabase.from("parent_student_links").select("student_id").eq("parent_id", user.id).limit(1);
      if (links && links.length > 0) {
        setChildId(links[0].student_id);
        const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", links[0].student_id).maybeSingle();
        setChildName(profile?.full_name || "Student");
      }
    })();
  }, [user]);

  useEffect(() => {
    if (!childId) return;
    const start = format(startOfMonth(month), "yyyy-MM-dd");
    const end = format(endOfMonth(month), "yyyy-MM-dd");
    supabase.from("attendance").select("*").eq("student_id", childId).gte("date", start).lte("date", end)
      .then(({ data }) => setRecords(data || []));
  }, [childId, month]);

  const days = eachDayOfInterval({ start: startOfMonth(month), end: endOfMonth(month) });
  const present = records.filter(r => r.status === "present").length;
  const absent = records.filter(r => r.status === "absent").length;
  const pct = records.length > 0 ? Math.round((present / records.length) * 100) : 0;

  return (
    <AppLayout requiredRole="parent">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Attendance — {childName}</h1>
          <p className="text-muted-foreground mt-1">Monthly attendance breakdown</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-5 text-center">
            <p className="font-display text-3xl font-bold text-primary">{pct}%</p>
            <p className="text-sm text-muted-foreground">Attendance</p>
          </div>
          <div className="glass-card p-5 text-center">
            <p className="font-display text-3xl font-bold text-success">{present}</p>
            <p className="text-sm text-muted-foreground">Present</p>
          </div>
          <div className="glass-card p-5 text-center">
            <p className="font-display text-3xl font-bold text-destructive">{absent}</p>
            <p className="text-sm text-muted-foreground">Absent</p>
          </div>
        </div>

        {/* Month nav */}
        <div className="flex items-center gap-4">
          <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1))} className="glass-button bg-muted text-muted-foreground">← Prev</button>
          <span className="font-display font-semibold text-foreground">{format(month, "MMMM yyyy")}</span>
          <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1))} className="glass-button bg-muted text-muted-foreground">Next →</button>
        </div>

        {/* Grid */}
        <div className="glass-card p-4">
          <div className="grid grid-cols-7 gap-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
              <div key={d} className="text-center text-xs font-semibold text-muted-foreground py-2">{d}</div>
            ))}
            {Array.from({ length: startOfMonth(month).getDay() }).map((_, i) => <div key={`empty-${i}`} />)}
            {days.map(day => {
              const record = records.find(r => isSameDay(new Date(r.date), day));
              const bg = record?.status === "present" ? "bg-success/20 text-success" : record?.status === "absent" ? "bg-destructive/20 text-destructive" : "bg-muted/30 text-muted-foreground";
              return (
                <div key={day.toISOString()} className={`h-10 rounded-lg flex items-center justify-center text-sm font-medium ${bg}`}>
                  {format(day, "d")}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
