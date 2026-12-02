"""
Per-crop agronomic knowledge base for Indian field conditions.

The recommendation engine previously knew three crops by name and fell back to
generic NPK advice for everything else. This module gives every supported crop
its own guidance tracks — water demand, nutrient doses by growth stage, pest
and disease watch-lists, harvest signals and yield potential — all in the
units Indian extension services use (kg/acre, mm, days after sowing).

Values follow conservative ICAR/KVK-style ranges. They are decision support,
not a substitute for the local agri-university recommendation, and the engine
says so in the disclaimer.
"""

from typing import Any, Dict, Optional

# Canonical crop keys are matched case-insensitively against farm.cropType.
CROP_KNOWLEDGE: Dict[str, Dict[str, Any]] = {
    "Rice (Paddy)": {
        "aliases": ["rice", "paddy"],
        "season": "Kharif (Jun-Jul sowing) / Rabi where irrigated",
        "duration_days": 120,
        "stages": [("Transplanting", 0, 15), ("Vegetative / Tillering", 15, 60),
                   ("Reproductive / Panicle", 60, 90), ("Ripening", 90, 120)],
        "water_mm_total": 1200,
        "irrigation_interval_days": 4,
        "critical_stages": ["Panicle initiation", "Flowering"],
        "npk_per_acre": {"basal": "DAP 50 kg + Potash 20 kg", "topdress_n": "Urea 45 kg split at tillering & PI"},
        "stage_fertilizer": {
            "Vegetative": "Top-dress urea @ 25-30 kg/acre at max tillering; keep 2-5 cm standing water.",
            "Tillering": "Second urea splitting now boosts tiller survival — do not delay past 45 DAS.",
            "Reproductive": "Apply potash 10 kg/acre at panicle initiation; hold shallow flooding.",
            "Flowering": "Avoid all nitrogen now; maintain thin water film for grain fill.",
            "Ripening": "Drain 10-12 days before harvest; no fertilizer needed.",
        },
        "pests": ["Stem borer", "Brown planthopper", "Leaf folder"],
        "diseases": ["Blast", "Bacterial leaf blight", "Sheath rot"],
        "harvest_signs": "80-90% grains golden, moisture 20-25%; harvest at 14-15% for storage.",
        "yield_potential_t_ha": 5.5,
        "soil_ph": (5.5, 7.0),
    },
    "Wheat": {
        "aliases": ["wheat", "gehu"],
        "season": "Rabi (Oct-Nov sowing, North & peninsular irrigated belts)",
        "duration_days": 125,
        "stages": [("Sowing", 0, 20), ("Crown root / Tillering", 20, 45),
                   ("Jointing to booting", 45, 80), ("Heading & grain fill", 80, 125)],
        "water_mm_total": 450,
        "irrigation_interval_days": 12,
        "critical_stages": ["Crown root initiation (21 DAS)", "Flowering"],
        "npk_per_acre": {"basal": "Urea 50 kg + DAP 55 kg + Potash 20 kg (soil-test based)", "topdress_n": "Urea 40 kg at first irrigation"},
        "stage_fertilizer": {
            "Vegetative": "First irrigation with 21 DAS is non-negotiable — carry urea splitting then.",
            "Tillering": "Complete nitrogen by late tillering; excess N invites lodging.",
            "Reproductive": "Light irrigation at heading; avoid water stress at anthesis.",
            "Flowering": "No fertilizer; watch aphid colonies on emerging heads.",
            "Grain Filling": "Potash spray (1%) if grains filling thin in cold-stressed plots.",
        },
        "pests": ["Aphids", "Termite"],
        "diseases": ["Yellow rust", "Karnal bunt", "Root rot"],
        "harvest_signs": "Grains hard, 20-25% moisture, straw turns golden; thresh below 12% moisture.",
        "yield_potential_t_ha": 4.8,
        "soil_ph": (6.0, 7.5),
    },
    "Sugarcane": {
        "aliases": ["sugarcane", "sakkare", "ganna"],
        "season": "Feb-Mar plant (or Oct-Nov) with 11-12 month cycle",
        "duration_days": 330,
        "stages": [("Setup", 0, 60), ("Tillering", 60, 120), ("Grand growth / Elongation", 120, 270),
                   ("Maturation", 270, 330)],
        "water_mm_total": 1500,
        "irrigation_interval_days": 7,
        "critical_stages": ["Grand growth (120-270 DAS)"],
        "npk_per_acre": {"basal": "Compposted pressmud 5 t + DAP as per soil test", "topdress_n": "Urea splits at 30/90/150 DAS"},
        "stage_fertilizer": {
            "Vegetative": "Earth-upling with second nitrogen dose at tillering; remove trash mulch.",
            "Tillering": "Ensure uniform moisture — tiller mortality spikes under stress.",
            "Elongation": "Final nitrogen by 150 DAS only; stop all N after grand growth.",
            "Reproductive": "No nitrogen; lean on potash for cane weight.",
            "Maturation": "Stop irrigation 4-6 weeks pre-harvest to raise recovery (sugar %).",
        },
        "pests": ["Early shoot borer", "Pyrilla", "Wheat mosaic (via whitefly on ratoon)"],
        "diseases": ["Red rot", "Wilt", "Coimbatore black blotch"],
        "harvest_signs": "11+ months, sucrose recovery peaks in Dec-Feb; harvest within 24 h of uprooting.",
        "yield_potential_t_ha": 85.0,
        "soil_ph": (6.5, 7.5),
    },
    "Cotton": {
        "aliases": ["cotton", "kapas"],
        "season": "Kharif (May-Jun) / summer cotton where irrigated",
        "duration_days": 165,
        "stages": [("Sowing/Emergence", 0, 30), ("Vegetative / Squaring", 30, 60),
                   ("Flowering / Boll development", 60, 130), ("Maturation & picking", 130, 165)],
        "water_mm_total": 700,
        "irrigation_interval_days": 10,
        "critical_stages": ["Flowering to boll set (60-100 DAS)"],
        "npk_per_acre": {"basal": "DAP 50 kg + MOP 20 kg", "topdress_n": "Urea 40 kg at squaring; 20 kg at boll formation"},
        "stage_fertilizer": {
            "Vegetative": "Thinning to one plant per hill by 30 DAS; nitrogen at squaring.",
            "Squaring": "Foliar 19:19:19 @ 5 g/L if leaves dull; scout for whitefly underside.",
            "Flowering": "Boron spray (0.5 g/L) at first flower — prevents flower dropping.",
            "Reproductive": "Potash 10 kg/acre at boll set; maintain moisture, avoid crusting.",
            "Maturation": "Stop irrigation once 60% bolls open; pick within 10 days of opening.",
        },
        "pests": ["Pink bollworm", "Whitefly", "Jassid", "Bollworm"],
        "diseases": ["Leaf curl virus", "Boll rot", "Fusarium wilt"],
        "harvest_signs": "Bolls fully opened, lint dry; pick morning-evening, avoid dew-wet bolls.",
        "yield_potential_t_ha": 2.0,
        "soil_ph": (6.0, 8.0),
    },
    "Maize": {
        "aliases": ["maize", "corn", "makkai"],
        "season": "Kharif (Jun-Jul) / Rabi where moisture assured",
        "duration_days": 100,
        "stages": [("Establishment", 0, 25), ("Vegetative", 25, 55),
                   ("Flowering / Grain fill", 55, 90), ("Maturity", 90, 100)],
        "water_mm_total": 500,
        "irrigation_interval_days": 8,
        "critical_stages": ["Tasselling-silking (±10 days around 55-65 DAS)"],
        "npk_per_acre": {"basal": "DAP 40 kg + MOP 15 kg", "topdress_n": "Urea 45 kg split at knee-height & pre-tassel"},
        "stage_fertilizer": {
            "Vegetative": "Inter-cultivation and earth upling with second urea at knee height.",
            "Tillering": "Nitrogen by 40 DAS; zinc if bands pale (0.5% ZnSO4 spray).",
            "Flowering": "Critical moisture window — never let soil dry during silking.",
            "Reproductive": "Grain fill: cob rot risk if waterlogged; keep drainage open.",
            "Maturity": "Husk dry, grain dent layer visible — grain moisture 20-22% at harvest.",
        },
        "pests": ["Fall armyworm", "Stem borer"],
        "diseases": ["Turcicum leaf blight", "Maydis leaf blight", "Stalk rot"],
        "harvest_signs": "Black layer at grain base, husks brown; shell below 23% moisture.",
        "yield_potential_t_ha": 4.5,
        "soil_ph": (5.8, 7.5),
    },
    "Tomato": {
        "aliases": ["tomato", "thamata", "tamatar"],
        "season": "Jun-Jul, Oct-Nov and Feb-Mar (plain), year-round under protection",
        "duration_days": 120,
        "stages": [("Nursery/Transplant", 0, 25), ("Vegetative", 25, 50),
                   ("Flowering", 50, 70), ("Fruiting / Harvest", 70, 120)],
        "water_mm_total": 600,
        "irrigation_interval_days": 3,
        "critical_stages": ["Flowering", "Fruit development"],
        "npk_per_acre": {"basal": "FYM 8 t + DAP 40 kg + MOP 30 kg", "topdress_n": "Urea 20 kg at 30 DAS; fertigate weekly 13:0:45 after first flower"},
        "stage_fertilizer": {
            "Vegetative": "Stake and prune; nitrogen now builds canopy — keep bed moist.",
            "Flowering": "Switch to high-K feed; 2,4-D dip only per label to avoid leaf curl.",
            "Fruiting": "Weekly KNO3 fertigation; calcium nitrate spray prevents blossom-end rot.",
            "Harvest": "Pick mature-green for local, vine-ripe for premium; 5-7 day picking interval.",
        },
        "pests": ["Fruit & shoot borer", "Whitefly", "Leaf miner", "Thrips (TOCV vector)"],
        "diseases": ["Early blight", "Late blight", "Leaf curl virus", "Wilt"],
        "harvest_signs": "Full color break, firm fruit; first harvest ~45 days after transplanting to flowering.",
        "yield_potential_t_ha": 40.0,
        "soil_ph": (6.0, 7.0),
    },
    "Onion": {
        "aliases": ["onion", "ulli", "pyaz"],
        "season": "Rabi (Oct-Nov transplant); kharif & late kharif in adapted zones",
        "duration_days": 130,
        "stages": [("Transplant/Employment", 0, 40), ("Vegetative", 40, 70),
                   ("Bulb formation", 70, 105), ("Bulb maturity", 105, 130)],
        "water_mm_total": 500,
        "irrigation_interval_days": 7,
        "critical_stages": ["Bulb initiation (60-70 DAS)"],
        "npk_per_acre": {"basal": "DAP 50 kg + MOP 40 kg (S-responsive crop)", "topdress_n": "Urea 30 kg split; stop N after 70 DAS"},
        "stage_fertilizer": {
            "Vegetative": "Keep weed-free — onion competes poorly; light frequent irrigation.",
            "Bulb Formation": "Switch to potash + sulphur; stop nitrogen — it delays bulbing.",
            "Reproductive": "No bolted tops: remove any flower stalks immediately.",
            "Maturity": "Neck softening & 50% tops fallen — cut irrigation to cure bulbs.",
        },
        "pests": ["Thrips", "Pink root", "Leaf miner"],
        "diseases": ["Purple blotch", "Downy mildew", "Basal rot"],
        "harvest_signs": "50-70% tops lodge; cure 10-15 days in shade before storage.",
        "yield_potential_t_ha": 22.0,
        "soil_ph": (6.0, 7.5),
    },
    "Potato": {
        "aliases": ["potato", "alu", "batata"],
        "season": "Rabi (Oct-Nov planting, North & East; Feb in hills)",
        "duration_days": 95,
        "stages": [("Planting/Emergence", 0, 25), ("Vegetative", 25, 45),
                   ("Tuberisation", 45, 75), ("Tuber bulking", 75, 95)],
        "water_mm_total": 500,
        "irrigation_interval_days": 8,
        "critical_stages": ["Tuber initiation (45 DAS)"],
        "npk_per_acre": {"basal": "DAP 80 kg + MOP 50 kg at planting", "topdress_n": "Urea 40 kg at earthing-up (30-35 DAS)"},
        "stage_fertilizer": {
            "Vegetative": "Earth up at 30 DAS with second nitrogen; maintains cool tuber zone.",
            "Tuberisation": "Even moisture now — fluctuation causes secondary growth/knobs.",
            "Reproductive": "No nitrogen; haulm death = no more irrigation needed.",
            "Maturity": "Cut haulms at 85-90 DAS for skin set; harvest 10 days later.",
        },
        "pests": ["Potato tuber moth", "Aphids (PLRV vector)"],
        "diseases": ["Late blight", "Early blight", "Black scurf"],
        "harvest_signs": "Haulms yellow/dried, skin firm — harvest on dry field days.",
        "yield_potential_t_ha": 30.0,
        "soil_ph": (5.5, 6.8),
    },
    "Groundnut": {
        "aliases": ["groundnut", "peanut", "kadale", "negil"],
        "season": "Kharif (Jun-Jul) + summer where irrigated",
        "duration_days": 110,
        "stages": [("Establishment", 0, 30), ("Vegetative/Flowering", 30, 55),
                   ("Peg formation", 55, 85), ("Pod fill", 85, 110)],
        "water_mm_total": 480,
        "irrigation_interval_days": 12,
        "critical_stages": ["Flowering", "Pod formation"],
        "npk_per_acre": {"basal": "Gypsum 200 kg at peg formation; no N (N-fixer)", "topdress_n": "None — check nodules instead"},
        "stage_fertilizer": {
            "Vegetative": "Light irrigation at flowering; avoid waterlogging entirely.",
            "Flowering": "Gypsum 150-200 kg/acre at peging — calcium for pod wall.",
            "Reproductive": "Second gypsum if pods setting light; keep sand-loam crumbly.",
            "Maturity": "Stop water 10 days pre-harvest; shells hard, internal husk darkening.",
        },
        "pests": ["Leaf miner", "White grub", "Thrips"],
        "diseases": ["Tikka leaf spot", "Rust", "Stem rot"],
        "harvest_signs": "75-80% pods mature (inside husk dark), veins dry; lift & dry in 3-4 days.",
        "yield_potential_t_ha": 2.2,
        "soil_ph": (6.0, 7.5),
    },
    "Soybean": {
        "aliases": ["soybean", "soya"],
        "season": "Kharif (Jun-Jul, Central & Deccan belt)",
        "duration_days": 100,
        "stages": [("Establishment", 0, 25), ("Vegetative", 25, 45),
                   ("Flowering/Pod set", 45, 80), ("Maturity", 80, 100)],
        "water_mm_total": 550,
        "irrigation_interval_days": 10,
        "critical_stages": ["Flowering to pod fill"],
        "npk_per_acre": {"basal": "DAP 25 kg + MOP 20 kg", "topdress_n": "None (legume); sulfur 10 kg if deficient"},
        "stage_fertilizer": {
            "Vegetative": "Thin to correct plant population by 20 DAS; no nitrogen needed.",
            "Flowering": "Moisture stress now pods abortion — irrigate at first flower.",
            "Reproductive": "Watch purple root = phytophthora; drainage is the remedy.",
            "Maturity": "Leaves yellow-drop, pods rattle; harvest 5-7 days past full maturity.",
        },
        "pests": ["Girdle beetle", "Semilooper", "Stem fly"],
        "diseases": ["Yellow mosaic (whitefly)", "Rust", "Charcoal rot"],
        "harvest_signs": "95% pods brown, leaves shed; combine at 12-14% seed moisture.",
        "yield_potential_t_ha": 2.8,
        "soil_ph": (6.0, 7.8),
    },
    "Chilli": {
        "aliases": ["chilli", "chili", "mirch", "menasin kai"],
        "season": "Kharif transplant Jun-Jul; annuals Feb-Mar in irrigated tracts",
        "duration_days": 150,
        "stages": [("Transplant", 0, 30), ("Vegetative", 30, 60),
                   ("Flowering", 60, 85), ("Fruiting/Picking", 85, 150)],
        "water_mm_total": 550,
        "irrigation_interval_days": 6,
        "critical_stages": ["Flowering", "Fruit set"],
        "npk_per_acre": {"basal": "FYM 6 t + DAP 35 kg + MOP 25 kg", "topdress_n": "Urea splits to 60 DAS; then weekly K-rich fertigation"},
        "stage_fertilizer": {
            "Vegetative": "Pinch first flowers for stronger frame; earthing-up at 45 DAS.",
            "Flowering": "Boron + 19:19:19 foliar; count thrips per flower before spraying.",
            "Reproductive": "Alternate wet-drying; water stress drops blossoms.",
            "Harvest": "Pick red fully ripe for dry chilli; 10-12 day intervals.",
        },
        "pests": ["Thrips", "Mites", "Fruit borer"],
        "diseases": ["Anthracnose", "Leaf curl (PCR)", "Vein yellowing"],
        "harvest_signs": "Deep red, stem dry for cured grade; first pick ~65 days after transplanting.",
        "yield_potential_t_ha": 2.5,
        "soil_ph": (6.0, 7.5),
    },
    "Turmeric": {
        "aliases": ["turmeric", "haldi"],
        "season": "South monsoon (May-Jun planting, 7-8 months)",
        "duration_days": 240,
        "stages": [("Sprouting", 0, 45), ("Vegetative", 45, 120),
                   ("Rhizome bulking", 120, 210), ("Curing", 210, 240)],
        "water_mm_total": 1200,
        "irrigation_interval_days": 6,
        "critical_stages": ["Rhizome enlargement (120-210 DAP)"],
        "npk_per_acre": {"basal": "FYM 8 t + 30:60:60 kg NPK/ha as per package", "topdress_n": "Split N to 120 DAP; ridging at 60 & 120 DAP"},
        "stage_fertilizer": {
            "Vegetative": "Mulch beds immediately after sprouting — keeps rhizome zone cool.",
            "Reproductive": "Second earthing-up with potash at 120 DAP.",
            "Maturity": "Gradually withhold water; leaves yellow & dry = bulking done.",
            "Harvest": "Cut whole clumps, cure 40-45 days then boil for liquor.",
        },
        "pests": ["Shoot borer", "Rhizome scale"],
        "diseases": ["Leaf blotch", "Rhizome rot", "Leaf ring spot"],
        "harvest_signs": "7-8 months, leaves dry at base, rhizomes firm & deep orange.",
        "yield_potential_t_ha": 25.0,
        "soil_ph": (5.5, 7.5),
    },
    "Banana": {
        "aliases": ["banana", "nendran", "kazha"],
        "season": "Year-round with drip; planted Feb-Mar / Sep-Oct",
        "duration_days": 330,
        "stages": [("Establishment", 0, 90), ("Vegetative growth", 90, 180),
                   ("Flowering", 180, 240), ("Fruit fill", 240, 320)],
        "water_mm_total": 1800,
        "irrigation_interval_days": 3,
        "critical_stages": ["Flowering to bunch fill"],
        "npk_per_acre": {"basal": "FYM 20 kg/pit + 100 g N, 50 g P, 120 g K per plant split", "topdress_n": "Monthly splits to 6 months; prop growth stage potash-heavy"},
        "stage_fertilizer": {
            "Vegetative": "Desucker to 1 follower; monthly N splits build the mat.",
            "Flowering": "Inject/band potassium now; tip-prune after 8 hands.",
            "Reproductive": "Prop shoot must not steal bunch fill; cover bunches after de-aping.",
            "Harvest": "45-60 days after flower for eating ripe; fingers rounded = cut.",
        },
        "pests": ["Rhizome weevil", "Corm borer", "Nematodes"],
        "diseases": ["Panama wilt (race 1 & TR4)", "Bunchy top (aphid vector)", "Sigatoka"],
        "harvest_signs": "Fingers angle flatten, first hand 75% full; cut 2 cm above first hand.",
        "yield_potential_t_ha": 60.0,
        "soil_ph": (6.0, 7.5),
    },
    "Mango": {
        "aliases": ["mango", "mamidi", "aam"],
        "season": "Perennial; flowering Dec-Feb, harvest Apr-Jun",
        "duration_days": 150,
        "stages": [("Pre-flower nutrition", 0, 45), ("Flowering", 45, 75),
                   ("Fruit set", 75, 105), ("Fruit development", 105, 150)],
        "water_mm_total": 900,
        "irrigation_interval_days": 15,
        "critical_stages": ["Panicle emergence", "Fruit set"],
        "npk_per_acre": {"basal": "Well-rotted FYM 40 kg/tree + soil-test NPK", "topdress_n": "Calcium nitrate at panicle; 10-30-20 foliar at fruit set"},
        "stage_fertilizer": {
            "Vegetative": "Post-harvest pruning + manure; scrape and paint trunk (anthracnose).",
            "Flowering": "Thrips/daily grain spray window is early morning ONLY; protect pollinators after petal fall.",
            "Fruit Set": "Hand-size nuts — cull diseased fruits; girdle only per local package.",
            "Harvest": "Mature but firm; 1.5% incidence of hot-water treatment for mealybug.",
        },
        "pests": ["Mealybug", "Mango hopper", "Fruit fly"],
        "diseases": ["Anthracnose", "Powdery mildew", "Mango scab"],
        "harvest_signs": "Shoulders rounded, skin speckles, base yellowing by cultivar; cut with 2 cm stalk.",
        "yield_potential_t_ha": 12.0,
        "soil_ph": (6.0, 7.5),
    },
    "Mustard / Canola": {
        "aliases": ["mustard", "canola", "rai", "sarson", "canola/rapeseed"],
        "season": "Rabi (Oct mid–Nov sowing)",
        "duration_days": 115,
        "stages": [("Establishment", 0, 25), ("Rosette", 25, 55),
                   ("Flowering", 55, 90), ("Siliqua fill", 90, 115)],
        "water_mm_total": 280,
        "irrigation_interval_days": 18,
        "critical_stages": ["Pre-flowering (55 DAS)", "Siliqua development"],
        "npk_per_acre": {"basal": "DAP 25 kg + MOP 15 kg + S 20 kg (sulphur-responsive)", "topdress_n": "Urea 15 kg at rosette if crops pale"},
        "stage_fertilizer": {
            "Vegetative": "Thin to 15-20 cm; first irrigation at pre-flowering.",
            "Flowering": "Sulphur 10 kg/acre at flowering lifts oil %; do NOT irrigate at full bloom.",
            "Reproductive": "Staging: siliqua length 2-3 cm; one light irrigation at grain fill.",
            "Maturity": "Siliqua straw-colored, seeds rattle; harvest at 8-10% moisture.",
        },
        "pests": ["Aphids", "Sawfly", "Powdery caterpillar"],
        "diseases": ["Alternaria blight", "White rust", "Sclerotinia rot"],
        "yield_potential_t_ha": 2.0,
        "harvest_signs": "60-70% siliqua ripe, early-morning cut to limit shattering.",
        "soil_ph": (6.0, 7.5),
    },
}

# Lookup with alias resolution + fuzzy substring match, because farm records
# carry free-text crop names ("Rice", "Paddy crop", "Tomato - local red").
_LOOKUP: Dict[str, str] = {}
for _canonical, _data in CROP_KNOWLEDGE.items():
    _LOOKUP[_canonical.lower()] = _canonical
    for _alias in _data["aliases"]:
        _LOOKUP[_alias.lower()] = _canonical


def resolve_crop(crop_type: Optional[str]) -> Optional[str]:
    """Map any farm crop label onto a canonical knowledge entry, or None."""
    if not crop_type:
        return None
    key = crop_type.strip().lower()
    if key in _LOOKUP:
        return _LOOKUP[key]
    # token containment: "Rice (paddy) kharif" → rice; "tomato local" → tomato
    for alias, canonical in _LOOKUP.items():
        if len(alias) > 3 and alias in key:
            return canonical
    for token in key.replace("(", " ").replace(")", " ").split():
        if len(token) > 3 and token in _LOOKUP:
            return _LOOKUP[token]
    return None


def get_guidance(crop_type: Optional[str]) -> Optional[Dict[str, Any]]:
    canonical = resolve_crop(crop_type)
    return CROP_KNOWLEDGE[canonical] if canonical else None


def growth_stage_for(crop_type: Optional[str], days_since_sowing: Optional[int]) -> str:
    """Best-effort stage label from sowing date — feeds the advice engine."""
    crop = get_guidance(crop_type)
    if not crop or days_since_sowing is None:
        return "Vegetative"
    best = "Vegetative"
    for name, start, end in crop["stages"]:
        if start <= days_since_sowing <= end:
            return name
        if days_since_sowing >= start:
            best = name
    return best


STAGE_FALLBACKS = {
    "Vegetative": "Balanced NPK with emphasis on nitrogen; keep root zone evenly moist.",
    "Flowering": "Shift to phosphorus-potassium feed; protect flowering from water stress.",
    "Reproductive": "Potash and micronutrients support fruit/grain fill; no fresh nitrogen.",
    "Maturity": "Withdraw nitrogen and taper irrigation; prepare for harvest and curing.",
}
