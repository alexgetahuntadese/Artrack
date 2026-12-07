import { CatalogImporter } from '@/components/catalog-importer';

export const metadata = {
  title: 'Enterprise catalog · TizitaCraft',
  description: 'Import product catalogs and create serialized artisan story tags in batches.',
};

export default function CatalogPage() {
  return <CatalogImporter/>;
}
