-- CreateTable
CREATE TABLE `care_cycles` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `residentId` VARCHAR(191) NOT NULL,
    `cycleNumber` INTEGER NOT NULL DEFAULT 1,
    `startDate` DATE NOT NULL,
    `lengthWeeks` INTEGER NOT NULL DEFAULT 16,
    `status` ENUM('ACTIVE', 'COMPLETED', 'DISCHARGED') NOT NULL DEFAULT 'ACTIVE',
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `care_cycles_orgId_status_idx`(`orgId`, `status`),
    INDEX `care_cycles_residentId_idx`(`residentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `care_milestones` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `cycleId` VARCHAR(191) NOT NULL,
    `residentId` VARCHAR(191) NOT NULL,
    `week` INTEGER NOT NULL,
    `type` ENUM('INTAKE', 'WEEK4_REVIEW', 'MIDPOINT', 'WEEK12_REASSESS', 'FINAL') NOT NULL,
    `completedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `care_milestones_cycleId_week_idx`(`cycleId`, `week`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `care_cycles` ADD CONSTRAINT `care_cycles_residentId_fkey` FOREIGN KEY (`residentId`) REFERENCES `residents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `care_milestones` ADD CONSTRAINT `care_milestones_cycleId_fkey` FOREIGN KEY (`cycleId`) REFERENCES `care_cycles`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
