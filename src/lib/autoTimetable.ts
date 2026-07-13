import { Faculty, Subject, TimetableEntry } from "@/contexts/DataContext";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PERIODS = [1, 2, 3, 4, 5, 6];

interface ConflictInfo {
  type: "faculty_clash" | "section_clash";
  message: string;
}

export function detectConflicts(
  timetable: TimetableEntry[],
  day: string,
  period: number,
  facultyId: string,
  section: string,
  semester: string,
  excludeId?: string
): ConflictInfo[] {
  const conflicts: ConflictInfo[] = [];
  const relevant = timetable.filter(e => e.day === day && e.id !== excludeId);

  // Check if faculty is already scheduled at this time (any section)
  const facultyClash = relevant.find(e => {
    const start = e.period;
    const end = e.type === "Lab" && e.labDuration ? start + e.labDuration - 1 : start;
    return e.facultyId === facultyId && period >= start && period <= end;
  });
  if (facultyClash) {
    conflicts.push({ type: "faculty_clash", message: `Faculty already assigned at ${day} Period ${period}` });
  }

  // Check if section is already booked at this time
  const sectionClash = relevant.find(e => {
    const start = e.period;
    const end = e.type === "Lab" && e.labDuration ? start + e.labDuration - 1 : start;
    return e.section === section && e.semester === semester && period >= start && period <= end;
  });
  if (sectionClash) {
    conflicts.push({ type: "section_clash", message: `Section ${section} already has a class at ${day} Period ${period}` });
  }

  return conflicts;
}

export function isSlotFree(
  timetable: TimetableEntry[],
  day: string,
  period: number,
  facultyId: string,
  section: string,
  semester: string,
  duration: number = 1
): boolean {
  for (let p = period; p < period + duration; p++) {
    if (p > 6) return false;
    const conflicts = detectConflicts(timetable, day, p, facultyId, section, semester);
    if (conflicts.length > 0) return false;
  }
  return true;
}

export interface AutoGenerateOptions {
  labBlockSize?: number;           // periods per lab block (2 or 3)
  preferredDays?: string[];        // restrict scheduling to these days
  avoidPeriods?: number[];         // periods to avoid (e.g., last period)
  theorySlotsPerWeek?: number;     // target slots/week for theory subjects
  labSlotsPerWeek?: number;        // target lab blocks/week
  conflictTolerance?: "strict" | "relaxed"; // relaxed allows over-workload by 1 hr
  maxPerDayPerSubject?: number;    // cap repeats of same subject in a day
}

export function autoGenerateTimetable(
  subjects: Subject[],
  faculty: Faculty[],
  existingTimetable: TimetableEntry[],
  semester: string,
  section: string,
  options: AutoGenerateOptions = {}
): { entries: Omit<TimetableEntry, "id">[]; warnings: string[] } {
  const {
    labBlockSize = 2,
    preferredDays = DAYS,
    avoidPeriods = [],
    theorySlotsPerWeek = 3,
    labSlotsPerWeek = 1,
    conflictTolerance = "strict",
    maxPerDayPerSubject = 1,
  } = options;

  const allowedDays = preferredDays.length ? preferredDays : DAYS;
  const entries: Omit<TimetableEntry, "id">[] = [];
  const warnings: string[] = [];

  const virtualTimetable: TimetableEntry[] = [...existingTimetable];

  const facultyHoursUsed: Record<string, number> = {};
  existingTimetable.forEach(e => {
    const dur = e.type === "Lab" && e.labDuration ? e.labDuration : 1;
    facultyHoursUsed[e.facultyId] = (facultyHoursUsed[e.facultyId] || 0) + dur;
  });

  const relevantSubjects = subjects.filter(
    s => s.semester === semester && s.sections.includes(section)
  );

  const sorted = [...relevantSubjects].sort((a, b) => {
    if (a.type === "Lab" && b.type !== "Lab") return -1;
    if (a.type !== "Lab" && b.type === "Lab") return 1;
    return 0;
  });

  for (const sub of sorted) {
    if (sub.assignedFaculty.length === 0) {
      warnings.push(`${sub.code}: No faculty assigned, skipped`);
      continue;
    }

    const duration = sub.type === "Lab" ? labBlockSize : 1;
    const targetSlots = sub.type === "Lab" ? labSlotsPerWeek : theorySlotsPerWeek;
    let assigned = 0;
    const perDayCount: Record<string, number> = {};

    const sortedFaculty = sub.assignedFaculty
      .map(fId => faculty.find(f => f.id === fId))
      .filter(Boolean)
      .sort((a, b) => {
        const aUsed = facultyHoursUsed[a!.id] || 0;
        const bUsed = facultyHoursUsed[b!.id] || 0;
        return (aUsed / a!.maxHours) - (bUsed / b!.maxHours);
      });

    for (const fac of sortedFaculty) {
      if (!fac || assigned >= targetSlots) break;

      const currentUsed = facultyHoursUsed[fac.id] || 0;
      const cap = conflictTolerance === "relaxed" ? fac.maxHours + 1 : fac.maxHours;
      if (currentUsed + duration > cap) {
        warnings.push(`${sub.code}: ${fac.name} at workload limit, trying next faculty`);
        continue;
      }

      const shuffledDays = [...allowedDays].sort(() => Math.random() - 0.5);

      for (const day of shuffledDays) {
        if (assigned >= targetSlots) break;
        if ((perDayCount[day] || 0) >= maxPerDayPerSubject) continue;

        const maxPeriod = 6 - duration + 1;
        for (let p = 1; p <= maxPeriod; p++) {
          if (assigned >= targetSlots) break;

          // Skip if any period in this block is in avoidPeriods
          let blockedByAvoid = false;
          for (let i = 0; i < duration; i++) {
            if (avoidPeriods.includes(p + i)) { blockedByAvoid = true; break; }
          }
          if (blockedByAvoid) continue;

          if (isSlotFree(virtualTimetable, day, p, fac.id, section, semester, duration)) {
            const entry: Omit<TimetableEntry, "id"> = {
              day, period: p, section, semester,
              facultyId: fac.id,
              subjectId: sub.id,
              type: sub.type,
              labDuration: sub.type === "Lab" ? duration : undefined,
            };
            entries.push(entry);
            virtualTimetable.push({ ...entry, id: `auto_${Date.now()}_${Math.random()}` });
            facultyHoursUsed[fac.id] = (facultyHoursUsed[fac.id] || 0) + duration;
            perDayCount[day] = (perDayCount[day] || 0) + 1;
            assigned++;
            break;
          }
        }
      }
    }

    if (assigned === 0) {
      warnings.push(`${sub.code}: Could not find any free slot`);
    } else if (assigned < targetSlots) {
      warnings.push(`${sub.code}: Only ${assigned}/${targetSlots} slots assigned`);
    }
  }


  return { entries, warnings };
}
