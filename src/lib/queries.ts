import { EvidenceStatus, ScheduleStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const evidenceInclude = {
  requirements: {
    where: { required: true },
    orderBy: { sortOrder: "asc" as const },
    include: { submissions: true },
  },
  domain: true,
};

export function completionForRequirements(
  requirements: Array<{ submissions: Array<{ status: EvidenceStatus }> }>,
) {
  const total = requirements.length;
  const completed = requirements.filter((requirement) =>
    requirement.submissions.some((submission) =>
      submission.status === EvidenceStatus.SUBMITTED || submission.status === EvidenceStatus.VERIFIED,
    ),
  ).length;
  return { completed, total, percent: total ? Math.round((completed / total) * 100) : 0 };
}

export async function getDomains() {
  return prisma.epssDomain.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function getSchedules(input?: {
  role?: UserRole;
  search?: string;
  domainId?: string;
  status?: ScheduleStatus;
  year?: number;
}) {
  const search = input?.search?.trim();
  return prisma.schedule.findMany({
    where: {
      ...(input?.role ? { targetRole: input.role } : {}),
      ...(input?.domainId ? { domainId: input.domainId } : {}),
      ...(input?.status ? { status: input.status } : {}),
      ...(input?.year ? { year: input.year } : {}),
      ...(search ? { OR: [{ title: { contains: search } }, { targetOrganization: { contains: search } }] } : {}),
    },
    include: evidenceInclude,
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
  });
}

export async function getScheduleById(id: string, role?: UserRole) {
  return prisma.schedule.findFirst({
    where: { id, ...(role ? { targetRole: role } : {}) },
    include: {
      ...evidenceInclude,
      assignedUser: { select: { id: true, name: true, email: true, organizationName: true } },
      whatsappDevice: { select: { id: true, namaSeksi: true, nomorWa: true } },
    },
  });
}

export async function getDashboardData() {
  const [schedules, submissions, activeDevices, recentNotifications, domains] = await Promise.all([
    prisma.schedule.count(),
    prisma.evidenceSubmission.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.whatsappDevice.count({ where: { isActive: true } }),
    prisma.notificationLog.findMany({
      take: 8,
      orderBy: { sentAt: "desc" },
      select: { id: true, recipientPhone: true, status: true, sentAt: true, deviceUsed: true, message: true },
    }),
    prisma.epssDomain.findMany({
      orderBy: { sortOrder: "asc" },
      include: { schedules: { include: evidenceInclude } },
    }),
  ]);

  const domainProgress = domains.map((domain) => {
    const requirements = domain.schedules.flatMap((schedule) => schedule.requirements);
    return { id: domain.id, name: domain.name, ...completionForRequirements(requirements) };
  });
  const statusCounts = Object.values(EvidenceStatus).map((status) => ({
    status,
    count: submissions.find((item) => item.status === status)?._count._all ?? 0,
  }));

  return { schedules, activeDevices, recentNotifications, domainProgress, statusCounts };
}

export async function getContacts(input?: { search?: string; group?: string; active?: boolean }) {
  const search = input?.search?.trim();
  return prisma.broadcastContact.findMany({
    where: {
      ...(input?.group ? { group: input.group as never } : {}),
      ...(typeof input?.active === "boolean" ? { active: input.active } : {}),
      ...(search ? { OR: [{ name: { contains: search } }, { phone: { contains: search } }, { organization: { contains: search } }] } : {}),
    },
    orderBy: [{ active: "desc" }, { name: "asc" }],
  });
}

export async function getDevices() {
  return prisma.whatsappDevice.findMany({
    select: { id: true, namaSeksi: true, nomorWa: true, apiToken: true, isActive: true, isFallback: true, createdAt: true, updatedAt: true },
    orderBy: [{ isFallback: "desc" }, { namaSeksi: "asc" }],
  });
}

export async function getSubmissionExplorer() {
  return prisma.evidenceSubmission.findMany({
    include: {
      schedule: { include: { domain: true } },
      requirement: true,
      submittedBy: { select: { id: true, name: true, role: true, organizationName: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
}
