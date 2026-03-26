-- New Zootopia schema based on ER diagram
-- WARNING: This script DROPS existing tables/views and creates a fresh schema.
-- Make sure you have backed up any important data before running it.

SET FOREIGN_KEY_CHECKS = 0;

-- Drop views if they exist
DROP VIEW IF EXISTS v_worker_assignments;
DROP VIEW IF EXISTS v_enclosure_occupancy;
DROP VIEW IF EXISTS v_animal_overview;

-- Drop old tables (from previous design)
DROP TABLE IF EXISTS admission_ticket;
DROP TABLE IF EXISTS food_transaction_item;
DROP TABLE IF EXISTS food_transaction;
DROP TABLE IF EXISTS gift_shop_transaction;
DROP TABLE IF EXISTS maintenance_log;
DROP TABLE IF EXISTS membership_type;
DROP TABLE IF EXISTS menu_item;
DROP TABLE IF EXISTS species;
DROP TABLE IF EXISTS ticket_type;
DROP TABLE IF EXISTS zookeeper_assignment;

-- Drop tables that are being recreated with the new schema
DROP TABLE IF EXISTS VetRecord;
DROP TABLE IF EXISTS FeedingSchedule;
DROP TABLE IF EXISTS Ticket;
DROP TABLE IF EXISTS CustomerMembership;
DROP TABLE IF EXISTS `TransactionItem`;
DROP TABLE IF EXISTS `Transaction`;
DROP TABLE IF EXISTS Product;
DROP TABLE IF EXISTS Event;
DROP TABLE IF EXISTS UserAccount;
DROP TABLE IF EXISTS Animal;
DROP TABLE IF EXISTS Worker;
DROP TABLE IF EXISTS Customer;
DROP TABLE IF EXISTS GiftShop;
DROP TABLE IF EXISTS FoodStand;
DROP TABLE IF EXISTS Enclosure;

-- Also drop any legacy lowercase table names
DROP TABLE IF EXISTS animal;
DROP TABLE IF EXISTS customer;
DROP TABLE IF EXISTS customer_membership;
DROP TABLE IF EXISTS enclosure;
DROP TABLE IF EXISTS event;
DROP TABLE IF EXISTS feeding_schedule;
DROP TABLE IF EXISTS food_stand;
DROP TABLE IF EXISTS gift_shop;
DROP TABLE IF EXISTS product;
DROP TABLE IF EXISTS ticket;
DROP TABLE IF EXISTS transaction;
DROP TABLE IF EXISTS transaction_item;
DROP TABLE IF EXISTS user_account;
DROP TABLE IF EXISTS vet_record;
DROP TABLE IF EXISTS worker;

SET FOREIGN_KEY_CHECKS = 1;

-- =========================
-- Core location / animal tables
-- =========================

CREATE TABLE Enclosure (
    enclosure_id        INT AUTO_INCREMENT PRIMARY KEY,
    name                VARCHAR(255)      NOT NULL,
    enclosure_type      VARCHAR(100)      NOT NULL,
    capacity            INT               NOT NULL,
    current_occupancy   INT               NOT NULL DEFAULT 0,
    location_zone       VARCHAR(100)      NOT NULL,
    maintenance_cost    DECIMAL(10,2)     NOT NULL
) ENGINE=InnoDB;

CREATE TABLE GiftShop (
    gift_shop_id    INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(255)      NOT NULL,
    location        VARCHAR(255)      NOT NULL,
    opening_time    TIME              NOT NULL,
    closing_time    TIME              NOT NULL
) ENGINE=InnoDB;

CREATE TABLE FoodStand (
    food_stand_id   INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(255)      NOT NULL,
    location        VARCHAR(255)      NOT NULL,
    opening_time    TIME              NOT NULL,
    closing_time    TIME              NOT NULL
) ENGINE=InnoDB;

CREATE TABLE Worker (
    worker_id       INT AUTO_INCREMENT PRIMARY KEY,
    supervisor_id   INT NULL,
    enclosure_id    INT NULL,
    first_name      VARCHAR(100)     NOT NULL,
    last_name       VARCHAR(100)     NOT NULL,
    role            VARCHAR(100)     NOT NULL,
    hire_date       DATE             NOT NULL,
    salary          DECIMAL(10,2)    NOT NULL,
    CONSTRAINT fk_worker_supervisor
        FOREIGN KEY (supervisor_id) REFERENCES Worker(worker_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_worker_enclosure
        FOREIGN KEY (enclosure_id) REFERENCES Enclosure(enclosure_id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE Customer (
    customer_id         INT AUTO_INCREMENT PRIMARY KEY,
    first_name          VARCHAR(100)      NOT NULL,
    last_name           VARCHAR(100)      NOT NULL,
    email               VARCHAR(255)      NOT NULL UNIQUE,
    phone               VARCHAR(50),
    registration_date   DATE              NOT NULL,
    date_of_birth       DATE              NOT NULL
) ENGINE=InnoDB;

CREATE TABLE species (
    species_id          INT AUTO_INCREMENT PRIMARY KEY,
    common_name         VARCHAR(255)      NOT NULL,
    scientific_name     VARCHAR(255)      NOT NULL,
    conservation_status VARCHAR(100),
    diet_type           VARCHAR(100)
) ENGINE=InnoDB;

CREATE TABLE Animal (
    animal_id       INT AUTO_INCREMENT PRIMARY KEY,
    enclosure_id    INT              NOT NULL,
    common_name     VARCHAR(255),
    scientific_name VARCHAR(255),
    name            VARCHAR(255)     NOT NULL,
    birth_date      DATE,
    sex             CHAR(1),
    health_status   VARCHAR(100),
    weight          DECIMAL(10,2),
    CONSTRAINT fk_animal_enclosure
        FOREIGN KEY (enclosure_id) REFERENCES Enclosure(enclosure_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =========================
-- Animal care
-- =========================

CREATE TABLE VetRecord (
    vet_record_id   INT AUTO_INCREMENT PRIMARY KEY,
    animal_id       INT              NOT NULL,
    worker_id       INT              NOT NULL,
    visit_date      DATE             NOT NULL,
    diagnosis       TEXT,
    treatment       TEXT,
    notes           TEXT,
    cost            DECIMAL(10,2),
    CONSTRAINT fk_vetrecord_animal
        FOREIGN KEY (animal_id) REFERENCES Animal(animal_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_vetrecord_worker
        FOREIGN KEY (worker_id) REFERENCES Worker(worker_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE FeedingSchedule (
    feeding_schedule_id INT AUTO_INCREMENT PRIMARY KEY,
    animal_id           INT           NOT NULL,
    worker_id           INT           NOT NULL,
    feeding_time        TIME          NOT NULL,
    food_type           VARCHAR(255)  NOT NULL,
    quantity            DECIMAL(10,2) NOT NULL,
    frequency           VARCHAR(100)  NOT NULL,
    CONSTRAINT fk_feed_animal
        FOREIGN KEY (animal_id) REFERENCES Animal(animal_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_feed_worker
        FOREIGN KEY (worker_id) REFERENCES Worker(worker_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =========================
-- Customer tickets & membership
-- =========================

CREATE TABLE Ticket (
    ticket_id       INT AUTO_INCREMENT PRIMARY KEY,
    customer_id     INT             NOT NULL,
    age             VARCHAR(50)     NOT NULL,
    price           DECIMAL(10,2)   NOT NULL,
    valid_days      INT             NOT NULL,
    description     TEXT,
    CONSTRAINT fk_ticket_customer
        FOREIGN KEY (customer_id) REFERENCES Customer(customer_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE CustomerMembership (
    membership_id   INT AUTO_INCREMENT PRIMARY KEY,
    customer_id     INT             NOT NULL,
    age             VARCHAR(50)     NOT NULL,
    price           INT             NOT NULL,
    membership_tier VARCHAR(100)    NOT NULL,
    start_date      DATE            NOT NULL,
    benefits        TEXT,
    CONSTRAINT fk_membership_customer
        FOREIGN KEY (customer_id) REFERENCES Customer(customer_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ticket_type (
    ticket_type_id INT AUTO_INCREMENT PRIMARY KEY,
    name           VARCHAR(255)     NOT NULL,
    price          DECIMAL(10,2),
    valid_days     INT,
    description    TEXT
) ENGINE=InnoDB;

CREATE TABLE membership_type (
    membership_type_id INT AUTO_INCREMENT PRIMARY KEY,
    name                 VARCHAR(255) NOT NULL,
    price                DECIMAL(10,2),
    duration_months      INT,
    benefits             TEXT
) ENGINE=InnoDB;

-- =========================
-- Products & transactions
-- =========================

CREATE TABLE Product (
    product_id      INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(255)    NOT NULL,
    product_price   DECIMAL(10,2)   NOT NULL,
    category        VARCHAR(100),
    description     TEXT
) ENGINE=InnoDB;

CREATE TABLE `Transaction` (
    transaction_id   INT AUTO_INCREMENT PRIMARY KEY,
    customer_id      INT             NOT NULL,
    worker_id        INT             NOT NULL,
    gift_shop_id     INT,
    food_stand_id    INT,
    transaction_time DATETIME        NOT NULL,
    total_amount     DECIMAL(10,2)   NOT NULL,
    CONSTRAINT fk_tx_customer
        FOREIGN KEY (customer_id) REFERENCES Customer(customer_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_tx_worker
        FOREIGN KEY (worker_id) REFERENCES Worker(worker_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_tx_giftshop
        FOREIGN KEY (gift_shop_id) REFERENCES GiftShop(gift_shop_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_tx_foodstand
        FOREIGN KEY (food_stand_id) REFERENCES FoodStand(food_stand_id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE `TransactionItem` (
    transaction_item_id INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id      INT           NOT NULL,
    product_id          INT           NOT NULL,
    quantity            INT           NOT NULL,
    product_price       DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_txitem_tx
        FOREIGN KEY (transaction_id) REFERENCES `Transaction`(transaction_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_txitem_product
        FOREIGN KEY (product_id) REFERENCES Product(product_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =========================
-- Events
-- =========================

CREATE TABLE Event (
    event_id         INT AUTO_INCREMENT PRIMARY KEY,
    enclosure_id     INT           NOT NULL,
    name             VARCHAR(255)  NOT NULL,
    description      TEXT,
    event_datetime   DATETIME      NOT NULL,
    duration_minutes INT           NOT NULL,
    CONSTRAINT fk_event_enclosure
        FOREIGN KEY (enclosure_id) REFERENCES Enclosure(enclosure_id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- =========================
-- Authentication
-- =========================

CREATE TABLE UserAccount (
    user_account_id INT AUTO_INCREMENT PRIMARY KEY,
    worker_id       INT NULL,
    customer_id     INT NULL,
    email           VARCHAR(255)   NOT NULL UNIQUE,
    username        VARCHAR(100)   NOT NULL UNIQUE,
    password        VARCHAR(255)   NOT NULL,
    role            VARCHAR(50)    NOT NULL,
    last_login      DATETIME,
    is_active       TINYINT(1)     NOT NULL DEFAULT 1,
    CONSTRAINT fk_user_worker
        FOREIGN KEY (worker_id) REFERENCES Worker(worker_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_user_customer
        FOREIGN KEY (customer_id) REFERENCES Customer(customer_id)
        ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- =========================
-- Triggers
-- =========================

DROP TRIGGER IF EXISTS trg_after_animal_insert;
DROP TRIGGER IF EXISTS trg_after_animal_delete;

DELIMITER $$

CREATE TRIGGER trg_after_animal_insert
AFTER INSERT ON Animal
FOR EACH ROW
BEGIN
    UPDATE Enclosure
    SET current_occupancy = current_occupancy + 1
    WHERE enclosure_id = NEW.enclosure_id;
END$$

CREATE TRIGGER trg_after_animal_delete
AFTER DELETE ON Animal
FOR EACH ROW
BEGIN
    UPDATE Enclosure
    SET current_occupancy = current_occupancy - 1
    WHERE enclosure_id = OLD.enclosure_id;
END$$

DELIMITER ;
