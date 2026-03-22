import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { PageHeader } from "@/components/PageHeader";
import {
  BookOpen,
  Database,
  Code,
  TestTube,
  Users,
  FileText,
  Calendar,
  ClipboardList,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Status = "completed" | "in-progress" | "planned";

interface Phase {
  id: string;
  name: string;
  icon: React.ElementType;
  description: string;
  status: Status;
  tasks: { name: string; completed: boolean }[];
  duration: string;
}

const phases: Phase[] = [
  {
    id: "literature",
    name: "Literature Review",
    icon: BookOpen,
    description:
      "Research existing approaches and establish theoretical foundation",
    status: "completed",
    tasks: [
      { name: "Survey technical analysis methods", completed: true },
      { name: "Review explainable AI papers", completed: true },
      { name: "Study walk-forward validation", completed: true },
      { name: "Document key findings", completed: true },
    ],
    duration: "Sep - Oct 2024",
  },
  {
    id: "data",
    name: "Data Pipeline",
    icon: Database,
    description: "Set up data collection and preprocessing infrastructure",
    status: "completed",
    tasks: [
      { name: "Select data sources", completed: true },
      { name: "Build data fetching scripts", completed: true },
      { name: "Implement preprocessing", completed: true },
      { name: "Create validation checks", completed: true },
    ],
    duration: "Oct - Nov 2024",
  },
  {
    id: "prototype",
    name: "Prototype Build",
    icon: Code,
    description: "Develop the core trading bot and UI",
    status: "completed",
    tasks: [
      { name: "Implement MA crossover logic", completed: true },
      { name: "Add RSI filter", completed: true },
      { name: "Build explanation generator", completed: true },
      { name: "Create React dashboard", completed: true },
    ],
    duration: "Nov - Dec 2024",
  },
  {
    id: "evaluation",
    name: "Evaluation",
    icon: TestTube,
    description: "Run walk-forward backtests and analyze performance",
    status: "in-progress",
    tasks: [
      { name: "Implement walk-forward framework", completed: true },
      { name: "Run backtests on historical data", completed: true },
      { name: "Calculate performance metrics", completed: true },
      { name: "Document limitations", completed: false },
    ],
    duration: "Dec 2024",
  },
  {
    id: "testing",
    name: "User Testing",
    icon: Users,
    description: "Gather feedback from potential users",
    status: "planned",
    tasks: [
      { name: "Recruit test users", completed: false },
      { name: "Conduct usability sessions", completed: false },
      { name: "Collect feedback", completed: false },
      { name: "Iterate on design", completed: false },
    ],
    duration: "Jan 2025",
  },
  {
    id: "report",
    name: "Final Report & Demo",
    icon: FileText,
    description: "Complete documentation and prepare presentation",
    status: "planned",
    tasks: [
      { name: "Write final report", completed: false },
      { name: "Prepare demo video", completed: false },
      { name: "Create presentation slides", completed: false },
      { name: "Practice presentation", completed: false },
    ],
    duration: "Feb 2025",
  },
];

const getStatusBadge = (status: Status) => {
  switch (status) {
    case "completed":
      return (
        <Badge className="bg-signal-buy-bg text-signal-buy">Completed</Badge>
      );
    case "in-progress":
      return (
        <Badge className="bg-signal-hold-bg text-signal-hold">
          In Progress
        </Badge>
      );
    case "planned":
      return (
        <Badge variant="outline" className="text-muted-foreground">
          Planned
        </Badge>
      );
  }
};

const getStatusColor = (status: Status) => {
  switch (status) {
    case "completed":
      return "border-signal-buy bg-signal-buy";
    case "in-progress":
      return "border-signal-hold bg-signal-hold";
    case "planned":
      return "border-muted bg-muted";
  }
};

export default function Workplan() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <PageHeader
          title="Project Workplan"
          description="Timeline and progress tracking across all phases of the Final Year Project."
          icon={ClipboardList}
          badge="Work Plan"
        />

        {/* Timeline */}
        <div className="relative">
          {/* Vertical Line */}
          <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border md:left-1/2 md:-translate-x-1/2" />

          {phases.map((phase, index) => (
            <div
              key={phase.id}
              className={cn(
                "relative mb-8 animate-fade-in",
                index % 2 === 0 ? "md:pr-[50%]" : "md:pl-[50%] md:text-left",
              )}
              style={{ animationDelay: `${0.1 * index}s` }}
            >
              {/* Timeline Dot */}
              <div
                className={cn(
                  "absolute left-6 -translate-x-1/2 w-4 h-4 rounded-full border-4 z-10 md:left-1/2",
                  getStatusColor(phase.status),
                )}
              />

              {/* Content Card */}
              <Card
                className={cn(
                  "ml-12 border-border md:ml-0",
                  index % 2 === 0 ? "md:mr-8" : "md:ml-8",
                )}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent">
                        <phase.icon className="h-5 w-5 text-accent-foreground" />
                      </div>
                      <div>
                        <CardTitle className="text-lg text-foreground">
                          {phase.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          {phase.duration}
                        </div>
                      </div>
                    </div>
                    {getStatusBadge(phase.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="mb-4 text-sm text-muted-foreground">
                    {phase.description}
                  </p>
                  <div className="space-y-2">
                    {phase.tasks.map((task, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Checkbox
                          checked={task.completed}
                          disabled
                          className="cursor-default"
                        />
                        <span
                          className={cn(
                            "text-sm",
                            task.completed
                              ? "text-muted-foreground line-through"
                              : "text-foreground",
                          )}
                        >
                          {task.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>

        {/* Summary Stats */}
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Card className="border-border">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-signal-buy">3</div>
              <div className="text-sm text-muted-foreground">
                Phases Completed
              </div>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-signal-hold">1</div>
              <div className="text-sm text-muted-foreground">In Progress</div>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="p-4 text-center">
              <div className="text-3xl font-bold text-muted-foreground">2</div>
              <div className="text-sm text-muted-foreground">Planned</div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
