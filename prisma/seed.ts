import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding RythuNest database...");

  const passwordHash = await bcrypt.hash("password123", 10);

  // 1. Categories
  const categoriesData = [
    { name: "Vegetables", slug: "vegetables", icon: "Carrot", description: "Farm-fresh seasonal vegetables" },
    { name: "Fruits", slug: "fruits", icon: "Apple", description: "Tree-ripened natural fruits" },
    { name: "Grains & Pulses", slug: "grains-pulses", icon: "Wheat", description: "Unpolished rice, millets, and dals" },
    { name: "Spices", slug: "spices", icon: "Flame", description: "Sun-dried whole spices and chillies" },
    { name: "Leafy Greens", slug: "leafy-greens", icon: "Leaf", description: "Morning-harvested leafy greens" },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoriesData) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categories[cat.slug] = created.id;
  }

  // 2. Users
  const admin = await prisma.user.upsert({
    where: { phone: "9000000001" },
    update: {},
    create: {
      name: "RythuNest Admin",
      email: "admin@rythunest.in",
      phone: "9000000001",
      passwordHash,
      role: "ADMIN",
      isPhoneVerified: true,
    },
  });

  const farmer1User = await prisma.user.upsert({
    where: { phone: "9000000002" },
    update: {},
    create: {
      name: "Rama Rao",
      email: "rama@rythunest.in",
      phone: "9000000002",
      passwordHash,
      role: "FARMER",
      isPhoneVerified: true,
      preferredLang: "te",
    },
  });

  const farmer1 = await prisma.farmerProfile.upsert({
    where: { userId: farmer1User.id },
    update: {},
    create: {
      userId: farmer1User.id,
      farmName: "Green Valley Natural Farm",
      farmAddress: "Plot 14, Amaravati Road, Tadikonda",
      village: "Tadikonda",
      district: "Guntur",
      state: "Andhra Pradesh",
      latitude: 16.3067,
      longitude: 80.4365,
      isVerified: true,
      bankAccountLast4: "4821",
      upiId: "ramarao@upi",
      bio: "Third-generation farmer growing chemical-free tomatoes, chillies, and leafy greens.",
      profilePhotoUrl: "https://images.unsplash.com/photo-1595273670150-bd0c3c392e46?w=400&q=80",
      completedOrders: 42,
      ratingAvg: 4.8,
      ratingCount: 18,
    },
  });

  const farmer2User = await prisma.user.upsert({
    where: { phone: "9000000003" },
    update: {},
    create: {
      name: "Lakshmi Devi",
      email: "lakshmi@rythunest.in",
      phone: "9000000003",
      passwordHash,
      role: "FARMER",
      isPhoneVerified: true,
      preferredLang: "te",
    },
  });

  const farmer2 = await prisma.farmerProfile.upsert({
    where: { userId: farmer2User.id },
    update: {},
    create: {
      userId: farmer2User.id,
      farmName: "Krishna Delta Orchards",
      farmAddress: "Survey 88, Kankipadu",
      village: "Kankipadu",
      district: "Krishna",
      state: "Andhra Pradesh",
      latitude: 16.433,
      longitude: 80.766,
      isVerified: true,
      bankAccountLast4: "9104",
      upiId: "lakshmi@upi",
      bio: "Specializing in Yelakki bananas, Banginapalli mangoes, and Sona Masoori paddy.",
      profilePhotoUrl: "https://images.unsplash.com/photo-1589923188900-85dae523342b?w=400&q=80",
      completedOrders: 29,
      ratingAvg: 4.9,
      ratingCount: 12,
    },
  });

  const customer = await prisma.user.upsert({
    where: { phone: "9000000004" },
    update: {},
    create: {
      name: "Ananya Sharma",
      email: "ananya@rythunest.in",
      phone: "9000000004",
      passwordHash,
      role: "CUSTOMER",
      isPhoneVerified: true,
    },
  });

  // Saved addresses for customer at ~5km, ~10km, and ~20km from Farmer 1 (16.3067, 80.4365)
  const existingAddresses = await prisma.customerAddress.count({ where: { userId: customer.id } });
  if (existingAddresses === 0) {
    await prisma.customerAddress.createMany({
      data: [
        {
          userId: customer.id,
          label: "Home (5 km)",
          addressLine: "12-4-56, Brodipet",
          villageOrCity: "Guntur",
          district: "Guntur",
          state: "Andhra Pradesh",
          pincode: "522002",
          latitude: 16.345,
          longitude: 80.4365,
          isDefault: true,
        },
        {
          userId: customer.id,
          label: "Office (10 km)",
          addressLine: "Tech Park, Mangalagiri",
          villageOrCity: "Mangalagiri",
          district: "Guntur",
          state: "Andhra Pradesh",
          pincode: "522503",
          latitude: 16.3966,
          longitude: 80.4365,
          isDefault: false,
        },
        {
          userId: customer.id,
          label: "Parents House (20 km)",
          addressLine: "45 Main Road, Tenali",
          villageOrCity: "Tenali",
          district: "Guntur",
          state: "Andhra Pradesh",
          pincode: "522201",
          latitude: 16.4865,
          longitude: 80.4365,
          isDefault: false,
        },
      ],
    });
  }

  const wholesale = await prisma.user.upsert({
    where: { phone: "9000000005" },
    update: {},
    create: {
      name: "FreshMart Hotels & Restaurants",
      email: "wholesale@rythunest.in",
      phone: "9000000005",
      passwordHash,
      role: "WHOLESALE",
      isPhoneVerified: true,
    },
  });

  const deliveryUser = await prisma.user.upsert({
    where: { phone: "9000000006" },
    update: {},
    create: {
      name: "Suresh Kumar",
      email: "suresh@rythunest.in",
      phone: "9000000006",
      passwordHash,
      role: "DELIVERY_PARTNER",
      isPhoneVerified: true,
    },
  });

  await prisma.deliveryPartnerProfile.upsert({
    where: { userId: deliveryUser.id },
    update: {},
    create: {
      userId: deliveryUser.id,
      vehicleType: "MINI_TRUCK",
      capacityKg: 500,
      isVerified: true,
      isAvailable: true,
      currentLat: 16.31,
      currentLng: 80.44,
      earningsTotal: 12450,
    },
  });

  // 3. Crop Listings
  const existingCrops = await prisma.cropListing.count();
  if (existingCrops === 0) {
    const tomatoes = await prisma.cropListing.create({
      data: {
        farmerId: farmer1.id,
        categoryId: categories["vegetables"],
        name: "Desi Red Tomatoes",
        variety: "Natu Tomato",
        description: "Vine-ripened, juicy desi tomatoes harvested early morning without artificial ripening.",
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=800&q=80",
        ]),
        qualityGrade: "Grade A",
        storageReq: "Cool & dry place",
        shelfLifeDays: 4,
        totalQuantityKg: 800,
        harvestDate: new Date(),
        retailEnabled: true,
        retailPrice: 25,
        retailUnit: "kg",
        wholesaleEnabled: true,
        wholesalePrice: 1500,
        wholesaleUnit: "quintal",
        minWholesaleQty: 1,
        maxWholesaleDistanceKm: 150,
        pickupAvailable: true,
        deliveryAvailable: true,
      },
    });

    await prisma.cropListing.create({
      data: {
        farmerId: farmer1.id,
        categoryId: categories["leafy-greens"],
        name: "Fresh Palak (Spinach)",
        variety: "Organic Green",
        description: "Tender, pesticide-free spinach bunches harvested at dawn.",
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=800&q=80",
        ]),
        qualityGrade: "Grade A",
        storageReq: "Refrigerate",
        shelfLifeDays: 2,
        totalQuantityKg: 150,
        harvestDate: new Date(),
        retailEnabled: true,
        retailPrice: 15,
        retailUnit: "bunch",
        wholesaleEnabled: false,
        pickupAvailable: true,
        deliveryAvailable: true,
      },
    });

    await prisma.cropListing.create({
      data: {
        farmerId: farmer1.id,
        categoryId: categories["spices"],
        name: "Guntur Sannam Red Chillies",
        variety: "S4 Sannam",
        description: "Sun-dried authentic Guntur red chillies with rich colour and natural heat.",
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=800&q=80",
        ]),
        qualityGrade: "Export Grade",
        storageReq: "Airtight dry container",
        shelfLifeDays: 180,
        totalQuantityKg: 1200,
        harvestDate: new Date(),
        retailEnabled: true,
        retailPrice: 240,
        retailUnit: "kg",
        wholesaleEnabled: true,
        wholesalePrice: 21000,
        wholesaleUnit: "quintal",
        minWholesaleQty: 1,
        maxWholesaleDistanceKm: 300,
        pickupAvailable: true,
        deliveryAvailable: true,
      },
    });

    await prisma.cropListing.create({
      data: {
        farmerId: farmer2.id,
        categoryId: categories["fruits"],
        name: "Yelakki Bananas",
        variety: "Chakkarakeli / Yelakki",
        description: "Naturally ripened sweet bananas directly from Krishna delta orchards.",
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=800&q=80",
        ]),
        qualityGrade: "Grade A",
        storageReq: "Room temperature",
        shelfLifeDays: 5,
        totalQuantityKg: 2000,
        harvestDate: new Date(),
        retailEnabled: true,
        retailPrice: 30,
        retailUnit: "dozen",
        wholesaleEnabled: true,
        wholesalePrice: 20000,
        wholesaleUnit: "tonne",
        minWholesaleQty: 1,
        maxWholesaleDistanceKm: 250,
        pickupAvailable: true,
        deliveryAvailable: true,
      },
    });

    await prisma.cropListing.create({
      data: {
        farmerId: farmer2.id,
        categoryId: categories["grains-pulses"],
        name: "Aged Sona Masoori Rice",
        variety: "BPT 5204",
        description: "12-month aged, single-polished Sona Masoori rice directly from the mill.",
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=800&q=80",
        ]),
        qualityGrade: "Premium",
        storageReq: "Dry cool place",
        shelfLifeDays: 365,
        totalQuantityKg: 5000,
        harvestDate: new Date(),
        retailEnabled: true,
        retailPrice: 58,
        retailUnit: "kg",
        wholesaleEnabled: true,
        wholesalePrice: 5200,
        wholesaleUnit: "quintal",
        minWholesaleQty: 2,
        maxWholesaleDistanceKm: 500,
        pickupAvailable: true,
        deliveryAvailable: true,
      },
    });

    // Pre-Harvest Listing
    const nextMonth = new Date();
    nextMonth.setDate(nextMonth.getDate() + 20);
    await prisma.cropListing.create({
      data: {
        farmerId: farmer2.id,
        categoryId: categories["fruits"],
        name: "Banginapalli Mangoes (Pre-Harvest)",
        variety: "GI Tagged Banginapalli",
        description: "Reserve early-season carbide-free Banginapalli mangoes before harvest.",
        imagesJson: JSON.stringify([
          "https://images.unsplash.com/photo-1553279768-865429fa0078?w=800&q=80",
        ]),
        qualityGrade: "Export Grade",
        storageReq: "Room temperature",
        shelfLifeDays: 7,
        totalQuantityKg: 1000,
        expectedHarvestDate: nextMonth,
        isPreHarvest: true,
        retailEnabled: true,
        retailPrice: 90,
        retailUnit: "kg",
        wholesaleEnabled: true,
        wholesalePrice: 7500,
        wholesaleUnit: "quintal",
        minWholesaleQty: 1,
        maxWholesaleDistanceKm: 300,
        pickupAvailable: true,
        deliveryAvailable: true,
      },
    });

    // Sample Group Buy
    const groupExpires = new Date();
    groupExpires.setDate(groupExpires.getDate() + 3);
    await prisma.groupBuy.create({
      data: {
        creatorId: customer.id,
        cropId: tomatoes.id,
        title: "Brodipet Apartment Fresh Tomato Bulk",
        locality: "Brodipet, Guntur",
        targetQtyKg: 50,
        currentQtyKg: 20,
        bulkPricePerKg: 18,
        expiresAt: groupExpires,
        status: "OPEN",
        members: {
          create: {
            userId: customer.id,
            quantityKg: 20,
          },
        },
      },
    });
  }

  console.log("RythuNest database seeded successfully!");
  console.log("Demo accounts (password: password123):");
  console.log("  Admin: admin@rythunest.in");
  console.log("  Farmer 1: rama@rythunest.in");
  console.log("  Farmer 2: lakshmi@rythunest.in");
  console.log("  Customer: ananya@rythunest.in");
  console.log("  Wholesale: wholesale@rythunest.in");
  console.log("  Delivery: suresh@rythunest.in");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
