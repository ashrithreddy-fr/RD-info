import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { format, isSameDay } from "date-fns";
import { Calendar } from "@/components/ui/calendar";

const TYPE_COLORS: Record<string, string> = {
  holiday: "bg-success/15 text-success",
  exam: "bg-destructive/15 text-destructive",
  event: "bg-primary/15 text-primary",
  deadline: "bg-warning/15 text-warning",
  meeting: "bg-primary/15 text-primary",
  assignment: "bg-accent/15 text-accent",
};

interface CalEvent {
  id: string;
  title: string;
  event_type: string;
  start_date: string;
  end_date: string | null;
  description: string | null;
}

export default function StudentCalendar() {
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  useEffect(() => {
    (async () => {
      const { data: calData } = await supabase.from("calendar_events").select("*").order("start_date");
      const demoEvents: CalEvent[] = JSON.parse(localStorage.getItem("demo_calendar_events") || "[]");
      const { data: dbAssignments } = await supabase.from("assignments").select("*");
      const demoAssignments = JSON.parse(localStorage.getItem("demo_assignments") || "[]");
      const idSet = new Set((dbAssignments || []).map((a: any) => a.id));
      const allAssign = [...(dbAssignments || []), ...demoAssignments.filter((a: any) => !idSet.has(a.id))];
      const assignmentEvents: CalEvent[] = allAssign.map((a: any) => ({
        id: `assignment-${a.id}`,
        title: `Assignment: ${a.title}`,
        event_type: "assignment",
        start_date: a.due_date,
        end_date: null,
        description: `${a.subject}${a.class_section ? ` • Section ${a.class_section}` : ""}`,
      }));
      setEvents([...demoEvents, ...(calData || []), ...assignmentEvents]);
    })();
  }, []);

  const eventsOnDate = selectedDate ? events.filter(e => isSameDay(new Date(e.start_date), selectedDate)) : [];

  // Highlight dates with events
  const eventDates = events.map(e => new Date(e.start_date));

  return (
    <AppLayout requiredRole="student">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Academic Calendar</h1>
          <p className="text-muted-foreground mt-1">Events, exams & holidays</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card p-4 flex justify-center">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="pointer-events-auto"
              modifiers={{ event: eventDates }}
              modifiersClassNames={{ event: "bg-primary/20 rounded-full font-bold" }}
            />
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {selectedDate ? format(selectedDate, "MMMM d, yyyy") : "Select a date"}
            </h2>
            {eventsOnDate.length === 0 && <p className="text-sm text-muted-foreground">No events on this date</p>}
            {eventsOnDate.map(ev => (
              <div key={ev.id} className="glass-card p-4 flex items-center gap-3">
                <div className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase ${TYPE_COLORS[ev.event_type] || "bg-muted text-muted-foreground"}`}>
                  {ev.event_type}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{ev.title}</p>
                  {ev.description && <p className="text-xs text-muted-foreground">{ev.description}</p>}
                </div>
              </div>
            ))}

            {/* Upcoming events */}
            <h3 className="font-display text-sm font-semibold text-foreground mt-6">Upcoming Events</h3>
            {events.filter(e => new Date(e.start_date) >= new Date()).slice(0, 5).map(ev => (
              <div key={ev.id} className="glass-card p-3 flex items-center gap-3">
                <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${TYPE_COLORS[ev.event_type] || "bg-muted text-muted-foreground"}`}>
                  {ev.event_type}
                </div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-foreground">{ev.title}</p>
                </div>
                <p className="text-[10px] text-muted-foreground">{format(new Date(ev.start_date), "MMM d")}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
