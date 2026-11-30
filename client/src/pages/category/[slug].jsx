import Seo from "@/components/shared/Seo";
import CategoryPage from "@/components/landingpages/media/category/CategoryPage";

export default function CategoryRoute({ slug }) {
  const categoryName = slug.replace(/-/g, " ").toLowerCase();
  const description = `Explore insightful posts in the ${categoryName} category.`;

  return (
    <>
      <Seo
        title={categoryName}
        description={description}
        alternates={{ canonical: `/category/${slug}` }}
        openGraph={{ title: categoryName, description }}
        twitter={{ title: categoryName, description }}
      />
      <CategoryPage slug={slug} />
    </>
  );
}

// Categories are open-ended: render each on first request, then serve it statically.
export function getStaticPaths() {
  return { paths: [], fallback: "blocking" };
}

export function getStaticProps({ params }) {
  return { props: { slug: params.slug } };
}
