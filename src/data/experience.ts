export type Milestone = {
  id: string;
  type: "work" | "education";
  range: string;
  title: string;
  org: string;
  location?: string;
  description?: string;
  /** Short bullet points (from the resume). */
  highlights?: string[];
  /** Technologies used in the role. */
  stack?: string[];
  current?: boolean;
};

/** Oldest first (left to right), ending with the current role. Source: resume + LinkedIn. Education lives in `profile.education`. */
export const milestones: Milestone[] = [
  { id: "jbhunt", type: "work", range: "January — March 2026", title: "MERN Stack Intern", org: "JBHUNT Technologies Pvt. Ltd.", location: "Indore, Madhya Pradesh",
    description: "Worked on an e-learning client project in an Agile team.",
    highlights: [
      "Developed backend modules and RESTful APIs with Node.js and Express.js for the React.js frontend.",
      "Designed schemas and wrote optimized queries in SQL and MongoDB for courses, users and transactions.",
      "Integrated third-party APIs and optimized backend endpoints.",
    ],
    stack: ["Node.js", "Express.js", "SQL", "MongoDB"],
  },
  {
    id: "hotbit", type: "work", range: "July 2026 — Present", title: "Software Development Engineer", org: "Hotbit Infosoft", location: "Indore, Madhya Pradesh",
    description: "Building a talent agency portal for an influencer marketing platform.", current: true,
    highlights: [
      "Developed the full-stack portal with Next.js App Router and TypeScript to manage creators, brand collaborations, team members and payouts.",
      "Built a Kanban-style deal dashboard with lifecycle tracking, contract monitoring and offer acceptance or rejection.",
      "Implemented RBAC with Clerk Organizations for agency-level permissions and agent-specific data access.",
      "Developed invitation, role update and creator reassignment workflows with rollback handling.",
    ],
    stack: ["Next.js", "React", "TypeScript", "Drizzle ORM", "Clerk"],
  },
];
