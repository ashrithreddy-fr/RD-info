import { useState } from "react";
import { useData, Subject } from "@/contexts/DataContext";
import { AppLayout } from "@/components/AppLayout";
import { SubjectSidebar } from "@/components/timetable/SubjectSidebar";
import { TimetableGrid } from "@/components/timetable/TimetableGrid";
import { FacultySelectionPanel } from "@/components/timetable/FacultySelectionPanel";
import { toast } from "sonner";
import { autoGenerateTimetable, detectConflicts, AutoGenerateOptions } from "@/lib/autoTimetable";
import { Wand2, Settings2 } from "lucide-react";


const SEMESTERS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
const SECTIONS = ["A", "B", "C", "D", "E"];
const YEARS = ["I", "II", "III", "IV"];

export default function TimetableBuilder() {
  const { timetable, faculty, subjects, addTimetableEntry, removeTimetableEntry, getSubjectById, getFacultyById } = useData();
  const [year, setYear] = useState("II");
  const [semester, setSemester] = useState("IV");
  const [section, setSection] = useState("A");
  const [draggingSubject, setDraggingSubject] = useState<Subject | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [pendingCell, setPendingCell] = useState<{ day: string; period: number } | null>(null);

  // Modal state for manual add & faculty selection
  const [showModal, setShowModal] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{ day: string; period: number } | null>(null);
  const [newEntry, setNewEntry] = useState({ facultyId: "", subjectId: "", type: "Theory" as "Theory" | "Lab", labDuration: 2 });

  const handleCellClick = (day: string, period: number) => {
    setSelectedCell({ day, period });
    setNewEntry({ facultyId: "", subjectId: "", type: "Theory", labDuration: 2 });
    setShowModal(true);
  };

  const handleAdd = () => {
    if (!selectedCell || !newEntry.facultyId || !newEntry.subjectId) return;
    addTimetableEntry({
      day: selectedCell.day,
      period: selectedCell.period,
      section, semester,
      facultyId: newEntry.facultyId,
      subjectId: newEntry.subjectId,
      type: newEntry.type,
      labDuration: newEntry.type === "Lab" ? newEntry.labDuration : undefined,
    });
    setShowModal(false);
  };

  const checkWorkload = (facultyId: string, sub: Subject): boolean => {
    const fac = getFacultyById(facultyId);
    if (!fac) return false;
    const duration = sub.type === "Lab" ? 2 : 1;
    const facEntries = timetable.filter(e => e.facultyId === facultyId);
    const totalAssigned = facEntries.reduce((sum, e) => sum + (e.type === "Lab" && e.labDuration ? e.labDuration : 1), 0);
    const remaining = fac.maxHours - totalAssigned;

    if (remaining <= 0) {
      toast.error("Workload limit reached. This faculty cannot be assigned more hours.");
      return false;
    }
    if (remaining < duration) {
      toast.error("Assigning this will exceed the faculty's workload limit.");
      return false;
    }
    if (remaining - duration <= 1) {
      toast.warning(`${fac.name} is approaching workload limit (${totalAssigned + duration}/${fac.maxHours} hrs)`);
    }
    return true;
  };

  const handleDrop = (day: string, period: number, subjectId: string) => {
    const sub = getSubjectById(subjectId);
    if (!sub) return;

    // Conflict detection
    if (sub.assignedFaculty.length === 1) {
      const conflicts = detectConflicts(timetable, day, period, sub.assignedFaculty[0], section, semester);
      if (conflicts.length > 0) {
        toast.error("Conflict detected! " + conflicts.map(c => c.message).join(". "));
        return;
      }
      if (!checkWorkload(sub.assignedFaculty[0], sub)) return;
      addTimetableEntry({
        day, period, section, semester,
        facultyId: sub.assignedFaculty[0],
        subjectId,
        type: sub.type,
        labDuration: sub.type === "Lab" ? 2 : undefined,
      });
    } else {
      setPendingCell({ day, period });
      setSelectedSubject(sub);
    }
  };

  const [generating, setGenerating] = useState(false);
  const [showAutoOptions, setShowAutoOptions] = useState(false);
  const [autoOptions, setAutoOptions] = useState<AutoGenerateOptions>({
    labBlockSize: 2,
    preferredDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    avoidPeriods: [],
    theorySlotsPerWeek: 3,
    labSlotsPerWeek: 1,
    conflictTolerance: "strict",
    maxPerDayPerSubject: 1,
  });

  const runAutoGenerate = (opts: AutoGenerateOptions) => {
    setGenerating(true);
    setShowAutoOptions(false);
    setTimeout(() => {
      const { entries, warnings } = autoGenerateTimetable(subjects, faculty, timetable, semester, section, opts);
      entries.forEach(e => addTimetableEntry(e));
      if (warnings.length > 0) warnings.slice(0, 5).forEach(w => toast.warning(w));
      if (entries.length > 0) toast.success(`Auto-assigned ${entries.length} slots!`);
      else toast.info("No new slots could be assigned. Try relaxing constraints.");
      setGenerating(false);
    }, 500);
  };

  const handleAutoGenerate = () => runAutoGenerate(autoOptions);

  const toggleDay = (d: string) => {
    setAutoOptions(o => {
      const days = o.preferredDays || [];
      return { ...o, preferredDays: days.includes(d) ? days.filter(x => x !== d) : [...days, d] };
    });
  };
  const togglePeriod = (p: number) => {
    setAutoOptions(o => {
      const ap = o.avoidPeriods || [];
      return { ...o, avoidPeriods: ap.includes(p) ? ap.filter(x => x !== p) : [...ap, p] };
    });
  };


  const handleSubjectClick = (sub: Subject) => {
    setSelectedSubject(prev => prev?.id === sub.id ? null : sub);
    setPendingCell(null);
  };

  const handleFacultySelect = (facultyId: string) => {
    if (pendingCell && selectedSubject) {
      if (!checkWorkload(facultyId, selectedSubject)) return;
      addTimetableEntry({
        day: pendingCell.day,
        period: pendingCell.period,
        section, semester,
        facultyId,
        subjectId: selectedSubject.id,
        type: selectedSubject.type,
        labDuration: selectedSubject.type === "Lab" ? 2 : undefined,
      });
      setPendingCell(null);
      setSelectedSubject(null);
    }
  };

  return (
    <AppLayout requiredRole={["faculty", "teacher"]}>
      <div className="space-y-4 h-full flex flex-col">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Timetable Builder</h1>
            <p className="text-muted-foreground mt-1 text-sm">Drag subjects from the sidebar into the grid</p>
          </div>
          <div className="flex gap-3 flex-wrap items-center">
            <select value={year} onChange={e => setYear(e.target.value)} className="glass-input text-sm">
              {YEARS.map(y => <option key={y} value={y}>Year {y}</option>)}
            </select>
            <select value={semester} onChange={e => setSemester(e.target.value)} className="glass-input text-sm">
              {SEMESTERS.map(s => <option key={s} value={s}>Sem {s}</option>)}
            </select>
            <select value={section} onChange={e => setSection(e.target.value)} className="glass-input text-sm">
              {SECTIONS.map(s => <option key={s} value={s}>Sec {s}</option>)}
            </select>
            <button
              onClick={() => setShowAutoOptions(true)}
              className="glass-button bg-muted text-foreground flex items-center gap-2 text-sm"
              title="Smart options"
            >
              <Settings2 className="w-4 h-4" />
              Smart Options
            </button>
            <button
              onClick={handleAutoGenerate}
              disabled={generating}
              className="glass-button bg-primary text-primary-foreground flex items-center gap-2 text-sm disabled:opacity-60"
            >
              <Wand2 className="w-4 h-4" />
              {generating ? "Generating…" : "Auto Generate"}
            </button>

          </div>
        </div>

        {/* Main area: sidebar + grid */}
        <div className="flex gap-4 flex-1 min-h-0">
          <SubjectSidebar
            subjects={subjects}
            faculty={faculty}
            semester={semester}
            section={section}
            onDragStart={setDraggingSubject}
            onDragEnd={() => setDraggingSubject(null)}
            onSubjectClick={handleSubjectClick}
            selectedSubjectId={selectedSubject?.id}
          />
          <TimetableGrid
            timetable={timetable}
            semester={semester}
            section={section}
            getSubjectById={getSubjectById}
            getFacultyById={getFacultyById}
            onCellClick={handleCellClick}
            onRemoveEntry={removeTimetableEntry}
            onDrop={handleDrop}
            draggingSubject={draggingSubject}
          />
          {selectedSubject && (
            <FacultySelectionPanel
              subject={selectedSubject}
              faculty={faculty}
              timetable={timetable}
              section={section}
              semester={semester}
              onSelectFaculty={handleFacultySelect}
              onClose={() => { setSelectedSubject(null); setPendingCell(null); }}
            />
          )}
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-foreground/20 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowModal(false)}>
            <div className="glass-card-solid p-6 w-full max-w-md mx-4 fade-in" onClick={e => e.stopPropagation()}>
              <h3 className="font-display text-lg font-semibold text-foreground mb-4">
                Add Entry — {selectedCell?.day}, Period {selectedCell?.period}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Subject</label>
                  <select value={newEntry.subjectId} onChange={e => setNewEntry(p => ({ ...p, subjectId: e.target.value }))} className="glass-input w-full">
                    <option value="">Select subject</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Faculty</label>
                  <select value={newEntry.facultyId} onChange={e => setNewEntry(p => ({ ...p, facultyId: e.target.value }))} className="glass-input w-full">
                    <option value="">Select faculty</option>
                    {faculty.map(f => <option key={f.id} value={f.id}>{f.name} ({f.designation})</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Type</label>
                  <div className="flex gap-3">
                    <button type="button" onClick={() => setNewEntry(p => ({ ...p, type: "Theory" }))}
                      className={`glass-button flex-1 ${newEntry.type === "Theory" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>Theory</button>
                    <button type="button" onClick={() => setNewEntry(p => ({ ...p, type: "Lab" }))}
                      className={`glass-button flex-1 ${newEntry.type === "Lab" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"}`}>Lab</button>
                  </div>
                </div>
                {newEntry.type === "Lab" && (
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Duration (periods)</label>
                    <select value={newEntry.labDuration} onChange={e => setNewEntry(p => ({ ...p, labDuration: Number(e.target.value) }))} className="glass-input w-full">
                      <option value={2}>2 Periods</option>
                      <option value={3}>3 Periods</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowModal(false)} className="glass-button flex-1 bg-muted text-muted-foreground">Cancel</button>
                <button onClick={handleAdd} className="glass-button flex-1 bg-primary text-primary-foreground">Add Entry</button>
              </div>
            </div>
          </div>
        )}

        {/* Smart Auto Generate Options Modal */}
        {showAutoOptions && (
          <div className="fixed inset-0 bg-foreground/20 backdrop-blur-sm flex items-center justify-center z-50" onClick={() => setShowAutoOptions(false)}>
            <div className="glass-card-solid p-6 w-full max-w-lg mx-4 fade-in max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
              <h3 className="font-display text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                <Settings2 className="w-5 h-5" /> Smart Auto Generate
              </h3>
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Lab block size</label>
                    <select
                      value={autoOptions.labBlockSize}
                      onChange={e => setAutoOptions(o => ({ ...o, labBlockSize: Number(e.target.value) }))}
                      className="glass-input w-full"
                    >
                      <option value={2}>2 periods</option>
                      <option value={3}>3 periods</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Conflict tolerance</label>
                    <select
                      value={autoOptions.conflictTolerance}
                      onChange={e => setAutoOptions(o => ({ ...o, conflictTolerance: e.target.value as "strict" | "relaxed" }))}
                      className="glass-input w-full"
                    >
                      <option value="strict">Strict (respect all limits)</option>
                      <option value="relaxed">Relaxed (+1 hr over workload)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Theory slots/week</label>
                    <input
                      type="number" min={1} max={6}
                      value={autoOptions.theorySlotsPerWeek}
                      onChange={e => setAutoOptions(o => ({ ...o, theorySlotsPerWeek: Number(e.target.value) }))}
                      className="glass-input w-full"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Lab blocks/week</label>
                    <input
                      type="number" min={1} max={3}
                      value={autoOptions.labSlotsPerWeek}
                      onChange={e => setAutoOptions(o => ({ ...o, labSlotsPerWeek: Number(e.target.value) }))}
                      className="glass-input w-full"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Max same subject per day</label>
                    <input
                      type="number" min={1} max={3}
                      value={autoOptions.maxPerDayPerSubject}
                      onChange={e => setAutoOptions(o => ({ ...o, maxPerDayPerSubject: Number(e.target.value) }))}
                      className="glass-input w-full"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">Preferred days</label>
                  <div className="flex flex-wrap gap-2">
                    {["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"].map(d => {
                      const active = autoOptions.preferredDays?.includes(d);
                      return (
                        <button key={d} type="button" onClick={() => toggleDay(d)}
                          className={`glass-button text-xs px-3 py-1.5 ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                          {d.slice(0,3)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">Avoid periods</label>
                  <div className="flex flex-wrap gap-2">
                    {[1,2,3,4,5,6].map(p => {
                      const active = autoOptions.avoidPeriods?.includes(p);
                      return (
                        <button key={p} type="button" onClick={() => togglePeriod(p)}
                          className={`glass-button text-xs px-3 py-1.5 ${active ? "bg-destructive text-destructive-foreground" : "bg-muted text-muted-foreground"}`}>
                          P{p}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">Selected periods will be skipped when scheduling.</p>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setShowAutoOptions(false)} className="glass-button flex-1 bg-muted text-muted-foreground">Cancel</button>
                <button onClick={() => runAutoGenerate(autoOptions)} className="glass-button flex-1 bg-primary text-primary-foreground flex items-center justify-center gap-2">
                  <Wand2 className="w-4 h-4" /> Generate
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>

  );
}
