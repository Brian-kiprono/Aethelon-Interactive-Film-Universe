export interface ProceduralAssetEntry {
  id: string;
  kind: 'pbr-material-set' | 'shader-material' | 'audio-profile' | 'procedural-geometry';
  worldScope: string;
  description: string;
  guaranteedZeroExternal404: true;
}

/**
 * Verified Manifest of all runtime assets.
 * Every texture, normal map, roughness map, 3D model, and audio soundscape
 * is generated deterministically in-memory via Canvas2D / BufferGeometry / Web Audio API
 * to guarantee zero missing files or external 404 failures across all deployment targets.
 */
export const ASSET_MANIFEST: ProceduralAssetEntry[] = [
  {
    id: 'mat-obsidian-terrazzo',
    kind: 'pbr-material-set',
    worldScope: 'hub',
    description: 'Polished obsidian & brass inlay procedural Canvas2D albedo, normal, and roughness maps.',
    guaranteedZeroExternal404: true,
  },
  {
    id: 'mat-kaelen-basalt',
    kind: 'pbr-material-set',
    worldScope: 'last-frontier',
    description: 'Iron-slate basalt terrain, brushed titanium hull plating, and glowing precursor circuitry.',
    guaranteedZeroExternal404: true,
  },
  {
    id: 'mat-aurelia-stone',
    kind: 'pbr-material-set',
    worldScope: 'forgotten-kingdom',
    description: 'Weathered ashlar limestone, highland moss, pine bark, and waterfall foam shader.',
    guaranteedZeroExternal404: true,
  },
  {
    id: 'mat-sector9-asphalt',
    kind: 'pbr-material-set',
    worldScope: 'city-never-sleeps',
    description: 'Rain-slicked low-roughness asphalt, skyscraper window emissive atlas, and signage canvases.',
    guaranteedZeroExternal404: true,
  },
  {
    id: 'mat-thalassa-seabed',
    kind: 'pbr-material-set',
    worldScope: 'silent-ocean',
    description: 'Caustic-lit sand ripples, fluted submerged marble, and brushed titanium habitat plating.',
    guaranteedZeroExternal404: true,
  },
  {
    id: 'mat-meridian-concrete',
    kind: 'pbr-material-set',
    worldScope: 'final-hour',
    description: 'Cracked highway asphalt, oxidized weathering steel, and dry wildgrass instancing.',
    guaranteedZeroExternal404: true,
  },
  {
    id: 'audio-spatial-synth',
    kind: 'audio-profile',
    worldScope: 'all',
    description: 'Web Audio API harmonic drone, filtered wind/rain/ocean beds, and interaction chimes.',
    guaranteedZeroExternal404: true,
  },
];
