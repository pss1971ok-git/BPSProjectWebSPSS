/*
  Warnings:

  - Added the required column `deviceUsed` to the `NotificationLog` table without a default value. This is not possible if the table is not empty.
  - Added the required column `recipientPhone` to the `NotificationLog` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `NotificationLog` DROP FOREIGN KEY `NotificationLog_contactId_fkey`;

-- AlterTable
ALTER TABLE `EpssDomain` ADD COLUMN `whatsappDeviceId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `NotificationLog` ADD COLUMN `deviceId` VARCHAR(191) NULL,
    ADD COLUMN `deviceUsed` VARCHAR(180) NOT NULL,
    ADD COLUMN `rawResponse` TEXT NULL,
    ADD COLUMN `recipientPhone` VARCHAR(30) NOT NULL,
    MODIFY `contactId` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `Schedule` ADD COLUMN `whatsappDeviceId` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `WhatsappDevice` (
    `id` VARCHAR(191) NOT NULL,
    `namaSeksi` VARCHAR(150) NOT NULL,
    `nomorWa` VARCHAR(30) NOT NULL,
    `apiToken` VARCHAR(255) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `isFallback` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `WhatsappDevice_namaSeksi_key`(`namaSeksi`),
    UNIQUE INDEX `WhatsappDevice_nomorWa_key`(`nomorWa`),
    INDEX `WhatsappDevice_isActive_isFallback_idx`(`isActive`, `isFallback`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `EpssDomain_whatsappDeviceId_idx` ON `EpssDomain`(`whatsappDeviceId`);

-- CreateIndex
CREATE INDEX `NotificationLog_deviceId_sentAt_idx` ON `NotificationLog`(`deviceId`, `sentAt`);

-- CreateIndex
CREATE INDEX `Schedule_whatsappDeviceId_idx` ON `Schedule`(`whatsappDeviceId`);

-- AddForeignKey
ALTER TABLE `EpssDomain` ADD CONSTRAINT `EpssDomain_whatsappDeviceId_fkey` FOREIGN KEY (`whatsappDeviceId`) REFERENCES `WhatsappDevice`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Schedule` ADD CONSTRAINT `Schedule_whatsappDeviceId_fkey` FOREIGN KEY (`whatsappDeviceId`) REFERENCES `WhatsappDevice`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotificationLog` ADD CONSTRAINT `NotificationLog_contactId_fkey` FOREIGN KEY (`contactId`) REFERENCES `BroadcastContact`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotificationLog` ADD CONSTRAINT `NotificationLog_deviceId_fkey` FOREIGN KEY (`deviceId`) REFERENCES `WhatsappDevice`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
