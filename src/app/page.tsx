"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { loadProvinces, findProvinceBoundsAt, type ProvinceFeatureCollection } from "@/lib/provinces";
import Header from "@/components/Header";
import MunicipalityList from "@/components/Sidebar/MunicipalityList";
import DetailPanel from "@/components/Sidebar/DetailPanel";
import ScoreBreakdownView from "@/components/Sidebar/ScoreBreakdownView";
import CompareBar from "@/components/Sidebar/CompareBar";
import MapPane from "@/components/Map/MapPane";
import MapOverlay from "@/components/Map/MapOverlay";
import ComparisonDialog from "@/components/Dialogs/ComparisonDialog";
import ReportDialog from "@/components/Dialogs/ReportDialog";
import ChatDrawer from "@/components/Chat/ChatDrawer";
import LoadingState, { ChatBarDisabled } from "@/components/LoadingState";
import { useMunicipalities, useReassessProvince } from "@/lib/hooks";
import { useResizable } from "@/hooks/useResizable";

type Pane = "list" | "detail" | "breakdown";

export default function Page() {
  const { size: sidebarWidth, startDrag: startSidebarDrag } = useResizable({
    axis: "x",
    defaultSize: 352,
    min: 280,
    max: 560,
    storageKey: "helio:sidebarWidth",
  });
  const { data: municipalities, isLoading, isError, refetch: refetchMunicipalities } = useMunicipalities();
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState<string | null>(null);
  // Picking a province is exactly when stale data would be most visible
  // (a whole province's worth of dots/rows) — refetch immediately instead
  // of waiting on useMunicipalities' 60s poll. Skip the very first render
  // so mounting doesn't double-fetch on top of the initial query.
  const isFirstProvinceRender = useRef(true);
  useEffect(() => {
    if (isFirstProvinceRender.current) {
      isFirstProvinceRender.current = false;
      return;
    }
    refetchMunicipalities();
  }, [province, refetchMunicipalities]);
  useReassessProvince(province, municipalities);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pane, setPane] = useState<Pane>("list");
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportProvince, setReportProvince] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const mapRef = useRef<MapLibreMap | null>(null);
  // MapPane sets mapRef.current inside its MapLibre "load" handler without
  // notifying this component, so reading mapRef.current during render would
  // (a) stay stale until some unrelated state change re-renders Page, and
  // (b) violate the rules of hooks (refs must not be read during render).
  // Mirror the ref into state once it's populated, polling briefly after
  // mount, so MapOverlay gets a fresh, render-safe `map` value without
  // changing MapPane's documented ref-based interface.
  const [mapInstance, setMapInstance] = useState<MapLibreMap | null>(null);
  useEffect(() => {
    if (mapInstance) return;
    let raf: number;
    function check() {
      if (mapRef.current) {
        setMapInstance(mapRef.current);
      } else {
        raf = requestAnimationFrame(check);
      }
    }
    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, [mapInstance]);

  const provincesRef = useRef<ProvinceFeatureCollection | null>(null);
  useEffect(() => {
    loadProvinces().then((fc) => {
      provincesRef.current = fc;
    });
  }, []);

  function toggleCompare(id: number) {
    setCompareIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  function selectMunicipality(id: number) {
    setSelectedId(id);
    setPane("detail");
    const muni = municipalities?.find((m) => m.municipality_id === id);
    const provinces = provincesRef.current;
    if (!muni || muni.lat == null || muni.lon == null || !provinces || !mapRef.current) return;
    const bounds = findProvinceBoundsAt(provinces, muni.lon, muni.lat);
    if (bounds) {
      mapRef.current.fitBounds(bounds, { padding: 60, duration: 500 });
    }
  }

  function resetMapView() {
    setProvince(null);
    setSelectedId(null);
    setPane("list");
  }

  function openReport(fallbackProvince: string | null) {
    setReportProvince(province ?? fallbackProvince);
    setReportOpen(true);
  }

  if (isError) {
    return <p className="p-4 text-sm text-red-700">Failed to load municipalities.</p>;
  }

  const loaded = !isLoading && municipalities != null;

  return (
    <div className="flex h-screen flex-col">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <aside
          className="relative flex flex-col border-r border-[var(--color-hairline)] px-[22px] py-[18px]"
          style={{ width: sidebarWidth }}
        >
          {!loaded ? (
            <LoadingState />
          ) : (
            <>
              {pane === "list" && (
                <MunicipalityList
                  municipalities={municipalities}
                  search={search}
                  onSearchChange={setSearch}
                  province={province}
                  onProvinceChange={setProvince}
                  selectedId={selectedId}
                  onSelect={selectMunicipality}
                  compareIds={compareIds}
                  onToggleCompare={toggleCompare}
                  onCompareIdsChange={setCompareIds}
                  onOpenReport={() => openReport(province)}
                />
              )}
              {pane === "detail" && selectedId != null && (
                <DetailPanel
                  municipalityId={selectedId}
                  onBack={() => setPane("list")}
                  onOpenBreakdown={() => setPane("breakdown")}
                  onOpenReport={() =>
                    openReport(
                      municipalities.find((m) => m.municipality_id === selectedId)?.province ??
                        null
                    )
                  }
                />
              )}
              {pane === "breakdown" && selectedId != null && (
                <ScoreBreakdownView
                  municipalityId={selectedId}
                  municipalityName={
                    municipalities.find((m) => m.municipality_id === selectedId)?.name ?? ""
                  }
                  onBack={() => setPane("detail")}
                />
              )}
              <CompareBar
                compareIds={compareIds}
                onClear={() => setCompareIds([])}
                onOpenCompare={() => setCompareOpen(true)}
              />
            </>
          )}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            onPointerDown={startSidebarDrag}
            className="absolute -right-1 top-0 h-full w-2 cursor-col-resize touch-none"
          />
        </aside>
        <div className="relative mb-11 flex-1 bg-[var(--color-map-ground)]">
          {loaded && (
            <>
              <MapPane
                municipalities={municipalities}
                selectedId={selectedId}
                compareIds={compareIds}
                province={province}
                onSelect={selectMunicipality}
                onProvinceDetected={setProvince}
                mapRef={mapRef}
              />
              <MapOverlay
                map={mapInstance}
                municipalities={municipalities}
                selectedId={selectedId}
                compareIds={compareIds}
                province={province}
                onReset={resetMapView}
              />
            </>
          )}
        </div>
      </div>
      {!loaded ? (
        <ChatBarDisabled />
      ) : (
        <ChatDrawer
          open={chatOpen}
          onToggle={() => setChatOpen((o) => !o)}
          compareIds={compareIds}
          municipalities={municipalities}
          province={province}
          sidebarWidth={sidebarWidth}
        />
      )}
      {loaded && (
        <>
          <ComparisonDialog
            open={compareOpen}
            onClose={() => setCompareOpen(false)}
            municipalities={municipalities.filter((m) => compareIds.includes(m.municipality_id))}
          />
          <ReportDialog
            open={reportOpen && reportProvince != null}
            onClose={() => setReportOpen(false)}
            province={reportProvince}
          />
        </>
      )}
    </div>
  );
}
