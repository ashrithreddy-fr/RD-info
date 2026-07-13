import { useState, useMemo } from "react";
import { useData } from "@/contexts/DataContext";
import { AppLayout } from "@/components/AppLayout";
import { Search, Plus, Check, BookOpen, X } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function SubjectsSections() {
  const { subjects, faculty, addSubject, assignFacultyToSubject, removeSectionFromSubject, getTimetableEntriesForSubjectSection } = useData();
  const [search, setSearch] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedFacultyIds, setSelectedFacultyIds] = useState<string[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSubject, setNewSubject] = useState({ name: "", code: "", semester: "IV", sections: [] as string[], type: "Theory" as "Theory" | "Lab", assignedFaculty: [] as string[] });

  // Confirmation dialog state
  const [confirmRemove, setConfirmRemove] = useState<{ subjectId: string; section: string; count: number } | null>(null);

  const filteredSubjects = useMemo(() => {
    if (!search) return subjects;
    const q = search.toLowerCase();
    return subjects.filter(s => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q));
  }, [subjects, search]);

  const selectedSubject = subjects.find(s => s.id === selectedSubjectId);

  const matchingFaculty = useMemo(() => {
    if (!selectedSubject) return faculty;
    return faculty.filter(f => f.subjects.some(s => s === selectedSubject.code || s === selectedSubject.name));
  }, [selectedSubject, faculty]);

  const handleSelectSubject = (id: string) => {
    setSelectedSubjectId(id);
    const sub = subjects.find(s => s.id === id);
    setSelectedFacultyIds(sub?.assignedFaculty || []);
  };

  const toggleFaculty = (fId: string) => {
    setSelectedFacultyIds(prev => prev.includes(fId) ? prev.filter(x => x !== fId) : [...prev, fId]);
  };

  const handleSave = () => {
    if (!selectedSubjectId) return;
    assignFacultyToSubject(selectedSubjectId, selectedFacultyIds);
    toast.success("Faculty mapping saved successfully!");
  };

  const handleRemoveSection = (subjectId: string, section: string) => {
    const entries = getTimetableEntriesForSubjectSection(subjectId, section);
    setConfirmRemove({ subjectId, section, count: entries.length });
  };

  const handleConfirmRemove = () => {
    if (!confirmRemove) return;
    removeSectionFromSubject(confirmRemove.subjectId, confirmRemove.section);
    setConfirmRemove(null);
    toast.success("Section removed and timetable updated");
  };

  const handleAddSubject = () => {
    if (!newSubject.name || !newSubject.code) return;
    addSubject(newSubject);
    setNewSubject({ name: "", code: "", semester: "IV", sections: [], type: "Theory", assignedFaculty: [] });
    setShowAddForm(false);
    toast.success("Subject added!");
  };

  const SECTIONS = ["A", "B", "C", "D", "E"];

  return (
    <AppLayout requiredRole={["faculty", "teacher"]}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Subjects & Sections</h1>
            <p className="text-muted-foreground mt-1">Manage subject-faculty mapping</p>
          </div>
          <button onClick={() => setShowAddForm(!showAddForm)} className="glass-button bg-primary text-primary-foreground flex items-center gap-2">
            <Plus className="h-4 w-4" /> Add Subject
          </button>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="glass-card p-6 fade-in">
            <h3 className="font-display text-lg font-semibold mb-4">New Subject</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Subject Name</label>
                <input value={newSubject.name} onChange={e => setNewSubject(p => ({ ...p, name: e.target.value }))} className="glass-input w-full" placeholder="Data Structures" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Code</label>
                <input value={newSubject.code} onChange={e => setNewSubject(p => ({ ...p, code: e.target.value }))} className="glass-input w-full" placeholder="DS" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Semester</label>
                <select value={newSubject.semester} onChange={e => setNewSubject(p => ({ ...p, semester: e.target.value }))} className="glass-input w-full">
                  {["I","II","III","IV","V","VI","VII","VIII"].map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Type</label>
                <select value={newSubject.type} onChange={e => setNewSubject(p => ({ ...p, type: e.target.value as "Theory" | "Lab" }))} className="glass-input w-full">
                  <option>Theory</option>
                  <option>Lab</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-sm font-medium text-foreground mb-1.5 block">Sections</label>
                <div className="flex gap-2">
                  {SECTIONS.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setNewSubject(p => ({ ...p, sections: p.sections.includes(s) ? p.sections.filter(x => x !== s) : [...p.sections, s] }))}
                      className={`h-9 w-9 rounded-lg text-sm font-semibold transition-all ${newSubject.sections.includes(s) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowAddForm(false)} className="glass-button bg-muted text-muted-foreground">Cancel</button>
              <button onClick={handleAddSubject} className="glass-button bg-primary text-primary-foreground">Save Subject</button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Subject List */}
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input value={search} onChange={e => setSearch(e.target.value)} className="glass-input w-full pl-10" placeholder="Search subjects..." />
            </div>
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredSubjects.map(s => (
                <button
                  key={s.id}
                  onClick={() => handleSelectSubject(s.id)}
                  className={`w-full text-left glass-card p-4 transition-all duration-200 ${
                    selectedSubjectId === s.id ? "ring-2 ring-primary/40 bg-primary/5" : "hover:shadow-md"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold ${
                      s.type === "Lab" ? "bg-accent/15 text-accent" : "bg-primary/15 text-primary"
                    }`}>
                      {s.code.slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{s.name}</p>
                      <p className="text-xs text-muted-foreground">{s.code} • Sem {s.semester} • {s.type}</p>
                    </div>
                  </div>
                  {/* Section chips with remove */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {s.sections.map(sec => (
                      <span
                        key={sec}
                        className="inline-flex items-center gap-1 h-6 pl-2 pr-1 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground group transition-all hover:bg-destructive/10 hover:text-destructive"
                      >
                        {sec}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveSection(s.id, sec);
                          }}
                          className="h-4 w-4 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/20"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {s.sections.length === 0 && (
                      <span className="text-[11px] text-muted-foreground italic">No sections</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Faculty Assignment */}
          <div>
            {selectedSubject ? (
              <div className="glass-card p-6 fade-in">
                <div className="flex items-center gap-3 mb-5">
                  <BookOpen className="h-5 w-5 text-primary" />
                  <div>
                    <h3 className="font-display text-lg font-semibold text-foreground">{selectedSubject.name}</h3>
                    <p className="text-xs text-muted-foreground">{selectedSubject.code} • {selectedSubject.type}</p>
                  </div>
                </div>

                <p className="text-sm font-medium text-foreground mb-3">
                  {matchingFaculty.length === faculty.length ? "All Faculty" : "Matching Faculty"} ({matchingFaculty.length})
                </p>

                <div className="space-y-2 mb-5">
                  {matchingFaculty.map(f => (
                    <button
                      key={f.id}
                      onClick={() => toggleFaculty(f.id)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                        selectedFacultyIds.includes(f.id) ? "bg-primary/10 border border-primary/30" : "bg-muted/50 hover:bg-muted"
                      }`}
                    >
                      <div className={`h-5 w-5 rounded-md border-2 flex items-center justify-center transition-all ${
                        selectedFacultyIds.includes(f.id) ? "bg-primary border-primary" : "border-border"
                      }`}>
                        {selectedFacultyIds.includes(f.id) && <Check className="h-3 w-3 text-primary-foreground" />}
                      </div>
                      <div className="text-left flex-1">
                        <p className="text-sm font-medium text-foreground">{f.name}</p>
                        <p className="text-xs text-muted-foreground">{f.designation} • {f.assignedHours}/{f.maxHours}h</p>
                      </div>
                    </button>
                  ))}
                  {matchingFaculty.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No matching faculty found</p>
                  )}
                </div>

                <button onClick={handleSave} className="glass-button w-full bg-primary text-primary-foreground">
                  Save Mapping
                </button>
              </div>
            ) : (
              <div className="glass-card p-12 text-center">
                <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">Select a subject to assign faculty</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={!!confirmRemove} onOpenChange={(open) => !open && setConfirmRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Section {confirmRemove?.section}?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmRemove?.count
                ? `Removing this section will delete ${confirmRemove.count} timetable allocation${confirmRemove.count !== 1 ? "s" : ""}. This action cannot be undone. Continue?`
                : "This section has no timetable allocations. Are you sure you want to remove it?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
