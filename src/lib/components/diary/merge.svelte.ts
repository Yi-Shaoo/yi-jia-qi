import { untrack } from "svelte";
import type { Collection } from "$lib/sync.svelte";
import type { Diary } from "$lib/types";
import { joinPatch, splitPairs } from "./entry";

/**
 * 同一天的日记放在一起：发现同日被拆成两篇、各只写了一边时，
 * 自动把较晚那篇的一边（连同照片）并进较早那篇，再删掉较晚那篇。
 * 需在组件初始化时调用；`paused` 为真时（比如正开着编辑器）先不动。
 */
export function mergeSplitDiaries(diary: Collection<Diary>, paused: () => boolean = () => false) {
	let running = false;
	const failed = new Set<string>();
	$effect(() => {
		if (!diary.ready || paused()) return;
		const pairs = splitPairs(diary.docs).filter((p) => !failed.has(p.merge.id));
		if (!pairs.length || running) return;
		running = true;
		untrack(async () => {
			for (const { keep, merge, side } of pairs) {
				try {
					await diary.update(keep.id, joinPatch(keep.data, merge.data, side));
					await diary.remove(merge.id);
				} catch {
					failed.add(merge.id);
				}
			}
			running = false;
		});
	});
}
