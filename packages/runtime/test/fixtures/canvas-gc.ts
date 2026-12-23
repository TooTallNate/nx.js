import { test } from '../src/tap';

// Regression test for https://github.com/TooTallNate/nx.js/issues/425: canvas
// pixel buffers live outside the JS heap, so unless their size is reported to
// the engine, dropped canvases never create enough GC pressure to be collected.

// Creates and drops 16 MiB canvases, returning `true` once some have been
// collected. Gives up after 400 of them.
async function createUntilCollected(create: () => OffscreenCanvas) {
	const refs: WeakRef<OffscreenCanvas>[] = [];
	for (let i = 1; i <= 400; i++) {
		refs.push(new WeakRef(create()));
		// A `WeakRef` target is kept alive until the current job finishes
		await new Promise((r) => setTimeout(r, 0));
		// Look only now and then, since `deref()` itself keeps targets alive
		if (i % 50 === 0 && refs.some((ref) => !ref.deref())) return true;
	}
	return false;
}

// Draws a single pixel so that the canvas has a backing store, while leaving
// most of its (lazily committed) pages untouched
function draw(canvas: OffscreenCanvas) {
	canvas.getContext('2d')!.fillRect(0, 0, 1, 1);
	return canvas;
}

test('dropped canvases are garbage collected', async (t) => {
	const collected = await createUntilCollected(() =>
		draw(new OffscreenCanvas(2048, 2048)),
	);
	t.ok(collected, 'some dropped canvases were collected');
});

test('dropped resized canvases are garbage collected', async (t) => {
	const collected = await createUntilCollected(() => {
		const canvas = new OffscreenCanvas(1, 1);
		canvas.width = canvas.height = 2048;
		return draw(canvas);
	});
	t.ok(collected, 'some dropped canvases were collected');
});
