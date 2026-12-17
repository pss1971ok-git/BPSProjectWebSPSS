import { NextRequest, NextResponse } from "next/server";
import { ScheduleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buildReminderMessage, getReminderRecipients, sendWhatsAppBroadcast } from "@/services/whatsappService";

function isAuthorized(request: NextRequest) {
  const expected = process.env.CRON_SECRET;
  return Boolean(expected && request.headers.get("authorization") === `Bearer ${expected}`);
}

function daysUntil(deadline: Date, now: Date) {
  return Math.ceil((deadline.getTime() - now.getTime()) / 86_400_000);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const schedules = await prisma.schedule.findMany({
    where: { status: ScheduleStatus.ACTIVE, deadline: { gte: now, lte: new Date(now.getTime() + 7 * 86_400_000) } },
    include: { requirements: { where: { required: true }, include: { submissions: { select: { status: true } } } }, domain: true },
  });
  const dispatched: Array<{ scheduleId: string; sent: number; failed: number }> = [];

  for (const schedule of schedules) {
    const reminderDays = Array.isArray(schedule.reminderDays) ? schedule.reminderDays.filter((value): value is number => typeof value === "number") : [];
    if (!reminderDays.includes(daysUntil(schedule.deadline, now))) continue;
    const incompleteDocuments = schedule.requirements.filter((requirement) => !requirement.submissions.some((submission) => submission.status === "SUBMITTED" || submission.status === "VERIFIED")).map((requirement) => requirement.documentType);
    if (incompleteDocuments.length === 0) continue;

    const recipients = await getReminderRecipients(schedule.targetRole);
    if (recipients.length === 0) continue;
    const message = buildReminderMessage({ recipientName: "Bapak/Ibu", scheduleTitle: schedule.title, deadline: schedule.deadline, incompleteDocuments });
    const results = await sendWhatsAppBroadcast({ scheduleId: schedule.id, recipients, message });
    dispatched.push({ scheduleId: schedule.id, sent: results.filter((result) => result.status === "SENT").length, failed: results.filter((result) => result.status === "FAILED").length });
  }

  return NextResponse.json({ processedAt: now.toISOString(), dispatched });
}
