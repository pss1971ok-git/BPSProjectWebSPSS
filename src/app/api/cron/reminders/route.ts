import { NextRequest, NextResponse } from "next/server";
import { NotificationStatus, ScheduleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildReminderMessage, getReminderReadiness, sendWhatsAppBroadcast } from "@/services/whatsappService";

const JAKARTA_TIME_ZONE = "Asia/Jakarta";
const DAY_MS = 86_400_000;

function isAuthorized(request: NextRequest) {
  const expected = process.env.CRON_SECRET;
  return Boolean(expected && request.headers.get("authorization") === `Bearer ${expected}`);
}

function jakartaParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: JAKARTA_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  return { year: Number(parts.find((part) => part.type === "year")?.value), month: Number(parts.find((part) => part.type === "month")?.value), day: Number(parts.find((part) => part.type === "day")?.value) };
}

function jakartaCalendarDay(date: Date) {
  const parts = jakartaParts(date);
  return Date.UTC(parts.year, parts.month - 1, parts.day);
}

function startOfJakartaDay(date: Date) {
  return new Date(jakartaCalendarDay(date) - 7 * 60 * 60 * 1000);
}

function daysUntil(deadline: Date, now: Date) {
  return Math.round((jakartaCalendarDay(deadline) - jakartaCalendarDay(now)) / DAY_MS);
}

function skipReason(schedule: { id: string; title: string; targetRole: string; domain?: { name: string } | null }, reason: string, diffDays?: number, reminderDays?: number[]) {
  return { scheduleId: schedule.id, title: schedule.title, targetRole: schedule.targetRole, domain: schedule.domain?.name ?? null, ...(typeof diffDays === "number" ? { diffDays } : {}), ...(reminderDays ? { reminderDays } : {}), reason };
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const todayStart = startOfJakartaDay(now);
  const tomorrowStart = new Date(todayStart.getTime() + DAY_MS);
  const schedules = await prisma.schedule.findMany({
    where: { status: ScheduleStatus.ACTIVE },
    include: { requirements: { where: { required: true }, include: { submissions: { select: { status: true } } } }, domain: true },
    orderBy: { deadline: "asc" },
  });
  const dispatched: Array<{ scheduleId: string; sent: number; failed: number }> = [];
  const skipped: Array<Record<string, unknown>> = [];

  for (const schedule of schedules) {
    const reminderDays = Array.isArray(schedule.reminderDays) ? schedule.reminderDays.filter((value): value is number => typeof value === "number") : [];
    const diffDays = daysUntil(schedule.deadline, now);
    if (!reminderDays.includes(diffDays)) {
      skipped.push(skipReason(schedule, `diffDays: ${diffDays} not in [${reminderDays.join(", ")}]`, diffDays, reminderDays));
      continue;
    }

    const incompleteDocuments = schedule.requirements.filter((requirement) => !requirement.submissions.some((submission) => submission.status === "SUBMITTED" || submission.status === "VERIFIED")).map((requirement) => requirement.documentType);
    if (incompleteDocuments.length === 0) {
      skipped.push(skipReason(schedule, "all required documents are already submitted or verified", diffDays, reminderDays));
      continue;
    }

    const alreadySentToday = await prisma.notificationLog.findFirst({ where: { scheduleId: schedule.id, status: NotificationStatus.SENT, sentAt: { gte: todayStart, lt: tomorrowStart } }, select: { id: true } });
    if (alreadySentToday) {
      skipped.push(skipReason(schedule, "already sent today", diffDays, reminderDays));
      continue;
    }

    const readiness = await getReminderReadiness(schedule.id, schedule.targetRole);
    if (readiness.recipients.length === 0) {
      skipped.push(skipReason(schedule, `no active contacts for PIC ${schedule.targetRole}`, diffDays, reminderDays));
      continue;
    }
    if (!readiness.hasConnectedToken) {
      const deviceNames = readiness.devices.map((device) => device.namaSeksi).join(", ") || "domain/fallback device";
      skipped.push(skipReason(schedule, `no connected token for ${deviceNames}`, diffDays, reminderDays));
      continue;
    }

    const message = buildReminderMessage({ recipientName: "Bapak/Ibu", scheduleTitle: schedule.title, deadline: schedule.deadline, incompleteDocuments, targetRole: schedule.targetRole });
    const results = await sendWhatsAppBroadcast({ scheduleId: schedule.id, recipients: readiness.recipients, message });
    dispatched.push({ scheduleId: schedule.id, sent: results.filter((result) => result.status === NotificationStatus.SENT).length, failed: results.filter((result) => result.status === NotificationStatus.FAILED).length });
  }

  return NextResponse.json({ processedAt: now.toISOString(), timezone: JAKARTA_TIME_ZONE, dispatched, skipped }, { headers: { "Cache-Control": "no-store" } });
}
