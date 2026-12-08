import { redirect } from "next/navigation";

type SearchParams = Record<
  string,
  string | string[] | undefined
>;

export default async function LegacyPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const values = await searchParams;

  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        query.append(key, item);
      }
    } else if (typeof value === "string") {
      query.set(key, value);
    }
  }

  query.set("tab", "library");

  redirect(`/matchday?${query.toString()}`);
}
