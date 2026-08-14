"use client";

import { useState } from "react";
import Legend from "@/components/Legend";
import MunicipalityMap from "@/components/Map";
import MunicipalityTable from "@/components/MunicipalityTable";
import DetailPanel from "@/components/DetailPanel";
import Chat from "@/components/Chat";
import { useMunicipalities } from "@/lib/hooks";

export default function Page() {
  const { data: municipalities, isLoading, isError } = useMunicipalities();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  return (
    <main className="flex min-h-screen flex-col gap-6 p-4 lg:flex-row">
      <section className="lg:flex-[3]">
        <h1 className="mb-2 text-2xl font-bold">☀️ Helio Solar Opportunity Map</h1>
        <Legend />
        {isLoading && <p className="text-sm text-gray-600">Loading municipalities…</p>}
        {isError && <p className="text-sm text-red-700">Failed to load municipalities.</p>}
        {municipalities && (
          <>
            <MunicipalityMap
              municipalities={municipalities}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <hr className="my-4" />
            <h2 className="mb-2 text-lg font-semibold">Province filter &amp; search</h2>
            <MunicipalityTable
              municipalities={municipalities}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
            <hr className="my-4" />
            <h2 className="mb-2 text-lg font-semibold">Drill into a municipality</h2>
            {selectedId != null ? (
              <DetailPanel municipalityId={selectedId} />
            ) : (
              <p className="text-sm text-gray-600">Select a municipality on the map or table above.</p>
            )}
          </>
        )}
      </section>
      <section className="lg:flex-[1.3]">
        <Chat />
      </section>
    </main>
  );
}
