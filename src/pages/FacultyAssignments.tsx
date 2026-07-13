import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Clock, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const SECTIONS = ["A", "B", "C", "D", "E"];
const SUBJECTS = ["DAA", "DCN", "WT", "TOC", "OE I", "P&T", "TDPCL", "EE", "DBMS Lab"];

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  class_section: string;
  due_date: string;
  total_marks: number | null;
}

export default function FacultyAssignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", subject: SUBJECTS[0], class_section: SECTIONS[0], due_date: "", total_marks: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isDemoUser = !!localStorage.getItem("demo_user");

  const fetchAssignments = async () => {
    if (!user) return;
    // For demo users, load from localStorage
    if (isDemoUser) {
      const saved = localStorage.getItem(`assignments_${user.id}`);
      setAssignments(saved ? JSON.parse(saved) : []);
      return;
    }
    const { data } = await supabase.from("assignments").select("*").eq("created_by", user.id).order("created_at", { ascending: false });
    setAssignments(data || []);
  };

  useEffect(() => { fetchAssignments(); }, [user]);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = "Title is required";
    if (!form.due_date) errs.due_date = "Due date is required";
    if (form.due_date && new Date(form.due_date) < new Date()) errs.due_date = "Due date must be in the future";
    if (form.total_marks && (isNaN(Number(form.total_marks)) || Number(form.total_marks) <= 0)) errs.total_marks = "Enter a valid number";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleAdd = async () => {
    if (!user || !validate()) return;

    const newAssignment: Assignment = {
      id: crypto.randomUUID(),
      title: form.title.trim(),
      description: form.description.trim() || null,
      subject: form.subject,
      class_section: form.class_section,
      due_date: new Date(form.due_date).toISOString(),
      total_marks: form.total_marks ? Number(form.total_marks) : null,
    };

    if (isDemoUser) {
      // Store in localStorage for demo users
      const updated = [newAssignment, ...assignments];
      localStorage.setItem(`assignments_${user.id}`, JSON.stringify(updated));
      // Also store in a shared key so students can see them
      const shared = JSON.parse(localStorage.getItem("demo_assignments") || "[]");
      shared.unshift(newAssignment);
      localStorage.setItem("demo_assignments", JSON.stringify(shared));
      setAssignments(updated);
      toast.success("Assignment created successfully!");
    } else {
      const { error } = await supabase.from("assignments").insert({
        ...newAssignment,
        created_by: user.id,
      });
      if (error) {
        if (error.message.includes("row-level security") || error.message.includes("violates")) {
          toast.error("Permission denied. Please make sure you're logged in with the correct role.");
        } else {
          toast.error(error.message);
        }
        return;
      }
      toast.success("Assignment created successfully!");
      fetchAssignments();
    }

    setForm({ title: "", description: "", subject: SUBJECTS[0], class_section: SECTIONS[0], due_date: "", total_marks: "" });
    setErrors({});
    setShowForm(false);
  };

  return (
    <AppLayout requiredRole={["faculty", "teacher"]}>
      <div className="space-y-6">
        <div className="flex items-center justify-between animate-fade-in">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Assignments</h1>
            <p className="text-muted-foreground mt-1">Create and manage assignments</p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="glass-button bg-primary text-primary-foreground flex items-center gap-2">
            <Plus className="h-4 w-4" /> New Assignment
          </button>
        </div>

        {showForm && (
          <div className="glass-card p-6 animate-fade-in">
            <h3 className="font-display text-lg font-semibold mb-4">New Assignment</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Title *</label>
                <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className={`glass-input w-full ${errors.title ? "border-destructive" : ""}`} placeholder="Assignment title" />
                {errors.title && <p className="text-xs text-destructive mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.title}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Description</label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="glass-input w-full h-20 resize-none" placeholder="Instructions..." />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Subject</label>
                <select value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} className="glass-input w-full">
                  {SUBJECTS.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Section</label>
                <select value={form.class_section} onChange={e => setForm(p => ({ ...p, class_section: e.target.value }))} className="glass-input w-full">
                  {SECTIONS.map(s => <option key={s} value={s}>Section {s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Due Date *</label>
                <input type="datetime-local" value={form.due_date} onChange={e => setForm(p => ({ ...p, due_date: e.target.value }))} className={`glass-input w-full ${errors.due_date ? "border-destructive" : ""}`} />
                {errors.due_date && <p className="text-xs text-destructive mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.due_date}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Total Marks</label>
                <input type="number" value={form.total_marks} onChange={e => setForm(p => ({ ...p, total_marks: e.target.value }))} className={`glass-input w-full ${errors.total_marks ? "border-destructive" : ""}`} placeholder="100" />
                {errors.total_marks && <p className="text-xs text-destructive mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.total_marks}</p>}
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => { setShowForm(false); setErrors({}); }} className="glass-button bg-muted text-muted-foreground">Cancel</button>
              <button onClick={handleAdd} className="glass-button bg-primary text-primary-foreground">Create Assignment</button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {assignments.length === 0 && (
            <div className="glass-card p-12 text-center animate-fade-in">
              <p className="text-muted-foreground">No assignments yet</p>
            </div>
          )}
          {assignments.map((a, i) => {
            const isPast = new Date(a.due_date) < new Date();
            return (
              <div key={a.id} className="glass-card p-4 flex items-start gap-4 animate-fade-in hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200" style={{ animationDelay: `${i * 60}ms`, animationFillMode: "backwards" }}>
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${isPast ? "bg-destructive/15 text-destructive" : "bg-accent/15 text-accent"}`}>
                  {a.subject.slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{a.subject} • Section {a.class_section} {a.total_marks ? `• ${a.total_marks} marks` : ""}</p>
                </div>
                <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground shrink-0">
                  <Clock className="h-3 w-3" />
                  {format(new Date(a.due_date), "MMM d, h:mm a")}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AppLayout>
  );
}
