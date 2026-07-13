import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { DataProvider } from "@/contexts/DataContext";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import TimetableBuilder from "./pages/TimetableBuilder";
import FacultyManagement from "./pages/FacultyManagement";
import SubjectsSections from "./pages/SubjectsSections";
import WorkloadTracker from "./pages/WorkloadTracker";
import FacultyTodos from "./pages/FacultyTodos";
import FacultyAssignments from "./pages/FacultyAssignments";
import FacultyCalendar from "./pages/FacultyCalendar";
import StudentTimetable from "./pages/StudentTimetable";
import StudentDashboard from "./pages/StudentDashboard";
import StudentTodos from "./pages/StudentTodos";
import StudentAssignments from "./pages/StudentAssignments";
import StudentCalendar from "./pages/StudentCalendar";
import ParentDashboard from "./pages/ParentDashboard";
import ParentAttendance from "./pages/ParentAttendance";
import ParentAssignments from "./pages/ParentAssignments";
import ParentCalendar from "./pages/ParentCalendar";
import ParentTodos from "./pages/ParentTodos";
import ParentTimetable from "./pages/ParentTimetable";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <DataProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              {/* Unified Faculty routes */}
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/timetable" element={<TimetableBuilder />} />
              <Route path="/faculty" element={<FacultyManagement />} />
              <Route path="/subjects" element={<SubjectsSections />} />
              <Route path="/workload" element={<WorkloadTracker />} />
              <Route path="/faculty/todos" element={<FacultyTodos />} />
              <Route path="/faculty/assignments" element={<FacultyAssignments />} />
              <Route path="/faculty/calendar" element={<FacultyCalendar />} />
              {/* Legacy teacher routes → redirect to faculty */}
              <Route path="/teacher/dashboard" element={<Navigate to="/dashboard" replace />} />
              <Route path="/teacher/todos" element={<Navigate to="/faculty/todos" replace />} />
              <Route path="/teacher/assignments" element={<Navigate to="/faculty/assignments" replace />} />
              <Route path="/teacher/calendar" element={<Navigate to="/faculty/calendar" replace />} />
              {/* Student routes */}
              <Route path="/student/dashboard" element={<StudentDashboard />} />
              <Route path="/student/timetable" element={<StudentTimetable />} />
              <Route path="/student/todos" element={<StudentTodos />} />
              <Route path="/student/calendar" element={<StudentCalendar />} />
              <Route path="/student/assignments" element={<StudentAssignments />} />
              {/* Parent routes */}
              <Route path="/parent/dashboard" element={<ParentDashboard />} />
              <Route path="/parent/timetable" element={<ParentTimetable />} />
              <Route path="/parent/attendance" element={<ParentAttendance />} />
              <Route path="/parent/assignments" element={<ParentAssignments />} />
              <Route path="/parent/calendar" element={<ParentCalendar />} />
              <Route path="/parent/todos" element={<ParentTodos />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </DataProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
