export type NoteSummary = {
    id: number;
    title: string;
    description: string | null;
    category: string | null;
    total_pages: number;
    free_pages: number;
    locked_pages: number;
    price: number;
    currency: string;
    is_featured: boolean;
    access: 'purchase' | 'grant' | 'free' | 'admin' | null;
    can_purchase: boolean;
};
