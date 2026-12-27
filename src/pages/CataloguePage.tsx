import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SeoHead } from '../components/SeoHead';
import { ProductCard } from '../components/ProductCard';

export function CataloguePage() {
  const { settings, products, brands, categories, loading } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'all';
  const initialBrand = searchParams.get('brand') || 'all';

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedBrand, setSelectedBrand] = useState(initialBrand);

  const brandMap = useMemo(() => new Map(brands.map((b) => [b.id, b])), [brands]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const handleCategoryChange = (slug: string) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('category');
    else next.set('category', slug);
    setSearchParams(next, { replace: true });
  };

  const handleBrandChange = (slug: string) => {
    setSelectedBrand(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') next.delete('brand');
    else next.set('brand', slug);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedBrand('all');
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((product) => {
      const brand = product.brand_id ? brandMap.get(product.brand_id) : undefined;
      const category = product.category_id ? categoryMap.get(product.category_id) : undefined;

      if (selectedCategory !== 'all' && category?.slug !== selectedCategory) {
        return false;
      }
      if (selectedBrand !== 'all' && brand?.slug !== selectedBrand) {
        return false;
      }
      if (q) {
        const hay = [
          product.name,
          product.part_number,
          product.description,
          brand?.name || '',
          category?.name || '',
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [products, brandMap, categoryMap, query, selectedCategory, selectedBrand]);

  const hasFilters = Boolean(query.trim() || selectedCategory !== 'all' || selectedBrand !== 'all');

  return (
    <>
      <SeoHead
        title={`Truck Parts Catalogue – ${settings.shop_name} Raipur`}
        description="Browse bulk truck auto parts in Raipur including Tata truck parts, Mahindra OEM assemblies, engine parts, gearboxes, and clutch plates. Enquire via WhatsApp or call."
      />

      <section className="bg-gradient-to-br from-[#0B1F3A] to-[#173A63] text-white border-b-4 border-[#EA580C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <p className="text-xs font-bold uppercase tracking-wider text-[#FACC15]">
            Wholesale Inventory
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Truck Parts Catalogue
          </h1>
          <p className="mt-3 text-base text-[#CBD5E1] max-w-2xl">
            Search bulk truck auto parts in {settings.city} by part name, part number, brand, or
            category. Enquiry only via WhatsApp and phone call.
          </p>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <label htmlFor="catalogue-search" className="sr-only">
                Search parts
              </label>
              <Search
                className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalogue-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by part name, part number, or brand..."
                className="w-full h-11 pl-10 pr-4 text-sm bg-white border border-transparent rounded-md text-[#0B1F3A] placeholder:text-[#64748B] focus:ring-2 focus:ring-[#FACC15]"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="category-filter" className="sr-only">
                Filter by category
              </label>
              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full h-11 px-3 text-sm bg-white border border-transparent rounded-md text-[#0B1F3A] focus:ring-2 focus:ring-[#FACC15]"
              >
                <option value="all">All categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="brand-filter" className="sr-only">
                Filter by brand
              </label>
              <select
                id="brand-filter"
                value={selectedBrand}
                onChange={(e) => handleBrandChange(e.target.value)}
                className="w-full h-11 px-3 text-sm bg-white border border-transparent rounded-md text-[#0B1F3A] focus:ring-2 focus:ring-[#FACC15]"
              >
                <option value="all">All truck brands</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.slug}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#E2E8F0]">
            <p className="num-tabular">
              Showing <span className="font-bold text-[#FACC15]">{filteredProducts.length}</span>{' '}
              {filteredProducts.length === 1 ? 'part' : 'parts'}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 font-semibold text-[#FACC15] hover:text-white"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset filters</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="industrial-grain bg-[#09182D] min-h-[55vh]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-[420px] rounded-xl border border-[#1E3659] bg-[#0E223D] animate-pulse"
                />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="py-16 text-center border border-[#1E3659] rounded-xl bg-[#0E223D] px-6">
              <p className="text-lg font-bold text-white">No matching parts found</p>
              <p className="mt-2 text-sm text-[#94A3B8]">
                Try clearing your search or selecting another brand or category.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-5 px-4 py-2 text-sm font-semibold text-white bg-[#FF6B00] rounded-md hover:bg-[#E05E00]"
                >
                  Show all parts
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  brand={product.brand_id ? brandMap.get(product.brand_id) : undefined}
                  category={product.category_id ? categoryMap.get(product.category_id) : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
