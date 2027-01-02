/** App-side models. Both backend contracts are mapped to these, so screens never see raw API data. */
export type TransactionType = 'SALE' | 'RENT';
export type Category = 'APARTMENT' | 'INDEPENDENT_HOUSE' | 'PLOT' | 'COMMERCIAL';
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
}

export interface PropertyDetail extends PropertySummary {
  images: string[];
  panorama: string | null;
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
