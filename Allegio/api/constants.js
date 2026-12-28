// Shared with the client (Allegio/client imports this file), so keep it free of Node-only code.

export const DESTINATIONS = [
  { slug: "coxs-bazar", name: "Cox's Bazar", bangla: "কক্সবাজার", line: "Sunsets on a very long beach", image: "/images/coxs-bazar-3.jpg" },
  { slug: "rangamati", name: "Rangamati", bangla: "রাঙ্গামাটি", line: "The hanging bridge over Kaptai lake", image: "/images/rangamati-1.jpg" },
  { slug: "sundarbans", name: "Sundarbans", bangla: "সুন্দরবন", line: "By boat through the mangroves", image: "/images/sundarbans-1.jpg" },
  { slug: "sylhet", name: "Sylhet", bangla: "সিলেট", line: "A forest that stands in water", image: "/images/sylhet-1.jpg" },
  { slug: "kuakata", name: "Kuakata", bangla: "কুয়াকাটা", line: "Sunrise and sunset over the same sea", image: "/images/kuakata-1.jpg" },
  { slug: "sreemangal", name: "Sreemangal", bangla: "শ্রীমঙ্গল", line: "Tea gardens as far as you can see", image: "/images/sreemangal-2.jpg" },
  { slug: "saint-martin", name: "Saint Martin's Island", bangla: "সেন্ট মার্টিন", line: "Coconut palms and fishing boats", image: "/images/saint-martin-2.jpg" },
  { slug: "bandarban", name: "Bandarban", bangla: "বান্দরবান", line: "Slow roads into the hills", image: "/images/bandarban-2.jpg" },
  { slug: "dhaka", name: "Dhaka", bangla: "ঢাকা", line: "Red walls and old lanes", image: "/images/dhaka-1.jpg" },
  { slug: "chattogram", name: "Chattogram", bangla: "চট্টগ্রাম", line: "The port city by the hills" },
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
