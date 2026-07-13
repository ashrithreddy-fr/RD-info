import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ReminderPrefs {
  enabled: boolean;
  leadHours: number; // notify when due within this many hours
}

const DEFAULT_PREFS: ReminderPrefs = { enabled: false, leadHours: 24 };

export function getReminderPrefs(userId?: string): ReminderPrefs {
  if (!userId) return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(`reminder_prefs_${userId}`);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveReminderPrefs(userId: string, prefs: ReminderPrefs) {
  localStorage.setItem(`reminder_prefs_${userId}`, JSON.stringify(prefs));
}

export function useReminderPrefs(userId?: string) {
  const [prefs, setPrefs] = useState<ReminderPrefs>(() => getReminderPrefs(userId));

  useEffect(() => {
    setPrefs(getReminderPrefs(userId));
  }, [userId]);

  const update = useCallback(
    async (next: Partial<ReminderPrefs>) => {
      if (!userId) return;
      const merged = { ...prefs, ...next };
      saveReminderPrefs(userId, merged);
      setPrefs(merged);
      if (merged.enabled && typeof Notification !== "undefined" && Notification.permission === "default") {
        try { await Notification.requestPermission(); } catch {}
      }
    },
    [prefs, userId]
  );

  return { prefs, update };
}

interface AssignmentLike {
  id: string;
  title: string;
  subject: string;
  due_date: string;
}

async function loadAssignments(): Promise<AssignmentLike[]> {
  const { data } = await supabase.from("assignments").select("id,title,subject,due_date");
  const db = data || [];
  const demo: AssignmentLike[] = JSON.parse(localStorage.getItem("demo_assignments") || "[]");
  const ids = new Set(db.map((a) => a.id));
  return [...db, ...demo.filter((a) => !ids.has(a.id))];
}

function notifiedKey(userId: string) {
  return `reminder_notified_${userId}`;
}

function getNotifiedSet(userId: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(notifiedKey(userId)) || "[]"));
  } catch {
    return new Set();
  }
}

function saveNotifiedSet(userId: string, set: Set<string>) {
  localStorage.setItem(notifiedKey(userId), JSON.stringify([...set]));
}

export function useAssignmentReminders(userId?: string, childLabel?: string) {
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const check = async () => {
      const prefs = getReminderPrefs(userId);
      if (!prefs.enabled) return;
      const assignments = await loadAssignments();
      if (cancelled) return;

      const now = Date.now();
      const windowMs = prefs.leadHours * 3600 * 1000;
      const notified = getNotifiedSet(userId);
      let changed = false;

      for (const a of assignments) {
        const due = new Date(a.due_date).getTime();
        const diff = due - now;
        if (diff <= 0 || diff > windowMs) continue;
        const key = `${a.id}:${prefs.leadHours}`;
        if (notified.has(key)) continue;

        const hoursLeft = Math.max(1, Math.round(diff / 3600000));
        const title = childLabel
          ? `${childLabel}: ${a.title} due in ${hoursLeft}h`
          : `${a.title} due in ${hoursLeft}h`;
        const body = `${a.subject} • ${new Date(a.due_date).toLocaleString()}`;

        toast(title, { description: body });
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try { new Notification(title, { body }); } catch {}
        }
        notified.add(key);
        changed = true;
      }
      if (changed) saveNotifiedSet(userId, notified);
    };

    check();
    const id = window.setInterval(check, 5 * 60 * 1000); // every 5 min
    return () => { cancelled = true; window.clearInterval(id); };
  }, [userId, childLabel]);
}
