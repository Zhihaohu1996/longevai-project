-- CreateTable
CREATE TABLE `incidents` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `residentId` VARCHAR(191) NOT NULL,
    `type` ENUM('FALL', 'MEDICATION_ERROR', 'BEHAVIORAL', 'SKIN_INJURY', 'ELOPEMENT', 'OTHER') NOT NULL,
    `severity` ENUM('MINOR', 'MODERATE', 'SEVERE') NOT NULL,
    `status` ENUM('OPEN', 'REVIEWING', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    `description` TEXT NOT NULL,
    `location` VARCHAR(120) NULL,
    `occurredAt` DATETIME(3) NOT NULL,
    `reportedById` VARCHAR(191) NULL,
    `resolvedById` VARCHAR(191) NULL,
    `resolvedAt` DATETIME(3) NULL,
    `resolution` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `incidents_orgId_status_occurredAt_idx`(`orgId`, `status`, `occurredAt`),
    INDEX `incidents_residentId_occurredAt_idx`(`residentId`, `occurredAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `incidents` ADD CONSTRAINT `incidents_residentId_fkey` FOREIGN KEY (`residentId`) REFERENCES `residents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
