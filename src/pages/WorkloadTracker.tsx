import { useData } from "@/contexts/DataContext";
import { AppLayout } from "@/components/AppLayout";

export default function WorkloadTracker() {
  const { faculty } = useData();

  return (
    <AppLayout requiredRole={["faculty", "teacher"]}>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Workload Tracker</h1>
          <p className="text-muted-foreground mt-1">Monitor faculty workload and balance</p>
        </div>

        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Faculty</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Designation</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Assigned</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Max</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Balance</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground w-48">Progress</th>
                  <th className="text-left p-4 text-sm font-semibold text-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {faculty.map(f => {
                  const balance = f.maxHours - f.assignedHours;
                  const percent = Math.min((f.assignedHours / f.maxHours) * 100, 100);
                  const status = balance <= 0 ? "Overloaded" : balance <= 2 ? "Near Limit" : "Balanced";
                  const statusColor = balance <= 0 ? "text-destructive" : balance <= 2 ? "text-warning" : "text-success";
                  const barColor = balance <= 0 ? "bg-destructive" : balance <= 2 ? "bg-warning" : "bg-success";
                  const dotColor = balance <= 0 ? "bg-destructive" : balance <= 2 ? "bg-warning" : "bg-success";

                  return (
                    <tr key={f.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="p-4 text-sm font-medium text-foreground">{f.name}</td>
                      <td className="p-4 text-sm text-muted-foreground">{f.designation}</td>
                      <td className="p-4 text-sm font-medium text-foreground">{f.assignedHours}h</td>
                      <td className="p-4 text-sm text-muted-foreground">{f.maxHours}h</td>
                      <td className={`p-4 text-sm font-bold ${statusColor}`}>{balance}h</td>
                      <td className="p-4">
                        <div className="progress-bar">
                          <div className={`progress-fill ${barColor}`} style={{ width: `${percent}%` }} />
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusColor}`}>
                          <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: "Balanced", count: faculty.filter(f => f.maxHours - f.assignedHours > 2).length, color: "bg-success/10 text-success" },
            { label: "Near Limit", count: faculty.filter(f => { const b = f.maxHours - f.assignedHours; return b > 0 && b <= 2; }).length, color: "bg-warning/10 text-warning" },
            { label: "Overloaded", count: faculty.filter(f => f.maxHours - f.assignedHours <= 0).length, color: "bg-destructive/10 text-destructive" },
          ].map(s => (
            <div key={s.label} className={`glass-card p-5 ${s.color}`}>
              <p className="font-display text-2xl font-bold">{s.count}</p>
              <p className="text-sm font-medium mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
