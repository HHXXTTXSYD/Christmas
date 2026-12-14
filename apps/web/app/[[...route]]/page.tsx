import Site from "../../features/Site";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ route?: string[] }>;
  searchParams: Promise<{
    slug?: string | string[];
    template?: string | string[];
  }>;
}) {
  const [page = "", id = ""] = (await params).route || [];
  const { slug, template } = await searchParams;
  return (
    <Site
      page={page}
      id={id}
      reportSlug={typeof slug === "string" ? slug : ""}
      theme={template === "snow" ? "snow" : "pine"}
    />
  );
}
