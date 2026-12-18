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

const executiveDomainNames = [
  { key: "Prinsip Satu Data Indonesia", label: "Satu Data Indonesia" },
  { key: "Kualitas Data Statistik", label: "Kualitas Data Statistik" },
  { key: "Proses Bisnis Statistik", label: "Proses Bisnis Statistik" },
  { key: "Kelembagaan Statistik", label: "Kelembagaan Statistik" },
  { key: "Sistem Statistik Nasional", label: "Sistem Statistik Nasional" },
] as const;

export type ExecutiveViewData = {
  year: number;
  activeSchedules: number;
  reminderDays: number[];
  completedRequiredDocs: number;
  totalRequiredDocs: number;
  progress: number;
  systemActive: boolean;
  domains: Array<{ name: string; completed: number; total: number; percent: number }>;
};

export async function getExecutiveViewData(): Promise<ExecutiveViewData> {
  const empty: ExecutiveViewData = {
    year: 2027,
    activeSchedules: 0,
    reminderDays: [],
    completedRequiredDocs: 0,
    totalRequiredDocs: 0,
    progress: 0,
    systemActive: false,
    domains: executiveDomainNames.map(({ label: name }) => ({ name, completed: 0, total: 0, percent: 0 })),
  };

  try {
    const schedules = await prisma.schedule.findMany({
      where: { status: ScheduleStatus.ACTIVE },
      select: {
        year: true,
        reminderDays: true,
        domain: { select: { name: true } },
        requirements: {
          where: { required: true },
          select: { submissions: { select: { status: true } } },
        },
      },
    });
    const totals = schedules.reduce((result, schedule) => {
      const completion = completionForRequirements(schedule.requirements);
      result.completed += completion.completed;
      result.total += completion.total;
      return result;
    }, { completed: 0, total: 0 });
    const yearCounts = schedules.reduce((counts, schedule) => counts.set(schedule.year, (counts.get(schedule.year) ?? 0) + 1), new Map<number, number>());
    const year = [...yearCounts.entries()].sort((a, b) => b[1] - a[1] || (a[0] === 2027 ? -1 : b[0] === 2027 ? 1 : b[0] - a[0]))[0]?.[0] ?? 2027;
    const reminderDays = [...new Set(schedules.flatMap((schedule) => Array.isArray(schedule.reminderDays) ? schedule.reminderDays.filter((day): day is number => typeof day === "number" && day >= 0) : []))].sort((a, b) => b - a);
    const domains = executiveDomainNames.map(({ key, label: name }) => {
      const requirements = schedules.filter((schedule) => schedule.domain?.name === key).flatMap((schedule) => schedule.requirements);
      return { name, ...completionForRequirements(requirements) };
    });
    return { year, activeSchedules: schedules.length, reminderDays, completedRequiredDocs: totals.completed, totalRequiredDocs: totals.total, progress: totals.total ? Math.round((totals.completed / totals.total) * 100) : 0, systemActive: schedules.length > 0, domains };
  } catch {
    return empty;
  }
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
