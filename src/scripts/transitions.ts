// Static pages cannot see the query at build time; populate it before the
// incoming page is painted so the shared search field transitions smoothly.
document.addEventListener("astro:before-swap", (event) => {
  const navigation = event as Event & { newDocument: Document; to: URL };
  const input = navigation.newDocument.querySelector<HTMLInputElement>("[data-filter-search]");
  const query = navigation.to.searchParams.get("q");
  if (input && query !== null) input.value = query;
});
