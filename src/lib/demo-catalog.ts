import { calculateHaversineKm, MAX_RETAIL_DELIVERY_KM } from "./distance";

export interface CropItem {
  id: string;
  name: string;
  variety: string | null;
  description: string;
  images: string[];
  qualityGrade: string;
  shelfLifeDays: number;
  availableQuantityKg: number;
  isPreHarvest: boolean;
  expectedHarvestDate: string | null;
  retailEnabled: boolean;
  retailPrice: number | null;
  retailUnit: string;
  wholesaleEnabled: boolean;
  wholesalePrice: number | null;
  wholesaleUnit: string;
  minWholesaleQty: number;
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
  distanceKm: number;
  retailDeliveryEligible: boolean;
  wholesaleDeliveryEligible: boolean;
  category: { name: string; slug: string };
  farmer: {
    id: string;
    farmName: string;
    village: string;
    district: string;
    isVerified: boolean;
    ratingAvg: number;
    ratingCount: number;
    user: { name: string };
  };
}


const fixtures = [
  { name: "Tomatoes", variety: "Sample red tomatoes", category: "vegetables", categoryName: "Vegetables", retailPrice: 32, wholesalePrice: 2400, stock: 120, lat: 16.32, lng: 80.42 },
  { name: "Bananas", variety: "Sample bananas", category: "fruits", categoryName: "Fruits", retailPrice: 45, wholesalePrice: 3200, stock: 180, lat: 16.37, lng: 80.47 },
  { name: "Toor dal", variety: "Sample pigeon peas", category: "grains-pulses", categoryName: "Grains & Pulses", retailPrice: 115, wholesalePrice: 9200, stock: 250, lat: 16.40, lng: 80.42 },
  { name: "Spinach", variety: "Sample leafy greens", category: "leafy-greens", categoryName: "Leafy Greens", retailPrice: 25, wholesalePrice: 1800, stock: 60, lat: 16.33, lng: 80.43 },
];

export function getDemoCrops({ mode, category, search, preHarvestOnly, lat, lng }: {
  mode: "RETAIL" | "WHOLESALE";
  category: string;
  search: string;
  preHarvestOnly: boolean;
  lat: number;
  lng: number;
}): CropItem[] {
  if (preHarvestOnly) return [];
  const query = search.trim().toLowerCase();
  return fixtures.filter((item) =>
    (category === "all" || category === item.category) &&
    (!query || `${item.name} ${item.variety} ${item.categoryName}`.toLowerCase().includes(query))
  ).map((item) => {
    const distanceKm = calculateHaversineKm(lat, lng, item.lat, item.lng);
    return {
      id: `demo-${item.category}`,
      name: item.name,
      variety: item.variety,
      description: "Illustrative sample listing only; not available for real orders.",
      images: [],
      qualityGrade: "Sample grade",
      shelfLifeDays: 5,
      availableQuantityKg: item.stock,
      isPreHarvest: false,
      expectedHarvestDate: null,
      retailEnabled: true,
      retailPrice: item.retailPrice,
      retailUnit: "kg",
      wholesaleEnabled: true,
      wholesalePrice: item.wholesalePrice,
      wholesaleUnit: "quintal",
      minWholesaleQty: 1,
      pickupAvailable: true,
      deliveryAvailable: true,
      distanceKm,
      retailDeliveryEligible: distanceKm <= MAX_RETAIL_DELIVERY_KM,
      wholesaleDeliveryEligible: distanceKm <= 150,
      category: { name: item.categoryName, slug: item.category },
      farmer: {
        id: `sample-${item.category}`,
        farmName: "Sample Farm",
        village: "Illustrative locality",
        district: "Demo",
        isVerified: false,
        ratingAvg: 0,
        ratingCount: 0,
        user: { name: "Sample seller" },
      },
    };
  });
}
