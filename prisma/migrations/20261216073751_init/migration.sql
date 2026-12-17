-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(30) NULL,
    `role` ENUM('BPS', 'DISKOMINFO', 'BAPPERIDA', 'LOKUS_PRIORITAS') NOT NULL,
    `organizationName` VARCHAR(191) NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `User_email_key`(`email`),
    INDEX `User_role_status_idx`(`role`, `status`),
    INDEX `User_organizationName_idx`(`organizationName`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EpssDomain` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `slug` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `sortOrder` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `EpssDomain_name_key`(`name`),
    UNIQUE INDEX `EpssDomain_slug_key`(`slug`),
    INDEX `EpssDomain_sortOrder_idx`(`sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Schedule` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(200) NOT NULL,
    `description` TEXT NULL,
    `year` INTEGER NOT NULL,
    `semester` INTEGER NULL,
    `category` ENUM('MONEV_SEMESTER', 'KAJIAN', 'MUSRENBANG', 'EPSS_INDICATOR', 'OTHER') NOT NULL,
    `status` ENUM('DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED') NOT NULL DEFAULT 'DRAFT',
    `deadline` DATETIME(3) NOT NULL,
    `reminderDays` JSON NOT NULL,
    `targetRole` ENUM('BPS', 'DISKOMINFO', 'BAPPERIDA', 'LOKUS_PRIORITAS') NOT NULL,
    `targetOrganization` VARCHAR(191) NULL,
    `assignedUserId` VARCHAR(191) NULL,
    `domainId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Schedule_year_status_deadline_idx`(`year`, `status`, `deadline`),
    INDEX `Schedule_targetRole_year_idx`(`targetRole`, `year`),
    INDEX `Schedule_domainId_idx`(`domainId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EvidenceRequirement` (
    `id` VARCHAR(191) NOT NULL,
    `scheduleId` VARCHAR(191) NOT NULL,
    `documentType` VARCHAR(100) NOT NULL,
    `description` TEXT NULL,
    `required` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EvidenceRequirement_scheduleId_required_idx`(`scheduleId`, `required`),
    UNIQUE INDEX `EvidenceRequirement_scheduleId_documentType_key`(`scheduleId`, `documentType`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `EvidenceSubmission` (
    `id` VARCHAR(191) NOT NULL,
    `scheduleId` VARCHAR(191) NOT NULL,
    `requirementId` VARCHAR(191) NOT NULL,
    `submittedById` VARCHAR(191) NOT NULL,
    `status` ENUM('NOT_SUBMITTED', 'SUBMITTED', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'NOT_SUBMITTED',
    `originalFilename` VARCHAR(255) NULL,
    `storedFilename` VARCHAR(255) NULL,
    `mimeType` VARCHAR(100) NULL,
    `fileSize` INTEGER NULL,
    `driveFileId` VARCHAR(255) NULL,
    `driveWebViewLink` TEXT NULL,
    `reviewerNote` TEXT NULL,
    `submittedAt` DATETIME(3) NULL,
    `reviewedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `EvidenceSubmission_status_submittedAt_idx`(`status`, `submittedAt`),
    INDEX `EvidenceSubmission_driveFileId_idx`(`driveFileId`),
    UNIQUE INDEX `EvidenceSubmission_scheduleId_requirementId_submittedById_key`(`scheduleId`, `requirementId`, `submittedById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BroadcastContact` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(30) NOT NULL,
    `group` ENUM('BPS', 'DISKOMINFO', 'BAPPERIDA', 'LOKUS_PRIORITAS') NOT NULL,
    `organization` VARCHAR(191) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `BroadcastContact_phone_key`(`phone`),
    INDEX `BroadcastContact_group_active_idx`(`group`, `active`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NotificationLog` (
    `id` VARCHAR(191) NOT NULL,
    `scheduleId` VARCHAR(191) NULL,
    `contactId` VARCHAR(191) NOT NULL,
    `status` ENUM('SENT', 'FAILED') NOT NULL,
    `message` TEXT NOT NULL,
    `provider` VARCHAR(80) NULL,
    `providerId` VARCHAR(255) NULL,
    `error` TEXT NULL,
    `sentAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `NotificationLog_scheduleId_sentAt_idx`(`scheduleId`, `sentAt`),
    INDEX `NotificationLog_contactId_status_idx`(`contactId`, `status`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Schedule` ADD CONSTRAINT `Schedule_domainId_fkey` FOREIGN KEY (`domainId`) REFERENCES `EpssDomain`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Schedule` ADD CONSTRAINT `Schedule_assignedUserId_fkey` FOREIGN KEY (`assignedUserId`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EvidenceRequirement` ADD CONSTRAINT `EvidenceRequirement_scheduleId_fkey` FOREIGN KEY (`scheduleId`) REFERENCES `Schedule`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EvidenceSubmission` ADD CONSTRAINT `EvidenceSubmission_scheduleId_fkey` FOREIGN KEY (`scheduleId`) REFERENCES `Schedule`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EvidenceSubmission` ADD CONSTRAINT `EvidenceSubmission_requirementId_fkey` FOREIGN KEY (`requirementId`) REFERENCES `EvidenceRequirement`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EvidenceSubmission` ADD CONSTRAINT `EvidenceSubmission_submittedById_fkey` FOREIGN KEY (`submittedById`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotificationLog` ADD CONSTRAINT `NotificationLog_scheduleId_fkey` FOREIGN KEY (`scheduleId`) REFERENCES `Schedule`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotificationLog` ADD CONSTRAINT `NotificationLog_contactId_fkey` FOREIGN KEY (`contactId`) REFERENCES `BroadcastContact`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
