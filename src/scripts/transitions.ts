// Static pages cannot see the query at build time; populate it before the
// incoming page is painted so the shared search field transitions smoothly.
document.addEventListener("astro:before-swap", (event) => {
  const navigation = event as Event & { newDocument: Document; to: URL };
  // Only the landing-to-workspace transition needs to wait for the outline.
  // Other page changes keep their shorter, uninterrupted cross-fade.
  const openingWorkspace = Boolean(document.querySelector(".landing") && navigation.newDocument.querySelector(".workspace-surface"));
  document.documentElement.toggleAttribute("data-workspace-opening", openingWorkspace);
  navigation.newDocument.documentElement.toggleAttribute("data-workspace-opening", openingWorkspace);
  const input = navigation.newDocument.querySelector<HTMLInputElement>("[data-filter-search]");
  const query = navigation.to.searchParams.get("q");
  if (input && query !== null) input.value = query;
});
