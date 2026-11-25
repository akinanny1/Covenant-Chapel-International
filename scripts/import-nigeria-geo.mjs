
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const DATA_URL =
  "https://api.openadmindata.org/api/v1/countries/ng.json";

const EXPECTED_WARDS = 8799;
const BATCH_SIZE = 200;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error(
    "Missing Supabase environment variables. Check your .env.local file."
  );
}

const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

async function main() {
  console.log("Downloading Nigerian geographical data...");

  const response = await fetch(DATA_URL);

  if (!response.ok) {
    throw new Error(`Dataset download failed: ${response.status}`);
  }

  const dataset = await response.json();

  const states = dataset.data?.state ?? [];
  const lgas = dataset.data?.lga ?? [];
  const wards = dataset.data?.ward ?? [];

  console.log(`States found: ${states.length}`);
  console.log(`LGAs found: ${lgas.length}`);
  console.log(`Wards found: ${wards.length}`);

  if (states.length !== 37 || lgas.length !== 774) {
    throw new Error(
      "Unexpected state or LGA count. Import stopped to protect your database."
    );
  }

  if (wards.length !== EXPECTED_WARDS) {
    throw new Error(
      `Expected ${EXPECTED_WARDS} wards, but found ${wards.length}. Import stopped.`
    );
  }

  console.log("\nLoading states from Supabase...");

  const { data: dbStates, error: statesError } = await supabase
    .from("states")
    .select("id, name");

  if (statesError) throw statesError;

  const stateIdMap = new Map(
    dbStates.map((state) => [normalize(state.name), state.id])
  );

  const sourceStateToDbId = new Map();

  for (const state of states) {
    const dbStateId = stateIdMap.get(normalize(state.name_en));

    if (!dbStateId) {
      throw new Error(
        `Could not match source state "${state.name_en}" to Supabase.`
      );
    }

    sourceStateToDbId.set(state.id, dbStateId);
  }

  console.log("All 37 states matched.");

  console.log("\nLoading LGAs from Supabase...");

  const { data: dbLgas, error: lgasError } = await supabase
    .from("lgas")
    .select("id, state_id, name")
    .range(0, 999);

  if (lgasError) throw lgasError;

  if (dbLgas.length !== 774) {
    throw new Error(
      `Expected 774 database LGAs, but found ${dbLgas.length}.`
    );
  }

  const dbLgaMap = new Map();

  for (const lga of dbLgas) {
    const key = `${lga.state_id}:${normalize(lga.name)}`;
    dbLgaMap.set(key, lga.id);
  }

  const sourceLgaMap = new Map(
    lgas.map((lga) => [lga.id, lga])
  );

  console.log("All 774 database LGAs loaded.");

  console.log("\nPreparing ward records...");

  const rows = [];
  const missingMappings = [];

  for (const ward of wards) {
    const sourceLga = sourceLgaMap.get(ward.parent_id);

    if (!sourceLga) {
      missingMappings.push(
        `${ward.name_en}: source LGA ${ward.parent_id} not found`
      );
      continue;
    }

    const dbStateId = sourceStateToDbId.get(sourceLga.parent_id);

    if (!dbStateId) {
      missingMappings.push(
        `${ward.name_en}: state for ${sourceLga.name_en} not found`
      );
      continue;
    }

    const dbLgaId = dbLgaMap.get(
      `${dbStateId}:${normalize(sourceLga.name_en)}`
    );

    if (!dbLgaId) {
      missingMappings.push(
        `${ward.name_en}: database LGA "${sourceLga.name_en}" not found`
      );
      continue;
    }

    rows.push({
      source_id: ward.id,
      lga_id: dbLgaId,
      name: ward.name_en,
      name_local: ward.name_local ?? ward.name_en,
      slug: ward.slug ?? null,
      latitude: ward.lat ?? null,
      longitude: ward.lon ?? null,
      is_verified: false,
    });
  }

  if (missingMappings.length > 0) {
    console.error("\nSome ward-to-LGA mappings failed:");

    console.error(missingMappings.slice(0, 20).join("\n"));

    throw new Error(
      `${missingMappings.length} mappings failed. No wards were imported.`
    );
  }

  if (rows.length !== EXPECTED_WARDS) {
    throw new Error(
      `Prepared ${rows.length} wards instead of ${EXPECTED_WARDS}.`
    );
  }

  console.log(`Successfully mapped ${rows.length} wards.`);
  console.log("\nImporting wards into Supabase...");

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);

    const { error } = await supabase
      .from("wards")
      .upsert(batch, {
        onConflict: "source_id",
      });

    if (error) {
      throw new Error(
        `Import failed at batch ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`
      );
    }

    const completed = Math.min(i + batch.length, rows.length);

    console.log(`Imported ${completed} of ${rows.length} wards`);
  }

  console.log("\nChecking final database count...");

  const { count, error: countError } = await supabase
    .from("wards")
    .select("*", { count: "exact", head: true });

  if (countError) throw countError;

  console.log("\nWARD IMPORT COMPLETED");
  console.log("-------------------------");
  console.log(`Wards in database: ${count}`);
  console.log("Expected wards: 8799");
  console.log("Verification status: Pending manual review");

  if (count !== EXPECTED_WARDS) {
    throw new Error(
      "The final ward count does not match the expected count."
    );
  }

  console.log("\nAll wards were imported successfully.");
}

main().catch((error) => {
  console.error("\nIMPORT FAILED");
  console.error(error.message);
  process.exit(1);
});
