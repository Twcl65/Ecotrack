import { createClient } from "@supabase/supabase-js";
import { Client as PostgresClient } from "pg";

const ADMIN_EMAIL = "admin@ecotrack.com";
const ADMIN_NAME = "EcoTrack Admin";
const ADMIN_USERNAME = "admin";
const PAGE_SIZE = 1000;
const STORAGE_DELETE_BATCH_SIZE = 100;

const args = process.argv.slice(2);
const applyChanges = args.includes("--apply");
const confirmProjectRef = getOptionValue("--confirm-project-ref");

function getOptionValue(name) {
  const equalsForm = args.find((argument) => argument.startsWith(`${name}=`));
  if (equalsForm) return equalsForm.slice(name.length + 1);
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
}

function printHelp() {
  console.log(`Reset the Supabase project to one administrator.

Dry run (default):
  npm run reset:admin

Apply the reset:
  npm run reset:admin -- --apply --confirm-project-ref <project-ref>

Required in .env.local:
  NEXT_PUBLIC_SUPABASE_URL
  SUPABASE_SERVICE_ROLE_KEY
  SUPABASE_DB_URL
  ADMIN_RESET_PASSWORD

For custom database hosts, also set SUPABASE_PROJECT_REF and
SUPABASE_DB_PROJECT_REF.
`);
}

function getProjectReference(supabaseUrl, databaseUrl) {
  const explicitRef = process.env.SUPABASE_PROJECT_REF?.trim();
  const apiHost = new URL(supabaseUrl).hostname;
  const apiRef = apiHost.match(/^([^.]+)\.supabase\.co$/)?.[1] ?? null;

  if (explicitRef && apiRef && explicitRef !== apiRef) {
    throw new Error("SUPABASE_PROJECT_REF does not match NEXT_PUBLIC_SUPABASE_URL.");
  }

  const database = new URL(databaseUrl);
  const databaseRef =
    database.hostname.match(/^db\.([^.]+)\.supabase\.co$/)?.[1] ??
    decodeURIComponent(database.username).match(/^postgres\.([^.]+)$/)?.[1] ??
    null;
  const explicitDatabaseRef = process.env.SUPABASE_DB_PROJECT_REF?.trim();
  const projectRef = explicitRef ?? apiRef;

  if (!projectRef) {
    throw new Error(
      "Could not infer the project reference. Set SUPABASE_PROJECT_REF in .env.local."
    );
  }
  if (databaseRef && databaseRef !== projectRef) {
    throw new Error(
      "SUPABASE_DB_URL and NEXT_PUBLIC_SUPABASE_URL point to different projects."
    );
  }
  if (
    explicitDatabaseRef &&
    explicitDatabaseRef !== projectRef
  ) {
    throw new Error("SUPABASE_DB_PROJECT_REF does not match the Supabase project.");
  }
  if (!databaseRef && explicitDatabaseRef !== projectRef) {
    throw new Error(
      "Could not verify the database project. Set SUPABASE_DB_PROJECT_REF to the project reference."
    );
  }

  return projectRef;
}

function requireEnvironment() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const databaseUrl = process.env.SUPABASE_DB_URL;

  if (!supabaseUrl || !serviceRoleKey || !databaseUrl) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_DB_URL in .env.local."
    );
  }

  return {
    supabaseUrl,
    serviceRoleKey,
    databaseUrl,
    projectRef: getProjectReference(supabaseUrl, databaseUrl),
  };
}

async function listAllAuthUsers(supabase) {
  const users = [];
  let page = 1;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: PAGE_SIZE,
    });
    if (error) throw new Error(`Could not list Auth users: ${error.message}`);

    users.push(...data.users);
    if (data.users.length < PAGE_SIZE) return users;
    page += 1;
  }
}

async function listPublicTables(database) {
  const { rows } = await database.query(`
    SELECT format('%I.%I', namespace.nspname, relation.relname) AS qualified_name,
           relation.relname AS table_name
    FROM pg_class AS relation
    JOIN pg_namespace AS namespace
      ON namespace.oid = relation.relnamespace
    WHERE namespace.nspname = 'public'
      AND (
        relation.relkind = 'p'
        OR (relation.relkind = 'r' AND NOT relation.relispartition)
      )
      AND NOT EXISTS (
        SELECT 1
        FROM pg_depend AS dependency
        WHERE dependency.classid = 'pg_class'::regclass
          AND dependency.objid = relation.oid
          AND dependency.refclassid = 'pg_extension'::regclass
          AND dependency.deptype = 'e'
      )
    ORDER BY relation.relname
  `);

  return rows;
}

async function listStorageObjectPaths(storage, bucketName, prefix = "") {
  const files = [];
  const folders = [];
  let offset = 0;

  while (true) {
    const { data, error } = await storage.from(bucketName).list(prefix, {
      limit: PAGE_SIZE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) {
      throw new Error(
        `Could not list objects in Storage bucket "${bucketName}": ${error.message}`
      );
    }

    for (const item of data ?? []) {
      if (item.id) {
        files.push(prefix ? `${prefix}/${item.name}` : item.name);
      } else {
        folders.push(prefix ? `${prefix}/${item.name}` : item.name);
      }
    }

    if (!data || data.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  for (const folder of folders) {
    files.push(...(await listStorageObjectPaths(storage, bucketName, folder)));
  }

  return files;
}

async function clearStorage(supabase, buckets) {
  for (const bucket of buckets) {
    const storage = supabase.storage.from(bucket.name);
    const objectPaths = await listStorageObjectPaths(
      supabase.storage,
      bucket.name
    );
    console.log(`Emptying Storage bucket "${bucket.name}" (${objectPaths.length} objects).`);

    for (
      let offset = 0;
      offset < objectPaths.length;
      offset += STORAGE_DELETE_BATCH_SIZE
    ) {
      const batch = objectPaths.slice(
        offset,
        offset + STORAGE_DELETE_BATCH_SIZE
      );
      const { error } = await storage.remove(batch);
      if (error) {
        throw new Error(
          `Could not empty Storage bucket "${bucket.name}": ${error.message}`
        );
      }
    }

    const remaining = await listStorageObjectPaths(
      supabase.storage,
      bucket.name
    );
    if (remaining.length > 0) {
      throw new Error(
        `Storage bucket "${bucket.name}" still contains ${remaining.length} objects.`
      );
    }
  }
}

async function ensureAdminAuthUser(supabase, existingUser, password) {
  const attributes = {
    email: ADMIN_EMAIL,
    password,
    email_confirm: true,
    user_metadata: {
      username: ADMIN_USERNAME,
      full_name: ADMIN_NAME,
      role: "administrator",
      phone: "",
    },
  };

  if (existingUser) {
    const { data, error } = await supabase.auth.admin.updateUserById(
      existingUser.id,
      attributes
    );
    if (error) throw new Error(`Could not update the admin login: ${error.message}`);
    return data.user;
  }

  const { data, error } = await supabase.auth.admin.createUser(attributes);
  if (error) throw new Error(`Could not create the admin login: ${error.message}`);
  return data.user;
}

async function resetPublicTables(database, tables, adminUser) {
  const userCode = `USR-${new Date().getFullYear()}-${adminUser.id
    .replaceAll("-", "")
    .toUpperCase()}`;
  const fullName = ADMIN_NAME;

  await database.query("BEGIN");
  try {
    await database.query(
      `TRUNCATE TABLE ${tables
        .map((table) => table.qualified_name)
        .join(", ")} RESTART IDENTITY CASCADE`
    );
    await database.query(
      `INSERT INTO public.system_users (
         id, user_code, first_name, middle_name, last_name, email, phone,
         role, username, status, email_verified_at, archived_at
       )
       VALUES ($1, $2, 'EcoTrack', NULL, 'Admin', $3, '', 'admin', 'admin',
               'active', NOW(), NULL)`,
      [adminUser.id, userCode, ADMIN_EMAIL]
    );
    await database.query(
      `INSERT INTO public.profiles (
         id, username, full_name, role, email, phone, avatar_url
       )
       VALUES ($1, 'admin', $2, 'administrator', $3, '', NULL)`,
      [adminUser.id, fullName, ADMIN_EMAIL]
    );
    await database.query("COMMIT");
  } catch (error) {
    await database.query("ROLLBACK");
    throw error;
  }
}

async function verifyPublicTables(database, tables) {
  for (const table of tables) {
    const { rows } = await database.query(
      `SELECT COUNT(*)::text AS row_count FROM ${table.qualified_name}`
    );
    const expectedRows =
      table.table_name === "system_users" || table.table_name === "profiles"
        ? "1"
        : "0";
    if (rows[0].row_count !== expectedRows) {
      throw new Error(
        `Reset verification failed for public.${table.table_name}: expected ${expectedRows} row(s), found ${rows[0].row_count}.`
      );
    }
  }
}

async function verifyStorageEmpty(supabase, buckets) {
  for (const bucket of buckets) {
    const remaining = await listStorageObjectPaths(
      supabase.storage,
      bucket.name
    );
    if (remaining.length > 0) {
      throw new Error(
        `Reset verification failed: Storage bucket "${bucket.name}" still contains ${remaining.length} objects.`
      );
    }
  }
}

async function deleteOtherAuthUsers(supabase, adminUserId, users) {
  const usersToDelete = users.filter((user) => user.id !== adminUserId);
  for (const user of usersToDelete) {
    const { error } = await supabase.auth.admin.deleteUser(user.id);
    if (error) {
      throw new Error(`Could not remove an existing Auth user: ${error.message}`);
    }
  }
}

async function main() {
  if (args.includes("--help")) {
    printHelp();
    return;
  }
  if (args.includes("--apply") && args.includes("--dry-run")) {
    throw new Error("Choose either --apply or --dry-run, not both.");
  }

  const {
    supabaseUrl,
    serviceRoleKey,
    databaseUrl,
    projectRef,
  } = requireEnvironment();
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const database = new PostgresClient({ connectionString: databaseUrl });

  await database.connect();
  try {
    const [tables, usersResult, bucketsResult] = await Promise.all([
      listPublicTables(database),
      listAllAuthUsers(supabase),
      supabase.storage.listBuckets(),
    ]);

    if (bucketsResult.error) {
      throw new Error(`Could not list Storage buckets: ${bucketsResult.error.message}`);
    }
    if (!tables.some((table) => table.table_name === "system_users")) {
      throw new Error("public.system_users is missing. Run supabase/users.sql first.");
    }
    if (!tables.some((table) => table.table_name === "profiles")) {
      throw new Error("public.profiles is missing. Run supabase/schema.sql first.");
    }

    const existingAdmin = usersResult.find(
      (user) => user.email?.toLowerCase() === ADMIN_EMAIL
    );
    console.log(`Target project: ${projectRef}`);
    console.log(
      `Public tables to empty (${tables.length}): ${tables
        .map((table) => table.table_name)
        .join(", ")}`
    );
    console.log(`Auth users found: ${usersResult.length}`);
    console.log(
      `Auth users to remove: ${
        usersResult.length - (existingAdmin ? 1 : 0)
      }`
    );
    console.log(`Storage buckets to empty: ${bucketsResult.data.length}`);
    console.log(
      existingAdmin
        ? `Admin login will be reset: ${ADMIN_EMAIL}`
        : `Admin login will be created: ${ADMIN_EMAIL}`
    );

    if (!applyChanges) {
      for (const bucket of bucketsResult.data) {
        const objectCount = (
          await listStorageObjectPaths(supabase.storage, bucket.name)
        ).length;
        console.log(`  ${bucket.name}: ${objectCount} object(s)`);
      }
      console.log("Dry run only. No data or credentials were changed.");
      return;
    }

    if (confirmProjectRef !== projectRef) {
      throw new Error(
        `Refusing to reset. Rerun with --confirm-project-ref ${projectRef}.`
      );
    }
    const password = process.env.ADMIN_RESET_PASSWORD;
    if (!password || password.length < 8) {
      throw new Error(
        "Set ADMIN_RESET_PASSWORD to a password with at least 8 characters in .env.local."
      );
    }

    const adminUser = await ensureAdminAuthUser(
      supabase,
      existingAdmin,
      password
    );
    if (!adminUser) throw new Error("Supabase did not return the admin Auth user.");

    await clearStorage(supabase, bucketsResult.data);
    await resetPublicTables(database, tables, adminUser);
    await deleteOtherAuthUsers(supabase, adminUser.id, usersResult);

    const remainingUsers = await listAllAuthUsers(supabase);
    if (
      remainingUsers.length !== 1 ||
      remainingUsers[0].id !== adminUser.id
    ) {
      throw new Error("Reset finished with an unexpected number of Auth users.");
    }
    await verifyPublicTables(database, tables);
    await verifyStorageEmpty(supabase, bucketsResult.data);

    console.log(
      `Reset complete. Only ${ADMIN_EMAIL} remains as an Auth user and administrator.`
    );
  } finally {
    await database.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
