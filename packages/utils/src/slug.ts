export function slugify(input: string, maxLength?: number): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return maxLength ? slug.slice(0, maxLength).replace(/-+$/g, "") : slug;
}
