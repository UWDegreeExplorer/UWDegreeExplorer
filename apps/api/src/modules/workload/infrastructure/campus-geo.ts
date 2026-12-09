import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { logger } from "../../../shared/infrastructure/logger";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- GEOLOCATION LOGIC ---

interface Building {
  code: string;
  floors: string[];
  coord: [number, number];
}

interface GraphNode {
  [neighbor: string]: number;
}

interface Graph {
  [node: string]: GraphNode;
}

let buildings: Building[] = [];
let graph: Graph = {};

const WALKING_SPEED = 1.25; // m/s
const FLOOR_COST = 14; // seconds per floor

export function initGeoData() {
  try {
    const potentialPaths = [
      path.join(__dirname, "geo"), // Source layout
      path.join(process.cwd(), "apps/api/src/modules/workload/infrastructure/geo"), // Repo root cwd
      path.join(process.cwd(), "src/modules/workload/infrastructure/geo"), // apps/api cwd (bundled dist)
    ];

    let geoDir = potentialPaths.find(p => fs.existsSync(p));
    if (!geoDir) {
      logger.error("Workload analyzer could not find geo assets directory");
      return;
    }

    const buildingsPath = path.join(geoDir, "buildings.json");
    const pathsPath = path.join(geoDir, "paths.json");

    if (fs.existsSync(buildingsPath) && fs.existsSync(pathsPath)) {
      logger.debug({ geoDir }, "Loading campus geo data");
      const buildingsData = JSON.parse(fs.readFileSync(buildingsPath, "utf-8"));
      const pathsData = JSON.parse(fs.readFileSync(pathsPath, "utf-8"));

      // Load buildings
      buildings = buildingsData.features
        .filter((f: any) => f.properties.type === "building")
        .map((f: any) => ({
          code: f.properties.building.buildingCode.toUpperCase(),
          floors: f.properties.building.floors,
          coord: f.geometry.coordinates as [number, number],
        }));

      // Build Graph
      pathsData.features.forEach((f: any) => {
        if (f.geometry.type === "LineString") {
          const coords = f.geometry.coordinates;
          for (let i = 0; i < coords.length - 1; i++) {
            const p1 = coords[i].join(",");
            const p2 = coords[i + 1].join(",");
            const dist = getDistance(coords[i], coords[i + 1]);
            const weight = dist / WALKING_SPEED;

            if (!graph[p1]) graph[p1] = {};
            if (!graph[p2]) graph[p2] = {};
            graph[p1][p2] = weight;
            graph[p2][p1] = weight;
          }
        }
      });
    }
  } catch (err) {
    logger.error({ err }, "Failed to initialize geo data");
  }
}

function getDistance(c1: [number, number], c2: [number, number]) {
  const R = 6371000;
  const phi1 = (c1[1] * Math.PI) / 180;
  const phi2 = (c2[1] * Math.PI) / 180;
  const dphi = ((c2[1] - c1[1]) * Math.PI) / 180;
  const dlambda = ((c2[0] - c1[0]) * Math.PI) / 180;
  const a =
    Math.sin(dphi / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dlambda / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findBestCoord(code: string, floor: string): [number, number] | null {
  const b = buildings.find((b) => b.code === code && b.floors.includes(floor));
  if (b) return b.coord;
  const bAnyFloor = buildings.find((b) => b.code === code);
  return bAnyFloor ? bAnyFloor.coord : null;
}

// Simple Dijkstra
function dijkstra(start: string, end: string): number {
  const distances: { [key: string]: number } = {};
  const visited = new Set<string>();
  const pq: [number, string][] = [[0, start]];

  distances[start] = 0;

  while (pq.length > 0) {
    pq.sort((a, b) => a[0] - b[0]);
    const [dist, current] = pq.shift()!;

    if (current === end) return dist;
    if (visited.has(current)) continue;
    visited.add(current);

    const neighbors = graph[current] || {};
    for (const neighbor in neighbors) {
      const newDist = dist + neighbors[neighbor];
      if (!distances[neighbor] || newDist < distances[neighbor]) {
        distances[neighbor] = newDist;
        pq.push([newDist, neighbor]);
      }
    }
  }
  return Infinity;
}

export function getWalkingTime(sCode: string, sFloor: string, eCode: string, eFloor: string): number {
  sCode = sCode.toUpperCase().trim();
  eCode = eCode.toUpperCase().trim();

  // Special cases for St. Jerome's / Renison / CMH
  const specials = new Set(["REN", "SJ1", "SJ2"]);
  if (specials.has(sCode) || specials.has(eCode)) {
    const other = specials.has(sCode) ? eCode : sCode;
    if (other === "CMH") return 18;
    if (["SCH", "TC", "CPH", "RCH", "DC", "E2", "E7", "E5"].includes(other)) return 12;
    return 8;
  }

  const c1 = findBestCoord(sCode, sFloor);
  const c2 = findBestCoord(eCode, eFloor);
  if (!c1 || !c2) return 9;

  try {
    const nodes = Object.keys(graph);
    if (nodes.length === 0) {
      logger.warn("Campus geo graph is empty, using fallback walking time");
      return 9;
    }

    const n1 = nodes.reduce((a, b) => {
      const ca = a.split(",").map(Number) as [number, number];
      const cb = b.split(",").map(Number) as [number, number];
      return getDistance(c1, ca) < getDistance(c1, cb) ? a : b;
    }, nodes[0]);

    const n2 = nodes.reduce((a, b) => {
      const ca = a.split(",").map(Number) as [number, number];
      const cb = b.split(",").map(Number) as [number, number];
      return getDistance(c2, ca) < getDistance(c2, cb) ? a : b;
    }, nodes[0]);

    const travelSeconds = dijkstra(n1, n2);
    if (travelSeconds === Infinity) return 9;

    const floorDiff = Math.abs(parseFloat(sFloor) - parseFloat(eFloor)) || 0;
    const totalSeconds = travelSeconds + floorDiff * FLOOR_COST;
    return Math.round((totalSeconds / 60) * 100) / 100;
  } catch (err) {
    return 9;
  }
}
