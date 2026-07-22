-- CreateTable
CREATE TABLE `assessments` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `residentId` VARCHAR(191) NOT NULL,
    `type` ENUM('BARTHEL', 'GDS', 'WHOQOL', 'TUG', 'MMSE', 'BMI') NOT NULL,
    `score` DECIMAL(8, 2) NOT NULL,
    `detail` JSON NULL,
    `assessedById` VARCHAR(191) NULL,
    `assessedAt` DATETIME(3) NOT NULL,
    `note` VARCHAR(500) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `assessments_residentId_type_assessedAt_idx`(`residentId`, `type`, `assessedAt`),
    INDEX `assessments_orgId_type_idx`(`orgId`, `type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `assessments` ADD CONSTRAINT `assessments_residentId_fkey` FOREIGN KEY (`residentId`) REFERENCES `residents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
