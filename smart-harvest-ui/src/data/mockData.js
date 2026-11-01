export const farmImages = {
  loginBg: "https://images.unsplash.com/photo-1592417817098-8f3d69109853?auto=format&fit=crop&w=1920&q=80", // Hands holding sprouting seedling with sunlight glow
  heroGreen: "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1920&q=80", // Lush green field
  heroGolden: "https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?auto=format&fit=crop&w=1920&q=80", // Golden paddy field at golden hour
  heroSunrise: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1920&q=80", // Sunrise rows of agricultural field
  
  kharifSeason: "https://images.unsplash.com/photo-1536657464919-892534f60d6e?auto=format&fit=crop&w=800&q=80", // Monsoon rice/paddy
  rabiSeason: "https://images.unsplash.com/photo-1473081556163-2a17de81fc97?auto=format&fit=crop&w=800&q=80", // Winter golden wheat field
  zaidSeason: "https://images.unsplash.com/photo-1587049352847-4a222e784d38?auto=format&fit=crop&w=800&q=80", // Summer watermelon & cucurbits
  
  carousel1: "https://images.unsplash.com/photo-1595974482597-4b8da8879bc5?auto=format&fit=crop&w=900&q=80", // Farmers working in lush field
  carousel2: "https://images.unsplash.com/photo-1628352081506-83c43123ed6d?auto=format&fit=crop&w=900&q=80", // Modern farmer inspecting crops with tablet
  carousel3: "https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=900&q=80", // Bountiful harvest grains
  carousel4: "https://images.unsplash.com/photo-1560493676-04071c5f467b?auto=format&fit=crop&w=900&q=80", // Soil testing and seedling care

  riceDetail: "https://images.unsplash.com/photo-1536657464919-892534f60d6e?auto=format&fit=crop&w=1400&q=80",
  wheatDetail: "https://images.unsplash.com/photo-1473081556163-2a17de81fc97?auto=format&fit=crop&w=1400&q=80"
};

export const heroSlides = [
  {
    id: 1,
    title: "Smart Farming & Eco Harvest",
    subtitle: "Precision Agriculture for Sustainable Abundance",
    description: "Empowering farmers with satellite NDVI telemetry, microclimate forecasts, and data-backed nutrient regimens to boost yields while safeguarding our fertile soils.",
    image: farmImages.heroGreen,
    accent: "Kharif Season 2026 Active",
  },
  {
    id: 2,
    title: "Golden Paddy & Bountiful Yields",
    subtitle: "Modern Analytics Meet Generational Soil Wisdom",
    description: "Monitor vegetative vigor index in real time. Predict optimal harvesting windows and prevent crop diseases before visible damage occurs.",
    image: farmImages.heroGolden,
    accent: "AI Disease Diagnostics Enabled",
  },
  {
    id: 3,
    title: "Sunrise Over Smart Agritech",
    subtitle: "Conserve Water, Maximize Soil Organic Matter",
    description: "Integrate automated sensor grids with automated drip scheduling to slash water consumption by up to 34% while maintaining top-grade export crop quality.",
    image: farmImages.heroSunrise,
    accent: "Autonomous Telemetry Grid",
  }
];

export const cropSeasons = [
  {
    id: "kharif",
    name: "Kharif Season",
    cropKey: "rice",
    period: "June – October (Monsoon)",
    tag: "Southwest Monsoon",
    image: farmImages.kharifSeason,
    description: "Sown with the onset of the monsoon rains and harvested in autumn. Major staples include Paddy (Rice), Maize, Jowar, Bajra, Cotton, and Groundnut.",
    primaryCrops: ["Paddy / Rice", "Maize", "Cotton", "Groundnut", "Soybean"],
    rainfall: "High (1000 - 1500 mm)"
  },
  {
    id: "rabi",
    name: "Rabi Season",
    cropKey: "wheat",
    period: "October – April (Winter)",
    tag: "Post-Monsoon & Winter",
    image: farmImages.rabiSeason,
    description: "Sown in mid-autumn after the monsoon departs and harvested in early spring. Key crops include Wheat, Mustard, Gram (Chickpeas), Barley, and Green Peas.",
    primaryCrops: ["Wheat", "Mustard", "Chickpea", "Barley", "Linseed"],
    rainfall: "Moderate / Sub-surface Irrigation"
  },
  {
    id: "zaid",
    name: "Zaid Season",
    cropKey: "watermelon",
    period: "March – June (Summer)",
    tag: "Pre-Monsoon Summer",
    image: farmImages.zaidSeason,
    description: "A short, fast-cycle warm season between Rabi and Kharif. Renowned for thirst-quenching melons, crisp cucumbers, leafy fodder crops, and quick legumes.",
    primaryCrops: ["Watermelon", "Cucumber", "Muskmelon", "Bitter Gourd", "Moong"],
    rainfall: "Requires Assured Drip Irrigation"
  }
];

export const companionStory = [
  {
    title: "Farming as the Pulse of India",
    content: "For over five thousand years across the fertile plains of the Indus, Ganges, and Kaveri, agriculture has never been merely an economic enterprise—it is the living cultural heartbeat of over 140 million farming families. Each sunrise over the farm marks an intimate dialogue between agrarian stewards, seasonal winds, and the living mycorrhizal soil."
  },
  {
    title: "The Dance of Kharif and Rabi",
    content: "India's agricultural calendar operates in rhythm with the celestial monsoons. The Kharif cycle welcomes the life-giving rains of June, nourishing vast expanses of green paddy, golden maize, and fiber-rich cotton. As the moisture wanes in October, the crisp winter chill ushers in the Rabi season, transforming rural horizons into rolling carpets of amber wheat and luminous yellow mustard blossoms."
  },
  {
    title: "Empowering Generational Wisdom",
    content: "True sustainability does not replace ancestral farmer intuition; it honors and elevates it. Smart Harvest fuses traditional soil stewardship with satellite multispectral imagery, hyper-local climate models, and precision nutrient balancing to ensure our soils remain bountiful for generations to come."
  }
];

export const aboutMission = {
  heading: "Bridging Generational Farming & Modern Technology",
  tagline: "Cultivating Data-Driven Sustainability for Every Hectare",
  description: "Founded with the mission to eliminate guesswork from agricultural operations, Smart Harvest provides smallholders and enterprise farm cooperatives with real-time field telemetry, disease prevention models, and hyper-localized weather analytics.",
  pillars: [
    {
      title: "Actionable Telemetry",
      desc: "Instant NDVI canopy indices, root-zone moisture metrics, and thermal stress detection mapped directly to your cadastral boundaries."
    },
    {
      title: "Cost & Eco Efficiency",
      desc: "Targeted N-P-K nutrient formulations prevent fertilizer runoff, safeguard groundwater tables, and reduce input expenses by up to 28%."
    },
    {
      title: "Climate Resilience",
      desc: "Hyperlocal micro-weather models provide 72-hour precipitation alerts to safeguard ripening grain and optimize spraying schedules."
    }
  ]
};

export const carouselFarmerSlides = [
  {
    id: 1,
    image: farmImages.carousel1,
    title: "Empowering Rural Farmers Across 12 Indian States",
    subtitle: "Over 85,000 active agricultural acres currently managed via Smart Harvest telemetry."
  },
  {
    id: 2,
    image: farmImages.carousel2,
    title: "Real-Time Crop Diagnostics in Field Hands",
    subtitle: "Detect fungal blights and nutrient chlorosis using AI leaf analysis directly on mobile."
  },
  {
    id: 3,
    image: farmImages.carousel3,
    title: "Bountiful Grain Quality & Higher Market Realization",
    subtitle: "Farmers report an average 18.4% improvement in grade-A export grain yield."
  },
  {
    id: 4,
    image: farmImages.carousel4,
    title: "Scientific Soil Health & Organic Carbon Preservation",
    subtitle: "Precision nutrient applications rebuild microbial vitality and reduce chemical runoff."
  }
];

export const dashboardData = {
  user: {
    name: "Ramesh Patel",
    email: "ramesh.patel@smartharvest.farm",
    role: "Lead Agronomist & Farm Owner",
    location: "Sector 4, Anand Valley, Gujarat",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80"
  },
  stats: [
    {
      id: "active-crops",
      label: "Active Crops",
      value: "6 Crops",
      change: "+2 vs last season",
      trend: "up",
      detail: "Rice, Wheat, Mustard, Cotton, Maize, Gram",
      color: "border-l-[#1B5E20]"
    },
    {
      id: "fields-mapped",
      label: "Fields Mapped",
      value: "14.5 Acres",
      change: "3 Sectors Active",
      trend: "neutral",
      detail: "North Basin, Canal Block, East Meadow",
      color: "border-l-[#4CAF50]"
    },
    {
      id: "temperature",
      label: "Today's Temperature",
      value: "29°C",
      change: "Sunny & Clear",
      trend: "stable",
      detail: "Humidity 62% • Wind 11 km/h NE",
      color: "border-l-[#F4B24A]"
    },
    {
      id: "ndvi-score",
      label: "Last NDVI Score",
      value: "0.78",
      change: "Healthy Canopy",
      trend: "up",
      detail: "Sentinel-2 Multi-spectral pass 2d ago",
      color: "border-l-[#1B5E20]"
    }
  ],
  weather: {
    temp: 29,
    condition: "Mostly Sunny",
    location: "Anand Central Farm Station",
    high: 31,
    low: 21,
    humidity: 62,
    wind: "11 km/h NE",
    rainfallProb: 10,
    forecast: [
      { day: "Tomorrow", temp: "30°C / 20°C", condition: "Sunny", rain: "5%", icon: "Sun" },
      { day: "Thursday", temp: "28°C / 19°C", condition: "Partly Cloudy", rain: "15%", icon: "CloudSun" },
      { day: "Friday", temp: "26°C / 18°C", condition: "Scattered Rain", rain: "65%", icon: "CloudRain" }
    ]
  },
  cropCalendar: [
    {
      season: "Kharif",
      type: "Monsoon",
      badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
      sowingMonths: "June – July",
      growingMonths: "August – September",
      harvestMonths: "October – November",
      crops: "Paddy (Rice), Maize, Cotton, Soybean, Groundnut",
      status: "Harvesting & Drying in progress"
    },
    {
      season: "Rabi",
      type: "Winter",
      badgeColor: "bg-amber-100 text-amber-800 border-amber-300",
      sowingMonths: "October – November",
      growingMonths: "December – February",
      harvestMonths: "March – April",
      crops: "Wheat, Mustard, Chickpeas, Barley, Field Peas",
      status: "Soil preparation & Seed dressing ready"
    },
    {
      season: "Zaid",
      type: "Summer",
      badgeColor: "bg-orange-100 text-orange-800 border-orange-300",
      sowingMonths: "March",
      growingMonths: "April",
      harvestMonths: "May – June",
      crops: "Watermelon, Muskmelon, Cucumber, Fodder Sorghum",
      status: "Drip line maintenance scheduled"
    }
  ],
  yieldChart: [
    { crop: "Rice (Paddy)", thisYear: 5.4, lastYear: 4.8, unit: "t/ha" },
    { crop: "Wheat", thisYear: 4.9, lastYear: 4.2, unit: "t/ha" },
    { crop: "Cotton", thisYear: 2.8, lastYear: 2.3, unit: "t/ha" },
    { crop: "Mustard", thisYear: 1.9, lastYear: 1.6, unit: "t/ha" },
    { crop: "Maize", thisYear: 6.2, lastYear: 5.5, unit: "t/ha" }
  ]
};

export const cropDetailDatabase = {
  rice: {
    name: "Rice (Oryza sativa)",
    season: "Kharif Staple",
    badge: "Primary Kharif Grain",
    heroImage: farmImages.riceDetail,
    intro: "Rice is the primary cereal crop of India, feeding over 65% of the population. Cultivated predominantly under wetland transplanted or direct-seeded flood conditions, it thrives in regions with warm temperatures, sustained sunshine, and reliable water availability.",
    varieties: [
      {
        name: "Pusa Basmati 1509",
        duration: "115 - 120 Days",
        type: "Semi-dwarf Extra Early",
        features: "Remarkable grain elongation on cooking, pleasant floral aroma, saves 33% irrigation water due to fast maturity.",
        potentialYield: "5.5 - 6.2 t/ha"
      },
      {
        name: "PR-126",
        duration: "123 Days",
        type: "High-Yielding Non-Basmati",
        features: "Strong lodging resistance, tolerant to bacterial leaf blight pathogens, optimal for mechanized combine harvesting.",
        potentialYield: "6.8 - 7.4 t/ha"
      },
      {
        name: "IR-64",
        duration: "120 - 125 Days",
        type: "Widely Adaptable Standard",
        features: "High tillering index, excellent milling recovery, superior taste and cooking elongation across tropical soils.",
        potentialYield: "5.8 - 6.5 t/ha"
      },
      {
        name: "Pusa 44",
        duration: "145 - 150 Days",
        type: "Long Duration High Biomass",
        features: "Long panicles with 250+ filled grains per head, best suited for areas with guaranteed tube-well irrigation.",
        potentialYield: "7.5 - 8.2 t/ha"
      }
    ],
    regionalSuitability: {
      zones: "Indo-Gangetic Plains (Punjab, Haryana, Uttar Pradesh, Bihar, West Bengal), Coastal Deltas (Andhra Pradesh, Tamil Nadu, Odisha), and Central High-Rainfall Basins (Chhattisgarh, Madhya Pradesh).",
      soilType: "Heavy clayey loams, silty clays, and rich alluvial delta soils with an impermeable subsoil layer (hardpan) to reduce water percolation loss.",
      optimalPh: "6.0 – 7.5 (tolerates slightly acidic to slightly alkaline conditions)."
    },
    climate: {
      temperature: {
        germination: "20°C – 25°C",
        vegetative: "25°C – 32°C (optimal tillering and leaf area index)",
        flowering: "22°C – 28°C (temperatures exceeding 35°C during anthesis induce spikelet sterility)",
        ripening: "20°C – 25°C with bright, clear solar radiation"
      },
      rainfall: {
        total: "1,100 mm – 1,500 mm throughout the cropping period.",
        management: "Maintain 3–5 cm shallow standing water during early tillering and panicle development. Drain the paddy field 10–12 days prior to mechanical harvest to ensure uniform grain hardening."
      }
    },
    nutrients: [
      {
        name: "Nitrogen (N)",
        symbol: "N",
        dosage: "120 – 150 kg/ha",
        role: "Drives vegetative vigor, rapid tiller development, leaf elongation, and high chlorophyll synthesis.",
        application: "Split into 3 stages: 50% basal at transplanting, 25% at active tillering (21 DAT), and 25% at panicle initiation (45 DAT)."
      },
      {
        name: "Phosphorus (P)",
        symbol: "P₂O₅",
        dosage: "50 – 60 kg/ha",
        role: "Promotes deep and vigorous root architecture, stimulates early tillering, and accelerates flower cluster initiation.",
        application: "Apply 100% as a basal dose during final puddling/field preparation to maximize root contact."
      },
      {
        name: "Potassium (K)",
        symbol: "K₂O",
        dosage: "40 – 50 kg/ha",
        role: "Strengthens stem culm wall to prevent lodging, regulates stomatal water loss, and improves disease resistance and grain filling weight.",
        application: "Apply 75% as basal dressing, and 25% top-dressed at boot leaf/panicle initiation stage."
      },
      {
        name: "Magnesium (Mg)",
        symbol: "Mg",
        dosage: "15 – 20 kg/ha",
        role: "Forms the central core atom of chlorophyll molecules; activates phosphate-transporting enzymes and prevents interveinal yellowing (chlorosis).",
        application: "Apply Magnesium Sulphate during basal dressing or spray 0.5% foliar solution if deficiency streaks appear on older leaves."
      }
    ],
    fertilizers: [
      {
        stage: "Basal Dressing (At Final Puddling / Transplanting)",
        formula: "50 kg Urea + 100 kg DAP + 40 kg Muriate of Potash (MOP) + 25 kg Zinc Sulphate (21%) per hectare.",
        purpose: "Establishes root-zone fertility, early seedling vigor, and corrects prevalent zinc deficiencies in flooded anaerobic soils."
      },
      {
        stage: "First Top Dressing (21–25 Days After Transplanting)",
        formula: "45 kg Neem-Coated Urea + 5 kg Bio-Microbial Nutrient Pack per hectare.",
        purpose: "Supercharges tiller count during the critical vegetative burst before internode elongation."
      },
      {
        stage: "Second Top Dressing (Panicle Initiation Stage ~45–50 DAT)",
        formula: "35 kg Neem-Coated Urea + 20 kg MOP (Potash) per hectare under shallow water.",
        purpose: "Guarantees complete spikelet fertilization, prevents grain abortion, and plumps test-weight."
      }
    ],
    yieldTable: [
      { variety: "Pusa Basmati 1509", duration: "115 Days", avgYield: "5.2 t/ha", potYield: "6.2 t/ha", window: "Early October" },
      { variety: "PR-126", duration: "123 Days", avgYield: "6.5 t/ha", potYield: "7.4 t/ha", window: "Mid October" },
      { variety: "IR-64 Standard", duration: "125 Days", avgYield: "5.7 t/ha", potYield: "6.5 t/ha", window: "Late October" },
      { variety: "Pusa 44", duration: "148 Days", avgYield: "7.2 t/ha", potYield: "8.2 t/ha", window: "Early November" }
    ]
  },
  wheat: {
    name: "Wheat (Triticum aestivum)",
    season: "Rabi Staple",
    badge: "Primary Winter Cereal",
    heroImage: farmImages.wheatDetail,
    intro: "Wheat is the champion rabi cereal in northern and central India, requiring cool winters and bright sunny springs for optimum grain development. Sensitive to late-season heat stress, timely sowing and balanced irrigation are pivotal.",
    varieties: [
      {
        name: "HD-3086 (Pusa Gautami)",
        duration: "140 - 145 Days",
        type: "High-Yield Timely Sown",
        features: "Superior chapati making quality, high protein (12.5%), resistant to yellow and brown rust strains.",
        potentialYield: "6.2 - 6.8 t/ha"
      },
      {
        name: "DBW-187 (Karan Vandana)",
        duration: "135 - 140 Days",
        type: "Biofortified & Heat Tolerant",
        features: "Rich in Iron and Zinc, high tillering, exceptional tolerance against terminal heat shocks in March.",
        potentialYield: "6.5 - 7.5 t/ha"
      },
      {
        name: "PBW-550",
        duration: "138 Days",
        type: "Lodging Resistant",
        features: "Stout thick stems, excellent response to intensive irrigation and organic fertility amendments.",
        potentialYield: "5.9 - 6.4 t/ha"
      }
    ],
    regionalSuitability: {
      zones: "North Western Plains Zone (Punjab, Haryana, Western UP, Rajasthan) and Central Plains (Madhya Pradesh, Gujarat).",
      soilType: "Well-drained, fertile, deep loamy soils with good organic matter and high water holding capacity.",
      optimalPh: "6.5 – 7.8 (sensitive to severe soil salinity or waterlogging)."
    },
    climate: {
      temperature: {
        germination: "18°C – 22°C",
        vegetative: "15°C – 20°C (cool weather promotes extensive tillering)",
        flowering: "20°C – 23°C",
        ripening: "22°C – 26°C (avoid late season temperatures exceeding 32°C which cause shriveled grain)"
      },
      rainfall: {
        total: "350 mm – 500 mm or 4 to 6 timely crown root and boot-leaf irrigations.",
        management: "Crown Root Initiation (CRI) stage at 21 days after sowing is the most critical irrigation window."
      }
    },
    nutrients: [
      {
        name: "Nitrogen (N)",
        symbol: "N",
        dosage: "120 – 140 kg/ha",
        role: "Essential for robust vegetative tillering, spikelet count, and grain protein concentration.",
        application: "Split: 50% basal at sowing, 25% at 1st irrigation (CRI stage), and 25% at 2nd irrigation (jointing stage)."
      },
      {
        name: "Phosphorus (P)",
        symbol: "P₂O₅",
        dosage: "60 kg/ha",
        role: "Crucial for deep root penetration and resistance to winter frost shocks.",
        application: "100% placed 4–5 cm below the seed line at drilling time."
      },
      {
        name: "Potassium (K)",
        symbol: "K₂O",
        dosage: "40 kg/ha",
        role: "Prevents lodging in high-yield varieties and aids osmoregulation during March heat bursts.",
        application: "Entire dose applied at sowing time."
      },
      {
        name: "Magnesium (Mg)",
        symbol: "Mg",
        dosage: "15 kg/ha",
        role: "Catalyzes photosynthetic energy transfer, ensuring lush green flag leaf health for prolonged grain filling.",
        application: "Broadcast Magnesium Sulphate during second field preparation."
      }
    ],
    fertilizers: [
      {
        stage: "Basal Dressing (At Seed Drilling)",
        formula: "55 kg Urea + 130 kg DAP + 65 kg Muriate of Potash (MOP) per hectare.",
        purpose: "Guarantees rapid seedling emergence and root colonization in cold winter soil."
      },
      {
        stage: "First Top Dressing (CRI Stage ~21 Days)",
        formula: "60 kg Neem-Coated Urea per hectare immediately prior to first irrigation.",
        purpose: "Triggers prolific primary and secondary tillering."
      },
      {
        stage: "Second Top Dressing (Jointing Stage ~45 Days)",
        formula: "45 kg Neem-Coated Urea per hectare before second irrigation.",
        purpose: "Maximizes head length and spikelet density per ear head."
      }
    ],
    yieldTable: [
      { variety: "DBW-187", duration: "138 Days", avgYield: "6.4 t/ha", potYield: "7.5 t/ha", window: "Late March" },
      { variety: "HD-3086", duration: "142 Days", avgYield: "6.1 t/ha", potYield: "6.8 t/ha", window: "Early April" },
      { variety: "PBW-550", duration: "136 Days", avgYield: "5.8 t/ha", potYield: "6.4 t/ha", window: "Late March" }
    ]
  },
  watermelon: {
    name: "Watermelon (Citrullus lanatus)",
    season: "Zaid Cash Crop",
    badge: "Summer Hydro-Crop",
    heroImage: farmImages.zaidSeason,
    intro: "Watermelon is a high-value warm-season cucurbit grown extensively during the Zaid months (March to June). It delivers rapid returns, thrives in high summer temperatures, and turns idle fields between Rabi harvest and Kharif transplanting into profitable income.",
    varieties: [
      {
        name: "Kiran (F1 Hybrid)",
        duration: "75 - 80 Days",
        type: "Oblong Deep Red",
        features: "Uniform 3.5 - 5 kg fruits, dark green stripe rind, very high Brix sweetness (12-13%), durable transport quality.",
        potentialYield: "30 - 35 t/ha"
      },
      {
        name: "Vishala (Yellow Flesh F1)",
        duration: "70 - 75 Days",
        type: "Exotic Specialty Hybrid",
        features: "Crisp canary-yellow sweet flesh, fetches 40% market price premium in urban centers.",
        potentialYield: "25 - 30 t/ha"
      },
      {
        name: "Arka Manik",
        duration: "85 Days",
        type: "Triple Resistant Open Pollinated",
        features: "Bred by IIHR Bangalore; high resistance to powdery mildew, downy mildew, and anthracnose.",
        potentialYield: "28 - 32 t/ha"
      }
    ],
    regionalSuitability: {
      zones: "River basins of Yamuna, Ganga, Sabarmati, and Narmada, alongside irrigated tracks of Maharashtra, Karnataka, and AP.",
      soilType: "Sandy loams, alluvial silt beds, and well-drained sandy river beds with high aeration.",
      optimalPh: "6.5 – 7.5 (intolerant to wet feet or waterlogged anaerobic roots)."
    },
    climate: {
      temperature: {
        germination: "24°C – 30°C",
        vegetative: "28°C – 35°C (vigorous vine running and tendril formation)",
        flowering: "25°C – 30°C with heavy bee pollination activity",
        ripening: "30°C – 38°C with dry atmospheric humidity to concentrate natural sugars"
      },
      rainfall: {
        total: "Requires dry sunny atmosphere; irrigated strictly via subsurface drip or river furrow systems.",
        management: "Stop irrigation 4 to 5 days before picking to elevate fruit sweetness and prevent rind splitting."
      }
    },
    nutrients: [
      {
        name: "Nitrogen (N)",
        symbol: "N",
        dosage: "80 – 100 kg/ha",
        role: "Stimulates early vine growth; excessive late nitrogen causes hollow heart and reduced sugar content.",
        application: "Split evenly across drip fertigation over the first 40 days."
      },
      {
        name: "Phosphorus (P)",
        symbol: "P₂O₅",
        dosage: "50 kg/ha",
        role: "Essential for vigorous taproot and early lateral root proliferation in sandy soil.",
        application: "Supplied as basal Single Super Phosphate (SSP) or water-soluble 12:61:0 via drip."
      },
      {
        name: "Potassium (K)",
        symbol: "K₂O",
        dosage: "100 – 120 kg/ha",
        role: "The single most decisive nutrient for fruit sweetness (Brix %), deep red carotene development, and firm rind.",
        application: "Heavily supplied via Potassium Nitrate (13:0:45) or SOP during fruit sizing phase."
      },
      {
        name: "Magnesium (Mg)",
        symbol: "Mg",
        dosage: "20 kg/ha",
        role: "Maintains photosynthetic capacity of dense vine canopy under blazing summer sunshine.",
        application: "Soil application of Magnesium Sulphate at bed preparation and foliar spray at fruit set."
      }
    ],
    fertilizers: [
      {
        stage: "Basal Bed Preparation",
        formula: "25 tonnes well-decomposed FYM + 50 kg DAP + 50 kg SOP + 25 kg Magnesium Sulphate per hectare.",
        purpose: "Creates nutrient-rich raised beds lined with silver-black reflective mulch film."
      },
      {
        stage: "Vegetative Fertigation (Day 10 to Day 35)",
        formula: "Water soluble 19:19:19 @ 4 kg/ha every 3 days through drip line.",
        purpose: "Develops 4 to 5 vigorous primary and secondary vine branches."
      },
      {
        stage: "Fruit Bulking Stage (Day 40 to Day 65)",
        formula: "0:0:50 (Potassium Sulphate) @ 5 kg/ha + 13:0:45 @ 4 kg/ha alternately every 3 days.",
        purpose: "Accelerates fruit weight gain, sugars accumulation, and solid crisp rind formation."
      }
    ],
    yieldTable: [
      { variety: "Kiran F1", duration: "75 Days", avgYield: "32.0 t/ha", potYield: "38.0 t/ha", window: "Early May" },
      { variety: "Vishala F1", duration: "72 Days", avgYield: "26.5 t/ha", potYield: "30.0 t/ha", window: "Late April" },
      { variety: "Arka Manik", duration: "85 Days", avgYield: "28.0 t/ha", potYield: "33.0 t/ha", window: "Mid May" }
    ]
  }
};
