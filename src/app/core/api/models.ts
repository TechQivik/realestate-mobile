/** App-side models. Both backend contracts are mapped to these, so screens never see raw API data. */
export type TransactionType = 'SALE' | 'RENT';
export type Category = 'APARTMENT' | 'INDEPENDENT_HOUSE' | 'PLOT' | 'COMMERCIAL';
export type Possession = 'READY' | 'UNDER_CONSTRUCTION';
export type SortOrder = 'NEWEST' | 'PRICE_ASC' | 'PRICE_DESC';

export const CATEGORIES: readonly Category[] = ['APARTMENT', 'INDEPENDENT_HOUSE', 'PLOT', 'COMMERCIAL'];

export interface PropertySummary {
  id: string;
  title: string;
  locality: string;
  category: Category | null;
  transactionType: TransactionType;
  /** 0 when not stated, for example for a plot. */
  bedrooms: number;
  /** Always rupees. Monthly for RENT. */
  priceRupees: number;
  coverImage: string | null;
  has360: boolean;
  /** Made by TechQivik to show how a listing looks. It can't be enquired about. */
  sample: boolean;
  /** 0 when not stated, like areaSqft. */
  bathrooms: number;
  /** For a plot, the land. */
  areaSqft: number;
  possession: Possession | null;
}

export interface PropertyDetail extends PropertySummary {
  images: string[];
  panorama: string | null;
  description: string;
}

export interface SearchFilter {
  transactionType: TransactionType;
  locality: string;
  categories: Category[];
  /** 5 means "5 or more". */
  bedrooms: number[];
  minRupees: number | null;
  maxRupees: number | null;
  sort: SortOrder;
}

export const EMPTY_FILTER: SearchFilter = {
  transactionType: 'SALE',
  locality: '',
  categories: [],
  bedrooms: [],
  minRupees: null,
  maxRupees: null,
  sort: 'NEWEST',
};

/** The details that both backends send under the same names. Each may be missing. */
export interface RawExtras {
  sample?: boolean;
  bathrooms?: number;
  areaSqft?: number;
  possession?: string;
  description?: string;
}

export const extras = (raw: RawExtras) => ({
  sample: raw.sample === true,
  bathrooms: raw.bathrooms ?? 0,
  areaSqft: raw.areaSqft ?? 0,
  possession: (raw.possession === 'Ready to Move' ? 'READY' : raw.possession === 'Under Construction' ? 'UNDER_CONSTRUCTION' : null) as Possession | null,
  description: raw.description ?? '',
});

/** The screens show a label instead of this prefix. */
export const titleOf = (raw: { title: string; sample?: boolean }) => (raw.sample ? raw.title.replace(/^Sample:\s*/, '') : raw.title);

export interface PropertyPage {
  items: PropertySummary[];
  hasMore: boolean;
  /** null when the server cannot say how many homes match. */
  total: number | null;
}

export interface Session {
  accessToken: string;
  /** null on the current backend, which has no refresh. */
  refreshToken: string | null;
  email: string;
}

export interface Enquiry {
  id: string;
  propertyId: string | null;
  propertyTitle: string | null;
  phone: string;
  createdAt: Date;
}
