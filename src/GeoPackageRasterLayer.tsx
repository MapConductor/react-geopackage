import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    LocalTileServer,
    TileScheme,
    TileServerRegistry,
    createRasterLayerState,
    type RasterLayerState,
} from '@mapconductor/js-sdk-core';
import { RasterLayer } from '@mapconductor/js-sdk-react';
import { OpenedGeoPackage } from '@mapconductor/js-geopackage';

export interface GeoPackageRasterLayerProps {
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
export function GeoPackageRasterLayer({
    url,
    table,
    headers,
    tileSize,
    opacity = 1,
    visible = true,
    zIndex = 0,
    attribution,
    onError,
}: GeoPackageRasterLayerProps): React.ReactElement | null {
    const tileServer = useMemo(() => TileServerRegistry.get(), []);
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;
    // Content, not identity: headers written inline are a new object every
    // render, and reopening the file on each would refetch it.
    const headersKey = JSON.stringify(headers ?? {});

    const [opened, setOpened] = useState<OpenedGeoPackage | null>(null);

    useEffect(() => {
        let cancelled = false;
        let registered: string | null = null;
        setOpened(null);
        (async () => {
            const next = await OpenedGeoPackage.open(
                url,
                JSON.parse(headersKey) as Record<string, string>,
                table,
                tileSize,
                attribution,
            );
            if (cancelled) return;
            // `/__tiles/` URLs only resolve while the tile service worker
            // controls the page, so the layer waits for it.
            if (LocalTileServer.isServiceWorkerSupported()) {
                tileServer.startServiceWorker('/tile-sw.js');
                await tileServer.waitForController();
                if (cancelled) return;
            }
            tileServer.register(next.routeId, next.provider);
            registered = next.routeId;
            setOpened(next);
        })().catch((error: unknown) => {
            if (!cancelled) onErrorRef.current?.(error);
        });
        return () => {
            cancelled = true;
            if (registered) tileServer.unregister(registered);
        };
    }, [url, table, headersKey, tileSize, attribution, tileServer]);

    // Read when the layer state is made, so it never appears at the wrong
    // opacity, then pushed onto it by the effect below.
    const appearance = useRef({ opacity, visible, zIndex });
    appearance.current = { opacity, visible, zIndex };

    const state = useMemo<RasterLayerState | null>(() => {
        if (!opened) return null;
        return createRasterLayerState({
            id: opened.routeId,
            source: {
                type: 'UrlTemplate',
                template: tileServer.urlTemplate({ routeId: opened.routeId, tileSize: opened.tileSize }),
                tileSize: opened.tileSize,
                minZoom: opened.minZoom,
                maxZoom: opened.maxZoom,
                attributionRules: opened.attribution ? [{ attribution: opened.attribution }] : [],
                scheme: TileScheme.XYZ,
            },
            opacity: clamp(appearance.current.opacity),
            visible: appearance.current.visible,
            zIndex: appearance.current.zIndex,
        });
    }, [opened, tileServer]);

    useEffect(() => {
        if (!state) return;
        state.opacity = clamp(opacity);
        state.visible = visible;
        state.zIndex = zIndex;
    }, [state, opacity, visible, zIndex]);

    return state ? <RasterLayer state={state} /> : null;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
