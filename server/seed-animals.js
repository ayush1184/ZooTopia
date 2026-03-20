/**
 * Seeds additional animals into the `Animal` table.
 *
 * If the DB has no enclosures yet, it creates a small default set first
 * so the Animal -> Enclosure foreign key is satisfied.
 *
 * Usage:
 *   bun run seed-animals
 *   bun run seed-animals -- --dry-run
 *
 * Optional env vars:
 *   ANIMALS_TO_SEED (default: 20)
 *   ENCLOSURES_TO_CREATE (default: 6, only used if Enclosure table is empty)
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';

function pad2(n) {
  return String(n).padStart(2, '0');
}

function formatDateUTC(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function parseFlag(argv, flag) {
  return argv.includes(flag);
}

const dryRun = parseFlag(process.argv, '--dry-run');
const animalsToSeed = Number(process.env.ANIMALS_TO_SEED || 20);
const enclosuresToCreate = Number(process.env.ENCLOSURES_TO_CREATE || 6);

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'zootopia_user',
  password: process.env.MYSQL_PASSWORD || 'zootopia_password',
  database: process.env.MYSQL_DATABASE || 'zootopia_db',
  waitForConnections: true,
  connectionLimit: Number(process.env.MYSQL_POOL_SIZE || 5),
  queueLimit: 0,
});

// Note: Animal has no FK to species in the schema; we just store common/scientific names for display.
const speciesPool = [
  {
    common_name: 'Lion',
    scientific_name: 'Panthera leo',
    baseWeightKg: 190.5,
  },
  {
    common_name: 'Tiger',
    scientific_name: 'Panthera tigris',
    baseWeightKg: 220.0,
  },
  {
    common_name: 'Elephant',
    scientific_name: 'Loxodonta africana',
    baseWeightKg: 5400.0,
  },
  {
    common_name: 'Giraffe',
    scientific_name: 'Giraffa camelopardalis',
    baseWeightKg: 900.0,
  },
  {
    common_name: 'Gorilla',
    scientific_name: 'Gorilla gorilla',
    baseWeightKg: 160.0,
  },
  {
    common_name: 'Panda',
    scientific_name: 'Ailuropoda melanoleuca',
    baseWeightKg: 100.2,
  },
  {
    common_name: 'Polar Bear',
    scientific_name: 'Ursus maritimus',
    baseWeightKg: 430.7,
  },
  {
    common_name: 'Red Fox',
    scientific_name: 'Vulpes vulpes',
    baseWeightKg: 9.4,
  },
  {
    common_name: 'Hippopotamus',
    scientific_name: 'Hippopotamus amphibius',
    baseWeightKg: 1600.0,
  },
  {
    common_name: 'Koala',
    scientific_name: 'Phascolarctos cinereus',
    baseWeightKg: 12.5,
  },
  {
    common_name: 'Peacock',
    scientific_name: 'Pavo cristatus',
    baseWeightKg: 4.2,
  },
  {
    common_name: 'Poison Dart Frog',
    scientific_name: 'Dendrobatidae (var.)',
    baseWeightKg: 0.03,
  },
];

// Individual animal names to use instead of "Seed Animal N".
// These are intentionally memorable and varied.
const nameByCommonName = {
  Lion: ['Simba', 'Nala', 'Mufasa', 'Kiara', 'Scar', 'Zuri', 'Rei'],
  Tiger: ['Rajah', 'Shere Khan', 'Tigra', 'Koda', 'Amur', 'Bengal', 'Mika'],
  Elephant: ['Dumbo', 'Jumbo', 'Martha', 'Ellie', 'Babar', 'Tembo', 'Sadie'],
  Giraffe: ['Melman', 'Geoffrey', 'Zazu', 'Lola', 'Tallulah', 'Chai', 'Pepper'],
  Gorilla: ['Koko', 'Harley', 'Bongo', 'Simba', 'Mamba', 'Rocco', 'Uma'],
  Panda: ['Bao Bao', 'Fu Bao', 'Yuan Yuan', 'Mei Mei', 'Tian Tian', 'Ling Ling', 'Xiao Li'],
  'Polar Bear': ['Ice', 'Yukon', 'Alaska', 'Skye', 'Nord', 'Nova', 'Aurora'],
  'Red Fox': ['Tod', 'Vixen', 'Sly', 'Ember', 'Cinder', 'Foxy', 'Rusty'],
  Hippopotamus: ['Hugo', 'Matilda', 'Moby', 'Penny', 'Zambezi', 'Theo', 'Nala'],
  Koala: ['Koji', 'Milo', 'Kiwi', 'Bubbles', 'Winston', 'Honey', 'Piper'],
  Peacock: ['Prism', 'Feather', 'Glimmer', 'Plume', 'Rune', 'Saffron', 'Violet'],
  'Poison Dart Frog': ['Atlas', 'Echo', 'Zed', 'Nova', 'Sparrow', 'Kiki', 'Pico'],
};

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

async function seedEnclosuresIfEmpty(conn) {
  const [existing] = await conn.execute(
    'SELECT enclosure_id FROM Enclosure ORDER BY enclosure_id',
  );

  if (existing.length > 0) return;
  if (dryRun) return;

  const toCreate = Math.min(enclosuresToCreate, enclosureSeed.length);
  for (let i = 0; i < toCreate; i++) {
    const e = enclosureSeed[i];
    await conn.execute(
      `INSERT INTO Enclosure
       (name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        e.name,
        e.enclosure_type,
        Number(e.capacity),
        0,
        e.location_zone,
        Number(e.maintenance_cost),
      ],
    );
  }
}

function looksLikeDummyEnclosureName(name) {
  if (!name) return false;
  return /^(seed\s+enclosure|enclosure|habitat)\s*\d+$/i.test(String(name).trim());
}

async function seedEnclosuresIfNeeded(conn) {
  const [existing] = await conn.execute(
    'SELECT enclosure_id, name FROM Enclosure ORDER BY enclosure_id',
  );

  // Nothing to do in dry-run; we only print counts after the main loop.
  if (dryRun) return;

  const existingCount = existing.length;
  const existingNames = new Set(existing.map(e => e.name));
  const dummyEnclosures = existing.filter(e => looksLikeDummyEnclosureName(e.name));

  const realCandidates = enclosureSeed.filter(e => !existingNames.has(e.name));

  // Prefer renaming/repairing dummy enclosures before creating new ones.
  let enclosuresUpdated = 0;
  for (let i = 0; i < dummyEnclosures.length && i < realCandidates.length; i++) {
    const e = dummyEnclosures[i];
    const replacement = realCandidates[i];
    await conn.execute(
      `UPDATE Enclosure
       SET name = ?, enclosure_type = ?, capacity = ?, current_occupancy = 0, location_zone = ?, maintenance_cost = ?
       WHERE enclosure_id = ?`,
      [
        replacement.name,
        replacement.enclosure_type,
        Number(replacement.capacity),
        replacement.location_zone,
        Number(replacement.maintenance_cost),
        Number(e.enclosure_id),
      ],
    );
    enclosuresUpdated++;
  }

  // Create additional enclosures until we reach the target count.
  // We re-check the count because updates above do not change cardinality.
  const [afterUpdates] = await conn.execute(
    'SELECT enclosure_id FROM Enclosure',
  );
  if (afterUpdates.length >= enclosuresToCreate) {
    console.log(`Enclosures: updated=${enclosuresUpdated}, created=0`);
    return;
  }
  const toCreate = Math.min(
    enclosuresToCreate - afterUpdates.length,
    enclosureSeed.length,
  );
  if (toCreate <= 0) return;

  // Insert only names that aren't already present.
  let created = 0;
  for (const e of enclosureSeed) {
    if (created >= toCreate) break;
    if (existingNames.has(e.name)) continue;
    await conn.execute(
      `INSERT INTO Enclosure
       (name, enclosure_type, capacity, current_occupancy, location_zone, maintenance_cost)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        e.name,
        e.enclosure_type,
        Number(e.capacity),
        0,
        e.location_zone,
        Number(e.maintenance_cost),
      ],
    );
    created++;
    existingNames.add(e.name);
  }
  // eslint-disable-next-line no-console
  console.log(`Enclosures: updated=${enclosuresUpdated}, created=${created}`);
}

async function main() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Create/repair enclosures so animals can reference them correctly.
    await seedEnclosuresIfNeeded(conn);

    const [enclosures] = await conn.execute(
      'SELECT enclosure_id FROM Enclosure ORDER BY enclosure_id',
    );
    if (enclosures.length === 0) {
      throw new Error('No enclosures found/created; cannot seed animals.');
    }

    const planned = [];
    const usedNamesBySpecies = new Map();
    for (let i = 0; i < animalsToSeed; i++) {
      const species = speciesPool[i % speciesPool.length];
      const enclosureId = enclosures[i % enclosures.length].enclosure_id;

      const year = 2010 + (i % 16); // 2010-2025
      const month = (i % 12) + 1;
      const day = ((i * 7) % 28) + 1; // 1-28
      const birth_date = formatDateUTC(year, month, day);

      const sex = i % 2 === 0 ? 'M' : 'F';
      const health_status =
        i % 3 === 0 ? 'Healthy' : i % 3 === 1 ? 'Under observation' : 'Minor issues';

      const weight = Number((species.baseWeightKg + (i % 5) * 1.25).toFixed(2));
      const dummyName = `Seed Animal ${i + 1}`;
      const speciesNames = nameByCommonName[species.common_name] || [];
      const usedSoFar = usedNamesBySpecies.get(species.common_name) || 0;
      const name = speciesNames.length > 0 ? speciesNames[usedSoFar % speciesNames.length] : dummyName;
      usedNamesBySpecies.set(species.common_name, usedSoFar + 1);

      planned.push({
        i,
        dummyName,
        enclosure_id: enclosureId,
        common_name: species.common_name,
        scientific_name: species.scientific_name,
        name,
        birth_date,
        sex,
        health_status,
        weight,
      });
    }

    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    for (const a of planned) {
      // 1) If the "real" name already exists, skip.
      const [existingByRealName] = await conn.execute(
        'SELECT animal_id FROM Animal WHERE name = ? AND enclosure_id = ? LIMIT 1',
        [a.name, a.enclosure_id],
      );
      if (existingByRealName.length > 0) {
        skipped++;
        continue;
      }

      // 2) If old seeded row exists (Seed Animal N), update it in-place.
      const [existingByDummyName] = await conn.execute(
        'SELECT animal_id FROM Animal WHERE name = ? AND enclosure_id = ? LIMIT 1',
        [a.dummyName, a.enclosure_id],
      );
      if (existingByDummyName.length > 0) {
        if (!dryRun) {
          await conn.execute(
            `UPDATE Animal
             SET common_name = ?, scientific_name = ?, name = ?, birth_date = ?, sex = ?, health_status = ?, weight = ?
             WHERE animal_id = ?`,
            [
              a.common_name,
              a.scientific_name,
              a.name,
              a.birth_date,
              a.sex,
              a.health_status,
              a.weight,
              existingByDummyName[0].animal_id,
            ],
          );
        }
        updated++;
        continue;
      }

      // 3) Otherwise insert a new row.
      if (!dryRun) {
        await conn.execute(
          `INSERT INTO Animal
           (enclosure_id, common_name, scientific_name, name, birth_date, sex, health_status, weight)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            Number(a.enclosure_id),
            a.common_name,
            a.scientific_name,
            a.name,
            a.birth_date,
            a.sex,
            a.health_status,
            a.weight,
          ],
        );
      }

      inserted++;
    }

    if (!dryRun) {
      // Keep enclosure occupancy consistent with the actual Animal rows.
      await conn.execute(
        `UPDATE Enclosure e
         SET e.current_occupancy = (
           SELECT COUNT(*)
           FROM Animal a
           WHERE a.enclosure_id = e.enclosure_id
         )`,
      );
    }

    if (dryRun) {
      await conn.rollback();
    } else {
      await conn.commit();
    }

    console.log('Seed animals summary:');
    console.log(`  planned: ${planned.length}`);
    console.log(`  inserted: ${inserted}${dryRun ? ' (dry-run)' : ''}`);
    console.log(`  updated: ${updated}${dryRun ? ' (dry-run)' : ''}`);
    console.log(`  skipped: ${skipped}`);
  } catch (err) {
    await conn.rollback();
    console.error('Seed animals failed:', err);
    process.exit(1);
  } finally {
    conn.release();
    await pool.end();
  }
}

main();

