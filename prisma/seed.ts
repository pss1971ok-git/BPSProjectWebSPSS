import { ContactGroup, PrismaClient, ScheduleCategory, ScheduleStatus, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const demoPassword = "SIPSS-Demo-2027!";

const domainNames = [
  "Prinsip Satu Data Indonesia",
  "Kualitas Data Statistik",
  "Proses Bisnis Statistik",
  "Kelembagaan Statistik",
  "Sistem Statistik Nasional",
];

const users = [
  { name: "Admin BPS Pangkal Pinang", email: "bps.admin@example.go.id", role: UserRole.BPS, organizationName: "BPS Kota Pangkal Pinang" },
  { name: "Admin Diskominfo", email: "diskominfo.admin@example.go.id", role: UserRole.DISKOMINFO, organizationName: "Dinas Komunikasi dan Informatika" },
  { name: "Admin Bapperida", email: "bapperida.admin@example.go.id", role: UserRole.BAPPERIDA, organizationName: "Bapperida Kota Pangkal Pinang" },
  { name: "Admin Lokus Prioritas", email: "lokus.admin@example.go.id", role: UserRole.LOKUS_PRIORITAS, organizationName: "OPD Lokus Prioritas" },
] as const;

const contacts = [
  ["Livio Mayesta", "08117172555", ContactGroup.BPS, "BPS Kota Pangkal Pinang"],
  ["Sarah Putri Utami", "085273836138", ContactGroup.BPS, "BPS Kota Pangkal Pinang"],
  ["Soraya Afkarina", "082228126072", ContactGroup.BPS, "BPS Kota Pangkal Pinang"],
  ["Darima", "081367504720", ContactGroup.DISKOMINFO, "Diskominfo"],
  ["Marlena", "085269369800", ContactGroup.DISKOMINFO, "Diskominfo"],
  ["Tiwi", "087894804595", ContactGroup.DISKOMINFO, "Diskominfo"],
  ["Rizki Eka", "089691587947", ContactGroup.DISKOMINFO, "Diskominfo"],
  ["Admin Bapperida", "081200000007", ContactGroup.BAPPERIDA, "Bapperida"],
  ["Admin Lokus Prioritas", "081200000008", ContactGroup.LOKUS_PRIORITAS, "OPD Lokus Prioritas"],
] as const;

const whatsappDevices = [
  { id: "seed-wa-device-fallback", namaSeksi: "Admin Utama BPS (Fallback)", nomorWa: "080000000001", isFallback: true },
  ...domainNames.map((_, index) => ({
    id: `seed-wa-device-domain-${index + 1}`,
    namaSeksi: `Domain ${index + 1} - Pengirim EPSS`,
    nomorWa: `08000000000${index + 2}`,
    isFallback: false,
  })),
] as const;

const monevDocuments = ["Undangan", "Dokumentasi", "Notulen", "Daftar Hadir"];

async function upsertSchedule(input: {
  id: string;
  title: string;
  description: string;
  year: number;
  semester?: number;
  category: ScheduleCategory;
  deadline: Date;
  reminderDays: number[];
  targetRole: UserRole;
  targetOrganization?: string;
  domainId?: string;
  whatsappDeviceId?: string;
  documentTypes: string[];
}) {
  const schedule = await prisma.schedule.upsert({
    where: { id: input.id },
    update: {
      title: input.title,
      description: input.description,
      year: input.year,
      semester: input.semester,
      category: input.category,
      status: ScheduleStatus.ACTIVE,
      deadline: input.deadline,
      reminderDays: input.reminderDays,
      targetRole: input.targetRole,
      targetOrganization: input.targetOrganization,
      domainId: input.domainId,
      whatsappDeviceId: input.whatsappDeviceId,
    },
    create: {
      id: input.id,
      title: input.title,
      description: input.description,
      year: input.year,
      semester: input.semester,
      category: input.category,
      status: ScheduleStatus.ACTIVE,
      deadline: input.deadline,
      reminderDays: input.reminderDays,
      targetRole: input.targetRole,
      targetOrganization: input.targetOrganization,
      domainId: input.domainId,
      whatsappDeviceId: input.whatsappDeviceId,
    },
  });

  for (const [index, documentType] of input.documentTypes.entries()) {
    await prisma.evidenceRequirement.upsert({
      where: { scheduleId_documentType: { scheduleId: schedule.id, documentType } },
      update: { sortOrder: index + 1, required: true },
      create: { scheduleId: schedule.id, documentType, sortOrder: index + 1, required: true },
    });
  }
  return schedule;
}

async function main() {
  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const devices = new Map<string, { id: string }>();
  for (const device of whatsappDevices) {
    const record = await prisma.whatsappDevice.upsert({
      where: { id: device.id },
      update: { namaSeksi: device.namaSeksi, nomorWa: device.nomorWa, isFallback: device.isFallback, isActive: true },
      create: { ...device, apiToken: `REPLACE_WITH_FONNTE_TOKEN_${device.id.toUpperCase().replaceAll("-", "_")}` },
    });
    devices.set(device.id, record);
  }

  const domains = [];
  for (const [index, name] of domainNames.entries()) {
    const record = await prisma.epssDomain.upsert({
      where: { name },
      update: { sortOrder: index + 1, whatsappDeviceId: devices.get(`seed-wa-device-domain-${index + 1}`)?.id },
      create: {
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        sortOrder: index + 1,
        whatsappDeviceId: devices.get(`seed-wa-device-domain-${index + 1}`)?.id,
      },
    });
    domains.push(record);
  }

  const userRecords = new Map<UserRole, { id: string }>();
  for (const user of users) {
    const record = await prisma.user.upsert({ where: { email: user.email }, update: { ...user, passwordHash }, create: { ...user, passwordHash } });
    userRecords.set(user.role, record);
  }

  for (const [domainIndex, domain] of domains.entries()) {
    for (const semester of [1, 2]) {
      const month = semester === 1 ? 4 : 10;
      await upsertSchedule({
        id: `seed-monev-2027-domain-${domainIndex + 1}-semester-${semester}`,
        title: `Monev Semester ${semester} - ${domain.name}`,
        description: `Pertemuan monitoring dan evaluasi domain EPSS ${domainIndex + 1}.`,
        year: 2027,
        semester,
        category: ScheduleCategory.MONEV_SEMESTER,
        deadline: new Date(Date.UTC(2027, month, 10 + domainIndex * 2)),
        reminderDays: [7, 3, 1],
        targetRole: UserRole.DISKOMINFO,
        targetOrganization: "Dinas Komunikasi dan Informatika",
        domainId: domain.id,
        whatsappDeviceId: domain.whatsappDeviceId ?? undefined,
        documentTypes: monevDocuments,
      });
    }
  }

  await upsertSchedule({
    id: "seed-kajian-2027",
    title: "Kajian Statistik Sektoral Kota Pangkal Pinang",
    description: "Laporan kajian dan dokumen pendukung analisis statistik sektoral.",
    year: 2027,
    category: ScheduleCategory.KAJIAN,
    deadline: new Date(Date.UTC(2027, 10, 20)),
    reminderDays: [14, 7, 3, 1],
    targetRole: UserRole.BAPPERIDA,
    targetOrganization: "Bapperida Kota Pangkal Pinang",
    documentTypes: ["Laporan Kajian", "Dokumen Pendukung"],
  });
  await upsertSchedule({
    id: "seed-musrenbang-2027",
    title: "Musrenbang Kota Pangkal Pinang",
    description: "Dokumentasi pelaksanaan, notulen, dan daftar hadir Musrenbang.",
    year: 2027,
    category: ScheduleCategory.MUSRENBANG,
    deadline: new Date(Date.UTC(2027, 11, 10)),
    reminderDays: [14, 7, 3, 1],
    targetRole: UserRole.BAPPERIDA,
    targetOrganization: "Bapperida Kota Pangkal Pinang",
    documentTypes: ["Dokumentasi", "Notulen", "Daftar Hadir"],
  });

  for (const [index, domain] of domains.entries()) {
    await upsertSchedule({
      id: `seed-lokus-2027-domain-${index + 1}`,
      title: `Pemenuhan Indikator ${domain.name}`,
      description: `Bukti dukung indikator prioritas untuk ${domain.name}.`,
      year: 2027,
      category: ScheduleCategory.EPSS_INDICATOR,
      deadline: new Date(Date.UTC(2027, 5, 18 + index)),
      reminderDays: [7, 3, 1],
      targetRole: UserRole.LOKUS_PRIORITAS,
      targetOrganization: "OPD Lokus Prioritas",
      domainId: domain.id,
      whatsappDeviceId: domain.whatsappDeviceId ?? undefined,
      documentTypes: [`Bukti Indikator Domain ${index + 1}`],
    });
  }

  for (const [name, phone, group, organization] of contacts) {
    await prisma.broadcastContact.upsert({ where: { phone }, update: { name, group, organization, active: true }, create: { name, phone, group, organization } });
  }

  console.log(`Seeded ${users.length} users, ${domains.length} domains, 10 Monev schedules, 2 Bapperida schedules, 5 Lokus schedules, ${contacts.length} contacts, and ${devices.size} WhatsApp devices.`);
  console.log(`Demo password: ${demoPassword}`);
  console.log(`User IDs available for assignments: ${Array.from(userRecords.values()).map((user) => user.id).join(", ")}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
