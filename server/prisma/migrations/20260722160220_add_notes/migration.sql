-- CreateTable
CREATE TABLE `notes` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `residentId` VARCHAR(191) NOT NULL,
    `authorId` VARCHAR(191) NULL,
    `area` ENUM('CLINICAL', 'PSYCH', 'PHYSIO', 'NUTRITION', 'NURSING', 'COORDINATION', 'GENERAL') NOT NULL DEFAULT 'GENERAL',
    `body` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `notes_residentId_createdAt_idx`(`residentId`, `createdAt`),
    INDEX `notes_orgId_area_idx`(`orgId`, `area`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `notes` ADD CONSTRAINT `notes_residentId_fkey` FOREIGN KEY (`residentId`) REFERENCES `residents`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
