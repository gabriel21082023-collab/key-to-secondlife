import { queryOptions } from '@tanstack/react-query';
import { getListings } from './listings.functions';
import type { CatalogFilters } from './listings';
export const catalogOptions = (filters: CatalogFilters) => queryOptions({ queryKey:['listings',filters], queryFn: () => getListings({ data:filters }), staleTime: 30_000 });
