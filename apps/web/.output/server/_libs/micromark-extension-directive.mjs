import { factorySpace, factoryWhitespace, markdownLineEnding, markdownLineEndingOrSpace, markdownSpace, unicodePunctuation, unicodeWhitespace } from "./@platejs/markdown+[...].mjs";
/**
* @import {Code, Effects, State, TokenType} from 'micromark-util-types'
*/
/**
* @param {Effects} effects
* @param {State} ok
* @param {State} nok
* @param {TokenType} attributesType
* @param {TokenType} attributesMarkerType
* @param {TokenType} attributeType
* @param {TokenType} attributeIdType
* @param {TokenType} attributeClassType
* @param {TokenType} attributeNameType
* @param {TokenType} attributeInitializerType
* @param {TokenType} attributeValueLiteralType
* @param {TokenType} attributeValueType
* @param {TokenType} attributeValueMarker
* @param {TokenType} attributeValueData
* @param {boolean | undefined} [disallowEol=false]
*/
function factoryAttributes(effects, ok, nok, attributesType, attributesMarkerType, attributeType, attributeIdType, attributeClassType, attributeNameType, attributeInitializerType, attributeValueLiteralType, attributeValueType, attributeValueMarker, attributeValueData, disallowEol) {
	/** @type {TokenType} */
	let type;
	/** @type {Code | undefined} */
	let marker;
	return start;
	/** @type {State} */
	function start(code) {
		effects.enter(attributesType);
		effects.enter(attributesMarkerType);
		effects.consume(code);
		effects.exit(attributesMarkerType);
		return between;
	}
	/** @type {State} */
	function between(code) {
		if (code === 35) {
			type = attributeIdType;
			return shortcutStart(code);
		}
		if (code === 46) {
			type = attributeClassType;
			return shortcutStart(code);
		}
		if (disallowEol && markdownSpace(code)) return factorySpace(effects, between, "whitespace")(code);
		if (!disallowEol && markdownLineEndingOrSpace(code)) return factoryWhitespace(effects, between)(code);
		if (code === null || markdownLineEnding(code) || unicodeWhitespace(code) || unicodePunctuation(code) && code !== 45 && code !== 95) return end(code);
		effects.enter(attributeType);
		effects.enter(attributeNameType);
		effects.consume(code);
		return name;
	}
	/** @type {State} */
	function shortcutStart(code) {
		const markerType = type + "Marker";
		effects.enter(attributeType);
		effects.enter(type);
		effects.enter(markerType);
		effects.consume(code);
		effects.exit(markerType);
		return shortcutStartAfter;
	}
	/** @type {State} */
	function shortcutStartAfter(code) {
		if (code === null || code === 34 || code === 35 || code === 39 || code === 46 || code === 60 || code === 61 || code === 62 || code === 96 || code === 125 || markdownLineEndingOrSpace(code)) return nok(code);
		const valueType = type + "Value";
		effects.enter(valueType);
		effects.consume(code);
		return shortcut;
	}
	/** @type {State} */
	function shortcut(code) {
		if (code === null || code === 34 || code === 39 || code === 60 || code === 61 || code === 62 || code === 96) return nok(code);
		if (code === 35 || code === 46 || code === 125 || markdownLineEndingOrSpace(code)) {
			const valueType = type + "Value";
			effects.exit(valueType);
			effects.exit(type);
			effects.exit(attributeType);
			return between(code);
		}
		effects.consume(code);
		return shortcut;
	}
	/** @type {State} */
	function name(code) {
		if (code === null || markdownLineEnding(code) || unicodeWhitespace(code) || unicodePunctuation(code) && code !== 45 && code !== 46 && code !== 58 && code !== 95) {
			effects.exit(attributeNameType);
			if (disallowEol && markdownSpace(code)) return factorySpace(effects, nameAfter, "whitespace")(code);
			if (!disallowEol && markdownLineEndingOrSpace(code)) return factoryWhitespace(effects, nameAfter)(code);
			return nameAfter(code);
		}
		effects.consume(code);
		return name;
	}
	/** @type {State} */
	function nameAfter(code) {
		if (code === 61) {
			effects.enter(attributeInitializerType);
			effects.consume(code);
			effects.exit(attributeInitializerType);
			return valueBefore;
		}
		effects.exit(attributeType);
		return between(code);
	}
	/** @type {State} */
	function valueBefore(code) {
		if (code === null || code === 60 || code === 61 || code === 62 || code === 96 || code === 125 || disallowEol && markdownLineEnding(code)) return nok(code);
		if (code === 34 || code === 39) {
			effects.enter(attributeValueLiteralType);
			effects.enter(attributeValueMarker);
			effects.consume(code);
			effects.exit(attributeValueMarker);
			marker = code;
			return valueQuotedStart;
		}
		if (disallowEol && markdownSpace(code)) return factorySpace(effects, valueBefore, "whitespace")(code);
		if (!disallowEol && markdownLineEndingOrSpace(code)) return factoryWhitespace(effects, valueBefore)(code);
		effects.enter(attributeValueType);
		effects.enter(attributeValueData);
		effects.consume(code);
		marker = void 0;
		return valueUnquoted;
	}
	/** @type {State} */
	function valueUnquoted(code) {
		if (code === null || code === 34 || code === 39 || code === 60 || code === 61 || code === 62 || code === 96) return nok(code);
		if (code === 125 || markdownLineEndingOrSpace(code)) {
			effects.exit(attributeValueData);
			effects.exit(attributeValueType);
			effects.exit(attributeType);
			return between(code);
		}
		effects.consume(code);
		return valueUnquoted;
	}
	/** @type {State} */
	function valueQuotedStart(code) {
		if (code === marker) {
			effects.enter(attributeValueMarker);
			effects.consume(code);
			effects.exit(attributeValueMarker);
			effects.exit(attributeValueLiteralType);
			effects.exit(attributeType);
			return valueQuotedAfter;
		}
		effects.enter(attributeValueType);
		return valueQuotedBetween(code);
	}
	/** @type {State} */
	function valueQuotedBetween(code) {
		if (code === marker) {
			effects.exit(attributeValueType);
			return valueQuotedStart(code);
		}
		if (code === null) return nok(code);
		if (markdownLineEnding(code)) return disallowEol ? nok(code) : factoryWhitespace(effects, valueQuotedBetween)(code);
		effects.enter(attributeValueData);
		effects.consume(code);
		return valueQuoted;
	}
	/** @type {State} */
	function valueQuoted(code) {
		if (code === marker || code === null || markdownLineEnding(code)) {
			effects.exit(attributeValueData);
			return valueQuotedBetween(code);
		}
		effects.consume(code);
		return valueQuoted;
	}
	/** @type {State} */
	function valueQuotedAfter(code) {
		return code === 125 || markdownLineEndingOrSpace(code) ? between(code) : end(code);
	}
	/** @type {State} */
	function end(code) {
		if (code === 125) {
			effects.enter(attributesMarkerType);
			effects.consume(code);
			effects.exit(attributesMarkerType);
			effects.exit(attributesType);
			return ok;
		}
		return nok(code);
	}
}
/**
* @import {Code, Effects, State, Token, TokenType} from 'micromark-util-types'
*/
/**
* @param {Effects} effects
* @param {State} ok
* @param {State} nok
* @param {TokenType} type
* @param {TokenType} markerType
* @param {TokenType} stringType
* @param {boolean | undefined} [disallowEol=false]
*/
function factoryLabel(effects, ok, nok, type, markerType, stringType, disallowEol) {
	let size = 0;
	let balance = 0;
	/** @type {Token | undefined} */
	let previous;
	return start;
	/** @type {State} */
	function start(code) {
		effects.enter(type);
		effects.enter(markerType);
		effects.consume(code);
		effects.exit(markerType);
		return afterStart;
	}
	/** @type {State} */
	function afterStart(code) {
		if (code === 93) {
			effects.enter(markerType);
			effects.consume(code);
			effects.exit(markerType);
			effects.exit(type);
			return ok;
		}
		effects.enter(stringType);
		return lineStart(code);
	}
	/** @type {State} */
	function lineStart(code) {
		if (code === 93 && !balance) return atClosingBrace(code);
		const token = effects.enter("chunkText", {
			_contentTypeTextTrailing: true,
			contentType: "text",
			previous
		});
		if (previous) previous.next = token;
		previous = token;
		return data(code);
	}
	/** @type {State} */
	function data(code) {
		if (code === null || size > 999) return nok(code);
		if (code === 91 && ++balance > 32) return nok(code);
		if (code === 93 && !balance--) {
			effects.exit("chunkText");
			return atClosingBrace(code);
		}
		if (markdownLineEnding(code)) {
			if (disallowEol) return nok(code);
			effects.consume(code);
			effects.exit("chunkText");
			return lineStart;
		}
		effects.consume(code);
		return code === 92 ? dataEscape : data;
	}
	/** @type {State} */
	function dataEscape(code) {
		if (code === 91 || code === 92 || code === 93) {
			effects.consume(code);
			size++;
			return data;
		}
		return data(code);
	}
	/** @type {State} */
	function atClosingBrace(code) {
		effects.exit(stringType);
		effects.enter(markerType);
		effects.consume(code);
		effects.exit(markerType);
		effects.exit(type);
		return ok;
	}
}
/**
* @import {Code, Effects, State, TokenizeContext, TokenType} from 'micromark-util-types'
*/
/**
* @this {TokenizeContext}
* @param {Effects} effects
* @param {State} ok
* @param {State} nok
* @param {TokenType} type
*/
function factoryName(effects, ok, nok, type) {
	const self = this;
	return start;
	/** @type {State} */
	function start(code) {
		if (code === null || markdownLineEnding(code) || unicodePunctuation(code) || unicodeWhitespace(code)) return nok(code);
		effects.enter(type);
		effects.consume(code);
		return name;
	}
	/** @type {State} */
	function name(code) {
		if (code === null || markdownLineEnding(code) || unicodeWhitespace(code) || unicodePunctuation(code) && code !== 45 && code !== 95) {
			effects.exit(type);
			return self.previous === 45 || self.previous === 95 ? nok(code) : ok(code);
		}
		effects.consume(code);
		return name;
	}
}
/**
* @import {Construct, State, Token, TokenizeContext, Tokenizer} from 'micromark-util-types'
*/
/** @type {Construct} */
const directiveContainer = {
	tokenize: tokenizeDirectiveContainer,
	concrete: true
};
const label$2 = {
	tokenize: tokenizeLabel$2,
	partial: true
};
const attributes$2 = {
	tokenize: tokenizeAttributes$2,
	partial: true
};
const nonLazyLine = {
	tokenize: tokenizeNonLazyLine,
	partial: true
};
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeDirectiveContainer(effects, ok, nok) {
	const self = this;
	const tail = self.events[self.events.length - 1];
	const initialSize = tail && tail[1].type === "linePrefix" ? tail[2].sliceSerialize(tail[1], true).length : 0;
	let sizeOpen = 0;
	/** @type {Token} */
	let previous;
	return start;
	/** @type {State} */
	function start(code) {
		effects.enter("directiveContainer");
		effects.enter("directiveContainerFence");
		effects.enter("directiveContainerSequence");
		return sequenceOpen(code);
	}
	/** @type {State} */
	function sequenceOpen(code) {
		if (code === 58) {
			effects.consume(code);
			sizeOpen++;
			return sequenceOpen;
		}
		if (sizeOpen < 3) return nok(code);
		effects.exit("directiveContainerSequence");
		return factoryName.call(self, effects, afterName, nok, "directiveContainerName")(code);
	}
	/** @type {State} */
	function afterName(code) {
		return code === 91 ? effects.attempt(label$2, afterLabel, afterLabel)(code) : afterLabel(code);
	}
	/** @type {State} */
	function afterLabel(code) {
		return code === 123 ? effects.attempt(attributes$2, afterAttributes, afterAttributes)(code) : afterAttributes(code);
	}
	/** @type {State} */
	function afterAttributes(code) {
		return factorySpace(effects, openAfter, "whitespace")(code);
	}
	/** @type {State} */
	function openAfter(code) {
		effects.exit("directiveContainerFence");
		if (code === null) return after(code);
		if (markdownLineEnding(code)) {
			if (self.interrupt) return ok(code);
			return effects.attempt(nonLazyLine, contentStart, after)(code);
		}
		return nok(code);
	}
	/** @type {State} */
	function contentStart(code) {
		if (code === null) return after(code);
		if (markdownLineEnding(code)) return effects.check(nonLazyLine, emptyContentNonLazyLineAfter, after)(code);
		effects.enter("directiveContainerContent");
		return lineStart(code);
	}
	/** @type {State} */
	function lineStart(code) {
		return effects.attempt({
			tokenize: tokenizeClosingFence,
			partial: true
		}, afterContent, initialSize ? factorySpace(effects, chunkStart, "linePrefix", initialSize + 1) : chunkStart)(code);
	}
	/** @type {State} */
	function chunkStart(code) {
		if (code === null) return afterContent(code);
		if (markdownLineEnding(code)) return effects.check(nonLazyLine, chunkNonLazyStart, afterContent)(code);
		return chunkNonLazyStart(code);
	}
	/** @type {State} */
	function contentContinue(code) {
		if (code === null) {
			const t = effects.exit("chunkDocument");
			self.parser.lazy[t.start.line] = false;
			return afterContent(code);
		}
		if (markdownLineEnding(code)) return effects.check(nonLazyLine, nonLazyLineAfter, lineAfter)(code);
		effects.consume(code);
		return contentContinue;
	}
	/** @type {State} */
	function chunkNonLazyStart(code) {
		const token = effects.enter("chunkDocument", {
			contentType: "document",
			previous
		});
		if (previous) previous.next = token;
		previous = token;
		return contentContinue(code);
	}
	/** @type {State} */
	function emptyContentNonLazyLineAfter(code) {
		effects.enter("directiveContainerContent");
		return lineStart(code);
	}
	/** @type {State} */
	function nonLazyLineAfter(code) {
		effects.consume(code);
		const t = effects.exit("chunkDocument");
		self.parser.lazy[t.start.line] = false;
		return lineStart;
	}
	/** @type {State} */
	function lineAfter(code) {
		const t = effects.exit("chunkDocument");
		self.parser.lazy[t.start.line] = false;
		return afterContent(code);
	}
	/** @type {State} */
	function afterContent(code) {
		effects.exit("directiveContainerContent");
		return after(code);
	}
	/** @type {State} */
	function after(code) {
		effects.exit("directiveContainer");
		return ok(code);
	}
	/**
	* @this {TokenizeContext}
	* @type {Tokenizer}
	*/
	function tokenizeClosingFence(effects, ok, nok) {
		let size = 0;
		return factorySpace(effects, closingPrefixAfter, "linePrefix", self.parser.constructs.disable.null.includes("codeIndented") ? void 0 : 4);
		/** @type {State} */
		function closingPrefixAfter(code) {
			effects.enter("directiveContainerFence");
			effects.enter("directiveContainerSequence");
			return closingSequence(code);
		}
		/** @type {State} */
		function closingSequence(code) {
			if (code === 58) {
				effects.consume(code);
				size++;
				return closingSequence;
			}
			if (size < sizeOpen) return nok(code);
			effects.exit("directiveContainerSequence");
			return factorySpace(effects, closingSequenceEnd, "whitespace")(code);
		}
		/** @type {State} */
		function closingSequenceEnd(code) {
			if (code === null || markdownLineEnding(code)) {
				effects.exit("directiveContainerFence");
				return ok(code);
			}
			return nok(code);
		}
	}
}
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeLabel$2(effects, ok, nok) {
	return factoryLabel(effects, ok, nok, "directiveContainerLabel", "directiveContainerLabelMarker", "directiveContainerLabelString", true);
}
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeAttributes$2(effects, ok, nok) {
	return factoryAttributes(effects, ok, nok, "directiveContainerAttributes", "directiveContainerAttributesMarker", "directiveContainerAttribute", "directiveContainerAttributeId", "directiveContainerAttributeClass", "directiveContainerAttributeName", "directiveContainerAttributeInitializerMarker", "directiveContainerAttributeValueLiteral", "directiveContainerAttributeValue", "directiveContainerAttributeValueMarker", "directiveContainerAttributeValueData", true);
}
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeNonLazyLine(effects, ok, nok) {
	const self = this;
	return start;
	/** @type {State} */
	function start(code) {
		effects.enter("lineEnding");
		effects.consume(code);
		effects.exit("lineEnding");
		return lineStart;
	}
	/** @type {State} */
	function lineStart(code) {
		return self.parser.lazy[self.now().line] ? nok(code) : ok(code);
	}
}
/**
* @import {Construct, State, TokenizeContext, Tokenizer} from 'micromark-util-types'
*/
/** @type {Construct} */
const directiveLeaf = { tokenize: tokenizeDirectiveLeaf };
const label$1 = {
	tokenize: tokenizeLabel$1,
	partial: true
};
const attributes$1 = {
	tokenize: tokenizeAttributes$1,
	partial: true
};
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeDirectiveLeaf(effects, ok, nok) {
	const self = this;
	return start;
	/** @type {State} */
	function start(code) {
		effects.enter("directiveLeaf");
		effects.enter("directiveLeafSequence");
		effects.consume(code);
		return inStart;
	}
	/** @type {State} */
	function inStart(code) {
		if (code === 58) {
			effects.consume(code);
			effects.exit("directiveLeafSequence");
			return factoryName.call(self, effects, afterName, nok, "directiveLeafName");
		}
		return nok(code);
	}
	/** @type {State} */
	function afterName(code) {
		return code === 91 ? effects.attempt(label$1, afterLabel, afterLabel)(code) : afterLabel(code);
	}
	/** @type {State} */
	function afterLabel(code) {
		return code === 123 ? effects.attempt(attributes$1, afterAttributes, afterAttributes)(code) : afterAttributes(code);
	}
	/** @type {State} */
	function afterAttributes(code) {
		return factorySpace(effects, end, "whitespace")(code);
	}
	/** @type {State} */
	function end(code) {
		if (code === null || markdownLineEnding(code)) {
			effects.exit("directiveLeaf");
			return ok(code);
		}
		return nok(code);
	}
}
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeLabel$1(effects, ok, nok) {
	return factoryLabel(effects, ok, nok, "directiveLeafLabel", "directiveLeafLabelMarker", "directiveLeafLabelString", true);
}
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeAttributes$1(effects, ok, nok) {
	return factoryAttributes(effects, ok, nok, "directiveLeafAttributes", "directiveLeafAttributesMarker", "directiveLeafAttribute", "directiveLeafAttributeId", "directiveLeafAttributeClass", "directiveLeafAttributeName", "directiveLeafAttributeInitializerMarker", "directiveLeafAttributeValueLiteral", "directiveLeafAttributeValue", "directiveLeafAttributeValueMarker", "directiveLeafAttributeValueData", true);
}
/**
* @import {Construct, Previous, State, TokenizeContext, Tokenizer} from 'micromark-util-types'
*/
/** @type {Construct} */
const directiveText = {
	tokenize: tokenizeDirectiveText,
	previous
};
const label = {
	tokenize: tokenizeLabel,
	partial: true
};
const attributes = {
	tokenize: tokenizeAttributes,
	partial: true
};
/**
* @this {TokenizeContext}
* @type {Previous}
*/
function previous(code) {
	return code !== 58 || this.events[this.events.length - 1][1].type === "characterEscape";
}
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeDirectiveText(effects, ok, nok) {
	const self = this;
	return start;
	/** @type {State} */
	function start(code) {
		effects.enter("directiveText");
		effects.enter("directiveTextMarker");
		effects.consume(code);
		effects.exit("directiveTextMarker");
		return factoryName.call(self, effects, afterName, nok, "directiveTextName");
	}
	/** @type {State} */
	function afterName(code) {
		return code === 58 ? nok(code) : code === 91 ? effects.attempt(label, afterLabel, afterLabel)(code) : afterLabel(code);
	}
	/** @type {State} */
	function afterLabel(code) {
		return code === 123 ? effects.attempt(attributes, afterAttributes, afterAttributes)(code) : afterAttributes(code);
	}
	/** @type {State} */
	function afterAttributes(code) {
		effects.exit("directiveText");
		return ok(code);
	}
}
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeLabel(effects, ok, nok) {
	return factoryLabel(effects, ok, nok, "directiveTextLabel", "directiveTextLabelMarker", "directiveTextLabelString");
}
/**
* @this {TokenizeContext}
* @type {Tokenizer}
*/
function tokenizeAttributes(effects, ok, nok) {
	return factoryAttributes(effects, ok, nok, "directiveTextAttributes", "directiveTextAttributesMarker", "directiveTextAttribute", "directiveTextAttributeId", "directiveTextAttributeClass", "directiveTextAttributeName", "directiveTextAttributeInitializerMarker", "directiveTextAttributeValueLiteral", "directiveTextAttributeValue", "directiveTextAttributeValueMarker", "directiveTextAttributeValueData");
}
/**
* @import {Extension} from 'micromark-util-types'
*/
/**
* Create an extension for `micromark` to enable directive syntax.
*
* @returns {Extension}
*   Extension for `micromark` that can be passed in `extensions`, to
*   enable directive syntax.
*/
function directive() {
	return {
		text: { [58]: directiveText },
		flow: { [58]: [directiveContainer, directiveLeaf] }
	};
}
export { directive };
