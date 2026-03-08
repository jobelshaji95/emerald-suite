import { PrismaClient, RoomType } from "@prisma/client";

const prisma = new PrismaClient();

const UNSPLASH_BASE = "https://images.unsplash.com";

// ─── Property image sets ────────────────────────────────────────────────────

const propertyImages = {
  indiranagar: [
    `${UNSPLASH_BASE}/photo-1566073771259-6a8506099945?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1582719508461-905c673771fd?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1571003123894-1f0594d2b5d9?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1560347876-aeef00ee58a1?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1520250497591-112f2f40a3f4?w=1600&auto=format&fit=crop`,
  ],
  koramangala: [
    `${UNSPLASH_BASE}/photo-1618773928121-c32242e63f39?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1578683010236-d716f9a3f461?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1584132967334-10e028bd69f7?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1551882547-ff40c63fe5fa?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1445019980597-93fa8acb246c?w=1600&auto=format&fit=crop`,
  ],
  whitefield: [
    `${UNSPLASH_BASE}/photo-1564501049412-61c2a3083791?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1611892440504-42a792e24d32?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1590490360182-c33d57733427?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1596394516093-501ba68a0ba6?w=1600&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1631049307264-da0ec9d70304?w=1600&auto=format&fit=crop`,
  ],
};

// ─── Room image sets ────────────────────────────────────────────────────────

const roomImageSets: Record<RoomType, string[]> = {
  STANDARD: [
    `${UNSPLASH_BASE}/photo-1631049307264-da0ec9d70304?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1455587734955-081b22074882?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1540518614846-7eded433c457?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1512918728675-ed5a9ecdebfd?w=1200&auto=format&fit=crop`,
  ],
  DELUXE: [
    `${UNSPLASH_BASE}/photo-1578683010236-d716f9a3f461?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1590490360182-c33d57733427?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1560347876-aeef00ee58a1?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1614771637369-ed94441a651a?w=1200&auto=format&fit=crop`,
  ],
  SUITE: [
    `${UNSPLASH_BASE}/photo-1564501049412-61c2a3083791?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1611892440504-42a792e24d32?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1596394516093-501ba68a0ba6?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1618773928121-c32242e63f39?w=1200&auto=format&fit=crop`,
  ],
  PENTHOUSE: [
    `${UNSPLASH_BASE}/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1582719508461-905c673771fd?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1625244724120-1fd1d34d00f6?w=1200&auto=format&fit=crop`,
    `${UNSPLASH_BASE}/photo-1600596542815-ffad4c1539a9?w=1200&auto=format&fit=crop`,
  ],
};

// ─── Room definitions ────────────────────────────────────────────────────────

const roomDefinitions = [
  {
    type: "STANDARD" as RoomType,
    name: "Standard Room",
    description:
      "A thoughtfully designed room offering all the essentials for a comfortable stay. Featuring a plush queen bed, en-suite bathroom with rain shower, and a work desk with city views.",
    pricePerNight: 3500,
    maxGuests: 2,
    size: 320,
    amenities: ["Queen Bed", "Rain Shower", "Smart TV", "High-Speed Wi-Fi"],
  },
  {
    type: "DELUXE" as RoomType,
    name: "Deluxe Room",
    description:
      "An elevated experience with a spacious layout, premium furnishings, and a private balcony overlooking the cityscape. Includes a king bed and curated minibar.",
    pricePerNight: 5500,
    maxGuests: 2,
    size: 480,
    amenities: ["King Bed", "Private Balcony", "Bathtub & Shower", "Minibar"],
  },
  {
    type: "SUITE" as RoomType,
    name: "Executive Suite",
    description:
      "A luxurious suite with a separate living area, walk-in wardrobe, and panoramic city views. Perfect for extended stays or special occasions, with dedicated butler service.",
    pricePerNight: 9000,
    maxGuests: 3,
    size: 750,
    amenities: [
      "Separate Living Area",
      "Butler Service",
      "Soaking Tub",
      "Walk-in Wardrobe",
    ],
  },
  {
    type: "PENTHOUSE" as RoomType,
    name: "Penthouse Suite",
    description:
      "The pinnacle of luxury — a full-floor penthouse with wraparound terrace, private plunge pool, and panoramic views of Bangalore's skyline. Includes a private chef on request.",
    pricePerNight: 15000,
    maxGuests: 4,
    size: 1200,
    amenities: [
      "Private Terrace",
      "Plunge Pool",
      "Private Chef on Request",
      "Home Theatre",
    ],
  },
];

// ─── Properties ─────────────────────────────────────────────────────────────

const properties = [
  {
    name: "Emerald Suites Indiranagar",
    slug: "indiranagar",
    description:
      "Nestled in the heart of Indiranagar — Bangalore's most vibrant neighbourhood — Emerald Suites offers a sanctuary of calm amidst the city's energy. Steps from the finest dining, boutique shopping, and tree-lined boulevards, this intimate property blends colonial architecture with modern luxury.",
    address: "100 Feet Road, HAL 2nd Stage, Indiranagar, Bangalore — 560038",
    amenities: [
      "Valet Parking",
      "Rooftop Pool",
      "Spa & Wellness Centre",
      "All-Day Dining Restaurant",
      "Concierge Service",
      "Airport Transfer",
    ],
    images: propertyImages.indiranagar,
  },
  {
    name: "Emerald Suites Koramangala",
    slug: "koramangala",
    description:
      "At the pulse of Bangalore's startup ecosystem, Emerald Suites Koramangala is where business meets refined living. A curated boutique hotel designed for the discerning traveller — featuring gallery-style interiors, a rooftop lounge, and seamless connectivity to the city's commercial hubs.",
    address: "80 Feet Road, 4th Block, Koramangala, Bangalore — 560034",
    amenities: [
      "Business Centre",
      "Rooftop Lounge & Bar",
      "Fitness Centre",
      "In-Room Dining 24/7",
      "Complimentary Breakfast",
      "EV Charging",
    ],
    images: propertyImages.koramangala,
  },
  {
    name: "Emerald Suites Whitefield",
    slug: "whitefield",
    description:
      "A serene retreat in Bangalore's tech corridor, Emerald Suites Whitefield combines resort-style living with the convenience of proximity to ITPL and major IT parks. Surrounded by landscaped gardens and offering the city's most expansive penthouse terrace.",
    address: "ITPL Main Road, Whitefield, Bangalore — 560066",
    amenities: [
      "Landscaped Gardens",
      "Infinity Pool",
      "Yoga & Meditation Studio",
      "Farm-to-Table Restaurant",
      "Shuttle to ITPL",
      "Pet Friendly",
    ],
    images: propertyImages.whitefield,
  },
];

// ─── Seed ────────────────────────────────────────────────────────────────────

async function main() {
  console.log("🌱 Seeding Emerald Suites...");

  // Admin user
  const admin = await prisma.user.upsert({
    where: { email: "admin@emeraldsuites.in" },
    update: {},
    create: {
      email: "admin@emeraldsuites.in",
      name: "Febin Thomas",
      role: "ADMIN",
    },
  });
  console.log(`✓ Admin user: ${admin.email}`);

  // Properties + rooms
  for (const propertyData of properties) {
    const property = await prisma.property.upsert({
      where: { slug: propertyData.slug },
      update: {
        name: propertyData.name,
        description: propertyData.description,
        address: propertyData.address,
        amenities: propertyData.amenities,
        images: propertyData.images,
      },
      create: {
        name: propertyData.name,
        slug: propertyData.slug,
        description: propertyData.description,
        address: propertyData.address,
        amenities: propertyData.amenities,
        images: propertyData.images,
      },
    });
    console.log(`✓ Property: ${property.name}`);

    // Delete existing rooms for idempotency
    await prisma.room.deleteMany({ where: { propertyId: property.id } });

    // Create 4 rooms
    for (const roomDef of roomDefinitions) {
      const room = await prisma.room.create({
        data: {
          propertyId: property.id,
          name: roomDef.name,
          description: roomDef.description,
          type: roomDef.type,
          pricePerNight: roomDef.pricePerNight,
          maxGuests: roomDef.maxGuests,
          size: roomDef.size,
          amenities: roomDef.amenities,
          images: roomImageSets[roomDef.type],
          isActive: true,
        },
      });
      console.log(
        `  ✓ Room: ${room.name} @ ₹${room.pricePerNight.toLocaleString("en-IN")}/night`
      );
    }
  }

  console.log("\n✅ Seed complete — 3 properties, 12 rooms, 1 admin user.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
