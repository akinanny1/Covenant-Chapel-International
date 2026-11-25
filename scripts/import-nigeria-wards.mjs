
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error("Missing Supabase URL or service role key in .env.local");
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

const DATA_URL =
  "https://api.openadmindata.org/api/v1/countries/ng.json";

const BATCH_SIZE = 200;

async function fetchAllData() {
  console.log("Downloading Nigerian geographical data...");

  const response = await fetch(DATA_URL);

  if (!response.ok) {
    throw new Error(`Dataset download failed: ${response.status}`);
  }

  const result = await response.json();

  const states = result.data?.state ?? [];
  const lgas = result.data?.lga ?? [];
  const wards = result.data?.ward ?? [];

  console.log(`States found: ${states.length}`);
  console.log(`LGAs found: ${lgas.length}`);
  console.log(`Wards found: ${wards.length}`);

  if (states.length !== 37 || lgas.length !== 774) {
    throw new Error("Unexpected state or LGA count. Import stopped.");
  }

  if (wards.length !== 8799) {
    throw new Error(
      `Expected 8,799 wards but found ${wards.length}. Import stopped for review.`
    );
  }

  return { states, lgas, wards };
}

async function loadDatabaseMappings(states, sourceLgas) {
  console.log("\nLoading existing database records...");

  const { data: dbStates, error: stateError } = await supabase
    .from("states")
    .select("id, name");

  if (stateError) throw stateError;

  const stateMap = new Map(
    dbStates.map((state) => [state.name.toLowerCase(), state.id])
  );

  const { data: dbLgas, error: lgaError } = await supabase
    .from("lgas")
    .select("id, state_id, name")
    .range(0, 999);

  if (lgaError) throw lgaError;

  if (dbStates.length !== 37 || dbLgas.length !== 774) {
    throw new Error(
      `Database mapping check failed. States: ${dbStates.length}; LGAs: ${dbLgas.length}`
    );
  }

  const lgaMap = new Map(
    dbLgas.map((lga) => [
      `${lga.state_id}:${lga.name.toLowerCase()}`,
      lga.id,
    ])
  );

  const sourceStateMap = new Map();

  for (const sourceState of states) {
    const dbStateId = stateMap.get(sourceState.name_en.toLowerCase());

    if (!dbStateId) {
      throw new Error(`State not found in database: ${sourceState.name_en}`);
    }

    sourceStateMap.set(sourceState.id, dbStateId);
  }

  const sourceLgaMap = new Map();

  for (const sourceLga of sourceLgas) {
    const dbStateId = sourceStateMap.get(sourceLga.parent_id);

    if (!dbStateId) {
      throw new Error(`Parent state missing for LGA: ${sourceLga.name_en}`);
    }

    const dbLgaId = lgaMap.get(
      `${dbStateId}:${sourceLga.name_en.toLowerCase()}`
    );

    if (!dbLgaId) {
      throw new Error(
        `LGA not found in database: ${sourceLga.name_en} (${sourceLga.parent_name_en})`
      );
    }

    sourceLgaMap.set(sourceLga.id, dbLgaId);
  }

  console.log("State and LGA mappings completed.");

  return sourceLgaMap;
}

async function importWards(wards, sourceLgaMap) {
  console.log("\nPreparing ward records...");

  const rows = wards.map((ward) => {
    const dbLgaId = sourceLgaMap.get(ward.parent_id);

    if (!dbLgaId) {
      throw new Error(
        `Cannot map ward "${ward.name_en}" to source LGA ${ward.parent_id}`
      );
    }

    return {
      source_id: ward.id,
      lga_id: dbLgaId,
      name: ward.name_en,
      name_local: ward.name_local ?? null,
      slug: ward.slug ?? null,
      latitude: ward.lat ?? null,
      longitude: ward.lon ?? null,
      is_verified: false,
    };
  });

  console.log(`Prepared ${rows.length} ward records.`);

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);

    const { error } = await supabase
      .from("wards")
      .upsert(batch, { onConflict: "source_id" });

    if (error) {
      throw new Error(
        `Ward import failed at batch ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`
      );
    }

    console.log(
      `Imported ${Math.min(i + batch.length, rows.length)} of ${rows.length} wards`
    );
  }
}

async function verifyImport() {
  console.log("\nVerifying ward records...");

  const { count, error } = await supabase
    .from("wards")
    .select("*", { count: "exact", head: true });

  if (error) throw error;

  console.log("\nIMPORT COMPLETED");
  console.log("-------------------------");
  console.log(`Wards in database: ${count}`);
  console.log("Verification status: Pending manual review");

  if (count !== 8799) {
    throw new Error("Final ward count does not match expected count.");
  }
}

async function main() {
  const { states, lgas, wards } = await fetchAllData();

  const sourceLgaMap = await loadDatabaseMappings(states, lgas);

  await importWards(wards, sourceLgaMap);

  await verifyImport();
}

main().catch((error) => {
  console.error("\nIMPORT ERROR:");
  console.error(error.message);
  process.exit(1);
});
