import { store } from './store.js';

export const state = {
	system: store.get('system', 'wheatstone'),
	styles: store.get('styles', {}),
	transposes: store.get('transpose', {}),
	transpose: 0,
	sound: store.get('sound', true),
	instrument: store.get('instrument', 'harmonica'),
	palette: store.get('palette', 'blue-green'),
	dirStyle: store.get('dirStyle', 'symbols'),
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
	chordVoicing: store.get('chordVoicing', 'open'),
};

// "Only note" hides every concertina mark, for players of other instruments.
export const noteOnly = () => state.dirStyle === 'none';

export const currentStyle = () => state.styles[state.title] || 'along';

// Semitones up (positive) or down that the learner moved the tune with this title.
export const currentTranspose = () => state.transposes[state.title] || 0;
