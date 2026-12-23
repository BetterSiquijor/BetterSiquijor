import updateMapsData from '../../data/records/update-maps.json';

export type LatLon = [number, number];

export type DetourRouteId =
  'heavy-equipment' | 'to-siquijor-town' | 'to-airport-san-juan';

export interface DetourRoute {
  id: DetourRouteId;
  color: string;
  weight: number;
  enName: string;
  cebName: string;
  enShort: string;
  cebShort: string;
  enDirection: string;
  cebDirection: string;
  enSummary: string;
  cebSummary: string;
  segments: LatLon[][];
}

export interface DetourLandmark {
  id: string;
  step: number;
  name: string;
  cebName: string;
  landmark: string;
  cebLandmark: string;
  lat: number;
  lon: number;
  routes: DetourRouteId[];
  enAction: string;
  cebAction: string;
  enInstruction: string;
  cebInstruction: string;
}

export interface ReferencePoint {
  id: string;
  name: string;
  cebName: string;
  subtitle: string;
  lat: number;
  lon: number;
  osmId?: string;
}

export interface DumanhogDetourData {
  updateId: string;
  projectCode: string;
  bridgeId: string;
  effectiveDate: string;
  sourceName: string;
  sourceUrl: string;
  closedBridge: {
    id: string;
    name: string;
    cebName: string;
    location: string;
    cebLocation: string;
    lat: number;
    lon: number;
    plusCode: string;
    enStatus: string;
    cebStatus: string;
    closedSegment: LatLon[];
  };
  routes: DetourRoute[];
  landmarks: DetourLandmark[];
  referencePoints: ReferencePoint[];
}

export interface UpdateLocation {
  updateId: string;
  guideSlug: string | null;
  name: string;
  cebName: string;
  municipality: string;
  barangay: string;
  lat: number;
  lon: number;
  color: string;
  hasDetourOverlay?: boolean;
  coordinateSource: string;
  cebCoordinateSource: string;
  osmUrl: string;
  enPinSummary: string;
  cebPinSummary: string;
  nearbyReferences: ReferencePoint[];
}

export const UPDATE_MAPS_REVIEWED_AT: string = updateMapsData.reviewedAt;

export const UPDATE_MAPS_COORDINATE_NOTES = updateMapsData.coordinateNotes;

export const DUMANHOG_DETOUR: DumanhogDetourData =
  updateMapsData.dumanhogDetour as DumanhogDetourData;

export const UPDATE_LOCATIONS: UpdateLocation[] =
  updateMapsData.updateLocations as UpdateLocation[];

export const UPDATE_LOCATION_BY_ID: Record<string, UpdateLocation> =
  Object.fromEntries(UPDATE_LOCATIONS.map(loc => [loc.updateId, loc]));

export const UPDATE_LOCATION_BY_GUIDE_SLUG: Record<string, UpdateLocation> =
  Object.fromEntries(
    UPDATE_LOCATIONS.filter(loc => Boolean(loc.guideSlug)).map(loc => [
      loc.guideSlug as string,
      loc,
    ])
  );
