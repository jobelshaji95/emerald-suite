import { prisma } from "@/lib/prisma";

export interface PropertyWithRooms {
  id: string;
  slug: string;
  name: string;
  city: string;
  description: string;
  address: string;
  tagline: string;
  heroImage: string;
  images: string[];
  amenities: string[];
  rooms: {
    pricePerNight: number;
    maxGuests: number;
    roomType: string;
  }[];
}

const UNSPLASH = "https://images.unsplash.com";

export const MOCK_PROPERTIES: PropertyWithRooms[] = [
  {
    id: "mock-indiranagar",
    slug: "indiranagar",
    name: "Emerald Suites Indiranagar",
    city: "Bangalore",
    description:
      "Nestled in the heart of Indiranagar — Bangalore's most vibrant neighbourhood — Emerald Suites offers a sanctuary of calm amidst the city's energy.",
    address: "100 Feet Road, HAL 2nd Stage, Indiranagar, Bangalore — 560038",
    tagline: "Urban chic in the heart of the city",
    heroImage: `${UNSPLASH}/photo-1566073771259-6a8506099945?w=1600&auto=format&fit=crop`,
    images: [
      `${UNSPLASH}/photo-1566073771259-6a8506099945?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1582719508461-905c673771fd?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1571003123894-1f0594d2b5d9?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1560347876-aeef00ee58a1?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1520250497591-112f2f40a3f4?w=1600&auto=format&fit=crop`,
    ],
    amenities: ["Valet Parking", "Rooftop Pool", "Spa & Wellness Centre", "All-Day Dining"],
    rooms: [
      { pricePerNight: 3500, maxGuests: 2, roomType: "STANDARD" },
      { pricePerNight: 5500, maxGuests: 2, roomType: "DELUXE" },
      { pricePerNight: 9000, maxGuests: 3, roomType: "SUITE" },
      { pricePerNight: 15000, maxGuests: 4, roomType: "PENTHOUSE" },
    ],
  },
  {
    id: "mock-koramangala",
    slug: "koramangala",
    name: "Emerald Suites Koramangala",
    city: "Bangalore",
    description:
      "At the pulse of Bangalore's startup ecosystem, Emerald Suites Koramangala is where business meets refined living.",
    address: "80 Feet Road, 4th Block, Koramangala, Bangalore — 560034",
    tagline: "Where business meets refined living",
    heroImage: `${UNSPLASH}/photo-1618773928121-c32242e63f39?w=1600&auto=format&fit=crop`,
    images: [
      `${UNSPLASH}/photo-1618773928121-c32242e63f39?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1578683010236-d716f9a3f461?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1584132967334-10e028bd69f7?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1551882547-ff40c63fe5fa?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1445019980597-93fa8acb246c?w=1600&auto=format&fit=crop`,
    ],
    amenities: ["Business Centre", "Rooftop Lounge & Bar", "Fitness Centre", "24/7 Dining"],
    rooms: [
      { pricePerNight: 3500, maxGuests: 2, roomType: "STANDARD" },
      { pricePerNight: 5500, maxGuests: 2, roomType: "DELUXE" },
      { pricePerNight: 9000, maxGuests: 3, roomType: "SUITE" },
      { pricePerNight: 15000, maxGuests: 4, roomType: "PENTHOUSE" },
    ],
  },
  {
    id: "mock-whitefield",
    slug: "whitefield",
    name: "Emerald Suites Whitefield",
    city: "Bangalore",
    description:
      "A serene retreat in Bangalore's tech corridor, combining resort-style living with the convenience of proximity to ITPL.",
    address: "ITPL Main Road, Whitefield, Bangalore — 560066",
    tagline: "A serene retreat in the tech corridor",
    heroImage: `${UNSPLASH}/photo-1564501049412-61c2a3083791?w=1600&auto=format&fit=crop`,
    images: [
      `${UNSPLASH}/photo-1564501049412-61c2a3083791?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1611892440504-42a792e24d32?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1590490360182-c33d57733427?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1596394516093-501ba68a0ba6?w=1600&auto=format&fit=crop`,
      `${UNSPLASH}/photo-1631049307264-da0ec9d70304?w=1600&auto=format&fit=crop`,
    ],
    amenities: ["Infinity Pool", "Landscaped Gardens", "Yoga Studio", "Farm-to-Table Restaurant"],
    rooms: [
      { pricePerNight: 3500, maxGuests: 2, roomType: "STANDARD" },
      { pricePerNight: 5500, maxGuests: 2, roomType: "DELUXE" },
      { pricePerNight: 9000, maxGuests: 3, roomType: "SUITE" },
      { pricePerNight: 15000, maxGuests: 4, roomType: "PENTHOUSE" },
    ],
  },
];

const TAGLINES: Record<string, string> = {
  indiranagar: "Urban chic in the heart of the city",
  koramangala: "Where business meets refined living",
  whitefield: "A serene retreat in the tech corridor",
};

export async function getHomepageProperties(): Promise<PropertyWithRooms[]> {
  try {
    const properties = await prisma.property.findMany({
      include: {
        rooms: {
          where: { isActive: true },
          select: {
            pricePerNight: true,
            maxGuests: true,
            type: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    if (!properties.length) return MOCK_PROPERTIES;

    return properties.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      city: p.city,
      description: p.description,
      address: p.address,
      tagline: TAGLINES[p.slug] ?? p.description.split(".")[0],
      heroImage: p.images[0] ?? "",
      images: p.images,
      amenities: p.amenities,
      rooms: p.rooms.map((r) => ({
        pricePerNight: r.pricePerNight,
        maxGuests: r.maxGuests,
        roomType: r.type,
      })),
    }));
  } catch {
    return MOCK_PROPERTIES;
  }
}
