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
  rather than drawn in the wrong place.
- **Feature tables** are drawn with `VectorTileLayer` from `@mapconductor/react-vectortile`, with a
  source that names the file as `geopackage://…` (below). Tables in longitude/latitude (WGS 84,
  JGD2011, ETRS89, …) or Web Mercator are shown; another system is reported rather than drawn in
  the wrong place. Vector tile tables (the MVT extension) are not shown yet.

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

## Feature tables

```tsx
import { VectorTileLayer } from '@mapconductor/react-vectortile';

const style = {
  version: 8,
  sources: { gpkg: { type: 'vector', url: 'geopackage://https://example.com/city.gpkg' } },
  layers: [
    { id: 'buildings', type: 'fill', source: 'gpkg', 'source-layer': 'building',
      paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.5 } },
    { id: 'roads', type: 'line', source: 'gpkg', 'source-layer': 'road',
      paint: { 'line-color': '#ffffff', 'line-width': 2 } },
  ],
};

<VectorTileLayer style={style} />
```

Every feature table is a source layer named after the table, with its columns as attributes and its
rowid as the feature id. Tiles are cut in the browser as the map asks for them: a tile reads the
table's R-tree and the rows it finds, nothing else, so a remote file is never read whole. A table
without an R-tree is read whole once. A table too dense for one tile to hold its rows at a shallow
zoom (about 16k rows a tile) starts at a deeper zoom; the style's `minzoom` on the source overrides
that. A relative location (`geopackage:///data/city.gpkg`) is read against the page.

To read features yourself -- for a handful, as markers -- `GeoPackage.featureTable(name).features(bounds)`
in `@mapconductor/js-sdk-core` gives GeoJSON-shaped features in longitude/latitude.
