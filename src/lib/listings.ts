import { z } from 'zod';
export const categories = ['Wszystkie', 'Dom i wnętrze', 'Ubrania', 'Elektronika', 'Książki', 'Sport i hobby', 'Inne'];
export const listingSchema = z.object({ id: z.string().uuid().optional(), title: z.string().trim().min(3).max(100), description: z.string().trim().min(5).max(3000), price: z.coerce.number().min(0).max(999999), category: z.enum(['Dom i wnętrze','Ubrania','Elektronika','Książki','Sport i hobby','Inne']), condition: z.enum(['Jak nowy','Bardzo dobry','Dobry','Widoczne ślady używania']), contact_email: z.email(), sold: z.boolean().default(false) });
export type Listing = z.infer<typeof listingSchema> & { id: string; photo_path: string; photo_url: string; created_at: string };
export const catalogSchema = z.object({ q: z.string().default(''), category: z.string().default('Wszystkie'), sort: z.string().default('newest'), page: z.number().default(1) });
export type CatalogFilters = z.infer<typeof catalogSchema>;
export const money = (price: number) => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', maximumFractionDigits: 2 }).format(price);
