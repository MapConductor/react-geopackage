import React from 'react';
export { GeoPackageTileProvider } from '@mapconductor/js-geopackage';

interface GeoPackageRasterLayerProps {
    /** Where the GeoPackage is: an `http(s)://` URL, or a path on this site. */
    url: string;
    /** The tile table to show; left out, the first one in `gpkg_contents`. */
    table?: string;
    /** Sent with every request for the file, for auth tokens. */
    headers?: Record<string, string>;
    /** The tiles' width in pixels; left out, the table's own `tile_width`. */
    tileSize?: number;
    opacity?: number;
    visible?: boolean;
    zIndex?: number;
    /** The credit to show; a GeoPackage carries none of its own. */
    attribution?: string;
    /** Told when the file cannot be opened or its table cannot be shown. */
    onError?: (error: unknown) => void;
}
/**
 * Shows a tile table of a GeoPackage (PNG, JPEG or WebP tiles in Web
 * Mercator) as a raster layer.
 *
 * Works on every map: the file is read here and its tiles are handed to the
 * map through the local tile server, like any other raster layer. The file is
 * SQLite, read a page at a time with HTTP `Range` requests, so a remote one
 * can be any size; the server has to support ranges (and expose `ETag` to
 * CORS).
 *
 * ```tsx
 * <GeoPackageRasterLayer url="https://example.com/aerial.gpkg" />
 * ```
 *
 * Tiles in another projection (EPSG:4326, say) are refused through
 * `onError`, not drawn in the wrong place.
 *
 * react-pmtiles' `PMTilesRasterLayer` is the same component for PMTiles.
 */
declare function GeoPackageRasterLayer({ url, table, headers, tileSize, opacity, visible, zIndex, attribution, onError, }: GeoPackageRasterLayerProps): React.ReactElement | null;

export { GeoPackageRasterLayer };
export type { GeoPackageRasterLayerProps };
