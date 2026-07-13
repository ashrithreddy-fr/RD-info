import { useData } from "@/contexts/DataContext";
import { AppLayout } from "@/components/AppLayout";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PERIODS = [
  { num: 1, time: "8:45 - 9:45" },
  { num: 2, time: "9:45 - 10:45" },
  { num: 3, time: "11:00 - 12:00" },
  { num: 4, time: "12:00 - 1:00" },
  { num: 5, time: "2:00 - 2:50" },
  { num: 6, time: "2:50 - 3:40" },
];

export default function StudentTimetable() {
  const { timetable, getSubjectById, getFacultyById } = useData();

  // Auto-load based on student's profile (hardcoded for now since student profile doesn't have semester/section yet)
  const semester = "IV";
  const section = "A";

  const filtered = timetable.filter(e => e.semester === semester && e.section === section);
  const getEntry = (day: string, period: number) => filtered.find(e => e.day === day && e.period === period);
  const isLabContinuation = (day: string, period: number) =>
    filtered.some(e => e.day === day && e.type === "Lab" && e.labDuration && e.period < period && e.period + (e.labDuration - 1) >= period);

  return (
    <AppLayout requiredRole="student">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">My Timetable</h1>
          <p className="text-muted-foreground mt-1">Semester {semester} • Section {section}</p>
        </div>

        <div className="glass-card p-4 overflow-x-auto">
          <div className="min-w-[800px]">
            <div className="grid grid-cols-7 gap-2 mb-2">
              <div className="p-3 text-sm font-semibold text-muted-foreground">Day / Time</div>
              {PERIODS.map(p => (
                <div key={p.num} className="p-3 text-center">
                  <p className="text-xs font-semibold text-foreground">Period {p.num}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{p.time}</p>
                </div>
              ))}
            </div>

            {DAYS.map(day => (
              <div key={day} className="grid grid-cols-7 gap-2 mb-2">
                <div className="p-3 flex items-center text-sm font-semibold text-foreground">{day}</div>
                {PERIODS.map(p => {
                  const entry = getEntry(day, p.num);
                  const labCont = isLabContinuation(day, p.num);
                  if (labCont) return null;

                  const sub = entry ? getSubjectById(entry.subjectId) : null;
                  const fac = entry ? getFacultyById(entry.facultyId) : null;
                  const isLab = entry?.type === "Lab";
                  const colSpan = isLab && entry?.labDuration ? entry.labDuration : 1;

                  return (
                    <div
                      key={p.num}
                      className={`rounded-xl p-2 min-h-[72px] border ${
                        entry
                          ? isLab ? "bg-accent/10 border-accent/30" : "bg-primary/8 border-primary/20"
                          : "bg-muted/20 border-border/30"
                      }`}
                      style={colSpan > 1 ? { gridColumn: `span ${colSpan}` } : undefined}
                    >
                      {entry && (
                        <div>
                          <p className="text-xs font-bold text-foreground">{sub?.code}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{fac?.name}</p>
                          {isLab && <span className="inline-block mt-1 text-[9px] font-semibold text-accent uppercase tracking-wider bg-accent/15 rounded px-1.5 py-0.5">Lab</span>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
