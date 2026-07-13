import { Bell, BellOff } from "lucide-react";
import { useReminderPrefs } from "@/hooks/useAssignmentReminders";
import { toast } from "sonner";

interface Props {
  userId?: string;
}

const LEAD_OPTIONS = [
  { label: "1 hour", value: 1 },
  { label: "6 hours", value: 6 },
  { label: "24 hours", value: 24 },
  { label: "3 days", value: 72 },
  { label: "1 week", value: 168 },
];

export function ReminderSettings({ userId }: Props) {
  const { prefs, update } = useReminderPrefs(userId);

  const toggle = async () => {
    const next = !prefs.enabled;
    await update({ enabled: next });
    toast.success(next ? "Assignment reminders enabled" : "Reminders disabled");
  };

  return (
    <div className="glass-card p-3 flex items-center gap-3">
      <button
        onClick={toggle}
        className={`h-9 w-9 rounded-xl flex items-center justify-center transition-all ${
          prefs.enabled ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
        }`}
        title={prefs.enabled ? "Disable reminders" : "Enable reminders"}
      >
        {prefs.enabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
      </button>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground leading-tight">Due-date reminders</p>
        <p className="text-[11px] text-muted-foreground">
          {prefs.enabled ? `Alerting before each deadline` : "Off — turn on to get alerts before deadlines"}
        </p>
      </div>
      <select
        value={prefs.leadHours}
        onChange={(e) => update({ leadHours: Number(e.target.value) })}
        disabled={!prefs.enabled}
        className="glass-input text-xs py-1.5 px-2 disabled:opacity-50"
      >
        {LEAD_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label} before</option>
        ))}
      </select>
    </div>
  );
}
