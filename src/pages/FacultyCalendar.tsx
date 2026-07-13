import { useState, useEffect } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const EVENT_TYPES = ["holiday", "exam", "event", "deadline", "meeting"] as const;
const TYPE_COLORS: Record<string, string> = {
  holiday: "bg-success/15 text-success",
  exam: "bg-destructive/15 text-destructive",
  event: "bg-primary/15 text-primary",
  deadline: "bg-warning/15 text-warning",
  meeting: "bg-primary/15 text-primary",
};

interface CalEvent {
  id: string;
  title: string;
  description: string | null;
  event_type: string;
  start_date: string;
  end_date: string | null;
  class_section: string | null;
  _isDemo?: boolean;
}

export default function FacultyCalendar() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", event_type: "event" as string, start_date: "", end_date: "", class_section: "" });

  const isDemoMode = () => !!localStorage.getItem("demo_user");

  const fetch_ = async () => {
    const demoEvents: CalEvent[] = JSON.parse(localStorage.getItem("demo_calendar_events") || "[]").map((e: CalEvent) => ({ ...e, _isDemo: true }));
    const { data } = await supabase.from("calendar_events").select("*").order("start_date", { ascending: true });
    setEvents([...demoEvents, ...(data || [])]);
  };

  useEffect(() => { fetch_(); }, []);

  const handleAdd = async () => {
    if (!user || !form.title.trim() || !form.start_date) {
      toast.error("Please fill in title and start date");
      return;
    }

    if (isDemoMode()) {
      const newEvent: CalEvent = {
        id: crypto.randomUUID(),
        title: form.title,
        description: form.description || null,
        event_type: form.event_type,
        start_date: form.start_date,
        end_date: form.end_date || null,
        class_section: form.class_section || null,
      };
      const existing = JSON.parse(localStorage.getItem("demo_calendar_events") || "[]");
      localStorage.setItem("demo_calendar_events", JSON.stringify([newEvent, ...existing]));
      toast.success("Event created!");
      setForm({ title: "", description: "", event_type: "event", start_date: "", end_date: "", class_section: "" });
      setShowForm(false);
      fetch_();
      return;
    }

    const { error } = await supabase.from("calendar_events").insert({
      title: form.title,
      description: form.description || null,
      event_type: form.event_type,
      start_date: form.start_date,
      end_date: form.end_date || null,
      class_section: form.class_section || null,
      created_by: user.id,
    });
    if (error) {
      if (error.message.includes("row-level security") || error.message.includes("violates")) {
        toast.error("Permission denied. Please check your role permissions.");
      } else {
        toast.error(error.message);
      }
      return;
    }
    toast.success("Event created!");
    setForm({ title: "", description: "", event_type: "event", start_date: "", end_date: "", class_section: "" });
    setShowForm(false);
    fetch_();
  };

  const handleDelete = async (ev: CalEvent) => {
    if (!confirm(`Are you sure you want to remove "${ev.title}"?`)) return;

    if (ev._isDemo || isDemoMode()) {
      const existing: CalEvent[] = JSON.parse(localStorage.getItem("demo_calendar_events") || "[]");
      localStorage.setItem("demo_calendar_events", JSON.stringify(existing.filter(e => e.id !== ev.id)));
      toast.success("Event removed!");
      fetch_();
      return;
    }

    const { error } = await supabase.from("calendar_events").delete().eq("id", ev.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Event removed!");
    fetch_();
  };

  return (
    <AppLayout requiredRole={["faculty", "teacher"]}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Academic Calendar</h1>
            <p className="text-muted-foreground mt-1">Manage events, holidays & exams</p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="glass-button bg-primary text-primary-foreground flex items-center gap-2">
            <Plus className="h-4 w-4" /> Add Event
          </button>
        </div>

        {showForm && (
          <div className="glass-card p-6 fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Title</label>
                <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="glass-input w-full" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Type</label>
                <select value={form.event_type} onChange={e => setForm(p => ({ ...p, event_type: e.target.value }))} className="glass-input w-full">
                  {EVENT_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Section (optional)</label>
                <input value={form.class_section} onChange={e => setForm(p => ({ ...p, class_section: e.target.value }))} className="glass-input w-full" placeholder="A" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Start Date</label>
                <input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} className="glass-input w-full" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">End Date</label>
                <input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))} className="glass-input w-full" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Description</label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} className="glass-input w-full h-16 resize-none" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowForm(false)} className="glass-button bg-muted text-muted-foreground">Cancel</button>
              <button onClick={handleAdd} className="glass-button bg-primary text-primary-foreground">Add Event</button>
            </div>
          </div>
        )}

        <div className="space-y-3">
          {events.map(ev => (
            <div key={ev.id} className="glass-card p-4 flex items-center gap-4 group">
              <div className={`px-3 py-1 rounded-lg text-xs font-bold uppercase ${TYPE_COLORS[ev.event_type] || "bg-muted text-muted-foreground"}`}>
                {ev.event_type}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground">{ev.title}</p>
                <p className="text-xs text-muted-foreground">{format(new Date(ev.start_date), "MMM d, yyyy")}{ev.end_date ? ` — ${format(new Date(ev.end_date), "MMM d, yyyy")}` : ""}</p>
              </div>
              {ev.class_section && <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-lg">Sec {ev.class_section}</span>}
              <button
                onClick={() => handleDelete(ev)}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-destructive/10 text-destructive"
                title="Remove event"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {events.length === 0 && (
            <div className="glass-card p-12 text-center">
              <p className="text-muted-foreground">No events yet</p>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
