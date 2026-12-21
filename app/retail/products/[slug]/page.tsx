import { notFound } from "next/navigation";
import { Metadata } from "next";
import RetailNavbar from "@/components/retail/RetailNavbar";
import RetailFooter from "@/components/retail/RetailFooter";
import ProductDetailClient from "@/components/retail/ProductDetailClient";
import Crumbs from "@/components/site/Crumbs";
import "@/app/gp-pdp.css";
import RetailMoreProducts from "@/components/retail/RetailMoreProducts";

interface RetailProductPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function getProduct(slug: string) {
  try {
    const res = await fetch(`${API_URL}/retail-products/slug/${slug}`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    return res.json();
  } catch (error) {
    console.error("Error fetching product:", error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: RetailProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (product) {
    return {
      title: `${product.name} - Gedikpascha Retail`,
      description:
        product.short_description ||
        product.description ||
        `Buy ${product.name} from ${product.retail_brands?.display_name || "Gedikpascha"}`,
    };
  }

  return { title: "Product Not Found" };
}

export default async function RetailProductPage({
  params,
}: RetailProductPageProps) {
  const { slug } = await params;

  const product = await getProduct(slug);

  if (product) {
    const images =
      product.retail_product_images
        ?.sort((a: any, b: any) => a.display_order - b.display_order)
        .map((img: any) => ({
          id: img.id,
          url: img.image_url,
          isPrimary: img.is_primary,
        })) || [];

    const salePrice = product.sale_percentage
      ? product.retail_price * (1 - product.sale_percentage / 100)
      : null;

    const brand = product.retail_brands || {};

    return (
      <div className="min-h-screen bg-white">
        <RetailNavbar />

        {/* the v4.15 product page styles (gp-pdp.css) apply inside this scope */}
        <div className="gp-site gp-site--scope" data-world="p">
          <div className="gps-wrap gpd" data-w="p">
            <Crumbs
              items={[
                { label: ["Retail", "Perakende"], href: "/retail" },
                { label: ["Products", "Ürünler"], href: "/retail/products" },
                { label: product.name },
              ]}
            />
            <ProductDetailClient
              productName={product.name}
              images={images}
              product={{
                id: product.id,
                name: product.name,
                description: product.description,
                shortDescription: product.short_description,
                infoSections: Array.isArray(product.info_sections)
                  ? product.info_sections
                  : [],
                retailPrice: product.retail_price,
                salePrice,
                salePercentage: product.sale_percentage,
                sku: product.sku,
                rating: Number(product.rating) || 0,
                reviewCount: Number(product.review_count) || 0,
                totalSold: Number(product.total_sold) || 0,
                fit: product.fit_summary,
                brand: {
                  id: brand.id,
                  brandName: brand.brand_name,
                  displayName: brand.display_name,
                  logoUrl: brand.logo_url,
                  description: brand.description,
                  followersCount: brand.followers_count,
                  rating: brand.rating,
                },
                images,
                variations: product.retail_product_variations,
                inventory: product.retail_product_inventory,
              }}
            />

            <RetailMoreProducts
              related={
                Array.isArray(product.related_products)
                  ? product.related_products
                  : []
              }
              categoryId={product.category_id}
              brandId={product.retail_brand_id}
              brandName={brand.display_name || brand.brand_name || "this store"}
              brandHref={
                brand.brand_name
                  ? `/retail/brands/${encodeURIComponent(brand.brand_name)}`
                  : undefined
              }
            />
          </div>
        </div>

        <RetailFooter />
      </div>
    );
  }

  notFound();
}
