-- CreateTable
CREATE TABLE `finance_entries` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `periodMonth` DATE NOT NULL,
    `kind` ENUM('REVENUE', 'EXPENSE') NOT NULL,
    `category` ENUM('RESIDENT_FEES', 'SUBSIDIES', 'ACTIVITIES', 'OTHER_REVENUE', 'CLINICAL', 'NUTRITION', 'THERAPY', 'ADMIN', 'FACILITIES') NOT NULL,
    `amountCentavos` BIGINT NOT NULL,
    `note` VARCHAR(255) NULL,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `finance_entries_orgId_periodMonth_idx`(`orgId`, `periodMonth`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `budgets` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `periodMonth` DATE NOT NULL,
    `department` ENUM('RESIDENT_FEES', 'SUBSIDIES', 'ACTIVITIES', 'OTHER_REVENUE', 'CLINICAL', 'NUTRITION', 'THERAPY', 'ADMIN', 'FACILITIES') NOT NULL,
    `amountCentavos` BIGINT NOT NULL,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `budgets_orgId_periodMonth_department_key`(`orgId`, `periodMonth`, `department`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `finance_periods` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `periodMonth` DATE NOT NULL,
    `bedsTotal` INTEGER NOT NULL,
    `bedsOccupied` INTEGER NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `finance_periods_orgId_periodMonth_key`(`orgId`, `periodMonth`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
