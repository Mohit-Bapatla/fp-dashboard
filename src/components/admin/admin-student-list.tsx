import { RecordTable } from "@/components/dashboard/record-table";
import { Search } from "lucide-react";

import { EmptyState } from "@/components/dashboard/empty-state";

export type AdminStudentListItem = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  createdAt: Date;
  studentProfile: {
    school: string | null;
    gradeYear: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    completionPercent: number;
    resumeCount: number;
    applicationCount: number;
  } | null;
};

type AdminStudentListProps = {
  students: AdminStudentListItem[];
};

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
  }).format(value);
}

function getStudentName(student: AdminStudentListItem) {
  const name = [student.firstName, student.lastName].filter(Boolean).join(" ");

  return name || student.email;
}

function getLocation(student: AdminStudentListItem) {
  const profile = student.studentProfile;

  if (!profile) {
    return "Not provided";
  }

  return (
    [profile.city, profile.state, profile.country].filter(Boolean).join(", ") ||
    "Not provided"
  );
}

export function AdminStudentList({ students }: AdminStudentListProps) {
  if (students.length === 0) {
    return (
      <EmptyState
        description="No student records match the current search. Clear the search to return to the full student list."
        icon={Search}
        title="No students found"
      />
    );
  }

  return (
    <RecordTable
      label="Student accounts"
      rows={students}
      columns={[
        {
          label: "Student",
          width: "27%",
          render: (student) => (
            <>
              <strong>{getStudentName(student)}</strong>
              {(student.firstName || student.lastName) && (
                <p>{student.email}</p>
              )}
              <p>Joined {formatDate(student.createdAt)}</p>
            </>
          ),
        },
        {
          label: "School and grade",
          render: ({ studentProfile }) => (
            <>
              {studentProfile?.school || "School not provided"}
              <p>{studentProfile?.gradeYear || "Grade not provided"}</p>
            </>
          ),
        },
        { label: "Location", render: getLocation },
        {
          label: "Profile",
          width: "8rem",
          render: ({ studentProfile }) =>
            studentProfile ? (
              <>
                {studentProfile.completionPercent}%
                <progress
                  className="workspace-progress mt-1.5"
                  value={studentProfile.completionPercent}
                  max="100"
                  aria-label="Profile completion"
                />
              </>
            ) : (
              "Not started"
            ),
        },
        {
          label: "Resume",
          width: "7rem",
          render: ({ studentProfile }) =>
            studentProfile?.resumeCount
              ? studentProfile.resumeCount + " uploaded"
              : "Missing",
        },
        {
          label: "Applications",
          width: "7.8rem",
          render: ({ studentProfile }) => studentProfile?.applicationCount ?? 0,
        },
      ]}
    />
  );
}
