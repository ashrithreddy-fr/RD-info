import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Clock, CheckCircle } from "lucide-react";

interface AssignmentWithStatus {
  id: string;
  title: string;
  subject: string;
  due_date: string;
  total_marks: number | null;
  status: string;
  marks: number | null;
}

export default function ParentAssignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<AssignmentWithStatus[]>([]);
  const [childName, setChildName] = useState("");

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: links } = await supabase.from("parent_student_links").select("student_id").eq("parent_id", user.id).limit(1);
      if (!links || links.length === 0) return;
      const childId = links[0].student_id;
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", childId).maybeSingle();
      setChildName(profile?.full_name || "Student");

      const { data: allAssignments } = await supabase.from("assignments").select("*").order("due_date", { ascending: false });
      const { data: submissions } = await supabase.from("assignment_submissions").select("*").eq("student_id", childId);
      const subMap = new Map((submissions || []).map(s => [s.assignment_id, s]));

      setAssignments((allAssignments || []).map(a => {
        const sub = subMap.get(a.id);
        return {
          id: a.id,
          title: a.title,
          subject: a.subject,
          due_date: a.due_date,
          total_marks: a.total_marks,
          status: sub?.status || "pending",
          marks: sub?.marks || null,
        };
      }));
    })();
  }, [user]);

  const statusColors: Record<string, string> = {
    pending: "bg-primary/15 text-primary",
    submitted: "bg-success/15 text-success",
    late: "bg-warning/15 text-warning",
    graded: "bg-accent/15 text-accent",
  };

  return (
    <AppLayout requiredRole="parent">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Assignments — {childName}</h1>
          <p className="text-muted-foreground mt-1">Track assignment submissions and grades</p>
        </div>

        <div className="space-y-3">
          {assignments.map(a => (
            <div key={a.id} className="glass-card p-4 flex items-center gap-4">
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${statusColors[a.status] || statusColors.pending}`}>
                {a.status === "graded" || a.status === "submitted" ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{a.title}</p>
                <p className="text-xs text-muted-foreground">{a.subject} • Due {format(new Date(a.due_date), "MMM d, yyyy")}</p>
              </div>
              <div className="text-right shrink-0">
                <span className={`text-[11px] font-bold uppercase px-2 py-1 rounded-lg ${statusColors[a.status] || statusColors.pending}`}>
                  {a.status}
                </span>
                {a.marks != null && a.total_marks && (
                  <p className="text-xs text-muted-foreground mt-1">{a.marks}/{a.total_marks}</p>
                )}
              </div>
            </div>
          ))}
          {assignments.length === 0 && (
            <div className="glass-card p-12 text-center">
              <p className="text-muted-foreground">No assignments found</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
