import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle, Clock, Circle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface Todo {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  class_section: string;
  deadline: string;
  completed: boolean;
  completed_at: string | null;
  status_id: string | null;
}

const isDemoMode = () => !!localStorage.getItem("demo_user");

export default function StudentTodos() {
  const { user } = useAuth();
  const [todos, setTodos] = useState<Todo[]>([]);

  const fetchTodos = async () => {
    if (!user) return;

    // Merge DB todos with demo todos from localStorage
    let dbTodos: Todo[] = [];
    if (!isDemoMode()) {
      const { data: allTodos } = await supabase.from("todos").select("*").order("deadline", { ascending: true });
      if (allTodos) {
        const { data: statuses } = await supabase.from("todo_student_status").select("*").eq("student_id", user.id);
        const statusMap = new Map((statuses || []).map(s => [s.todo_id, s]));
        dbTodos = allTodos.map(t => {
          const st = statusMap.get(t.id);
          return { ...t, completed: st?.completed || false, completed_at: st?.completed_at || null, status_id: st?.id || null };
        });
      }
    }

    // Demo todos
    let demoTodos: Todo[] = [];
    try {
      const stored = JSON.parse(localStorage.getItem("demo_todos") || "[]");
      const demoStatuses = JSON.parse(localStorage.getItem("demo_todo_statuses") || "{}");
      demoTodos = stored.map((t: any) => ({
        ...t,
        completed: demoStatuses[t.id]?.completed || false,
        completed_at: demoStatuses[t.id]?.completed_at || null,
        status_id: null,
      }));
    } catch {}

    const existingIds = new Set(dbTodos.map(t => t.id));
    setTodos([...dbTodos, ...demoTodos.filter(t => !existingIds.has(t.id))]);
  };

  useEffect(() => { fetchTodos(); }, [user]);

  useEffect(() => {
    if (isDemoMode()) return;
    const channel = supabase.channel("todos-realtime").on("postgres_changes", { event: "*", schema: "public", table: "todos" }, () => fetchTodos()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const toggleComplete = async (todo: Todo) => {
    if (!user) return;
    const now = new Date().toISOString();

    if (isDemoMode()) {
      const statuses = JSON.parse(localStorage.getItem("demo_todo_statuses") || "{}");
      if (todo.completed) {
        delete statuses[todo.id];
      } else {
        statuses[todo.id] = { completed: true, completed_at: now };
      }
      localStorage.setItem("demo_todo_statuses", JSON.stringify(statuses));
      toast.success(todo.completed ? "Marked as pending" : "Marked as completed!");
      fetchTodos();
      return;
    }

    if (todo.status_id) {
      await supabase.from("todo_student_status").update({
        completed: !todo.completed,
        completed_at: !todo.completed ? now : null,
      }).eq("id", todo.status_id);
    } else {
      await supabase.from("todo_student_status").insert({
        todo_id: todo.id,
        student_id: user.id,
        completed: true,
        completed_at: now,
      });
    }
    toast.success(todo.completed ? "Marked as pending" : "Marked as completed!");
    fetchTodos();
  };

  const getStatusColor = (todo: Todo) => {
    const deadline = new Date(todo.deadline);
    const now = new Date();
    if (todo.completed && todo.completed_at) {
      return new Date(todo.completed_at) <= deadline ? "text-success" : "text-warning";
    }
    if (!todo.completed && deadline < now) return "text-destructive";
    return "text-primary";
  };

  const getStatusBg = (todo: Todo) => {
    const deadline = new Date(todo.deadline);
    const now = new Date();
    if (todo.completed && todo.completed_at) {
      return new Date(todo.completed_at) <= deadline ? "bg-success/15 text-success" : "bg-warning/15 text-warning";
    }
    if (!todo.completed && deadline < now) return "bg-destructive/15 text-destructive";
    return "bg-primary/15 text-primary";
  };

  const getLabel = (todo: Todo) => {
    const deadline = new Date(todo.deadline);
    const now = new Date();
    if (todo.completed && todo.completed_at) {
      return new Date(todo.completed_at) <= deadline ? "On Time" : "Late";
    }
    if (!todo.completed && deadline < now) return "Overdue";
    return "Pending";
  };

  return (
    <AppLayout requiredRole="student">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">My Tasks</h1>
          <p className="text-muted-foreground mt-1">View and complete assigned tasks</p>
        </div>

        <div className="space-y-3">
          {todos.map(todo => (
            <div key={todo.id} className={`glass-card p-4 flex items-start gap-4 transition-all hover:-translate-y-0.5 hover:shadow-lg duration-200 animate-fade-in ${todo.completed ? "opacity-70" : ""}`}>
              <button onClick={() => toggleComplete(todo)} className={`mt-0.5 shrink-0 ${getStatusColor(todo)}`}>
                {todo.completed ? <CheckCircle className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold text-foreground ${todo.completed ? "line-through" : ""}`}>{todo.title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{todo.subject} • Section {todo.class_section}</p>
                {todo.description && <p className="text-xs text-muted-foreground mt-1">{todo.description}</p>}
              </div>
              <div className="text-right shrink-0 space-y-1">
                <span className={`inline-block text-[11px] font-bold uppercase px-2 py-1 rounded-lg ${getStatusBg(todo)}`}>
                  {getLabel(todo)}
                </span>
                <p className="text-[10px] text-muted-foreground flex items-center gap-1 justify-end">
                  <Clock className="h-3 w-3" />
                  {format(new Date(todo.deadline), "MMM d, h:mm a")}
                </p>
              </div>
            </div>
          ))}
          {todos.length === 0 && (
            <div className="glass-card p-12 text-center">
              <p className="text-muted-foreground">No tasks assigned yet</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
