// Fills a LOCAL database with made-up homes. Usage: MONGO_URL=mongodb://127.0.0.1:27017/realestate npm run seed
import { MongoClient, ObjectId } from 'mongodb';

const url = process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27017/realestate';
const host = new URL(url.replace(/^mongodb(\+srv)?:/, 'http:')).hostname;
if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) {
  console.error(`Refusing to run: ${host} is not this computer. This script deletes every listing and enquiry first.`);
  process.exit(1);
}

const pictures = process.env.PICTURES_URL ?? 'http://localhost:5100';
const places = ['Velachery', 'Porur', 'Tambaram', 'Gandhipuram, Coimbatore', 'KK Nagar, Madurai', 'Srirangam, Tiruchirappalli', 'Fairlands, Salem'];
const names = ['Lake View Residency', 'Palm Grove Villa', 'Metro Heights', 'Green Meadows', 'Temple City Homes', 'Sunrise Enclave', 'Marutham Gardens'];
const types = ['Flat', 'House/Villa', 'Flat', 'Plot', 'Flat', 'Commercial', 'House/Villa'];

const until = new Date();
until.setFullYear(until.getFullYear() + 1);
const owners = {
  active: { _id: new ObjectId(), email: 'business@example.test', role: 'admin', until, password: 'cannot-sign-in' },
  expired: { _id: new ObjectId(), email: 'expired@example.test', role: 'admin', until: new Date(0), password: 'cannot-sign-in' },
};

// 60 sale and 12 rental homes: more than the 50 that today's server can return.
const homes = Array.from({ length: 72 }, (_, i) => {
  const rent = i >= 60;
  const type = types[i % 7];
  const built = type === 'Flat' || type === 'House/Villa';
  const outside = `${pictures}/outside-${type === 'House/Villa' ? 2 : 1 + 2 * (i % 2)}.jpg`;
  return {
    title: i < 7 ? names[i] : `${names[i % 7]} ${Math.floor(i / 7) + 1}`,
    area: places[i % 7],
    bhk: built ? 1 + (i % 5) : 0,
    type,
    listing: rent ? 'Rent' : 'Sale',
    price: rent ? 9000 + (i - 60) * 2500 : 18 + ((i * 17) % 190),
    images: i % 6 === 3 ? [] : built ? [outside, `${pictures}/inside-1.jpg`, `${pictures}/inside-2.jpg`] : [outside],
    panorama: built && i % 2 === 0 ? `${pictures}/room-360.jpg` : '',
    bathrooms: built ? 1 + (i % 3) : 0,
    areaSqft: i % 4 === 3 ? 0 : 600 + i * 35,
    possession: built ? (i % 3 === 2 ? 'Under Construction' : 'Ready to Move') : '',
    description: i % 5 === 0 ? 'Close to schools and the bus stand.\nMade-up text for testing.' : '',
    status: 'approved',
    owner: owners.active._id,
  };
});
homes.push({ ...homes[2], title: 'Expired Business Flat', area: 'Ooty', owner: owners.expired._id });
homes.push({ ...homes[0], title: 'Sample: Show Flat', area: 'Yercaud', sample: true });
homes.push({ ...homes[0], title: 'Waiting For Approval', area: 'Ooty', status: 'pending' });

const client = await MongoClient.connect(url);
const db = client.db();
for (const name of ['properties', 'enquiries', 'users', 'shortlists', 'sessions', 'refreshtokens']) await db.collection(name).deleteMany({});
await db.collection('users').insertMany(Object.values(owners));
for (const home of homes) await db.collection('properties').insertOne({ ...home, createdAt: new Date() });
await client.close();
console.log(`Added ${homes.length} homes.`);
