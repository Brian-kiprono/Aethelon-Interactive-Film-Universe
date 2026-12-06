import { X } from 'lucide-react';
import { WORLD_MAP } from '../../data/worlds';
import { useUniverseStore } from '../../stores/useUniverseStore';

export function StoryInspectionModal() {
  const entity = useUniverseStore((s) => s.inspectedEntity);
  const inspectEntity = useUniverseStore((s) => s.inspectEntity);

  if (!entity) return null;

  const world = entity.worldId !== 'hub' ? WORLD_MAP[entity.worldId] : null;
  const chapter =
    world && entity.storyChapterId
      ? world.chapters.find((c) => c.id === entity.storyChapterId) ?? null
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-inspection-title"
      className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-4 sm:items-center"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#10141e] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#d4a853]">{entity.subtitle}</p>
            <h2 id="story-inspection-title" className="mt-1 font-display text-3xl font-semibold text-[#f2f0ec]">
              {entity.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => inspectEntity(null)}
            aria-label="Close inspection panel"
            className="rounded-lg border border-white/10 p-2 text-[#a8afbd] transition-colors hover:text-[#f2f0ec]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#f2f0ec]">
          {entity.dialogueLines.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
        </div>

        <p className="mt-4 border-t border-white/10 pt-3 text-xs leading-relaxed text-[#a8afbd]">
          {entity.archiveNote}
        </p>

        {chapter && (
          <div className="mt-4 rounded-lg border border-[#d4a853]/30 bg-[#d4a853]/10 p-4">
            <p className="text-xs font-semibold text-[#d4a853]">
              Chapter {chapter.number}: {chapter.title}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#f2f0ec]">{chapter.excerpt}</p>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => inspectEntity(null)}
            className="rounded-lg bg-[#d4a853] px-5 py-2 text-xs font-semibold text-[#090b10] transition-colors hover:bg-[#e5be6d]"
          >
            Continue Exploring
          </button>
        </div>
      </div>
    </div>
  );
}
