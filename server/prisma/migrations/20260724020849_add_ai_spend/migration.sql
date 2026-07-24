-- CreateTable
CREATE TABLE `ai_spend` (
    `id` VARCHAR(191) NOT NULL,
    `orgId` VARCHAR(191) NOT NULL,
    `occurredAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `model` VARCHAR(64) NOT NULL,
    `inputTokens` INTEGER NOT NULL,
    `outputTokens` INTEGER NOT NULL,
    `costUsdMicros` BIGINT NOT NULL,
    `promptVersion` VARCHAR(32) NOT NULL,

    INDEX `ai_spend_orgId_occurredAt_idx`(`orgId`, `occurredAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
