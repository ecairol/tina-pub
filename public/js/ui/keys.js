import { SCALES } from '../music/scales.js';

// The scale and key options, grouped by letter.
export function groupedKeyOptions() {
	const groups = new Map();
	for (const s of SCALES) {
		const letter = s.label.split(' ')[0];
		groups.set(letter, [...(groups.get(letter) || []), s]);
	}
	return [...groups]
		.map(([letter, scales]) => `<optgroup label="${letter}">${scales.map((s) => `<option value="${s.id}">${s.label}</option>`).join('')}</optgroup>`)
		.join('');
}

// Sets a select to the saved value, or to the fallback when the saved value is not an option.
export function selectValue(select, value, fallback) {
	select.value = value;
	if (!select.value) {
		select.value = fallback;
	}
}
