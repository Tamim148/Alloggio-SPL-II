// Shared with the client (Allegio/client imports this file), so keep it free of Node-only code.

export const DESTINATIONS = [
  { slug: "coxs-bazar", name: "Cox's Bazar", image: "/images/coxs-bazar-1.jpg" },
  { slug: "saint-martin", name: "Saint Martin's Island", image: "/images/saint-martin-2.jpg" },
  { slug: "sylhet", name: "Sylhet", image: "/images/sylhet-2.jpg" },
  { slug: "sreemangal", name: "Sreemangal", image: "/images/sreemangal-2.jpg" },
  { slug: "bandarban", name: "Bandarban", image: "/images/bandarban-2.jpg" },
  { slug: "rangamati", name: "Rangamati", image: "/images/rangamati-1.jpg" },
  { slug: "sundarbans", name: "Sundarbans", image: "/images/sundarbans-1.jpg" },
  { slug: "kuakata", name: "Kuakata", image: "/images/kuakata-1.jpg" },
  { slug: "dhaka", name: "Dhaka", image: "/images/dhaka-1.jpg" },
  { slug: "chattogram", name: "Chattogram" },
];

export const TYPES = [
  { slug: "hotel", name: "Hotel", plural: "Hotels" },
  { slug: "resort", name: "Resort", plural: "Resorts" },
  { slug: "apartment", name: "Apartment", plural: "Apartments" },
  { slug: "villa", name: "Villa", plural: "Villas" },
  { slug: "cottage", name: "Cottage", plural: "Cottages" },
];

export const AMENITIES = [
  { slug: "wifi", name: "Free Wi-Fi" },
  { slug: "ac", name: "Air conditioning" },
  { slug: "breakfast", name: "Breakfast included" },
  { slug: "parking", name: "Parking" },
  { slug: "pool", name: "Swimming pool" },
  { slug: "restaurant", name: "Restaurant" },
  { slug: "family", name: "Family rooms" },
  { slug: "generator", name: "Backup power" },
  { slug: "prayer", name: "Prayer room" },
  { slug: "accessible", name: "Step-free access" },
];

export const SORTS = [
  { slug: "recommended", name: "Recommended" },
  { slug: "price", name: "Price: low to high" },
  { slug: "price-desc", name: "Price: high to low" },
  { slug: "rating", name: "Guest rating" },
  { slug: "distance", name: "Distance from centre" },
];

export const LIMITS = {
  maxNights: 30,
  maxDaysAhead: 365,
  maxRoomsPerBooking: 8,
  maxGuests: 30,
  maxPhotos: 10,
};

export const slugs = (list) => list.map((item) => item.slug);
export const nameOf = (list, slug) => list.find((item) => item.slug === slug)?.name ?? slug;
