// Which used cars we cover, and the names NHTSA files each one under. Its records change names from year to year,
// so each model is a pattern. Anything not listed here follows the default: the model's own name, plus longer versions of it.
// Used by scripts/import-used.mjs.

/** Cargo vans, and cars we could not find in NHTSA's records under a name we trust. */
export const SKIP = ["Ford E-Series", "Ford Transit", "Ford Transit Connect", "Chevrolet Express", "Ram ProMaster", "Mercedes-Benz Sprinter", "Infiniti M35", "Honda Prologue"];

/** re: names that count. not: names that look right but are another car. to: last year this name means this car. covers: when the complaint figure is for more than this one. */
export const RULES = {
  "Ford F-Series": [
    { name: "Ford F-150", re: /^F-150/, not: /LIGHTNING/, covers: "all F-Series pickups" },
    { name: "Ford F-250 / F-350", re: /^F-[23]50/, covers: "all F-Series pickups" },
  ],
  "Chevrolet Silverado": [
    { name: "Chevrolet Silverado 1500", re: /^SILVERADO( 1500| LD| LT|$)/, covers: "all Silverado pickups" },
    { name: "Chevrolet Silverado 2500 / 3500", re: /^SILVERADO (2500|3500|HD)/, covers: "all Silverado pickups" },
  ],
  "GMC Sierra": [
    { name: "GMC Sierra 1500", re: /^SIERRA( 1500| LIMITED| DENALI| HYBRID|$)/, covers: "all Sierra pickups" },
    { name: "GMC Sierra 2500 / 3500", re: /^SIERRA (2500|3500|HD)/, covers: "all Sierra pickups" },
  ],
  "Ram pickup": [
    { name: "Ram 1500", makes: ["Ram", "Dodge"], re: /^(RAM )?1500/, not: /REV/, covers: "all Ram pickups" },
    { name: "Ram 2500 / 3500", makes: ["Ram", "Dodge"], re: /^(RAM )?[23]500/, covers: "all Ram pickups" },
  ],
  "Ford Mustang": [{ not: /MACH-E/ }],
  "Ford Explorer": [{ not: /SPORT TRAC/ }],
  "Ford Taurus": [{ not: /TAURUS X/ }],
  "Ford C-Max": [{ re: /^(C-MAX|CMAX)/ }],
  "Ford EcoSport": [{ re: /^ECO ?SPORT/ }],
  "Chevrolet Equinox": [{ not: / EV/ }],
  "Chevrolet Blazer": [{ not: / EV/, from: 2019 }],
  "Cadillac Escalade": [{ not: / IQ/ }],
  "GMC Yukon": [{ not: / XL/ }],
  "GMC Yukon XL": [{ re: /^YUKON.* XL/ }],
  "Dodge Charger": [{ not: / EV/ }],
  "Jeep Wagoneer": [{ re: /^WAGONEER( L)?$/ }],
  "Chrysler Town & Country": [{ re: /^TOWN (&|AND) COUNTRY/ }],
  "Toyota Prius": [{ not: /PRIUS [VC]$/ }],
  "Toyota Corolla": [{ not: /MATRIX| IM$/ }],
  "Nissan Rogue": [{ not: /SPORT|SELECT/ }],
  "Nissan Kicks": [{}],
  "Honda Accord": [{ not: /CROSSTOUR/ }],
  "Honda Crosstour": [{ re: /CROSSTOUR/ }],
  "Hyundai Tucson": [{ not: /FUEL CELL/ }],
  "Kia Forte": [{ re: /^FORTE/ }],
  "Kia Sedona": [{ to: 2021 }],
  "Subaru Impreza": [{ not: /WRX/ }],
  "Subaru Crosstrek": [{ re: /CROSSTREK/ }],
  "Mitsubishi Eclipse": [{ not: /CROSS/ }],
  "Mitsubishi Outlander": [{ not: /SPORT/ }],
  "Land Rover Discovery": [{ re: /^(DISCOVERY|LR[34])/, not: /SPORT/ }],
  "Volkswagen Beetle": [{ re: /BEETLE/ }],
  "Volkswagen Golf": [{ re: /^(GOLF|GTI|RABBIT)/ }],
  "Volkswagen Jetta": [{ re: /^(JETTA|GLI)/ }],
  "Lexus ES": [{ re: /^ES/ }],
  "Lexus RX": [{ re: /^RX/ }],
  "Lexus IS": [{ re: /^IS/ }],
  "Lexus GS": [{ re: /^GS/ }],
  "Lexus GX": [{ re: /^GX/ }],
  "Lexus LS": [{ re: /^LS/ }],
  "Lexus NX": [{ re: /^NX/ }],
  "Infiniti G35": [{ re: /^G35/ }],
  "Infiniti G37": [{ re: /^G37/ }],
  "BMW 3 Series": [{ re: /^(3 SERIES|3\d\d[A-Z]|M3|ACTIVEHYBRID 3)/ }],
  "BMW 5 Series": [{ re: /^(5 SERIES|5\d\d[A-Z]|M5|ACTIVEHYBRID 5)/ }],
  "BMW X1": [{ re: /^X1/ }],
  "BMW X3": [{ re: /^X3/ }],
  "BMW X5": [{ re: /^X5/ }],
  "Mercedes-Benz C-Class": [{ re: /^(C-CLASS|C ?\d\d|AMG C ?\d\d)/ }],
  "Mercedes-Benz E-Class": [{ re: /^(E-CLASS|E ?\d\d|AMG E ?\d\d)/ }],
  "Mercedes-Benz S-Class": [{ re: /^(S-CLASS|S ?\d\d|AMG S ?\d\d)/ }],
  "Mercedes-Benz CLA": [{ re: /^(AMG )?CLA/ }],
  "Mercedes-Benz GLA": [{ re: /^(AMG )?GLA/ }],
  "Mercedes-Benz GLK/GLC": [{ name: "Mercedes-Benz GLK / GLC", re: /^(AMG )?GL[KC]/ }],
  "Mercedes-Benz M/GLE": [{ name: "Mercedes-Benz M-Class / GLE", re: /^(AMG )?(M-CLASS|ML|GLE)/ }],
  "Mercedes-Benz GL / GLS": [{ name: "Mercedes-Benz GL / GLS", re: /^(AMG )?(GL-CLASS|GL ?\d|GLS)/ }],
};

/** What shape of car it is, for the ones not on the new-car lot. */
export const SHAPE = {
  small: "Honda Fit, Ford Fiesta, Ford Focus, Chevrolet Cruze, Chevrolet Sonic, Chevrolet Spark, Chevrolet Volt, Chevrolet Bolt, Chevrolet Cobalt, Chevrolet Aveo, Hyundai Accent, Kia Rio, Kia Soul, Kia Forte, Kia Spectra, Mazda3, Dodge Caliber, Dodge Dart, Scion xB, Scion tC, Toyota Yaris, Mitsubishi Mirage, Mitsubishi Lancer, Fiat 500, Suzuki SX4, Mini Cooper, Volkswagen Golf, Volkswagen Beetle, Nissan Versa, Audi A3, Ford C-Max, Honda Insight, Saturn Ion, Hyundai Veloster, Subaru Impreza, Chrysler PT Cruiser, Volvo S40",
  sedan: "Toyota Avalon, Ford Fusion, Ford Taurus, Chevrolet Malibu, Chevrolet Impala, Nissan Maxima, Hyundai Sonata, Hyundai Azera, Hyundai Genesis, Kia Optima, Kia K5, Subaru Legacy, Mazda6, Volkswagen Jetta, Volkswagen Passat, Volkswagen CC, Dodge Charger, Dodge Avenger, Dodge Magnum, Chrysler 200, Chrysler 300, Chrysler Sebring, Lexus ES, Lexus IS, Lexus GS, Lexus LS, BMW 3 Series, BMW 5 Series, Mercedes-Benz C-Class, Mercedes-Benz E-Class, Mercedes-Benz S-Class, Mercedes-Benz CLA, Audi A4, Audi A6, Acura TL, Acura TLX, Acura TSX, Buick LaCrosse, Buick Lucerne, Buick Regal, Buick Verano, Cadillac ATS, Cadillac CTS, Cadillac DTS, Cadillac STS, Cadillac XTS, Ford Crown Victoria, Lincoln MKZ, Lincoln MKS, Lincoln Town Car, Infiniti G35, Infiniti G37, Infiniti Q50, Mercury Grand Marquis, Mercury Milan, Mercury Sable, Mitsubishi Galant, Saab 9-3, Saturn Aura, Tesla Model 3, Tesla Model S, Volvo S60, Volvo S80",
  sport: "Ford Mustang, Chevrolet Camaro, Chevrolet Corvette, Dodge Challenger, Nissan 350Z, Mitsubishi Eclipse, Hyundai Tiburon",
  csuv: "Ford Escape, Ford EcoSport, Jeep Cherokee, Jeep Compass, Jeep Renegade, Jeep Patriot, Jeep Liberty, Chevrolet Trax, Chevrolet HHR, Chevrolet Captiva, Buick Encore, Honda Element, Mazda Tribute, Mercury Mariner, Mitsubishi Outlander Sport, Nissan Juke, Nissan Kicks, Toyota C-HR, Saturn Vue, Acura RDX, BMW X1, Audi Q3, Mercedes-Benz GLA, Lincoln MKC, Volvo XC40, Cadillac XT4, Nissan Rogue, Mazda CX-7, Infiniti QX50, Kia Niro, Dodge Nitro",
  msuv: "Ford Edge, Chevrolet Blazer, Chevrolet Trailblazer, GMC Envoy, Nissan Murano, Nissan Xterra, Toyota FJ Cruiser, Toyota Venza, Cadillac SRX, Cadillac XT5, Honda Crosstour, Lincoln MKX, Lincoln Nautilus, Mitsubishi Endeavor, Hummer H2, Hummer H3, Infiniti FX35, Lexus RX, BMW X3, BMW X5, Porsche Macan, Mercedes-Benz GLK/GLC, Mercedes-Benz M/GLE, Land Rover Range Rover Sport, Land Rover Defender, Tesla Model Y, Volvo XC60, Audi Q5, Lexus NX, Subaru Outback, Mercury Mountaineer",
  suv3: "Ford Flex, Ford Explorer, Ford Expedition, Dodge Journey, Dodge Durango, Mazda CX-9, GMC Yukon, GMC Yukon XL, Chrysler Aspen, Jeep Commander, Jeep Wagoneer, Saturn Outlook, Land Rover Discovery, Mercedes-Benz GL / GLS, Infiniti QX60, Acura MDX, Volvo XC90, Audi Q7, Tesla Model X, Kia Rondo, Toyota Sequoia, Cadillac Escalade, Buick Enclave, Mitsubishi Outlander",
  van: "Dodge Grand Caravan, Chrysler Town & Country, Kia Sedona, Nissan Quest, Mazda5, Chevrolet Uplander",
  truck: "Chevrolet Avalanche, Dodge Dakota, Ford Ranger, Nissan Titan, Ford F-Series, Chevrolet Silverado, GMC Sierra, Ram pickup",
};

/** Used name to new-car id, where the name alone would get it wrong. */
export const NOW = {
  // The new ones share only the name.
  "toyota-c-hr": null, "dodge-charger": null,
  mazda3: "mazda-mazda3", "ford-f-250-f-350": "ford-f-250-super-duty", "chevrolet-silverado-2500-3500": "chevrolet-silverado-hd", "gmc-sierra-2500-3500": "gmc-sierra-hd", "ram-2500-3500": "ram-2500",
  "mercedes-benz-glk-glc": "mercedes-benz-glc", "mercedes-benz-m-class-gle": "mercedes-benz-gle", "mercedes-benz-gl-gls": "mercedes-benz-gls",
};
