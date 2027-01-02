import { HttpErrorResponse } from '@angular/common/http';
import { toApiError } from './api-error';
import { fromLegacy, toLegacyQuery } from './legacy-buyer-api';
import { EMPTY_FILTER, SearchFilter } from './models';
import { fromV1, toV1Query } from './v1-buyer-api';

const filter: SearchFilter = {
  transactionType: 'SALE', locality: ' Porur ', categories: ['APARTMENT', 'PLOT'], bedrooms: [2, 5],
  minRupees: 5_000_000, maxRupees: 15_000_000, sort: 'PRICE_ASC',
};

describe('current backend', () => {
  it('sends sale budgets in lakh and 5+ bedrooms as the server expects', () => {
    expect(toLegacyQuery(filter)).toEqual({ listing: 'Sale', area: 'Porur', types: 'Flat,Plot', bhks: '2,5,6', min: '50', max: '150' });
  });
  it('sends rents in rupees', () => {
    expect(toLegacyQuery({ ...EMPTY_FILTER, transactionType: 'RENT', maxRupees: 20000 })).toEqual({ listing: 'Rent', max: '20000' });
  });
  it('reads sale prices as lakh and rents as rupees', () => {
    const raw = { _id: '1', title: 'A', area: 'Porur', price: 72.5 };
    expect(fromLegacy({ ...raw, listing: 'Sale' }).priceRupees).toBe(7_250_000);
    expect(fromLegacy({ ...raw, listing: 'Rent', price: 25000 }).priceRupees).toBe(25000);
  });
});

describe('/api/v1 backend', () => {
  it('sends rupees, paging and every bedroom count from 5 up', () => {
    const query = toV1Query(filter, 3);
    expect(query).toMatchObject({ transactionType: 'SALE', locality: 'Porur', category: 'APARTMENT,PLOT', minPrice: 5_000_000, maxPrice: 15_000_000, sort: 'PRICE_ASC', page: 3, limit: 20 });
    expect(query['bedrooms']).toBe('2,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20');
  });
  it('reads a property and tolerates an unknown category', () => {
    const home = fromV1({
      id: '1', title: 'A', category: 'OTHER', transactionType: 'SALE', bedrooms: 2, price: { amount: 6_500_000 },
      location: { locality: 'Velachery' }, media: { coverImage: 'c.jpg', has360Tour: true },
    });
    expect(home).toMatchObject({ category: null, priceRupees: 6_500_000, images: ['c.jpg'], panorama: null, has360: true });
  });
});

describe('errors', () => {
  const kind = (status: number, error: unknown) => toApiError(new HttpErrorResponse({ status, error })).kind;
  it('understands both reply shapes', () => {
    expect(kind(401, { error: 'Wrong email or password' })).toBe('wrongPassword');
    expect(kind(401, { error: { code: 'INVALID_CREDENTIALS', message: 'Wrong email or password' } })).toBe('wrongPassword');
    expect(kind(401, { error: 'Please log in' })).toBe('signIn');
    expect(kind(403, { error: 'This property is unavailable because the business subscription has expired.' })).toBe('businessExpired');
    expect(kind(403, { error: { code: 'STAFF_ACCOUNT', message: 'Use the staff sign-in page on the website' } })).toBe('staffAccount');
    expect(kind(402, { error: 'You have used 3 free enquiries.' })).toBe('enquiryLimit');
    expect(kind(0, null)).toBe('offline');
  });
});

describe('property details that may be missing', () => {
  const raw = { _id: '1', title: 'Sample: Show Flat', area: 'Porur', price: 10 };
  it('labels a sample instead of using the title', () => {
    expect(fromLegacy({ ...raw, sample: true })).toMatchObject({ title: 'Show Flat', sample: true });
    expect(fromLegacy(raw)).toMatchObject({ title: 'Sample: Show Flat', sample: false });
  });
  it('fills in what the server leaves out', () => {
    expect(fromLegacy(raw)).toMatchObject({ bathrooms: 0, areaSqft: 0, possession: null, description: '' });
    expect(fromLegacy({ ...raw, bathrooms: 2, areaSqft: 900, possession: 'Ready to Move' })).toMatchObject({ bathrooms: 2, areaSqft: 900, possession: 'READY' });
  });
});
