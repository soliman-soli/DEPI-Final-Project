import { createClient } from "@supabase/supabase-js";
import {
  SEED_APPROVALS,
  SEED_AUDIT_LOGS,
  SEED_BRIEFS,
  SEED_CHUNKS,
  SEED_CLAIMS,
  SEED_COMPLIANCE,
  SEED_MATCHES,
  SEED_PACKAGES,
  SEED_PUBLISH_LOGS,
  SEED_SPONSORS,
  SEED_VARIANTS,
} from "../src/lib/data/seed-data";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey || url.includes("your-project-ref")) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set them in .env.local before running npm run seed."
    );
    process.exit(1);
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });

  console.log("Seeding sponsors...");
  await supabase.from("sponsors").upsert(SEED_SPONSORS);

  console.log("Seeding playbook_chunks...");
  await supabase.from("playbook_chunks").upsert(SEED_CHUNKS);

  console.log("Seeding matches...");
  await supabase.from("matches").upsert(SEED_MATCHES);

  console.log("Seeding content_packages...");
  await supabase.from("content_packages").upsert(SEED_PACKAGES);

  console.log("Seeding post_variants...");
  await supabase.from("post_variants").upsert(SEED_VARIANTS);

  console.log("Seeding compliance_checks...");
  await supabase.from("compliance_checks").upsert(SEED_COMPLIANCE);

  console.log("Seeding grounded_claims...");
  await supabase.from("grounded_claims").upsert(SEED_CLAIMS);

  console.log("Seeding design_briefs...");
  await supabase.from("design_briefs").upsert(SEED_BRIEFS);

  console.log("Seeding approvals...");
  await supabase.from("approvals").upsert(SEED_APPROVALS);

  console.log("Seeding publish_log...");
  await supabase.from("publish_log").upsert(SEED_PUBLISH_LOGS);

  console.log("Seeding audit_log...");
  await supabase.from("audit_log").upsert(SEED_AUDIT_LOGS);

  console.log("Seed completed successfully (3 matches, 2 sponsors, 3 packages).");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
