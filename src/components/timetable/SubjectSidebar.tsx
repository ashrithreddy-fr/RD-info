import { useMemo } from "react";
import { Subject, Faculty } from "@/contexts/DataContext";
import { GripVertical, BookOpen, FlaskConical } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface SubjectSidebarProps {
  subjects: Subject[];
  faculty: Faculty[];
  semester: string;
  section: string;
  onDragStart: (subject: Subject) => void;
  onDragEnd: () => void;
  onSubjectClick: (subject: Subject) => void;
  selectedSubjectId?: string;
}

const SUBJECT_CARD_COLORS = [
  { bg: "bg-primary/10", border: "border-primary/30", text: "text-primary", badge: "bg-primary/15" },
  { bg: "bg-accent/10", border: "border-accent/30", text: "text-accent", badge: "bg-accent/15" },
  { bg: "bg-warning/10", border: "border-warning/30", text: "text-warning", badge: "bg-warning/15" },
  { bg: "bg-destructive/10", border: "border-destructive/30", text: "text-destructive", badge: "bg-destructive/15" },
  { bg: "bg-success/10", border: "border-success/30", text: "text-success", badge: "bg-success/15" },
];

function getColorForIndex(i: number) {
  return SUBJECT_CARD_COLORS[i % SUBJECT_CARD_COLORS.length];
}

export function SubjectSidebar({ subjects, faculty, semester, section, onDragStart, onDragEnd, onSubjectClick, selectedSubjectId }: SubjectSidebarProps) {
  const filtered = useMemo(
    () => subjects.filter(s => s.semester === semester && s.sections.includes(section)),
    [subjects, semester, section]
  );

  const getFacultyNames = (ids: string[]) =>
    ids.map(id => faculty.find(f => f.id === id)?.name).filter(Boolean).join(", ");

  return (
    <div className="glass-card w-72 shrink-0 flex flex-col h-full">
      <div className="p-4 border-b border-border/40">
        <h3 className="font-display text-sm font-semibold text-foreground">Subjects</h3>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          Sem {semester} · Section {section}
        </p>
      </div>

      <ScrollArea className="flex-1 p-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="h-8 w-8 text-muted-foreground/40 mb-2" />
            <p className="text-xs text-muted-foreground">No subjects available for this semester</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((sub, i) => {
              const c = getColorForIndex(i);
              const facNames = getFacultyNames(sub.assignedFaculty);
              return (
                <div
                  key={sub.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("subject-id", sub.id);
                    e.dataTransfer.effectAllowed = "copy";
                    onDragStart(sub);
                  }}
                  onDragEnd={onDragEnd}
                  onClick={() => onSubjectClick(sub)}
                  className={`${c.bg} ${c.border} border rounded-xl p-3 cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-md hover:scale-[1.02] select-none group ${selectedSubjectId === sub.id ? "ring-2 ring-primary/50 shadow-lg scale-[1.02]" : ""}`}
                >
                  <div className="flex items-start gap-2">
                    <GripVertical className="h-4 w-4 text-muted-foreground/40 mt-0.5 shrink-0 group-hover:text-muted-foreground/70 transition-colors" />
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-bold ${c.text} truncate`}>{sub.code}</p>
                      <p className="text-[10px] text-muted-foreground truncate mt-0.5">{sub.name}</p>
                      {facNames && (
                        <p className="text-[10px] text-muted-foreground/70 truncate mt-1">{facNames}</p>
                      )}
                      <div className="flex items-center gap-1.5 mt-2">
                        <span className={`${c.badge} ${c.text} inline-flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider rounded px-1.5 py-0.5`}>
                          {sub.type === "Lab" ? <FlaskConical className="h-2.5 w-2.5" /> : <BookOpen className="h-2.5 w-2.5" />}
                          {sub.type}
                        </span>
                        {sub.type === "Lab" && (
                          <span className="text-[9px] text-muted-foreground">2-3 periods</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
