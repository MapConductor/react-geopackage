# @mapconductor/react-geopackage

[GeoPackage](https://www.geopackage.org/) tile support for the MapConductor React SDK. A
GeoPackage is a SQLite file; it is read here a page at a time with HTTP `Range` requests, so a
remote one can be any size and is never downloaded whole. The reader is `GeoPackage` in
`@mapconductor/js-sdk-core`, with its own read-only SQLite reader -- no WebAssembly, no
third-party code.

- **Tile tables** (PNG, JPEG, WebP) in Web Mercator are shown with `GeoPackageRasterLayer` inside
  any provider map view (`react-for-googlemaps`, `react-for-maplibre`, `react-for-leaflet`, …).
  The tiles are handed to the map through MapConductor's local tile server, as they are stored.
- Tiles in another projection (EPSG:4326, a national grid, …) are refused through `onError`
  rather than drawn in the wrong place. Feature tables and vector tiles are not shown yet.

React Native support is not yet available — this package is web-only for now.

## Install

```bash
npm install @mapconductor/react-geopackage
```

## Raster layer

```tsx
import { GeoPackageRasterLayer } from '@mapconductor/react-geopackage';

<MapLibreMapView state={state}>
  <GeoPackageRasterLayer url="https://example.com/aerial.gpkg" />
</MapLibreMapView>
```

| Prop | Default | |
|---|---|---|
| `url` | — | the file's URL (absolute, or relative to the page) |
| `table` | the first tile table in `gpkg_contents` | the tile table to show |
| `headers` | — | sent with every request for the file |
| `tileSize` | the table's `tile_width` | the tiles' width in pixels |
| `opacity` / `visible` / `zIndex` | `1` / `true` / `0` | |
| `attribution` | — | the credit to show (a GeoPackage carries none) |
| `onError` | — | told when the file cannot be opened or its table cannot be shown |

The layer uses the zoom levels that line up with the Web Mercator XYZ grid: every level of a
GDAL `TILING_SCHEME=GoogleMapsCompatible` file, and the aligned levels of a pyramid fitted to its
data. Where the table has no tile, the map gets a transparent one; a read that fails is retried.

The server has to answer `Range` requests and allow them cross-origin (CORS, with the `Range`
request header and the `ETag` response header allowed). Most object stores and CDNs do.

To make a suitable file with GDAL:

```shell
# An alpha band keeps the edges of the image transparent rather than black.
gdalbuildvrt -addalpha input.vrt input.tif
gdal_translate -of GPKG input.vrt output.gpkg -co TILING_SCHEME=GoogleMapsCompatible -co TILE_FORMAT=AUTO
gdaladdo output.gpkg 2 4 8 16
```
