import { useState } from "react";
import { TimetableEntry, Subject, Faculty } from "@/contexts/DataContext";
import { X, Plus } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PERIODS = [
  { num: 1, time: "8:45 - 9:45" },
  { num: 2, time: "9:45 - 10:45" },
  { num: 3, time: "11:00 - 12:00" },
  { num: 4, time: "12:00 - 1:00" },
  { num: 5, time: "2:00 - 2:50" },
  { num: 6, time: "2:50 - 3:40" },
];

const SUBJECT_COLORS: Record<string, string> = {};
const getSubjectColor = (subjectId: string) => {
  if (!SUBJECT_COLORS[subjectId]) {
    const colors = [
      "bg-primary/10 border-primary/30 text-primary",
      "bg-accent/10 border-accent/30 text-accent",
      "bg-warning/10 border-warning/30 text-warning",
      "bg-destructive/10 border-destructive/30 text-destructive",
      "bg-success/10 border-success/30 text-success",
    ];
    SUBJECT_COLORS[subjectId] = colors[Object.keys(SUBJECT_COLORS).length % colors.length];
  }
  return SUBJECT_COLORS[subjectId];
};

interface TimetableGridProps {
  timetable: TimetableEntry[];
  semester: string;
  section: string;
  getSubjectById: (id: string) => Subject | undefined;
  getFacultyById: (id: string) => Faculty | undefined;
  onCellClick: (day: string, period: number) => void;
  onRemoveEntry: (id: string) => void;
  onDrop: (day: string, period: number, subjectId: string) => void;
  draggingSubject: Subject | null;
}

export function TimetableGrid({
  timetable, semester, section, getSubjectById, getFacultyById,
  onCellClick, onRemoveEntry, onDrop, draggingSubject,
}: TimetableGridProps) {
  const [dragOverCell, setDragOverCell] = useState<string | null>(null);

  const filtered = timetable.filter(e => e.semester === semester && e.section === section);
  const getEntry = (day: string, period: number) => filtered.find(e => e.day === day && e.period === period);
  const isLabContinuation = (day: string, period: number) =>
    filtered.some(e => e.day === day && e.type === "Lab" && e.labDuration && e.period < period && e.period + (e.labDuration - 1) >= period);

  const handleDragOver = (e: React.DragEvent, day: string, period: number) => {
    const entry = getEntry(day, period);
    if (entry || isLabContinuation(day, period)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setDragOverCell(`${day}-${period}`);
  };

  const handleDragLeave = () => setDragOverCell(null);

  const handleDrop = (e: React.DragEvent, day: string, period: number) => {
    e.preventDefault();
    setDragOverCell(null);
    const subjectId = e.dataTransfer.getData("subject-id");
    if (subjectId) onDrop(day, period, subjectId);
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="glass-card p-4 overflow-x-auto flex-1">
        <div className="min-w-[700px]">
          {/* Header */}
          <div className="grid grid-cols-7 gap-2 mb-2">
            <div className="p-3 text-sm font-semibold text-muted-foreground">Day / Time</div>
            {PERIODS.map(p => (
              <div key={p.num} className="p-3 text-center">
                <p className="text-xs font-semibold text-foreground">Period {p.num}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{p.time}</p>
              </div>
            ))}
          </div>

          {/* Rows */}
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
                const isDragOver = dragOverCell === `${day}-${p.num}`;
                const duration = isLab && entry?.labDuration ? `${entry.labDuration} periods` : "1 period";

                const cellContent = (
                  <div
                    key={p.num}
                    className={`timetable-cell relative cursor-pointer ${entry ? getSubjectColor(entry.subjectId) + " border" : "bg-muted/30"} ${isDragOver ? "ring-2 ring-primary/40 bg-primary/10 scale-[1.02]" : ""} transition-all duration-200 hover:shadow-md`}
                    style={colSpan > 1 ? { gridColumn: `span ${colSpan}` } : undefined}
                    onClick={() => !entry && onCellClick(day, p.num)}
                    onDragOver={e => handleDragOver(e, day, p.num)}
                    onDragLeave={handleDragLeave}
                    onDrop={e => handleDrop(e, day, p.num)}
                  >
                    {entry ? (
                      <div className="relative">
                        <button
                          onClick={e => { e.stopPropagation(); onRemoveEntry(entry.id); }}
                          className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-card border border-border flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3 text-muted-foreground" />
                        </button>
                        <p className="text-xs font-bold">{sub?.code}</p>
                        <p className="text-[10px] opacity-80 mt-0.5">{fac?.name}</p>
                        {isLab && (
                          <span className="inline-block mt-1 text-[9px] font-semibold uppercase tracking-wider bg-accent/20 rounded px-1.5 py-0.5">Lab</span>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-full opacity-0 hover:opacity-40 transition-opacity">
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                );

                if (entry && sub && fac) {
                  return (
                    <Tooltip key={p.num}>
                      <TooltipTrigger asChild>
                        {cellContent}
                      </TooltipTrigger>
                      <TooltipContent className="space-y-1 max-w-[200px]">
                        <p className="font-semibold text-sm">{sub.name}</p>
                        <p className="text-xs text-muted-foreground">Faculty: {fac.name}</p>
                        <p className="text-xs text-muted-foreground">Duration: {duration}</p>
                        <p className="text-xs text-muted-foreground">Type: {entry.type}</p>
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                return cellContent;
              })}
            </div>
          ))}
        </div>
      </div>
    </TooltipProvider>
  );
}
