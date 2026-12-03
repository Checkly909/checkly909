import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProducts } from "@/lib/data/store";
import { ProductOrderExperience } from "@/components/products/ProductOrderExperience";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { products } = await getProducts({ includeInactive: false });
  const product = products.find((p) => p.slug === slug);

  if (!product) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 space-y-6">
          <div className="skeleton h-8 w-64" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-4">
              <div className="skeleton h-28 w-full" />
              <div className="skeleton h-64 w-full" />
            </div>
            <div className="lg:col-span-6">
              <div className="skeleton h-80 w-full" />
            </div>
          </div>
        </div>
      }
    >
      <ProductOrderExperience product={product} allProducts={products} />
    </Suspense>
  );
}
