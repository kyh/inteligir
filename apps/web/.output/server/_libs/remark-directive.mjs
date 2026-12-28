import { directiveFromMarkdown, directiveToMarkdown } from "./mdast-util-directive.mjs";
import { directive } from "./micromark-extension-directive.mjs";
/**
* @import {} from 'mdast-util-directive'
* @import {Root} from 'mdast'
* @import {} from 'remark-arse'
* @import {} from 'remark-stringify'
* @import {Processor} from 'unified'
*/
/**
* Add support for generic directives.
*
* ###### Notes
*
* Doesn’t handle the directives: create your own plugin to do that.
*
* @returns {undefined}
*   Nothing.
*/
function remarkDirective() {
	const data = this.data();
	const micromarkExtensions = data.micromarkExtensions || (data.micromarkExtensions = []);
	const fromMarkdownExtensions = data.fromMarkdownExtensions || (data.fromMarkdownExtensions = []);
	const toMarkdownExtensions = data.toMarkdownExtensions || (data.toMarkdownExtensions = []);
	micromarkExtensions.push(directive());
	fromMarkdownExtensions.push(directiveFromMarkdown());
	toMarkdownExtensions.push(directiveToMarkdown());
}
export { remarkDirective };
