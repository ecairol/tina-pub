import { $, textEl } from '../core/dom.js';
import { start } from '../ui/app.js';
import { LIBRARY_PAGES, readLibrary, writeLibrary } from '../ui/library.js';

const GROUPS = [
	{ kind: 'tune', title: 'Tunes' },
	{ kind: 'scale', title: 'Scales' },
	{ kind: 'progression', title: 'Progressions' },
];

const REMOVE_ICON =
	'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';

function entryItem(entry) {
	const li = document.createElement('li');
	const link = document.createElement('a');
	link.className = 'library-tune';
	link.href = `${LIBRARY_PAGES[entry.kind]}?saved=${encodeURIComponent(entry.id)}`;
	link.append(textEl('b', '', entry.title), textEl('span', '', entry.meta));
	const remove = document.createElement('button');
	remove.type = 'button';
	remove.className = 'library-remove';
	remove.dataset.id = entry.id;
	remove.title = `Remove ${entry.title}`;
	remove.setAttribute('aria-label', remove.title);
	remove.innerHTML = REMOVE_ICON;
	li.append(link, remove);
	return li;
}

function renderLibrary() {
	const library = readLibrary();
	const groups = $('#library-groups');
	groups.replaceChildren();
	for (const group of GROUPS) {
		const entries = library.filter((x) => x.kind === group.kind);
		if (!entries.length) {
			continue;
		}
		const section = textEl('section', 'library-group', '');
		const list = textEl('ol', 'library-list', '');
		list.append(...entries.map(entryItem));
		section.append(textEl('h2', '', group.title), list);
		groups.append(section);
	}
	$('#library-empty').hidden = library.length > 0;
	$('#library-count').textContent = library.length === 1 ? '1 item saved.' : library.length ? `${library.length} items saved.` : '';
}

start({
	init() {
		$('#library-groups').addEventListener('click', (e) => {
			const button = e.target.closest('.library-remove');
			if (button) {
				writeLibrary(readLibrary().filter((x) => x.id !== button.dataset.id));
				renderLibrary();
			}
		});
	},
	render: renderLibrary,
});
