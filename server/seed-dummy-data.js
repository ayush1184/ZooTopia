import 'dotenv/config';
import mysql from 'mysql2/promise';

// Seed realistic dummy data across the zoo schema.
// IMPORTANT: This script wipes/reseeds *non-auth* tables, while preserving `Customer` and `Worker`
// so existing `UserAccount` logins keep working.

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'zootopia_user',
  password: process.env.MYSQL_PASSWORD || 'zootopia_password',
  database: process.env.MYSQL_DATABASE || 'zootopia_db',
  waitForConnections: true,
  connectionLimit: 5,
});

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateTime(d) {
  // MySQL DATETIME: "YYYY-MM-DD HH:MM:SS"
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(
    d.getHours(),
  )}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function pickByRole(workers, includes) {
  const inc = (includes || []).map(s => String(s).toLowerCase());
  for (const w of workers) {
    const role = String(w.role || '').toLowerCase();
    if (inc.every(part => role.includes(part))) return w;
  }
  // Fallback: first worker
  return workers[0] || null;
}

async function seed() {
  const conn = await pool.getConnection();
  const tablesToWipe = [
    '`TransactionItem`',
    '`Transaction`',
    'VetRecord',
    'FeedingSchedule',
    'Ticket',
    'CustomerMembership',
    'Event',
    'Animal',
    'Product',
    'GiftShop',
    'FoodStand',
    'Enclosure',
    'species',
    'ticket_type',
    'membership_type',
  ];

  // Small-medium dataset (override via env if you want)
  const ENCLOSURES_TO_SEED = Number(process.env.ENCLOSURES_TO_SEED || 6);
  const ANIMALS_TO_SEED = Number(process.env.ANIMALS_TO_SEED || 18);
  const EVENTS_TO_SEED = Number(process.env.EVENTS_TO_SEED || 8);
  const VET_RECORDS_TO_SEED = Number(process.env.VET_RECORDS_TO_SEED || 8);
  const TICKETS_TO_SEED = Number(process.env.TICKETS_TO_SEED || 5);
  const MEMBERSHIPS_TO_SEED = Number(process.env.MEMBERSHIPS_TO_SEED || 5);
  const TRANSACTIONS_TO_SEED = Number(process.env.TRANSACTIONS_TO_SEED || 6);
  const TRANSACTION_ITEMS_MIN = Number(process.env.TRANSACTION_ITEMS_MIN || 2);
  const TRANSACTION_ITEMS_MAX = Number(process.env.TRANSACTION_ITEMS_MAX || 4);

  // Base lookup data
  const enclosureSeed = [
    {
      name: 'Savannah Ridge',
      enclosure_type: 'Savannah',
      capacity: 12,
      location_zone: 'Zone A',
      maintenance_cost: 1200.0,
    },
    {
      name: 'Jungle Canopy',
      enclosure_type: 'Tropical',
      capacity: 10,
      location_zone: 'Zone B',
      maintenance_cost: 1500.0,
    },
    {
      name: 'Arctic Expanse',
      enclosure_type: 'Arctic',
      capacity: 8,
      location_zone: 'Zone C',
      maintenance_cost: 2000.0,
    },
    {
      name: 'Temperate Forest',
      enclosure_type: 'Forest',
      capacity: 9,
      location_zone: 'Zone D',
      maintenance_cost: 1100.0,
    },
    {
      name: 'Woodland Walkthrough',
      enclosure_type: 'Woodland',
      capacity: 14,
      location_zone: 'Zone E',
      maintenance_cost: 900.0,
    },
    {
      name: 'Wetland Habitat',
      enclosure_type: 'Wetlands',
      capacity: 11,
      location_zone: 'Zone F',
      maintenance_cost: 1300.0,
    },
  ];

  const giftShopSeed = [
    {
      name: 'Aurora Gift Shop',
      location: 'Main Plaza',
      opening_time: '10:00:00',
      closing_time: '18:00:00',
    },
    {
      name: 'Jungle Keepsakes',
      location: 'Canopy Walk',
      opening_time: '09:30:00',
      closing_time: '17:30:00',
    },
    {
      name: 'Wildlife Wonders',
      location: 'North Gate',
      opening_time: '10:30:00',
      closing_time: '19:00:00',
    },
  ];

  const foodStandSeed = [
    {
      name: 'Savannah Bites',
      location: 'Zone A Promenade',
      opening_time: '11:00:00',
      closing_time: '19:00:00',
    },
    {
      name: 'Arctic Cocoa Cart',
      location: 'Zone C Path',
      opening_time: '10:00:00',
      closing_time: '18:00:00',
    },
    {
      name: 'Wetland Nacho Bar',
      location: 'Zone F Boardwalk',
      opening_time: '11:30:00',
      closing_time: '20:00:00',
    },
  ];

  const speciesSeed = [
    {
      common_name: 'Lion',
      scientific_name: 'Panthera leo',
      conservation_status: 'Vulnerable',
      diet_type: 'Carnivore',
    },
    {
      common_name: 'Tiger',
      scientific_name: 'Panthera tigris',
      conservation_status: 'Endangered',
      diet_type: 'Carnivore',
    },
    {
      common_name: 'Elephant',
      scientific_name: 'Loxodonta africana',
      conservation_status: 'Vulnerable',
      diet_type: 'Herbivore',
    },
    {
      common_name: 'Giraffe',
      scientific_name: 'Giraffa camelopardalis',
      conservation_status: 'Near Threatened',
      diet_type: 'Herbivore',
    },
    {
      common_name: 'Gorilla',
      scientific_name: 'Gorilla gorilla',
      conservation_status: 'Critically Endangered',
      diet_type: 'Herbivore',
    },
    {
      common_name: 'Panda',
      scientific_name: 'Ailuropoda melanoleuca',
      conservation_status: 'Vulnerable',
      diet_type: 'Herbivore',
    },
    {
      common_name: 'Polar Bear',
      scientific_name: 'Ursus maritimus',
      conservation_status: 'Vulnerable',
      diet_type: 'Carnivore',
    },
    {
      common_name: 'Red Fox',
      scientific_name: 'Vulpes vulpes',
      conservation_status: 'Least Concern',
      diet_type: 'Omnivore',
    },
  ];

  // Species -> animal name pool & approximate base weight for coherent animal generation.
  const speciesAnimals = [
    {
      common_name: 'Lion',
      scientific_name: 'Panthera leo',
      baseWeightKg: 190.5,
      names: ['Simba', 'Nala', 'Mufasa', 'Kiara', 'Zuri', 'Scar'],
    },
    {
      common_name: 'Tiger',
      scientific_name: 'Panthera tigris',
      baseWeightKg: 220.0,
      names: ['Rajah', 'Shere Khan', 'Tigra', 'Koda', 'Amur'],
    },
    {
      common_name: 'Elephant',
      scientific_name: 'Loxodonta africana',
      baseWeightKg: 5400.0,
      names: ['Dumbo', 'Jumbo', 'Martha', 'Ellie', 'Tembo'],
    },
    {
      common_name: 'Giraffe',
      scientific_name: 'Giraffa camelopardalis',
      baseWeightKg: 900.0,
      names: ['Melman', 'Geoffrey', 'Lola', 'Zazu', 'Pepper'],
    },
    {
      common_name: 'Gorilla',
      scientific_name: 'Gorilla gorilla',
      baseWeightKg: 160.0,
      names: ['Koko', 'Harley', 'Bongo', 'Mamba', 'Rocco'],
    },
    {
      common_name: 'Panda',
      scientific_name: 'Ailuropoda melanoleuca',
      baseWeightKg: 100.2,
      names: ['Bao Bao', 'Fu Bao', 'Yuan Yuan', 'Mei Mei', 'Ling Ling'],
    },
    {
      common_name: 'Polar Bear',
      scientific_name: 'Ursus maritimus',
      baseWeightKg: 430.7,
      names: ['Ice', 'Yukon', 'Alaska', 'Skye', 'Nord'],
    },
    {
      common_name: 'Red Fox',
      scientific_name: 'Vulpes vulpes',
      baseWeightKg: 9.4,
      names: ['Tod', 'Vixen', 'Ember', 'Cinder', 'Rusty'],
    },
  ];

  const productSeed = [
    { name: 'Lion Plush', product_price: 19.99, category: 'Gift', description: 'Soft plush toy' },
    { name: 'Giraffe Figurine', product_price: 12.5, category: 'Gift', description: 'Collector figurine' },
    { name: 'Zoo Map Poster', product_price: 7.5, category: 'Gift', description: 'High-quality poster' },
    { name: 'Enclosure Sticker Pack', product_price: 2.99, category: 'Gift', description: '10-sticker pack' },
    { name: 'Elephant Keychain', product_price: 5.25, category: 'Gift', description: 'Metal keychain' },
    { name: 'Panda Bookmark', product_price: 3.25, category: 'Gift', description: 'Laminated bookmark' },

    { name: 'Savannah Snack Mix', product_price: 4.5, category: 'Food', description: 'Trail snack mix' },
    { name: 'Tropical Fruit Cup', product_price: 6.75, category: 'Food', description: 'Seasonal fruit cup' },
    { name: 'Arctic Hot Cocoa', product_price: 5.95, category: 'Food', description: 'Warm cocoa drink' },
    { name: 'Jungle Jerky', product_price: 8.5, category: 'Food', description: 'Smoky jerky bites' },
    { name: 'Wetland Nachos', product_price: 7.25, category: 'Food', description: 'Cheesy nacho bowl' },
    { name: 'Polar Pop Ice', product_price: 4.95, category: 'Food', description: 'Icy dessert cup' },
  ];

  const ticketTypeSeed = [
    {
      name: 'Standard Entry',
      price: 25.0,
      valid_days: 1,
      description: 'Single-day access to zoo grounds',
    },
    {
      name: 'Family Pass',
      price: 85.0,
      valid_days: 2,
      description: 'Two-day access for families',
    },
    {
      name: 'Annual Member',
      price: 240.0,
      valid_days: 365,
      description: 'Year-long admission with benefits',
    },
  ];

  const membershipTypeSeed = [
    {
      name: 'Silver Membership',
      price: 180.0,
      duration_months: 12,
      benefits: 'Discounts at gift shops and events',
    },
    {
      name: 'Gold Membership',
      price: 320.0,
      duration_months: 12,
      benefits: 'Priority entry + extra event tickets',
    },
    {
      name: 'Platinum Membership',
      price: 520.0,
      duration_months: 12,
      benefits: 'Behind-the-scenes experiences',
    },
  ];

  // Actions that are safe to do even when we preserve auth.
  const getRowCounts = async () => {
    const tables = [
      'Enclosure',
      'GiftShop',
      'FoodStand',
      'species',
      'Animal',
      'Event',
      'VetRecord',
      'FeedingSchedule',
      'Ticket',
      'CustomerMembership',
      'Product',
      'ticket_type',
      'membership_type',
      'Transaction',
      'TransactionItem',
    ];
    const out = {};
    for (const t of tables) {
      // Quote with backticks to avoid issues with reserved words / casing.
      const [rows] = await conn.execute(`SELECT COUNT(*) AS c FROM \`${t}\``);
      out[t] = rows[0]?.c ?? 0;
    }
    return out;
  };

  // Preflight: make sure schema tables exist (e.g. `species`).
  // This seed script assumes the schema from `mysql-init/01_new_schema.sql` has been applied.
  const expectedTablesLower = tablesToWipe.map(t => {
    // strip backticks and normalize
    return String(t).replaceAll('`', '').toLowerCase();
  });

  // Use SHOW TABLES instead of information_schema.* to avoid permissions issues.
  const [existingTables] = await conn.execute('SHOW TABLES');
  const existingLower = new Set(
    (existingTables || []).map(r => String(Object.values(r)[0]).toLowerCase()),
  );

  const missingTablesLower = expectedTablesLower.filter(t => !existingLower.has(t));
  if (missingTablesLower.length > 0) {
    // eslint-disable-next-line no-console
    console.error('\nSeed failed: missing schema tables:', missingTablesLower);
    throw new Error(
      'Database schema does not match `mysql-init/01_new_schema.sql` (missing tables). ' +
        'MySQL init scripts run only on first startup of an empty volume. ' +
        'Fix: re-import the schema by either (a) resetting the MySQL volume (`docker compose down -v && docker compose up -d`) ' +
        'or (b) manually running `mysql-init/01_new_schema.sql` against your existing `zootopia_db`.',
    );
  }

  // Preflight validation: make sure auth-linked parents exist.
  const [workers] = await conn.execute(
    'SELECT worker_id, role FROM Worker ORDER BY worker_id',
  );
  const [customers] = await conn.execute(
    'SELECT customer_id FROM Customer ORDER BY customer_id',
  );

  if (!workers || workers.length === 0) {
    throw new Error(
      'No rows found in `Worker`. Seed users first (e.g. `bun run seed-users`) before running this script.',
    );
  }
  if (!customers || customers.length === 0) {
    throw new Error(
      'No rows found in `Customer`. Seed users first (e.g. `bun run seed-users`) before running this script.',
    );
  }

  const vetWorker = pickByRole(workers, ['vet']);
  const keeperWorker = pickByRole(workers, ['zoo']);
  const vendorWorker = pickByRole(workers, ['vendor']);

  let txStarted = false;
  try {
    // Ensure old Worker -> Enclosure references don't block truncation.
    await conn.execute('UPDATE Worker SET enclosure_id = NULL');

    await conn.execute('SET FOREIGN_KEY_CHECKS = 0');
    for (const t of tablesToWipe) {
      await conn.execute(`TRUNCATE TABLE ${t}`);
    }
    await conn.execute('SET FOREIGN_KEY_CHECKS = 1');

    // After DDL/truncation has completed, start an explicit transaction for inserts/updates.
    await conn.beginTransaction();
    txStarted = true;

    // Assign workers to fresh enclosures later (for UI coherence).
    // 1) Base tables
    const seededEnclosures = [];
    for (const e of enclosureSeed.slice(0, ENCLOSURES_TO_SEED)) {
      const [r] = await conn.execute(
        `INSERT INTO Enclosure (name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [e.name, e.enclosure_type, e.capacity, 0, e.location_zone, e.maintenance_cost],
      );
      seededEnclosures.push({ enclosure_id: r.insertId, ...e });
    }

    // Update Worker.enclosure_id to keep assignments meaningful.
    for (let i = 0; i < workers.length; i++) {
      const w = workers[i];
      const enc = seededEnclosures[i % seededEnclosures.length];
      await conn.execute('UPDATE Worker SET enclosure_id = ? WHERE worker_id = ?', [
        enc.enclosure_id,
        w.worker_id,
      ]);
    }

    const seededGiftShops = [];
    for (const gs of giftShopSeed) {
      const [r] = await conn.execute(
        `INSERT INTO GiftShop (name, location, opening_time, closing_time)
         VALUES (?, ?, ?, ?)`,
        [gs.name, gs.location, gs.opening_time, gs.closing_time],
      );
      seededGiftShops.push({ gift_shop_id: r.insertId, ...gs });
    }

    const seededFoodStands = [];
    for (const fs of foodStandSeed) {
      const [r] = await conn.execute(
        `INSERT INTO FoodStand (name, location, opening_time, closing_time)
         VALUES (?, ?, ?, ?)`,
        [fs.name, fs.location, fs.opening_time, fs.closing_time],
      );
      seededFoodStands.push({ food_stand_id: r.insertId, ...fs });
    }

    for (const s of speciesSeed) {
      await conn.execute(
        `INSERT INTO species (common_name, scientific_name, conservation_status, diet_type)
         VALUES (?, ?, ?, ?)`,
        [s.common_name, s.scientific_name, s.conservation_status, s.diet_type],
      );
    }

    const seededProducts = [];
    for (const p of productSeed) {
      const [r] = await conn.execute(
        `INSERT INTO Product (name, product_price, category, description)
         VALUES (?, ?, ?, ?)`,
        [p.name, p.product_price, p.category, p.description],
      );
      seededProducts.push({ product_id: r.insertId, ...p });
    }

    for (const tt of ticketTypeSeed) {
      await conn.execute(
        `INSERT INTO ticket_type (name, price, valid_days, description)
         VALUES (?, ?, ?, ?)`,
        [tt.name, tt.price, tt.valid_days, tt.description],
      );
    }

    for (const mt of membershipTypeSeed) {
      await conn.execute(
        `INSERT INTO membership_type (name, price, duration_months, benefits)
         VALUES (?, ?, ?, ?)`,
        [mt.name, mt.price, mt.duration_months, mt.benefits],
      );
    }

    // 2) Animals + events
    const animals = [];
    for (let i = 0; i < ANIMALS_TO_SEED; i++) {
      const sp = speciesAnimals[i % speciesAnimals.length];
      const enc = seededEnclosures[i % seededEnclosures.length];

      const year = 2010 + (i % 16); // 2010-2025
      const month = (i % 12) + 1;
      const day = ((i * 7) % 28) + 1;
      const birth_date = `${year}-${pad2(month)}-${pad2(day)}`;

      const sex = i % 2 === 0 ? 'M' : 'F';
      const health_status =
        i % 3 === 0 ? 'Healthy' : i % 3 === 1 ? 'Under observation' : 'Minor issues';

      const weight = Number(
        (sp.baseWeightKg + (i % 5) * (sp.baseWeightKg < 50 ? 1.0 : 5.5)).toFixed(2),
      );

      const usedName = sp.names[i % sp.names.length];
      const common_name = sp.common_name;
      const scientific_name = sp.scientific_name;

      const [r] = await conn.execute(
        `INSERT INTO Animal (enclosure_id, common_name, scientific_name, name, birth_date, sex, health_status, weight)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          enc.enclosure_id,
          common_name,
          scientific_name,
          usedName,
          birth_date,
          sex,
          health_status,
          weight,
        ],
      );
      animals.push({ animal_id: r.insertId, enclosure_id: enc.enclosure_id, ...sp, name: usedName });
    }

    const now = new Date();
    const eventTemplates = [
      {
        name: 'Keeper Talk',
        description: 'A quick behind-the-scenes session with the zookeepers.',
        duration_minutes: 20,
      },
      {
        name: 'Feeding Frenzy',
        description: 'Watch animals enjoy specially prepared enrichment feeds.',
        duration_minutes: 30,
      },
      {
        name: 'Wildlife Yoga (Family Session)',
        description: 'Relax with guided stretches in the garden area.',
        duration_minutes: 25,
      },
      {
        name: 'Conservation Spotlight',
        description: 'Learn how we support animals in the wild.',
        duration_minutes: 35,
      },
    ];

    for (let i = 0; i < EVENTS_TO_SEED; i++) {
      const enc = seededEnclosures[i % seededEnclosures.length];
      const tpl = eventTemplates[i % eventTemplates.length];
      const dt = new Date(now.getTime() + (i + 1) * 24 * 60 * 60 * 1000);
      dt.setHours(10 + (i % 4), 0, 0, 0);
      await conn.execute(
        `INSERT INTO Event (enclosure_id, name, description, event_datetime, duration_minutes)
         VALUES (?, ?, ?, ?, ?)`,
        [enc.enclosure_id, tpl.name, tpl.description, formatDateTime(dt), tpl.duration_minutes],
      );
    }

    // 3) Vet records and feeding schedules
    const vetWorkerId = vetWorker?.worker_id ?? workers[0].worker_id;
    const keeperWorkerId = keeperWorker?.worker_id ?? workers[0].worker_id;

    const diagnoses = [
      'Routine checkup',
      'Light dehydration',
      'Minor skin irritation',
      'Dental sensitivity',
      'Under observation (behavioral)',
      'All clear after treatment',
      'Digestive upset - mild',
      'Recovered well after enrichment program',
    ];
    const treatments = [
      'Hydration therapy and observation',
      'Topical treatment and follow-up',
      'Dental cleaning scheduled',
      'Diet adjustment for 3 days',
      'Enrichment plan updated',
      'Anti-inflammatory course',
      'Monitoring only',
      'Nutritional supplement added',
    ];

    for (let i = 0; i < Math.min(VET_RECORDS_TO_SEED, animals.length); i++) {
      const a = animals[i];
      const visit = new Date(now.getTime() - (i + 2) * 7 * 24 * 60 * 60 * 1000);
      const visit_date = `${visit.getFullYear()}-${pad2(visit.getMonth() + 1)}-${pad2(
        visit.getDate(),
      )}`;
      const diagnosis = diagnoses[i % diagnoses.length];
      const treatment = treatments[i % treatments.length];
      const cost = Number((80 + (i % 4) * 45.5).toFixed(2));
      await conn.execute(
        `INSERT INTO VetRecord (animal_id, worker_id, visit_date, diagnosis, treatment, notes, cost)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          a.animal_id,
          vetWorkerId,
          visit_date,
          diagnosis,
          treatment,
          `Notes for ${a.name}: follow-up required if symptoms return.`,
          cost,
        ],
      );
    }

    const feedingFoodTypes = ['Premium pellets', 'Fresh greens', 'Fruit blend', 'Meat mix', 'Bamboo & supplements'];
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      const feeding_time = i % 2 === 0 ? '09:00:00' : '15:30:00';
      const food_type = feedingFoodTypes[i % feedingFoodTypes.length];
      const quantity = Number((1 + (i % 6) * 0.75).toFixed(2));
      const frequency = i % 3 === 0 ? 'Daily' : i % 3 === 1 ? 'Twice daily' : 'Every other day';

      await conn.execute(
        `INSERT INTO FeedingSchedule (animal_id, worker_id, feeding_time, food_type, quantity, frequency)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [a.animal_id, keeperWorkerId, feeding_time, food_type, quantity, frequency],
      );
    }

    // 4) Tickets and customer memberships
    const ticketAges = ['Child', 'Adult', 'Senior'];
    const ticketDescriptions = [
      'Enjoy a full day of exhibits and shows.',
      'Perfect for weekend family visits.',
      'Includes access to seasonal events.',
      'Entry ticket with timed entry window.',
    ];

    const customerRows = customers.map(c => c.customer_id);

    for (let i = 0; i < Math.min(TICKETS_TO_SEED, customerRows.length); i++) {
      const customer_id = customerRows[i % customerRows.length];
      const age = ticketAges[i % ticketAges.length];
      const price = Number((18.99 + i * 3.5).toFixed(2));
      const valid_days = i % 2 === 0 ? 7 : 30;
      const bought = new Date(now.getTime() - (i + 1) * 3 * 24 * 60 * 60 * 1000);
      const date_bought = `${bought.getFullYear()}-${pad2(bought.getMonth() + 1)}-${pad2(bought.getDate())}`;
      const expires = new Date(bought);
      expires.setDate(expires.getDate() + Math.max(valid_days, 1) - 1);
      const date_expired = `${expires.getFullYear()}-${pad2(expires.getMonth() + 1)}-${pad2(expires.getDate())}`;
      await conn.execute(
        `INSERT INTO Ticket (customer_id, age, price, valid_days, description, visit_date, date_bought, date_expired)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          customer_id,
          age,
          price,
          valid_days,
          ticketDescriptions[i % ticketDescriptions.length],
          date_bought,
          date_bought,
          date_expired,
        ],
      );
    }

    const membershipTiers = ['Silver', 'Gold', 'Platinum'];
    const membershipBenefits = [
      'Priority entry + store discounts',
      'Extra event invites + members-only hours',
      'Behind-the-scenes tours for members',
      'Birthday gift + exclusive merchandise offers',
    ];
    for (let i = 0; i < Math.min(MEMBERSHIPS_TO_SEED, customerRows.length); i++) {
      const customer_id = customerRows[(i + 1) % customerRows.length];
      const age = ticketAges[(i + 2) % ticketAges.length];
      const membership_tier = membershipTiers[i % membershipTiers.length];
      const price = 120 + i * 65; // INT in schema
      const start_date = new Date(now.getTime() - (i + 1) * 30 * 24 * 60 * 60 * 1000);
      const start_date_str = `${start_date.getFullYear()}-${pad2(start_date.getMonth() + 1)}-${pad2(
        start_date.getDate(),
      )}`;

      await conn.execute(
        `INSERT INTO CustomerMembership (customer_id, age, price, membership_tier, start_date, benefits)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [customer_id, age, price, membership_tier, start_date_str, membershipBenefits[i % membershipBenefits.length]],
      );
    }

    // 5) Transactions and transaction items
    const seededTransactions = [];
    const giftProductIds = seededProducts.filter(p => String(p.category).toLowerCase() === 'gift').map(p => p.product_id);
    const foodProductIds = seededProducts.filter(p => String(p.category).toLowerCase() === 'food').map(p => p.product_id);
    const productById = new Map(seededProducts.map(p => [p.product_id, p]));

    const vendorWorkerId = vendorWorker?.worker_id ?? workers[0].worker_id;

    for (let i = 0; i < TRANSACTIONS_TO_SEED; i++) {
      const customer_id = customerRows[i % customerRows.length];
      const worker_id = vendorWorkerId;

      const wantsGift = i % 3 !== 1; // gift on most transactions
      const wantsFood = i % 2 === 0; // food on even ones

      const txGiftShopId = wantsGift ? seededGiftShops[i % seededGiftShops.length].gift_shop_id : null;
      const txFoodStandId = wantsFood ? seededFoodStands[i % seededFoodStands.length].food_stand_id : null;

      const txTime = new Date(now.getTime() - (i + 1) * 3 * 24 * 60 * 60 * 1000);
      txTime.setHours(12 + (i % 5), 15, 0, 0);

      // Insert transaction shell; we recompute totals after items inserted.
      const [txRes] = await conn.execute(
        `INSERT INTO \`Transaction\` (customer_id, worker_id, gift_shop_id, food_stand_id, transaction_time, total_amount)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [customer_id, worker_id, txGiftShopId, txFoodStandId, formatDateTime(txTime), 0.0],
      );
      const transaction_id = txRes.insertId;
      seededTransactions.push(transaction_id);

      const candidates = [
        ...(wantsGift ? giftProductIds : []),
        ...(wantsFood ? foodProductIds : []),
      ];
      if (candidates.length === 0) {
        // Should never happen, but keep the dataset coherent.
        // eslint-disable-next-line no-console
        console.warn('No product candidates found for transaction; skipping items.');
        continue;
      }

      const itemsCount =
        TRANSACTION_ITEMS_MIN +
        (i % (TRANSACTION_ITEMS_MAX - TRANSACTION_ITEMS_MIN + 1));

      for (let j = 0; j < itemsCount; j++) {
        const product_id = candidates[(i * 3 + j) % candidates.length];
        const product = productById.get(product_id);
        const quantity = 1 + ((i + j) % 3);
        const product_price = product.product_price;

        await conn.execute(
          `INSERT INTO \`TransactionItem\` (transaction_id, product_id, quantity, product_price)
           VALUES (?, ?, ?, ?)`,
          [transaction_id, product_id, quantity, product_price],
        );
      }
    }

    // Recompute totals (data consistency belt-and-suspenders)
    await conn.execute(
      `UPDATE \`Transaction\` t
       SET t.total_amount = (
         SELECT COALESCE(SUM(ti.quantity * ti.product_price), 0)
         FROM \`TransactionItem\` ti
         WHERE ti.transaction_id = t.transaction_id
       )`,
    );

    // Recompute enclosure occupancy (the schema has triggers, but keep it correct after wipes)
    await conn.execute(
      `UPDATE Enclosure e
       SET e.current_occupancy = (
         SELECT COUNT(*)
         FROM Animal a
         WHERE a.enclosure_id = e.enclosure_id
       )`,
    );

    const counts = await getRowCounts();
    // eslint-disable-next-line no-console
    console.log('\nDummy seed completed. Row counts (seeded tables):');
    for (const [k, v] of Object.entries(counts)) {
      // eslint-disable-next-line no-console
      console.log(`  ${k}: ${v}`);
    }
    // eslint-disable-next-line no-console
    console.log('Preserved: Customer, Worker, and existing UserAccount logins.');

    if (txStarted) await conn.commit();
  } catch (err) {
    if (txStarted) await conn.rollback();
    throw err;
  } finally {
    conn.release();
    await pool.end();
  }
}

seed().catch(err => {
  // eslint-disable-next-line no-console
  console.error('seed-dummy-data failed:', err?.message || err);
  process.exit(1);
});

