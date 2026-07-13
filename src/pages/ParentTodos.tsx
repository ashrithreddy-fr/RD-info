import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { CheckCircle, Clock } from "lucide-react";

const isDemoMode = () => !!localStorage.getItem("demo_user");

export default function ParentTodos() {
  const { user } = useAuth();
  const [todos, setTodos] = useState<any[]>([]);
  const [childName, setChildName] = useState("");

  useEffect(() => {
    if (!user) return;

    if (isDemoMode()) {
      setChildName("Student");
      try {
        const stored = JSON.parse(localStorage.getItem("demo_todos") || "[]");
        const statuses = JSON.parse(localStorage.getItem("demo_todo_statuses") || "{}");
        setTodos(stored.map((t: any) => ({
          ...t,
          completed: statuses[t.id]?.completed || false,
          completed_at: statuses[t.id]?.completed_at || null,
        })));
      } catch { setTodos([]); }
      return;
    }

    (async () => {
      const { data: links } = await supabase.from("parent_student_links").select("student_id").eq("parent_id", user.id).limit(1);
      if (!links || links.length === 0) return;
      const childId = links[0].student_id;
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", childId).maybeSingle();
      setChildName(profile?.full_name || "Student");

      const { data: allTodos } = await supabase.from("todos").select("*").order("deadline", { ascending: true });
      const { data: statuses } = await supabase.from("todo_student_status").select("*").eq("student_id", childId);
      const statusMap = new Map((statuses || []).map(s => [s.todo_id, s]));

      setTodos((allTodos || []).map(t => ({
        ...t,
        completed: statusMap.get(t.id)?.completed || false,
        completed_at: statusMap.get(t.id)?.completed_at,
      })));
    })();
  }, [user]);

  const getStatusBg = (todo: any) => {
    const deadline = new Date(todo.deadline);
    const now = new Date();
    if (todo.completed && todo.completed_at) {
      return new Date(todo.completed_at) <= deadline ? "bg-success/15 text-success" : "bg-warning/15 text-warning";
    }
    if (!todo.completed && deadline < now) return "bg-destructive/15 text-destructive";
    return "bg-primary/15 text-primary";
  };

  const getLabel = (todo: any) => {
    const deadline = new Date(todo.deadline);
    const now = new Date();
    if (todo.completed && todo.completed_at) {
      return new Date(todo.completed_at) <= deadline ? "On Time ✅" : "Late ⚠️";
    }
    if (!todo.completed && deadline < now) return "Overdue 🔴";
    return "Pending 🔵";
  };

  return (
    <AppLayout requiredRole="parent">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Tasks — {childName}</h1>
          <p className="text-muted-foreground mt-1">Monitor your child's assigned tasks</p>
        </div>

        <div className="space-y-3">
          {todos.map(todo => (
            <div key={todo.id} className="glass-card p-4 flex items-center gap-4 animate-fade-in hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200">
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${getStatusBg(todo)}`}>
                {todo.completed ? <CheckCircle className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{todo.title}</p>
                <p className="text-xs text-muted-foreground">{todo.subject} • Section {todo.class_section}</p>
              </div>
              <div className="text-right shrink-0">
                <span className={`text-[11px] font-bold px-2 py-1 rounded-lg ${getStatusBg(todo)}`}>
                  {getLabel(todo)}
                </span>
                <p className="text-[10px] text-muted-foreground mt-1">{format(new Date(todo.deadline), "MMM d, h:mm a")}</p>
              </div>
            </div>
          ))}
          {todos.length === 0 && (
            <div className="glass-card p-12 text-center">
              <p className="text-muted-foreground">No tasks found</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
