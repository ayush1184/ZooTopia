-- New Zootopia schema based on ER diagram
-- WARNING: This script DROPS existing tables/views and creates a fresh schema.
-- Make sure you have backed up any important data before running it.

SET FOREIGN_KEY_CHECKS = 0;

-- Drop views if they exist
DROP VIEW IF EXISTS v_worker_assignments;
DROP VIEW IF EXISTS v_enclosure_occupancy;
DROP VIEW IF EXISTS v_animal_overview;
DROP VIEW IF EXISTS v_animal_health_summary;
DROP VIEW IF EXISTS v_revenue_breakdown_by_venue;
DROP VIEW IF EXISTS v_worker_workload;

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
DROP TABLE IF EXISTS CustomerNotification;
DROP TABLE IF EXISTS WorkerNotification;
DROP TABLE IF EXISTS SickReport;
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
    maintenance_cost    DECIMAL(10,2)     NOT NULL,
    is_active           TINYINT(1)        NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE GiftShop (
    gift_shop_id    INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(255)      NOT NULL,
    location        VARCHAR(255)      NOT NULL,
    opening_time    TIME              NOT NULL,
    closing_time    TIME              NOT NULL,
    is_active       TINYINT(1)        NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE FoodStand (
    food_stand_id   INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(255)      NOT NULL,
    location        VARCHAR(255)      NOT NULL,
    opening_time    TIME              NOT NULL,
    closing_time    TIME              NOT NULL,
    is_active       TINYINT(1)        NOT NULL DEFAULT 1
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
    is_active       TINYINT(1)       NOT NULL DEFAULT 1,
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
    diet_type           VARCHAR(100),
    is_active           TINYINT(1)      NOT NULL DEFAULT 1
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
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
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
    isUnderTreatment BOOLEAN        NOT NULL DEFAULT 0,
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
    visit_date      DATE            NOT NULL,
    date_bought     DATE            NOT NULL,
    date_expired    DATE            NOT NULL,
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
    description    TEXT,
    is_active      TINYINT(1)     NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE membership_type (
    membership_type_id INT AUTO_INCREMENT PRIMARY KEY,
    name                 VARCHAR(255) NOT NULL,
    price                DECIMAL(10,2),
    duration_months      INT,
    benefits             TEXT,
    is_active            TINYINT(1)   NOT NULL DEFAULT 1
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
    is_active        TINYINT(1)    NOT NULL DEFAULT 1,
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
-- Sick reporting
-- =========================

CREATE TABLE SickReport (
    sick_report_id  INT AUTO_INCREMENT PRIMARY KEY,
    animal_id       INT          NOT NULL,
    worker_id       INT          NOT NULL,
    reported_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes           TEXT,
    status          VARCHAR(50)  NOT NULL DEFAULT 'pending',
    CONSTRAINT fk_sickreport_animal
        FOREIGN KEY (animal_id) REFERENCES Animal(animal_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_sickreport_worker
        FOREIGN KEY (worker_id) REFERENCES Worker(worker_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE WorkerNotification (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    worker_id       INT          NOT NULL,
    animal_id       INT          NOT NULL,
    sick_report_id  INT          NOT NULL,
    message         TEXT         NOT NULL,
    is_read         TINYINT(1)   NOT NULL DEFAULT 0,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_worker
        FOREIGN KEY (worker_id) REFERENCES Worker(worker_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_notif_animal
        FOREIGN KEY (animal_id) REFERENCES Animal(animal_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_notif_sickreport
        FOREIGN KEY (sick_report_id) REFERENCES SickReport(sick_report_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE CustomerNotification (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id     INT          NOT NULL,
    message         TEXT         NOT NULL,
    is_read         TINYINT(1)   NOT NULL DEFAULT 0,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_custnotif_customer
        FOREIGN KEY (customer_id) REFERENCES Customer(customer_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- =========================
-- Triggers
-- =========================

DROP TRIGGER IF EXISTS trg_animal_insert;
DROP TRIGGER IF EXISTS trg_animal_delete;
DROP TRIGGER IF EXISTS trg_animal_update_enclosure;
DROP TRIGGER IF EXISTS trg_after_animal_insert;
DROP TRIGGER IF EXISTS trg_after_animal_delete;
DROP TRIGGER IF EXISTS trg_sick_report_auto_status;
DROP TRIGGER IF EXISTS trg_animal_healthy_notify;
DROP TRIGGER IF EXISTS trg_membership_expiry_notification;
DROP TRIGGER IF EXISTS trg_after_animal_delete;


DELIMITER $$

-- Trigger 1: When a zookeeper files a SickReport, automatically mark the animal as Sick
--            (unless the vet has already flagged it as Under observation or worse).
--            This ensures the animal appears highlighted on the vet dashboard immediately.

CREATE TRIGGER trg_sick_report_auto_status
AFTER INSERT ON SickReport
FOR EACH ROW
BEGIN
  -- Update animal health status to Sick
  UPDATE Animal
  SET health_status = 'Sick'
  WHERE animal_id = NEW.animal_id
    AND is_active = 1
    AND health_status NOT IN ('Sick', 'Under observation', 'Injured');

  -- Send notification to all active vets
  INSERT INTO WorkerNotification (worker_id, animal_id, sick_report_id, message)
  SELECT w.worker_id,
         NEW.animal_id,
         NEW.sick_report_id,
         CONCAT('URGENT: Animal "', a.name, '" has been reported sick.')
  FROM Worker w
  JOIN Animal a ON a.animal_id = NEW.animal_id
  WHERE w.is_active = 1
    AND w.role = 'vet';
END$$

-- Trigger 2: When a vet marks an animal as Healthy, notify every zookeeper who filed
--            a pending SickReport for that animal, then mark those reports resolved.

CREATE TRIGGER trg_animal_healthy_notify
AFTER UPDATE ON Animal
FOR EACH ROW
BEGIN
  IF (OLD.health_status IS NULL OR LOWER(OLD.health_status) <> 'healthy')
     AND LOWER(NEW.health_status) = 'healthy' THEN

    INSERT INTO WorkerNotification
           (worker_id, animal_id, sick_report_id, message, created_at)
    SELECT sr.worker_id,
           NEW.animal_id,
           sr.sick_report_id,
           CONCAT(
               NEW.name,
               ' (',
               COALESCE(NEW.common_name, 'unknown species'),
               ') has been treated by the vet and is now Healthy. Ready to return to normal care.'
           ),
           NOW()
    FROM   SickReport sr
    WHERE  sr.animal_id = NEW.animal_id
      AND  sr.status    = 'pending';

    UPDATE SickReport
    SET    status = 'resolved'
    WHERE  animal_id = NEW.animal_id
      AND  status    = 'pending';

  END IF;
END$$



-- Trigger 3: Membership expiry notification. When a new membership is purchased,
--            calculate the expiry date and schedule a reminder 7 days prior.

CREATE TRIGGER trg_membership_expiry_notification
AFTER INSERT ON CustomerMembership
FOR EACH ROW
BEGIN
  DECLARE v_duration INT;
  DECLARE v_end_date DATE;
  DECLARE v_notify_date DATE;

  SELECT duration_months INTO v_duration
  FROM membership_type
  WHERE name = NEW.membership_tier
  AND is_active = 1
  LIMIT 1;

  IF v_duration IS NOT NULL AND v_duration > 0 THEN
    SET v_end_date = DATE_ADD(NEW.start_date, INTERVAL v_duration MONTH);
    SET v_notify_date = DATE_SUB(v_end_date, INTERVAL 7 DAY);

    IF v_notify_date >= CURDATE() THEN
      INSERT INTO CustomerNotification (customer_id, message, is_read, created_at)
      VALUES (
        NEW.customer_id,
        CONCAT('Your ', NEW.membership_tier, ' membership expires on ', v_end_date, '. Renew to keep your benefits!'),
        0,
        v_notify_date
      );
    END IF;
  END IF;
END$$

-- Trigger 4: When an animal is deleted, notify all active workers
CREATE TRIGGER trg_after_animal_delete
AFTER DELETE ON Animal
FOR EACH ROW
BEGIN
  INSERT INTO WorkerNotification (worker_id, animal_id, sick_report_id, message)
  SELECT w.worker_id,
         OLD.animal_id,
         0,
         CONCAT('Animal "', OLD.name, '" has been removed from the zoo.')
  FROM Worker w
  WHERE w.is_active = 1;
END$$

DELIMITER ;

-- =========================
-- Reports (Views)
-- =========================

DROP VIEW IF EXISTS v_animal_health_summary;
CREATE VIEW v_animal_health_summary AS
SELECT
  a.animal_id,
  a.name AS animal_name,
  a.common_name AS species,
  e.name AS enclosure_name,
  a.health_status,
  vr_latest.visit_date AS latest_visit_date,
  vr_latest.diagnosis AS latest_diagnosis,
  vr_latest.treatment AS latest_treatment,
  COALESCE(total.total_vet_spend, 0) AS total_vet_spend
FROM Animal a
JOIN Enclosure e ON e.enclosure_id = a.enclosure_id
LEFT JOIN (
  SELECT
    animal_id,
    visit_date,
    diagnosis,
    treatment
  FROM (
    SELECT
      vr.animal_id,
      vr.visit_date,
      vr.diagnosis,
      vr.treatment,
      ROW_NUMBER() OVER (
        PARTITION BY vr.animal_id
        ORDER BY vr.visit_date DESC, vr.vet_record_id DESC
      ) AS rn
    FROM VetRecord vr
  ) ranked
  WHERE rn = 1
) vr_latest ON vr_latest.animal_id = a.animal_id
LEFT JOIN (
  SELECT animal_id, SUM(COALESCE(cost, 0)) AS total_vet_spend
  FROM VetRecord
  GROUP BY animal_id
) total ON total.animal_id = a.animal_id
WHERE a.is_active = 1
  AND e.is_active = 1;
DROP VIEW IF EXISTS v_revenue_breakdown_by_venue;
CREATE VIEW v_revenue_breakdown_by_venue AS
WITH sales AS (
  SELECT
    CASE
      WHEN t.gift_shop_id IS NOT NULL THEN 'GiftShop'
      WHEN t.food_stand_id IS NOT NULL THEN 'FoodStand'
      ELSE 'Unknown'
    END AS venue_type,
    COALESCE(t.gift_shop_id, t.food_stand_id) AS venue_id,
    COALESCE(gs.name, fs.name) AS venue_name,
    ti.product_id,
    SUM(ti.quantity) AS qty_sold,
    SUM(ti.quantity * ti.product_price) AS product_revenue
  FROM `Transaction` t
  JOIN `TransactionItem` ti ON ti.transaction_id = t.transaction_id
  LEFT JOIN GiftShop gs ON gs.gift_shop_id = t.gift_shop_id AND gs.is_active = 1
  LEFT JOIN FoodStand fs ON fs.food_stand_id = t.food_stand_id AND fs.is_active = 1
  WHERE (t.gift_shop_id IS NOT NULL OR t.food_stand_id IS NOT NULL)
    AND (
      (t.gift_shop_id IS NOT NULL AND gs.gift_shop_id IS NOT NULL)
      OR (t.food_stand_id IS NOT NULL AND fs.food_stand_id IS NOT NULL)
    )
  GROUP BY
    CASE
      WHEN t.gift_shop_id IS NOT NULL THEN 'GiftShop'
      WHEN t.food_stand_id IS NOT NULL THEN 'FoodStand'
      ELSE 'Unknown'
    END,
    COALESCE(t.gift_shop_id, t.food_stand_id),
    COALESCE(gs.name, fs.name),
    ti.product_id
),
totals AS (
  SELECT
    venue_type,
    venue_id,
    venue_name,
    SUM(product_revenue) AS total_revenue
  FROM sales
  GROUP BY venue_type, venue_id, venue_name
),
ranked AS (
  SELECT
    s.*,
    RANK() OVER (
      PARTITION BY s.venue_type, s.venue_id
      ORDER BY s.qty_sold DESC
    ) AS rnk
  FROM sales s
)
SELECT
  t.venue_type,
  t.venue_id,
  t.venue_name,
  t.total_revenue,
  r.product_id AS top_product_id,
  p.name AS top_product_name,
  r.qty_sold AS top_product_qty,
  r.product_revenue AS top_product_revenue
FROM totals t
JOIN ranked r
  ON r.venue_type = t.venue_type
 AND r.venue_id = t.venue_id
 AND r.venue_name = t.venue_name
 AND r.rnk = 1
LEFT JOIN Product p ON p.product_id = r.product_id;

DROP VIEW IF EXISTS v_worker_workload;
CREATE VIEW v_worker_workload AS
SELECT
  w.worker_id,
  CONCAT(w.first_name, ' ', w.last_name) AS worker_name,
  w.role,
  enc.name AS enclosure_name,
  COALESCE(fs_cnt.feeding_schedule_count, 0) AS feeding_schedule_count,
  COALESCE(vr_cnt.vet_record_count, 0) AS vet_record_count,
  COALESCE(ev_cnt.events_count, 0) AS events_count,
  (
    COALESCE(fs_cnt.feeding_schedule_count, 0)
    + COALESCE(vr_cnt.vet_record_count, 0)
    + COALESCE(ev_cnt.events_count, 0)
  ) AS total_responsibilities
FROM Worker w
LEFT JOIN Enclosure enc ON enc.enclosure_id = w.enclosure_id
LEFT JOIN (
  SELECT worker_id, COUNT(*) AS feeding_schedule_count
  FROM FeedingSchedule
  GROUP BY worker_id
) fs_cnt ON fs_cnt.worker_id = w.worker_id
LEFT JOIN (
  SELECT worker_id, COUNT(*) AS vet_record_count
  FROM VetRecord
  GROUP BY worker_id
) vr_cnt ON vr_cnt.worker_id = w.worker_id
LEFT JOIN (
  SELECT enclosure_id, COUNT(*) AS events_count
  FROM Event
  WHERE is_active = 1
  GROUP BY enclosure_id
) ev_cnt ON ev_cnt.enclosure_id = w.enclosure_id
WHERE w.is_active = 1;

-- =========================
-- Migration helper for existing databases
-- =========================
-- Run these once on existing DBs created before soft-delete support:
-- ALTER TABLE Enclosure ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
-- ALTER TABLE GiftShop ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
-- ALTER TABLE FoodStand ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
-- ALTER TABLE Worker ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
-- ALTER TABLE species ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
-- ALTER TABLE Animal ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
-- ALTER TABLE Event ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
-- ALTER TABLE ticket_type ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;
-- ALTER TABLE membership_type ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1;