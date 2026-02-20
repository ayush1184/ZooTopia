# Zootopia – Well-Connected ERD (as implemented in DB)

All relationships from the conceptual ERD are enforced in `zootopia_db` via foreign keys. This diagram matches the actual schema.

```mermaid
erDiagram
    %% =====================
    %% BIOLOGY
    %% =====================
    species ||--o{ animal : "classifies"
    animal ||--o{ vet_record : "has"
    animal ||--o{ feeding_schedule : "follows"
    worker ||--o{ vet_record : "writes"
    worker ||--o{ feeding_schedule : "manages"

    %% =====================
    %% LOCATIONS
    %% =====================
    enclosure ||--o{ animal : "houses"
    enclosure ||--o{ event : "hosts"
    enclosure ||--o{ zookeeper_assignment : "managed_by"
    enclosure ||--o{ maintenance_log : "requires"

    %% =====================
    %% STAFF
    %% =====================
    worker ||--o{ worker : "supervises"
    worker ||--o{ zookeeper_assignment : "assigned"
    worker ||--o{ maintenance_log : "performs"
    worker ||--o{ food_transaction : "processes"
    worker ||--o{ gift_shop_transaction : "processes"

    %% =====================
    %% CUSTOMERS & ADMISSION
    %% =====================
    customer ||--o{ admission_ticket : "buys"
    ticket_type ||--o{ admission_ticket : "defines"
    customer ||--o{ customer_membership : "holds"
    membership_type ||--o{ customer_membership : "defines"
    customer ||--o{ food_transaction : "makes"
    customer ||--o{ gift_shop_transaction : "makes"

    %% =====================
    %% FOOD OPERATIONS
    %% =====================
    food_stand ||--o{ menu_item : "offers"
    food_stand ||--o{ food_transaction : "records"
    food_transaction ||--o{ food_transaction_item : "contains"
    menu_item ||--o{ food_transaction_item : "sold"

    %% =====================
    %% GIFT SHOP
    %% =====================
    gift_shop ||--o{ gift_shop_transaction : "records"
    product ||--o{ gift_shop_transaction : "sold"

    %% =====================
    %% AUTH
    %% =====================
    worker ||--o| user_account : "has"
    customer ||--o| user_account : "has"

    %% =====================
    %% ENTITIES (minimal attrs for diagram clarity)
    %% =====================
    species {
        int species_id PK
        string common_name
        string scientific_name
        string conservation_status
        string diet_type
    }

    animal {
        int animal_id PK
        int species_id FK
        int enclosure_id FK
        string name
        date birth_date
        string sex
        string health_status
        decimal weight
    }

    vet_record {
        int vet_record_id PK
        int animal_id FK
        int worker_id FK
        date visit_date
        string diagnosis
        string treatment
        string notes
        decimal cost
    }

    feeding_schedule {
        int feeding_schedule_id PK
        int animal_id FK
        int worker_id FK
        time feeding_time
        string food_type
        decimal quantity
        string frequency
    }

    enclosure {
        int enclosure_id PK
        string name
        string enclosure_type
        int capacity
        int current_occupancy
        string location_zone
        decimal maintenance_cost
    }

    gift_shop {
        int gift_shop_id PK
        string name
        string location
        time opening_time
        time closing_time
    }

    worker {
        int worker_id PK
        int supervisor_id FK
        string first_name
        string last_name
        string role
        date hire_date
        decimal salary
        string phone
    }

    zookeeper_assignment {
        int assignment_id PK
        int worker_id FK
        int enclosure_id FK
        date start_date
        date end_date
    }

    maintenance_log {
        int log_id PK
        int worker_id FK
        int enclosure_id FK
        date maintenance_date
        string task_type
        string status
        string notes
        decimal cost
    }

    customer {
        int customer_id PK
        string first_name
        string last_name
        string email
        string phone
        date registration_date
        date date_of_birth
    }

    ticket_type {
        int ticket_type_id PK
        string name
        decimal price
        int valid_days
        string description
    }

    admission_ticket {
        int admission_ticket_id PK
        int customer_id FK
        int ticket_type_id FK
        date visit_date
        datetime purchase_date
    }

    membership_type {
        int membership_type_id PK
        string name
        decimal price
        int duration_months
        string benefits
    }

    customer_membership {
        int membership_id PK
        int customer_id FK
        int membership_type_id FK
        date start_date
        date end_date
        boolean is_active
    }

    food_stand {
        int food_stand_id PK
        string name
        string location
        time opening_time
        time closing_time
    }

    menu_item {
        int menu_item_id PK
        int food_stand_id FK
        string name
        decimal price
        string category
        boolean available
    }

    food_transaction {
        int transaction_id PK
        int customer_id FK
        int worker_id FK
        int food_stand_id FK
        datetime transaction_time
        decimal total_amount
    }

    food_transaction_item {
        int transaction_item_id PK
        int transaction_id FK
        int menu_item_id FK
        int quantity
        decimal price_at_sale
    }

    product {
        int product_id PK
        string name
        decimal price
        string category
        string description
    }

    gift_shop_transaction {
        int transaction_id PK
        int customer_id FK
        int worker_id FK
        int gift_shop_id FK
        int product_id FK
        datetime transaction_time
        int quantity
        decimal total_amount
    }

    event {
        int event_id PK
        int enclosure_id FK
        string name
        string description
        datetime event_datetime
        int duration_minutes
        int max_capacity
        decimal additional_cost
    }

    user_account {
        int user_account_id PK
        int worker_id FK
        int customer_id FK
        string username
        string password_hash
        string role
        datetime last_login
        boolean is_active
    }
```

## Connection summary (FKs in DB)

| From table | FK column(s) | To table(s) |
|------------|--------------|-------------|
| **animal** | species_id, enclosure_id | species, enclosure |
| **vet_record** | animal_id, worker_id | animal, worker |
| **feeding_schedule** | animal_id, worker_id | animal, worker |
| **worker** | supervisor_id | worker (self) |
| **zookeeper_assignment** | worker_id, enclosure_id | worker, enclosure |
| **maintenance_log** | worker_id, enclosure_id | worker, enclosure |
| **admission_ticket** | customer_id, ticket_type_id | customer, ticket_type |
| **customer_membership** | customer_id, membership_type_id | customer, membership_type |
| **menu_item** | food_stand_id | food_stand |
| **food_transaction** | customer_id, worker_id, food_stand_id | customer, worker, food_stand |
| **food_transaction_item** | transaction_id, menu_item_id | food_transaction, menu_item |
| **gift_shop_transaction** | customer_id, worker_id, gift_shop_id, product_id | customer, worker, gift_shop, product |
| **event** | enclosure_id | enclosure |
| **user_account** | worker_id, customer_id | worker, customer |

**Roots (no incoming FKs):** species, enclosure, worker (self-ref only), ticket_type, membership_type, gift_shop, food_stand, product, customer.

All 22 tables are connected; no orphan entities. The ERD is well-connected.
