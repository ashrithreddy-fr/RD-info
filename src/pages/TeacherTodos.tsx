import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Clock, ListTodo, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const SECTIONS = ["A", "B", "C", "D", "E"];
const SUBJECTS = ["DAA", "DCN", "WT", "TOC", "OE I", "P&T", "TDPCL", "EE", "DBMS Lab"];

interface Todo {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  class_section: string;
  deadline: string;
  created_at: string;
}

const isDemoMode = () => !!localStorage.getItem("demo_user");

export default function TeacherTodos() {
  const { user } = useAuth();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", subject: SUBJECTS[0], class_section: SECTIONS[0], deadline: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fetchTodos = async () => {
    if (!user) return;
    if (isDemoMode()) {
      try {
        const stored = JSON.parse(localStorage.getItem("demo_todos") || "[]");
        setTodos(stored.filter((t: Todo) => t.id));
      } catch { setTodos([]); }
      return;
    }
    const { data } = await supabase.from("todos").select("*").eq("assigned_by", user.id).order("created_at", { ascending: false });
    setTodos(data || []);
  };

  useEffect(() => { fetchTodos(); }, [user]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = "Title is required";
    if (!form.deadline) errs.deadline = "Deadline is required";
    if (form.deadline && new Date(form.deadline) < new Date()) errs.deadline = "Deadline must be in the future";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleAdd = async () => {
    if (!user || !validate()) return;

    if (isDemoMode()) {
      const newTodo: Todo = {
        id: crypto.randomUUID(),
        title: form.title.trim(),
        description: form.description.trim() || null,
        subject: form.subject,
        class_section: form.class_section,
        deadline: new Date(form.deadline).toISOString(),
        created_at: new Date().toISOString(),
      };
      const existing = JSON.parse(localStorage.getItem("demo_todos") || "[]");
      localStorage.setItem("demo_todos", JSON.stringify([newTodo, ...existing]));
      toast.success("Task assigned successfully!");
      setForm({ title: "", description: "", subject: SUBJECTS[0], class_section: SECTIONS[0], deadline: "" });
      setErrors({});
      setShowForm(false);
      fetchTodos();
      return;
    }

    const { error } = await supabase.from("todos").insert({
      title: form.title.trim(),
      description: form.description.trim() || null,
      subject: form.subject,
      class_section: form.class_section,
      deadline: new Date(form.deadline).toISOString(),
      assigned_by: user.id,
    });
    if (error) {
      if (error.message.includes("row-level security") || error.message.includes("violates")) {
        toast.error("Permission denied. Please make sure you're logged in with the correct role.");
      } else {
        toast.error(error.message);
      }
      return;
    }
    toast.success("Task assigned successfully!");
    setForm({ title: "", description: "", subject: SUBJECTS[0], class_section: SECTIONS[0], deadline: "" });
    setErrors({});
    setShowForm(false);
    fetchTodos();
  };

  return (
    <AppLayout requiredRole="teacher">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Assign Tasks</h1>
            <p className="text-muted-foreground mt-1">Create and manage student tasks</p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="glass-button bg-primary text-primary-foreground flex items-center gap-2">
            <Plus className="h-4 w-4" /> New Task
          </button>
        </div>

        {showForm && (
          <div className="glass-card p-6 fade-in">
            <h3 className="font-display text-lg font-semibold mb-4">New Task</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Title *</label>
                <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className={`glass-input w-full ${errors.title ? "border-destructive" : ""}`} placeholder="Complete Chapter 5 exercises" />
                {errors.title && <p className="text-xs text-destructive mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.title}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Description</label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="glass-input w-full h-20 resize-none" placeholder="Detailed instructions..." />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Subject</label>
                <select value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} className="glass-input w-full">
                  {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Section</label>
                <select value={form.class_section} onChange={e => setForm(p => ({ ...p, class_section: e.target.value }))} className="glass-input w-full">
                  {SECTIONS.map(s => <option key={s} value={s}>Section {s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Deadline *</label>
                <input type="datetime-local" value={form.deadline} onChange={e => setForm(p => ({ ...p, deadline: e.target.value }))} className={`glass-input w-full ${errors.deadline ? "border-destructive" : ""}`} />
                {errors.deadline && <p className="text-xs text-destructive mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.deadline}</p>}
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => { setShowForm(false); setErrors({}); }} className="glass-button bg-muted text-muted-foreground">Cancel</button>
              <button onClick={handleAdd} className="glass-button bg-primary text-primary-foreground">Assign Task</button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {todos.length === 0 && (
            <div className="glass-card p-12 text-center">
              <ListTodo className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No tasks assigned yet</p>
            </div>
          )}
          {todos.map(todo => {
            const isPast = new Date(todo.deadline) < new Date();
            return (
              <div key={todo.id} className="glass-card p-4 flex items-start gap-4 animate-fade-in hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${isPast ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary"}`}>
                  {todo.subject.slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{todo.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{todo.subject} • Section {todo.class_section}</p>
                  {todo.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{todo.description}</p>}
                </div>
                <div className="text-right shrink-0">
                  <div className={`flex items-center gap-1 text-xs font-medium ${isPast ? "text-destructive" : "text-muted-foreground"}`}>
                    <Clock className="h-3 w-3" />
                    {format(new Date(todo.deadline), "MMM d, h:mm a")}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
