import { PAKISTAN_VEHICLE_CATALOG, type CatalogVehicle, getCatalogVehicleBySlug } from '../data/pakistanVehicles';
import { BASE_STARTING_RATES, ALL_FLEET_VEHICLES, type UnifiedVehicle } from '../data/unifiedFleet';
import { resolveVehicleImage } from './vehicleImageProvider';

export interface ComparisonVehicle {
  id: string;
  slug: string;
  brand: string;
  brandSlug: string;
  model: string;
  variant: string;
  category: string;
  categoryLabel: string;
  seats: number;
  maxPassengers: number;
  transmission: string;
  fuelType: string;
  engine: string;
  fuelTankCapacity: string;
  batteryCapacity: string | null;
  bootCapacity: string;
  groundClearance: string;
  startingPricePkr: number;
  heroImage: string;
  suitableUse: string[];
  selfDrive: boolean;
  withDriver: boolean;
  tagline: string;
  detailUrl: string;
  bookingUrl: string;
}

export interface ComparisonSpecRow {
  label: string;
  valA: string;
  valB: string;
  winner: 'A' | 'B' | 'TIE' | 'NEUTRAL';
  winnerNote?: string;
}

export interface ComparisonPair {
  slug: string;
  segment: string;
  vehicleA: ComparisonVehicle;
  vehicleB: ComparisonVehicle;
  title: string;
  h1: string;
  metaDescription: string;
  directAnswer: string;
  specs: ComparisonSpecRow[];
  verdicts: {
    summaryA: string;
    summaryB: string;
    whoShouldPickA: string[];
    whoShouldPickB: string[];
    recommendedRoutesA: string[];
    recommendedRoutesB: string[];
  };
  faqs: Array<{ question: string; answer: string }>;
}

export interface AlternativeVehicle {
  vehicle: ComparisonVehicle;
  tier: 'rival' | 'budget' | 'upgrade' | 'offroad';
  tierBadge: string;
  deltaBadge: string;
  rationale: string;
  compareUrl: string;
}

// Convert any vehicle slug into an enriched ComparisonVehicle
export function getEnrichedVehicle(slug: string): ComparisonVehicle | null {
  const catalog = PAKISTAN_VEHICLE_CATALOG.find(v => v.slug === slug);
  const unified = ALL_FLEET_VEHICLES.find(v => v.slug === slug);

  if (!catalog && !unified) return null;

  const brand = catalog?.brand || unified?.brand || '';
  const brandSlug = catalog?.brandSlug || unified?.brandSlug || '';
  const model = catalog?.model || unified?.model || '';
  const variant = catalog?.variant || unified?.variant || 'Standard';
  const category = catalog?.category || unified?.category || 'sedan';
  const categoryLabel = unified?.categoryLabel || (category.toUpperCase());
  const seats = catalog?.seats || unified?.seats || 5;
  const maxPassengers = catalog?.maxPassengers || Math.max(1, seats - 1);
  const transmission = catalog?.transmission || unified?.transmission || 'Automatic';
  const fuelType = catalog?.fuelType || unified?.fuelType || 'Petrol';
  const engine = catalog?.engine || unified?.engineCc || 'Standard Powertrain';
  const fuelTankCapacity = catalog?.fuelTankCapacity || '50 Litres';
  const batteryCapacity = catalog?.batteryCapacity || unified?.batteryCapacity || null;
  const bootCapacity = catalog?.bootCapacity || `${unified?.luggage || 3} Standard Bags`;
  const groundClearance = catalog?.groundClearance || '165 mm';
  const startingPricePkr = BASE_STARTING_RATES[slug] || unified?.startingPricePkr || 12000;
  
  const heroImage = unified?.heroImage || catalog?.heroPhoto || resolveVehicleImage({ brand, model, slug, category }).imageUrl;
  const suitableUse = catalog?.suitableUse || unified?.suitableUse || ['City Travel', 'Airport Transfer'];
  const selfDrive = unified ? unified.selfDrive : !['bus', 'coaster'].includes(category);
  const withDriver = true;
  const tagline = catalog?.tagline || unified?.tagline || `${brand} ${model} rental in Lahore`;
  const detailUrl = `/vehicles/${brandSlug}/${slug}/`;
  const bookingUrl = `/booking/?vehicle=${slug}&brand=${encodeURIComponent(brand)}&model=${encodeURIComponent(model)}&category=${category}`;

  return {
    id: catalog?.id || slug,
    slug,
    brand,
    brandSlug,
    model,
    variant,
    category,
    categoryLabel,
    seats,
    maxPassengers,
    transmission,
    fuelType,
    engine,
    fuelTankCapacity,
    batteryCapacity,
    bootCapacity,
    groundClearance,
    startingPricePkr,
    heroImage,
    suitableUse,
    selfDrive,
    withDriver,
    tagline,
    detailUrl,
    bookingUrl
  };
}

// Generate the 14-point Comparison Spec Matrix
function generateSpecRows(a: ComparisonVehicle, b: ComparisonVehicle): ComparisonSpecRow[] {
  const parseNum = (str: string) => {
    const match = str.match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : null;
  };

  const rows: ComparisonSpecRow[] = [];

  // 1. Daily Rate
  const priceDiff = Math.abs(a.startingPricePkr - b.startingPricePkr);
  let priceWinner: 'A' | 'B' | 'TIE' = 'TIE';
  let priceNote = 'Identical base rental rate';
  if (a.startingPricePkr < b.startingPricePkr) {
    priceWinner = 'A';
    priceNote = `${a.model} saves PKR ${priceDiff.toLocaleString()} per day`;
  } else if (b.startingPricePkr < a.startingPricePkr) {
    priceWinner = 'B';
    priceNote = `${b.model} saves PKR ${priceDiff.toLocaleString()} per day`;
  }
  rows.push({
    label: 'Starting Daily Rate (PKR)',
    valA: `Rs. ${a.startingPricePkr.toLocaleString()} / day`,
    valB: `Rs. ${b.startingPricePkr.toLocaleString()} / day`,
    winner: priceWinner,
    winnerNote: priceNote
  });

  // 2. Seating Capacity
  let seatsWinner: 'A' | 'B' | 'TIE' = 'TIE';
  let seatsNote = 'Equal passenger seating';
  if (a.seats > b.seats) {
    seatsWinner = 'A';
    seatsNote = `${a.model} accommodates ${a.seats - b.seats} more passenger(s)`;
  } else if (b.seats > a.seats) {
    seatsWinner = 'B';
    seatsNote = `${b.model} accommodates ${b.seats - a.seats} more passenger(s)`;
  }
  rows.push({
    label: 'Total Passenger Seating',
    valA: `${a.seats} Passengers`,
    valB: `${b.seats} Passengers`,
    winner: seatsWinner,
    winnerNote: seatsNote
  });

  // 3. Recommended Comfortable Capacity (Excl Driver)
  rows.push({
    label: 'Recommended Passenger Count',
    valA: `${a.maxPassengers} Adults Comfortably`,
    valB: `${b.maxPassengers} Adults Comfortably`,
    winner: a.maxPassengers > b.maxPassengers ? 'A' : b.maxPassengers > a.maxPassengers ? 'B' : 'TIE',
    winnerNote: 'Allows optimal legroom on motorway & long tours'
  });

  // 4. Luggage Boot Space
  const bootNumA = parseNum(a.bootCapacity);
  const bootNumB = parseNum(b.bootCapacity);
  let luggageWinner: 'A' | 'B' | 'TIE' = 'TIE';
  let luggageNote = 'Comparable cargo space';
  if (bootNumA && bootNumB) {
    if (bootNumA > bootNumB) {
      luggageWinner = 'A';
      luggageNote = `${a.model} provides larger luggage volume`;
    } else if (bootNumB > bootNumA) {
      luggageWinner = 'B';
      luggageNote = `${b.model} provides larger luggage volume`;
    }
  }
  rows.push({
    label: 'Luggage / Boot Capacity',
    valA: a.bootCapacity,
    valB: b.bootCapacity,
    winner: luggageWinner,
    winnerNote: luggageNote
  });

  // 5. Ground Clearance (Crucial for Pakistan mountain routes & speed bumps)
  const clearA = parseNum(a.groundClearance);
  const clearB = parseNum(b.groundClearance);
  let clearWinner: 'A' | 'B' | 'TIE' = 'TIE';
  let clearNote = 'Equivalent road clearance';
  if (clearA && clearB) {
    if (clearA > clearB) {
      clearWinner = 'A';
      clearNote = `${a.model} offers +${(clearA - clearB)}mm clearance for rough terrain`;
    } else if (clearB > clearA) {
      clearWinner = 'B';
      clearNote = `${b.model} offers +${(clearB - clearA)}mm clearance for rough terrain`;
    }
  }
  rows.push({
    label: 'Ground Clearance',
    valA: a.groundClearance,
    valB: b.groundClearance,
    winner: clearWinner,
    winnerNote: clearNote
  });

  // 6. Powertrain & Engine
  rows.push({
    label: 'Engine / Powertrain',
    valA: a.engine,
    valB: b.engine,
    winner: 'NEUTRAL'
  });

  // 7. Fuel / Energy Type
  let fuelWinner: 'A' | 'B' | 'TIE' = 'NEUTRAL';
  let fuelNote = '';
  if (['Electric', 'Hybrid', 'PHEV'].includes(a.fuelType) && !['Electric', 'Hybrid', 'PHEV'].includes(b.fuelType)) {
    fuelWinner = 'A';
    fuelNote = `${a.fuelType} powertrain offers lower running cost and zero/low emissions`;
  } else if (['Electric', 'Hybrid', 'PHEV'].includes(b.fuelType) && !['Electric', 'Hybrid', 'PHEV'].includes(a.fuelType)) {
    fuelWinner = 'B';
    fuelNote = `${b.fuelType} powertrain offers lower running cost and zero/low emissions`;
  }
  rows.push({
    label: 'Fuel / Energy Type',
    valA: a.fuelType,
    valB: b.fuelType,
    winner: fuelWinner,
    winnerNote: fuelNote
  });

  // 8. Transmission
  rows.push({
    label: 'Transmission',
    valA: a.transmission,
    valB: b.transmission,
    winner: 'NEUTRAL'
  });

  // 9. Fuel Tank / Battery Range
  rows.push({
    label: a.batteryCapacity ? 'Battery / Fuel Capacity' : 'Fuel Tank Capacity',
    valA: a.batteryCapacity ? `${a.batteryCapacity} Battery` : a.fuelTankCapacity,
    valB: b.batteryCapacity ? `${b.batteryCapacity} Battery` : b.fuelTankCapacity,
    winner: 'NEUTRAL'
  });

  // 10. Self-Drive Availability
  let selfWinner: 'A' | 'B' | 'TIE' = 'TIE';
  if (a.selfDrive && !b.selfDrive) selfWinner = 'A';
  if (b.selfDrive && !a.selfDrive) selfWinner = 'B';
  rows.push({
    label: 'Self-Drive Availability',
    valA: a.selfDrive ? 'Available (Security Deposit & CNIC/Passport)' : 'Chauffeur Driven Only',
    valB: b.selfDrive ? 'Available (Security Deposit & CNIC/Passport)' : 'Chauffeur Driven Only',
    winner: selfWinner,
    winnerNote: 'Subject to driver verification & document compliance'
  });

  // 11. Chauffeur Option
  rows.push({
    label: 'With Professional Driver',
    valA: 'Available (12-hour duty cycle with verified driver)',
    valB: 'Available (12-hour duty cycle with verified driver)',
    winner: 'TIE',
    winnerNote: 'Includes route expertise, fuel log & punctuality guarantee'
  });

  // 12. Best Suited Travel Use
  rows.push({
    label: 'Optimal Rental Use Cases',
    valA: a.suitableUse.join(', '),
    valB: b.suitableUse.join(', '),
    winner: 'NEUTRAL'
  });

  return rows;
}

// Generate algorithmic comparison between any two vehicles
export function createVehicleComparison(slugA: string, slugB: string, segmentOverride?: string): ComparisonPair | null {
  const vA = getEnrichedVehicle(slugA);
  const vB = getEnrichedVehicle(slugB);

  if (!vA || !vB) return null;

  const comparisonSlug = `${slugA}-vs-${slugB}`;
  const segment = segmentOverride || (vA.category === vB.category ? vA.categoryLabel : `${vA.brand} vs ${vB.brand}`);
  const title = `${vA.brand} ${vA.model} vs ${vB.brand} ${vB.model} Rental Comparison Lahore | 4WHEELS`;
  const h1 = `${vA.brand} ${vA.model} vs ${vB.brand} ${vB.model} Comparison`;

  const priceDiff = Math.abs(vA.startingPricePkr - vB.startingPricePkr);
  const cheaper = vA.startingPricePkr < vB.startingPricePkr ? vA : vB;
  const pricier = vA.startingPricePkr < vB.startingPricePkr ? vB : vA;

  const directAnswer = `Comparing the ${vA.brand} ${vA.model} and ${vB.brand} ${vB.model} for car rental in Lahore: ${cheaper.brand} ${cheaper.model} starts at Rs. ${cheaper.startingPricePkr.toLocaleString()}/day, saving Rs. ${priceDiff.toLocaleString()}/day compared to the ${pricier.brand} ${pricier.model} (Rs. ${pricier.startingPricePkr.toLocaleString()}/day). ${
    vA.seats !== vB.seats 
      ? `For passenger capacity, the ${vA.seats > vB.seats ? vA.model : vB.model} accommodates ${Math.max(vA.seats, vB.seats)} passengers versus ${Math.min(vA.seats, vB.seats)} in the other.`
      : `Both models seat ${vA.seats} passengers comfortably.`
  } Both vehicles are available with verified chauffeurs or self-drive with 4WHEELS Rent a Car.`;

  const metaDescription = `Side-by-side comparison of ${vA.brand} ${vA.model} vs ${vB.brand} ${vB.model} for rent in Lahore. Compare rental rates, passenger seats, luggage boot space, fuel economy, and motorway performance.`;

  const specs = generateSpecRows(vA, vB);

  // Derive Who Should Pick Which
  const whoA: string[] = [];
  const whoB: string[] = [];

  if (vA.startingPricePkr < vB.startingPricePkr) {
    whoA.push(`Budget-conscious renters looking to save PKR ${priceDiff.toLocaleString()} per day`);
    whoB.push(`Clients seeking higher prestige or added vehicle power`);
  } else if (vB.startingPricePkr < vA.startingPricePkr) {
    whoB.push(`Budget-conscious renters looking to save PKR ${priceDiff.toLocaleString()} per day`);
    whoA.push(`Clients seeking higher prestige or added vehicle power`);
  }

  if (vA.seats > vB.seats) {
    whoA.push(`Families or groups requiring ${vA.seats} seats`);
  } else if (vB.seats > vA.seats) {
    whoB.push(`Families or groups requiring ${vB.seats} seats`);
  }

  if (vA.category === 'suv' && vB.category === 'sedan') {
    whoA.push('Trips heading to Murree, Swat, Naran or roads requiring high ground clearance');
    whoB.push('City commutes, executive corporate meetings, or smooth M-2 motorway journeys');
  } else if (vB.category === 'suv' && vA.category === 'sedan') {
    whoB.push('Trips heading to Murree, Swat, Naran or roads requiring high ground clearance');
    whoA.push('City commutes, executive corporate meetings, or smooth M-2 motorway journeys');
  }

  if (['Electric', 'Hybrid'].includes(vA.fuelType)) {
    whoA.push('Eco-conscious travelers seeking lower fuel consumption or zero emissions');
  }
  if (['Electric', 'Hybrid'].includes(vB.fuelType)) {
    whoB.push('Eco-conscious travelers seeking lower fuel consumption or zero emissions');
  }

  if (whoA.length === 0) whoA.push(`Travelers prioritizing ${vA.brand}'s signature driving comfort and styling`);
  if (whoB.length === 0) whoB.push(`Travelers prioritizing ${vB.brand}'s ride refinement and reliability`);

  // Recommended Routes
  const routesA = [
    'Lahore City & Airport Transfers (Allama Iqbal International)',
    'Lahore to Islamabad Motorway (M-2)',
    vA.category === 'suv' ? 'Lahore to Murree & Galyat Mountain Highway' : 'Lahore to Faisalabad / Gujranwala Corporate Corridor'
  ];

  const routesB = [
    'Lahore City & Airport Transfers (Allama Iqbal International)',
    'Lahore to Islamabad Motorway (M-2)',
    vB.category === 'suv' ? 'Lahore to Murree & Galyat Mountain Highway' : 'Lahore to Multan / Sialkot Intercity Commute'
  ];

  // FAQs
  const faqs = [
    {
      question: `Which is more economical to rent: ${vA.brand} ${vA.model} or ${vB.brand} ${vB.model}?`,
      answer: `The ${cheaper.brand} ${cheaper.model} is more economical, with daily rental starting at Rs. ${cheaper.startingPricePkr.toLocaleString()} compared to Rs. ${pricier.startingPricePkr.toLocaleString()} for the ${pricier.brand} ${pricier.model}, delivering daily savings of PKR ${priceDiff.toLocaleString()}.`
    },
    {
      question: `Which vehicle has better luggage boot space for airport pickup in Lahore?`,
      answer: `The ${vA.model} features ${vA.bootCapacity} boot capacity, while the ${vB.model} offers ${vB.bootCapacity}. For 3 or more large international suitcases, our rental advisors recommend comparing exact trunk dimensions or opting for a chauffeur-driven crossover.`
    },
    {
      question: `Can I rent either vehicle for outstation travel from Lahore to Islamabad or Murree?`,
      answer: `Yes, both the ${vA.brand} ${vA.model} and ${vB.brand} ${vB.model} are fully equipped for outstation travel from Lahore. For northern routes like Murree, Patriata, or Swat, vehicles with higher ground clearance offer enhanced peace of mind over hilly terrain.`
    },
    {
      question: `Are both ${vA.model} and ${vB.model} available for self-drive?`,
      answer: `Self-drive availability depends on security verification, CNIC/NICOP submission, and refundable security deposit. Both vehicles can also be booked with an experienced 4WHEELS chauffeur who handles traffic, parking, and toll administration.`
    }
  ];

  return {
    slug: comparisonSlug,
    segment,
    vehicleA: vA,
    vehicleB: vB,
    title,
    h1,
    metaDescription,
    directAnswer,
    specs,
    verdicts: {
      summaryA: `${vA.brand} ${vA.model} delivers dependable ${vA.fuelType.toLowerCase()} performance with ${vA.seats} seats and ${vA.bootCapacity} boot space.`,
      summaryB: `${vB.brand} ${vB.model} delivers premium ${vB.fuelType.toLowerCase()} performance with ${vB.seats} seats and ${vB.bootCapacity} boot space.`,
      whoShouldPickA: whoA,
      whoShouldPickB: whoB,
      recommendedRoutesA: routesA,
      recommendedRoutesB: routesB
    },
    faqs
  };
}

// 20 High-Intent Curated Comparison Matchups
export const CURATED_COMPARISONS: Array<{ slugA: string; slugB: string; segment: string }> = [
  // Executive & Compact Sedans
  { slugA: 'toyota-corolla', slugB: 'honda-civic', segment: 'Executive Sedan Rivalry' },
  { slugA: 'toyota-corolla', slugB: 'toyota-yaris', segment: 'Full vs Compact Sedan' },
  { slugA: 'toyota-yaris', slugB: 'honda-city', segment: 'Compact Executive Sedan' },
  { slugA: 'changan-alsvin', slugB: 'toyota-yaris', segment: 'Budget Value Sedan' },
  { slugA: 'toyota-corolla', slugB: 'hyundai-elantra', segment: 'Comfort & Business Sedan' },

  // Crossovers & SUVs
  { slugA: 'kia-sportage', slugB: 'hyundai-tucson', segment: 'Korean Crossover Showdown' },
  { slugA: 'haval-h6', slugB: 'kia-sportage', segment: 'Tech SUV vs Classic Crossover' },
  { slugA: 'haval-h6', slugB: 'changan-oshan-x7', segment: '5-Seat Tech vs 7-Seat Family SUV' },
  { slugA: 'toyota-fortuner', slugB: 'kia-sportage', segment: 'Heavy Duty 4x4 vs 5-Seat Crossover' },
  { slugA: 'toyota-fortuner', slugB: 'toyota-prado', segment: 'Rugged 7-Seater vs Luxury Land Cruiser' },
  { slugA: 'toyota-prado', slugB: 'toyota-lc300', segment: 'VIP Protocol & Diplomatic 4x4' },
  { slugA: 'toyota-fortuner', slugB: 'mitsubishi-pajero', segment: 'Legendary 4x4 Mountain Heritage' },
  { slugA: 'toyota-fortuner', slugB: 'changan-oshan-x7', segment: '7-Seater Family Travel Alternatives' },

  // Electric & Hybrids
  { slugA: 'byd-seal', slugB: 'deepal-s07', segment: 'Next-Gen EV Showdown' },
  { slugA: 'byd-atto-3', slugB: 'kia-sportage', segment: '100% Electric SUV vs Petrol Crossover' },
  { slugA: 'haval-h6', slugB: 'hyundai-santa-fe', segment: 'Modern Hybrid SUV Alternatives' },

  // Compact City Hatchbacks
  { slugA: 'suzuki-alto', slugB: 'suzuki-swift', segment: 'Economy City Runabout' },

  // VIP Group Transport & Vans
  { slugA: 'kia-carnival', slugB: 'toyota-hiace', segment: 'VIP Limousine MPV vs Passenger Van' },
  { slugA: 'toyota-hiace', slugB: 'toyota-coaster', segment: '14-Seat Van vs 22-Seat Coaster Coach' },
  { slugA: 'toyota-revo', slugB: 'toyota-fortuner', segment: '4x4 Double Cabin Pickup vs SUV' }
];

// Returns all curated comparison pairs
export function getAllCuratedComparisons(): ComparisonPair[] {
  const comparisons: ComparisonPair[] = [];
  for (const item of CURATED_COMPARISONS) {
    const comp = createVehicleComparison(item.slugA, item.slugB, item.segment);
    if (comp) {
      comparisons.push(comp);
    }
  }
  return comparisons;
}

// Multi-Criteria Alternative Analysis Algorithm for any vehicle
export function getVehicleAlternatives(vehicleSlug: string): AlternativeVehicle[] {
  const target = getEnrichedVehicle(vehicleSlug);
  if (!target) return [];

  const parseNum = (str: string) => {
    const match = str.match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : null;
  };

  const targetClearance = parseNum(target.groundClearance) || 165;
  const targetPrice = target.startingPricePkr;
  const targetSeats = target.seats;

  const candidates: Array<{
    vehicle: ComparisonVehicle;
    simScore: number;
    priceDelta: number;
    seatDelta: number;
    clearanceDelta: number;
  }> = [];

  for (const v of ALL_FLEET_VEHICLES) {
    if (v.slug === target.slug) continue;
    const candidate = getEnrichedVehicle(v.slug);
    if (!candidate) continue;

    // Do not compare heavy buses with sedans
    if (['bus', 'coaster'].includes(candidate.category) && !['bus', 'coaster'].includes(target.category)) {
      continue;
    }
    if (!['bus', 'coaster'].includes(candidate.category) && ['bus', 'coaster'].includes(target.category)) {
      continue;
    }

    const priceDelta = candidate.startingPricePkr - targetPrice;
    const seatDelta = candidate.seats - targetSeats;
    const candClearance = parseNum(candidate.groundClearance) || 165;
    const clearanceDelta = candClearance - targetClearance;

    // Category similarity
    let catScore = 0;
    if (candidate.category === target.category) catScore = 40;
    else if (
      (['suv', 'crossover'].includes(target.category) && ['suv', 'crossover'].includes(candidate.category)) ||
      (['sedan', 'hatchback'].includes(target.category) && ['sedan', 'hatchback'].includes(candidate.category))
    ) {
      catScore = 25;
    } else {
      catScore = 10;
    }

    // Seat similarity
    const seatScore = Math.max(0, 30 - Math.abs(seatDelta) * 10);

    // Price similarity
    const priceRatio = Math.abs(priceDelta) / targetPrice;
    const priceScore = Math.max(0, 30 - priceRatio * 30);

    const simScore = catScore + seatScore + priceScore;

    candidates.push({
      vehicle: candidate,
      simScore,
      priceDelta,
      seatDelta,
      clearanceDelta
    });
  }

  // Sort by similarity
  candidates.sort((a, b) => b.simScore - a.simScore);

  const alternatives: AlternativeVehicle[] = [];
  const pickedSlugs = new Set<string>();

  // 1. Direct Segment Rival (Highest overall similarity)
  const rivalCandidate = candidates.find(c => Math.abs(c.priceDelta) <= targetPrice * 0.4 && !pickedSlugs.has(c.vehicle.slug));
  if (rivalCandidate) {
    pickedSlugs.add(rivalCandidate.vehicle.slug);
    alternatives.push({
      vehicle: rivalCandidate.vehicle,
      tier: 'rival',
      tierBadge: 'Direct Segment Rival',
      deltaBadge: rivalCandidate.priceDelta === 0 
        ? 'Identical Rate' 
        : rivalCandidate.priceDelta < 0 
          ? `Save PKR ${Math.abs(rivalCandidate.priceDelta).toLocaleString()}/day` 
          : `+PKR ${rivalCandidate.priceDelta.toLocaleString()}/day`,
      rationale: `Closest direct competitor in size, seating capacity (${rivalCandidate.vehicle.seats} seats), and rental purpose in Lahore.`,
      compareUrl: `/compare/${target.slug}-vs-${rivalCandidate.vehicle.slug}/`
    });
  }

  // 2. Budget Alternative (Significantly lower daily rate with good utility)
  const budgetCandidate = candidates.find(c => c.priceDelta < -1000 && !pickedSlugs.has(c.vehicle.slug));
  if (budgetCandidate) {
    pickedSlugs.add(budgetCandidate.vehicle.slug);
    alternatives.push({
      vehicle: budgetCandidate.vehicle,
      tier: 'budget',
      tierBadge: 'Value / Budget Choice',
      deltaBadge: `Save PKR ${Math.abs(budgetCandidate.priceDelta).toLocaleString()}/day`,
      rationale: `Economical alternative providing reliable performance with daily cost savings of Rs. ${Math.abs(budgetCandidate.priceDelta).toLocaleString()}.`,
      compareUrl: `/compare/${target.slug}-vs-${budgetCandidate.vehicle.slug}/`
    });
  }

  // 3. Upgrade / Capability Alternative (Higher seats or higher luxury tier)
  const upgradeCandidate = candidates.find(c => 
    (c.seatDelta > 0 || c.clearanceDelta > 20 || c.priceDelta > 2000) && 
    !pickedSlugs.has(c.vehicle.slug)
  );
  if (upgradeCandidate) {
    pickedSlugs.add(upgradeCandidate.vehicle.slug);
    const badge = upgradeCandidate.seatDelta > 0 
      ? `+${upgradeCandidate.seatDelta} Extra Seats (${upgradeCandidate.vehicle.seats} Total)`
      : upgradeCandidate.clearanceDelta > 20 
        ? `+${upgradeCandidate.clearanceDelta}mm Clearance` 
        : `Executive Luxury Tier`;
    alternatives.push({
      vehicle: upgradeCandidate.vehicle,
      tier: 'upgrade',
      tierBadge: 'Upgrade / Higher Capacity',
      deltaBadge: badge,
      rationale: `Step-up option offering enhanced cabin volume, additional seating, or superior road clearance for outstation and northern tours.`,
      compareUrl: `/compare/${target.slug}-vs-${upgradeCandidate.vehicle.slug}/`
    });
  }

  // If less than 3, fill with next best similarity candidate
  if (alternatives.length < 3) {
    const filler = candidates.find(c => !pickedSlugs.has(c.vehicle.slug));
    if (filler) {
      pickedSlugs.add(filler.vehicle.slug);
      alternatives.push({
        vehicle: filler.vehicle,
        tier: 'offroad',
        tierBadge: 'Alternative Choice',
        deltaBadge: filler.priceDelta < 0 ? `Save PKR ${Math.abs(filler.priceDelta).toLocaleString()}/day` : `+PKR ${filler.priceDelta.toLocaleString()}/day`,
        rationale: `Balanced alternative option suited for similar trip profiles and motorway cruising.`,
        compareUrl: `/compare/${target.slug}-vs-${filler.vehicle.slug}/`
      });
    }
  }

  return alternatives;
}
