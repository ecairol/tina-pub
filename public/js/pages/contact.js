import { $ } from '../core/dom.js';
import { start } from '../ui/app.js';
import { initContactForm } from '../ui/forms.js';

start({
	init() {
		initContactForm($('#contact-form'));
	},
});
