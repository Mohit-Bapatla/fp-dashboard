import { submittedApplicationScope } from "@/lib/applications/submission";
import { redirect } from "next/navigation";
import { DashboardHeading } from "@/components/dashboard/dashboard-heading";

import Link from "next/link";

import {
  AdminStudentList,
  type AdminStudentListItem,
} from "@/components/admin/admin-student-list";
import { PaginationControls } from "@/components/dashboard/pagination-controls";
import { StatCard, StatGroup } from "@/components/dashboard/stat-card";
import { Prisma } from "@/generated/prisma/client";
import { assertAdminAccess } from "@/lib/admin/authorization";
import { prisma } from "@/lib/db/prisma";
import {
  getPageParam,
  getPagination,
  getTotalPages,
  buildPageHref,
  getSearchTerm,
} from "@/lib/pagination";
import { getStudentProfileCompletion } from "@/lib/student/profile-completion";

type AdminStudentsPageProps = {
  searchParams: Promise<{
    page?: string | string[];
    q?: string | string[];
  }>;
};

export default async function AdminStudentsPage({
  searchParams,
}: AdminStudentsPageProps) {
  await assertAdminAccess();

  const params = await searchParams;
  const query = getSearchTerm(params.q);
  const page = getPageParam(params.page);
  const pagination = getPagination(page);
  const where: Prisma.UserWhereInput = {
    role: "STUDENT",
  };

  if (query) {
    where.OR = [
      {
        email: {
          contains: query,
        },
      },
      {
        firstName: {
          contains: query,
        },
      },
      {
        lastName: {
          contains: query,
        },
      },
      {
        studentProfile: {
          is: {
            school: {
              contains: query,
            },
          },
        },
      },
      {
        studentProfile: {
          is: {
            gradeYear: {
              contains: query,
            },
          },
        },
      },
      {
        studentProfile: {
          is: {
            city: {
              contains: query,
            },
          },
        },
      },
      {
        studentProfile: {
          is: {
            state: {
              contains: query,
            },
          },
        },
      },
      {
        studentProfile: {
          is: {
            country: {
              contains: query,
            },
          },
        },
      },
    ];
  }

  const [students, totalCount, filteredCount, profileCount, resumeCount] =
    await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: pagination.skip,
        take: pagination.take,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          createdAt: true,
          studentProfile: {
            select: {
              school: true,
              gradeYear: true,
              city: true,
              state: true,
              country: true,
              interestedSpecialties: true,
              opportunityTypes: true,
              availability: true,
              careerGoals: true,
              experienceLevel: true,
              _count: {
                select: {
                  applications: {
                    where: {
                      ...submittedApplicationScope,
                      opportunity: {
                        visibility: "PUBLIC_DIRECTORY",
                        organization: { isSystemPlaceholder: false },
                      },
                    },
                  },
                  resumes: true,
                },
              },
            },
          },
        },
      }),
      prisma.user.count({
        where: {
          role: "STUDENT",
        },
      }),
      prisma.user.count({
        where,
      }),
      prisma.studentProfile.count(),
      prisma.resume.count(),
    ]);
  const totalPages = getTotalPages(filteredCount, pagination.pageSize);
  const pathname = "/dashboard/admin/students";
  const filters: Record<string, string> = query ? { q: query } : {};
  if (page > totalPages) {
    redirect(
      buildPageHref({ page: totalPages, pathname, searchParams: filters }),
    );
  }

  const studentItems: AdminStudentListItem[] = students.map((student) => ({
    ...student,
    studentProfile: student.studentProfile
      ? {
          school: student.studentProfile.school,
          gradeYear: student.studentProfile.gradeYear,
          city: student.studentProfile.city,
          state: student.studentProfile.state,
          country: student.studentProfile.country,
          completionPercent: getStudentProfileCompletion(student.studentProfile)
            .percent,
          resumeCount: student.studentProfile._count.resumes,
          applicationCount: student.studentProfile._count.applications,
        }
      : null,
  }));

  return (
    <div className="space-y-5 sm:space-y-6">
      <DashboardHeading
        eyebrow="Student records"
        title="Students"
        description="Find students by name, school or location and check their application progress."
      />

      <StatGroup label="Admin student stats">
        <StatCard
          helper="User records with the STUDENT role."
          label="Students"
          value={totalCount.toString()}
        />
        <StatCard
          helper="Students who have completed at least one profile record."
          label="Profiles"
          value={profileCount.toString()}
        />
        <StatCard
          helper="Private resume metadata records linked to student profiles."
          label="Resumes"
          value={resumeCount.toString()}
        />
      </StatGroup>

      <section className="workspace-panel">
        <form
          key={buildPageHref({ page, pathname, searchParams: filters })}
          className="workspace-filters"
        >
          <label className="text-sm font-medium text-foreground">
            Search
            <input
              className="workspace-field mt-2"
              defaultValue={query}
              name="q"
              aria-describedby="students-search-hint"
              placeholder="Name or school"
            />
            <span id="students-search-hint" className="sr-only">
              Search by name, email, school, grade, or location.
            </span>
          </label>
          <div className="flex flex-wrap gap-3">
            <button className="workspace-secondary" type="submit">
              Search
            </button>
            <Link
              prefetch={false}
              className="workspace-secondary"
              href="/dashboard/admin/students"
            >
              Clear
            </Link>
          </div>
        </form>
      </section>

      <AdminStudentList students={studentItems} />
      <PaginationControls
        page={page}
        pathname={pathname}
        searchParams={filters}
        totalCount={filteredCount}
        totalPages={totalPages}
      />
    </div>
  );
}
