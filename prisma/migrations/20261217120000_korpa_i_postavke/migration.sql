-- Korpa (više knjiga i količina po narudžbi), valuta i država narudžbe,
-- postavke prodaje iz admina (prekidač, dostava BiH i inostranstvo).

-- Postavke: jedan red, prodaja ostaje isključena dok je admin ne uključi.
CREATE TABLE `Setting` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `prodajaUkljucena` BOOLEAN NOT NULL DEFAULT false,
    `dostavaBihKm` DECIMAL(8, 2) NOT NULL DEFAULT 7.00,
    `zona1PrvaEur` DECIMAL(8, 2) NOT NULL DEFAULT 19.00,
    `zona1SljedecaEur` DECIMAL(8, 2) NOT NULL DEFAULT 5.00,
    `zona2PrvaEur` DECIMAL(8, 2) NOT NULL DEFAULT 22.00,
    `zona2SljedecaEur` DECIMAL(8, 2) NOT NULL DEFAULT 8.00,
    `zona3PrvaEur` DECIMAL(8, 2) NOT NULL DEFAULT 25.00,
    `zona3SljedecaEur` DECIMAL(8, 2) NOT NULL DEFAULT 9.00,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `Setting` (`id`, `prodajaUkljucena`, `updatedAt`) VALUES (1, false, CURRENT_TIMESTAMP(3));

-- Narudžba više nije vezana za jednu knjigu.
ALTER TABLE `Order` DROP FOREIGN KEY `Order_bookId_fkey`;

ALTER TABLE `Order`
    MODIFY `bookId` INTEGER NULL,
    ADD COLUMN `country` VARCHAR(191) NOT NULL DEFAULT 'Bosna i Hercegovina',
    ADD COLUMN `currency` ENUM('BAM', 'EUR') NOT NULL DEFAULT 'BAM';

ALTER TABLE `Order` ADD CONSTRAINT `Order_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Stavke narudžbe
CREATE TABLE `OrderItem` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `orderId` INTEGER NOT NULL,
    `bookId` INTEGER NULL,
    `title` VARCHAR(191) NOT NULL,
    `author` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitPrice` DECIMAL(8, 2) NOT NULL,

    INDEX `OrderItem_orderId_idx`(`orderId`),
    INDEX `OrderItem_bookId_idx`(`bookId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_bookId_fkey` FOREIGN KEY (`bookId`) REFERENCES `Book`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Stare narudžbe (jedna knjiga, jedan primjerak) dobijaju svoju stavku.
INSERT INTO `OrderItem` (`orderId`, `bookId`, `title`, `author`, `quantity`, `unitPrice`)
SELECT o.`id`, o.`bookId`, b.`title`, b.`author`, 1, o.`bookPrice`
FROM `Order` o
JOIN `Book` b ON b.`id` = o.`bookId`;
