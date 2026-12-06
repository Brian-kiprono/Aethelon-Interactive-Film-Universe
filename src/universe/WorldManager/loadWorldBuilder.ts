import type { BuiltWorldScene, SceneId, WorldSceneContext } from '../../types/universe';

export type WorldBuilderFn = (ctx: WorldSceneContext) => BuiltWorldScene;

/**
 * Lazy dynamic-import loader for world-level code splitting.
 * Only the Astral Archive Hub or the currently active world is imported and instantiated.
 */
export async function loadWorldBuilder(sceneId: SceneId): Promise<WorldBuilderFn> {
  switch (sceneId) {
    case 'hub': {
      const mod = await import('../UniverseHub/buildHubScene');
      return mod.buildHubScene;
    }
    case 'last-frontier': {
      const mod = await import('../../worlds/last-frontier/buildLastFrontier');
      return mod.buildLastFrontierScene;
    }
    case 'forgotten-kingdom': {
      const mod = await import('../../worlds/forgotten-kingdom/buildForgottenKingdom');
      return mod.buildForgottenKingdomScene;
    }
    case 'city-never-sleeps': {
      const mod = await import('../../worlds/city-never-sleeps/buildCityNeverSleeps');
      return mod.buildCityNeverSleepsScene;
    }
    case 'silent-ocean': {
      const mod = await import('../../worlds/silent-ocean/buildSilentOcean');
      return mod.buildSilentOceanScene;
    }
    case 'final-hour': {
      const mod = await import('../../worlds/final-hour/buildFinalHour');
      return mod.buildFinalHourScene;
    }
  }
}
