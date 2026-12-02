/**
 * Camera-motion quality steps for the city engine.
 *
 * Scenery stays drawn at every level so trees, gardens, lamps, benches and vehicles
 * never pop out while panning or zooming (day or night). The governor may only lower
 * the pixel ratio, freeze traffic, and swap to low-detail buildings.
 *
 * @param {number} [level=0] 0 = full, 1 = freeze traffic, 2 = also lower DPR, 3 = also low-detail buildings
 */
export function motionQuality(level = 0) {
  const lv = Math.max(0, Math.min(3, Number(level) || 0));
  return {
    trafficFrozen: lv >= 1,
    trafficVisible: true,
    vehiclesVisible: true,
    detailVisible: true,
    lampsVisible: true,
    lowPixelRatio: lv >= 2,
    lowDetailBuildings: lv >= 3,
  };
}
