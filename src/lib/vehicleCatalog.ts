export interface VehicleMakeEntry {
  make: string;
  models: string[];
}

export const BUILTIN_VEHICLE_CATALOG: VehicleMakeEntry[] = [
  {
    make: 'Toyota',
    models: [
      'Corolla', 'Camry', 'Yaris', 'RAV4', 'Land Cruiser', 'Prado',
      'Hilux', 'Fortuner', 'Avalon', 'Highlander', 'Crown', 'C-HR', 'Innova',
    ],
  },
  {
    make: 'Dodge',
    models: ['Charger', 'Challenger', 'Durango', 'Journey', 'Ram 1500', 'Hornet'],
  },
  {
    make: 'Kia',
    models: [
      'Optima', 'K5', 'Forte', 'Cerato', 'Rio', 'Sportage', 'Sorento',
      'Telluride', 'Carnival', 'Picanto', 'Seltos', 'Sonet', 'Stinger',
    ],
  },
  {
    make: 'Hyundai',
    models: [
      'Elantra', 'Sonata', 'Accent', 'Azera', 'Tucson', 'Santa Fe',
      'Palisade', 'Creta', 'Kona', 'Venue', 'Veloster', 'Staria',
    ],
  },
  {
    make: 'Nissan',
    models: [
      'Sunny', 'Sentra', 'Altima', 'Maxima', 'Patrol', 'X-Trail',
      'Pathfinder', 'Kicks', 'Rogue', 'Navara', 'Armada', 'Juke',
    ],
  },
  {
    make: 'Mitsubishi',
    models: [
      'Lancer', 'Attrage', 'Mirage', 'ASX', 'Outlander', 'Pajero',
      'Montero Sport', 'Eclipse Cross', 'L200', 'Xpander',
    ],
  },
  {
    make: 'Honda',
    models: ['Civic', 'Accord', 'City', 'CR-V', 'HR-V', 'Pilot', 'Odyssey'],
  },
  {
    make: 'BMW',
    models: [
      '3 Series', '5 Series', '7 Series', 'X1', 'X3', 'X5', 'X6', 'X7',
      '4 Series', 'M3', 'M5',
    ],
  },
  {
    make: 'Mercedes-Benz',
    models: [
      'C-Class', 'E-Class', 'S-Class', 'A-Class', 'CLA', 'GLA', 'GLC',
      'GLE', 'GLS', 'G-Class', 'V-Class',
    ],
  },
  {
    make: 'Chevrolet',
    models: [
      'Malibu', 'Cruze', 'Impala', 'Camaro', 'Tahoe', 'Suburban',
      'Traverse', 'Blazer', 'Equinox', 'Captiva', 'Silverado',
    ],
  },
  {
    make: 'Ford',
    models: [
      'Fusion', 'Taurus', 'Focus', 'Mustang', 'Explorer', 'Expedition',
      'Edge', 'Escape', 'Bronco', 'F-150', 'Ranger',
    ],
  },
  {
    make: 'Volkswagen',
    models: ['Golf', 'Jetta', 'Passat', 'Arteon', 'Tiguan', 'Touareg', 'Teramont', 'Polo'],
  },
  {
    make: 'GAC',
    models: ['GA4', 'GA6', 'GS3', 'GS4', 'GS5', 'GS8', 'Empow', 'Emkoo', 'M8'],
  },
  {
    make: 'Jetour',
    models: ['X70', 'X70 Plus', 'X90', 'X90 Plus', 'Dashing', 'T2'],
  },
  {
    make: 'Haval',
    models: ['Jolion', 'H6', 'H9', 'Dargo', 'H2'],
  },
  {
    make: 'Chery',
    models: ['Arrizo 5', 'Arrizo 6', 'Arrizo 8', 'Tiggo 2', 'Tiggo 4', 'Tiggo 7', 'Tiggo 8'],
  },
  {
    make: 'Geely',
    models: ['Emgrand', 'Coolray', 'Azkarra', 'Tugella', 'Monjaro', 'Okavango'],
  },
  {
    make: 'MG',
    models: ['MG5', 'MG6', 'MG GT', 'MG ZS', 'MG HS', 'MG RX5', 'MG RX8'],
  },
  {
    make: 'BYD',
    models: ['F3', 'Qin Plus', 'Han', 'Seal', 'Atto 3', 'Song Plus', 'Tang'],
  },
  {
    make: 'Changan',
    models: ['Alsvin', 'Eado', 'UNI-V', 'CS35 Plus', 'CS55 Plus', 'CS75 Plus', 'CS95', 'UNI-T', 'UNI-K'],
  },
  {
    make: 'Great Wall',
    models: ['Poer', 'Wingle 5', 'Wingle 7', 'Cannon', 'Tank 300', 'Tank 500'],
  },
  {
    make: 'JAC',
    models: ['J7', 'JS2', 'JS3', 'JS4', 'JS6', 'T6', 'T8'],
  },
  {
    make: 'Isuzu',
    models: ['D-Max', 'MU-X'],
  },
  {
    make: 'Renault',
    models: ['Logan', 'Symbol', 'Megane', 'Duster', 'Koleos', 'Captur', 'Talisman'],
  },
  {
    make: 'Peugeot',
    models: ['208', '301', '308', '508', '2008', '3008', '5008', 'Partner'],
  },
  {
    make: 'Suzuki',
    models: ['Swift', 'Dzire', 'Ciaz', 'Baleno', 'Vitara', 'Jimny', 'Ertiga'],
  },
  {
    make: 'Mazda',
    models: ['Mazda2', 'Mazda3', 'Mazda6', 'CX-3', 'CX-5', 'CX-9', 'CX-30', 'CX-90'],
  },
  {
    make: 'Subaru',
    models: ['Impreza', 'Legacy', 'Crosstrek', 'Forester', 'Outback', 'WRX'],
  },
  {
    make: 'Audi',
    models: ['A3', 'A4', 'A6', 'A8', 'Q3', 'Q5', 'Q7', 'Q8', 'e-tron'],
  },
  {
    make: 'Lexus',
    models: ['IS', 'ES', 'GS', 'LS', 'NX', 'RX', 'GX', 'LX'],
  },
  {
    make: 'Porsche',
    models: ['Cayenne', 'Macan', 'Panamera', '911', 'Taycan'],
  },
  {
    make: 'Land Rover',
    models: ['Range Rover', 'Range Rover Sport', 'Velar', 'Evoque', 'Defender', 'Discovery'],
  },
  {
    make: 'Jeep',
    models: ['Wrangler', 'Grand Cherokee', 'Cherokee', 'Compass', 'Renegade', 'Gladiator'],
  },
  {
    make: 'GMC',
    models: ['Yukon', 'Terrain', 'Acadia', 'Sierra'],
  },
  {
    make: 'Cadillac',
    models: ['CT4', 'CT5', 'XT4', 'XT5', 'XT6', 'Escalade'],
  },
  {
    make: 'Infiniti',
    models: ['Q50', 'Q60', 'QX50', 'QX55', 'QX60', 'QX80'],
  },
];

export function mergeVehicleCatalog(
  customCatalog?: Record<string, string[]>
): VehicleMakeEntry[] {
  const map = new Map<string, { make: string; models: Set<string> }>();

  const ensureEntry = (rawMake: string) => {
    const clean = rawMake.trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    if (!map.has(key)) {
      map.set(key, { make: clean, models: new Set<string>() });
    }
    return map.get(key)!;
  };

  for (const item of BUILTIN_VEHICLE_CATALOG) {
    const entry = ensureEntry(item.make);
    if (!entry) continue;
    for (const m of item.models) {
      if (m.trim()) entry.models.add(m.trim());
    }
  }

  if (customCatalog && typeof customCatalog === 'object') {
    for (const [makeName, modelList] of Object.entries(customCatalog)) {
      const entry = ensureEntry(makeName);
      if (!entry || !Array.isArray(modelList)) continue;
      for (const m of modelList) {
        if (typeof m === 'string' && m.trim()) {
          entry.models.add(m.trim());
        }
      }
    }
  }

  return Array.from(map.values()).map((x) => ({
    make: x.make,
    models: Array.from(x.models),
  }));
}

export function getAllVehicleMakes(customCatalog?: Record<string, string[]>): string[] {
  return mergeVehicleCatalog(customCatalog).map((e) => e.make);
}

export function getModelsForMake(
  brand: string,
  customCatalog?: Record<string, string[]>
): string[] {
  const cleanBrand = String(brand || '').trim().toLowerCase();
  if (!cleanBrand) return [];
  const merged = mergeVehicleCatalog(customCatalog);
  const found = merged.find((e) => e.make.toLowerCase() === cleanBrand);
  return found ? found.models : [];
}
