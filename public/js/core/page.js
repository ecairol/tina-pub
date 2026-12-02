import { meterOrDefault } from '../music/meter.js';

// The hooks of the current page. Each page entry fills them once through definePage.
export const page = {
	id: document.body.dataset.page,
	tab: false,
	render() {},
	steps: () => [],
	meter: () => meterOrDefault(null),
	countIn: () => 3,
	loop: () => false,
};

export function definePage(hooks) {
	Object.assign(page, hooks);
}
