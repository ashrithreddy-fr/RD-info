import { useMemo } from "react";
import { Subject, Faculty, TimetableEntry } from "@/contexts/DataContext";
import { X, User, Clock, BookOpen } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FacultySelectionPanelProps {
  subject: Subject;
  faculty: Faculty[];
  timetable: TimetableEntry[];
  section: string;
  semester: string;
  onSelectFaculty: (facultyId: string) => void;
  onClose: () => void;
}

interface FacultyWorkload {
  faculty: Faculty;
  sectionHours: number;
  totalAssigned: number;
  remaining: number;
  status: "available" | "near-limit" | "overloaded";
  sectionBreakdown: { section: string; hours: number }[];
}

function getStatusColor(status: FacultyWorkload["status"]) {
  switch (status) {
    case "available": return { bg: "bg-success/10", border: "border-success/30", text: "text-success", badge: "bg-success/15" };
    case "near-limit": return { bg: "bg-warning/10", border: "border-warning/30", text: "text-warning", badge: "bg-warning/15" };
    case "overloaded": return { bg: "bg-destructive/10", border: "border-destructive/30", text: "text-destructive", badge: "bg-destructive/15" };
  }
}

function getStatusLabel(status: FacultyWorkload["status"]) {
  switch (status) {
    case "available": return "Available";
    case "near-limit": return "Near Limit";
    case "overloaded": return "Overloaded";
  }
}

export function FacultySelectionPanel({
  subject, faculty, timetable, section, semester, onSelectFaculty, onClose,
}: FacultySelectionPanelProps) {
  const subjectDuration = subject.type === "Lab" ? 2 : 1;

  const facultyWorkloads = useMemo<FacultyWorkload[]>(() => {
    const mapped = subject.assignedFaculty
      .map(id => faculty.find(f => f.id === id))
      .filter(Boolean) as Faculty[];

    return mapped.map(fac => {
      // Get all timetable entries for this faculty
      const facEntries = timetable.filter(e => e.facultyId === fac.id);

      // Section breakdown
      const sectionMap = new Map<string, number>();
      facEntries.forEach(e => {
        const hrs = e.type === "Lab" && e.labDuration ? e.labDuration : 1;
        sectionMap.set(e.section, (sectionMap.get(e.section) || 0) + hrs);
      });

      const sectionBreakdown = Array.from(sectionMap.entries()).map(([sec, hours]) => ({ section: sec, hours }));
      const totalAssigned = facEntries.reduce((sum, e) => sum + (e.type === "Lab" && e.labDuration ? e.labDuration : 1), 0);
      const sectionHours = sectionMap.get(section) || 0;
      const remaining = fac.maxHours - totalAssigned;

      const ratio = totalAssigned / fac.maxHours;
      let status: FacultyWorkload["status"] = "available";
      if (remaining < subjectDuration) status = "overloaded";
      else if (ratio >= 0.75) status = "near-limit";

      return { faculty: fac, sectionHours, totalAssigned, remaining, status, sectionBreakdown };
    });
  }, [subject, faculty, timetable, section, subjectDuration]);

  return (
    <div className="w-80 shrink-0 glass-card-solid flex flex-col h-full slide-in-right">
      {/* Header */}
      <div className="p-4 border-b border-border/40 flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary shrink-0" />
            <h3 className="font-display text-sm font-semibold text-foreground truncate">{subject.code}</h3>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{subject.name}</p>
          <p className="text-[10px] text-muted-foreground mt-1">
            {subject.type} · {subjectDuration} period{subjectDuration > 1 ? "s" : ""}
          </p>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors shrink-0">
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      </div>

      <div className="px-4 py-2 border-b border-border/20">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Select Faculty · Sem {semester} · Sec {section}
        </p>
      </div>

      {/* Faculty List */}
      <ScrollArea className="flex-1 p-3">
        {facultyWorkloads.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <User className="h-8 w-8 text-muted-foreground/40 mb-2" />
            <p className="text-xs text-muted-foreground">No faculty assigned to this subject</p>
          </div>
        ) : (
          <div className="space-y-3">
            {facultyWorkloads.map(fw => {
              const c = getStatusColor(fw.status);
              const pct = Math.min((fw.totalAssigned / fw.faculty.maxHours) * 100, 100);
              const disabled = fw.status === "overloaded";

              return (
                <button
                  key={fw.faculty.id}
                  disabled={disabled}
                  onClick={() => onSelectFaculty(fw.faculty.id)}
                  className={`w-full text-left ${c.bg} ${c.border} border rounded-xl p-3 transition-all duration-200 ${
                    disabled
                      ? "opacity-60 cursor-not-allowed"
                      : "hover:shadow-md hover:scale-[1.01] cursor-pointer active:scale-[0.99]"
                  }`}
                >
                  {/* Name & Designation */}
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-foreground truncate">{fw.faculty.name}</p>
                      <p className="text-[10px] text-muted-foreground">{fw.faculty.designation}</p>
                    </div>
                    <span className={`${c.badge} ${c.text} text-[9px] font-semibold uppercase tracking-wider rounded px-1.5 py-0.5 shrink-0`}>
                      {getStatusLabel(fw.status)}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-2">
                    <div className="flex justify-between text-[10px] mb-1">
                      <span className="text-muted-foreground">Workload</span>
                      <span className={`font-semibold ${c.text}`}>{fw.totalAssigned} / {fw.faculty.maxHours} hrs</span>
                    </div>
                    <div className="progress-bar h-2">
                      <div
                        className={`progress-fill ${
                          fw.status === "available" ? "bg-success" :
                          fw.status === "near-limit" ? "bg-warning" : "bg-destructive"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Section Breakdown */}
                  {fw.sectionBreakdown.length > 0 && (
                    <div className="space-y-0.5 mb-2">
                      {fw.sectionBreakdown.map(sb => (
                        <div key={sb.section} className="flex justify-between text-[10px]">
                          <span className="text-muted-foreground">Section {sb.section}</span>
                          <span className="text-foreground font-medium">{sb.hours} hrs</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Remaining */}
                  <div className="flex items-center gap-1.5 pt-1 border-t border-border/20">
                    <Clock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground">
                      Remaining: <span className={`font-semibold ${c.text}`}>{fw.remaining} hrs</span>
                    </span>
                  </div>

                  {disabled && (
                    <p className="text-[9px] text-destructive mt-1.5 font-medium">
                      Not enough remaining workload capacity.
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
