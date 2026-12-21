-- inStock = 0 od sada znači „Rasprodano" (knjiga ostaje na stranici); hidden = 1 je sakriva.
ALTER TABLE `Book` ADD COLUMN `hidden` BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX `Book_hidden_createdAt_idx` ON `Book`(`hidden`, `createdAt`);

-- Čeka opis i cijenu od izdavača, pa ostaje sakrivena kao i do sada.
UPDATE `Book` SET `hidden` = true WHERE `title` = 'Kolumne iz tame regiona' AND `inStock` = false;

-- Rasprodani naslovi po spisku izdavača od 21.12.2026.
UPDATE `Book` SET `inStock` = false, `updatedAt` = CURRENT_TIMESTAMP(3) WHERE `title` IN (
  '(NE) MIRNA BOSNA',
  'Al tempo: psychografia pseudologiae phantastica',
  'Balkanska priča',
  'Bosnom hodim',
  'Elektronička špilja',
  'Epistolarna simfonija',
  'Fojnički grbovnik',
  'Hiljadu i druga noć',
  'Janus sa tri lica',
  'Kad sam bio mlađan momak ja',
  'Kafe na tri čoška',
  'Ključ besmrtnosti',
  'Majka kraljica Katarina Kosača Kotromanić',
  'Majke Srebrenice + CD-e',
  'Mario Mikulić - crteži',
  'Nedovršen',
  'O književnosti i piscima',
  'O kolodvoru i putniku',
  'Putevi znanja - Moj put',
  'Slika bez okvira',
  'Sreća nakon sreće',
  'Tito za početnike',
  'Tražeći Allaha nađoh Isusa',
  'Trpi li Bog zulum',
  'Uspomene / Radost i tuga made in Yuga'
);
