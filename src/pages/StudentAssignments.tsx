import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ClipboardList, CheckCircle, Clock, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  class_section: string;
  due_date: string;
  total_marks: number | null;
  status?: string;
  marks?: number | null;
}

export default function StudentAssignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      // Try DB first
      const { data: allAssignments } = await supabase
        .from("assignments")
        .select("*")
        .order("due_date", { ascending: false });

      // Also load demo assignments from localStorage
      const demoAssignments = JSON.parse(localStorage.getItem("demo_assignments") || "[]");

      const dbAssignments = allAssignments || [];
      // Merge, avoiding duplicates by id
      const idSet = new Set(dbAssignments.map(a => a.id));
      const merged = [...dbAssignments, ...demoAssignments.filter((a: any) => !idSet.has(a.id))];

      const { data: submissions } = await supabase
        .from("assignment_submissions")
        .select("*")
        .eq("student_id", user.id);

      const subMap = new Map((submissions || []).map(s => [s.assignment_id, s]));

      setAssignments(merged.map(a => ({
        ...a,
        status: subMap.get(a.id)?.status || "pending",
        marks: subMap.get(a.id)?.marks,
      })));
    })();
  }, [user]);

  const getStatusIcon = (a: Assignment) => {
    const now = new Date();
    const due = new Date(a.due_date);
    if (a.status === "submitted" || a.status === "graded") return <CheckCircle className="h-4 w-4" />;
    if (due < now) return <AlertTriangle className="h-4 w-4" />;
    return <Clock className="h-4 w-4" />;
  };

  const getStatusColor = (a: Assignment) => {
    const now = new Date();
    const due = new Date(a.due_date);
    if (a.status === "graded") return "bg-success/15 text-success";
    if (a.status === "submitted") return "bg-primary/15 text-primary";
    if (due < now) return "bg-destructive/15 text-destructive";
    return "bg-warning/15 text-warning";
  };

  const getStatusLabel = (a: Assignment) => {
    const now = new Date();
    const due = new Date(a.due_date);
    if (a.status === "graded") return `Graded${a.marks != null ? ` • ${a.marks}/${a.total_marks}` : ""}`;
    if (a.status === "submitted") return "Submitted";
    if (due < now) return "Overdue";
    return "Pending";
  };

  return (
    <AppLayout requiredRole="student">
      <div className="space-y-6">
        <div className="animate-fade-in">
          <h1 className="font-display text-3xl font-bold text-foreground">My Assignments</h1>
          <p className="text-muted-foreground mt-1">Track your assignment submissions and grades</p>
        </div>

        <div className="space-y-3">
          {assignments.map((a, i) => (
            <div
              key={a.id}
              className="glass-card p-5 flex items-center gap-4 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 animate-fade-in"
              style={{ animationDelay: `${100 + i * 80}ms`, animationFillMode: "backwards" }}
            >
              <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${getStatusColor(a)}`}>
                {getStatusIcon(a)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{a.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{a.subject} • Section {a.class_section}</p>
                {a.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{a.description}</p>}
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-muted-foreground">Due {format(new Date(a.due_date), "MMM d, yyyy")}</p>
                <span className={`inline-block mt-1 text-[11px] font-bold uppercase px-2 py-1 rounded-lg ${getStatusColor(a)}`}>
                  {getStatusLabel(a)}
                </span>
              </div>
            </div>
          ))}
          {assignments.length === 0 && (
            <div className="glass-card p-12 text-center animate-fade-in">
              <ClipboardList className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground">No assignments yet</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
