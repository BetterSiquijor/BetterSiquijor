import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { generatedJson } from './generated-json.mjs';

const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const csvCell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
const toCsv = (headers, rows) =>
  [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

function featureCentroid(geom) {
  if (!geom) return null;
  if (geom.type === 'Point') return [geom.coordinates[0], geom.coordinates[1]];
  const pts = [];
  const collect = c => {
    if (typeof c[0] === 'number') pts.push(c);
    else for (const child of c) collect(child);
  };
  collect(geom.coordinates || []);
  if (!pts.length) return null;
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  return [
    Number((sx / pts.length).toFixed(6)),
    Number((sy / pts.length).toFixed(6)),
  ];
}

function normalizeOsmFeatures(fc) {
  return fc.features.map(f => {
    const p = f.properties || {};
    const c = featureCentroid(f.geometry);
    const municipality = p.adm3_name
      ? String(p.adm3_name)
          .replace(/\s*\(Capital\)\s*$/i, '')
          .trim()
      : null;
    const osmId = p.id || null;
    let osmUrl = null;
    if (osmId && /^(node|way|relation)\/\d+$/.test(osmId)) {
      osmUrl = `https://www.openstreetmap.org/${osmId}`;
    }
    return {
      id: osmId,
      name: p.name || p.name_en || p.name_latin || null,
      municipality,
      barangay: p.adm4_name || null,
      amenity: p.amenity || null,
      healthcare: p.healthcare || null,
      healthcareSpeciality: p.healthcare_speciality || null,
      historic: p.historic || null,
      heritage: p.heritage || null,
      tourism: p.tourism || null,
      aeroway: p.aeroway || null,
      port: p.port || p.harbour || null,
      operator: p.operator || null,
      operatorType: p.operator_type || null,
      openingHours: p.opening_hours || null,
      website: p.website || null,
      lat: c ? c[1] : null,
      lon: c ? c[0] : null,
      osmUrl,
    };
  });
}

export async function writeBetterGovExtracts() {
  mkdirSync('data/derived', { recursive: true });
  mkdirSync('public/data', { recursive: true });

  // 1. Administrative boundaries (Dataset 23) + offline OSM vector PMTiles (Dataset 42)
  copyFileSync(
    'data/geo/siquijor_boundaries_province.geojson',
    'public/data/siquijor-province-boundary.geojson'
  );
  copyFileSync(
    'data/geo/siquijor_boundaries_municipalities.geojson',
    'public/data/siquijor-municipalities.geojson'
  );
  copyFileSync(
    'data/geo/siquijor_boundaries_barangays.geojson',
    'public/data/siquijor-barangays.geojson'
  );
  copyFileSync(
    'data/geo/siquijor_osm_vector.pmtiles',
    'public/data/siquijor-osm-vector.pmtiles'
  );
  copyFileSync(
    'data/geo/siquijor_osm_vector_manifest.json',
    'public/data/siquijor-osm-vector-manifest.json'
  );

  const provGeo = readJson('data/geo/siquijor_boundaries_province.geojson');
  const muniGeo = readJson(
    'data/geo/siquijor_boundaries_municipalities.geojson'
  );
  const brgyGeo = readJson('data/geo/siquijor_boundaries_barangays.geojson');

  const boundariesSummary = {
    metadata: {
      bettergovDatasetId: 23,
      bettergovDatasetUrl: 'https://data.bettergov.ph/datasets/23',
      license: 'MIT',
      provinceAreaSqKm: provGeo.features[0].properties.areaSqKm,
      municipalityCount: muniGeo.features.length,
      barangayCount: brgyGeo.features.length,
      extractedAt: brgyGeo.metadata.extractedAt,
    },
    municipalities: muniGeo.features.map(f => ({
      ...f.properties,
      geometry: f.geometry,
    })),
    barangaysByPsgc: Object.fromEntries(
      brgyGeo.features.map(f => [
        f.properties.psgc,
        {
          psgc: f.properties.psgc,
          name: f.properties.name,
          municipality: f.properties.municipality,
          areaSqKm: f.properties.areaSqKm,
          densityPerSqKm: f.properties.densityPerSqKm,
          centroidLat: f.properties.centroidLat,
          centroidLon: f.properties.centroidLon,
          bbox: f.properties.bbox,
        },
      ])
    ),
  };
  writeFileSync(
    'data/derived/boundaries-summary.json',
    await generatedJson(boundariesSummary)
  );

  // 2. HOTOSM Complements (Datasets 30, 32, 33, 34, 35) + Critical Facilities (Dataset 26)
  const osmCopies = [
    [
      'data/osm/siquijor_cultural_places.geojson',
      'public/data/cultural-places-osm.geojson',
      'public/data/cultural-places-osm.csv',
    ],
    [
      'data/osm/siquijor_sea_ports.geojson',
      'public/data/sea-ports-osm.geojson',
      'public/data/sea-ports-osm.csv',
    ],
    [
      'data/osm/siquijor_airports.geojson',
      'public/data/airports-osm.geojson',
      'public/data/airports-osm.csv',
    ],
    [
      'data/osm/siquijor_financial_services.geojson',
      'public/data/financial-services-osm.geojson',
      'public/data/financial-services-osm.csv',
    ],
    [
      'data/osm/siquijor_health_facilities.geojson',
      'public/data/health-facilities-osm.geojson',
      'public/data/health-facilities-osm.csv',
    ],
  ];

  const osmLayersSummary = {
    metadata: {
      extractedAt: '2027-01-01',
      license: 'ODC-ODbL 1.0',
    },
  };

  for (const [src, pubGeo, pubCsv] of osmCopies) {
    copyFileSync(src, pubGeo);
    const fc = readJson(src);
    const items = normalizeOsmFeatures(fc);
    writeFileSync(
      pubCsv,
      toCsv(
        [
          'osm_id',
          'name',
          'municipality',
          'barangay',
          'amenity',
          'healthcare',
          'speciality',
          'historic',
          'tourism',
          'aeroway',
          'operator',
          'lat',
          'lon',
          'osm_url',
        ],
        items.map(i => [
          i.id,
          i.name,
          i.municipality,
          i.barangay,
          i.amenity,
          i.healthcare,
          i.healthcareSpeciality,
          i.historic,
          i.tourism,
          i.aeroway,
          i.operator,
          i.lat,
          i.lon,
          i.osmUrl,
        ])
      )
    );
    const key = src.includes('cultural')
      ? 'culturalPlaces'
      : src.includes('sea_ports')
        ? 'seaPorts'
        : src.includes('airports')
          ? 'airports'
          : src.includes('financial')
            ? 'financialServices'
            : 'healthFacilities';
    osmLayersSummary[key] = {
      datasetId: fc.metadata.bettergovDatasetId,
      datasetUrl: fc.metadata.bettergovDatasetUrl,
      featureCount: items.length,
      namedCount: items.filter(i => i.name).length,
      items,
    };
  }

  const crit = readJson('data/records/critical-facilities.json');
  copyFileSync(
    'data/records/critical-facilities.json',
    'public/data/critical-facilities.json'
  );
  writeFileSync(
    'public/data/critical-facilities.csv',
    toCsv(
      [
        'type',
        'amenity',
        'name',
        'municipality',
        'barangay',
        'barangay_psgc',
        'osm_id',
        'lat',
        'lon',
      ],
      crit.facilities.map(f => [
        f.type,
        f.amenity,
        f.name,
        f.municipality,
        f.barangay,
        f.barangayPsgc,
        f.osmId,
        f.lat,
        f.lon,
      ])
    )
  );
  osmLayersSummary.criticalFacilities = {
    datasetId: 26,
    datasetUrl: 'https://data.bettergov.ph/datasets/26',
    recordCount: crit.facilities.length,
    typeCounts: crit.metadata.typeCounts,
  };
  writeFileSync(
    'data/derived/osm-layers.json',
    await generatedJson(osmLayersSummary)
  );

  // 3. Building-level NOAH Hazard Exposure (Dataset 40 x Dataset 22)
  const bldgExp = readJson('data/hazards/siquijor_building_exposure.json');
  copyFileSync(
    'data/hazards/siquijor_building_exposure.json',
    'public/data/noah-building-exposure.json'
  );
  writeFileSync(
    'public/data/noah-building-exposure.csv',
    toCsv(
      [
        'psgc',
        'barangay',
        'municipality',
        'population_2024',
        'mapped_buildings',
        'footprint_area_sqm',
        'any_hazard',
        'pct_any_hazard',
        'landslide_low',
        'landslide_medium',
        'landslide_high',
        'ssa1',
        'ssa2',
        'ssa3',
        'ssa4',
        'ssa4_high',
      ],
      bldgExp.byBarangay.map(b => [
        b.psgc,
        b.barangay,
        b.municipality,
        b.population2024,
        b.totalBuildings,
        b.totalAreaSqm,
        b.anyHazard,
        b.pctAnyHazard,
        b.landslideLow,
        b.landslideMedium,
        b.landslideHigh,
        b.ssa1,
        b.ssa2,
        b.ssa3,
        b.ssa4,
        b.ssa4High,
      ])
    )
  );

  // 4. COA Audits (Dataset 45)
  const coa = readJson('data/records/coa-audits.json');
  copyFileSync('data/records/coa-audits.json', 'public/data/coa-audits.json');
  writeFileSync(
    'public/data/coa-lgu-financials.csv',
    toCsv(
      [
        'fiscal_year',
        'lgu_name',
        'lgu_type',
        'psgc',
        'accounting_standard',
        'assets_php',
        'liabilities_php',
        'equity_php',
        'revenue_php',
        'expenses_php',
        'surplus_deficit_php',
        'cash_ending_php',
        'source_file',
        'source_page',
      ],
      coa.lguFinancialProfiles.map(r => [
        r.fiscalYear,
        r.lguName,
        r.lguType,
        r.psgc,
        r.accountingStandard,
        r.assetsPhp,
        r.liabilitiesPhp,
        r.equityPhp,
        r.revenuePhp,
        r.expensesPhp,
        r.surplusDeficitPhp,
        r.cashEndingPhp,
        r.sourceFile,
        r.sourcePage,
      ])
    )
  );
  writeFileSync(
    'public/data/coa-audit-opinions.csv',
    toCsv(
      [
        'fiscal_year',
        'lgu_name',
        'lgu_type',
        'psgc',
        'audit_opinion',
        'raw_lgu_name',
        'source_file',
        'source_page',
      ],
      coa.auditOpinions.map(r => [
        r.fiscalYear,
        r.lguName,
        r.lguType,
        r.psgc,
        r.auditOpinion,
        r.rawLguName,
        r.sourceFile,
        r.sourcePage,
      ])
    )
  );
  writeFileSync(
    'public/data/coa-audit-findings.csv',
    toCsv(
      [
        'finding_id',
        'fiscal_year',
        'lgu_name',
        'lgu_type',
        'psgc',
        'audit_opinion',
        'category',
        'amount_mentioned_php',
        'finding_text',
        'source_file',
        'source_page',
      ],
      coa.auditFindings.map(r => [
        r.findingId,
        r.fiscalYear,
        r.lguName,
        r.lguType,
        r.psgc,
        r.auditOpinion,
        r.category,
        r.amountMentionedPhp,
        r.findingText,
        r.sourceFile,
        r.sourcePage,
      ])
    )
  );

  // 5. DPWH Projects & Flood Control (Datasets 19 & 2)
  const dpwh = readJson('data/records/dpwh-projects.json');
  copyFileSync(
    'data/records/dpwh-projects.json',
    'public/data/dpwh-projects.json'
  );
  writeFileSync(
    'public/data/dpwh-projects.csv',
    toCsv(
      [
        'contract_id',
        'infra_year',
        'municipality',
        'barangay',
        'category',
        'status',
        'progress_pct',
        'budget_php',
        'amount_paid_php',
        'contractor',
        'start_date',
        'completion_date',
        'is_flood_control',
        'in_flood_dashboard',
        'lat',
        'lon',
        'description',
      ],
      dpwh.projects.map(p => [
        p.contractId,
        p.infraYear,
        p.municipality,
        p.barangay,
        p.categoryGroup,
        p.status,
        p.progressPct,
        p.budgetPhp,
        p.amountPaidPhp,
        p.contractor,
        p.startDate,
        p.completionDate,
        p.isFloodControl,
        p.inFloodControlDashboard,
        p.lat,
        p.lon,
        p.description,
      ])
    )
  );
  const dpwhGeo = {
    type: 'FeatureCollection',
    metadata: {
      bettergovDatasetIds: [19, 2],
      featureCount: dpwh.projects.filter(p => p.lat !== null && p.lon !== null)
        .length,
    },
    features: dpwh.projects
      .filter(p => p.lat !== null && p.lon !== null)
      .map(p => ({
        type: 'Feature',
        properties: {
          contractId: p.contractId,
          infraYear: p.infraYear,
          municipality: p.municipality,
          barangay: p.barangay,
          category: p.categoryGroup,
          status: p.status,
          budgetPhp: p.budgetPhp,
          contractor: p.contractor,
          isFloodControl: p.isFloodControl,
          description: p.description,
        },
        geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
      })),
  };
  writeFileSync(
    'public/data/dpwh-projects.geojson',
    JSON.stringify(dpwhGeo) + '\n'
  );
  writeFileSync(
    'data/derived/dpwh-summary.json',
    await generatedJson({ metadata: dpwh.metadata, summary: dpwh.summary })
  );

  // 6. BIR Zonal Values (Dataset 17) & BIR Collections (Dataset 8)
  const zonal = readJson('data/records/zonal-values.json');
  copyFileSync(
    'data/records/zonal-values.json',
    'public/data/zonal-values.json'
  );
  writeFileSync(
    'public/data/zonal-values.csv',
    toCsv(
      [
        'municipality',
        'municipality_code',
        'barangay_code',
        'barangay_name',
        'zone_label',
        'street_subdivision',
        'vicinity',
        'classification',
        'land_group',
        'value_php_per_sqm',
        'rdo',
        'department_order',
      ],
      zonal.entries.map(e => [
        e.municipality,
        e.municipalityCode,
        e.barangayCode,
        e.barangayName,
        e.zoneLabel,
        e.street,
        e.vicinity,
        e.classification,
        e.landGroup,
        e.valuePhpPerSqm,
        e.rdo,
        e.departmentOrder,
      ])
    )
  );
  writeFileSync(
    'data/derived/zonal-summary.json',
    await generatedJson({
      metadata: zonal.metadata,
      byMunicipality: zonal.byMunicipality,
      byBarangayByPsgc: Object.fromEntries(
        zonal.byBarangay.map(b => [b.psgc, b])
      ),
    })
  );

  const birCol = readJson('data/records/bir-collections.json');
  copyFileSync(
    'data/records/bir-collections.json',
    'public/data/bir-collections.json'
  );
  writeFileSync(
    'public/data/bir-collections.csv',
    toCsv(
      ['reported_area', 'period_type', 'year', 'month', 'amount_php_million'],
      [
        ...birCol.annualSeries.map(a => [
          birCol.metadata.reportedAreaLabel,
          'annual',
          a.year,
          '',
          a.amountPhpMillion,
        ]),
        ...birCol.monthly2025.map(m => [
          birCol.metadata.reportedAreaLabel,
          'monthly',
          2025,
          m.label,
          m.amountPhpMillion,
        ]),
      ]
    )
  );

  // 7. Open PhilGEPS Procurement (Dataset 5)
  const procSum = readJson('data/records/procurement-summary.json');
  const procAwards = readJson('data/records/procurement-awards.json');
  copyFileSync(
    'data/records/procurement-summary.json',
    'public/data/procurement-summary.json'
  );
  copyFileSync(
    'data/records/procurement-awards.json',
    'public/data/procurement-awards.json'
  );
  writeFileSync(
    'public/data/procurement-awards.csv',
    toCsv(
      [
        'award_ref',
        'bid_ref',
        'year',
        'award_date',
        'entity',
        'scope',
        'awardee',
        'classification',
        'mode',
        'abc_php',
        'contract_amount_php',
        'title',
      ],
      procAwards.awards.map(a => [
        a.awardRef,
        a.bidRef,
        a.year,
        a.awardDate,
        a.entity,
        a.scope,
        a.awardee,
        a.classification,
        a.mode,
        a.abcPhp,
        a.contractAmountPhp,
        a.title,
      ])
    )
  );

  // 8. Elections (Datasets 25 & 3) & Open Congress (Dataset 4)
  const elections = readJson('data/records/elections.json');
  copyFileSync('data/records/elections.json', 'public/data/elections.json');
  writeFileSync(
    'public/data/election-winners.csv',
    toCsv(
      ['year', 'position', 'municipality', 'full_name', 'party', 'sex'],
      elections.winners.map(w => [
        w.year,
        w.position,
        w.municipality || 'Province-wide / Lone District',
        w.fullName,
        w.party,
        w.sex,
      ])
    )
  );
  writeFileSync(
    'public/data/election-votes.csv',
    toCsv(
      [
        'year',
        'position',
        'municipality',
        'district',
        'rank',
        'candidate_name',
        'party',
        'votes',
        'percentage',
      ],
      elections.localVotes.map(v => [
        v.year,
        v.position,
        v.municipality || 'Province-wide / Lone District',
        v.district,
        v.rank,
        v.candidateName,
        v.party,
        v.votes,
        v.percentage,
      ])
    )
  );

  const congress = readJson('data/records/congress-bills.json');
  copyFileSync(
    'data/records/congress-bills.json',
    'public/data/congress-bills.json'
  );
  writeFileSync(
    'public/data/congress-bills.csv',
    toCsv(
      [
        'congress',
        'chamber',
        'bill_number',
        'date_filed',
        'status',
        'republic_act',
        'authors',
        'title',
        'official_url',
        'source_url',
      ],
      congress.bills.map(b => [
        b.congress,
        b.chamber,
        b.billNumber,
        b.dateFiled,
        b.status,
        b.republicAct,
        b.authorsRaw,
        b.title,
        b.officialPermalink,
        b.sourceUrl,
      ])
    )
  );

  // Copy BetterGov source register
  copyFileSync(
    'data/sources/bettergov-sources.json',
    'public/data/bettergov-sources.json'
  );

  return {
    boundariesSummary,
    osmLayersSummary,
    bldgExp,
    coa,
    dpwh,
    zonal,
    birCol,
    procSum,
    elections,
    congress,
  };
}
