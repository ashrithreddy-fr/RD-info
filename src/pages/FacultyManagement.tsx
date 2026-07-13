import { useState } from "react";
import { useData, Faculty } from "@/contexts/DataContext";
import { AppLayout } from "@/components/AppLayout";
import { Plus, X, AlertTriangle, CheckCircle, User, BookOpen, Clock } from "lucide-react";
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
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

const SUBJECT_COLORS = [
  { bg: "bg-primary/12", text: "text-primary", border: "border-primary/25", hoverBg: "hover:bg-primary/20" },
  { bg: "bg-accent/12", text: "text-accent", border: "border-accent/25", hoverBg: "hover:bg-accent/20" },
  { bg: "bg-warning/12", text: "text-warning", border: "border-warning/25", hoverBg: "hover:bg-warning/20" },
  { bg: "bg-success/12", text: "text-success", border: "border-success/25", hoverBg: "hover:bg-success/20" },
  { bg: "bg-destructive/12", text: "text-destructive", border: "border-destructive/25", hoverBg: "hover:bg-destructive/20" },
];

function getSubjectColor(index: number) {
  return SUBJECT_COLORS[index % SUBJECT_COLORS.length];
}

function getDesignationBadge(designation: string) {
  switch (designation) {
    case "Professor": return { bg: "bg-primary/10", text: "text-primary", border: "border-primary/20" };
    case "Associate Professor": return { bg: "bg-accent/10", text: "text-accent", border: "border-accent/20" };
    default: return { bg: "bg-success/10", text: "text-success", border: "border-success/20" };
  }
}

export default function FacultyManagement() {
  const { faculty, subjects, timetable, addFaculty, removeSubjectFromFaculty } = useData();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    designation: "Assistant Professor" as Faculty["designation"],
    subjects: [] as string[],
    maxHours: 8,
  });
  const [confirmRemove, setConfirmRemove] = useState<{ facultyId: string; facultyName: string; subjectCode: string } | null>(null);
  const [removingSubject, setRemovingSubject] = useState<string | null>(null);

  const handleAdd = () => {
    if (!form.name) return;
    addFaculty(form);
    setForm({ name: "", designation: "Assistant Professor", subjects: [], maxHours: 8 });
    setShowForm(false);
    toast.success("Faculty member added successfully!");
  };

  const handleRemoveClick = (facultyId: string, facultyName: string, subjectCode: string) => {
    setConfirmRemove({ facultyId, facultyName, subjectCode });
  };

  const handleConfirmRemove = () => {
    if (!confirmRemove) return;
    setRemovingSubject(`${confirmRemove.facultyId}-${confirmRemove.subjectCode}`);
    setTimeout(() => {
      removeSubjectFromFaculty(confirmRemove.facultyId, confirmRemove.subjectCode);
      setRemovingSubject(null);
      toast.success("Subject removed successfully from faculty.", {
        icon: <CheckCircle className="h-4 w-4" />,
      });
    }, 300);
    setConfirmRemove(null);
  };

  const isSubjectInTimetable = (facultyId: string, subjectCode: string) => {
    const sub = subjects.find(s => s.code === subjectCode);
    if (!sub) return false;
    return timetable.some(e => e.facultyId === facultyId && e.subjectId === sub.id);
  };

  const designationHours: Record<string, number> = { "Assistant Professor": 8, "Associate Professor": 6, "Professor": 5 };

  return (
    <AppLayout requiredRole={["faculty", "teacher"]}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Faculty Management</h1>
            <p className="text-muted-foreground mt-1">Add and manage faculty members & their subjects</p>
          </div>
          <button onClick={() => setShowForm(!showForm)} className="glass-button bg-primary text-primary-foreground flex items-center gap-2 shadow-lg shadow-primary/20 hover-scale">
            <Plus className="h-4 w-4" /> Add Faculty
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Total Faculty", value: faculty.length, icon: <User className="h-5 w-5" />, color: "text-primary", bg: "bg-primary/10" },
            { label: "Subjects", value: subjects.length, icon: <BookOpen className="h-5 w-5" />, color: "text-accent", bg: "bg-accent/10" },
            { label: "Avg Workload", value: faculty.length > 0 ? `${Math.round(faculty.reduce((s, f) => s + f.assignedHours, 0) / faculty.length)}h` : "0h", icon: <Clock className="h-5 w-5" />, color: "text-warning", bg: "bg-warning/10" },
            { label: "Overloaded", value: faculty.filter(f => f.assignedHours >= f.maxHours).length, icon: <AlertTriangle className="h-5 w-5" />, color: "text-destructive", bg: "bg-destructive/10" },
          ].map((stat, index) => (
            <div
              key={stat.label}
              className="glass-card-solid p-4 flex items-center gap-3 hover-scale animate-fade-in"
              style={{ animationDelay: `${index * 100}ms`, animationFillMode: "backwards" }}
            >
              <div className={`${stat.bg} ${stat.color} p-2.5 rounded-xl transition-transform duration-300 group-hover:scale-110`}>{stat.icon}</div>
              <div>
                <p className="text-2xl font-bold font-display text-foreground">{stat.value}</p>
                <p className="text-[11px] text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Add Form */}
        {showForm && (
          <div className="glass-card p-6 animate-scale-in border-l-4 border-l-primary">
            <h3 className="font-display text-lg font-semibold mb-4 flex items-center gap-2">
              <User className="h-5 w-5 text-primary" /> New Faculty Member
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Name</label>
                <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="glass-input w-full" placeholder="Dr. Name" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Designation</label>
                <select value={form.designation} onChange={e => setForm(p => ({ ...p, designation: e.target.value as Faculty["designation"], maxHours: designationHours[e.target.value] }))} className="glass-input w-full">
                  <option>Assistant Professor</option>
                  <option>Associate Professor</option>
                  <option>Professor</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Max Hours/Week</label>
                <input type="number" value={form.maxHours} onChange={e => setForm(p => ({ ...p, maxHours: Number(e.target.value) }))} className="glass-input w-full" />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Subject Preferences</label>
                <div className="flex flex-wrap gap-2">
                  {subjects.map((s, i) => {
                    const c = getSubjectColor(i);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setForm(p => ({ ...p, subjects: p.subjects.includes(s.code) ? p.subjects.filter(x => x !== s.code) : [...p.subjects, s.code] }))}
                        className={`subject-tag transition-all duration-200 border ${
                          form.subjects.includes(s.code)
                            ? `${c.bg} ${c.text} ${c.border} shadow-sm`
                            : "bg-muted text-muted-foreground border-transparent hover:border-border"
                        }`}
                      >
                        {s.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <button onClick={() => setShowForm(false)} className="glass-button bg-muted text-muted-foreground">Cancel</button>
              <button onClick={handleAdd} className="glass-button bg-primary text-primary-foreground shadow-md shadow-primary/20">Save Faculty</button>
            </div>
          </div>
        )}

        {/* Faculty Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {faculty.map((f, cardIndex) => {
            const balance = f.maxHours - f.assignedHours;
            const pct = Math.min((f.assignedHours / f.maxHours) * 100, 100);
            const statusColor = balance <= 0 ? "destructive" : balance <= 2 ? "warning" : "success";
            const statusLabel = balance <= 0 ? "Overloaded" : balance <= 2 ? "Near Limit" : "Available";
            const desBadge = getDesignationBadge(f.designation);

            return (
              <div
                key={f.id}
                className="glass-card-solid p-5 animate-fade-in hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
                style={{ animationDelay: `${cardIndex * 80}ms`, animationFillMode: "backwards" }}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-display font-bold text-lg transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                      {f.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-bold text-foreground">{f.name}</h4>
                      <div className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${desBadge.bg} ${desBadge.text} border ${desBadge.border}`}>
                        {f.designation}
                      </div>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-${statusColor}/10 text-${statusColor} border border-${statusColor}/20`}>
                    {statusLabel}
                  </span>
                </div>

                {/* Workload Bar */}
                <div className="mb-4">
                  <div className="flex justify-between text-[11px] mb-1.5">
                    <span className="text-muted-foreground font-medium">Workload</span>
                    <span className={`font-bold text-${statusColor}`}>{f.assignedHours}/{f.maxHours}h</span>
                  </div>
                  <div className="progress-bar h-2 rounded-full">
                    <div
                      className={`progress-fill bg-${statusColor} rounded-full`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Subject Chips */}
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Assigned Subjects</p>
                  <div className="flex flex-wrap gap-1.5">
                    {f.subjects.map((s, i) => {
                      const isRemoving = removingSubject === `${f.id}-${s}`;
                      const c = getSubjectColor(i);
                      return (
                        <span
                          key={s}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all duration-300 border ${
                            isRemoving
                              ? "opacity-0 scale-75 -translate-x-2"
                              : "opacity-100 scale-100"
                          } ${c.bg} ${c.text} ${c.border} ${c.hoverBg} group/chip`}
                        >
                          <BookOpen className="h-3 w-3" />
                          {s}
                          <button
                            onClick={() => handleRemoveClick(f.id, f.name, s)}
                            className="ml-0.5 rounded-full p-0.5 transition-all hover:bg-destructive/20 opacity-60 hover:opacity-100"
                            title={`Remove ${s} from ${f.name}`}
                          >
                            <X className="h-3 w-3 hover:text-destructive transition-colors" />
                          </button>
                        </span>
                      );
                    })}
                    {f.subjects.length === 0 && (
                      <span className="text-xs text-muted-foreground/60 italic py-1">No subjects assigned</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {faculty.length === 0 && (
          <div className="glass-card-solid p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <User className="h-8 w-8 text-muted-foreground/40" />
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground mb-1">No Faculty Members</h3>
            <p className="text-sm text-muted-foreground">Get started by adding your first faculty member.</p>
          </div>
        )}
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={!!confirmRemove} onOpenChange={(open) => !open && setConfirmRemove(null)}>
        <AlertDialogContent className="glass-card-solid">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 font-display">
              <div className="p-2 rounded-xl bg-warning/10">
                <AlertTriangle className="h-5 w-5 text-warning" />
              </div>
              Remove Subject
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-3 pt-2">
              <span className="block text-sm">
                Are you sure you want to remove <strong className="text-foreground font-semibold">{confirmRemove?.subjectCode}</strong> from <strong className="text-foreground font-semibold">{confirmRemove?.facultyName}</strong>?
              </span>
              {confirmRemove && isSubjectInTimetable(confirmRemove.facultyId, confirmRemove.subjectCode) && (
                <span className="flex items-start gap-2 p-3 rounded-xl bg-destructive/8 border border-destructive/20 text-destructive text-sm font-medium">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  This subject is currently assigned in the timetable. Removing it will also clear those timetable entries.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="pt-2">
            <AlertDialogCancel className="glass-button">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmRemove}
              className="glass-button bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-md shadow-destructive/20"
            >
              Remove Subject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
