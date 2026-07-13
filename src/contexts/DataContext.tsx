import { createContext, useContext, useState, ReactNode } from "react";

export interface Faculty {
  id: string;
  name: string;
  designation: "Assistant Professor" | "Associate Professor" | "Professor";
  subjects: string[];
  maxHours: number;
  assignedHours: number;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  semester: string;
  sections: string[];
  type: "Theory" | "Lab";
  assignedFaculty: string[];
}

export interface TimetableEntry {
  id: string;
  day: string;
  period: number;
  section: string;
  semester: string;
  facultyId: string;
  subjectId: string;
  type: "Theory" | "Lab";
  labDuration?: number;
}

const INITIAL_FACULTY: Faculty[] = [
  { id: "f1", name: "​Kancharla Aneesh", designation: "Professor", subjects: ["DAA", "TOC"], maxHours: 5, assignedHours: 3 },
  { id: "f2", name: "Dr. Senr", designation: "Associate Professor", subjects: ["DCN", "OE I"], maxHours: 6, assignedHours: 4 },
  { id: "f3", name: "Dr. Minus", designation: "Assistant Professor", subjects: ["WT", "TDPCL"], maxHours: 8, assignedHours: 6 },
  { id: "f4", name: "Dr. Teach", designation: "Assistant Professor", subjects: ["P&T", "EE"], maxHours: 8, assignedHours: 5 },
  { id: "f5", name: "Dr. Suresh", designation: "Associate Professor", subjects: ["DBMS Lab", "DAA"], maxHours: 6, assignedHours: 2 },
];

const INITIAL_SUBJECTS: Subject[] = [
  { id: "s1", name: "Design & Analysis of Algorithms", code: "DAA", semester: "IV", sections: ["A", "B", "C"], type: "Theory", assignedFaculty: ["f1"] },
  { id: "s2", name: "Data Communication Networks", code: "DCN", semester: "IV", sections: ["A", "B"], type: "Theory", assignedFaculty: ["f2"] },
  { id: "s3", name: "Web Technology", code: "WT", semester: "IV", sections: ["A", "C"], type: "Lab", assignedFaculty: ["f3"] },
  { id: "s4", name: "Theory of Computation", code: "TOC", semester: "IV", sections: ["A", "B", "D"], type: "Theory", assignedFaculty: ["f1"] },
  { id: "s5", name: "Open Elective I", code: "OE I", semester: "IV", sections: ["A", "B", "C", "D", "E"], type: "Theory", assignedFaculty: ["f2"] },
  { id: "s6", name: "Probability & Transforms", code: "P&T", semester: "IV", sections: ["A", "B"], type: "Theory", assignedFaculty: ["f4"] },
  { id: "s7", name: "TDPCL", code: "TDPCL", semester: "IV", sections: ["A"], type: "Theory", assignedFaculty: ["f3"] },
  { id: "s8", name: "Environmental Engineering", code: "EE", semester: "IV", sections: ["A", "D", "E"], type: "Theory", assignedFaculty: ["f4"] },
  { id: "s9", name: "DBMS Lab", code: "DBMS Lab", semester: "IV", sections: ["A"], type: "Lab", assignedFaculty: ["f5"] },
];

const INITIAL_TIMETABLE: TimetableEntry[] = [
  { id: "t1", day: "Monday", period: 1, section: "A", semester: "IV", facultyId: "f1", subjectId: "s1", type: "Lab", labDuration: 2 },
  { id: "t2", day: "Monday", period: 3, section: "A", semester: "IV", facultyId: "f2", subjectId: "s2", type: "Theory" },
  { id: "t3", day: "Monday", period: 4, section: "A", semester: "IV", facultyId: "f2", subjectId: "s5", type: "Theory" },
  { id: "t4", day: "Monday", period: 5, section: "A", semester: "IV", facultyId: "f4", subjectId: "s6", type: "Theory" },
  { id: "t5", day: "Monday", period: 6, section: "A", semester: "IV", facultyId: "f4", subjectId: "s6", type: "Theory" },
  { id: "t6", day: "Tuesday", period: 1, section: "A", semester: "IV", facultyId: "f2", subjectId: "s5", type: "Theory" },
  { id: "t7", day: "Tuesday", period: 2, section: "A", semester: "IV", facultyId: "f2", subjectId: "s5", type: "Theory" },
  { id: "t8", day: "Tuesday", period: 3, section: "A", semester: "IV", facultyId: "f1", subjectId: "s4", type: "Theory" },
  { id: "t9", day: "Tuesday", period: 4, section: "A", semester: "IV", facultyId: "f2", subjectId: "s2", type: "Theory" },
  { id: "t10", day: "Wednesday", period: 1, section: "A", semester: "IV", facultyId: "f3", subjectId: "s3", type: "Lab", labDuration: 2 },
  { id: "t11", day: "Wednesday", period: 3, section: "A", semester: "IV", facultyId: "f3", subjectId: "s7", type: "Theory" },
  { id: "t12", day: "Wednesday", period: 4, section: "A", semester: "IV", facultyId: "f2", subjectId: "s2", type: "Theory" },
  { id: "t13", day: "Wednesday", period: 5, section: "A", semester: "IV", facultyId: "f3", subjectId: "s3", type: "Lab", labDuration: 2 },
];

interface DataContextType {
  faculty: Faculty[];
  subjects: Subject[];
  timetable: TimetableEntry[];
  addFaculty: (f: Omit<Faculty, "id" | "assignedHours">) => void;
  addSubject: (s: Omit<Subject, "id">) => void;
  addTimetableEntry: (e: Omit<TimetableEntry, "id">) => void;
  removeTimetableEntry: (id: string) => void;
  assignFacultyToSubject: (subjectId: string, facultyIds: string[]) => void;
  removeSectionFromSubject: (subjectId: string, section: string) => void;
  removeSubjectFromFaculty: (facultyId: string, subjectCode: string) => void;
  getSubjectById: (id: string) => Subject | undefined;
  getFacultyById: (id: string) => Faculty | undefined;
  getTimetableEntriesForSubjectSection: (subjectId: string, section: string) => TimetableEntry[];
}

const DataContext = createContext<DataContextType | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [faculty, setFaculty] = useState<Faculty[]>(INITIAL_FACULTY);
  const [subjects, setSubjects] = useState<Subject[]>(INITIAL_SUBJECTS);
  const [timetable, setTimetable] = useState<TimetableEntry[]>(INITIAL_TIMETABLE);

  const addFaculty = (f: Omit<Faculty, "id" | "assignedHours">) => {
    setFaculty(prev => [...prev, { ...f, id: `f${Date.now()}`, assignedHours: 0 }]);
  };

  const addSubject = (s: Omit<Subject, "id">) => {
    setSubjects(prev => [...prev, { ...s, id: `s${Date.now()}` }]);
  };

  const addTimetableEntry = (e: Omit<TimetableEntry, "id">) => {
    setTimetable(prev => [...prev, { ...e, id: `t${Date.now()}` }]);
  };

  const removeTimetableEntry = (id: string) => {
    setTimetable(prev => prev.filter(e => e.id !== id));
  };

  const assignFacultyToSubject = (subjectId: string, facultyIds: string[]) => {
    setSubjects(prev => prev.map(s => s.id === subjectId ? { ...s, assignedFaculty: facultyIds } : s));
  };

  const removeSectionFromSubject = (subjectId: string, section: string) => {
    // Remove section from subject
    setSubjects(prev => prev.map(s => s.id === subjectId ? { ...s, sections: s.sections.filter(sec => sec !== section) } : s));
    // Remove related timetable entries
    setTimetable(prev => prev.filter(e => !(e.subjectId === subjectId && e.section === section)));
  };

  const removeSubjectFromFaculty = (facultyId: string, subjectCode: string) => {
    // Remove subject from faculty's subject list
    setFaculty(prev => prev.map(f => f.id === facultyId ? { ...f, subjects: f.subjects.filter(s => s !== subjectCode) } : f));
    // Remove faculty from subject's assignedFaculty
    const sub = subjects.find(s => s.code === subjectCode);
    if (sub) {
      setSubjects(prev => prev.map(s => s.id === sub.id ? { ...s, assignedFaculty: s.assignedFaculty.filter(id => id !== facultyId) } : s));
    }
    // Remove related timetable entries
    const subObj = subjects.find(s => s.code === subjectCode);
    if (subObj) {
      setTimetable(prev => prev.filter(e => !(e.facultyId === facultyId && e.subjectId === subObj.id)));
    }
  };

  const getTimetableEntriesForSubjectSection = (subjectId: string, section: string) => {
    return timetable.filter(e => e.subjectId === subjectId && e.section === section);
  };

  const getSubjectById = (id: string) => subjects.find(s => s.id === id);
  const getFacultyById = (id: string) => faculty.find(f => f.id === id);

  return (
    <DataContext.Provider value={{ faculty, subjects, timetable, addFaculty, addSubject, addTimetableEntry, removeTimetableEntry, assignFacultyToSubject, removeSectionFromSubject, removeSubjectFromFaculty, getSubjectById, getFacultyById, getTimetableEntriesForSubjectSection }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used within DataProvider");
  return ctx;
}
