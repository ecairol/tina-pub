import { store } from './store.js';

export const state = {
	system: store.get('system', 'wheatstone'),
	styles: store.get('styles', {}),
	sound: store.get('sound', true),
	instrument: store.get('instrument', 'harmonica'),
	palette: store.get('palette', 'blue-green'),
	dirStyle: store.get('dirStyle', 'arrows'),
	overrides: new Map(),
	locked: new Map(),
	choiceKey: null,
	result: [],
	index: new Map(),
	notes: [],
	title: '',
	tune: null,
	buttons: [],
	chords: [],
	chordPicks: store.get('chordPicks', {}),
	chordVoicings: store.get('chordVoicings', {}),
	chordList: store.get('chordList', []),
	list: [],
};

// "Only note" hides every concertina mark, for players of other instruments.
export const noteOnly = () => state.dirStyle === 'none';

export const currentStyle = () => state.styles[state.title] || 'along';
