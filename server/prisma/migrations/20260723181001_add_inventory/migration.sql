-- CreateTable
CREATE TABLE `inventory_items` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `code` VARCHAR(40) NOT NULL,
    `nameEs` VARCHAR(120) NOT NULL,
    `nameEn` VARCHAR(120) NOT NULL,
    `unit` VARCHAR(16) NOT NULL,
    `stockQty` DECIMAL(10, 2) NOT NULL,
    `minQty` DECIMAL(10, 2) NOT NULL,
    `updatedById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `inventory_items_orgId_code_key`(`orgId`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
