import { __commonJSMin, __toESM } from "../../_runtime.mjs";
import { webcrypto } from "node:crypto";
var require_dist$2 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var PathRef = { transform: function transform(ref, op) {
		var current = ref.current, affinity = ref.affinity;
		if (current == null) return;
		var path = Path.transform(current, op, { affinity });
		ref.current = path;
		if (path == null) ref.unref();
	} };
	var PointRef = { transform: function transform(ref, op) {
		var current = ref.current, affinity = ref.affinity;
		if (current == null) return;
		var point = Point.transform(current, op, { affinity });
		ref.current = point;
		if (point == null) ref.unref();
	} };
	var RangeRef = { transform: function transform(ref, op) {
		var current = ref.current, affinity = ref.affinity;
		if (current == null) return;
		var path = Range.transform(current, op, { affinity });
		ref.current = path;
		if (path == null) ref.unref();
	} };
	var DIRTY_PATHS = /* @__PURE__ */ new WeakMap();
	var DIRTY_PATH_KEYS = /* @__PURE__ */ new WeakMap();
	var FLUSHING = /* @__PURE__ */ new WeakMap();
	var NORMALIZING = /* @__PURE__ */ new WeakMap();
	var PATH_REFS = /* @__PURE__ */ new WeakMap();
	var POINT_REFS = /* @__PURE__ */ new WeakMap();
	var RANGE_REFS = /* @__PURE__ */ new WeakMap();
	var REMOTE_CHANGES = /* @__PURE__ */ new WeakMap();
	function unwrapExports(x) {
		return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
	}
	function createCommonjsModule(fn, module) {
		return module = { exports: {} }, fn(module, module.exports), module.exports;
	}
	var arrayLikeToArray = createCommonjsModule(function(module) {
		function _arrayLikeToArray(r, a) {
			(null == a || a > r.length) && (a = r.length);
			for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
			return n;
		}
		module.exports = _arrayLikeToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(arrayLikeToArray);
	var arrayWithoutHoles = createCommonjsModule(function(module) {
		function _arrayWithoutHoles(r) {
			if (Array.isArray(r)) return arrayLikeToArray(r);
		}
		module.exports = _arrayWithoutHoles, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(arrayWithoutHoles);
	var iterableToArray = createCommonjsModule(function(module) {
		function _iterableToArray(r) {
			if ("undefined" != typeof Symbol && null != r[Symbol.iterator] || null != r["@@iterator"]) return Array.from(r);
		}
		module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(iterableToArray);
	var unsupportedIterableToArray = createCommonjsModule(function(module) {
		function _unsupportedIterableToArray(r, a) {
			if (r) {
				if ("string" == typeof r) return arrayLikeToArray(r, a);
				var t = {}.toString.call(r).slice(8, -1);
				return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? arrayLikeToArray(r, a) : void 0;
			}
		}
		module.exports = _unsupportedIterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(unsupportedIterableToArray);
	var nonIterableSpread = createCommonjsModule(function(module) {
		function _nonIterableSpread() {
			throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		module.exports = _nonIterableSpread, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(nonIterableSpread);
	var _toConsumableArray = unwrapExports(createCommonjsModule(function(module) {
		function _toConsumableArray(r) {
			return arrayWithoutHoles(r) || iterableToArray(r) || unsupportedIterableToArray(r) || nonIterableSpread();
		}
		module.exports = _toConsumableArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var Path = {
		ancestors: function ancestors(path) {
			var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			var _options$reverse = options.reverse, reverse = _options$reverse === void 0 ? false : _options$reverse;
			var paths = Path.levels(path, options);
			if (reverse) paths = paths.slice(1);
			else paths = paths.slice(0, -1);
			return paths;
		},
		common: function common(path, another) {
			var common = [];
			for (var i = 0; i < path.length && i < another.length; i++) {
				var av = path[i];
				var bv = another[i];
				if (typeof av !== "number" || typeof bv !== "number") throw new Error("Got non-numeric path index");
				if (av !== bv) break;
				common.push(av);
			}
			return common;
		},
		compare: function compare(path, another) {
			var min = Math.min(path.length, another.length);
			for (var i = 0; i < min; i++) {
				if (path[i] < another[i]) return -1;
				if (path[i] > another[i]) return 1;
			}
			return 0;
		},
		endsAfter: function endsAfter(path, another) {
			var i = path.length - 1;
			var as = path.slice(0, i);
			var bs = another.slice(0, i);
			var av = path[i];
			var bv = another[i];
			return Path.equals(as, bs) && av > bv;
		},
		endsAt: function endsAt(path, another) {
			var i = path.length;
			var as = path.slice(0, i);
			var bs = another.slice(0, i);
			return Path.equals(as, bs);
		},
		endsBefore: function endsBefore(path, another) {
			var i = path.length - 1;
			var as = path.slice(0, i);
			var bs = another.slice(0, i);
			var av = path[i];
			var bv = another[i];
			return Path.equals(as, bs) && av < bv;
		},
		equals: function equals(path, another) {
			return path.length === another.length && path.every(function(n, i) {
				return n === another[i];
			});
		},
		hasPrevious: function hasPrevious(path) {
			return path[path.length - 1] > 0;
		},
		isAfter: function isAfter(path, another) {
			return Path.compare(path, another) === 1;
		},
		isAncestor: function isAncestor(path, another) {
			return path.length < another.length && Path.compare(path, another) === 0;
		},
		isBefore: function isBefore(path, another) {
			return Path.compare(path, another) === -1;
		},
		isChild: function isChild(path, another) {
			return path.length === another.length + 1 && Path.compare(path, another) === 0;
		},
		isCommon: function isCommon(path, another) {
			return path.length <= another.length && Path.compare(path, another) === 0;
		},
		isDescendant: function isDescendant(path, another) {
			return path.length > another.length && Path.compare(path, another) === 0;
		},
		isParent: function isParent(path, another) {
			return path.length + 1 === another.length && Path.compare(path, another) === 0;
		},
		isPath: function isPath(value) {
			return Array.isArray(value) && value.every(function(n) {
				return typeof n === "number";
			});
		},
		isSibling: function isSibling(path, another) {
			if (path.length !== another.length) return false;
			var as = path.slice(0, -1);
			var bs = another.slice(0, -1);
			return path[path.length - 1] !== another[another.length - 1] && Path.equals(as, bs);
		},
		levels: function levels(path) {
			var _options$reverse2 = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).reverse, reverse = _options$reverse2 === void 0 ? false : _options$reverse2;
			var list = [];
			for (var i = 0; i <= path.length; i++) list.push(path.slice(0, i));
			if (reverse) list.reverse();
			return list;
		},
		next: function next(path) {
			if (path.length === 0) throw new Error("Cannot get the next path of a root path [".concat(path, "], because it has no next index."));
			var last = path[path.length - 1];
			return path.slice(0, -1).concat(last + 1);
		},
		operationCanTransformPath: function operationCanTransformPath(operation) {
			switch (operation.type) {
				case "insert_node":
				case "remove_node":
				case "merge_node":
				case "split_node":
				case "move_node": return true;
				default: return false;
			}
		},
		parent: function parent(path) {
			if (path.length === 0) throw new Error("Cannot get the parent path of the root path [".concat(path, "]."));
			return path.slice(0, -1);
		},
		previous: function previous(path) {
			if (path.length === 0) throw new Error("Cannot get the previous path of a root path [".concat(path, "], because it has no previous index."));
			var last = path[path.length - 1];
			if (last <= 0) throw new Error("Cannot get the previous path of a first child path [".concat(path, "] because it would result in a negative index."));
			return path.slice(0, -1).concat(last - 1);
		},
		relative: function relative(path, ancestor) {
			if (!Path.isAncestor(ancestor, path) && !Path.equals(path, ancestor)) throw new Error("Cannot get the relative path of [".concat(path, "] inside ancestor [").concat(ancestor, "], because it is not above or equal to the path."));
			return path.slice(ancestor.length);
		},
		transform: function transform(path, operation) {
			var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
			if (!path) return null;
			var p = _toConsumableArray(path);
			var _options$affinity = options.affinity, affinity = _options$affinity === void 0 ? "forward" : _options$affinity;
			if (path.length === 0) return p;
			switch (operation.type) {
				case "insert_node":
					var op = operation.path;
					if (Path.equals(op, p) || Path.endsBefore(op, p) || Path.isAncestor(op, p)) p[op.length - 1] += 1;
					break;
				case "remove_node":
					var _op = operation.path;
					if (Path.equals(_op, p) || Path.isAncestor(_op, p)) return null;
					else if (Path.endsBefore(_op, p)) p[_op.length - 1] -= 1;
					break;
				case "merge_node":
					var _op2 = operation.path, position = operation.position;
					if (Path.equals(_op2, p) || Path.endsBefore(_op2, p)) p[_op2.length - 1] -= 1;
					else if (Path.isAncestor(_op2, p)) {
						p[_op2.length - 1] -= 1;
						p[_op2.length] += position;
					}
					break;
				case "split_node":
					var _op3 = operation.path, _position = operation.position;
					if (Path.equals(_op3, p)) {
						if (affinity === "forward") p[p.length - 1] += 1;
						else if (affinity === "backward");
						else return null;
					} else if (Path.endsBefore(_op3, p)) p[_op3.length - 1] += 1;
					else if (Path.isAncestor(_op3, p) && path[_op3.length] >= _position) {
						p[_op3.length - 1] += 1;
						p[_op3.length] -= _position;
					}
					break;
				case "move_node":
					var _op4 = operation.path, onp = operation.newPath;
					if (Path.equals(_op4, onp)) return p;
					if (Path.isAncestor(_op4, p) || Path.equals(_op4, p)) {
						var copy = onp.slice();
						if (Path.endsBefore(_op4, onp) && _op4.length < onp.length) copy[_op4.length - 1] -= 1;
						return copy.concat(p.slice(_op4.length));
					} else if (Path.isSibling(_op4, onp) && (Path.isAncestor(onp, p) || Path.equals(onp, p))) {
						if (Path.endsBefore(_op4, p)) p[_op4.length - 1] -= 1;
						else p[_op4.length - 1] += 1;
					} else if (Path.endsBefore(onp, p) || Path.equals(onp, p) || Path.isAncestor(onp, p)) {
						if (Path.endsBefore(_op4, p)) p[_op4.length - 1] -= 1;
						p[onp.length - 1] += 1;
					} else if (Path.endsBefore(_op4, p)) {
						if (Path.equals(onp, p)) p[onp.length - 1] += 1;
						p[_op4.length - 1] -= 1;
					}
			}
			return p;
		}
	};
	var _typeof_1 = createCommonjsModule(function(module) {
		function _typeof(o) {
			"@babel/helpers - typeof";
			return module.exports = _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
				return typeof o;
			} : function(o) {
				return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
			}, module.exports.__esModule = true, module.exports["default"] = module.exports, _typeof(o);
		}
		module.exports = _typeof, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	var _typeof = unwrapExports(_typeof_1);
	var toPrimitive_1 = createCommonjsModule(function(module) {
		var _typeof = _typeof_1["default"];
		function toPrimitive(t, r) {
			if ("object" != _typeof(t) || !t) return t;
			var e = t[Symbol.toPrimitive];
			if (void 0 !== e) {
				var i = e.call(t, r || "default");
				if ("object" != _typeof(i)) return i;
				throw new TypeError("@@toPrimitive must return a primitive value.");
			}
			return ("string" === r ? String : Number)(t);
		}
		module.exports = toPrimitive, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(toPrimitive_1);
	var toPropertyKey_1 = createCommonjsModule(function(module) {
		var _typeof = _typeof_1["default"];
		function toPropertyKey(t) {
			var i = toPrimitive_1(t, "string");
			return "symbol" == _typeof(i) ? i : i + "";
		}
		module.exports = toPropertyKey, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(toPropertyKey_1);
	var _defineProperty = unwrapExports(createCommonjsModule(function(module) {
		function _defineProperty(e, r, t) {
			return (r = toPropertyKey_1(r)) in e ? Object.defineProperty(e, r, {
				value: t,
				enumerable: true,
				configurable: true,
				writable: true
			}) : e[r] = t, e;
		}
		module.exports = _defineProperty, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var arrayWithHoles = createCommonjsModule(function(module) {
		function _arrayWithHoles(r) {
			if (Array.isArray(r)) return r;
		}
		module.exports = _arrayWithHoles, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(arrayWithHoles);
	var iterableToArrayLimit = createCommonjsModule(function(module) {
		function _iterableToArrayLimit(r, l) {
			var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
			if (null != t) {
				var e, n, i, u, a = [], f = true, o = false;
				try {
					if (i = (t = t.call(r)).next, 0 === l) {
						if (Object(t) !== t) return;
						f = !1;
					} else for (; !(f = (e = i.call(t)).done) && (a.push(e.value), a.length !== l); f = !0);
				} catch (r) {
					o = true, n = r;
				} finally {
					try {
						if (!f && null != t["return"] && (u = t["return"](), Object(u) !== u)) return;
					} finally {
						if (o) throw n;
					}
				}
				return a;
			}
		}
		module.exports = _iterableToArrayLimit, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(iterableToArrayLimit);
	var nonIterableRest = createCommonjsModule(function(module) {
		function _nonIterableRest() {
			throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		module.exports = _nonIterableRest, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(nonIterableRest);
	var _slicedToArray = unwrapExports(createCommonjsModule(function(module) {
		function _slicedToArray(r, e) {
			return arrayWithHoles(r) || iterableToArrayLimit(r, e) || unsupportedIterableToArray(r, e) || nonIterableRest();
		}
		module.exports = _slicedToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var objectWithoutPropertiesLoose = createCommonjsModule(function(module) {
		function _objectWithoutPropertiesLoose(r, e) {
			if (null == r) return {};
			var t = {};
			for (var n in r) if ({}.hasOwnProperty.call(r, n)) {
				if (-1 !== e.indexOf(n)) continue;
				t[n] = r[n];
			}
			return t;
		}
		module.exports = _objectWithoutPropertiesLoose, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(objectWithoutPropertiesLoose);
	var _objectWithoutProperties = unwrapExports(createCommonjsModule(function(module) {
		function _objectWithoutProperties(e, t) {
			if (null == e) return {};
			var o, r, i = objectWithoutPropertiesLoose(e, t);
			if (Object.getOwnPropertySymbols) {
				var n = Object.getOwnPropertySymbols(e);
				for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]);
			}
			return i;
		}
		module.exports = _objectWithoutProperties, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	unwrapExports(createCommonjsModule(function(module) {
		function _readOnlyError(r) {
			throw new TypeError("\"" + r + "\" is read-only");
		}
		module.exports = _readOnlyError, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var _excluded$4 = ["anchor", "focus"];
	function ownKeys$i(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$i(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$i(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$i(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var Range = {
		direction: function direction(range) {
			var order = Point.compare(range.focus, range.anchor);
			return order > 0 ? "forward" : order < 0 ? "backward" : "collapsed";
		},
		edges: function edges(range) {
			var _options$reverse = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).reverse, reverse = _options$reverse === void 0 ? false : _options$reverse;
			var anchor = range.anchor, focus = range.focus;
			return Range.isBackward(range) === reverse ? [anchor, focus] : [focus, anchor];
		},
		end: function end(range) {
			return _slicedToArray(Range.edges(range), 2)[1];
		},
		equals: function equals(range, another) {
			return Point.equals(range.anchor, another.anchor) && Point.equals(range.focus, another.focus);
		},
		surrounds: function surrounds(range, target) {
			var intersectionRange = Range.intersection(range, target);
			if (!intersectionRange) return false;
			return Range.equals(intersectionRange, target);
		},
		includes: function includes(range, target) {
			if (Location.isRange(target)) {
				if (Range.includes(range, target.anchor) || Range.includes(range, target.focus)) return true;
				var _Range$edges4 = _slicedToArray(Range.edges(range), 2), rs = _Range$edges4[0], re = _Range$edges4[1];
				var _Range$edges6 = _slicedToArray(Range.edges(target), 2), ts = _Range$edges6[0], te = _Range$edges6[1];
				return Point.isBefore(rs, ts) && Point.isAfter(re, te);
			}
			var _Range$edges8 = _slicedToArray(Range.edges(range), 2), start = _Range$edges8[0], end = _Range$edges8[1];
			var isAfterStart = false;
			var isBeforeEnd = false;
			if (Location.isPoint(target)) {
				isAfterStart = Point.compare(target, start) >= 0;
				isBeforeEnd = Point.compare(target, end) <= 0;
			} else {
				isAfterStart = Path.compare(target, start.path) >= 0;
				isBeforeEnd = Path.compare(target, end.path) <= 0;
			}
			return isAfterStart && isBeforeEnd;
		},
		intersection: function intersection(range, another) {
			range.anchor;
			range.focus;
			var rest = _objectWithoutProperties(range, _excluded$4);
			var _Range$edges0 = _slicedToArray(Range.edges(range), 2), s1 = _Range$edges0[0], e1 = _Range$edges0[1];
			var _Range$edges10 = _slicedToArray(Range.edges(another), 2), s2 = _Range$edges10[0], e2 = _Range$edges10[1];
			var start = Point.isBefore(s1, s2) ? s2 : s1;
			var end = Point.isBefore(e1, e2) ? e1 : e2;
			if (Point.isBefore(end, start)) return null;
			else return _objectSpread$i({
				anchor: start,
				focus: end
			}, rest);
		},
		isBackward: function isBackward(range) {
			var anchor = range.anchor, focus = range.focus;
			return Point.isAfter(anchor, focus);
		},
		isCollapsed: function isCollapsed(range) {
			var anchor = range.anchor, focus = range.focus;
			return Point.equals(anchor, focus);
		},
		isExpanded: function isExpanded(range) {
			return !Range.isCollapsed(range);
		},
		isForward: function isForward(range) {
			return !Range.isBackward(range);
		},
		isRange: function isRange(value) {
			return isObject(value) && Point.isPoint(value.anchor) && Point.isPoint(value.focus);
		},
		points: function* points(range) {
			yield [range.anchor, "anchor"];
			yield [range.focus, "focus"];
		},
		start: function start(range) {
			return _slicedToArray(Range.edges(range), 1)[0];
		},
		transform: function transform(range, op) {
			var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
			if (range === null) return null;
			var _options$affinity = options.affinity, affinity = _options$affinity === void 0 ? "inward" : _options$affinity;
			var affinityAnchor;
			var affinityFocus;
			if (affinity === "inward") {
				var isCollapsed = Range.isCollapsed(range);
				if (Range.isForward(range)) {
					affinityAnchor = "forward";
					affinityFocus = isCollapsed ? affinityAnchor : "backward";
				} else {
					affinityAnchor = "backward";
					affinityFocus = isCollapsed ? affinityAnchor : "forward";
				}
			} else if (affinity === "outward") {
				if (Range.isForward(range)) {
					affinityAnchor = "backward";
					affinityFocus = "forward";
				} else {
					affinityAnchor = "forward";
					affinityFocus = "backward";
				}
			} else {
				affinityAnchor = affinity;
				affinityFocus = affinity;
			}
			var anchor = Point.transform(range.anchor, op, { affinity: affinityAnchor });
			var focus = Point.transform(range.focus, op, { affinity: affinityFocus });
			if (!anchor || !focus) return null;
			return {
				anchor,
				focus
			};
		}
	};
	/**
	* Shared the function with isElementType utility
	*/
	var isElement = function isElement(value) {
		var _ref$deep = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).deep, deep = _ref$deep === void 0 ? false : _ref$deep;
		if (!isObject(value)) return false;
		if (typeof value.apply === "function") return false;
		return deep ? Node.isNodeList(value.children) : Array.isArray(value.children);
	};
	var Element = {
		isAncestor: function isAncestor(value) {
			var _ref2$deep = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).deep, deep = _ref2$deep === void 0 ? false : _ref2$deep;
			return isObject(value) && Node.isNodeList(value.children, { deep });
		},
		isElement,
		isElementList: function isElementList(value) {
			var _ref3$deep = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).deep, deep = _ref3$deep === void 0 ? false : _ref3$deep;
			return Array.isArray(value) && value.every(function(val) {
				return Element.isElement(val, { deep });
			});
		},
		isElementProps: function isElementProps(props) {
			return props.children !== void 0;
		},
		isElementType: function isElementType(value, elementVal) {
			var elementKey = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : "type";
			return isElement(value) && value[elementKey] === elementVal;
		},
		matches: function matches(element, props) {
			for (var key in props) {
				if (key === "children") continue;
				if (element[key] !== props[key]) return false;
			}
			return true;
		}
	};
	var _excluded$3 = ["text"];
	var _excluded2$3 = ["children"];
	function ownKeys$h(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$h(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$h(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$h(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	function _createForOfIteratorHelper$n(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$n(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$n(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$n(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$n(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$n(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var Node = {
		ancestor: function ancestor(root, path) {
			var node = Node.get(root, path);
			if (Node.isText(node)) throw new Error("Cannot get the ancestor node at path [".concat(path, "] because it refers to a text node instead: ").concat(Scrubber.stringify(node)));
			return node;
		},
		ancestors: function ancestors(root, path) {
			var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
			return function* () {
				var _iterator = _createForOfIteratorHelper$n(Path.ancestors(path, options)), _step;
				try {
					for (_iterator.s(); !(_step = _iterator.n()).done;) {
						var p = _step.value;
						yield [Node.ancestor(root, p), p];
					}
				} catch (err) {
					_iterator.e(err);
				} finally {
					_iterator.f();
				}
			}();
		},
		child: function child(root, index) {
			if (Node.isText(root)) throw new Error("Cannot get the child of a text node: ".concat(Scrubber.stringify(root)));
			if (typeof index !== "number") throw new Error("Expected index to be a number");
			var c = root.children[index];
			if (c == null) throw new Error("Cannot get child at index `".concat(index, "` in node: ").concat(Scrubber.stringify(root)));
			return c;
		},
		children: function children(root, path) {
			var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
			return function* () {
				var _options$reverse = options.reverse, reverse = _options$reverse === void 0 ? false : _options$reverse;
				var ancestor = Node.ancestor(root, path);
				var children = ancestor.children;
				var index = reverse ? children.length - 1 : 0;
				while (reverse ? index >= 0 : index < children.length) {
					yield [Node.child(ancestor, index), path.concat(index)];
					index = reverse ? index - 1 : index + 1;
				}
			}();
		},
		common: function common(root, path, another) {
			var p = Path.common(path, another);
			return [Node.get(root, p), p];
		},
		descendant: function descendant(root, path) {
			var node = Node.get(root, path);
			if (Node.isEditor(node)) throw new Error("Cannot get the descendant node at path [".concat(path, "] because it refers to the root editor node instead: ").concat(Scrubber.stringify(node)));
			return node;
		},
		descendants: function descendants(root) {
			var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			return function* () {
				var _iterator2 = _createForOfIteratorHelper$n(Node.nodes(root, options)), _step2;
				try {
					for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
						var _step2$value = _slicedToArray(_step2.value, 2), node = _step2$value[0], path = _step2$value[1];
						if (path.length !== 0) yield [node, path];
					}
				} catch (err) {
					_iterator2.e(err);
				} finally {
					_iterator2.f();
				}
			}();
		},
		elements: function elements(root) {
			var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			return function* () {
				var _iterator3 = _createForOfIteratorHelper$n(Node.nodes(root, options)), _step3;
				try {
					for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
						var _step3$value = _slicedToArray(_step3.value, 2), node = _step3$value[0], path = _step3$value[1];
						if (Node.isElement(node)) yield [node, path];
					}
				} catch (err) {
					_iterator3.e(err);
				} finally {
					_iterator3.f();
				}
			}();
		},
		extractProps: function extractProps(node) {
			if (Node.isText(node)) {
				node.text;
				return _objectWithoutProperties(node, _excluded$3);
			} else {
				node.children;
				return _objectWithoutProperties(node, _excluded2$3);
			}
		},
		first: function first(root, path) {
			var p = path.slice();
			var n = Node.get(root, p);
			while (n) if (Node.isText(n) || n.children.length === 0) break;
			else {
				n = n.children[0];
				p.push(0);
			}
			return [n, p];
		},
		fragment: function fragment(root, range) {
			var _Range$edges2 = _slicedToArray(Range.edges(range), 2), rootStart = _Range$edges2[0], rootEnd = _Range$edges2[1];
			var firstIndex = rootStart.path[0];
			var newRoot = { children: root.children.slice(firstIndex, rootEnd.path[0] + 1) };
			var toSlicedPoint = function toSlicedPoint(point) {
				return _objectSpread$h(_objectSpread$h({}, point), {}, { path: [point.path[0] - firstIndex].concat(_toConsumableArray(point.path.slice(1))) });
			};
			var start = toSlicedPoint(rootStart);
			var end = toSlicedPoint(rootEnd);
			var slicedRange = {
				anchor: start,
				focus: end
			};
			var _iterator4 = _createForOfIteratorHelper$n(Node.nodes(newRoot, {
				reverse: true,
				pass: function pass(_ref) {
					var path = _slicedToArray(_ref, 2)[1];
					return !Range.includes(slicedRange, path);
				}
			})), _step4;
			try {
				var _loop = function _loop() {
					var path = _slicedToArray(_step4.value, 2)[1];
					if (!Range.includes(slicedRange, path)) {
						var index = path[path.length - 1];
						modifyChildren(newRoot, Path.parent(path), function(children) {
							return removeChildren(children, index, 1);
						});
					}
					if (Path.equals(path, end.path)) modifyLeaf(newRoot, path, function(node) {
						var before = node.text.slice(0, end.offset);
						return _objectSpread$h(_objectSpread$h({}, node), {}, { text: before });
					});
					if (Path.equals(path, start.path)) modifyLeaf(newRoot, path, function(node) {
						var before = node.text.slice(start.offset);
						return _objectSpread$h(_objectSpread$h({}, node), {}, { text: before });
					});
				};
				for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) _loop();
			} catch (err) {
				_iterator4.e(err);
			} finally {
				_iterator4.f();
			}
			return newRoot.children;
		},
		findPath: function findPath(root, node) {
			var _iterator5 = _createForOfIteratorHelper$n(Node.nodes(root)), _step5;
			try {
				for (_iterator5.s(); !(_step5 = _iterator5.n()).done;) {
					var _step5$value = _slicedToArray(_step5.value, 2), descendant = _step5$value[0], path = _step5$value[1];
					if (descendant === node) return path;
				}
			} catch (err) {
				_iterator5.e(err);
			} finally {
				_iterator5.f();
			}
		},
		get: function get(root, path) {
			var node = Node.getIf(root, path);
			if (node === void 0) throw new Error("Cannot find a descendant at path [".concat(path, "] in node: ").concat(Scrubber.stringify(root)));
			return node;
		},
		getIf: function getIf(root, path) {
			var node = root;
			for (var i = 0; i < path.length; i++) {
				var p = path[i];
				if (typeof p !== "number") throw new Error("Got non-numeric path index");
				if (Node.isText(node) || !node.children[p]) return;
				node = node.children[p];
			}
			return node;
		},
		has: function has(root, path) {
			var node = root;
			for (var i = 0; i < path.length; i++) {
				var p = path[i];
				if (typeof p !== "number") throw new Error("Got non-numeric path index");
				if (Node.isText(node) || !node.children[p]) return false;
				node = node.children[p];
			}
			return true;
		},
		isAncestor: function isAncestor(node) {
			return !Node.isText(node);
		},
		isEditor: function isEditor(node) {
			return typeof node.apply === "function";
		},
		isElement: function isElement(node) {
			return Array.isArray(node.children) && typeof node.apply !== "function";
		},
		isNode: function isNode(value) {
			var _ref3$deep = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).deep, deep = _ref3$deep === void 0 ? false : _ref3$deep;
			return Text.isText(value) || Element.isElement(value, { deep }) || Editor.isEditor(value, { deep });
		},
		isNodeList: function isNodeList(value) {
			var _ref4$deep = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).deep, deep = _ref4$deep === void 0 ? false : _ref4$deep;
			return Array.isArray(value) && value.every(function(val) {
				return Node.isNode(val, { deep });
			});
		},
		isText: function isText(node) {
			return typeof node.text === "string";
		},
		last: function last(root, path) {
			var p = path.slice();
			var n = Node.get(root, p);
			while (n) if (Node.isText(n) || n.children.length === 0) break;
			else {
				var i = n.children.length - 1;
				n = n.children[i];
				p.push(i);
			}
			return [n, p];
		},
		leaf: function leaf(root, path) {
			var node = Node.get(root, path);
			if (!Node.isText(node)) throw new Error("Cannot get the leaf node at path [".concat(path, "] because it refers to a non-leaf node: ").concat(Scrubber.stringify(node)));
			return node;
		},
		levels: function levels(root, path) {
			var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
			return function* () {
				var _iterator6 = _createForOfIteratorHelper$n(Path.levels(path, options)), _step6;
				try {
					for (_iterator6.s(); !(_step6 = _iterator6.n()).done;) {
						var p = _step6.value;
						yield [Node.get(root, p), p];
					}
				} catch (err) {
					_iterator6.e(err);
				} finally {
					_iterator6.f();
				}
			}();
		},
		matches: function matches(node, props) {
			return Node.isElement(node) && Element.isElementProps(props) && Element.matches(node, props) || Node.isText(node) && Text.isTextProps(props) && Text.matches(node, props);
		},
		nodes: function nodes(root) {
			var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			return function* () {
				var pass = options.pass, _options$reverse2 = options.reverse, reverse = _options$reverse2 === void 0 ? false : _options$reverse2;
				var _options$from = options.from, from = _options$from === void 0 ? [] : _options$from, to = options.to;
				var visited = /* @__PURE__ */ new Set();
				var p = [];
				var n = root;
				while (true) {
					if (to && (reverse ? Path.isBefore(p, to) : Path.isAfter(p, to))) break;
					if (!visited.has(n)) yield [n, p];
					if (!visited.has(n) && !Node.isText(n) && n.children.length !== 0 && (pass == null || pass([n, p]) === false)) {
						visited.add(n);
						var nextIndex = reverse ? n.children.length - 1 : 0;
						if (Path.isAncestor(p, from)) nextIndex = from[p.length];
						p = p.concat(nextIndex);
						n = Node.get(root, p);
						continue;
					}
					if (p.length === 0) break;
					if (!reverse) {
						var newPath = Path.next(p);
						if (Node.has(root, newPath)) {
							p = newPath;
							n = Node.get(root, p);
							continue;
						}
					}
					if (reverse && p[p.length - 1] !== 0) {
						p = Path.previous(p);
						n = Node.get(root, p);
						continue;
					}
					p = Path.parent(p);
					n = Node.get(root, p);
					visited.add(n);
				}
			}();
		},
		parent: function parent(root, path) {
			var parentPath = Path.parent(path);
			var node = Node.get(root, parentPath);
			if (Node.isText(node)) throw new Error("Cannot get the parent of path [".concat(path, "] because it does not exist in the root."));
			return node;
		},
		string: function string(node) {
			if (Node.isText(node)) return node.text;
			else return node.children.map(Node.string).join("");
		},
		texts: function texts(root) {
			var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			return function* () {
				var _iterator7 = _createForOfIteratorHelper$n(Node.nodes(root, options)), _step7;
				try {
					for (_iterator7.s(); !(_step7 = _iterator7.n()).done;) {
						var _step7$value = _slicedToArray(_step7.value, 2), node = _step7$value[0], path = _step7$value[1];
						if (Node.isText(node)) yield [node, path];
					}
				} catch (err) {
					_iterator7.e(err);
				} finally {
					_iterator7.f();
				}
			}();
		}
	};
	function ownKeys$g(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$g(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$g(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$g(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var Operation = {
		isNodeOperation: function isNodeOperation(value) {
			return Operation.isOperation(value) && value.type.endsWith("_node");
		},
		isOperation: function isOperation(value) {
			if (!isObject(value)) return false;
			switch (value.type) {
				case "insert_node": return Path.isPath(value.path) && Node.isNode(value.node);
				case "insert_text": return typeof value.offset === "number" && typeof value.text === "string" && Path.isPath(value.path);
				case "merge_node": return typeof value.position === "number" && Path.isPath(value.path) && isObject(value.properties);
				case "move_node": return Path.isPath(value.path) && Path.isPath(value.newPath);
				case "remove_node": return Path.isPath(value.path) && Node.isNode(value.node);
				case "remove_text": return typeof value.offset === "number" && typeof value.text === "string" && Path.isPath(value.path);
				case "set_node": return Path.isPath(value.path) && isObject(value.properties) && isObject(value.newProperties);
				case "set_selection": return value.properties === null && Range.isRange(value.newProperties) || value.newProperties === null && Range.isRange(value.properties) || isObject(value.properties) && isObject(value.newProperties);
				case "split_node": return Path.isPath(value.path) && typeof value.position === "number" && isObject(value.properties);
				default: return false;
			}
		},
		isOperationList: function isOperationList(value) {
			return Array.isArray(value) && value.every(function(val) {
				return Operation.isOperation(val);
			});
		},
		isSelectionOperation: function isSelectionOperation(value) {
			return Operation.isOperation(value) && value.type.endsWith("_selection");
		},
		isTextOperation: function isTextOperation(value) {
			return Operation.isOperation(value) && value.type.endsWith("_text");
		},
		inverse: function inverse(op) {
			switch (op.type) {
				case "insert_node": return _objectSpread$g(_objectSpread$g({}, op), {}, { type: "remove_node" });
				case "insert_text": return _objectSpread$g(_objectSpread$g({}, op), {}, { type: "remove_text" });
				case "merge_node": return _objectSpread$g(_objectSpread$g({}, op), {}, {
					type: "split_node",
					path: Path.previous(op.path)
				});
				case "move_node":
					var newPath = op.newPath, path = op.path;
					if (Path.equals(newPath, path)) return op;
					if (Path.isSibling(path, newPath)) return _objectSpread$g(_objectSpread$g({}, op), {}, {
						path: newPath,
						newPath: path
					});
					var inversePath = Path.transform(path, op);
					var inverseNewPath = Path.transform(Path.next(path), op);
					return _objectSpread$g(_objectSpread$g({}, op), {}, {
						path: inversePath,
						newPath: inverseNewPath
					});
				case "remove_node": return _objectSpread$g(_objectSpread$g({}, op), {}, { type: "insert_node" });
				case "remove_text": return _objectSpread$g(_objectSpread$g({}, op), {}, { type: "insert_text" });
				case "set_node":
					var properties = op.properties, newProperties = op.newProperties;
					return _objectSpread$g(_objectSpread$g({}, op), {}, {
						properties: newProperties,
						newProperties: properties
					});
				case "set_selection":
					var _properties = op.properties, _newProperties = op.newProperties;
					if (_properties == null) return _objectSpread$g(_objectSpread$g({}, op), {}, {
						properties: _newProperties,
						newProperties: null
					});
					else if (_newProperties == null) return _objectSpread$g(_objectSpread$g({}, op), {}, {
						properties: null,
						newProperties: _properties
					});
					else return _objectSpread$g(_objectSpread$g({}, op), {}, {
						properties: _newProperties,
						newProperties: _properties
					});
				case "split_node": return _objectSpread$g(_objectSpread$g({}, op), {}, {
					type: "merge_node",
					path: Path.next(op.path)
				});
			}
		}
	};
	var isObject = function isObject(value) {
		return _typeof(value) === "object" && value !== null;
	};
	/**
	* Custom deep equal comparison for Slate nodes. Since Slate only supports plain
	* values, arrays and nested objects, we don't need a general purpose deep
	* equality check.
	*
	* Slate objects are designed to be serialised, so missing keys are deliberately
	* normalised to undefined.
	*/
	var _isDeepEqual = function isDeepEqual(a, b) {
		if (Array.isArray(a) && Array.isArray(b)) {
			if (a.length !== b.length) return false;
			for (var i = 0; i < a.length; i++) if (!_isDeepEqual(a[i], b[i])) return false;
			return true;
		}
		if (isObject(a) && isObject(b)) {
			for (var key in a) if (!_isDeepEqual(Object.hasOwn(a, key) ? a[key] : void 0, Object.hasOwn(b, key) ? b[key] : void 0)) return false;
			for (var _key in b) if (a[_key] === void 0 && b[_key] !== void 0) return false;
			return true;
		}
		return a === b;
	};
	/**
	* Get the default location to insert content into the editor.
	* By default, use the selection as the target location. But if there is
	* no selection, insert at the end of the document since that is such a
	* common use case when inserting from a non-selected state.
	*/
	var getDefaultInsertLocation = function getDefaultInsertLocation(editor) {
		if (editor.selection) return editor.selection;
		else if (editor.children.length > 0) return Editor.end(editor, []);
		else return [0];
	};
	var matchPath = function matchPath(editor, path) {
		var node = _slicedToArray(Editor.node(editor, path), 1)[0];
		return function(n) {
			return n === node;
		};
	};
	function _createForOfIteratorHelper$m(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$m(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$m(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$m(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$m(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$m(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	/**
	* Get the distance to the end of the first character in a string of text.
	*/
	var getCharacterDistance = function getCharacterDistance(str) {
		var isRTL = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : false;
		var isLTR = !isRTL;
		var codepoints = isRTL ? codepointsIteratorRTL(str) : str;
		var left = CodepointType.None;
		var right = CodepointType.None;
		var distance = 0;
		var gb11 = null;
		var gb12Or13 = null;
		var gb9c = null;
		var _iterator = _createForOfIteratorHelper$m(codepoints), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var _char = _step.value;
				var code = _char.codePointAt(0);
				if (!code) break;
				var type = getCodepointType(_char, code);
				var _ref2 = _slicedToArray(isLTR ? [right, type] : [type, left], 2);
				left = _ref2[0];
				right = _ref2[1];
				if (intersects(left, CodepointType.ZWJ) && intersects(right, CodepointType.ExtPict)) {
					if (isLTR) gb11 = endsWithEmojiZWJ(str.substring(0, distance));
					else gb11 = endsWithEmojiZWJ(str.substring(0, str.length - distance));
					if (!gb11) break;
				}
				if (intersects(left, CodepointType.RI) && intersects(right, CodepointType.RI)) {
					if (gb12Or13 !== null) gb12Or13 = !gb12Or13;
					else if (isLTR) gb12Or13 = true;
					else gb12Or13 = endsWithOddNumberOfRIs(str.substring(0, str.length - distance));
					if (!gb12Or13) break;
				}
				if (intersects(left, CodepointType.InCBLinker | CodepointType.InCBExtend) && intersects(right, CodepointType.InCBConsonant)) {
					if (isLTR) gb9c = endsWithConjunctLinker(str.substring(0, distance));
					else gb9c = endsWithConjunctLinker(str.substring(0, str.length - distance));
					if (!gb9c) break;
				}
				if (left !== CodepointType.None && right !== CodepointType.None && isBoundaryPair(left, right)) break;
				distance += _char.length;
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		return distance || 1;
	};
	var SPACE = /\s/;
	var PUNCTUATION = /[\u002B\u0021-\u0023\u0025-\u002A\u002C-\u002F\u003A\u003B\u003F\u0040\u005B-\u005D\u005F\u007B\u007D\u00A1\u00A7\u00AB\u00B6\u00B7\u00BB\u00BF\u037E\u0387\u055A-\u055F\u0589\u058A\u05BE\u05C0\u05C3\u05C6\u05F3\u05F4\u0609\u060A\u060C\u060D\u061B\u061E\u061F\u066A-\u066D\u06D4\u0700-\u070D\u07F7-\u07F9\u0830-\u083E\u085E\u0964\u0965\u0970\u0AF0\u0DF4\u0E4F\u0E5A\u0E5B\u0F04-\u0F12\u0F14\u0F3A-\u0F3D\u0F85\u0FD0-\u0FD4\u0FD9\u0FDA\u104A-\u104F\u10FB\u1360-\u1368\u1400\u166D\u166E\u169B\u169C\u16EB-\u16ED\u1735\u1736\u17D4-\u17D6\u17D8-\u17DA\u1800-\u180A\u1944\u1945\u1A1E\u1A1F\u1AA0-\u1AA6\u1AA8-\u1AAD\u1B5A-\u1B60\u1BFC-\u1BFF\u1C3B-\u1C3F\u1C7E\u1C7F\u1CC0-\u1CC7\u1CD3\u2010-\u2027\u2030-\u2043\u2045-\u2051\u2053-\u205E\u207D\u207E\u208D\u208E\u2329\u232A\u2768-\u2775\u27C5\u27C6\u27E6-\u27EF\u2983-\u2998\u29D8-\u29DB\u29FC\u29FD\u2CF9-\u2CFC\u2CFE\u2CFF\u2D70\u2E00-\u2E2E\u2E30-\u2E3B\u3001-\u3003\u3008-\u3011\u3014-\u301F\u3030\u303D\u30A0\u30FB\uA4FE\uA4FF\uA60D-\uA60F\uA673\uA67E\uA6F2-\uA6F7\uA874-\uA877\uA8CE\uA8CF\uA8F8-\uA8FA\uA92E\uA92F\uA95F\uA9C1-\uA9CD\uA9DE\uA9DF\uAA5C-\uAA5F\uAADE\uAADF\uAAF0\uAAF1\uABEB\uFD3E\uFD3F\uFE10-\uFE19\uFE30-\uFE52\uFE54-\uFE61\uFE63\uFE68\uFE6A\uFE6B\uFF01-\uFF03\uFF05-\uFF0A\uFF0C-\uFF0F\uFF1A\uFF1B\uFF1F\uFF20\uFF3B-\uFF3D\uFF3F\uFF5B\uFF5D\uFF5F-\uFF65]/;
	var CHAMELEON = /['\u2018\u2019]/;
	var segmentWords = function segmentWords(text) {
		return typeof Intl === "undefined" || typeof Intl.Segmenter !== "function" ? void 0 : new Intl.Segmenter(void 0, { granularity: "word" }).segment(text);
	};
	/**
	* Get the distance to the end of the first word in a string of text.
	*/
	var getWordDistance = function getWordDistance(text) {
		var _segmentWords;
		var isRTL = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : false;
		var isWordChar = arguments.length > 2 ? arguments[2] : void 0;
		var dist = 0;
		var wordStart = -1;
		var rest = text;
		while (rest.length > 0) {
			var charDist = getCharacterDistance(rest, isRTL);
			var _splitByCharacterDist2 = _slicedToArray(splitByCharacterDistance(rest, charDist, isRTL), 2), _char2 = _splitByCharacterDist2[0], remaining = _splitByCharacterDist2[1];
			if (isWordChar ? isWordChar(_char2) : _isWordCharacter(_char2, remaining, isRTL)) {
				if (wordStart < 0) wordStart = dist;
			} else if (wordStart >= 0) break;
			dist += charDist;
			rest = remaining;
		}
		if (isWordChar || wordStart < 0) return dist;
		var word = isRTL ? text.slice(text.length - dist, text.length - wordStart) : text.slice(wordStart, dist);
		var segment = (_segmentWords = segmentWords(word)) === null || _segmentWords === void 0 ? void 0 : _segmentWords.containing(isRTL ? word.length - 1 : 0);
		if (!(segment !== null && segment !== void 0 && segment.isWordLike)) return dist;
		return isRTL ? wordStart + word.length - segment.index : wordStart + segment.segment.length;
	};
	var getWordBounds = function getWordBounds(text, offset, isWordChar) {
		var matches = function matches(_char3, remaining, isRTL) {
			return isWordChar ? isWordChar(_char3) : _isWordCharacter(_char3, remaining, isRTL);
		};
		var start = offset;
		var before = text.slice(0, offset);
		while (before.length > 0) {
			var dist = getCharacterDistance(before, true);
			var _splitByCharacterDist4 = _slicedToArray(splitByCharacterDistance(before, dist, true), 2), _char4 = _splitByCharacterDist4[0], remaining = _splitByCharacterDist4[1];
			if (!matches(_char4, remaining, true)) break;
			start -= dist;
			before = remaining;
		}
		var end = offset;
		var after = text.slice(offset);
		while (after.length > 0) {
			var _dist = getCharacterDistance(after);
			var _splitByCharacterDist6 = _slicedToArray(splitByCharacterDistance(after, _dist), 2), _char5 = _splitByCharacterDist6[0], _remaining = _splitByCharacterDist6[1];
			if (!matches(_char5, _remaining, false)) break;
			end += _dist;
			after = _remaining;
		}
		if (isWordChar || start === end) return [start, end];
		var segments = segmentWords(text.slice(start, end));
		var local = offset - start;
		var segment = [local > 0 ? segments === null || segments === void 0 ? void 0 : segments.containing(local - 1) : void 0, local < end - start ? segments === null || segments === void 0 ? void 0 : segments.containing(local) : void 0].find(function(candidate) {
			return candidate === null || candidate === void 0 ? void 0 : candidate.isWordLike;
		});
		return segment ? [start + segment.index, start + segment.index + segment.segment.length] : [start, end];
	};
	/**
	* Split a string in two parts at a given distance starting from the end when
	* `isRTL` is set to `true`.
	*/
	var splitByCharacterDistance = function splitByCharacterDistance(str, dist, isRTL) {
		if (isRTL) {
			var at = str.length - dist;
			return [str.slice(at, str.length), str.slice(0, at)];
		}
		return [str.slice(0, dist), str.slice(dist)];
	};
	/**
	* Check if a character is a word character. The `remaining` argument is used
	* because sometimes you must read subsequent characters to truly determine it.
	*/
	var _isWordCharacter = function isWordCharacter(_char6, remaining) {
		var isRTL = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : false;
		if (SPACE.test(_char6)) return false;
		if (CHAMELEON.test(_char6)) {
			var _splitByCharacterDist8 = _slicedToArray(splitByCharacterDistance(remaining, getCharacterDistance(remaining, isRTL), isRTL), 2), nextChar = _splitByCharacterDist8[0], nextRemaining = _splitByCharacterDist8[1];
			if (_isWordCharacter(nextChar, nextRemaining, isRTL)) return true;
		}
		if (PUNCTUATION.test(_char6)) return false;
		return true;
	};
	/**
	* Iterate on codepoints from right to left.
	*/
	var codepointsIteratorRTL = function* codepointsIteratorRTL(str) {
		var end = str.length - 1;
		for (var i = 0; i < str.length; i++) {
			var char1 = str.charAt(end - i);
			if (isLowSurrogate(char1.charCodeAt(0))) {
				var char2 = str.charAt(end - i - 1);
				if (isHighSurrogate(char2.charCodeAt(0))) {
					yield char2 + char1;
					i++;
					continue;
				}
			}
			yield char1;
		}
	};
	/**
	* Is `charCode` a high surrogate.
	*
	* https://en.wikipedia.org/wiki/Universal_Character_Set_characters#Surrogates
	*/
	var isHighSurrogate = function isHighSurrogate(charCode) {
		return charCode >= 55296 && charCode <= 56319;
	};
	/**
	* Is `charCode` a low surrogate.
	*
	* https://en.wikipedia.org/wiki/Universal_Character_Set_characters#Surrogates
	*/
	var isLowSurrogate = function isLowSurrogate(charCode) {
		return charCode >= 56320 && charCode <= 57343;
	};
	var CodepointType;
	(function(CodepointType) {
		CodepointType[CodepointType["None"] = 0] = "None";
		CodepointType[CodepointType["Extend"] = 1] = "Extend";
		CodepointType[CodepointType["ZWJ"] = 2] = "ZWJ";
		CodepointType[CodepointType["RI"] = 4] = "RI";
		CodepointType[CodepointType["Prepend"] = 8] = "Prepend";
		CodepointType[CodepointType["SpacingMark"] = 16] = "SpacingMark";
		CodepointType[CodepointType["L"] = 32] = "L";
		CodepointType[CodepointType["V"] = 64] = "V";
		CodepointType[CodepointType["T"] = 128] = "T";
		CodepointType[CodepointType["LV"] = 256] = "LV";
		CodepointType[CodepointType["LVT"] = 512] = "LVT";
		CodepointType[CodepointType["ExtPict"] = 1024] = "ExtPict";
		CodepointType[CodepointType["Any"] = 2048] = "Any";
		CodepointType[CodepointType["InCBConsonant"] = 4096] = "InCBConsonant";
		CodepointType[CodepointType["InCBExtend"] = 8192] = "InCBExtend";
		CodepointType[CodepointType["InCBLinker"] = 16384] = "InCBLinker";
	})(CodepointType || (CodepointType = {}));
	var reExtend = /^(?:[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7-\u05C9\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0711\u0730-\u074A\u07A6-\u07B0\u07EB-\u07F3\u07FD\u0816-\u0819\u081B-\u0823\u0825-\u0827\u0829-\u082D\u0859-\u085B\u0897-\u089F\u08CA-\u08E1\u08E3-\u0902\u093A\u093C\u0941-\u0948\u094D\u0951-\u0957\u0962\u0963\u0981\u09BC\u09BE\u09C1-\u09C4\u09CD\u09D7\u09E2\u09E3\u09FE\u0A01\u0A02\u0A3C\u0A41\u0A42\u0A47\u0A48\u0A4B-\u0A4D\u0A51\u0A70\u0A71\u0A75\u0A81\u0A82\u0ABC\u0AC1-\u0AC5\u0AC7\u0AC8\u0ACD\u0AE2\u0AE3\u0AFA-\u0AFF\u0B01\u0B3C\u0B3E\u0B3F\u0B41-\u0B44\u0B4D\u0B53-\u0B57\u0B62\u0B63\u0B82\u0BBE\u0BC0\u0BCD\u0BD7\u0C00\u0C04\u0C3C\u0C3E-\u0C40\u0C46-\u0C48\u0C4A-\u0C4D\u0C55\u0C56\u0C62\u0C63\u0C81\u0CBC\u0CBF\u0CC0\u0CC2\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5\u0CD6\u0CE2\u0CE3\u0D00\u0D01\u0D3B\u0D3C\u0D3E\u0D41-\u0D44\u0D4D\u0D57\u0D62\u0D63\u0D81\u0DCA\u0DCF\u0DD2-\u0DD4\u0DD6\u0DDF\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0F18\u0F19\u0F35\u0F37\u0F39\u0F71-\u0F7E\u0F80-\u0F84\u0F86\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102D-\u1030\u1032-\u1037\u1039\u103A\u103D\u103E\u1058\u1059\u105E-\u1060\u1071-\u1074\u1082\u1085\u1086\u108D\u109D\u135D-\u135F\u1712-\u1715\u1732-\u1734\u1752\u1753\u1772\u1773\u17B4\u17B5\u17B7-\u17BD\u17C6\u17C9-\u17D3\u17DD\u180B-\u180D\u180F\u1885\u1886\u18A9\u1920-\u1922\u1927\u1928\u1932\u1939-\u193B\u1A17\u1A18\u1A1B\u1A56\u1A58-\u1A5E\u1A60\u1A62\u1A65-\u1A6C\u1A73-\u1A7C\u1A7F\u1AB0-\u1AF0\u1B00-\u1B03\u1B34-\u1B3D\u1B42-\u1B44\u1B6B-\u1B73\u1B80\u1B81\u1BA2-\u1BA5\u1BA8-\u1BAD\u1BE6\u1BE8\u1BE9\u1BED\u1BEF-\u1BF3\u1C2C-\u1C33\u1C36\u1C37\u1CD0-\u1CD2\u1CD4-\u1CE0\u1CE2-\u1CE8\u1CED\u1CF4\u1CF8\u1CF9\u1DC0-\u1DFF\u200C\u20D0-\u20F0\u2CEF-\u2CF1\u2D7F\u2DE0-\u2DFF\u302A-\u302F\u3099\u309A\uA66F-\uA672\uA674-\uA67D\uA69E\uA69F\uA6F0\uA6F1\uA802\uA806\uA80B\uA825\uA826\uA82C\uA8C4\uA8C5\uA8E0-\uA8F1\uA8FF\uA926-\uA92D\uA947-\uA951\uA953\uA980-\uA982\uA9B3\uA9B6-\uA9B9\uA9BC\uA9BD\uA9C0\uA9E5\uAA29-\uAA2E\uAA31\uAA32\uAA35\uAA36\uAA43\uAA4C\uAA7C\uAAB0\uAAB2-\uAAB4\uAAB7\uAAB8\uAABE\uAABF\uAAC1\uAAEC\uAAED\uAAF6\uABE5\uABE8\uABED\uFB1E\uFE00-\uFE0F\uFE20-\uFE2F\uFF9E\uFF9F]|\uD800[\uDDFD\uDEE0\uDF76-\uDF7A]|\uD802[\uDE01-\uDE03\uDE05\uDE06\uDE0C-\uDE0F\uDE38-\uDE3A\uDE3F\uDEE5\uDEE6]|\uD803[\uDD24-\uDD27\uDD69-\uDD6D\uDEAB\uDEAC\uDECB-\uDECF\uDEF0-\uDEFF\uDF46-\uDF50\uDF82-\uDF85]|\uD804[\uDC01\uDC38-\uDC46\uDC70\uDC73\uDC74\uDC7F-\uDC81\uDCB3-\uDCB6\uDCB9\uDCBA\uDCC2\uDD00-\uDD02\uDD27-\uDD2B\uDD2D-\uDD34\uDD73\uDD80\uDD81\uDDB6-\uDDBE\uDDC0\uDDC9-\uDDCC\uDDCF\uDE2F-\uDE31\uDE34-\uDE37\uDE3E\uDE41\uDEDF\uDEE3-\uDEEA\uDF00\uDF01\uDF3B\uDF3C\uDF3E\uDF40\uDF4D\uDF57\uDF66-\uDF6C\uDF70-\uDF74\uDFB8\uDFBB-\uDFC0\uDFC2\uDFC5\uDFC7-\uDFC9\uDFCE-\uDFD0\uDFD2\uDFE1\uDFE2]|\uD805[\uDC38-\uDC3F\uDC42-\uDC44\uDC46\uDC5E\uDCB0\uDCB3-\uDCB8\uDCBA\uDCBD\uDCBF\uDCC0\uDCC2\uDCC3\uDDAF\uDDB2-\uDDB5\uDDBC\uDDBD\uDDBF\uDDC0\uDDDC\uDDDD\uDE33-\uDE3A\uDE3D\uDE3F\uDE40\uDEAB\uDEAD\uDEB0-\uDEB7\uDF1D\uDF1F\uDF22-\uDF25\uDF27-\uDF2B]|\uD806[\uDC2F-\uDC37\uDC39\uDC3A\uDD30\uDD3B-\uDD3E\uDD43\uDDD4-\uDDD7\uDDDA\uDDDB\uDDE0\uDE01-\uDE0A\uDE33-\uDE38\uDE3B-\uDE3E\uDE47\uDE51-\uDE56\uDE59-\uDE5B\uDE8A-\uDE96\uDE98\uDE99\uDF60\uDF62-\uDF64\uDF66]|\uD807[\uDC30-\uDC36\uDC38-\uDC3D\uDC3F\uDC92-\uDCA7\uDCAA-\uDCB0\uDCB2\uDCB3\uDCB5\uDCB6\uDD31-\uDD36\uDD3A\uDD3C\uDD3D\uDD3F-\uDD45\uDD47\uDD90\uDD91\uDD95\uDD97\uDDF0\uDEF3\uDEF4\uDF00\uDF01\uDF36-\uDF3A\uDF40-\uDF42\uDF5A]|\uD80D[\uDC40\uDC47-\uDC55]|\uD818[\uDD1E-\uDD29\uDD2D-\uDD2F]|\uD81A[\uDEF0-\uDEF4\uDF30-\uDF36]|\uD81B[\uDF4F\uDF8F-\uDF92\uDFE4\uDFF0\uDFF1]|\uD82F[\uDC9D\uDC9E]|\uD833[\uDF00-\uDF2D\uDF30-\uDF46]|\uD834[\uDD27\uDD28\uDD65-\uDD69\uDD6D-\uDD72\uDD7B-\uDD82\uDD85-\uDD8B\uDDAA-\uDDAD\uDE42-\uDE44\uDE50-\uDE52\uDE5B\uDE5C\uDE5F\uDE80\uDE81]|\uD836[\uDE00-\uDE36\uDE3B-\uDE6C\uDE75\uDE84\uDE9B-\uDE9F\uDEA1-\uDEAF]|\uD838[\uDC00-\uDC06\uDC08-\uDC18\uDC1B-\uDC21\uDC23\uDC24\uDC26-\uDC2A\uDC8F\uDD30-\uDD36\uDEAE\uDEEC-\uDEEF]|\uD839[\uDCEC-\uDCEF\uDDEE\uDDEF\uDEE3\uDEE6\uDEEE\uDEEF\uDEF5]|\uD83A[\uDCD0-\uDCD6\uDD44-\uDD4A]|\uD83C[\uDFFB-\uDFFF]|\uDB40[\uDC20-\uDC7F\uDD00-\uDDEF])$/;
	var rePrepend = /^(?:[\u0600-\u0605\u06DD\u070F\u0890\u0891\u08E2\u0D4E]|\uD804[\uDCBD\uDCCD\uDDC2\uDDC3]|\uD806[\uDD3F\uDD41\uDE3A\uDE84-\uDE89]|\uD807\uDD46)$/;
	var reSpacingMark = /^(?:[\u0903\u093B\u093E-\u0940\u0949-\u094C\u094E\u094F\u0982\u0983\u09BF\u09C0\u09C7\u09C8\u09CB\u09CC\u0A03\u0A3E-\u0A40\u0A83\u0ABE-\u0AC0\u0AC9\u0ACB\u0ACC\u0B02\u0B03\u0B40\u0B47\u0B48\u0B4B\u0B4C\u0BBF\u0BC1\u0BC2\u0BC6-\u0BC8\u0BCA-\u0BCC\u0C01-\u0C03\u0C41-\u0C44\u0C82\u0C83\u0CBE\u0CC0\u0CC1\u0CC3\u0CC4\u0CC7\u0CC8\u0CCA\u0CCB\u0D02\u0D03\u0D3F\u0D40\u0D46-\u0D48\u0D4A-\u0D4C\u0D82\u0D83\u0DD0\u0DD1\u0DD8-\u0DDE\u0DF2\u0DF3\u0E33\u0EB3\u0F3E\u0F3F\u0F7F\u1031\u103B\u103C\u1056\u1057\u1084\u1715\u1734\u17B6\u17BE-\u17C5\u17C7\u17C8\u1923-\u1926\u1929-\u192B\u1930\u1931\u1933-\u1938\u1A19\u1A1A\u1A55\u1A57\u1A6D-\u1A72\u1B04\u1B3B\u1B3D-\u1B41\u1B43\u1B44\u1B82\u1BA1\u1BA6\u1BA7\u1BAA\u1BE7\u1BEA-\u1BEC\u1BEE\u1BF2\u1BF3\u1C24-\u1C2B\u1C34\u1C35\u1CE1\u1CF7\uA823\uA824\uA827\uA880\uA881\uA8B4-\uA8C3\uA952\uA953\uA983\uA9B4\uA9B5\uA9BA\uA9BB\uA9BE-\uA9C0\uAA2F\uAA30\uAA33\uAA34\uAA4D\uAAEB\uAAEE\uAAEF\uAAF5\uABE3\uABE4\uABE6\uABE7\uABE9\uABEA\uABEC]|\uD804[\uDC00\uDC02\uDC82\uDCB0-\uDCB2\uDCB7\uDCB8\uDD2C\uDD45\uDD46\uDD82\uDDB3-\uDDB5\uDDBF\uDDC0\uDDCE\uDE2C-\uDE2E\uDE32\uDE33\uDE35\uDEE0-\uDEE2\uDF02\uDF03\uDF3F\uDF41-\uDF44\uDF47\uDF48\uDF4B-\uDF4D\uDF62\uDF63]|\uD805[\uDC35-\uDC37\uDC40\uDC41\uDC45\uDCB1\uDCB2\uDCB9\uDCBB\uDCBC\uDCBE\uDCC1\uDDB0\uDDB1\uDDB8-\uDDBB\uDDBE\uDE30-\uDE32\uDE3B\uDE3C\uDE3E\uDEAC\uDEAE\uDEAF\uDEB6\uDF26]|\uD806[\uDC2C-\uDC2E\uDC38\uDD31-\uDD35\uDD37\uDD38\uDD3D\uDD40\uDD42\uDDD1-\uDDD3\uDDDC-\uDDDF\uDDE4\uDE39\uDE57\uDE58\uDE97]|\uD807[\uDC2F\uDC3E\uDCA9\uDCB1\uDCB4\uDD8A-\uDD8E\uDD93\uDD94\uDD96\uDEF5\uDEF6]|\uD81B[\uDF51-\uDF87\uDFF0\uDFF1]|\uD834[\uDD66\uDD6D])$/;
	var reL = /^[\u1100-\u115F\uA960-\uA97C]$/;
	var reV = /^[\u1160-\u11A7\uD7B0-\uD7C6]$/;
	var reT = /^[\u11A8-\u11FF\uD7CB-\uD7FB]$/;
	var reLV = /^[\uAC00\uAC1C\uAC38\uAC54\uAC70\uAC8C\uACA8\uACC4\uACE0\uACFC\uAD18\uAD34\uAD50\uAD6C\uAD88\uADA4\uADC0\uADDC\uADF8\uAE14\uAE30\uAE4C\uAE68\uAE84\uAEA0\uAEBC\uAED8\uAEF4\uAF10\uAF2C\uAF48\uAF64\uAF80\uAF9C\uAFB8\uAFD4\uAFF0\uB00C\uB028\uB044\uB060\uB07C\uB098\uB0B4\uB0D0\uB0EC\uB108\uB124\uB140\uB15C\uB178\uB194\uB1B0\uB1CC\uB1E8\uB204\uB220\uB23C\uB258\uB274\uB290\uB2AC\uB2C8\uB2E4\uB300\uB31C\uB338\uB354\uB370\uB38C\uB3A8\uB3C4\uB3E0\uB3FC\uB418\uB434\uB450\uB46C\uB488\uB4A4\uB4C0\uB4DC\uB4F8\uB514\uB530\uB54C\uB568\uB584\uB5A0\uB5BC\uB5D8\uB5F4\uB610\uB62C\uB648\uB664\uB680\uB69C\uB6B8\uB6D4\uB6F0\uB70C\uB728\uB744\uB760\uB77C\uB798\uB7B4\uB7D0\uB7EC\uB808\uB824\uB840\uB85C\uB878\uB894\uB8B0\uB8CC\uB8E8\uB904\uB920\uB93C\uB958\uB974\uB990\uB9AC\uB9C8\uB9E4\uBA00\uBA1C\uBA38\uBA54\uBA70\uBA8C\uBAA8\uBAC4\uBAE0\uBAFC\uBB18\uBB34\uBB50\uBB6C\uBB88\uBBA4\uBBC0\uBBDC\uBBF8\uBC14\uBC30\uBC4C\uBC68\uBC84\uBCA0\uBCBC\uBCD8\uBCF4\uBD10\uBD2C\uBD48\uBD64\uBD80\uBD9C\uBDB8\uBDD4\uBDF0\uBE0C\uBE28\uBE44\uBE60\uBE7C\uBE98\uBEB4\uBED0\uBEEC\uBF08\uBF24\uBF40\uBF5C\uBF78\uBF94\uBFB0\uBFCC\uBFE8\uC004\uC020\uC03C\uC058\uC074\uC090\uC0AC\uC0C8\uC0E4\uC100\uC11C\uC138\uC154\uC170\uC18C\uC1A8\uC1C4\uC1E0\uC1FC\uC218\uC234\uC250\uC26C\uC288\uC2A4\uC2C0\uC2DC\uC2F8\uC314\uC330\uC34C\uC368\uC384\uC3A0\uC3BC\uC3D8\uC3F4\uC410\uC42C\uC448\uC464\uC480\uC49C\uC4B8\uC4D4\uC4F0\uC50C\uC528\uC544\uC560\uC57C\uC598\uC5B4\uC5D0\uC5EC\uC608\uC624\uC640\uC65C\uC678\uC694\uC6B0\uC6CC\uC6E8\uC704\uC720\uC73C\uC758\uC774\uC790\uC7AC\uC7C8\uC7E4\uC800\uC81C\uC838\uC854\uC870\uC88C\uC8A8\uC8C4\uC8E0\uC8FC\uC918\uC934\uC950\uC96C\uC988\uC9A4\uC9C0\uC9DC\uC9F8\uCA14\uCA30\uCA4C\uCA68\uCA84\uCAA0\uCABC\uCAD8\uCAF4\uCB10\uCB2C\uCB48\uCB64\uCB80\uCB9C\uCBB8\uCBD4\uCBF0\uCC0C\uCC28\uCC44\uCC60\uCC7C\uCC98\uCCB4\uCCD0\uCCEC\uCD08\uCD24\uCD40\uCD5C\uCD78\uCD94\uCDB0\uCDCC\uCDE8\uCE04\uCE20\uCE3C\uCE58\uCE74\uCE90\uCEAC\uCEC8\uCEE4\uCF00\uCF1C\uCF38\uCF54\uCF70\uCF8C\uCFA8\uCFC4\uCFE0\uCFFC\uD018\uD034\uD050\uD06C\uD088\uD0A4\uD0C0\uD0DC\uD0F8\uD114\uD130\uD14C\uD168\uD184\uD1A0\uD1BC\uD1D8\uD1F4\uD210\uD22C\uD248\uD264\uD280\uD29C\uD2B8\uD2D4\uD2F0\uD30C\uD328\uD344\uD360\uD37C\uD398\uD3B4\uD3D0\uD3EC\uD408\uD424\uD440\uD45C\uD478\uD494\uD4B0\uD4CC\uD4E8\uD504\uD520\uD53C\uD558\uD574\uD590\uD5AC\uD5C8\uD5E4\uD600\uD61C\uD638\uD654\uD670\uD68C\uD6A8\uD6C4\uD6E0\uD6FC\uD718\uD734\uD750\uD76C\uD788]$/;
	var reLVT = /^[\uAC01-\uAC1B\uAC1D-\uAC37\uAC39-\uAC53\uAC55-\uAC6F\uAC71-\uAC8B\uAC8D-\uACA7\uACA9-\uACC3\uACC5-\uACDF\uACE1-\uACFB\uACFD-\uAD17\uAD19-\uAD33\uAD35-\uAD4F\uAD51-\uAD6B\uAD6D-\uAD87\uAD89-\uADA3\uADA5-\uADBF\uADC1-\uADDB\uADDD-\uADF7\uADF9-\uAE13\uAE15-\uAE2F\uAE31-\uAE4B\uAE4D-\uAE67\uAE69-\uAE83\uAE85-\uAE9F\uAEA1-\uAEBB\uAEBD-\uAED7\uAED9-\uAEF3\uAEF5-\uAF0F\uAF11-\uAF2B\uAF2D-\uAF47\uAF49-\uAF63\uAF65-\uAF7F\uAF81-\uAF9B\uAF9D-\uAFB7\uAFB9-\uAFD3\uAFD5-\uAFEF\uAFF1-\uB00B\uB00D-\uB027\uB029-\uB043\uB045-\uB05F\uB061-\uB07B\uB07D-\uB097\uB099-\uB0B3\uB0B5-\uB0CF\uB0D1-\uB0EB\uB0ED-\uB107\uB109-\uB123\uB125-\uB13F\uB141-\uB15B\uB15D-\uB177\uB179-\uB193\uB195-\uB1AF\uB1B1-\uB1CB\uB1CD-\uB1E7\uB1E9-\uB203\uB205-\uB21F\uB221-\uB23B\uB23D-\uB257\uB259-\uB273\uB275-\uB28F\uB291-\uB2AB\uB2AD-\uB2C7\uB2C9-\uB2E3\uB2E5-\uB2FF\uB301-\uB31B\uB31D-\uB337\uB339-\uB353\uB355-\uB36F\uB371-\uB38B\uB38D-\uB3A7\uB3A9-\uB3C3\uB3C5-\uB3DF\uB3E1-\uB3FB\uB3FD-\uB417\uB419-\uB433\uB435-\uB44F\uB451-\uB46B\uB46D-\uB487\uB489-\uB4A3\uB4A5-\uB4BF\uB4C1-\uB4DB\uB4DD-\uB4F7\uB4F9-\uB513\uB515-\uB52F\uB531-\uB54B\uB54D-\uB567\uB569-\uB583\uB585-\uB59F\uB5A1-\uB5BB\uB5BD-\uB5D7\uB5D9-\uB5F3\uB5F5-\uB60F\uB611-\uB62B\uB62D-\uB647\uB649-\uB663\uB665-\uB67F\uB681-\uB69B\uB69D-\uB6B7\uB6B9-\uB6D3\uB6D5-\uB6EF\uB6F1-\uB70B\uB70D-\uB727\uB729-\uB743\uB745-\uB75F\uB761-\uB77B\uB77D-\uB797\uB799-\uB7B3\uB7B5-\uB7CF\uB7D1-\uB7EB\uB7ED-\uB807\uB809-\uB823\uB825-\uB83F\uB841-\uB85B\uB85D-\uB877\uB879-\uB893\uB895-\uB8AF\uB8B1-\uB8CB\uB8CD-\uB8E7\uB8E9-\uB903\uB905-\uB91F\uB921-\uB93B\uB93D-\uB957\uB959-\uB973\uB975-\uB98F\uB991-\uB9AB\uB9AD-\uB9C7\uB9C9-\uB9E3\uB9E5-\uB9FF\uBA01-\uBA1B\uBA1D-\uBA37\uBA39-\uBA53\uBA55-\uBA6F\uBA71-\uBA8B\uBA8D-\uBAA7\uBAA9-\uBAC3\uBAC5-\uBADF\uBAE1-\uBAFB\uBAFD-\uBB17\uBB19-\uBB33\uBB35-\uBB4F\uBB51-\uBB6B\uBB6D-\uBB87\uBB89-\uBBA3\uBBA5-\uBBBF\uBBC1-\uBBDB\uBBDD-\uBBF7\uBBF9-\uBC13\uBC15-\uBC2F\uBC31-\uBC4B\uBC4D-\uBC67\uBC69-\uBC83\uBC85-\uBC9F\uBCA1-\uBCBB\uBCBD-\uBCD7\uBCD9-\uBCF3\uBCF5-\uBD0F\uBD11-\uBD2B\uBD2D-\uBD47\uBD49-\uBD63\uBD65-\uBD7F\uBD81-\uBD9B\uBD9D-\uBDB7\uBDB9-\uBDD3\uBDD5-\uBDEF\uBDF1-\uBE0B\uBE0D-\uBE27\uBE29-\uBE43\uBE45-\uBE5F\uBE61-\uBE7B\uBE7D-\uBE97\uBE99-\uBEB3\uBEB5-\uBECF\uBED1-\uBEEB\uBEED-\uBF07\uBF09-\uBF23\uBF25-\uBF3F\uBF41-\uBF5B\uBF5D-\uBF77\uBF79-\uBF93\uBF95-\uBFAF\uBFB1-\uBFCB\uBFCD-\uBFE7\uBFE9-\uC003\uC005-\uC01F\uC021-\uC03B\uC03D-\uC057\uC059-\uC073\uC075-\uC08F\uC091-\uC0AB\uC0AD-\uC0C7\uC0C9-\uC0E3\uC0E5-\uC0FF\uC101-\uC11B\uC11D-\uC137\uC139-\uC153\uC155-\uC16F\uC171-\uC18B\uC18D-\uC1A7\uC1A9-\uC1C3\uC1C5-\uC1DF\uC1E1-\uC1FB\uC1FD-\uC217\uC219-\uC233\uC235-\uC24F\uC251-\uC26B\uC26D-\uC287\uC289-\uC2A3\uC2A5-\uC2BF\uC2C1-\uC2DB\uC2DD-\uC2F7\uC2F9-\uC313\uC315-\uC32F\uC331-\uC34B\uC34D-\uC367\uC369-\uC383\uC385-\uC39F\uC3A1-\uC3BB\uC3BD-\uC3D7\uC3D9-\uC3F3\uC3F5-\uC40F\uC411-\uC42B\uC42D-\uC447\uC449-\uC463\uC465-\uC47F\uC481-\uC49B\uC49D-\uC4B7\uC4B9-\uC4D3\uC4D5-\uC4EF\uC4F1-\uC50B\uC50D-\uC527\uC529-\uC543\uC545-\uC55F\uC561-\uC57B\uC57D-\uC597\uC599-\uC5B3\uC5B5-\uC5CF\uC5D1-\uC5EB\uC5ED-\uC607\uC609-\uC623\uC625-\uC63F\uC641-\uC65B\uC65D-\uC677\uC679-\uC693\uC695-\uC6AF\uC6B1-\uC6CB\uC6CD-\uC6E7\uC6E9-\uC703\uC705-\uC71F\uC721-\uC73B\uC73D-\uC757\uC759-\uC773\uC775-\uC78F\uC791-\uC7AB\uC7AD-\uC7C7\uC7C9-\uC7E3\uC7E5-\uC7FF\uC801-\uC81B\uC81D-\uC837\uC839-\uC853\uC855-\uC86F\uC871-\uC88B\uC88D-\uC8A7\uC8A9-\uC8C3\uC8C5-\uC8DF\uC8E1-\uC8FB\uC8FD-\uC917\uC919-\uC933\uC935-\uC94F\uC951-\uC96B\uC96D-\uC987\uC989-\uC9A3\uC9A5-\uC9BF\uC9C1-\uC9DB\uC9DD-\uC9F7\uC9F9-\uCA13\uCA15-\uCA2F\uCA31-\uCA4B\uCA4D-\uCA67\uCA69-\uCA83\uCA85-\uCA9F\uCAA1-\uCABB\uCABD-\uCAD7\uCAD9-\uCAF3\uCAF5-\uCB0F\uCB11-\uCB2B\uCB2D-\uCB47\uCB49-\uCB63\uCB65-\uCB7F\uCB81-\uCB9B\uCB9D-\uCBB7\uCBB9-\uCBD3\uCBD5-\uCBEF\uCBF1-\uCC0B\uCC0D-\uCC27\uCC29-\uCC43\uCC45-\uCC5F\uCC61-\uCC7B\uCC7D-\uCC97\uCC99-\uCCB3\uCCB5-\uCCCF\uCCD1-\uCCEB\uCCED-\uCD07\uCD09-\uCD23\uCD25-\uCD3F\uCD41-\uCD5B\uCD5D-\uCD77\uCD79-\uCD93\uCD95-\uCDAF\uCDB1-\uCDCB\uCDCD-\uCDE7\uCDE9-\uCE03\uCE05-\uCE1F\uCE21-\uCE3B\uCE3D-\uCE57\uCE59-\uCE73\uCE75-\uCE8F\uCE91-\uCEAB\uCEAD-\uCEC7\uCEC9-\uCEE3\uCEE5-\uCEFF\uCF01-\uCF1B\uCF1D-\uCF37\uCF39-\uCF53\uCF55-\uCF6F\uCF71-\uCF8B\uCF8D-\uCFA7\uCFA9-\uCFC3\uCFC5-\uCFDF\uCFE1-\uCFFB\uCFFD-\uD017\uD019-\uD033\uD035-\uD04F\uD051-\uD06B\uD06D-\uD087\uD089-\uD0A3\uD0A5-\uD0BF\uD0C1-\uD0DB\uD0DD-\uD0F7\uD0F9-\uD113\uD115-\uD12F\uD131-\uD14B\uD14D-\uD167\uD169-\uD183\uD185-\uD19F\uD1A1-\uD1BB\uD1BD-\uD1D7\uD1D9-\uD1F3\uD1F5-\uD20F\uD211-\uD22B\uD22D-\uD247\uD249-\uD263\uD265-\uD27F\uD281-\uD29B\uD29D-\uD2B7\uD2B9-\uD2D3\uD2D5-\uD2EF\uD2F1-\uD30B\uD30D-\uD327\uD329-\uD343\uD345-\uD35F\uD361-\uD37B\uD37D-\uD397\uD399-\uD3B3\uD3B5-\uD3CF\uD3D1-\uD3EB\uD3ED-\uD407\uD409-\uD423\uD425-\uD43F\uD441-\uD45B\uD45D-\uD477\uD479-\uD493\uD495-\uD4AF\uD4B1-\uD4CB\uD4CD-\uD4E7\uD4E9-\uD503\uD505-\uD51F\uD521-\uD53B\uD53D-\uD557\uD559-\uD573\uD575-\uD58F\uD591-\uD5AB\uD5AD-\uD5C7\uD5C9-\uD5E3\uD5E5-\uD5FF\uD601-\uD61B\uD61D-\uD637\uD639-\uD653\uD655-\uD66F\uD671-\uD68B\uD68D-\uD6A7\uD6A9-\uD6C3\uD6C5-\uD6DF\uD6E1-\uD6FB\uD6FD-\uD717\uD719-\uD733\uD735-\uD74F\uD751-\uD76B\uD76D-\uD787\uD789-\uD7A3]$/;
	var reExtPict = /^(?:[\xA9\xAE\u203C\u2049\u2122\u2139\u2194-\u2199\u21A9\u21AA\u231A\u231B\u2328\u23CF\u23E9-\u23F3\u23F8-\u23FA\u24C2\u25AA\u25AB\u25B6\u25C0\u25FB-\u25FE\u2600-\u2604\u260E\u2611\u2614\u2615\u2618\u261D\u2620\u2622\u2623\u2626\u262A\u262E\u262F\u2638-\u263A\u2640\u2642\u2648-\u2653\u265F\u2660\u2663\u2665\u2666\u2668\u267B\u267E\u267F\u2692-\u2697\u2699\u269B\u269C\u26A0\u26A1\u26A7\u26AA\u26AB\u26B0\u26B1\u26BD\u26BE\u26C4\u26C5\u26C8\u26CE\u26CF\u26D1\u26D3\u26D4\u26E9\u26EA\u26F0-\u26F5\u26F7-\u26FA\u26FD\u2702\u2705\u2708-\u270D\u270F\u2712\u2714\u2716\u271D\u2721\u2728\u2733\u2734\u2744\u2747\u274C\u274E\u2753-\u2755\u2757\u2763\u2764\u2795-\u2797\u27A1\u27B0\u27BF\u2934\u2935\u2B05-\u2B07\u2B1B\u2B1C\u2B50\u2B55\u3030\u303D\u3297\u3299]|\uD83C[\uDC04\uDC2C-\uDC2F\uDC94-\uDC9F\uDCAF\uDCB0\uDCC0\uDCCF\uDCD0\uDCF6-\uDCFF\uDD70\uDD71\uDD7E\uDD7F\uDD8E\uDD91-\uDD9A\uDDAF-\uDDE5\uDE01-\uDE0F\uDE1A\uDE2F\uDE32-\uDE3A\uDE3C-\uDE3F\uDE49-\uDE5F\uDE66-\uDF21\uDF24-\uDF93\uDF96\uDF97\uDF99-\uDF9B\uDF9E-\uDFF0\uDFF3-\uDFF5\uDFF7-\uDFFA]|\uD83D[\uDC00-\uDCFD\uDCFF-\uDD3D\uDD49-\uDD4E\uDD50-\uDD67\uDD6F\uDD70\uDD73-\uDD7A\uDD87\uDD8A-\uDD8D\uDD90\uDD95\uDD96\uDDA4\uDDA5\uDDA8\uDDB1\uDDB2\uDDBC\uDDC2-\uDDC4\uDDD1-\uDDD3\uDDDC-\uDDDE\uDDE1\uDDE3\uDDE8\uDDEF\uDDF3\uDDFA-\uDE4F\uDE80-\uDEC5\uDECB-\uDED2\uDED5-\uDEE5\uDEE9\uDEEB-\uDEF0\uDEF3-\uDEFF\uDFDC-\uDFF0]|\uD83E[\uDC0C-\uDC0F\uDC48-\uDC4F\uDC5A-\uDC5F\uDC88-\uDC8F\uDCAE\uDCAF\uDCBC-\uDCBF\uDCC2-\uDCCF\uDCD9-\uDCFF\uDD0C-\uDD3A\uDD3C-\uDD45\uDD47-\uDDFF\uDE58-\uDE5F\uDE6E-\uDEFF]|\uD83F[\uDC00-\uDFFD])$/;
	var reInCBConsonant = /^(?:[\u0915-\u0939\u0958-\u095F\u0978-\u097F\u0995-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09DC\u09DD\u09DF\u09F0\u09F1\u0A95-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0AF9\u0B15-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B5C\u0B5D\u0B5F\u0B71\u0C15-\u0C28\u0C2A-\u0C39\u0C58-\u0C5A\u0D15-\u0D3A\u1000-\u102A\u103F\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u1780-\u17B3\u1A20-\u1A54\u1B0B\u1B0C\u1B13-\u1B33\u1B45-\u1B4C\u1B83-\u1BA0\u1BAE\u1BAF\u1BBB-\u1BBD\uA989-\uA98B\uA98F-\uA9B2\uA9E0-\uA9E4\uA9E7-\uA9EF\uA9FA-\uA9FE\uAA60-\uAA6F\uAA71-\uAA73\uAA7A\uAA7E\uAA7F\uAAE0-\uAAEA\uABC0-\uABDA]|\uD802[\uDE00\uDE10-\uDE13\uDE15-\uDE17\uDE19-\uDE35]|\uD804[\uDD03-\uDD26\uDD44\uDD47\uDF80-\uDF89\uDF8B\uDF8E\uDF90-\uDFB5]|\uD806[\uDD00-\uDD06\uDD09\uDD0C-\uDD13\uDD15\uDD16\uDD18-\uDD2F\uDE00\uDE0B-\uDE32\uDE50\uDE5C-\uDE83]|\uD807[\uDF04-\uDF10\uDF12-\uDF33])$/;
	var reInCBExtend = /^(?:[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0711\u0730-\u074A\u07A6-\u07B0\u07EB-\u07F3\u07FD\u0816-\u0819\u081B-\u0823\u0825-\u0827\u0829-\u082D\u0859-\u085B\u0897-\u089F\u08CA-\u08E1\u08E3-\u0902\u093A\u093C\u0941-\u0948\u0951-\u0957\u0962\u0963\u0981\u09BC\u09BE\u09C1-\u09C4\u09D7\u09E2\u09E3\u09FE\u0A01\u0A02\u0A3C\u0A41\u0A42\u0A47\u0A48\u0A4B-\u0A4D\u0A51\u0A70\u0A71\u0A75\u0A81\u0A82\u0ABC\u0AC1-\u0AC5\u0AC7\u0AC8\u0AE2\u0AE3\u0AFA-\u0AFF\u0B01\u0B3C\u0B3E\u0B3F\u0B41-\u0B44\u0B55-\u0B57\u0B62\u0B63\u0B82\u0BBE\u0BC0\u0BCD\u0BD7\u0C00\u0C04\u0C3C\u0C3E-\u0C40\u0C46-\u0C48\u0C4A-\u0C4C\u0C55\u0C56\u0C62\u0C63\u0C81\u0CBC\u0CBF\u0CC0\u0CC2\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5\u0CD6\u0CE2\u0CE3\u0D00\u0D01\u0D3B\u0D3C\u0D3E\u0D41-\u0D44\u0D57\u0D62\u0D63\u0D81\u0DCA\u0DCF\u0DD2-\u0DD4\u0DD6\u0DDF\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0F18\u0F19\u0F35\u0F37\u0F39\u0F71-\u0F7E\u0F80-\u0F84\u0F86\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102D-\u1030\u1032-\u1037\u103A\u103D\u103E\u1058\u1059\u105E-\u1060\u1071-\u1074\u1082\u1085\u1086\u108D\u109D\u135D-\u135F\u1712-\u1715\u1732-\u1734\u1752\u1753\u1772\u1773\u17B4\u17B5\u17B7-\u17BD\u17C6\u17C9-\u17D1\u17D3\u17DD\u180B-\u180D\u180F\u1885\u1886\u18A9\u1920-\u1922\u1927\u1928\u1932\u1939-\u193B\u1A17\u1A18\u1A1B\u1A56\u1A58-\u1A5E\u1A62\u1A65-\u1A6C\u1A73-\u1A7C\u1A7F\u1AB0-\u1ADD\u1AE0-\u1AEB\u1B00-\u1B03\u1B34-\u1B3D\u1B42\u1B43\u1B6B-\u1B73\u1B80\u1B81\u1BA2-\u1BA5\u1BA8-\u1BAA\u1BAC\u1BAD\u1BE6\u1BE8\u1BE9\u1BED\u1BEF-\u1BF3\u1C2C-\u1C33\u1C36\u1C37\u1CD0-\u1CD2\u1CD4-\u1CE0\u1CE2-\u1CE8\u1CED\u1CF4\u1CF8\u1CF9\u1DC0-\u1DFF\u200D\u20D0-\u20F0\u2CEF-\u2CF1\u2D7F\u2DE0-\u2DFF\u302A-\u302F\u3099\u309A\uA66F-\uA672\uA674-\uA67D\uA69E\uA69F\uA6F0\uA6F1\uA802\uA806\uA80B\uA825\uA826\uA82C\uA8C4\uA8C5\uA8E0-\uA8F1\uA8FF\uA926-\uA92D\uA947-\uA951\uA953\uA980-\uA982\uA9B3\uA9B6-\uA9B9\uA9BC\uA9BD\uA9E5\uAA29-\uAA2E\uAA31\uAA32\uAA35\uAA36\uAA43\uAA4C\uAA7C\uAAB0\uAAB2-\uAAB4\uAAB7\uAAB8\uAABE\uAABF\uAAC1\uAAEC\uAAED\uABE5\uABE8\uABED\uFB1E\uFE00-\uFE0F\uFE20-\uFE2F\uFF9E\uFF9F]|\uD800[\uDDFD\uDEE0\uDF76-\uDF7A]|\uD802[\uDE01-\uDE03\uDE05\uDE06\uDE0C-\uDE0F\uDE38-\uDE3A\uDEE5\uDEE6]|\uD803[\uDD24-\uDD27\uDD69-\uDD6D\uDEAB\uDEAC\uDEFA-\uDEFF\uDF46-\uDF50\uDF82-\uDF85]|\uD804[\uDC01\uDC38-\uDC46\uDC70\uDC73\uDC74\uDC7F-\uDC81\uDCB3-\uDCB6\uDCB9\uDCBA\uDCC2\uDD00-\uDD02\uDD27-\uDD2B\uDD2D-\uDD32\uDD34\uDD73\uDD80\uDD81\uDDB6-\uDDBE\uDDC0\uDDC9-\uDDCC\uDDCF\uDE2F-\uDE31\uDE34-\uDE37\uDE3E\uDE41\uDEDF\uDEE3-\uDEEA\uDF00\uDF01\uDF3B\uDF3C\uDF3E\uDF40\uDF4D\uDF57\uDF66-\uDF6C\uDF70-\uDF74\uDFB8\uDFBB-\uDFC0\uDFC2\uDFC5\uDFC7-\uDFC9\uDFCE\uDFCF\uDFD2\uDFE1\uDFE2]|\uD805[\uDC38-\uDC3F\uDC42-\uDC44\uDC46\uDC5E\uDCB0\uDCB3-\uDCB8\uDCBA\uDCBD\uDCBF\uDCC0\uDCC2\uDCC3\uDDAF\uDDB2-\uDDB5\uDDBC\uDDBD\uDDBF\uDDC0\uDDDC\uDDDD\uDE33-\uDE3A\uDE3D\uDE3F\uDE40\uDEAB\uDEAD\uDEB0-\uDEB7\uDF1D\uDF1F\uDF22-\uDF25\uDF27-\uDF2B]|\uD806[\uDC2F-\uDC37\uDC39\uDC3A\uDD30\uDD3B-\uDD3D\uDD43\uDDD4-\uDDD7\uDDDA\uDDDB\uDDE0\uDE01-\uDE0A\uDE33-\uDE38\uDE3B-\uDE3E\uDE51-\uDE56\uDE59-\uDE5B\uDE8A-\uDE96\uDE98\uDF60\uDF62-\uDF64\uDF66]|\uD807[\uDC30-\uDC36\uDC38-\uDC3D\uDC3F\uDC92-\uDCA7\uDCAA-\uDCB0\uDCB2\uDCB3\uDCB5\uDCB6\uDD31-\uDD36\uDD3A\uDD3C\uDD3D\uDD3F-\uDD45\uDD47\uDD90\uDD91\uDD95\uDD97\uDEF3\uDEF4\uDF00\uDF01\uDF36-\uDF3A\uDF40\uDF41\uDF5A]|\uD80D[\uDC40\uDC47-\uDC55]|\uD818[\uDD1E-\uDD29\uDD2D-\uDD2F]|\uD81A[\uDEF0-\uDEF4\uDF30-\uDF36]|\uD81B[\uDF4F\uDF8F-\uDF92\uDFE4\uDFF0\uDFF1]|\uD82F[\uDC9D\uDC9E]|\uD833[\uDF00-\uDF2D\uDF30-\uDF46]|\uD834[\uDD65-\uDD69\uDD6D-\uDD72\uDD7B-\uDD82\uDD85-\uDD8B\uDDAA-\uDDAD\uDE42-\uDE44]|\uD836[\uDE00-\uDE36\uDE3B-\uDE6C\uDE75\uDE84\uDE9B-\uDE9F\uDEA1-\uDEAF]|\uD838[\uDC00-\uDC06\uDC08-\uDC18\uDC1B-\uDC21\uDC23\uDC24\uDC26-\uDC2A\uDC8F\uDD30-\uDD36\uDEAE\uDEEC-\uDEEF]|\uD839[\uDCEC-\uDCEF\uDDEE\uDDEF\uDEE3\uDEE6\uDEEE\uDEEF\uDEF5]|\uD83A[\uDCD0-\uDCD6\uDD44-\uDD4A]|\uD83C[\uDFFB-\uDFFF]|\uDB40[\uDC20-\uDC7F\uDD00-\uDDEF])$/;
	var reInCBLinker = /^(?:[\u094D\u09CD\u0ACD\u0B4D\u0C4D\u0D4D\u1039\u17D2\u1A60\u1B44\u1BAB\uA9C0\uAAF6]|\uD802\uDE3F|\uD804[\uDD33\uDFD0]|\uD806[\uDD3E\uDE47\uDE99]|\uD807\uDF42)$/;
	var getCodepointType = function getCodepointType(_char7, code) {
		var type = CodepointType.Any;
		if (_char7.search(reExtend) !== -1) type |= CodepointType.Extend;
		if (code === 8205) type |= CodepointType.ZWJ;
		if (code >= 127462 && code <= 127487) type |= CodepointType.RI;
		if (_char7.search(rePrepend) !== -1) type |= CodepointType.Prepend;
		if (_char7.search(reSpacingMark) !== -1) type |= CodepointType.SpacingMark;
		if (_char7.search(reL) !== -1) type |= CodepointType.L;
		if (_char7.search(reV) !== -1) type |= CodepointType.V;
		if (_char7.search(reT) !== -1) type |= CodepointType.T;
		if (_char7.search(reLV) !== -1) type |= CodepointType.LV;
		if (_char7.search(reLVT) !== -1) type |= CodepointType.LVT;
		if (_char7.search(reExtPict) !== -1) type |= CodepointType.ExtPict;
		if (_char7.search(reInCBConsonant) !== -1) type |= CodepointType.InCBConsonant;
		if (_char7.search(reInCBExtend) !== -1) type |= CodepointType.InCBExtend;
		if (_char7.search(reInCBLinker) !== -1) type |= CodepointType.InCBLinker;
		return type;
	};
	function intersects(x, y) {
		return (x & y) !== 0;
	}
	var NonBoundaryPairs = [
		[CodepointType.L, CodepointType.L | CodepointType.V | CodepointType.LV | CodepointType.LVT],
		[CodepointType.LV | CodepointType.V, CodepointType.V | CodepointType.T],
		[CodepointType.LVT | CodepointType.T, CodepointType.T],
		[CodepointType.Any, CodepointType.Extend | CodepointType.ZWJ],
		[CodepointType.Any, CodepointType.SpacingMark],
		[CodepointType.Prepend, CodepointType.Any],
		[CodepointType.InCBLinker | CodepointType.InCBExtend, CodepointType.InCBConsonant],
		[CodepointType.ZWJ, CodepointType.ExtPict],
		[CodepointType.RI, CodepointType.RI]
	];
	function isBoundaryPair(left, right) {
		return NonBoundaryPairs.findIndex(function(r) {
			return intersects(left, r[0]) && intersects(right, r[1]);
		}) === -1;
	}
	var endingEmojiZWJ = /(?:[\xA9\xAE\u203C\u2049\u2122\u2139\u2194-\u2199\u21A9\u21AA\u231A\u231B\u2328\u23CF\u23E9-\u23F3\u23F8-\u23FA\u24C2\u25AA\u25AB\u25B6\u25C0\u25FB-\u25FE\u2600-\u2604\u260E\u2611\u2614\u2615\u2618\u261D\u2620\u2622\u2623\u2626\u262A\u262E\u262F\u2638-\u263A\u2640\u2642\u2648-\u2653\u265F\u2660\u2663\u2665\u2666\u2668\u267B\u267E\u267F\u2692-\u2697\u2699\u269B\u269C\u26A0\u26A1\u26A7\u26AA\u26AB\u26B0\u26B1\u26BD\u26BE\u26C4\u26C5\u26C8\u26CE\u26CF\u26D1\u26D3\u26D4\u26E9\u26EA\u26F0-\u26F5\u26F7-\u26FA\u26FD\u2702\u2705\u2708-\u270D\u270F\u2712\u2714\u2716\u271D\u2721\u2728\u2733\u2734\u2744\u2747\u274C\u274E\u2753-\u2755\u2757\u2763\u2764\u2795-\u2797\u27A1\u27B0\u27BF\u2934\u2935\u2B05-\u2B07\u2B1B\u2B1C\u2B50\u2B55\u3030\u303D\u3297\u3299]|\uD83C[\uDC04\uDC2C-\uDC2F\uDC94-\uDC9F\uDCAF\uDCB0\uDCC0\uDCCF\uDCD0\uDCF6-\uDCFF\uDD70\uDD71\uDD7E\uDD7F\uDD8E\uDD91-\uDD9A\uDDAF-\uDDE5\uDE01-\uDE0F\uDE1A\uDE2F\uDE32-\uDE3A\uDE3C-\uDE3F\uDE49-\uDE5F\uDE66-\uDF21\uDF24-\uDF93\uDF96\uDF97\uDF99-\uDF9B\uDF9E-\uDFF0\uDFF3-\uDFF5\uDFF7-\uDFFA]|\uD83D[\uDC00-\uDCFD\uDCFF-\uDD3D\uDD49-\uDD4E\uDD50-\uDD67\uDD6F\uDD70\uDD73-\uDD7A\uDD87\uDD8A-\uDD8D\uDD90\uDD95\uDD96\uDDA4\uDDA5\uDDA8\uDDB1\uDDB2\uDDBC\uDDC2-\uDDC4\uDDD1-\uDDD3\uDDDC-\uDDDE\uDDE1\uDDE3\uDDE8\uDDEF\uDDF3\uDDFA-\uDE4F\uDE80-\uDEC5\uDECB-\uDED2\uDED5-\uDEE5\uDEE9\uDEEB-\uDEF0\uDEF3-\uDEFF\uDFDC-\uDFF0]|\uD83E[\uDC0C-\uDC0F\uDC48-\uDC4F\uDC5A-\uDC5F\uDC88-\uDC8F\uDCAE\uDCAF\uDCBC-\uDCBF\uDCC2-\uDCCF\uDCD9-\uDCFF\uDD0C-\uDD3A\uDD3C-\uDD45\uDD47-\uDDFF\uDE58-\uDE5F\uDE6E-\uDEFF]|\uD83F[\uDC00-\uDFFD])(?:[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7-\u05C9\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0711\u0730-\u074A\u07A6-\u07B0\u07EB-\u07F3\u07FD\u0816-\u0819\u081B-\u0823\u0825-\u0827\u0829-\u082D\u0859-\u085B\u0897-\u089F\u08CA-\u08E1\u08E3-\u0902\u093A\u093C\u0941-\u0948\u094D\u0951-\u0957\u0962\u0963\u0981\u09BC\u09BE\u09C1-\u09C4\u09CD\u09D7\u09E2\u09E3\u09FE\u0A01\u0A02\u0A3C\u0A41\u0A42\u0A47\u0A48\u0A4B-\u0A4D\u0A51\u0A70\u0A71\u0A75\u0A81\u0A82\u0ABC\u0AC1-\u0AC5\u0AC7\u0AC8\u0ACD\u0AE2\u0AE3\u0AFA-\u0AFF\u0B01\u0B3C\u0B3E\u0B3F\u0B41-\u0B44\u0B4D\u0B53-\u0B57\u0B62\u0B63\u0B82\u0BBE\u0BC0\u0BCD\u0BD7\u0C00\u0C04\u0C3C\u0C3E-\u0C40\u0C46-\u0C48\u0C4A-\u0C4D\u0C55\u0C56\u0C62\u0C63\u0C81\u0CBC\u0CBF\u0CC0\u0CC2\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5\u0CD6\u0CE2\u0CE3\u0D00\u0D01\u0D3B\u0D3C\u0D3E\u0D41-\u0D44\u0D4D\u0D57\u0D62\u0D63\u0D81\u0DCA\u0DCF\u0DD2-\u0DD4\u0DD6\u0DDF\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0F18\u0F19\u0F35\u0F37\u0F39\u0F71-\u0F7E\u0F80-\u0F84\u0F86\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102D-\u1030\u1032-\u1037\u1039\u103A\u103D\u103E\u1058\u1059\u105E-\u1060\u1071-\u1074\u1082\u1085\u1086\u108D\u109D\u135D-\u135F\u1712-\u1715\u1732-\u1734\u1752\u1753\u1772\u1773\u17B4\u17B5\u17B7-\u17BD\u17C6\u17C9-\u17D3\u17DD\u180B-\u180D\u180F\u1885\u1886\u18A9\u1920-\u1922\u1927\u1928\u1932\u1939-\u193B\u1A17\u1A18\u1A1B\u1A56\u1A58-\u1A5E\u1A60\u1A62\u1A65-\u1A6C\u1A73-\u1A7C\u1A7F\u1AB0-\u1AF0\u1B00-\u1B03\u1B34-\u1B3D\u1B42-\u1B44\u1B6B-\u1B73\u1B80\u1B81\u1BA2-\u1BA5\u1BA8-\u1BAD\u1BE6\u1BE8\u1BE9\u1BED\u1BEF-\u1BF3\u1C2C-\u1C33\u1C36\u1C37\u1CD0-\u1CD2\u1CD4-\u1CE0\u1CE2-\u1CE8\u1CED\u1CF4\u1CF8\u1CF9\u1DC0-\u1DFF\u200C\u20D0-\u20F0\u2CEF-\u2CF1\u2D7F\u2DE0-\u2DFF\u302A-\u302F\u3099\u309A\uA66F-\uA672\uA674-\uA67D\uA69E\uA69F\uA6F0\uA6F1\uA802\uA806\uA80B\uA825\uA826\uA82C\uA8C4\uA8C5\uA8E0-\uA8F1\uA8FF\uA926-\uA92D\uA947-\uA951\uA953\uA980-\uA982\uA9B3\uA9B6-\uA9B9\uA9BC\uA9BD\uA9C0\uA9E5\uAA29-\uAA2E\uAA31\uAA32\uAA35\uAA36\uAA43\uAA4C\uAA7C\uAAB0\uAAB2-\uAAB4\uAAB7\uAAB8\uAABE\uAABF\uAAC1\uAAEC\uAAED\uAAF6\uABE5\uABE8\uABED\uFB1E\uFE00-\uFE0F\uFE20-\uFE2F\uFF9E\uFF9F]|\uD800[\uDDFD\uDEE0\uDF76-\uDF7A]|\uD802[\uDE01-\uDE03\uDE05\uDE06\uDE0C-\uDE0F\uDE38-\uDE3A\uDE3F\uDEE5\uDEE6]|\uD803[\uDD24-\uDD27\uDD69-\uDD6D\uDEAB\uDEAC\uDECB-\uDECF\uDEF0-\uDEFF\uDF46-\uDF50\uDF82-\uDF85]|\uD804[\uDC01\uDC38-\uDC46\uDC70\uDC73\uDC74\uDC7F-\uDC81\uDCB3-\uDCB6\uDCB9\uDCBA\uDCC2\uDD00-\uDD02\uDD27-\uDD2B\uDD2D-\uDD34\uDD73\uDD80\uDD81\uDDB6-\uDDBE\uDDC0\uDDC9-\uDDCC\uDDCF\uDE2F-\uDE31\uDE34-\uDE37\uDE3E\uDE41\uDEDF\uDEE3-\uDEEA\uDF00\uDF01\uDF3B\uDF3C\uDF3E\uDF40\uDF4D\uDF57\uDF66-\uDF6C\uDF70-\uDF74\uDFB8\uDFBB-\uDFC0\uDFC2\uDFC5\uDFC7-\uDFC9\uDFCE-\uDFD0\uDFD2\uDFE1\uDFE2]|\uD805[\uDC38-\uDC3F\uDC42-\uDC44\uDC46\uDC5E\uDCB0\uDCB3-\uDCB8\uDCBA\uDCBD\uDCBF\uDCC0\uDCC2\uDCC3\uDDAF\uDDB2-\uDDB5\uDDBC\uDDBD\uDDBF\uDDC0\uDDDC\uDDDD\uDE33-\uDE3A\uDE3D\uDE3F\uDE40\uDEAB\uDEAD\uDEB0-\uDEB7\uDF1D\uDF1F\uDF22-\uDF25\uDF27-\uDF2B]|\uD806[\uDC2F-\uDC37\uDC39\uDC3A\uDD30\uDD3B-\uDD3E\uDD43\uDDD4-\uDDD7\uDDDA\uDDDB\uDDE0\uDE01-\uDE0A\uDE33-\uDE38\uDE3B-\uDE3E\uDE47\uDE51-\uDE56\uDE59-\uDE5B\uDE8A-\uDE96\uDE98\uDE99\uDF60\uDF62-\uDF64\uDF66]|\uD807[\uDC30-\uDC36\uDC38-\uDC3D\uDC3F\uDC92-\uDCA7\uDCAA-\uDCB0\uDCB2\uDCB3\uDCB5\uDCB6\uDD31-\uDD36\uDD3A\uDD3C\uDD3D\uDD3F-\uDD45\uDD47\uDD90\uDD91\uDD95\uDD97\uDDF0\uDEF3\uDEF4\uDF00\uDF01\uDF36-\uDF3A\uDF40-\uDF42\uDF5A]|\uD80D[\uDC40\uDC47-\uDC55]|\uD818[\uDD1E-\uDD29\uDD2D-\uDD2F]|\uD81A[\uDEF0-\uDEF4\uDF30-\uDF36]|\uD81B[\uDF4F\uDF8F-\uDF92\uDFE4\uDFF0\uDFF1]|\uD82F[\uDC9D\uDC9E]|\uD833[\uDF00-\uDF2D\uDF30-\uDF46]|\uD834[\uDD27\uDD28\uDD65-\uDD69\uDD6D-\uDD72\uDD7B-\uDD82\uDD85-\uDD8B\uDDAA-\uDDAD\uDE42-\uDE44\uDE50-\uDE52\uDE5B\uDE5C\uDE5F\uDE80\uDE81]|\uD836[\uDE00-\uDE36\uDE3B-\uDE6C\uDE75\uDE84\uDE9B-\uDE9F\uDEA1-\uDEAF]|\uD838[\uDC00-\uDC06\uDC08-\uDC18\uDC1B-\uDC21\uDC23\uDC24\uDC26-\uDC2A\uDC8F\uDD30-\uDD36\uDEAE\uDEEC-\uDEEF]|\uD839[\uDCEC-\uDCEF\uDDEE\uDDEF\uDEE3\uDEE6\uDEEE\uDEEF\uDEF5]|\uD83A[\uDCD0-\uDCD6\uDD44-\uDD4A]|\uD83C[\uDFFB-\uDFFF]|\uDB40[\uDC20-\uDC7F\uDD00-\uDDEF])*\u200D$/;
	var endsWithEmojiZWJ = function endsWithEmojiZWJ(str) {
		return str.search(endingEmojiZWJ) !== -1;
	};
	var endingConjunctLinker = /(?:[\u0915-\u0939\u0958-\u095F\u0978-\u097F\u0995-\u09A8\u09AA-\u09B0\u09B2\u09B6-\u09B9\u09DC\u09DD\u09DF\u09F0\u09F1\u0A95-\u0AA8\u0AAA-\u0AB0\u0AB2\u0AB3\u0AB5-\u0AB9\u0AF9\u0B15-\u0B28\u0B2A-\u0B30\u0B32\u0B33\u0B35-\u0B39\u0B5C\u0B5D\u0B5F\u0B71\u0C15-\u0C28\u0C2A-\u0C39\u0C58-\u0C5A\u0D15-\u0D3A\u1000-\u102A\u103F\u1050-\u1055\u105A-\u105D\u1061\u1065\u1066\u106E-\u1070\u1075-\u1081\u108E\u1780-\u17B3\u1A20-\u1A54\u1B0B\u1B0C\u1B13-\u1B33\u1B45-\u1B4C\u1B83-\u1BA0\u1BAE\u1BAF\u1BBB-\u1BBD\uA989-\uA98B\uA98F-\uA9B2\uA9E0-\uA9E4\uA9E7-\uA9EF\uA9FA-\uA9FE\uAA60-\uAA6F\uAA71-\uAA73\uAA7A\uAA7E\uAA7F\uAAE0-\uAAEA\uABC0-\uABDA]|\uD802[\uDE00\uDE10-\uDE13\uDE15-\uDE17\uDE19-\uDE35]|\uD804[\uDD03-\uDD26\uDD44\uDD47\uDF80-\uDF89\uDF8B\uDF8E\uDF90-\uDFB5]|\uD806[\uDD00-\uDD06\uDD09\uDD0C-\uDD13\uDD15\uDD16\uDD18-\uDD2F\uDE00\uDE0B-\uDE32\uDE50\uDE5C-\uDE83]|\uD807[\uDF04-\uDF10\uDF12-\uDF33])(?:(?:[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0711\u0730-\u074A\u07A6-\u07B0\u07EB-\u07F3\u07FD\u0816-\u0819\u081B-\u0823\u0825-\u0827\u0829-\u082D\u0859-\u085B\u0897-\u089F\u08CA-\u08E1\u08E3-\u0902\u093A\u093C\u0941-\u0948\u094D\u0951-\u0957\u0962\u0963\u0981\u09BC\u09BE\u09C1-\u09C4\u09CD\u09D7\u09E2\u09E3\u09FE\u0A01\u0A02\u0A3C\u0A41\u0A42\u0A47\u0A48\u0A4B-\u0A4D\u0A51\u0A70\u0A71\u0A75\u0A81\u0A82\u0ABC\u0AC1-\u0AC5\u0AC7\u0AC8\u0ACD\u0AE2\u0AE3\u0AFA-\u0AFF\u0B01\u0B3C\u0B3E\u0B3F\u0B41-\u0B44\u0B4D\u0B55-\u0B57\u0B62\u0B63\u0B82\u0BBE\u0BC0\u0BCD\u0BD7\u0C00\u0C04\u0C3C\u0C3E-\u0C40\u0C46-\u0C48\u0C4A-\u0C4D\u0C55\u0C56\u0C62\u0C63\u0C81\u0CBC\u0CBF\u0CC0\u0CC2\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5\u0CD6\u0CE2\u0CE3\u0D00\u0D01\u0D3B\u0D3C\u0D3E\u0D41-\u0D44\u0D4D\u0D57\u0D62\u0D63\u0D81\u0DCA\u0DCF\u0DD2-\u0DD4\u0DD6\u0DDF\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0F18\u0F19\u0F35\u0F37\u0F39\u0F71-\u0F7E\u0F80-\u0F84\u0F86\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102D-\u1030\u1032-\u1037\u1039\u103A\u103D\u103E\u1058\u1059\u105E-\u1060\u1071-\u1074\u1082\u1085\u1086\u108D\u109D\u135D-\u135F\u1712-\u1715\u1732-\u1734\u1752\u1753\u1772\u1773\u17B4\u17B5\u17B7-\u17BD\u17C6\u17C9-\u17D3\u17DD\u180B-\u180D\u180F\u1885\u1886\u18A9\u1920-\u1922\u1927\u1928\u1932\u1939-\u193B\u1A17\u1A18\u1A1B\u1A56\u1A58-\u1A5E\u1A60\u1A62\u1A65-\u1A6C\u1A73-\u1A7C\u1A7F\u1AB0-\u1ADD\u1AE0-\u1AEB\u1B00-\u1B03\u1B34-\u1B3D\u1B42-\u1B44\u1B6B-\u1B73\u1B80\u1B81\u1BA2-\u1BA5\u1BA8-\u1BAD\u1BE6\u1BE8\u1BE9\u1BED\u1BEF-\u1BF3\u1C2C-\u1C33\u1C36\u1C37\u1CD0-\u1CD2\u1CD4-\u1CE0\u1CE2-\u1CE8\u1CED\u1CF4\u1CF8\u1CF9\u1DC0-\u1DFF\u200D\u20D0-\u20F0\u2CEF-\u2CF1\u2D7F\u2DE0-\u2DFF\u302A-\u302F\u3099\u309A\uA66F-\uA672\uA674-\uA67D\uA69E\uA69F\uA6F0\uA6F1\uA802\uA806\uA80B\uA825\uA826\uA82C\uA8C4\uA8C5\uA8E0-\uA8F1\uA8FF\uA926-\uA92D\uA947-\uA951\uA953\uA980-\uA982\uA9B3\uA9B6-\uA9B9\uA9BC\uA9BD\uA9C0\uA9E5\uAA29-\uAA2E\uAA31\uAA32\uAA35\uAA36\uAA43\uAA4C\uAA7C\uAAB0\uAAB2-\uAAB4\uAAB7\uAAB8\uAABE\uAABF\uAAC1\uAAEC\uAAED\uAAF6\uABE5\uABE8\uABED\uFB1E\uFE00-\uFE0F\uFE20-\uFE2F\uFF9E\uFF9F]|\uD800[\uDDFD\uDEE0\uDF76-\uDF7A]|\uD802[\uDE01-\uDE03\uDE05\uDE06\uDE0C-\uDE0F\uDE38-\uDE3A\uDE3F\uDEE5\uDEE6]|\uD803[\uDD24-\uDD27\uDD69-\uDD6D\uDEAB\uDEAC\uDEFA-\uDEFF\uDF46-\uDF50\uDF82-\uDF85]|\uD804[\uDC01\uDC38-\uDC46\uDC70\uDC73\uDC74\uDC7F-\uDC81\uDCB3-\uDCB6\uDCB9\uDCBA\uDCC2\uDD00-\uDD02\uDD27-\uDD2B\uDD2D-\uDD34\uDD73\uDD80\uDD81\uDDB6-\uDDBE\uDDC0\uDDC9-\uDDCC\uDDCF\uDE2F-\uDE31\uDE34-\uDE37\uDE3E\uDE41\uDEDF\uDEE3-\uDEEA\uDF00\uDF01\uDF3B\uDF3C\uDF3E\uDF40\uDF4D\uDF57\uDF66-\uDF6C\uDF70-\uDF74\uDFB8\uDFBB-\uDFC0\uDFC2\uDFC5\uDFC7-\uDFC9\uDFCE-\uDFD0\uDFD2\uDFE1\uDFE2]|\uD805[\uDC38-\uDC3F\uDC42-\uDC44\uDC46\uDC5E\uDCB0\uDCB3-\uDCB8\uDCBA\uDCBD\uDCBF\uDCC0\uDCC2\uDCC3\uDDAF\uDDB2-\uDDB5\uDDBC\uDDBD\uDDBF\uDDC0\uDDDC\uDDDD\uDE33-\uDE3A\uDE3D\uDE3F\uDE40\uDEAB\uDEAD\uDEB0-\uDEB7\uDF1D\uDF1F\uDF22-\uDF25\uDF27-\uDF2B]|\uD806[\uDC2F-\uDC37\uDC39\uDC3A\uDD30\uDD3B-\uDD3E\uDD43\uDDD4-\uDDD7\uDDDA\uDDDB\uDDE0\uDE01-\uDE0A\uDE33-\uDE38\uDE3B-\uDE3E\uDE47\uDE51-\uDE56\uDE59-\uDE5B\uDE8A-\uDE96\uDE98\uDE99\uDF60\uDF62-\uDF64\uDF66]|\uD807[\uDC30-\uDC36\uDC38-\uDC3D\uDC3F\uDC92-\uDCA7\uDCAA-\uDCB0\uDCB2\uDCB3\uDCB5\uDCB6\uDD31-\uDD36\uDD3A\uDD3C\uDD3D\uDD3F-\uDD45\uDD47\uDD90\uDD91\uDD95\uDD97\uDEF3\uDEF4\uDF00\uDF01\uDF36-\uDF3A\uDF40-\uDF42\uDF5A]|\uD80D[\uDC40\uDC47-\uDC55]|\uD818[\uDD1E-\uDD29\uDD2D-\uDD2F]|\uD81A[\uDEF0-\uDEF4\uDF30-\uDF36]|\uD81B[\uDF4F\uDF8F-\uDF92\uDFE4\uDFF0\uDFF1]|\uD82F[\uDC9D\uDC9E]|\uD833[\uDF00-\uDF2D\uDF30-\uDF46]|\uD834[\uDD65-\uDD69\uDD6D-\uDD72\uDD7B-\uDD82\uDD85-\uDD8B\uDDAA-\uDDAD\uDE42-\uDE44]|\uD836[\uDE00-\uDE36\uDE3B-\uDE6C\uDE75\uDE84\uDE9B-\uDE9F\uDEA1-\uDEAF]|\uD838[\uDC00-\uDC06\uDC08-\uDC18\uDC1B-\uDC21\uDC23\uDC24\uDC26-\uDC2A\uDC8F\uDD30-\uDD36\uDEAE\uDEEC-\uDEEF]|\uD839[\uDCEC-\uDCEF\uDDEE\uDDEF\uDEE3\uDEE6\uDEEE\uDEEF\uDEF5]|\uD83A[\uDCD0-\uDCD6\uDD44-\uDD4A]|\uD83C[\uDFFB-\uDFFF]|\uDB40[\uDC20-\uDC7F\uDD00-\uDDEF]))*(?:[\u094D\u09CD\u0ACD\u0B4D\u0C4D\u0D4D\u1039\u17D2\u1A60\u1B44\u1BAB\uA9C0\uAAF6]|\uD802\uDE3F|\uD804[\uDD33\uDFD0]|\uD806[\uDD3E\uDE47\uDE99]|\uD807\uDF42)(?:(?:[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0711\u0730-\u074A\u07A6-\u07B0\u07EB-\u07F3\u07FD\u0816-\u0819\u081B-\u0823\u0825-\u0827\u0829-\u082D\u0859-\u085B\u0897-\u089F\u08CA-\u08E1\u08E3-\u0902\u093A\u093C\u0941-\u0948\u094D\u0951-\u0957\u0962\u0963\u0981\u09BC\u09BE\u09C1-\u09C4\u09CD\u09D7\u09E2\u09E3\u09FE\u0A01\u0A02\u0A3C\u0A41\u0A42\u0A47\u0A48\u0A4B-\u0A4D\u0A51\u0A70\u0A71\u0A75\u0A81\u0A82\u0ABC\u0AC1-\u0AC5\u0AC7\u0AC8\u0ACD\u0AE2\u0AE3\u0AFA-\u0AFF\u0B01\u0B3C\u0B3E\u0B3F\u0B41-\u0B44\u0B4D\u0B55-\u0B57\u0B62\u0B63\u0B82\u0BBE\u0BC0\u0BCD\u0BD7\u0C00\u0C04\u0C3C\u0C3E-\u0C40\u0C46-\u0C48\u0C4A-\u0C4D\u0C55\u0C56\u0C62\u0C63\u0C81\u0CBC\u0CBF\u0CC0\u0CC2\u0CC6-\u0CC8\u0CCA-\u0CCD\u0CD5\u0CD6\u0CE2\u0CE3\u0D00\u0D01\u0D3B\u0D3C\u0D3E\u0D41-\u0D44\u0D4D\u0D57\u0D62\u0D63\u0D81\u0DCA\u0DCF\u0DD2-\u0DD4\u0DD6\u0DDF\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u0EB1\u0EB4-\u0EBC\u0EC8-\u0ECE\u0F18\u0F19\u0F35\u0F37\u0F39\u0F71-\u0F7E\u0F80-\u0F84\u0F86\u0F87\u0F8D-\u0F97\u0F99-\u0FBC\u0FC6\u102D-\u1030\u1032-\u1037\u1039\u103A\u103D\u103E\u1058\u1059\u105E-\u1060\u1071-\u1074\u1082\u1085\u1086\u108D\u109D\u135D-\u135F\u1712-\u1715\u1732-\u1734\u1752\u1753\u1772\u1773\u17B4\u17B5\u17B7-\u17BD\u17C6\u17C9-\u17D3\u17DD\u180B-\u180D\u180F\u1885\u1886\u18A9\u1920-\u1922\u1927\u1928\u1932\u1939-\u193B\u1A17\u1A18\u1A1B\u1A56\u1A58-\u1A5E\u1A60\u1A62\u1A65-\u1A6C\u1A73-\u1A7C\u1A7F\u1AB0-\u1ADD\u1AE0-\u1AEB\u1B00-\u1B03\u1B34-\u1B3D\u1B42-\u1B44\u1B6B-\u1B73\u1B80\u1B81\u1BA2-\u1BA5\u1BA8-\u1BAD\u1BE6\u1BE8\u1BE9\u1BED\u1BEF-\u1BF3\u1C2C-\u1C33\u1C36\u1C37\u1CD0-\u1CD2\u1CD4-\u1CE0\u1CE2-\u1CE8\u1CED\u1CF4\u1CF8\u1CF9\u1DC0-\u1DFF\u200D\u20D0-\u20F0\u2CEF-\u2CF1\u2D7F\u2DE0-\u2DFF\u302A-\u302F\u3099\u309A\uA66F-\uA672\uA674-\uA67D\uA69E\uA69F\uA6F0\uA6F1\uA802\uA806\uA80B\uA825\uA826\uA82C\uA8C4\uA8C5\uA8E0-\uA8F1\uA8FF\uA926-\uA92D\uA947-\uA951\uA953\uA980-\uA982\uA9B3\uA9B6-\uA9B9\uA9BC\uA9BD\uA9C0\uA9E5\uAA29-\uAA2E\uAA31\uAA32\uAA35\uAA36\uAA43\uAA4C\uAA7C\uAAB0\uAAB2-\uAAB4\uAAB7\uAAB8\uAABE\uAABF\uAAC1\uAAEC\uAAED\uAAF6\uABE5\uABE8\uABED\uFB1E\uFE00-\uFE0F\uFE20-\uFE2F\uFF9E\uFF9F]|\uD800[\uDDFD\uDEE0\uDF76-\uDF7A]|\uD802[\uDE01-\uDE03\uDE05\uDE06\uDE0C-\uDE0F\uDE38-\uDE3A\uDE3F\uDEE5\uDEE6]|\uD803[\uDD24-\uDD27\uDD69-\uDD6D\uDEAB\uDEAC\uDEFA-\uDEFF\uDF46-\uDF50\uDF82-\uDF85]|\uD804[\uDC01\uDC38-\uDC46\uDC70\uDC73\uDC74\uDC7F-\uDC81\uDCB3-\uDCB6\uDCB9\uDCBA\uDCC2\uDD00-\uDD02\uDD27-\uDD2B\uDD2D-\uDD34\uDD73\uDD80\uDD81\uDDB6-\uDDBE\uDDC0\uDDC9-\uDDCC\uDDCF\uDE2F-\uDE31\uDE34-\uDE37\uDE3E\uDE41\uDEDF\uDEE3-\uDEEA\uDF00\uDF01\uDF3B\uDF3C\uDF3E\uDF40\uDF4D\uDF57\uDF66-\uDF6C\uDF70-\uDF74\uDFB8\uDFBB-\uDFC0\uDFC2\uDFC5\uDFC7-\uDFC9\uDFCE-\uDFD0\uDFD2\uDFE1\uDFE2]|\uD805[\uDC38-\uDC3F\uDC42-\uDC44\uDC46\uDC5E\uDCB0\uDCB3-\uDCB8\uDCBA\uDCBD\uDCBF\uDCC0\uDCC2\uDCC3\uDDAF\uDDB2-\uDDB5\uDDBC\uDDBD\uDDBF\uDDC0\uDDDC\uDDDD\uDE33-\uDE3A\uDE3D\uDE3F\uDE40\uDEAB\uDEAD\uDEB0-\uDEB7\uDF1D\uDF1F\uDF22-\uDF25\uDF27-\uDF2B]|\uD806[\uDC2F-\uDC37\uDC39\uDC3A\uDD30\uDD3B-\uDD3E\uDD43\uDDD4-\uDDD7\uDDDA\uDDDB\uDDE0\uDE01-\uDE0A\uDE33-\uDE38\uDE3B-\uDE3E\uDE47\uDE51-\uDE56\uDE59-\uDE5B\uDE8A-\uDE96\uDE98\uDE99\uDF60\uDF62-\uDF64\uDF66]|\uD807[\uDC30-\uDC36\uDC38-\uDC3D\uDC3F\uDC92-\uDCA7\uDCAA-\uDCB0\uDCB2\uDCB3\uDCB5\uDCB6\uDD31-\uDD36\uDD3A\uDD3C\uDD3D\uDD3F-\uDD45\uDD47\uDD90\uDD91\uDD95\uDD97\uDEF3\uDEF4\uDF00\uDF01\uDF36-\uDF3A\uDF40-\uDF42\uDF5A]|\uD80D[\uDC40\uDC47-\uDC55]|\uD818[\uDD1E-\uDD29\uDD2D-\uDD2F]|\uD81A[\uDEF0-\uDEF4\uDF30-\uDF36]|\uD81B[\uDF4F\uDF8F-\uDF92\uDFE4\uDFF0\uDFF1]|\uD82F[\uDC9D\uDC9E]|\uD833[\uDF00-\uDF2D\uDF30-\uDF46]|\uD834[\uDD65-\uDD69\uDD6D-\uDD72\uDD7B-\uDD82\uDD85-\uDD8B\uDDAA-\uDDAD\uDE42-\uDE44]|\uD836[\uDE00-\uDE36\uDE3B-\uDE6C\uDE75\uDE84\uDE9B-\uDE9F\uDEA1-\uDEAF]|\uD838[\uDC00-\uDC06\uDC08-\uDC18\uDC1B-\uDC21\uDC23\uDC24\uDC26-\uDC2A\uDC8F\uDD30-\uDD36\uDEAE\uDEEC-\uDEEF]|\uD839[\uDCEC-\uDCEF\uDDEE\uDDEF\uDEE3\uDEE6\uDEEE\uDEEF\uDEF5]|\uD83A[\uDCD0-\uDCD6\uDD44-\uDD4A]|\uD83C[\uDFFB-\uDFFF]|\uDB40[\uDC20-\uDC7F\uDD00-\uDDEF]))*$/;
	var endsWithConjunctLinker = function endsWithConjunctLinker(str) {
		return str.search(endingConjunctLinker) !== -1;
	};
	var endingRIs = /(?:\uD83C[\uDDE6-\uDDFF])+$/g;
	var endsWithOddNumberOfRIs = function endsWithOddNumberOfRIs(str) {
		var match = str.match(endingRIs);
		if (match === null) return false;
		else return match[0].length / 2 % 2 === 1;
	};
	var isEditor = function isEditor(value) {
		var _ref$deep = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).deep, deep = _ref$deep === void 0 ? false : _ref$deep;
		if (!isObject(value)) return false;
		return typeof value.above === "function" && typeof value.addMark === "function" && typeof value.after === "function" && typeof value.apply === "function" && typeof value.before === "function" && typeof value.collapse === "function" && typeof value["delete"] === "function" && typeof value.deleteBackward === "function" && typeof value.deleteForward === "function" && typeof value.deleteFragment === "function" && typeof value.deselect === "function" && typeof value.edges === "function" && typeof value.elementReadOnly === "function" && typeof value.end === "function" && typeof value.first === "function" && typeof value.fragment === "function" && typeof value.getDirtyPaths === "function" && typeof value.getFragment === "function" && typeof value.getMarks === "function" && typeof value.hasBlocks === "function" && typeof value.hasInlines === "function" && typeof value.hasPath === "function" && typeof value.hasRange === "function" && typeof value.hasTexts === "function" && typeof value.insertBreak === "function" && typeof value.insertFragment === "function" && typeof value.insertNode === "function" && typeof value.insertNodes === "function" && typeof value.insertSoftBreak === "function" && typeof value.insertText === "function" && typeof value.isBlock === "function" && typeof value.isEdge === "function" && typeof value.isElementReadOnly === "function" && typeof value.isEmpty === "function" && typeof value.isEnd === "function" && typeof value.isInline === "function" && typeof value.isNormalizing === "function" && typeof value.isSelectable === "function" && typeof value.isStart === "function" && typeof value.isVoid === "function" && typeof value.last === "function" && typeof value.leaf === "function" && typeof value.levels === "function" && typeof value.liftNodes === "function" && typeof value.markableVoid === "function" && typeof value.mergeNodes === "function" && typeof value.move === "function" && typeof value.moveNodes === "function" && typeof value.next === "function" && typeof value.node === "function" && typeof value.nodes === "function" && typeof value.normalize === "function" && typeof value.normalizeNode === "function" && typeof value.onChange === "function" && typeof value.parent === "function" && typeof value.path === "function" && typeof value.pathRef === "function" && typeof value.pathRefs === "function" && typeof value.point === "function" && typeof value.pointRef === "function" && typeof value.pointRefs === "function" && typeof value.positions === "function" && typeof value.previous === "function" && typeof value.range === "function" && typeof value.rangeRef === "function" && typeof value.rangeRefs === "function" && typeof value.removeMark === "function" && typeof value.removeNodes === "function" && typeof value.select === "function" && typeof value.setNodes === "function" && typeof value.setNormalizing === "function" && typeof value.setPoint === "function" && typeof value.setSelection === "function" && typeof value.shouldMergeNodesRemovePrevNode === "function" && typeof value.shouldNormalize === "function" && typeof value.splitNodes === "function" && typeof value.start === "function" && typeof value.string === "function" && typeof value.unhangRange === "function" && typeof value.unsetNodes === "function" && typeof value.unwrapNodes === "function" && typeof value["void"] === "function" && typeof value.withoutNormalizing === "function" && typeof value.wrapNodes === "function" && (value.marks === null || isObject(value.marks)) && (value.selection === null || Range.isRange(value.selection)) && (deep ? Node.isNodeList(value.children) && Operation.isOperationList(value.operations) : Array.isArray(value.children) && Array.isArray(value.operations));
	};
	var Editor = {
		above: function above(editor, options) {
			return editor.above(options);
		},
		addMark: function addMark(editor, key, value) {
			editor.addMark(key, value);
		},
		after: function after(editor, at, options) {
			return editor.after(at, options);
		},
		before: function before(editor, at, options) {
			return editor.before(at, options);
		},
		deleteBackward: function deleteBackward(editor) {
			var _options$unit = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).unit, unit = _options$unit === void 0 ? "character" : _options$unit;
			editor.deleteBackward(unit);
		},
		deleteForward: function deleteForward(editor) {
			var _options$unit2 = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).unit, unit = _options$unit2 === void 0 ? "character" : _options$unit2;
			editor.deleteForward(unit);
		},
		deleteFragment: function deleteFragment(editor, options) {
			editor.deleteFragment(options);
		},
		edges: function edges(editor, at) {
			return editor.edges(at);
		},
		elementReadOnly: function elementReadOnly(editor) {
			var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			return editor.elementReadOnly(options);
		},
		end: function end(editor, at) {
			return editor.end(at);
		},
		first: function first(editor, at) {
			return editor.first(at);
		},
		fragment: function fragment(editor, at) {
			return editor.fragment(at);
		},
		hasBlocks: function hasBlocks(editor, element) {
			return editor.hasBlocks(element);
		},
		hasInlines: function hasInlines(editor, element) {
			return editor.hasInlines(element);
		},
		hasPath: function hasPath(editor, path) {
			return editor.hasPath(path);
		},
		hasRange: function hasRange(editor, range) {
			return editor.hasRange(range);
		},
		hasTexts: function hasTexts(editor, element) {
			return editor.hasTexts(element);
		},
		insertBreak: function insertBreak(editor) {
			editor.insertBreak();
		},
		insertFragment: function insertFragment(editor, fragment, options) {
			editor.insertFragment(fragment, options);
		},
		insertNode: function insertNode(editor, node) {
			editor.insertNode(node);
		},
		insertSoftBreak: function insertSoftBreak(editor) {
			editor.insertSoftBreak();
		},
		insertText: function insertText(editor, text) {
			editor.insertText(text);
		},
		isBlock: function isBlock(editor, value) {
			return editor.isBlock(value);
		},
		isEdge: function isEdge(editor, point, at) {
			return editor.isEdge(point, at);
		},
		isEditor,
		isElementReadOnly: function isElementReadOnly(editor, element) {
			return editor.isElementReadOnly(element);
		},
		insertionPoint: function insertionPoint(editor, point) {
			return editor.insertionPoint(point);
		},
		isIsolated: function isIsolated(editor, element) {
			return editor.isIsolated(element);
		},
		isEmpty: function isEmpty(editor, element) {
			return editor.isEmpty(element);
		},
		isEnd: function isEnd(editor, point, at) {
			return editor.isEnd(point, at);
		},
		isInline: function isInline(editor, value) {
			return editor.isInline(value);
		},
		isNormalizing: function isNormalizing(editor) {
			return editor.isNormalizing();
		},
		isRemoteChange: function isRemoteChange(editor) {
			return REMOTE_CHANGES.get(editor) === true;
		},
		isSelectable: function isSelectable(editor, value) {
			return editor.isSelectable(value);
		},
		isStart: function isStart(editor, point, at) {
			return editor.isStart(point, at);
		},
		isVoid: function isVoid(editor, value) {
			return editor.isVoid(value);
		},
		last: function last(editor, at) {
			return editor.last(at);
		},
		leaf: function leaf(editor, at, options) {
			return editor.leaf(at, options);
		},
		levels: function levels(editor, options) {
			return editor.levels(options);
		},
		marks: function marks(editor) {
			return editor.getMarks();
		},
		next: function next(editor, options) {
			return editor.next(options);
		},
		node: function node(editor, at, options) {
			return editor.node(at, options);
		},
		nodes: function nodes(editor, options) {
			return editor.nodes(options);
		},
		normalize: function normalize(editor, options) {
			editor.normalize(options);
		},
		parent: function parent(editor, at, options) {
			return editor.parent(at, options);
		},
		path: function path(editor, at, options) {
			return editor.path(at, options);
		},
		pathRef: function pathRef(editor, path, options) {
			return editor.pathRef(path, options);
		},
		pathRefs: function pathRefs(editor) {
			return editor.pathRefs();
		},
		point: function point(editor, at, options) {
			return editor.point(at, options);
		},
		pointRef: function pointRef(editor, point, options) {
			return editor.pointRef(point, options);
		},
		pointRefs: function pointRefs(editor) {
			return editor.pointRefs();
		},
		positions: function positions(editor, options) {
			return editor.positions(options);
		},
		previous: function previous(editor, options) {
			return editor.previous(options);
		},
		range: function range(editor, at, to) {
			return editor.range(at, to);
		},
		rangeRef: function rangeRef(editor, range, options) {
			return editor.rangeRef(range, options);
		},
		rangeRefs: function rangeRefs(editor) {
			return editor.rangeRefs();
		},
		removeMark: function removeMark(editor, key) {
			editor.removeMark(key);
		},
		setNormalizing: function setNormalizing(editor, isNormalizing) {
			editor.setNormalizing(isNormalizing);
		},
		start: function start(editor, at) {
			return editor.start(at);
		},
		string: function string(editor, at, options) {
			return editor.string(at, options);
		},
		unhangRange: function unhangRange(editor, range, options) {
			return editor.unhangRange(range, options);
		},
		"void": function _void(editor, options) {
			return editor["void"](options);
		},
		word: function word(editor, options) {
			return editor.word(options);
		},
		withoutNormalizing: function withoutNormalizing(editor, fn) {
			editor.withoutNormalizing(fn);
		},
		withRemoteChanges: function withRemoteChanges(editor, fn) {
			var previous = REMOTE_CHANGES.get(editor);
			REMOTE_CHANGES.set(editor, true);
			try {
				fn();
			} finally {
				if (previous === void 0) REMOTE_CHANGES["delete"](editor);
				else REMOTE_CHANGES.set(editor, previous);
			}
		},
		shouldMergeNodesRemovePrevNode: function shouldMergeNodesRemovePrevNode(editor, prevNode, curNode) {
			return editor.shouldMergeNodesRemovePrevNode(prevNode, curNode);
		}
	};
	var Location = {
		isLocation: function isLocation(value) {
			return Path.isPath(value) || Point.isPoint(value) || Range.isRange(value);
		},
		isPath: function isPath(at) {
			return Array.isArray(at);
		},
		isPoint: function isPoint(at) {
			return "offset" in at;
		},
		isRange: function isRange(at) {
			return "anchor" in at;
		},
		isSpan: function isSpan(at) {
			return Array.isArray(at) && Array.isArray(at[0]);
		}
	};
	var Span = { isSpan: function isSpan(value) {
		return Array.isArray(value) && value.length === 2 && value.every(Path.isPath);
	} };
	function ownKeys$f(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$f(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$f(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$f(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var Point = {
		compare: function compare(point, another) {
			var result = Path.compare(point.path, another.path);
			if (result === 0) {
				if (point.offset < another.offset) return -1;
				if (point.offset > another.offset) return 1;
				return 0;
			}
			return result;
		},
		isAfter: function isAfter(point, another) {
			return Point.compare(point, another) === 1;
		},
		isBefore: function isBefore(point, another) {
			return Point.compare(point, another) === -1;
		},
		equals: function equals(point, another) {
			return point.offset === another.offset && Path.equals(point.path, another.path);
		},
		isPoint: function isPoint(value) {
			return isObject(value) && typeof value.offset === "number" && Path.isPath(value.path);
		},
		transform: function transform(point, op) {
			var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
			if (point === null) return null;
			var _options$affinity = options.affinity, affinity = _options$affinity === void 0 ? "forward" : _options$affinity;
			var path = point.path, offset = point.offset;
			switch (op.type) {
				case "insert_node":
				case "move_node":
					path = Path.transform(path, op, options);
					break;
				case "insert_text":
					if (Path.equals(op.path, path) && (op.offset < offset || op.offset === offset && affinity === "forward")) offset += op.text.length;
					break;
				case "merge_node":
					if (Path.equals(op.path, path)) offset += op.position;
					path = Path.transform(path, op, options);
					break;
				case "remove_text":
					if (Path.equals(op.path, path) && op.offset <= offset) offset -= Math.min(offset - op.offset, op.text.length);
					break;
				case "remove_node":
					if (Path.equals(op.path, path) || Path.isAncestor(op.path, path)) return null;
					path = Path.transform(path, op, options);
					break;
				case "split_node":
					if (Path.equals(op.path, path)) {
						if (op.position === offset && affinity == null) return null;
						else if (op.position < offset || op.position === offset && affinity === "forward") {
							offset -= op.position;
							path = Path.transform(path, op, _objectSpread$f(_objectSpread$f({}, options), {}, { affinity: "forward" }));
						}
					} else path = Path.transform(path, op, options);
					break;
				default: return point;
			}
			return {
				path,
				offset
			};
		}
	};
	var _scrubber = void 0;
	/**
	* This interface implements a stringify() function, which is used by Slate
	* internally when generating exceptions containing end user data. Developers
	* using Slate may call Scrubber.setScrubber() to alter the behavior of this
	* stringify() function.
	*
	* For example, to prevent the cleartext logging of 'text' fields within Nodes:
	*
	*    import { Scrubber } from 'slate';
	*    Scrubber.setScrubber((key, val) => {
	*      if (key === 'text') return '...scrubbed...'
	*      return val
	*    });
	*
	*/
	var Scrubber = {
		setScrubber: function setScrubber(scrubber) {
			_scrubber = scrubber;
		},
		stringify: function stringify(value) {
			return JSON.stringify(value, _scrubber);
		}
	};
	var _excluded$2 = ["text"];
	var _excluded2$2 = [
		"anchor",
		"focus",
		"merge"
	];
	function _createForOfIteratorHelper$l(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$l(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$l(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$l(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$l(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$l(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	function ownKeys$e(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$e(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$e(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$e(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var omitText = function omitText(_ref) {
		_ref.text;
		return _objectWithoutProperties(_ref, _excluded$2);
	};
	var Text = {
		equals: function equals(text, another) {
			var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
			var _options$loose = options.loose, loose = _options$loose === void 0 ? false : _options$loose, _options$ignore = options.ignore, ignore = _options$ignore === void 0 ? [] : _options$ignore;
			if (ignore.length === 0) return loose ? _isDeepEqual(omitText(text), omitText(another)) : _isDeepEqual(text, another);
			var comparable = function comparable(node) {
				return Object.fromEntries(Object.entries(node).filter(function(_ref2) {
					var key = _slicedToArray(_ref2, 1)[0];
					return !(loose && key === "text") && !ignore.includes(key);
				}));
			};
			return _isDeepEqual(comparable(text), comparable(another));
		},
		isText: function isText(value) {
			return isObject(value) && typeof value.text === "string";
		},
		isTextList: function isTextList(value) {
			return Array.isArray(value) && value.every(function(val) {
				return Text.isText(val);
			});
		},
		isTextProps: function isTextProps(props) {
			return props.text !== void 0;
		},
		matches: function matches(text, props) {
			for (var key in props) {
				if (key === "text") continue;
				if (!text.hasOwnProperty(key) || text[key] !== props[key]) return false;
			}
			return true;
		},
		decorations: function decorations(node, _decorations) {
			var leaves = [{ leaf: _objectSpread$e({}, node) }];
			var _iterator = _createForOfIteratorHelper$l(_decorations), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var dec = _step.value;
					dec.anchor;
					dec.focus;
					var mergeDecoration = dec.merge, rest = _objectWithoutProperties(dec, _excluded2$2);
					var _Range$edges2 = _slicedToArray(Range.edges(dec), 2), _start = _Range$edges2[0], _end = _Range$edges2[1];
					var next = [];
					var leafEnd = 0;
					var decorationStart = _start.offset;
					var decorationEnd = _end.offset;
					var merge = mergeDecoration !== null && mergeDecoration !== void 0 ? mergeDecoration : Object.assign;
					var _iterator3 = _createForOfIteratorHelper$l(leaves), _step3;
					try {
						for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
							var leaf = _step3.value.leaf;
							var length = leaf.text.length;
							var leafStart = leafEnd;
							leafEnd += length;
							if (decorationStart <= leafStart && leafEnd <= decorationEnd) {
								merge(leaf, rest);
								next.push({ leaf });
								continue;
							}
							if (decorationStart !== decorationEnd && (decorationStart === leafEnd || decorationEnd === leafStart) || decorationStart > leafEnd || decorationEnd < leafStart || decorationEnd === leafStart && leafStart !== 0) {
								next.push({ leaf });
								continue;
							}
							var middle = leaf;
							var before = void 0;
							var after = void 0;
							if (decorationEnd < leafEnd) {
								var off = decorationEnd - leafStart;
								after = { leaf: _objectSpread$e(_objectSpread$e({}, middle), {}, { text: middle.text.slice(off) }) };
								middle = _objectSpread$e(_objectSpread$e({}, middle), {}, { text: middle.text.slice(0, off) });
							}
							if (decorationStart > leafStart) {
								var _off = decorationStart - leafStart;
								before = { leaf: _objectSpread$e(_objectSpread$e({}, middle), {}, { text: middle.text.slice(0, _off) }) };
								middle = _objectSpread$e(_objectSpread$e({}, middle), {}, { text: middle.text.slice(_off) });
							}
							merge(middle, rest);
							if (before) next.push(before);
							next.push({ leaf: middle });
							if (after) next.push(after);
						}
					} catch (err) {
						_iterator3.e(err);
					} finally {
						_iterator3.f();
					}
					leaves = next;
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
			if (leaves.length > 1) {
				var currentOffset = 0;
				var _iterator2 = _createForOfIteratorHelper$l(leaves.entries()), _step2;
				try {
					for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
						var _step2$value = _slicedToArray(_step2.value, 2), index = _step2$value[0], item = _step2$value[1];
						var start = currentOffset;
						var end = start + item.leaf.text.length;
						var position = {
							start,
							end
						};
						if (index === 0) position.isFirst = true;
						if (index === leaves.length - 1) position.isLast = true;
						item.position = position;
						currentOffset = end;
					}
				} catch (err) {
					_iterator2.e(err);
				} finally {
					_iterator2.f();
				}
			}
			return leaves;
		}
	};
	function ownKeys$d(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$d(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$d(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$d(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var insertChildren = function insertChildren(children, index) {
		for (var _len = arguments.length, newValues = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) newValues[_key - 2] = arguments[_key];
		return replaceChildren.apply(void 0, [
			children,
			index,
			0
		].concat(newValues));
	};
	var replaceChildren = function replaceChildren(children, index, removeCount) {
		var out = children.slice();
		for (var _len2 = arguments.length, newValues = new Array(_len2 > 3 ? _len2 - 3 : 0), _key2 = 3; _key2 < _len2; _key2++) newValues[_key2 - 3] = arguments[_key2];
		out.splice.apply(out, [index, removeCount].concat(newValues));
		return out;
	};
	var replaceChild = function replaceChild(children, index, newValue) {
		var out = children.slice();
		out[index] = newValue;
		return out;
	};
	var removeChildren = replaceChildren;
	/**
	* Replace a descendant with a new node, replacing all ancestors
	*/
	var modifyDescendant = function modifyDescendant(root, path, f) {
		if (path.length === 0) throw new Error("Cannot modify the editor");
		var node = Node.get(root, path);
		var slicedPath = path.slice();
		var modifiedNode = f(node);
		while (slicedPath.length > 1) {
			var _index = slicedPath.pop();
			var ancestorNode = Node.get(root, slicedPath);
			modifiedNode = _objectSpread$d(_objectSpread$d({}, ancestorNode), {}, { children: replaceChild(ancestorNode.children, _index, modifiedNode) });
		}
		var index = slicedPath[0];
		root.children = replaceChild(root.children, index, modifiedNode);
	};
	/**
	* Replace the children of a node, replacing all ancestors
	*/
	var modifyChildren = function modifyChildren(root, path, f) {
		if (path.length === 0) root.children = f(root.children);
		else modifyDescendant(root, path, function(node) {
			if (Node.isText(node)) throw new Error("Cannot get the element at path [".concat(path, "] because it refers to a leaf node: ").concat(Scrubber.stringify(node)));
			return _objectSpread$d(_objectSpread$d({}, node), {}, { children: f(node.children) });
		});
	};
	/**
	* Replace a leaf, replacing all ancestors
	*/
	var modifyLeaf = function modifyLeaf(root, path, f) {
		return modifyDescendant(root, path, function(node) {
			if (!Node.isText(node)) throw new Error("Cannot get the leaf node at path [".concat(path, "] because it refers to a non-leaf node: ").concat(Scrubber.stringify(node)));
			return f(node);
		});
	};
	function _createForOfIteratorHelper$k(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$k(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$k(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$k(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$k(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$k(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	function ownKeys$c(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$c(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$c(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$c(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	/**
	* The set of properties that cannot be set using set_node.
	*/
	var NON_SETTABLE_NODE_PROPERTIES = ["children", "text"].concat(_toConsumableArray(Object.getOwnPropertyNames(Object.prototype)));
	/**
	* The set of properties that cannot be set using set_selection.
	*/
	var NON_SETTABLE_SELECTION_PROPERTIES = Object.getOwnPropertyNames(Object.prototype);
	var GeneralTransforms = { transform: function transform(editor, op) {
		var transformSelection = false;
		switch (op.type) {
			case "insert_node":
				var path = op.path, node = op.node;
				modifyChildren(editor, Path.parent(path), function(children) {
					var index = path[path.length - 1];
					if (index > children.length) throw new Error("Cannot apply an \"insert_node\" operation at path [".concat(path, "] because the destination is past the end of the node."));
					return insertChildren(children, index, node);
				});
				transformSelection = true;
				break;
			case "insert_text":
				var _path = op.path, offset = op.offset, text = op.text;
				if (text.length === 0) break;
				modifyLeaf(editor, _path, function(node) {
					var before = node.text.slice(0, offset);
					var after = node.text.slice(offset);
					return _objectSpread$c(_objectSpread$c({}, node), {}, { text: before + text + after });
				});
				transformSelection = true;
				break;
			case "merge_node":
				var _path2 = op.path;
				var index = _path2[_path2.length - 1];
				var prevPath = Path.previous(_path2);
				var prevIndex = prevPath[prevPath.length - 1];
				if (_path2.length === 0) throw new Error("Cannot apply a \"merge_node\" operation at path [".concat(_path2, "] because the root node cannot be merged."));
				if (typeof index !== "number" || typeof prevIndex !== "number") throw new Error("Index must be number");
				modifyChildren(editor, Path.parent(_path2), function(children) {
					var node = children[index];
					var prev = children[prevIndex];
					var newNode;
					if (Node.isText(node) && Node.isText(prev)) newNode = _objectSpread$c(_objectSpread$c({}, prev), {}, { text: prev.text + node.text });
					else if (Node.isElement(node) && Node.isElement(prev)) newNode = _objectSpread$c(_objectSpread$c({}, prev), {}, { children: prev.children.concat(node.children) });
					else throw new Error("Cannot apply a \"merge_node\" operation at path [".concat(_path2, "] to nodes of different interfaces: ").concat(Scrubber.stringify(node), " ").concat(Scrubber.stringify(prev)));
					return replaceChildren(children, prevIndex, 2, newNode);
				});
				transformSelection = true;
				break;
			case "move_node":
				var _path3 = op.path, newPath = op.newPath;
				var _index = _path3[_path3.length - 1];
				if (Path.isAncestor(_path3, newPath)) throw new Error("Cannot move a path [".concat(_path3, "] to new path [").concat(newPath, "] because the destination is inside itself."));
				var _node = Node.get(editor, _path3);
				modifyChildren(editor, Path.parent(_path3), function(children) {
					return removeChildren(children, _index, 1);
				});
				var truePath = Path.transform(_path3, op);
				var newIndex = truePath[truePath.length - 1];
				modifyChildren(editor, Path.parent(truePath), function(children) {
					return insertChildren(children, newIndex, _node);
				});
				transformSelection = true;
				break;
			case "remove_node":
				var _path4 = op.path;
				var _index2 = _path4[_path4.length - 1];
				modifyChildren(editor, Path.parent(_path4), function(children) {
					return removeChildren(children, _index2, 1);
				});
				if (editor.selection) {
					var selection = _objectSpread$c({}, editor.selection);
					var _iterator = _createForOfIteratorHelper$k(Range.points(selection)), _step;
					try {
						for (_iterator.s(); !(_step = _iterator.n()).done;) {
							var _step$value = _slicedToArray(_step.value, 2), point = _step$value[0], key = _step$value[1];
							var result = Point.transform(point, op);
							if (selection != null && result != null) selection[key] = result;
							else {
								var prev = void 0;
								var next = void 0;
								var _iterator2 = _createForOfIteratorHelper$k(Node.texts(editor)), _step2;
								try {
									for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
										var _step2$value = _slicedToArray(_step2.value, 2), n = _step2$value[0], p = _step2$value[1];
										if (Path.compare(p, _path4) === -1) prev = [n, p];
										else {
											next = [n, p];
											break;
										}
									}
								} catch (err) {
									_iterator2.e(err);
								} finally {
									_iterator2.f();
								}
								var preferNext = false;
								if (prev && next) {
									if (Path.isSibling(prev[1], _path4)) preferNext = false;
									else if (Path.equals(next[1], _path4)) preferNext = true;
									else preferNext = Path.common(prev[1], _path4).length < Path.common(next[1], _path4).length;
								}
								if (prev && !preferNext) selection[key] = {
									path: prev[1],
									offset: prev[0].text.length
								};
								else if (next) selection[key] = {
									path: next[1],
									offset: 0
								};
								else selection = null;
							}
						}
					} catch (err) {
						_iterator.e(err);
					} finally {
						_iterator.f();
					}
					if (!selection || !Range.equals(selection, editor.selection)) editor.selection = selection;
				}
				break;
			case "remove_text":
				var _path5 = op.path, _offset = op.offset, _text = op.text;
				if (_text.length === 0) break;
				modifyLeaf(editor, _path5, function(node) {
					var before = node.text.slice(0, _offset);
					var after = node.text.slice(_offset + _text.length);
					return _objectSpread$c(_objectSpread$c({}, node), {}, { text: before + after });
				});
				transformSelection = true;
				break;
			case "set_node":
				var _path6 = op.path, properties = op.properties, newProperties = op.newProperties;
				if (_path6.length === 0) throw new Error("Cannot set properties on the root node!");
				modifyDescendant(editor, _path6, function(node) {
					var newNode = _objectSpread$c({}, node);
					for (var _key in newProperties) {
						if (NON_SETTABLE_NODE_PROPERTIES.includes(_key)) throw new Error("Cannot set the \"".concat(_key, "\" property of nodes!"));
						var value = newProperties[_key];
						if (_key === "then" && typeof value === "function") throw new Error("Cannot set the \"then\" property of a node to a function");
						if (value == null) delete newNode[_key];
						else newNode[_key] = value;
					}
					for (var _key2 in properties) if (!Object.hasOwn(newProperties, _key2)) delete newNode[_key2];
					return newNode;
				});
				break;
			case "set_selection":
				var _newProperties = op.newProperties;
				if (_newProperties == null) {
					editor.selection = null;
					break;
				}
				if (editor.selection == null) {
					if (!(_newProperties.anchor && _newProperties.focus)) throw new Error("Cannot apply an incomplete \"set_selection\" operation properties ".concat(Scrubber.stringify(_newProperties), " when there is no current selection."));
					editor.selection = _objectSpread$c({}, _newProperties);
					break;
				}
				var _selection = _objectSpread$c({}, editor.selection);
				for (var _key3 in _newProperties) {
					if (NON_SETTABLE_SELECTION_PROPERTIES.includes(_key3)) throw new Error("Cannot set the \"".concat(_key3, "\" property of the selection!"));
					var value = _newProperties[_key3];
					if (_key3 === "then" && typeof value === "function") throw new Error("Cannot set the \"then\" property of the selection to a function");
					if (value == null) {
						if (_key3 === "anchor" || _key3 === "focus") throw new Error("Cannot remove the \"".concat(_key3, "\" selection property"));
						delete _selection[_key3];
					} else _selection[_key3] = value;
				}
				editor.selection = _selection;
				break;
			case "split_node":
				var _path7 = op.path, position = op.position, _properties = op.properties;
				var _index3 = _path7[_path7.length - 1];
				if (_path7.length === 0) throw new Error("Cannot apply a \"split_node\" operation at path [".concat(_path7, "] because the root node cannot be split."));
				if (typeof _index3 !== "number") throw new Error("Index must be number");
				modifyChildren(editor, Path.parent(_path7), function(children) {
					var node = children[_index3];
					var newNode;
					var nextNode;
					if (Node.isText(node)) {
						var before = node.text.slice(0, position);
						var after = node.text.slice(position);
						newNode = _objectSpread$c(_objectSpread$c({}, node), {}, { text: before });
						nextNode = { text: after };
					} else {
						var _before = node.children.slice(0, position);
						var _after = node.children.slice(position);
						newNode = _objectSpread$c(_objectSpread$c({}, node), {}, { children: _before });
						nextNode = { children: _after };
					}
					for (var _key4 in _properties) {
						if (NON_SETTABLE_NODE_PROPERTIES.includes(_key4)) throw new Error("Cannot set the \"".concat(_key4, "\" property of nodes!"));
						var _value = _properties[_key4];
						if (_key4 === "then" && typeof _value === "function") throw new Error("Cannot set the \"then\" property of a node to a function");
						if (_value != null) nextNode[_key4] = _value;
					}
					return replaceChildren(children, _index3, 1, newNode, nextNode);
				});
				transformSelection = true;
		}
		if (transformSelection && editor.selection) {
			var _selection2 = _objectSpread$c({}, editor.selection);
			var remoteSelection = Editor.isRemoteChange(editor) && Range.isExpanded(_selection2) ? Range.transform(_selection2, op, { affinity: "inward" }) : null;
			var _iterator3 = _createForOfIteratorHelper$k(Range.points(_selection2)), _step3;
			try {
				for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
					var _step3$value = _slicedToArray(_step3.value, 2), _point = _step3$value[0], _key5 = _step3$value[1];
					_selection2[_key5] = remoteSelection ? remoteSelection[_key5] : Point.transform(_point, op);
				}
			} catch (err) {
				_iterator3.e(err);
			} finally {
				_iterator3.f();
			}
			if (!Range.equals(_selection2, editor.selection)) editor.selection = _selection2;
		}
	} };
	var NodeTransforms = {
		setChildren: function setChildren(editor, children) {
			editor.setChildren(children);
		},
		insertNodes: function insertNodes(editor, nodes, options) {
			editor.insertNodes(nodes, options);
		},
		liftNodes: function liftNodes(editor, options) {
			editor.liftNodes(options);
		},
		mergeNodes: function mergeNodes(editor, options) {
			editor.mergeNodes(options);
		},
		moveNodes: function moveNodes(editor, options) {
			editor.moveNodes(options);
		},
		removeNodes: function removeNodes(editor, options) {
			editor.removeNodes(options);
		},
		setNodes: function setNodes(editor, props, options) {
			editor.setNodes(props, options);
		},
		splitNodes: function splitNodes(editor, options) {
			editor.splitNodes(options);
		},
		unsetNodes: function unsetNodes(editor, props, options) {
			editor.unsetNodes(props, options);
		},
		unwrapNodes: function unwrapNodes(editor, options) {
			editor.unwrapNodes(options);
		},
		wrapNodes: function wrapNodes(editor, element, options) {
			editor.wrapNodes(element, options);
		}
	};
	var SelectionTransforms = {
		collapse: function collapse(editor, options) {
			editor.collapse(options);
		},
		deselect: function deselect(editor) {
			editor.deselect();
		},
		move: function move(editor, options) {
			editor.move(options);
		},
		select: function select(editor, target) {
			editor.select(target);
		},
		setPoint: function setPoint(editor, props, options) {
			editor.setPoint(props, options);
		},
		setSelection: function setSelection(editor, props) {
			editor.setSelection(props);
		}
	};
	var TextTransforms = {
		"delete": function _delete(editor, options) {
			editor["delete"](options);
		},
		insertFragment: function insertFragment(editor, fragment, options) {
			editor.insertFragment(fragment, options);
		},
		insertText: function insertText(editor, text) {
			var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
			Editor.withoutNormalizing(editor, function() {
				var _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids, _options$select = options.select, select = _options$select === void 0 ? false : _options$select;
				var _options$at = options.at, at = _options$at === void 0 ? getDefaultInsertLocation(editor) : _options$at;
				if (Location.isPath(at)) at = Editor.range(editor, at);
				if (Location.isRange(at)) {
					if (Range.isCollapsed(at)) at = at.anchor;
					else {
						var _end = Range.end(at);
						if (!voids && Editor["void"](editor, { at: _end })) return;
						var start = Range.start(at);
						var startRef = Editor.pointRef(editor, start);
						var _endRef = Editor.pointRef(editor, _end);
						Transforms["delete"](editor, {
							at,
							voids
						});
						var startPoint = startRef.unref();
						var endPoint = _endRef.unref();
						at = startPoint || endPoint;
						if (options.select !== false) Transforms.setSelection(editor, {
							anchor: at,
							focus: at
						});
					}
				}
				if (!voids && Editor["void"](editor, { at }) || Editor.elementReadOnly(editor, { at })) return;
				var endRef = select ? Editor.pointRef(editor, at) : void 0;
				var _at = at, path = _at.path, offset = _at.offset;
				if (text.length > 0) editor.apply({
					type: "insert_text",
					path,
					offset,
					text
				});
				var end = endRef === null || endRef === void 0 ? void 0 : endRef.unref();
				if (end) Transforms.select(editor, end);
			});
		}
	};
	function ownKeys$b(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$b(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$b(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$b(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var Transforms = _objectSpread$b(_objectSpread$b(_objectSpread$b(_objectSpread$b({}, GeneralTransforms), NodeTransforms), SelectionTransforms), TextTransforms);
	var BATCHING_DIRTY_PATHS = /* @__PURE__ */ new WeakMap();
	var isBatchingDirtyPaths = function isBatchingDirtyPaths(editor) {
		return BATCHING_DIRTY_PATHS.get(editor) || false;
	};
	var batchDirtyPaths = function batchDirtyPaths(editor, fn, update) {
		var value = BATCHING_DIRTY_PATHS.get(editor) || false;
		BATCHING_DIRTY_PATHS.set(editor, true);
		try {
			fn();
			update();
		} finally {
			BATCHING_DIRTY_PATHS.set(editor, value);
		}
	};
	function _createForOfIteratorHelper$j(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$j(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$j(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$j(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$j(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$j(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var SCAN_LIMIT = 8;
	/**
	* update editor dirty paths
	*
	* @param newDirtyPaths: Path[]; new dirty paths
	* @param transform: (p: Path) => Path | null; how to transform existing dirty paths
	*/
	function updateDirtyPaths(editor, newDirtyPaths, transform) {
		var distinct = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : false;
		var dirtyPaths = DIRTY_PATHS.get(editor) || [];
		var dirtyPathKeys = DIRTY_PATH_KEYS.get(editor);
		var add = function add(path) {
			if (path) {
				var key = path.join(",");
				if (!dirtyPathKeys.has(key)) {
					dirtyPathKeys.add(key);
					dirtyPaths.push(path);
				}
			}
		};
		if (transform) {
			var oldDirtyPaths = dirtyPaths;
			dirtyPaths = [];
			if (distinct) {
				dirtyPathKeys = void 0;
				var _iterator = _createForOfIteratorHelper$j(oldDirtyPaths), _step;
				try {
					for (_iterator.s(); !(_step = _iterator.n()).done;) {
						var path = _step.value;
						var newPath = transform(path);
						if (newPath) dirtyPaths.push(newPath);
					}
				} catch (err) {
					_iterator.e(err);
				} finally {
					_iterator.f();
				}
			} else {
				dirtyPathKeys = /* @__PURE__ */ new Set();
				var _iterator2 = _createForOfIteratorHelper$j(oldDirtyPaths), _step2;
				try {
					for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
						var _path = _step2.value;
						add(transform(_path));
					}
				} catch (err) {
					_iterator2.e(err);
				} finally {
					_iterator2.f();
				}
			}
		}
		if (!dirtyPathKeys && (newDirtyPaths.length > SCAN_LIMIT || !transform && dirtyPaths.length > SCAN_LIMIT)) dirtyPathKeys = new Set(dirtyPaths.map(function(path) {
			return path.join(",");
		}));
		var _iterator3 = _createForOfIteratorHelper$j(newDirtyPaths), _step3;
		try {
			var _loop = function _loop() {
				var path = _step3.value;
				if (dirtyPathKeys) add(path);
				else if (!dirtyPaths.some(function(dirtyPath) {
					return Path.equals(dirtyPath, path);
				})) dirtyPaths.push(path);
			};
			for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) _loop();
		} catch (err) {
			_iterator3.e(err);
		} finally {
			_iterator3.f();
		}
		DIRTY_PATHS.set(editor, dirtyPaths);
		if (dirtyPathKeys) DIRTY_PATH_KEYS.set(editor, dirtyPathKeys);
		else DIRTY_PATH_KEYS["delete"](editor);
	}
	function _createForOfIteratorHelper$i(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$i(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$i(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$i(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$i(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$i(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var apply = function apply(editor, op) {
		var _iterator = _createForOfIteratorHelper$i(Editor.pathRefs(editor)), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var ref = _step.value;
				PathRef.transform(ref, op);
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		var _iterator2 = _createForOfIteratorHelper$i(Editor.pointRefs(editor)), _step2;
		try {
			for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
				var _ref = _step2.value;
				PointRef.transform(_ref, op);
			}
		} catch (err) {
			_iterator2.e(err);
		} finally {
			_iterator2.f();
		}
		var _iterator3 = _createForOfIteratorHelper$i(Editor.rangeRefs(editor)), _step3;
		try {
			for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
				var _ref2 = _step3.value;
				RangeRef.transform(_ref2, op);
			}
		} catch (err) {
			_iterator3.e(err);
		} finally {
			_iterator3.f();
		}
		if (!isBatchingDirtyPaths(editor)) {
			var transform = Path.operationCanTransformPath(op) ? function(p) {
				return Path.transform(p, op);
			} : void 0;
			updateDirtyPaths(editor, editor.getDirtyPaths(op), transform, op.type !== "merge_node");
		}
		Transforms.transform(editor, op);
		editor.operations.push(op);
		Editor.normalize(editor, { operation: op });
		if (op.type === "set_selection") editor.marks = null;
		if (!FLUSHING.get(editor)) {
			FLUSHING.set(editor, true);
			Promise.resolve().then(function() {
				FLUSHING.set(editor, false);
				editor.onChange({ operation: op });
				editor.operations = [];
			});
		}
	};
	function _createForOfIteratorHelper$h(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$h(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$h(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$h(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$h(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$h(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	/**
	* Get the "dirty" paths generated from an operation.
	*/
	var getDirtyPaths = function getDirtyPaths(editor, op) {
		switch (op.type) {
			case "insert_text":
			case "remove_text":
			case "set_node":
				var path = op.path;
				return Path.levels(path);
			case "insert_node":
				var node = op.node, _path = op.path;
				var levels = Path.levels(_path);
				var descendants = Node.isText(node) ? [] : Array.from(Node.nodes(node), function(_ref) {
					var p = _slicedToArray(_ref, 2)[1];
					return _path.concat(p);
				});
				return [].concat(_toConsumableArray(levels), _toConsumableArray(descendants));
			case "merge_node":
				var _path2 = op.path;
				var ancestors = Path.ancestors(_path2);
				var previousPath = Path.previous(_path2);
				return [].concat(_toConsumableArray(ancestors), [previousPath]);
			case "move_node":
				var _path3 = op.path, newPath = op.newPath;
				if (Path.equals(_path3, newPath)) return [];
				var oldAncestors = [];
				var newAncestors = [];
				var _iterator = _createForOfIteratorHelper$h(Path.ancestors(_path3)), _step;
				try {
					for (_iterator.s(); !(_step = _iterator.n()).done;) {
						var ancestor = _step.value;
						var p = Path.transform(ancestor, op);
						oldAncestors.push(p);
					}
				} catch (err) {
					_iterator.e(err);
				} finally {
					_iterator.f();
				}
				var _iterator2 = _createForOfIteratorHelper$h(Path.ancestors(newPath)), _step2;
				try {
					for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
						var _ancestor = _step2.value;
						var _p = Path.transform(_ancestor, op);
						newAncestors.push(_p);
					}
				} catch (err) {
					_iterator2.e(err);
				} finally {
					_iterator2.f();
				}
				var newParent = newAncestors[newAncestors.length - 1];
				var newIndex = newPath[newPath.length - 1];
				var resultPath = newParent.concat(newIndex);
				return [].concat(oldAncestors, newAncestors, [resultPath]);
			case "remove_node":
				var _path4 = op.path;
				return _toConsumableArray(Path.ancestors(_path4));
			case "split_node":
				var _path5 = op.path;
				var _levels = Path.levels(_path5);
				var nextPath = Path.next(_path5);
				return [].concat(_toConsumableArray(_levels), [nextPath]);
			default: return [];
		}
	};
	var getFragment = function getFragment(editor) {
		var selection = editor.selection;
		if (selection) return Node.fragment(editor, selection);
		return [];
	};
	var getSplitProperties = function getSplitProperties(editor, node) {
		return Node.extractProps(node);
	};
	var normalizeNode = function normalizeNode(editor, entry, options) {
		var _entry = _slicedToArray(entry, 2), node = _entry[0], path = _entry[1];
		if (Node.isText(node)) return;
		if (!("children" in node)) node.children = [];
		var element = node;
		if (element !== editor && element.children.length === 0) {
			Transforms.insertNodes(editor, { text: "" }, {
				at: path.concat(0),
				voids: true
			});
			element = Node.get(editor, path);
		}
		if (!(element === editor) && (editor.isInline(element) || Node.isText(element.children[0]) || editor.isInline(element.children[0]))) for (var n = 0; n < element.children.length; n++) {
			var _child = element.children[n];
			var prev = element.children[n - 1];
			if (Node.isText(_child)) {
				if (prev != null && Node.isText(prev)) {
					if (_child.text === "") {
						Transforms.removeNodes(editor, {
							at: path.concat(n),
							voids: true
						});
						element = Node.get(editor, path);
						n--;
					} else if (prev.text === "") {
						Transforms.removeNodes(editor, {
							at: path.concat(n - 1),
							voids: true
						});
						element = Node.get(editor, path);
						n--;
					} else if (Text.equals(_child, prev, { loose: true })) {
						Transforms.mergeNodes(editor, {
							at: path.concat(n),
							voids: true
						});
						element = Node.get(editor, path);
						n--;
					}
				}
			} else if (editor.isInline(_child)) {
				if (prev == null || !Node.isText(prev)) {
					Transforms.insertNodes(editor, { text: "" }, {
						at: path.concat(n),
						voids: true
					});
					element = Node.get(editor, path);
					n++;
				}
				if (n === element.children.length - 1) {
					Transforms.insertNodes(editor, { text: "" }, {
						at: path.concat(n + 1),
						voids: true
					});
					element = Node.get(editor, path);
					n++;
				}
			} else {
				Transforms.unwrapNodes(editor, {
					at: path.concat(n),
					voids: true
				});
				element = Node.get(editor, path);
				n--;
			}
		}
		else for (var _n = 0; _n < element.children.length; _n++) {
			var _child2 = element.children[_n];
			if (Node.isText(_child2) || editor.isInline(_child2)) {
				if (options !== null && options !== void 0 && options.fallbackElement) Transforms.wrapNodes(editor, options.fallbackElement(), {
					at: path.concat(_n),
					voids: true
				});
				else Transforms.removeNodes(editor, {
					at: path.concat(_n),
					voids: true
				});
				element = Node.get(editor, path);
				_n--;
			}
		}
	};
	var shouldNormalize = function shouldNormalize(editor, _ref) {
		var iteration = _ref.iteration, initialDirtyPathsLength = _ref.initialDirtyPathsLength, dirtyPaths = _ref.dirtyPaths;
		var maxIterations = initialDirtyPathsLength * 42;
		if (iteration > maxIterations) throw new Error("Could not completely normalize the editor after ".concat(maxIterations, " iterations! This is usually due to incorrect normalization logic that leaves a node in an invalid state. Next dirty path: [").concat(dirtyPaths[dirtyPaths.length - 1], "]. Check the normalizeNode logic for this node and its ancestors."));
		return true;
	};
	var above = function above(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		var _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids, _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, match = options.match;
		if (!at) return;
		var path = Editor.path(editor, at);
		if (!Location.isRange(at) || Path.equals(at.focus.path, at.anchor.path)) {
			if (path.length === 0) return;
			path = Path.parent(path);
		}
		var reverse = mode === "lowest";
		return _slicedToArray(Editor.levels(editor, {
			at: path,
			voids,
			match,
			reverse
		}), 1)[0];
	};
	function ownKeys$a(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$a(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$a(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$a(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var addMark = function addMark(editor, key, value) {
		var selection = editor.selection;
		if (selection) {
			var match = function match(node, path) {
				if (!Node.isText(node)) return false;
				var _Editor$parent2 = _slicedToArray(Editor.parent(editor, path), 2), parentNode = _Editor$parent2[0];
				_Editor$parent2[1];
				return !editor.isVoid(parentNode) || editor.markableVoid(parentNode);
			};
			var expandedSelection = Range.isExpanded(selection);
			var markAcceptingVoidSelected = false;
			if (!expandedSelection) {
				var _Editor$node2 = _slicedToArray(Editor.node(editor, selection), 2), selectedNode = _Editor$node2[0], selectedPath = _Editor$node2[1];
				if (selectedNode && match(selectedNode, selectedPath)) {
					var parentNode = _slicedToArray(Editor.parent(editor, selectedPath), 1)[0];
					markAcceptingVoidSelected = parentNode && editor.markableVoid(parentNode);
				}
			}
			if (expandedSelection || markAcceptingVoidSelected) Transforms.setNodes(editor, _defineProperty({}, key, value), {
				match,
				split: true,
				voids: true
			});
			else {
				editor.marks = _objectSpread$a(_objectSpread$a({}, Editor.marks(editor) || {}), {}, _defineProperty({}, key, value));
				if (!FLUSHING.get(editor)) editor.onChange();
			}
		}
	};
	function ownKeys$9(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$9(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$9(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$9(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	function _createForOfIteratorHelper$g(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$g(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$g(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$g(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$g(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$g(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var after = function after(editor, at) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var range = {
			anchor: Editor.point(editor, at, { edge: "end" }),
			focus: Editor.end(editor, [])
		};
		var _options$distance = options.distance, distance = _options$distance === void 0 ? 1 : _options$distance;
		var d = 0;
		var target;
		var _iterator = _createForOfIteratorHelper$g(Editor.positions(editor, _objectSpread$9(_objectSpread$9({}, options), {}, { at: range }))), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var p = _step.value;
				if (d > distance) break;
				if (d !== 0) target = p;
				d++;
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		return target;
	};
	function ownKeys$8(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$8(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$8(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$8(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	function _createForOfIteratorHelper$f(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$f(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$f(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$f(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$f(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$f(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var before = function before(editor, at) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var range = {
			anchor: Editor.start(editor, []),
			focus: Editor.point(editor, at, { edge: "start" })
		};
		var _options$distance = options.distance, distance = _options$distance === void 0 ? 1 : _options$distance;
		var d = 0;
		var target;
		var _iterator = _createForOfIteratorHelper$f(Editor.positions(editor, _objectSpread$8(_objectSpread$8({}, options), {}, {
			at: range,
			reverse: true
		}))), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var p = _step.value;
				if (d > distance) break;
				if (d !== 0) target = p;
				d++;
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		return target;
	};
	var deleteBackward = function deleteBackward(editor, unit) {
		var selection = editor.selection;
		if (selection && Range.isCollapsed(selection)) Transforms["delete"](editor, {
			unit,
			reverse: true
		});
	};
	var deleteForward = function deleteForward(editor, unit) {
		var selection = editor.selection;
		if (selection && Range.isCollapsed(selection)) Transforms["delete"](editor, { unit });
	};
	var deleteFragment = function deleteFragment(editor) {
		var _ref$direction = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).direction, direction = _ref$direction === void 0 ? "forward" : _ref$direction;
		var selection = editor.selection;
		if (selection && Range.isExpanded(selection)) {
			var _Range$edges2 = _slicedToArray(Range.edges(selection), 2), start = _Range$edges2[0], end = _Range$edges2[1];
			var blockAt = function blockAt(at) {
				var _Editor$above;
				return (_Editor$above = Editor.above(editor, {
					at,
					match: function match(n) {
						return Node.isElement(n) && Editor.isBlock(editor, n);
					}
				})) === null || _Editor$above === void 0 ? void 0 : _Editor$above[1];
			};
			var startBlock = blockAt(start);
			var endBlock = blockAt(end);
			if (!Editor.above(editor, {
				at: start,
				match: function match(n) {
					return Node.isElement(n) && editor.isIsolated(n);
				}
			}) && startBlock && endBlock && startBlock.length === 1 && Path.isSibling(startBlock, endBlock) && Path.isBefore(startBlock, endBlock) && !Editor.isVoid(editor, Node.get(editor, endBlock)) && Editor.isStart(editor, start, startBlock) && Editor.isStart(editor, end, endBlock)) {
				var following = Editor.pathRef(editor, endBlock);
				Editor.withoutNormalizing(editor, function() {
					for (var index = endBlock[endBlock.length - 1] - 1; index >= startBlock[startBlock.length - 1]; index--) Transforms.removeNodes(editor, { at: [].concat(_toConsumableArray(Path.parent(startBlock)), [index]) });
				});
				var path = following.unref();
				if (path) Transforms.select(editor, Editor.start(editor, path));
				return;
			}
			Transforms["delete"](editor, { reverse: direction === "backward" });
		}
	};
	var edges$1 = function edges(editor, at) {
		return [Editor.start(editor, at), Editor.end(editor, at)];
	};
	function ownKeys$7(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$7(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$7(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$7(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var elementReadOnly = function elementReadOnly(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		return Editor.above(editor, _objectSpread$7(_objectSpread$7({}, options), {}, { match: function match(n) {
			return Node.isElement(n) && Editor.isElementReadOnly(editor, n);
		} }));
	};
	var end = function end(editor, at) {
		return Editor.point(editor, at, { edge: "end" });
	};
	var first = function first(editor, at) {
		var path = Editor.path(editor, at, { edge: "start" });
		return Editor.node(editor, path);
	};
	var fragment = function fragment(editor, at) {
		var range = Editor.range(editor, at);
		return Node.fragment(editor, range);
	};
	function ownKeys$6(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$6(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$6(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$6(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var getVoid = function getVoid(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		return Editor.above(editor, _objectSpread$6(_objectSpread$6({}, options), {}, { match: function match(n) {
			return Node.isElement(n) && Editor.isVoid(editor, n);
		} }));
	};
	var hasBlocks = function hasBlocks(editor, element) {
		return element.children.some(function(n) {
			return Node.isElement(n) && Editor.isBlock(editor, n);
		});
	};
	var hasInlines = function hasInlines(editor, element) {
		return element.children.some(function(n) {
			return Node.isText(n) || Editor.isInline(editor, n);
		});
	};
	var hasPath = function hasPath(editor, path) {
		return Node.has(editor, path);
	};
	var hasRange = function hasRange(editor, range) {
		var anchor = range.anchor, focus = range.focus;
		return Editor.hasPath(editor, anchor.path) && Editor.hasPath(editor, focus.path);
	};
	var hasTexts = function hasTexts(editor, element) {
		return element.children.every(function(n) {
			return Node.isText(n);
		});
	};
	var insertBreak = function insertBreak(editor) {
		Transforms.splitNodes(editor, { always: true });
	};
	var insertNode = function insertNode(editor, node, options) {
		Transforms.insertNodes(editor, node, options);
	};
	var insertSoftBreak = function insertSoftBreak(editor) {
		Transforms.splitNodes(editor, { always: true });
	};
	function ownKeys$5(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$5(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$5(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$5(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var insertText = function insertText(editor, text) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var selection = editor.selection, marks = editor.marks;
		if (selection) {
			if (options.at == null && Range.isCollapsed(selection)) {
				var point = Editor.insertionPoint(editor, selection.anchor);
				if (!Point.equals(point, selection.anchor)) Transforms.select(editor, point);
			}
			if (marks) {
				var node = _objectSpread$5({ text }, marks);
				Transforms.insertNodes(editor, node, {
					at: options.at,
					voids: options.voids
				});
			} else Transforms.insertText(editor, text, options);
			editor.marks = null;
		}
	};
	var inlineInsertionPoint = function inlineInsertionPoint(editor, point) {
		var inline = Editor.above(editor, {
			at: point,
			match: function match(n, path) {
				return Element.isElement(n) && editor.isInline(n) && Editor.isEdge(editor, point, path);
			},
			mode: "highest",
			voids: true
		});
		var outside = point;
		if (inline) {
			var path = _slicedToArray(inline, 2)[1];
			if (Editor.isStart(editor, point, path) && Path.hasPrevious(path)) {
				var _previous = Path.previous(path);
				if (!Text.isText(Node.getIf(editor, _previous))) return null;
				outside = Editor.end(editor, _previous);
			} else if (Editor.isEnd(editor, point, path)) {
				var next = Path.next(path);
				if (!Text.isText(Node.getIf(editor, next))) return null;
				outside = Editor.start(editor, next);
			} else return null;
		}
		var parent = Node.parent(editor, outside.path);
		var index = outside.path[outside.path.length - 1];
		var emptyInline = function emptyInline(node) {
			return Element.isElement(node) && editor.isInline(node) && !editor.isVoid(node) && Node.string(node) === "";
		};
		while (outside.offset === 0 && index > 1 && emptyInline(parent.children[index - 1]) && Text.isText(parent.children[index - 2])) {
			index -= 2;
			outside = Editor.end(editor, Path.parent(outside.path).concat(index));
		}
		var candidates = [];
		var previous = parent.children[index - 1];
		if (outside.offset === 0 && Element.isElement(previous) && editor.isInline(previous)) candidates.push([
			previous,
			Path.previous(outside.path),
			"end"
		]);
		var leaf = _slicedToArray(Editor.leaf(editor, outside), 1)[0];
		if (outside.offset === leaf.text.length) while (index + 1 < parent.children.length) {
			var _next = parent.children[index + 1];
			if (!Element.isElement(_next) || !editor.isInline(_next)) break;
			candidates.push([
				_next,
				Path.parent(outside.path).concat(index + 1),
				"start"
			]);
			var nextLeaf = parent.children[index + 2];
			if (!emptyInline(_next) || !Text.isText(nextLeaf)) break;
			index += 2;
			leaf = nextLeaf;
			if (leaf.text.length) break;
		}
		for (var _i = 0, _candidates = candidates; _i < _candidates.length; _i++) {
			var _candidates$_i = _slicedToArray(_candidates[_i], 3), element = _candidates$_i[0], _path = _candidates$_i[1], edge = _candidates$_i[2];
			var affinity = editor.inlineEdgeAffinity(element, edge);
			if (affinity === null) continue;
			if (affinity === "inside" && (editor.isVoid(element) || editor.isElementReadOnly(element) || !editor.isSelectable(element))) continue;
			return {
				point: affinity === "outside" ? outside : edge === "start" ? Editor.start(editor, _path) : Editor.end(editor, _path),
				affinity
			};
		}
		return null;
	};
	var getInsertionPoint = function getInsertionPoint(editor, point) {
		var _inline$point, _inline$affinity;
		if (!Text.isText(Node.getIf(editor, point.path))) return {
			point,
			affinity: false,
			inlineAffinity: null
		};
		var inline = inlineInsertionPoint(editor, point);
		var result = (_inline$point = inline === null || inline === void 0 ? void 0 : inline.point) !== null && _inline$point !== void 0 ? _inline$point : point;
		var affinity = inline !== null;
		var node = _slicedToArray(Editor.leaf(editor, result), 1)[0];
		var siblings = Node.parent(editor, result.path).children;
		var index = result.path[result.path.length - 1];
		var previous = siblings[index - 1];
		var next = siblings[index + 1];
		var pair;
		if (result.offset === 0 && Text.isText(previous)) pair = [
			previous,
			node,
			Path.previous(result.path),
			result.path
		];
		else if (result.offset === node.text.length && Text.isText(next)) pair = [
			node,
			next,
			result.path,
			Path.next(result.path)
		];
		if (pair) {
			var _pair2 = _slicedToArray(pair, 4), before = _pair2[0], after = _pair2[1], beforePath = _pair2[2], afterPath = _pair2[3];
			var value = editor.leafEdgeAffinity(before, after);
			if (value !== null) {
				affinity = true;
				result = value === "backward" ? {
					path: beforePath,
					offset: before.text.length
				} : {
					path: afterPath,
					offset: 0
				};
			}
		}
		return {
			point: result,
			affinity,
			inlineAffinity: (_inline$affinity = inline === null || inline === void 0 ? void 0 : inline.affinity) !== null && _inline$affinity !== void 0 ? _inline$affinity : null
		};
	};
	var insertionPoint = function insertionPoint(editor, point) {
		return getInsertionPoint(editor, point).point;
	};
	var isBlock = function isBlock(editor, value) {
		return !editor.isInline(value);
	};
	var isEdge = function isEdge(editor, point, at) {
		return Editor.isStart(editor, point, at) || Editor.isEnd(editor, point, at);
	};
	var isEmpty = function isEmpty(editor, element) {
		var children = element.children;
		var first = _slicedToArray(children, 1)[0];
		return children.length === 0 || children.length === 1 && Node.isText(first) && first.text === "" && !editor.isVoid(element);
	};
	var isEnd = function isEnd(editor, point, at) {
		var end = Editor.end(editor, at);
		return Point.equals(point, end);
	};
	var isNormalizing = function isNormalizing(editor) {
		var isNormalizing = NORMALIZING.get(editor);
		return isNormalizing === void 0 ? true : isNormalizing;
	};
	var isStart = function isStart(editor, point, at) {
		if (point.offset !== 0) return false;
		var start = Editor.start(editor, at);
		return Point.equals(point, start);
	};
	var last = function last(editor, at) {
		var path = Editor.path(editor, at, { edge: "end" });
		return Editor.node(editor, path);
	};
	var leaf = function leaf(editor, at) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var path = Editor.path(editor, at, options);
		return [Node.leaf(editor, path), path];
	};
	function _createForOfIteratorHelper$e(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$e(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$e(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$e(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$e(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$e(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	function levels(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		return function* () {
			var _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, _options$reverse = options.reverse, reverse = _options$reverse === void 0 ? false : _options$reverse, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
			var match = options.match;
			if (match == null) match = function match() {
				return true;
			};
			if (!at) return;
			var levels = [];
			var path = Editor.path(editor, at);
			var _iterator = _createForOfIteratorHelper$e(Node.levels(editor, path)), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var _step$value = _slicedToArray(_step.value, 2), n = _step$value[0], p = _step$value[1];
					if (!match(n, p)) continue;
					levels.push([n, p]);
					if (!voids && Node.isElement(n) && Editor.isVoid(editor, n)) break;
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
			if (reverse) levels.reverse();
			yield* levels;
		}();
	}
	var _excluded$1 = ["text"];
	var _excluded2$1 = ["text"];
	var _excluded3 = ["text"];
	var marks = function marks(editor) {
		var marks = editor.marks, selection = editor.selection;
		if (!selection) return null;
		var anchor = selection.anchor, focus = selection.focus;
		if (marks) return marks;
		if (Range.isExpanded(selection)) {
			if (Range.isBackward(selection)) {
				var _ref = [anchor, focus];
				focus = _ref[0];
				anchor = _ref[1];
			}
			if (Editor.isEnd(editor, anchor, anchor.path)) {
				var after = Editor.after(editor, anchor);
				if (after) anchor = after;
			}
			var match = _slicedToArray(Editor.nodes(editor, {
				match: Node.isText,
				at: {
					anchor,
					focus
				}
			}), 1)[0];
			if (match) {
				var _node = _slicedToArray(match, 1)[0];
				_node.text;
				return _objectWithoutProperties(_node, _excluded$1);
			} else return {};
		}
		var insertion = getInsertionPoint(editor, anchor);
		if (insertion.affinity) {
			var _node2 = _slicedToArray(Editor.leaf(editor, insertion.point), 1)[0];
			_node2.text;
			return _objectWithoutProperties(_node2, _excluded2$1);
		}
		var path = anchor.path;
		var node = _slicedToArray(Editor.leaf(editor, path), 1)[0];
		if (anchor.offset === 0) {
			var prev = Editor.previous(editor, {
				at: path,
				match: Node.isText
			});
			if (!Editor.above(editor, { match: function match(n) {
				return Node.isElement(n) && Editor.isVoid(editor, n) && editor.markableVoid(n);
			} })) {
				var block = Editor.above(editor, { match: function match(n) {
					return Node.isElement(n) && Editor.isBlock(editor, n);
				} });
				if (prev && block) {
					var _prev = _slicedToArray(prev, 2), prevNode = _prev[0], prevPath = _prev[1];
					var blockPath = _slicedToArray(block, 2)[1];
					if (Path.isAncestor(blockPath, prevPath)) node = prevNode;
				}
			}
		}
		var _node3 = node;
		_node3.text;
		return _objectWithoutProperties(_node3, _excluded3);
	};
	var next = function next(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		var _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
		var match = options.match, _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at;
		if (!at) return;
		var pointAfterLocation = Editor.after(editor, at, { voids });
		if (!pointAfterLocation) return;
		var to = _slicedToArray(Editor.last(editor, []), 2)[1];
		var span = [pointAfterLocation.path, to];
		if (Location.isPath(at) && at.length === 0) throw new Error("Cannot get the next node from the root node!");
		if (match == null) {
			if (Location.isPath(at)) {
				var parent = _slicedToArray(Editor.parent(editor, at), 1)[0];
				match = function match(n) {
					return parent.children.includes(n);
				};
			} else match = function match() {
				return true;
			};
		}
		return _slicedToArray(Editor.nodes(editor, {
			at: span,
			match,
			mode,
			voids
		}), 1)[0];
	};
	var node = function node(editor, at) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var path = Editor.path(editor, at, options);
		return [Node.get(editor, path), path];
	};
	function _createForOfIteratorHelper$d(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$d(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$d(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$d(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$d(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$d(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	function nodes(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		return function* () {
			var _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, _options$mode = options.mode, mode = _options$mode === void 0 ? "all" : _options$mode, _options$universal = options.universal, universal = _options$universal === void 0 ? false : _options$universal, _options$reverse = options.reverse, reverse = _options$reverse === void 0 ? false : _options$reverse, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids, _pass = options.pass;
			var match = options.match;
			if (!match) match = function match() {
				return true;
			};
			if (!at) return;
			var from;
			var to;
			if (Location.isSpan(at)) {
				from = at[0];
				to = at[1];
			} else {
				var first = Editor.path(editor, at, { edge: "start" });
				var last = Editor.path(editor, at, { edge: "end" });
				from = reverse ? last : first;
				to = reverse ? first : last;
			}
			var nodeEntries = Node.nodes(editor, {
				reverse,
				from,
				to,
				pass: function pass(_ref) {
					var _ref2 = _slicedToArray(_ref, 2), node = _ref2[0], path = _ref2[1];
					if (_pass && _pass([node, path])) return true;
					if (!Node.isElement(node)) return false;
					if (!voids && (Editor.isVoid(editor, node) || Editor.isElementReadOnly(editor, node))) return true;
					return false;
				}
			});
			var matches = [];
			var hit;
			var _iterator = _createForOfIteratorHelper$d(nodeEntries), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var _step$value = _slicedToArray(_step.value, 2), node = _step$value[0], path = _step$value[1];
					var isLower = hit && Path.compare(path, hit[1]) === 0;
					if (mode === "highest" && isLower) continue;
					if (!match(node, path)) {
						if (universal && !isLower && Node.isText(node)) return;
						else continue;
					}
					if (mode === "lowest" && isLower) {
						hit = [node, path];
						continue;
					}
					var emit = mode === "lowest" ? hit : [node, path];
					if (emit) {
						if (universal) matches.push(emit);
						else yield emit;
					}
					hit = [node, path];
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
			if (mode === "lowest" && hit) {
				if (universal) matches.push(hit);
				else yield hit;
			}
			if (universal) yield* matches;
		}();
	}
	function _createForOfIteratorHelper$c(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$c(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$c(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$c(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$c(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$c(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var normalize = function normalize(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		var _options$force = options.force, force = _options$force === void 0 ? false : _options$force, operation = options.operation;
		var getDirtyPaths = function getDirtyPaths(editor) {
			return DIRTY_PATHS.get(editor) || [];
		};
		var getDirtyPathKeys = function getDirtyPathKeys(editor) {
			return DIRTY_PATH_KEYS.get(editor) || /* @__PURE__ */ new Set();
		};
		var popDirtyPath = function popDirtyPath(editor) {
			var path = getDirtyPaths(editor).pop();
			var key = path.join(",");
			getDirtyPathKeys(editor)["delete"](key);
			return path;
		};
		if (!Editor.isNormalizing(editor)) return;
		if (force) {
			var allPaths = Array.from(Node.nodes(editor), function(_ref) {
				return _slicedToArray(_ref, 2)[1];
			});
			var allPathKeys = new Set(allPaths.map(function(p) {
				return p.join(",");
			}));
			DIRTY_PATHS.set(editor, allPaths);
			DIRTY_PATH_KEYS.set(editor, allPathKeys);
		}
		if (getDirtyPaths(editor).length === 0) return;
		Editor.withoutNormalizing(editor, function() {
			var _iterator = _createForOfIteratorHelper$c(getDirtyPaths(editor)), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var _dirtyPath = _step.value;
					if (Node.has(editor, _dirtyPath)) {
						var _entry = Editor.node(editor, _dirtyPath), _entry2 = _slicedToArray(_entry, 2), node = _entry2[0];
						_entry2[1];
						if (Node.isElement(node) && node.children.length === 0) editor.normalizeNode(_entry, {
							operation,
							force
						});
					}
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
			var dirtyPaths = getDirtyPaths(editor);
			var initialDirtyPathsLength = dirtyPaths.length;
			var iteration = 0;
			while (dirtyPaths.length !== 0) {
				if (!editor.shouldNormalize({
					dirtyPaths,
					iteration,
					initialDirtyPathsLength,
					operation
				})) return;
				var dirtyPath = popDirtyPath(editor);
				if (Node.has(editor, dirtyPath)) {
					var entry = Editor.node(editor, dirtyPath);
					editor.normalizeNode(entry, {
						operation,
						force
					});
				}
				iteration++;
				dirtyPaths = getDirtyPaths(editor);
			}
		});
	};
	var parent = function parent(editor, at) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var path = Editor.path(editor, at, options);
		var parentPath = Path.parent(path);
		return Editor.node(editor, parentPath);
	};
	var getSymbolDispose = function getSymbolDispose() {
		var _Symbol$dispose;
		return (_Symbol$dispose = Symbol.dispose) !== null && _Symbol$dispose !== void 0 ? _Symbol$dispose : Symbol["for"]("Symbol.dispose");
	};
	var pathRef = function pathRef(editor, path) {
		var _options$affinity = (arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}).affinity;
		var ref = _defineProperty(_defineProperty({
			current: path,
			affinity: _options$affinity === void 0 ? "forward" : _options$affinity
		}, getSymbolDispose(), function() {
			ref.unref();
		}), "unref", function unref() {
			var current = ref.current;
			Editor.pathRefs(editor)["delete"](ref);
			ref.current = null;
			return current;
		});
		Editor.pathRefs(editor).add(ref);
		return ref;
	};
	var pathRefs = function pathRefs(editor) {
		var refs = PATH_REFS.get(editor);
		if (!refs) {
			refs = /* @__PURE__ */ new Set();
			PATH_REFS.set(editor, refs);
		}
		return refs;
	};
	var path = function path(editor, at) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var depth = options.depth, edge = options.edge;
		if (Location.isPath(at)) {
			if (edge === "start") at = _slicedToArray(Node.first(editor, at), 2)[1];
			else if (edge === "end") at = _slicedToArray(Node.last(editor, at), 2)[1];
		}
		if (Location.isRange(at)) {
			if (edge === "start") at = Range.start(at);
			else if (edge === "end") at = Range.end(at);
			else at = Path.common(at.anchor.path, at.focus.path);
		}
		if (Location.isPoint(at)) at = at.path;
		if (depth != null) at = at.slice(0, depth);
		return at;
	};
	var pointRef = function pointRef(editor, point) {
		var _options$affinity = (arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}).affinity;
		var ref = _defineProperty(_defineProperty({
			current: point,
			affinity: _options$affinity === void 0 ? "forward" : _options$affinity
		}, getSymbolDispose(), function() {
			ref.unref();
		}), "unref", function unref() {
			var current = ref.current;
			Editor.pointRefs(editor)["delete"](ref);
			ref.current = null;
			return current;
		});
		Editor.pointRefs(editor).add(ref);
		return ref;
	};
	var pointRefs = function pointRefs(editor) {
		var refs = POINT_REFS.get(editor);
		if (!refs) {
			refs = /* @__PURE__ */ new Set();
			POINT_REFS.set(editor, refs);
		}
		return refs;
	};
	var point = function point(editor, at) {
		var _options$edge = (arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}).edge, edge = _options$edge === void 0 ? "start" : _options$edge;
		if (Location.isPath(at)) {
			var path;
			if (edge === "end") path = _slicedToArray(Node.last(editor, at), 2)[1];
			else path = _slicedToArray(Node.first(editor, at), 2)[1];
			var node = Node.get(editor, path);
			if (!Node.isText(node)) throw new Error("Cannot get the ".concat(edge, " point in the node at path [").concat(at, "] because it has no ").concat(edge, " text node."));
			return {
				path,
				offset: edge === "end" ? node.text.length : 0
			};
		}
		if (Location.isRange(at)) {
			var _Range$edges2 = _slicedToArray(Range.edges(at), 2), start = _Range$edges2[0], end = _Range$edges2[1];
			return edge === "start" ? start : end;
		}
		return at;
	};
	function _createForOfIteratorHelper$b(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$b(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$b(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$b(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$b(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$b(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	function positions(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		return function* () {
			var _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, _options$unit = options.unit, unit = _options$unit === void 0 ? "offset" : _options$unit, isWordCharacter = options.isWordCharacter, _options$reverse = options.reverse, reverse = _options$reverse === void 0 ? false : _options$reverse, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
			if (!at) return;
			/**
			* Algorithm notes:
			*
			* Each step `distance` is dynamic depending on the underlying text
			* and the `unit` specified.  Each step, e.g., a line or word, may
			* span multiple text nodes, so we iterate through the text both on
			* two levels in step-sync:
			*
			* `leafText` stores the text on a text leaf level, and is advanced
			* through using the counters `leafTextOffset` and `leafTextRemaining`.
			*
			* `blockText` stores the text on a block level, and is shortened
			* by `distance` every time it is advanced.
			*
			* We only maintain a window of one blockText and one leafText because
			* a block node always appears before all of its leaf nodes.
			*/
			var range = Editor.range(editor, at);
			var _Range$edges2 = _slicedToArray(Range.edges(range), 2), start = _Range$edges2[0], end = _Range$edges2[1];
			var first = reverse ? end : start;
			var isNewBlock = false;
			var blockText = "";
			var distance = 0;
			var leafTextRemaining = 0;
			var leafTextOffset = 0;
			var skippedPaths = [];
			var isSelectablePoint = function isSelectablePoint(point) {
				return !Editor.above(editor, {
					at: point,
					voids: true,
					match: function match(n) {
						return Node.isElement(n) && !editor.isSelectable(n);
					}
				});
			};
			var firstSelectablePoint = function firstSelectablePoint(node, path) {
				var _iterator = _createForOfIteratorHelper$b(Node.texts(node)), _step;
				try {
					for (_iterator.s(); !(_step = _iterator.n()).done;) {
						var textPath = _slicedToArray(_step.value, 2)[1];
						var point = {
							path: [].concat(_toConsumableArray(path), _toConsumableArray(textPath)),
							offset: 0
						};
						if (isSelectablePoint(point)) return point;
					}
				} catch (err) {
					_iterator.e(err);
				} finally {
					_iterator.f();
				}
			};
			var _iterator2 = _createForOfIteratorHelper$b(Editor.nodes(editor, {
				at,
				reverse,
				voids
			})), _step2;
			try {
				var _loop = function* _loop() {
					var _step2$value = _slicedToArray(_step2.value, 2), node = _step2$value[0], path = _step2$value[1];
					var hasSkippedAncestor = skippedPaths.some(function(p) {
						return Path.isAncestor(p, path);
					});
					function* maybeYield(point) {
						if (!hasSkippedAncestor) yield point;
					}
					if (Node.isElement(node)) {
						if (!editor.isSelectable(node)) {
							/**
							* If the node is not selectable, skip it and its descendants
							*/
							skippedPaths.push(path);
							if (reverse) {
								if (Path.hasPrevious(path)) {
									var point = Editor.end(editor, Path.previous(path));
									if (isSelectablePoint(point)) yield* maybeYield(point);
								}
								return 0;
							} else {
								var nextPath = Path.next(path);
								if (Editor.hasPath(editor, nextPath)) {
									var _point = Editor.start(editor, nextPath);
									if (isSelectablePoint(_point)) yield* maybeYield(_point);
								}
								return 0;
							}
						}
						if (!voids && (editor.isVoid(node) || editor.isElementReadOnly(node))) {
							var _point2 = firstSelectablePoint(node, path);
							if (_point2) yield* maybeYield(_point2);
							if (editor.isInline(node)) {
								var blockPath = _slicedToArray(Editor.above(editor, {
									at: path,
									match: function match(n) {
										return Node.isElement(n) && Editor.isBlock(editor, n);
									}
								}), 2)[1];
								var edge = reverse ? Path.isAncestor(blockPath, start.path) ? start : Editor.start(editor, blockPath) : Path.isAncestor(blockPath, end.path) ? end : Editor.end(editor, blockPath);
								blockText = Editor.string(editor, {
									anchor: Editor.start(editor, path),
									focus: edge
								}, { voids });
								distance = 0;
							}
							isNewBlock = true;
							return 0;
						}
						if (editor.isInline(node)) return 0;
						if (Editor.hasInlines(editor, node)) {
							var e = Path.isAncestor(path, end.path) ? end : Editor.end(editor, path);
							var s = Path.isAncestor(path, start.path) ? start : Editor.start(editor, path);
							blockText = Editor.string(editor, {
								anchor: s,
								focus: e
							}, { voids });
							isNewBlock = true;
						}
					}
					if (Node.isText(node)) {
						var isFirst = Path.equals(path, first.path);
						if (isFirst) {
							leafTextRemaining = reverse ? first.offset : node.text.length - first.offset;
							leafTextOffset = first.offset;
						} else {
							leafTextRemaining = node.text.length;
							leafTextOffset = reverse ? leafTextRemaining : 0;
						}
						if (isFirst || isNewBlock || unit === "offset") {
							yield* maybeYield({
								path,
								offset: leafTextOffset
							});
							isNewBlock = false;
						}
						while (true) {
							if (distance === 0) {
								if (blockText === "") break;
								distance = calcDistance(blockText, unit, reverse);
								blockText = splitByCharacterDistance(blockText, distance, reverse)[1];
							}
							leafTextOffset = reverse ? leafTextOffset - distance : leafTextOffset + distance;
							leafTextRemaining = leafTextRemaining - distance;
							if (leafTextRemaining < 0) {
								distance = -leafTextRemaining;
								break;
							}
							distance = 0;
							yield* maybeYield({
								path,
								offset: leafTextOffset
							});
						}
					}
				}, _ret;
				for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
					_ret = yield* _loop();
					if (_ret === 0) continue;
				}
			} catch (err) {
				_iterator2.e(err);
			} finally {
				_iterator2.f();
			}
			function calcDistance(text, unit, reverse) {
				if (unit === "character") return getCharacterDistance(text, reverse);
				else if (unit === "word") return getWordDistance(text, reverse, isWordCharacter);
				else if (unit === "line" || unit === "block") return text.length;
				return 1;
			}
		}();
	}
	var previous = function previous(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		var _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
		var match = options.match, _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at;
		if (!at) return;
		var pointBeforeLocation = Editor.before(editor, at, { voids });
		if (!pointBeforeLocation) return;
		var to = _slicedToArray(Editor.first(editor, []), 2)[1];
		var span = [pointBeforeLocation.path, to];
		if (Location.isPath(at) && at.length === 0) throw new Error("Cannot get the previous node from the root node!");
		if (match == null) {
			if (Location.isPath(at)) {
				var parent = _slicedToArray(Editor.parent(editor, at), 1)[0];
				match = function match(n) {
					return parent.children.includes(n);
				};
			} else match = function match() {
				return true;
			};
		}
		return _slicedToArray(Editor.nodes(editor, {
			reverse: true,
			at: span,
			match,
			mode,
			voids
		}), 1)[0];
	};
	var rangeRef = function rangeRef(editor, range) {
		var _options$affinity = (arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}).affinity;
		var ref = _defineProperty(_defineProperty({
			current: range,
			affinity: _options$affinity === void 0 ? "forward" : _options$affinity
		}, getSymbolDispose(), function() {
			ref.unref();
		}), "unref", function unref() {
			var current = ref.current;
			Editor.rangeRefs(editor)["delete"](ref);
			ref.current = null;
			return current;
		});
		Editor.rangeRefs(editor).add(ref);
		return ref;
	};
	var rangeRefs = function rangeRefs(editor) {
		var refs = RANGE_REFS.get(editor);
		if (!refs) {
			refs = /* @__PURE__ */ new Set();
			RANGE_REFS.set(editor, refs);
		}
		return refs;
	};
	var range = function range(editor, at, to) {
		if (Location.isRange(at) && !to) return at;
		return {
			anchor: Editor.start(editor, at),
			focus: Editor.end(editor, to || at)
		};
	};
	function ownKeys$4(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$4(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$4(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$4(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var removeMark = function removeMark(editor, key) {
		var selection = editor.selection;
		if (selection) {
			var match = function match(node, path) {
				if (!Node.isText(node)) return false;
				var _Editor$parent2 = _slicedToArray(Editor.parent(editor, path), 2), parentNode = _Editor$parent2[0];
				_Editor$parent2[1];
				return !editor.isVoid(parentNode) || editor.markableVoid(parentNode);
			};
			var expandedSelection = Range.isExpanded(selection);
			var markAcceptingVoidSelected = false;
			if (!expandedSelection) {
				var _Editor$node2 = _slicedToArray(Editor.node(editor, selection), 2), selectedNode = _Editor$node2[0], selectedPath = _Editor$node2[1];
				if (selectedNode && match(selectedNode, selectedPath)) {
					var parentNode = _slicedToArray(Editor.parent(editor, selectedPath), 1)[0];
					markAcceptingVoidSelected = parentNode && editor.markableVoid(parentNode);
				}
			}
			if (expandedSelection || markAcceptingVoidSelected) Transforms.unsetNodes(editor, key, {
				match,
				split: true,
				voids: true
			});
			else {
				var marks = _objectSpread$4({}, Editor.marks(editor) || {});
				delete marks[key];
				editor.marks = marks;
				if (!FLUSHING.get(editor)) editor.onChange();
			}
		}
	};
	var setNormalizing = function setNormalizing(editor, isNormalizing) {
		NORMALIZING.set(editor, isNormalizing);
	};
	var start = function start(editor, at) {
		return Editor.point(editor, at, { edge: "start" });
	};
	function _createForOfIteratorHelper$a(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$a(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$a(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$a(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$a(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$a(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var string = function string(editor, at) {
		var _options$voids = (arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}).voids, voids = _options$voids === void 0 ? false : _options$voids;
		var range = Editor.range(editor, at);
		var _Range$edges2 = _slicedToArray(Range.edges(range), 2), start = _Range$edges2[0], end = _Range$edges2[1];
		var text = "";
		var _iterator = _createForOfIteratorHelper$a(Editor.nodes(editor, {
			at: range,
			match: Node.isText,
			voids
		})), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var _step$value = _slicedToArray(_step.value, 2), node = _step$value[0], path = _step$value[1];
				var t = node.text;
				if (Path.equals(path, end.path)) t = t.slice(0, end.offset);
				if (Path.equals(path, start.path)) t = t.slice(start.offset);
				text += t;
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		return text;
	};
	function _createForOfIteratorHelper$9(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$9(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$9(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$9(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$9(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$9(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var unhangRange = function unhangRange(editor, range) {
		var _options$voids = (arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}).voids, voids = _options$voids === void 0 ? false : _options$voids;
		var _Range$edges2 = _slicedToArray(Range.edges(range), 2), start = _Range$edges2[0], end = _Range$edges2[1];
		if (start.offset !== 0 || end.offset !== 0 || Range.isCollapsed(range) || Path.hasPrevious(end.path)) return range;
		var endBlock = Editor.above(editor, {
			at: end,
			match: function match(n) {
				return Node.isElement(n) && Editor.isBlock(editor, n);
			},
			voids
		});
		var blockPath = endBlock ? endBlock[1] : [];
		var before = {
			anchor: Editor.start(editor, start),
			focus: end
		};
		var skip = true;
		var _iterator = _createForOfIteratorHelper$9(Editor.nodes(editor, {
			at: before,
			match: Node.isText,
			reverse: true,
			voids
		})), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var _step$value = _slicedToArray(_step.value, 2), node = _step$value[0], path = _step$value[1];
				if (skip) {
					skip = false;
					continue;
				}
				if (node.text !== "" || Path.isBefore(path, blockPath)) {
					end = {
						path,
						offset: node.text.length
					};
					break;
				}
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		return {
			anchor: start,
			focus: end
		};
	};
	var withoutNormalizing = function withoutNormalizing(editor, fn) {
		var value = Editor.isNormalizing(editor);
		Editor.setNormalizing(editor, false);
		try {
			fn();
		} finally {
			Editor.setNormalizing(editor, value);
		}
		Editor.normalize(editor);
	};
	var shouldMergeNodesRemovePrevNode = function shouldMergeNodesRemovePrevNode(editor, _ref, _ref2) {
		var _ref3 = _slicedToArray(_ref, 2), prevNode = _ref3[0], prevPath = _ref3[1];
		var _ref4 = _slicedToArray(_ref2, 2);
		_ref4[0];
		var curNodePath = _ref4[1];
		return Node.isElement(prevNode) && Editor.isEmpty(editor, prevNode) && Path.isSibling(prevPath, curNodePath) || Node.isText(prevNode) && prevNode.text === "" && prevPath[prevPath.length - 1] !== 0;
	};
	function _createForOfIteratorHelper$8(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$8(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$8(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$8(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$8(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$8(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var word = function word(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		var _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, isWordCharacter = options.isWordCharacter;
		if (!at) return;
		var point = Location.isPoint(at) ? at : at.focus;
		var block = Editor.above(editor, {
			at: point,
			match: function match(n) {
				return Element.isElement(n) && Editor.isBlock(editor, n);
			}
		});
		if (!block || Editor.isVoid(editor, block[0])) return;
		var text = "";
		var runs = [];
		var index = -1;
		var _iterator = _createForOfIteratorHelper$8(Editor.nodes(editor, {
			at: block[1],
			match: Text.isText,
			voids: true
		})), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var _step$value = _slicedToArray(_step.value, 2), node = _step$value[0], path = _step$value[1];
				if (Editor.above(editor, {
					at: path,
					match: function match(n) {
						return Element.isElement(n) && Editor.isVoid(editor, n);
					},
					voids: true
				})) {
					if (Path.equals(path, point.path)) return;
					if (index >= 0) break;
					text = "";
					runs = [];
					continue;
				}
				if (Path.equals(path, point.path)) index = text.length + point.offset;
				runs.push({
					path,
					start: text.length,
					end: text.length + node.text.length
				});
				text += node.text;
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		if (index < 0) return;
		var _getWordBounds2 = _slicedToArray(getWordBounds(text, index, isWordCharacter), 2), start = _getWordBounds2[0], end = _getWordBounds2[1];
		if (start === end) return;
		var toPoint = function toPoint(offset, preferNext) {
			var run = preferNext ? runs.find(function(r) {
				return offset >= r.start && offset < r.end;
			}) : runs.find(function(r) {
				return offset > r.start && offset <= r.end;
			});
			return {
				path: run.path,
				offset: offset - run.start
			};
		};
		return {
			anchor: toPoint(start, true),
			focus: toPoint(end, false)
		};
	};
	function _createForOfIteratorHelper$7(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$7(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$7(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$7(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$7(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$7(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var findEmptyBlockNextToVoid = function findEmptyBlockNextToVoid(editor, point, reverse) {
		var blockEntry = Editor.above(editor, {
			at: point,
			match: function match(n) {
				return Node.isElement(n) && Editor.isBlock(editor, n);
			}
		});
		if (!blockEntry) return;
		var _blockEntry = _slicedToArray(blockEntry, 2), block = _blockEntry[0], blockPath = _blockEntry[1];
		if (!Node.isElement(block) || Editor.isVoid(editor, block) || !Editor.isEmpty(editor, block)) return;
		if (reverse && !Path.hasPrevious(blockPath)) return;
		var siblingPath = reverse ? Path.previous(blockPath) : Path.next(blockPath);
		if (!Node.has(editor, siblingPath)) return;
		var sibling = Node.get(editor, siblingPath);
		if (!Node.isElement(sibling) || !Editor.isBlock(editor, sibling) || !Editor.isVoid(editor, sibling)) return;
		return [blockPath, siblingPath];
	};
	var isEmptyInline = function isEmptyInline(editor, node) {
		return Node.isElement(node) && Editor.isInline(editor, node) && !Editor.isVoid(editor, node) && Editor.isEmpty(editor, node);
	};
	var findEmptyInlineToDelete = function findEmptyInlineToDelete(editor, point, reverse) {
		var inlinePath = Path.parent(point.path);
		if (inlinePath.length > 0 && isEmptyInline(editor, Node.get(editor, inlinePath))) return inlinePath;
		var text = Node.get(editor, point.path);
		if (!(reverse ? point.offset === 0 : Node.isText(text) && point.offset === text.text.length)) return;
		if (reverse && !Path.hasPrevious(point.path)) return;
		var siblingPath = reverse ? Path.previous(point.path) : Path.next(point.path);
		if (Node.has(editor, siblingPath) && isEmptyInline(editor, Node.get(editor, siblingPath))) return siblingPath;
	};
	var getIsolatedPath = function getIsolatedPath(editor, point) {
		var _Editor$above;
		return (_Editor$above = Editor.above(editor, {
			at: point,
			match: function match(n) {
				return Node.isElement(n) && Editor.isIsolated(editor, n);
			},
			voids: true
		})) === null || _Editor$above === void 0 ? void 0 : _Editor$above[1];
	};
	var isSameIsolation = function isSameIsolation(editor, a, b) {
		var aPath = getIsolatedPath(editor, a);
		var bPath = getIsolatedPath(editor, b);
		return aPath && bPath ? Path.equals(aPath, bPath) : aPath === bPath;
	};
	var clampToIsolation = function clampToIsolation(editor, point, target, reverse) {
		if (isSameIsolation(editor, point, target)) return target;
		var isolatedPath = getIsolatedPath(editor, point);
		if (!isolatedPath || Path.isAncestor(isolatedPath, target.path)) return;
		return reverse ? Editor.start(editor, isolatedPath) : Editor.end(editor, isolatedPath);
	};
	var deleteText = function deleteText(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		Editor.withoutNormalizing(editor, function() {
			var _Editor$void, _Editor$void2;
			var _options$reverse = options.reverse, reverse = _options$reverse === void 0 ? false : _options$reverse, _options$unit = options.unit, unit = _options$unit === void 0 ? "character" : _options$unit, _options$distance = options.distance, distance = _options$distance === void 0 ? 1 : _options$distance, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
			var _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, _options$hanging = options.hanging, hanging = _options$hanging === void 0 ? false : _options$hanging;
			if (!at) return;
			var isCollapsed = false;
			if (Location.isRange(at) && Range.isCollapsed(at)) {
				isCollapsed = true;
				at = at.anchor;
			}
			if (Location.isPoint(at)) {
				var emptyBlockNextToVoid = !voids && (unit === "character" || unit === "word") && distance === 1 ? findEmptyBlockNextToVoid(editor, at, reverse) : void 0;
				if (emptyBlockNextToVoid) {
					var _emptyBlockNextToVoid = _slicedToArray(emptyBlockNextToVoid, 2), blockPath = _emptyBlockNextToVoid[0], voidPath = _emptyBlockNextToVoid[1];
					var voidRef = Editor.pathRef(editor, voidPath);
					Transforms.removeNodes(editor, { at: blockPath });
					var target = voidRef.unref();
					if (target && options.at == null) Transforms.select(editor, reverse ? Editor.end(editor, target) : Editor.start(editor, target));
					return;
				}
				var furthestVoid = Editor["void"](editor, {
					at,
					mode: "highest"
				});
				var emptyInlinePath = unit === "character" && distance === 1 ? findEmptyInlineToDelete(editor, at, reverse) : void 0;
				if (!voids && furthestVoid) at = _slicedToArray(furthestVoid, 2)[1];
				else if (emptyInlinePath) at = emptyInlinePath;
				else {
					var opts = {
						unit,
						distance
					};
					var _target = clampToIsolation(editor, at, reverse ? Editor.before(editor, at, opts) || Editor.start(editor, []) : Editor.after(editor, at, opts) || Editor.end(editor, []), reverse);
					if (!_target) return;
					at = {
						anchor: at,
						focus: _target
					};
					hanging = true;
				}
			}
			if (Location.isPath(at)) {
				var before = options.at == null && reverse ? Editor.before(editor, at) : void 0;
				var beforeRef = before && Path.isAncestor(Path.parent(at), before.path) ? Editor.pointRef(editor, before) : void 0;
				Transforms.removeNodes(editor, {
					at,
					voids
				});
				if (editor.children.length === 0 && options.at == null) {
					beforeRef === null || beforeRef === void 0 || beforeRef.unref();
					Transforms.insertNodes(editor, { children: [{ text: "" }] }, {
						at: [0],
						select: true
					});
					return;
				}
				var _point = beforeRef && beforeRef.unref();
				if (_point) Transforms.select(editor, _point);
				return;
			}
			if (Range.isCollapsed(at)) return;
			if (!hanging) {
				var _end = _slicedToArray(Range.edges(at), 2)[1];
				var endOfDoc = Editor.end(editor, []);
				if (!Point.equals(_end, endOfDoc)) at = Editor.unhangRange(editor, at, { voids });
			}
			var _Range$edges4 = _slicedToArray(Range.edges(at), 2), start = _Range$edges4[0], end = _Range$edges4[1];
			var startBlock = Editor.above(editor, {
				match: function match(n) {
					return Node.isElement(n) && Editor.isBlock(editor, n);
				},
				at: start,
				voids
			});
			var endBlock = Editor.above(editor, {
				match: function match(n) {
					return Node.isElement(n) && Editor.isBlock(editor, n);
				},
				at: end,
				voids
			});
			var isAcrossBlocks = startBlock && endBlock && !Path.equals(startBlock[1], endBlock[1]);
			var isSingleText = Path.equals(start.path, end.path);
			var startNonEditable = voids ? null : (_Editor$void = Editor["void"](editor, {
				at: start,
				mode: "highest"
			})) !== null && _Editor$void !== void 0 ? _Editor$void : Editor.elementReadOnly(editor, {
				at: start,
				mode: "highest"
			});
			var endNonEditable = voids ? null : (_Editor$void2 = Editor["void"](editor, {
				at: end,
				mode: "highest"
			})) !== null && _Editor$void2 !== void 0 ? _Editor$void2 : Editor.elementReadOnly(editor, {
				at: end,
				mode: "highest"
			});
			if (startNonEditable) {
				var _before = Editor.before(editor, start);
				if (_before && startBlock && Path.isAncestor(startBlock[1], _before.path)) start = _before;
			}
			if (endNonEditable) {
				var after = Editor.after(editor, end);
				if (after && endBlock && Path.isAncestor(endBlock[1], after.path)) end = after;
			}
			var matches = [];
			var lastPath;
			var _iterator = _createForOfIteratorHelper$7(Editor.nodes(editor, {
				at,
				voids
			})), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var entry = _step.value;
					var _entry = _slicedToArray(entry, 2), _node2 = _entry[0], _path2 = _entry[1];
					if (lastPath && Path.compare(_path2, lastPath) === 0) continue;
					if (!voids && Node.isElement(_node2) && (Editor.isVoid(editor, _node2) || Editor.isElementReadOnly(editor, _node2)) || !Path.isCommon(_path2, start.path) && !Path.isCommon(_path2, end.path)) {
						matches.push(entry);
						lastPath = _path2;
					}
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
			var pathRefs = Array.from(matches, function(_ref) {
				var p = _slicedToArray(_ref, 2)[1];
				return Editor.pathRef(editor, p);
			});
			var startRef = Editor.pointRef(editor, start);
			var endRef = Editor.pointRef(editor, end);
			var removedText = "";
			if (!isSingleText && !startNonEditable) {
				var _point2 = startRef.current;
				var node = _slicedToArray(Editor.leaf(editor, _point2), 1)[0];
				var path = _point2.path;
				var offset = start.offset;
				var text = node.text.slice(offset);
				if (text.length > 0) {
					editor.apply({
						type: "remove_text",
						path,
						offset,
						text
					});
					removedText = text;
				}
			}
			pathRefs.reverse().map(function(r) {
				return r.unref();
			}).filter(function(r) {
				return r !== null;
			}).forEach(function(p) {
				return Transforms.removeNodes(editor, {
					at: p,
					voids
				});
			});
			if (!endNonEditable) {
				var _point3 = endRef.current;
				var _node = _slicedToArray(Editor.leaf(editor, _point3), 1)[0];
				var _path = _point3.path;
				var _offset = isSingleText ? start.offset : 0;
				var _text = _node.text.slice(_offset, end.offset);
				if (_text.length > 0) {
					editor.apply({
						type: "remove_text",
						path: _path,
						offset: _offset,
						text: _text
					});
					removedText = _text;
				}
			}
			if (!isSingleText && isAcrossBlocks && endRef.current && startRef.current && isSameIsolation(editor, startRef.current, endRef.current)) Transforms.mergeNodes(editor, {
				at: endRef.current,
				hanging: true,
				voids
			});
			if (isCollapsed && reverse && unit === "character" && removedText.length > 1 && removedText.match(/[\u0980-\u09FF\u0E00-\u0E7F\u1000-\u109F\u0900-\u097F\u1780-\u17FF\u0D00-\u0D7F\u0B00-\u0B7F\u0A00-\u0A7F\u0B80-\u0BFF\u0C00-\u0C7F]+/)) Transforms.insertText(editor, removedText.slice(0, removedText.length - distance));
			var startUnref = startRef.unref();
			var endUnref = endRef.unref();
			var point = reverse ? startUnref || endUnref : endUnref || startUnref;
			if (options.at == null && point) Transforms.select(editor, point);
		});
	};
	function _createForOfIteratorHelper$6(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$6(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$6(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$6(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$6(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$6(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	function ownKeys$3(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$3(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$3(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$3(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var insertFragment = function insertFragment(editor, fragment) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		Editor.withoutNormalizing(editor, function() {
			var _insertion, _insertion2, _insertion3;
			var _options$hanging = options.hanging, hanging = _options$hanging === void 0 ? false : _options$hanging, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids, _options$select = options.select, select = _options$select === void 0 ? options.at == null : _options$select, filter = options.filter;
			var insertion;
			if (fragment.length && options.at == null && editor.selection && Range.isCollapsed(editor.selection)) {
				insertion = getInsertionPoint(editor, editor.selection.anchor);
				if (!Point.equals(insertion.point, editor.selection.anchor)) Transforms.select(editor, insertion.point);
			}
			var _options$at = options.at, at = _options$at === void 0 ? getDefaultInsertLocation(editor) : _options$at, _options$batchDirty = options.batchDirty, batchDirty = _options$batchDirty === void 0 ? true : _options$batchDirty;
			if (!fragment.length) return;
			if (Location.isRange(at)) {
				if (!hanging) {
					var end = _slicedToArray(Range.edges(at), 2)[1];
					var endOfDoc = Editor.end(editor, []);
					if (!Point.equals(end, endOfDoc)) at = Editor.unhangRange(editor, at, { voids });
				}
				if (Range.isCollapsed(at)) at = at.anchor;
				else {
					var _Range$edges4 = _slicedToArray(Range.edges(at), 2), start = _Range$edges4[0], _end = _Range$edges4[1];
					if (!voids && Editor["void"](editor, { at: _end })) return;
					var _startRef = Editor.pointRef(editor, start);
					var _endRef = Editor.pointRef(editor, _end);
					Transforms["delete"](editor, {
						at,
						voids
					});
					var startPoint = _startRef.unref();
					var endPoint = _endRef.unref();
					at = startPoint !== null && startPoint !== void 0 ? startPoint : endPoint;
				}
			} else if (Location.isPath(at)) at = Editor.start(editor, at);
			if (!voids && Editor["void"](editor, { at })) return;
			var inlineElementMatch = Editor.above(editor, {
				at,
				match: function match(n) {
					return Node.isElement(n) && Editor.isInline(editor, n);
				},
				mode: "highest",
				voids
			});
			if (inlineElementMatch && ((_insertion = insertion) === null || _insertion === void 0 ? void 0 : _insertion.inlineAffinity) !== "inside") {
				var _inlinePath = _slicedToArray(inlineElementMatch, 2)[1];
				var parent = Node.parent(editor, _inlinePath);
				var index = _inlinePath[_inlinePath.length - 1];
				if (Editor.isEnd(editor, at, _inlinePath)) {
					var afterPath = Path.next(_inlinePath);
					if (!Text.isText(parent.children[index + 1])) Transforms.insertNodes(editor, { text: "" }, {
						at: afterPath,
						voids
					});
					at = Editor.start(editor, afterPath);
				} else if (Editor.isStart(editor, at, _inlinePath)) {
					if (Text.isText(parent.children[index - 1])) at = Editor.end(editor, Path.previous(_inlinePath));
					else {
						Transforms.insertNodes(editor, { text: "" }, {
							at: _inlinePath,
							voids
						});
						at = Editor.start(editor, _inlinePath);
					}
				}
			}
			var blockMatch = Editor.above(editor, {
				match: function match(n) {
					return Node.isElement(n) && Editor.isBlock(editor, n);
				},
				at,
				voids
			});
			var blockPath = _slicedToArray(blockMatch, 2)[1];
			var filterOptions = { blockEntry: blockMatch };
			var _filterNode = function filterNode(node) {
				if (!filter) return node;
				if (Node.isText(node)) return filter(node, filterOptions) ? node : null;
				if (Node.isElement(node)) {
					if (!filter(node, filterOptions)) return null;
					var filteredChildren = node.children.map(_filterNode).filter(function(child) {
						return child !== null;
					});
					if (filteredChildren.length === 0 && !editor.isVoid(node)) return null;
					return _objectSpread$3(_objectSpread$3({}, node), {}, { children: filteredChildren });
				}
				return node;
			};
			var filteredFragment = filter ? fragment.map(_filterNode).filter(function(node) {
				return node !== null;
			}) : fragment;
			if (!filteredFragment.length) return;
			fragment = filteredFragment;
			var isBlockStart = Editor.isStart(editor, at, blockPath);
			var isBlockEnd = Editor.isEnd(editor, at, blockPath);
			var isBlockEmpty = isBlockStart && isBlockEnd;
			var firstLeafPath = _slicedToArray(Node.first({ children: fragment }, []), 2)[1];
			var lastLeafPath = _slicedToArray(Node.last({ children: fragment }, []), 2)[1];
			var shouldInsert = function shouldInsert(_ref) {
				var _ref2 = _slicedToArray(_ref, 2), n = _ref2[0], p = _ref2[1];
				if (p.length === 0) return false;
				if (isBlockEmpty) return true;
				if (!isBlockStart && Path.isAncestor(p, firstLeafPath) && Node.isElement(n) && !editor.isVoid(n) && !editor.isInline(n)) return false;
				if (!isBlockEnd && Path.isAncestor(p, lastLeafPath) && Node.isElement(n) && !editor.isVoid(n) && !editor.isInline(n)) return false;
				return true;
			};
			var starting = true;
			var starts = [];
			var middles = [];
			var ends = [];
			var _iterator = _createForOfIteratorHelper$6(Node.nodes({ children: fragment }, { pass: shouldInsert })), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var entry = _step.value;
					var _entry = _slicedToArray(entry, 2), node = _entry[0], _path = _entry[1];
					if (starting && Node.isElement(node) && !editor.isInline(node) && !Path.isAncestor(_path, firstLeafPath)) starting = false;
					if (shouldInsert(entry)) {
						if (Node.isElement(node) && !editor.isInline(node)) {
							starting = false;
							middles.push(node);
						} else if (starting) starts.push(node);
						else ends.push(node);
					}
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
			var inlineMatch = _slicedToArray(Editor.nodes(editor, {
				at,
				match: function match(n) {
					return Node.isText(n) || Editor.isInline(editor, n);
				},
				mode: ((_insertion2 = insertion) === null || _insertion2 === void 0 ? void 0 : _insertion2.inlineAffinity) === "inside" ? "lowest" : "highest",
				voids
			}), 1)[0];
			var inlinePath = _slicedToArray(inlineMatch, 2)[1];
			var isInlineStart = Editor.isStart(editor, at, inlinePath);
			var isInlineEnd = Editor.isEnd(editor, at, inlinePath);
			var middleRef = Editor.pathRef(editor, isBlockEnd && !ends.length ? Path.next(blockPath) : blockPath);
			var endRef = Editor.pathRef(editor, isInlineEnd ? Path.next(inlinePath) : inlinePath);
			var isSplittingAroundMiddles = middles.length > 0 && !isBlockStart && !isBlockEnd;
			var splitBlock = ends.length > 0 || isSplittingAroundMiddles;
			Transforms.splitNodes(editor, {
				at,
				match: function match(n) {
					return splitBlock ? Node.isElement(n) && Editor.isBlock(editor, n) : Node.isText(n) || Editor.isInline(editor, n);
				},
				mode: splitBlock || ((_insertion3 = insertion) === null || _insertion3 === void 0 ? void 0 : _insertion3.inlineAffinity) === "inside" ? "lowest" : "highest",
				always: splitBlock && (!isBlockStart || starts.length > 0) && (!isBlockEnd || ends.length > 0),
				voids
			});
			var startRef = Editor.pathRef(editor, !isInlineStart || isInlineStart && isInlineEnd ? Path.next(inlinePath) : inlinePath);
			Transforms.insertNodes(editor, starts, {
				at: startRef.current,
				match: function match(n) {
					return Node.isText(n) || Editor.isInline(editor, n);
				},
				mode: "highest",
				voids,
				batchDirty
			});
			if (isBlockEmpty && !starts.length && middles.length && !ends.length) Transforms.removeNodes(editor, {
				at: blockPath,
				voids
			});
			Transforms.insertNodes(editor, middles, {
				at: middleRef.current,
				match: function match(n) {
					return Node.isElement(n) && Editor.isBlock(editor, n);
				},
				mode: "lowest",
				voids,
				batchDirty
			});
			Transforms.insertNodes(editor, ends, {
				at: endRef.current,
				match: function match(n) {
					return Node.isText(n) || Editor.isInline(editor, n);
				},
				mode: "highest",
				voids,
				batchDirty
			});
			if (select) {
				var path;
				if (ends.length > 0 && endRef.current) path = Path.previous(endRef.current);
				else if (middles.length > 0 && middleRef.current) path = Path.previous(middleRef.current);
				else if (startRef.current) path = Path.previous(startRef.current);
				if (path) {
					var lastInserted = Node.get(editor, path);
					var point = isSplittingAroundMiddles && !ends.length && Node.isElement(lastInserted) && Editor.isVoid(editor, lastInserted) ? Editor.start(editor, Path.next(path)) : Editor.end(editor, path);
					Transforms.select(editor, point);
				}
			}
			startRef.unref();
			middleRef.unref();
			endRef.unref();
		});
	};
	var collapse = function collapse(editor) {
		var _options$edge = (arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}).edge, edge = _options$edge === void 0 ? "anchor" : _options$edge;
		var selection = editor.selection;
		if (!selection) return;
		else if (edge === "anchor") Transforms.select(editor, selection.anchor);
		else if (edge === "focus") Transforms.select(editor, selection.focus);
		else if (edge === "start") {
			var start = _slicedToArray(Range.edges(selection), 1)[0];
			Transforms.select(editor, start);
		} else if (edge === "end") {
			var end = _slicedToArray(Range.edges(selection), 2)[1];
			Transforms.select(editor, end);
		}
	};
	var deselect = function deselect(editor) {
		var selection = editor.selection;
		if (selection) editor.apply({
			type: "set_selection",
			properties: selection,
			newProperties: null
		});
	};
	var move = function move(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		var selection = editor.selection;
		var _options$distance = options.distance, distance = _options$distance === void 0 ? 1 : _options$distance, _options$unit = options.unit, unit = _options$unit === void 0 ? "character" : _options$unit, _options$reverse = options.reverse, reverse = _options$reverse === void 0 ? false : _options$reverse;
		var _options$edge = options.edge, edge = _options$edge === void 0 ? null : _options$edge;
		if (!selection) return;
		if (edge === "start") edge = Range.isBackward(selection) ? "focus" : "anchor";
		if (edge === "end") edge = Range.isBackward(selection) ? "anchor" : "focus";
		var anchor = selection.anchor, focus = selection.focus;
		var opts = {
			distance,
			unit
		};
		var props = {};
		if (edge == null || edge === "anchor") {
			var point = reverse ? Editor.before(editor, anchor, opts) : Editor.after(editor, anchor, opts);
			if (point) props.anchor = point;
		}
		if (edge == null || edge === "focus") {
			var _point = reverse ? Editor.before(editor, focus, opts) : Editor.after(editor, focus, opts);
			if (_point) props.focus = _point;
		}
		Transforms.setSelection(editor, props);
	};
	var select = function select(editor, target) {
		var selection = editor.selection;
		target = Editor.range(editor, target);
		if (selection) {
			Transforms.setSelection(editor, target);
			return;
		}
		if (!Location.isRange(target)) throw new Error("When setting the selection and the current selection is `null` you must provide at least an `anchor` and `focus`, but you passed: ".concat(Scrubber.stringify(target)));
		editor.apply({
			type: "set_selection",
			properties: selection,
			newProperties: target
		});
	};
	function ownKeys$2(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$2(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$2(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$2(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var setPoint = function setPoint(editor, props) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		var selection = editor.selection;
		var _options$edge = options.edge, edge = _options$edge === void 0 ? "both" : _options$edge;
		if (!selection) return;
		if (edge === "start") edge = Range.isBackward(selection) ? "focus" : "anchor";
		if (edge === "end") edge = Range.isBackward(selection) ? "anchor" : "focus";
		var anchor = selection.anchor, focus = selection.focus;
		var point = edge === "anchor" ? anchor : focus;
		Transforms.setSelection(editor, _defineProperty({}, edge === "anchor" ? "anchor" : "focus", _objectSpread$2(_objectSpread$2({}, point), props)));
	};
	var setSelection = function setSelection(editor, props) {
		var selection = editor.selection;
		var oldProps = {};
		var newProps = {};
		if (!selection) return;
		for (var k in props) {
			if (NON_SETTABLE_SELECTION_PROPERTIES.includes(k)) continue;
			var value = Object.hasOwn(selection, k) ? selection[k] : void 0;
			var newValue = props[k];
			if (compareSelectionProps(k, value, newValue)) {
				oldProps[k] = selection[k];
				newProps[k] = props[k];
			}
		}
		if (Object.keys(oldProps).length > 0) editor.apply({
			type: "set_selection",
			properties: oldProps,
			newProperties: newProps
		});
	};
	function compareSelectionProps(key, value, newValue) {
		if ((key === "anchor" || key === "focus") && Point.isPoint(value) && Point.isPoint(newValue)) return !Point.equals(value, newValue);
		return value !== newValue;
	}
	function _createForOfIteratorHelper$5(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$5(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$5(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$5(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$5(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$5(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var insertNodes = function insertNodes(editor, nodes) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		Editor.withoutNormalizing(editor, function() {
			var _options$hanging = options.hanging, hanging = _options$hanging === void 0 ? false : _options$hanging, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids, _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$batchDirty = options.batchDirty, batchDirty = _options$batchDirty === void 0 ? true : _options$batchDirty;
			var at = options.at, match = options.match, select = options.select;
			if (Node.isNode(nodes)) nodes = [nodes];
			if (nodes.length === 0) return;
			var node = _slicedToArray(nodes, 1)[0];
			if (!at) {
				if (Node.isElement(node) && editor.isInline(node) && editor.selection && Range.isCollapsed(editor.selection)) {
					var point = Editor.insertionPoint(editor, editor.selection.anchor);
					if (!Point.equals(point, editor.selection.anchor)) Transforms.select(editor, point);
				}
				at = getDefaultInsertLocation(editor);
				if (select !== false) select = true;
			}
			if (select == null) select = false;
			if (Location.isRange(at)) {
				if (!hanging) at = Editor.unhangRange(editor, at, { voids });
				if (Range.isCollapsed(at)) at = at.anchor;
				else {
					var _ref, _ref2;
					var _Range$edges2 = _slicedToArray(Range.edges(at), 2), start = _Range$edges2[0], end = _Range$edges2[1];
					var startRef = Editor.pointRef(editor, start);
					var endRef = Editor.pointRef(editor, end);
					var before = Editor.before(editor, start, { voids });
					var beforeRef = before && Editor.pointRef(editor, before);
					Transforms["delete"](editor, { at });
					var startPoint = startRef.unref();
					var endPoint = endRef.unref();
					var beforePoint = beforeRef ? beforeRef.unref() : null;
					at = (_ref = (_ref2 = endPoint !== null && endPoint !== void 0 ? endPoint : startPoint) !== null && _ref2 !== void 0 ? _ref2 : beforePoint) !== null && _ref !== void 0 ? _ref : Editor.start(editor, []);
				}
			}
			if (Location.isPoint(at)) {
				if (match == null) {
					if (Node.isText(node)) match = function match(n) {
						return Node.isText(n);
					};
					else if (editor.isInline(node)) match = function match(n) {
						return Node.isText(n) || Editor.isInline(editor, n);
					};
					else match = function match(n) {
						return Node.isElement(n) && Editor.isBlock(editor, n);
					};
				}
				var entry = _slicedToArray(Editor.nodes(editor, {
					at: at.path,
					match,
					mode,
					voids
				}), 1)[0];
				if (entry) {
					var matchPath = _slicedToArray(entry, 2)[1];
					var pathRef = Editor.pathRef(editor, matchPath);
					var isAtEnd = Editor.isEnd(editor, at, matchPath);
					Transforms.splitNodes(editor, {
						at,
						match,
						mode,
						voids
					});
					var path = pathRef.unref();
					at = isAtEnd ? Path.next(path) : path;
				} else return;
			}
			var parentPath = Path.parent(at);
			var index = at[at.length - 1];
			if (!voids && Editor["void"](editor, { at: parentPath })) return;
			if (batchDirty) {
				var batchedOps = [];
				var newDirtyPaths = Path.levels(parentPath);
				batchDirtyPaths(editor, function() {
					var _iterator = _createForOfIteratorHelper$5(nodes), _step;
					try {
						var _loop = function _loop() {
							var node = _step.value;
							var path = parentPath.concat(index);
							index++;
							var op = {
								type: "insert_node",
								path,
								node
							};
							editor.apply(op);
							at = Path.next(at);
							batchedOps.push(op);
							if (Node.isText(node)) newDirtyPaths.push(path);
							else newDirtyPaths.push.apply(newDirtyPaths, _toConsumableArray(Array.from(Node.nodes(node), function(_ref3) {
								var p = _slicedToArray(_ref3, 2)[1];
								return path.concat(p);
							})));
						};
						for (_iterator.s(); !(_step = _iterator.n()).done;) _loop();
					} catch (err) {
						_iterator.e(err);
					} finally {
						_iterator.f();
					}
				}, function() {
					updateDirtyPaths(editor, newDirtyPaths, function(p) {
						var newPath = p;
						for (var _i = 0, _batchedOps = batchedOps; _i < _batchedOps.length; _i++) {
							var op = _batchedOps[_i];
							if (Path.operationCanTransformPath(op)) {
								newPath = Path.transform(newPath, op);
								if (!newPath) return null;
							}
						}
						return newPath;
					});
				});
			} else {
				var _iterator2 = _createForOfIteratorHelper$5(nodes), _step2;
				try {
					for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
						var _node = _step2.value;
						var _path = parentPath.concat(index);
						index++;
						editor.apply({
							type: "insert_node",
							path: _path,
							node: _node
						});
						at = Path.next(at);
					}
				} catch (err) {
					_iterator2.e(err);
				} finally {
					_iterator2.f();
				}
			}
			at = Path.previous(at);
			if (select) {
				var _point = Editor.end(editor, at);
				if (_point) Transforms.select(editor, _point);
			}
		});
	};
	var liftNodes = function liftNodes(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		var _options$height = options.height, height = _options$height === void 0 ? 1 : _options$height;
		if (!Number.isInteger(height) || height < 0) throw new Error("The height of a lift must be a non-negative integer.");
		if (height === 0) return;
		Editor.withoutNormalizing(editor, function() {
			var _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
			var match = options.match;
			if (!at) return;
			if (match == null) match = Location.isPath(at) ? matchPath(editor, at) : function(n) {
				return Node.isElement(n) && Editor.isBlock(editor, n);
			};
			var matches = Editor.nodes(editor, {
				at,
				match,
				mode,
				voids
			});
			var pathRefs = Array.from(matches, function(_ref) {
				var p = _slicedToArray(_ref, 2)[1];
				return Editor.pathRef(editor, p);
			});
			try {
				for (var _i = 0, _pathRefs = pathRefs; _i < _pathRefs.length; _i++) {
					var pathRef = _pathRefs[_i];
					for (var level = 0; level < height; level++) {
						var path = pathRef.current;
						if (!path || level > 0 && path.length < 2) break;
						if (path.length < 2) throw new Error("Cannot lift node at a path [".concat(path, "] because it has a depth of less than `2`."));
						var _parentNodeEntry = _slicedToArray(Editor.node(editor, Path.parent(path)), 2), parent = _parentNodeEntry[0], parentPath = _parentNodeEntry[1];
						var index = path[path.length - 1];
						var length = parent.children.length;
						if (length === 1) {
							var toPath = Path.next(parentPath);
							Transforms.moveNodes(editor, {
								at: path,
								to: toPath,
								voids
							});
							Transforms.removeNodes(editor, {
								at: parentPath,
								voids
							});
						} else if (index === 0) Transforms.moveNodes(editor, {
							at: path,
							to: parentPath,
							voids
						});
						else if (index === length - 1) {
							var _toPath = Path.next(parentPath);
							Transforms.moveNodes(editor, {
								at: path,
								to: _toPath,
								voids
							});
						} else {
							var splitPath = Path.next(path);
							var _toPath2 = Path.next(parentPath);
							Transforms.splitNodes(editor, {
								at: splitPath,
								voids
							});
							Transforms.moveNodes(editor, {
								at: path,
								to: _toPath2,
								voids
							});
						}
					}
					if (options.select && pathRef.current) Transforms.select(editor, Editor.end(editor, pathRef.current));
				}
			} finally {
				for (var _i2 = 0, _pathRefs2 = pathRefs; _i2 < _pathRefs2.length; _i2++) _pathRefs2[_i2].unref();
			}
		});
	};
	var _excluded = ["text"];
	var _excluded2 = ["children"];
	var _hasSingleChildNest = function hasSingleChildNest(editor, node) {
		return node !== editor && (Node.isText(node) || Editor.isVoid(editor, node) || node.children.length === 1 && _hasSingleChildNest(editor, node.children[0]));
	};
	var mergeNodes = function mergeNodes(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		Editor.withoutNormalizing(editor, function() {
			var match = options.match, _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at;
			var _options$hanging = options.hanging, hanging = _options$hanging === void 0 ? false : _options$hanging, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids, _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode;
			if (!at) return;
			var isPathMerge = Location.isPath(at);
			var pathAt = isPathMerge ? at : null;
			var usesDefaultSiblingMatch = match == null && isPathMerge;
			if (match == null) {
				if (isPathMerge) {
					var parent = _slicedToArray(Editor.parent(editor, at), 1)[0];
					match = function match(n) {
						return parent.children.includes(n);
					};
				} else match = function match(n) {
					return Node.isElement(n) && Editor.isBlock(editor, n);
				};
			}
			if (!hanging && Location.isRange(at)) at = Editor.unhangRange(editor, at, { voids });
			if (Location.isRange(at)) {
				if (Range.isCollapsed(at)) at = at.anchor;
				else {
					var end = _slicedToArray(Range.edges(at), 2)[1];
					var pointRef = Editor.pointRef(editor, end);
					Transforms["delete"](editor, { at });
					at = pointRef.unref();
					if (options.at == null) Transforms.select(editor, at);
				}
			}
			var current = _slicedToArray(Editor.nodes(editor, {
				at,
				match,
				voids,
				mode
			}), 1)[0];
			var previousPath = usesDefaultSiblingMatch && pathAt && Path.hasPrevious(pathAt) ? Path.previous(pathAt) : null;
			var prev = previousPath ? Editor.node(editor, previousPath) : Editor.previous(editor, {
				at,
				match,
				voids,
				mode
			});
			if (!current || !prev) return;
			var _current = _slicedToArray(current, 2), node = _current[0], path = _current[1];
			var _prev = _slicedToArray(prev, 2), prevNode = _prev[0], prevPath = _prev[1];
			if (path.length === 0 || prevPath.length === 0) return;
			var newPath = Path.next(prevPath);
			var commonPath = Path.common(path, prevPath);
			var isPreviousSibling = Path.isSibling(path, prevPath);
			var levels = Array.from(Editor.levels(editor, { at: path }), function(_ref) {
				return _slicedToArray(_ref, 1)[0];
			}).slice(commonPath.length).slice(0, -1);
			var emptyAncestor = Editor.above(editor, {
				at: path,
				mode: "highest",
				match: function match(n) {
					return levels.includes(n) && _hasSingleChildNest(editor, n);
				}
			});
			var properties;
			var position;
			var removePrevious;
			if (Node.isText(node) && Node.isText(prevNode)) {
				node.text;
				var rest = _objectWithoutProperties(node, _excluded);
				position = prevNode.text.length;
				properties = rest;
			} else if (Node.isElement(node) && Node.isElement(prevNode)) {
				if (node.children.length > 0 && prevNode.children.length > 0 && Editor.hasInlines(editor, node) !== Editor.hasInlines(editor, prevNode)) {
					removePrevious = Editor.shouldMergeNodesRemovePrevNode(editor, prev, current);
					if (!removePrevious) throw new Error("Cannot merge the node at path [".concat(path, "] with the previous node at path [").concat(prevPath, "] because their children are not the same kind: one contains blocks and the other contains text or inline nodes."));
				}
				node.children;
				var _rest = _objectWithoutProperties(node, _excluded2);
				position = prevNode.children.length;
				properties = _rest;
			} else throw new Error("Cannot merge the node at path [".concat(path, "] with the previous sibling because it is not the same kind: ").concat(Scrubber.stringify(node), " ").concat(Scrubber.stringify(prevNode)));
			var emptyRef = emptyAncestor && Editor.pathRef(editor, emptyAncestor[1]);
			if (!isPreviousSibling) Transforms.moveNodes(editor, {
				at: path,
				to: newPath,
				voids
			});
			if (emptyRef) Transforms.removeNodes(editor, {
				at: emptyRef.current,
				voids
			});
			if (removePrevious !== null && removePrevious !== void 0 ? removePrevious : Editor.shouldMergeNodesRemovePrevNode(editor, prev, current)) Transforms.removeNodes(editor, {
				at: prevPath,
				voids
			});
			else editor.apply({
				type: "merge_node",
				path: newPath,
				position,
				properties
			});
			if (emptyRef) emptyRef.unref();
		});
	};
	var moveNodes = function moveNodes(editor, options) {
		Editor.withoutNormalizing(editor, function() {
			var to = options.to, _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$select = options.select, select = _options$select === void 0 ? false : _options$select, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
			var match = options.match;
			if (!at) return;
			if (match == null) match = Location.isPath(at) ? matchPath(editor, at) : function(n) {
				return Node.isElement(n) && Editor.isBlock(editor, n);
			};
			var toRef = Editor.pathRef(editor, to);
			var targets = Editor.nodes(editor, {
				at,
				match,
				mode,
				voids
			});
			var pathRefs = Array.from(targets, function(_ref) {
				var p = _slicedToArray(_ref, 2)[1];
				return Editor.pathRef(editor, p);
			});
			var movedPath;
			for (var _i = 0, _pathRefs = pathRefs; _i < _pathRefs.length; _i++) {
				var path = _pathRefs[_i].unref();
				var newPath = toRef.current;
				if (path.length !== 0) {
					var _Path$transform;
					editor.apply({
						type: "move_node",
						path,
						newPath
					});
					movedPath = (_Path$transform = Path.transform(path, {
						type: "move_node",
						path,
						newPath
					})) !== null && _Path$transform !== void 0 ? _Path$transform : void 0;
				}
				if (toRef.current && Path.isSibling(newPath, path) && Path.isAfter(newPath, path)) toRef.current = Path.next(toRef.current);
			}
			toRef.unref();
			if (select && movedPath) Transforms.select(editor, Editor.end(editor, movedPath));
		});
	};
	var removeNodes = function removeNodes(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		Editor.withoutNormalizing(editor, function() {
			var _options$hanging = options.hanging, hanging = _options$hanging === void 0 ? false : _options$hanging, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids, _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode;
			var _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, match = options.match;
			if (!at) return;
			if (match == null) match = Location.isPath(at) ? matchPath(editor, at) : function(n) {
				return Node.isElement(n) && Editor.isBlock(editor, n);
			};
			if (!hanging && Location.isRange(at)) at = Editor.unhangRange(editor, at, { voids });
			var depths = Editor.nodes(editor, {
				at,
				match,
				mode,
				voids
			});
			var pathRefs = Array.from(depths, function(_ref) {
				var p = _slicedToArray(_ref, 2)[1];
				return Editor.pathRef(editor, p);
			});
			for (var _i = 0, _pathRefs = pathRefs; _i < _pathRefs.length; _i++) {
				var path = _pathRefs[_i].unref();
				if (path) {
					var node = _slicedToArray(Editor.node(editor, path), 1)[0];
					editor.apply({
						type: "remove_node",
						path,
						node
					});
				}
			}
		});
	};
	function _createForOfIteratorHelper$4(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$4(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$4(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$4(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$4(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$4(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var setNodes = function setNodes(editor, props) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		Editor.withoutNormalizing(editor, function() {
			var match = options.match, _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, compare = options.compare, merge = options.merge;
			var _options$hanging = options.hanging, hanging = _options$hanging === void 0 ? false : _options$hanging, _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$replace = options.replace, replace = _options$replace === void 0 ? false : _options$replace, _options$split = options.split, split = _options$split === void 0 ? false : _options$split, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
			if (!at) return;
			if (match == null) match = Location.isPath(at) ? matchPath(editor, at) : function(n) {
				return Node.isElement(n) && Editor.isBlock(editor, n);
			};
			if (!hanging && Location.isRange(at)) at = Editor.unhangRange(editor, at, { voids });
			if (split && Location.isRange(at)) {
				if (Range.isCollapsed(at) && Editor.leaf(editor, at.anchor)[0].text.length > 0) return;
				var rangeRef = Editor.rangeRef(editor, at, { affinity: "inward" });
				var _Range$edges2 = _slicedToArray(Range.edges(at), 2), start = _Range$edges2[0], end = _Range$edges2[1];
				var splitMode = mode === "lowest" ? "lowest" : "highest";
				var endAtEndOfNode = Editor.isEnd(editor, end, end.path);
				Transforms.splitNodes(editor, {
					at: end,
					match,
					mode: splitMode,
					voids,
					always: !endAtEndOfNode
				});
				var startAtStartOfNode = Editor.isStart(editor, start, start.path);
				Transforms.splitNodes(editor, {
					at: start,
					match,
					mode: splitMode,
					voids,
					always: !startAtStartOfNode
				});
				at = rangeRef.unref();
				if (options.at == null) Transforms.select(editor, at);
			}
			if (!compare) compare = function compare(prop, nodeProp) {
				return prop !== nodeProp;
			};
			var _iterator = _createForOfIteratorHelper$4(Editor.nodes(editor, {
				at,
				match,
				mode,
				voids
			})), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var _step$value = _slicedToArray(_step.value, 2), node = _step$value[0], path = _step$value[1];
					var properties = {};
					var newProperties = {};
					if (path.length === 0) continue;
					var hasChanges = false;
					var nodeProps = typeof props === "function" ? props(node, path) : props;
					for (var k in nodeProps) {
						if (NON_SETTABLE_NODE_PROPERTIES.includes(k)) continue;
						var value = Object.hasOwn(node, k) ? node[k] : void 0;
						var newValue = nodeProps[k];
						if (compare(newValue, value)) {
							hasChanges = true;
							if (Object.hasOwn(node, k)) properties[k] = value;
							if (merge) {
								if (newValue != null) newProperties[k] = merge(value, newValue);
							} else if (newValue != null) newProperties[k] = newValue;
						}
					}
					if (replace) {
						for (var _k in node) if (Object.hasOwn(node, _k) && !Object.hasOwn(nodeProps, _k) && !NON_SETTABLE_NODE_PROPERTIES.includes(_k)) {
							hasChanges = true;
							properties[_k] = node[_k];
						}
					}
					if (hasChanges) editor.apply({
						type: "set_node",
						path,
						properties,
						newProperties
					});
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
		});
	};
	function ownKeys$1(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$1(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$1(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$1(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	function _createForOfIteratorHelper$3(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$3(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$3(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$3(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$3(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$3(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var isSameNode = function isSameNode(a, b) {
		return a === b || _isDeepEqual(a, b);
	};
	var edges = function edges(before, after) {
		var start = 0;
		var suffix = 0;
		while (start < before.length && start < after.length && isSameNode(before[start], after[start])) start++;
		while (suffix < before.length - start && suffix < after.length - start && isSameNode(before[before.length - 1 - suffix], after[after.length - 1 - suffix])) suffix++;
		return {
			start,
			suffix
		};
	};
	var setChildren = function setChildren(editor, children) {
		var _DIRTY_PATHS$get;
		if (children === editor.children) return;
		var root = { node: editor };
		var positions = function positions(parent) {
			if (!parent.children) parent.children = Text.isText(parent.node) ? [] : parent.node.children.map(function(node) {
				return {
					node,
					parent
				};
			});
			return parent.children;
		};
		var positionAt = function positionAt(path) {
			var position = root;
			var _iterator = _createForOfIteratorHelper$3(path), _step;
			try {
				for (_iterator.s(); !(_step = _iterator.n()).done;) {
					var index = _step.value;
					position = position && positions(position)[index];
				}
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
			return position;
		};
		var pathOf = function pathOf(position) {
			var path = [];
			while (position !== root) {
				var parent = position.parent;
				if (!parent) return null;
				path.push(positions(parent).indexOf(position));
				position = parent;
			}
			return path.reverse();
		};
		var sources = /* @__PURE__ */ new Map();
		var wanted = /* @__PURE__ */ new Set();
		var candidates = /* @__PURE__ */ new Set();
		var cleanups = [];
		var dirty = /* @__PURE__ */ new Set();
		var _iterator2 = _createForOfIteratorHelper$3((_DIRTY_PATHS$get = DIRTY_PATHS.get(editor)) !== null && _DIRTY_PATHS$get !== void 0 ? _DIRTY_PATHS$get : []), _step2;
		try {
			for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
				var path = _step2.value;
				var position = positionAt(path);
				if (position) dirty.add(position);
			}
		} catch (err) {
			_iterator2.e(err);
		} finally {
			_iterator2.f();
		}
		var apply = function apply(op) {
			var paths = editor.getDirtyPaths(op);
			var position = positionAt(op.path);
			var parent = op.path.length ? positionAt(Path.parent(op.path)) : root;
			var destination = op.type === "move_node" ? positionAt(Path.parent(op.newPath)) : void 0;
			if (parent) positions(parent);
			if (destination) positions(destination);
			editor.apply(op);
			if (op.type === "insert_node") positions(parent).splice(op.path[op.path.length - 1], 0, {
				node: op.node,
				parent
			});
			else if (op.type === "remove_node") {
				positions(parent).splice(op.path[op.path.length - 1], 1);
				position.parent = void 0;
			} else if (op.type === "move_node") {
				var path = Path.transform(op.path, op);
				positions(parent).splice(op.path[op.path.length - 1], 1);
				positions(destination).splice(path[path.length - 1], 0, position);
				position.parent = destination;
			}
			var _iterator3 = _createForOfIteratorHelper$3(paths), _step3;
			try {
				for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
					var _path = _step3.value;
					var _position = positionAt(_path);
					if (_position) dirty.add(_position);
				}
			} catch (err) {
				_iterator3.e(err);
			} finally {
				_iterator3.f();
			}
		};
		var _rememberTree = function rememberTree(position) {
			candidates.add(position);
			var _iterator4 = _createForOfIteratorHelper$3(positions(position)), _step4;
			try {
				for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) {
					var child = _step4.value;
					_rememberTree(child);
				}
			} catch (err) {
				_iterator4.e(err);
			} finally {
				_iterator4.f();
			}
		};
		var wantTree = function wantTree(node) {
			var _iterator5 = _createForOfIteratorHelper$3(Node.nodes(node)), _step5;
			try {
				for (_iterator5.s(); !(_step5 = _iterator5.n()).done;) {
					var child = _slicedToArray(_step5.value, 1)[0];
					if (!Editor.isEditor(child)) wanted.add(child);
				}
			} catch (err) {
				_iterator5.e(err);
			} finally {
				_iterator5.f();
			}
		};
		var _prepare = function prepare(parent, before, after) {
			var _edges = edges(before, after), start = _edges.start, suffix = _edges.suffix;
			var end = Math.max(before.length, after.length) - suffix;
			for (var i = start; i < end; i++) {
				var old = i < before.length - suffix ? before[i] : void 0;
				var next = i < after.length - suffix ? after[i] : void 0;
				var position = old && positions(parent)[i];
				if (position) candidates.add(position);
				if (next) wanted.add(next);
				if (Element.isElement(old) && Element.isElement(next)) _prepare(position, old.children, next.children);
				else {
					if (position) _rememberTree(position);
					if (next) wantTree(next);
				}
			}
		};
		var consume = function consume(node) {
			var _iterator6 = _createForOfIteratorHelper$3(Node.nodes(node)), _step6;
			try {
				for (_iterator6.s(); !(_step6 = _iterator6.n()).done;) {
					var child = _slicedToArray(_step6.value, 1)[0];
					if (!Editor.isEditor(child)) sources["delete"](child);
				}
			} catch (err) {
				_iterator6.e(err);
			} finally {
				_iterator6.f();
			}
		};
		var containsSource = function containsSource(node) {
			var _iterator7 = _createForOfIteratorHelper$3(Node.nodes(node)), _step7;
			try {
				for (_iterator7.s(); !(_step7 = _iterator7.n()).done;) {
					var child = _slicedToArray(_step7.value, 1)[0];
					if (!Editor.isEditor(child) && wanted.has(child) && sources.has(child)) return true;
				}
			} catch (err) {
				_iterator7.e(err);
			} finally {
				_iterator7.f();
			}
			return false;
		};
		var setProperties = function setProperties(before, after, path) {
			var old = new Map(Object.entries(Node.extractProps(before)));
			var next = new Map(Object.entries(Node.extractProps(after)));
			var changed = _toConsumableArray(new Set([].concat(_toConsumableArray(old.keys()), _toConsumableArray(next.keys())))).filter(function(key) {
				return !NON_SETTABLE_NODE_PROPERTIES.includes(key) && !_isDeepEqual(old.get(key), next.get(key));
			});
			if (changed.length) apply({
				type: "set_node",
				path,
				properties: Object.fromEntries(changed.map(function(key) {
					return [key, old.get(key)];
				})),
				newProperties: Object.fromEntries(changed.map(function(key) {
					return [key, next.get(key)];
				}))
			});
		};
		var _reconcile = function reconcile(parent, after) {
			var before = Node.ancestor(editor, pathOf(parent)).children;
			var _edges2 = edges(before, after), start = _edges2.start, suffix = _edges2.suffix;
			if (start === before.length && start === after.length) return;
			if (before.length > after.length || sources.size > 0) cleanups.push({
				parent,
				length: after.length,
				suffix
			});
			var _loop = function _loop() {
				var path = pathOf(parent).concat(i);
				var next = after[i];
				var source = sources.get(next);
				var sourcePath = source && pathOf(source);
				if (sourcePath) {
					if (!Path.equals(sourcePath, path)) apply({
						type: "move_node",
						path: sourcePath,
						newPath: path
					});
					consume(next);
					return 0;
				}
				var siblings = Node.ancestor(editor, pathOf(parent)).children;
				var current = i < siblings.length - suffix ? siblings[i] : void 0;
				if (current === next) {
					consume(next);
					return 0;
				}
				var reserved = current && wanted.has(current) && sources.has(current);
				var sameKind = current && Text.isText(current) === Text.isText(next) && NON_SETTABLE_NODE_PROPERTIES.every(function(key) {
					var _Object$getOwnPropert, _Object$getOwnPropert2;
					return key === "text" || key === "children" || _isDeepEqual((_Object$getOwnPropert = Object.getOwnPropertyDescriptor(current, key)) === null || _Object$getOwnPropert === void 0 ? void 0 : _Object$getOwnPropert.value, (_Object$getOwnPropert2 = Object.getOwnPropertyDescriptor(next, key)) === null || _Object$getOwnPropert2 === void 0 ? void 0 : _Object$getOwnPropert2.value);
				});
				if (current && !reserved && sameKind) {
					if (_isDeepEqual(current, next)) return 0;
					setProperties(current, next, path);
					if (Text.isText(current) && Text.isText(next)) {
						var prefix = 0;
						var end = 0;
						while (prefix < current.text.length && prefix < next.text.length && current.text[prefix] === next.text[prefix]) prefix++;
						while (end < current.text.length - prefix && end < next.text.length - prefix && current.text[current.text.length - 1 - end] === next.text[next.text.length - 1 - end]) end++;
						var removed = current.text.slice(prefix, current.text.length - end);
						var inserted = next.text.slice(prefix, next.text.length - end);
						if (removed) apply({
							type: "remove_text",
							path,
							offset: prefix,
							text: removed
						});
						if (inserted) apply({
							type: "insert_text",
							path,
							offset: prefix,
							text: inserted
						});
					} else if (Element.isElement(next)) _reconcile(positionAt(path), next.children);
				} else {
					if (current && !containsSource(current)) apply({
						type: "remove_node",
						path,
						node: current
					});
					path = pathOf(parent).concat(i);
					var split = Element.isElement(next) && containsSource(next);
					apply({
						type: "insert_node",
						path,
						node: split ? _objectSpread$1(_objectSpread$1({}, next), {}, { children: [] }) : next
					});
					if (split && Element.isElement(next)) _reconcile(positionAt(path), next.children);
				}
			}, _ret;
			for (var i = start; i < after.length - suffix; i++) {
				_ret = _loop();
				if (_ret === 0) continue;
			}
		};
		_prepare(root, editor.children, children);
		var _iterator8 = _createForOfIteratorHelper$3(candidates), _step8;
		try {
			for (_iterator8.s(); !(_step8 = _iterator8.n()).done;) {
				var _position2 = _step8.value;
				if (!Editor.isEditor(_position2.node) && wanted.has(_position2.node)) sources.set(_position2.node, _position2);
			}
		} catch (err) {
			_iterator8.e(err);
		} finally {
			_iterator8.f();
		}
		Editor.withoutNormalizing(editor, function() {
			batchDirtyPaths(editor, function() {
				_reconcile(root, children);
				var _iterator9 = _createForOfIteratorHelper$3(cleanups.reverse()), _step9;
				try {
					for (_iterator9.s(); !(_step9 = _iterator9.n()).done;) {
						var _step9$value = _step9.value, parent = _step9$value.parent, length = _step9$value.length, suffix = _step9$value.suffix;
						var path = pathOf(parent);
						while (Node.ancestor(editor, path).children.length > length) {
							var at = path.concat(length - suffix);
							apply({
								type: "remove_node",
								path: at,
								node: Node.descendant(editor, at)
							});
						}
					}
				} catch (err) {
					_iterator9.e(err);
				} finally {
					_iterator9.f();
				}
			}, function() {
				var paths = /* @__PURE__ */ new Map();
				var _visit = function visit(position, path) {
					var _position$children;
					paths.set(position, path);
					(_position$children = position.children) === null || _position$children === void 0 || _position$children.forEach(function(child, index) {
						return _visit(child, path.concat(index));
					});
				};
				_visit(root, []);
				var _final = [];
				var _iterator0 = _createForOfIteratorHelper$3(dirty), _step0;
				try {
					for (_iterator0.s(); !(_step0 = _iterator0.n()).done;) {
						var position = _step0.value;
						var path = paths.get(position);
						if (path) _final.push(path);
					}
				} catch (err) {
					_iterator0.e(err);
				} finally {
					_iterator0.f();
				}
				updateDirtyPaths(editor, _final, function() {
					return null;
				});
			});
		});
	};
	function _createForOfIteratorHelper$2(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$2(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$2(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$2(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$2(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$2(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	/**
	* Convert a range into a point by deleting it's content.
	*/
	var deleteRange = function deleteRange(editor, range) {
		if (Range.isCollapsed(range)) return range.anchor;
		else {
			var end = _slicedToArray(Range.edges(range), 2)[1];
			var pointRef = Editor.pointRef(editor, end);
			Transforms["delete"](editor, { at: range });
			return pointRef.unref();
		}
	};
	var splitNodes = function splitNodes(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		Editor.withoutNormalizing(editor, function() {
			var _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids, _options$select = options.select, select = _options$select === void 0 ? options.at == null : _options$select;
			var match = options.match, _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, _options$height = options.height, height = _options$height === void 0 ? 0 : _options$height, _options$always = options.always, always = _options$always === void 0 ? false : _options$always;
			if (!at) return;
			var isDefaultMatch = match == null && !Location.isPath(at);
			if (match == null) match = function match(n) {
				return Node.isElement(n) && Editor.isBlock(editor, n);
			};
			if (Location.isRange(at)) {
				at = deleteRange(editor, at);
				if (!at) return;
			}
			if (Location.isPath(at)) {
				var path = at;
				var point = Editor.point(editor, path);
				var parent = _slicedToArray(Editor.parent(editor, path), 1)[0];
				match = function match(n) {
					return n === parent;
				};
				height = point.path.length - path.length + 1;
				at = point;
				always = true;
			}
			var beforeRef = Editor.pointRef(editor, at, { affinity: "backward" });
			var afterRef;
			try {
				var highest = _slicedToArray(Editor.nodes(editor, {
					at,
					match,
					mode,
					voids
				}), 1)[0];
				if (!highest) return;
				var voidMatch = Editor["void"](editor, {
					at,
					mode: "highest"
				});
				var nudge = 0;
				if (!voids && voidMatch) {
					var _voidMatch = _slicedToArray(voidMatch, 2), voidNode = _voidMatch[0], voidPath = _voidMatch[1];
					if (editor.isInline(voidNode)) {
						var after = Editor.after(editor, voidPath);
						if (!after) {
							var text = { text: "" };
							var afterPath = Path.next(voidPath);
							Transforms.insertNodes(editor, text, {
								at: afterPath,
								voids
							});
							after = Editor.point(editor, afterPath);
						}
						at = after;
						always = true;
					}
					height = at.path.length - voidPath.length + 1;
					always = true;
				}
				afterRef = Editor.pointRef(editor, at);
				var depth = at.path.length - height;
				var highestPath = _slicedToArray(highest, 2)[1];
				var lowestPath = at.path.slice(0, depth);
				var position = height === 0 ? at.offset : at.path[depth] + nudge;
				var _iterator = _createForOfIteratorHelper$2(Editor.levels(editor, {
					at: lowestPath,
					reverse: true,
					voids
				})), _step;
				try {
					for (_iterator.s(); !(_step = _iterator.n()).done;) {
						var _step$value = _slicedToArray(_step.value, 2), node = _step$value[0], _path = _step$value[1];
						var split = false;
						if (_path.length < highestPath.length || _path.length === 0 || !voids && Node.isElement(node) && Editor.isVoid(editor, node) || Node.isElement(node) && Editor.isIsolated(editor, node) && (isDefaultMatch || !Path.equals(_path, highestPath))) break;
						var _point2 = beforeRef.current;
						var isEnd = Editor.isEnd(editor, _point2, _path);
						if (always || !beforeRef || !Editor.isEdge(editor, _point2, _path)) {
							split = true;
							var properties = editor.getSplitProperties(node, _path);
							editor.apply({
								type: "split_node",
								path: _path,
								position,
								properties
							});
						}
						position = _path[_path.length - 1] + (split || isEnd ? 1 : 0);
					}
				} catch (err) {
					_iterator.e(err);
				} finally {
					_iterator.f();
				}
				if (select) {
					var _point = afterRef.current || Editor.end(editor, []);
					Transforms.select(editor, _point);
				}
			} finally {
				var _afterRef;
				beforeRef.unref();
				(_afterRef = afterRef) === null || _afterRef === void 0 || _afterRef.unref();
			}
		});
	};
	function _createForOfIteratorHelper$1(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray$1(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray$1(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray$1(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray$1(r, a) : void 0;
		}
	}
	function _arrayLikeToArray$1(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var unsetNodes = function unsetNodes(editor, props) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		if (!Array.isArray(props)) props = [props];
		var obj = {};
		var _iterator = _createForOfIteratorHelper$1(props), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var key = _step.value;
				obj[key] = null;
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		Transforms.setNodes(editor, obj, options);
	};
	function _createForOfIteratorHelper(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
		}
	}
	function _arrayLikeToArray(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	var unwrapNodes = function unwrapNodes(editor) {
		var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
		Editor.withoutNormalizing(editor, function() {
			var _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$hanging = options.hanging, hanging = _options$hanging === void 0 ? false : _options$hanging, _options$split = options.split, split = _options$split === void 0 ? false : _options$split, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
			var _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at, match = options.match;
			if (!at) return;
			if (!hanging && Range.isRange(at)) at = Editor.unhangRange(editor, at, { voids });
			if (match == null) match = Location.isPath(at) ? matchPath(editor, at) : function(n) {
				return Node.isElement(n) && Editor.isBlock(editor, n);
			};
			if (split && Range.isRange(at) && Range.isExpanded(at)) {
				var _rangeRef = Editor.rangeRef(editor, at, { affinity: "inward" });
				var _Range$edges2 = _slicedToArray(Range.edges(at), 2), start = _Range$edges2[0], end = _Range$edges2[1];
				var inlineMatch = function inlineMatch(node, path) {
					return Node.isElement(node) && Editor.isInline(editor, node) && match(node, path);
				};
				var splitMode = mode === "all" ? "highest" : mode;
				var operationCount = editor.operations.length;
				Transforms.splitNodes(editor, {
					at: end,
					match: inlineMatch,
					mode: splitMode,
					voids
				});
				Transforms.splitNodes(editor, {
					at: start,
					match: inlineMatch,
					mode: splitMode,
					voids
				});
				at = _rangeRef.unref();
				if (options.at == null && editor.operations.length > operationCount) Transforms.select(editor, at);
			}
			if (Location.isPath(at)) at = Editor.range(editor, at);
			var rangeRef = Location.isRange(at) ? Editor.rangeRef(editor, at) : null;
			var matches = Editor.nodes(editor, {
				at,
				match,
				mode,
				voids
			});
			var _iterator = _createForOfIteratorHelper(Array.from(matches, function(_ref) {
				var p = _slicedToArray(_ref, 2)[1];
				return Editor.pathRef(editor, p);
			}).reverse()), _step;
			try {
				var _loop = function _loop() {
					var path = _step.value.unref();
					var node = _slicedToArray(Editor.node(editor, path), 1)[0];
					var range = Editor.range(editor, path);
					if (split && rangeRef) range = Range.intersection(rangeRef.current, range);
					Transforms.liftNodes(editor, {
						at: range,
						match: function match(n) {
							return !Node.isText(node) && node.children.includes(n);
						},
						voids
					});
				};
				for (_iterator.s(); !(_step = _iterator.n()).done;) _loop();
			} catch (err) {
				_iterator.e(err);
			} finally {
				_iterator.f();
			}
			if (rangeRef) rangeRef.unref();
		});
	};
	function ownKeys(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var wrapNodes = function wrapNodes(editor, element) {
		var options = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
		Editor.withoutNormalizing(editor, function() {
			var _options$mode = options.mode, mode = _options$mode === void 0 ? "lowest" : _options$mode, _options$hanging = options.hanging, hanging = _options$hanging === void 0 ? false : _options$hanging, _options$split = options.split, split = _options$split === void 0 ? false : _options$split, _options$voids = options.voids, voids = _options$voids === void 0 ? false : _options$voids;
			var match = options.match, _options$at = options.at, at = _options$at === void 0 ? editor.selection : _options$at;
			if (!at) return;
			if (!hanging && Range.isRange(at)) at = Editor.unhangRange(editor, at, { voids });
			if (match == null) {
				if (Location.isPath(at)) match = matchPath(editor, at);
				else if (editor.isInline(element)) match = function match(n) {
					return Node.isElement(n) && Editor.isInline(editor, n) || Node.isText(n);
				};
				else match = function match(n) {
					return Node.isElement(n) && Editor.isBlock(editor, n);
				};
			}
			if (split && Location.isRange(at)) {
				var _Range$edges2 = _slicedToArray(Range.edges(at), 2), start = _Range$edges2[0], end = _Range$edges2[1];
				var commonPath = Path.equals(start.path, end.path) ? Path.parent(start.path) : Path.common(start.path, end.path);
				var rangeRef = Editor.rangeRef(editor, at, { affinity: "inward" });
				var isAtBlockEdge = function isAtBlockEdge(point) {
					var blockAbove = Editor.above(editor, {
						at: point,
						match: function match(n) {
							return Node.isElement(n) && Editor.isBlock(editor, n);
						}
					});
					return blockAbove && Editor.isEdge(editor, point, blockAbove[1]);
				};
				var backward = Range.isBackward(at);
				var collapsed = Range.isCollapsed(at);
				var splitAt = function splitAt(point, edge) {
					var entry = _slicedToArray(Editor.nodes(editor, {
						at: point,
						match,
						mode: "lowest",
						voids
					}), 1)[0];
					if (!editor.isInline(element) || collapsed || !entry || !Node.isText(entry[0])) {
						Transforms.splitNodes(editor, {
							at: point,
							match,
							voids,
							always: !isAtBlockEdge(point)
						});
						return;
					}
					Transforms.splitNodes(editor, {
						at: point,
						match: Node.isText,
						voids,
						always: !isAtBlockEdge(point)
					});
					var key = edge === "start" ? backward ? "focus" : "anchor" : backward ? "anchor" : "focus";
					var minDepth = Math.min(commonPath.length + 1, entry[1].length);
					var hasContent = function hasContent(node) {
						return !Node.isText(node) || node.text !== "";
					};
					for (var depth = point.path.length - 1; depth >= minDepth; depth--) {
						var current = rangeRef.current[key];
						var path = current.path.slice(0, depth);
						var node = Node.get(editor, path);
						if (!Node.isElement(node) || !editor.isInline(node)) continue;
						var position = current.path[depth] + (edge === "end" ? 1 : 0);
						var before = node.children.slice(0, position).some(hasContent);
						var after = node.children.slice(position).some(hasContent);
						if (before && after) editor.apply({
							type: "split_node",
							path,
							position,
							properties: editor.getSplitProperties(node, path)
						});
						else if (edge === "start" ? before : after) {
							var outside = edge === "start" ? Editor.after(editor, path, { voids }) : Editor.before(editor, path, { voids });
							if (outside) rangeRef.current = _objectSpread(_objectSpread({}, rangeRef.current), {}, _defineProperty({}, key, outside));
						}
					}
				};
				splitAt(end, "end");
				splitAt(start, "start");
				at = rangeRef.unref();
				if (options.at == null) Transforms.select(editor, at);
			}
			var roots = Array.from(Editor.nodes(editor, {
				at,
				match: editor.isInline(element) ? function(n) {
					return Node.isElement(n) && Editor.isBlock(editor, n);
				} : function(n) {
					return Node.isEditor(n);
				},
				mode: "lowest",
				voids
			}));
			var _loop = function _loop() {
				var rootPath = _slicedToArray(_roots[_i], 2)[1];
				var a = Location.isRange(at) ? Range.intersection(at, Editor.range(editor, rootPath)) : at;
				if (!a) return 0;
				var matches = Array.from(Editor.nodes(editor, {
					at: a,
					match,
					mode,
					voids
				}));
				if (matches.length > 0) {
					var first = matches[0];
					var last = matches[matches.length - 1];
					var firstPath = _slicedToArray(first, 2)[1];
					var lastPath = _slicedToArray(last, 2)[1];
					if (firstPath.length === 0 && lastPath.length === 0) return 0;
					var _commonPath = Path.equals(firstPath, lastPath) ? Path.parent(firstPath) : Path.common(firstPath, lastPath);
					var range = Editor.range(editor, firstPath, lastPath);
					var commonNode = _slicedToArray(Editor.node(editor, _commonPath), 1)[0];
					var depth = _commonPath.length + 1;
					var wrapperPath = Path.next(lastPath.slice(0, depth));
					var wrapper = _objectSpread(_objectSpread({}, element), {}, { children: [] });
					Transforms.insertNodes(editor, wrapper, {
						at: wrapperPath,
						voids
					});
					Transforms.moveNodes(editor, {
						at: range,
						match: function match(n) {
							return !Node.isText(commonNode) && commonNode.children.includes(n);
						},
						to: wrapperPath.concat(0),
						voids
					});
				}
			}, _ret;
			for (var _i = 0, _roots = roots; _i < _roots.length; _i++) {
				_ret = _loop();
				if (_ret === 0) continue;
			}
		});
	};
	/**
	* Create a new Slate `Editor` object.
	*/
	var createEditor = function createEditor() {
		var editor = {
			children: [],
			operations: [],
			selection: null,
			marks: null,
			isElementReadOnly: function isElementReadOnly() {
				return false;
			},
			isIsolated: function isIsolated() {
				return false;
			},
			inlineEdgeAffinity: function inlineEdgeAffinity() {
				return null;
			},
			leafEdgeAffinity: function leafEdgeAffinity() {
				return null;
			},
			isInline: function isInline() {
				return false;
			},
			isSelectable: function isSelectable() {
				return true;
			},
			isVoid: function isVoid() {
				return false;
			},
			markableVoid: function markableVoid() {
				return false;
			},
			onChange: function onChange() {},
			apply: function apply$1() {
				for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) args[_key] = arguments[_key];
				return apply.apply(void 0, [editor].concat(args));
			},
			addMark: function addMark$1() {
				for (var _len2 = arguments.length, args = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) args[_key2] = arguments[_key2];
				return addMark.apply(void 0, [editor].concat(args));
			},
			deleteBackward: function deleteBackward$1() {
				for (var _len3 = arguments.length, args = new Array(_len3), _key3 = 0; _key3 < _len3; _key3++) args[_key3] = arguments[_key3];
				return deleteBackward.apply(void 0, [editor].concat(args));
			},
			deleteForward: function deleteForward$1() {
				for (var _len4 = arguments.length, args = new Array(_len4), _key4 = 0; _key4 < _len4; _key4++) args[_key4] = arguments[_key4];
				return deleteForward.apply(void 0, [editor].concat(args));
			},
			deleteFragment: function deleteFragment$1() {
				for (var _len5 = arguments.length, args = new Array(_len5), _key5 = 0; _key5 < _len5; _key5++) args[_key5] = arguments[_key5];
				return deleteFragment.apply(void 0, [editor].concat(args));
			},
			getFragment: function getFragment$1() {
				for (var _len6 = arguments.length, args = new Array(_len6), _key6 = 0; _key6 < _len6; _key6++) args[_key6] = arguments[_key6];
				return getFragment.apply(void 0, [editor].concat(args));
			},
			insertBreak: function insertBreak$1() {
				for (var _len7 = arguments.length, args = new Array(_len7), _key7 = 0; _key7 < _len7; _key7++) args[_key7] = arguments[_key7];
				return insertBreak.apply(void 0, [editor].concat(args));
			},
			insertSoftBreak: function insertSoftBreak$1() {
				for (var _len8 = arguments.length, args = new Array(_len8), _key8 = 0; _key8 < _len8; _key8++) args[_key8] = arguments[_key8];
				return insertSoftBreak.apply(void 0, [editor].concat(args));
			},
			insertFragment: function insertFragment$1() {
				for (var _len9 = arguments.length, args = new Array(_len9), _key9 = 0; _key9 < _len9; _key9++) args[_key9] = arguments[_key9];
				return insertFragment.apply(void 0, [editor].concat(args));
			},
			insertNode: function insertNode$1() {
				for (var _len0 = arguments.length, args = new Array(_len0), _key0 = 0; _key0 < _len0; _key0++) args[_key0] = arguments[_key0];
				return insertNode.apply(void 0, [editor].concat(args));
			},
			insertText: function insertText$1() {
				for (var _len1 = arguments.length, args = new Array(_len1), _key1 = 0; _key1 < _len1; _key1++) args[_key1] = arguments[_key1];
				return insertText.apply(void 0, [editor].concat(args));
			},
			normalizeNode: function normalizeNode$1() {
				for (var _len10 = arguments.length, args = new Array(_len10), _key10 = 0; _key10 < _len10; _key10++) args[_key10] = arguments[_key10];
				return normalizeNode.apply(void 0, [editor].concat(args));
			},
			removeMark: function removeMark$1() {
				for (var _len11 = arguments.length, args = new Array(_len11), _key11 = 0; _key11 < _len11; _key11++) args[_key11] = arguments[_key11];
				return removeMark.apply(void 0, [editor].concat(args));
			},
			getDirtyPaths: function getDirtyPaths$1() {
				for (var _len12 = arguments.length, args = new Array(_len12), _key12 = 0; _key12 < _len12; _key12++) args[_key12] = arguments[_key12];
				return getDirtyPaths.apply(void 0, [editor].concat(args));
			},
			getSplitProperties: function getSplitProperties$1() {
				for (var _len13 = arguments.length, args = new Array(_len13), _key13 = 0; _key13 < _len13; _key13++) args[_key13] = arguments[_key13];
				return getSplitProperties.apply(void 0, [editor].concat(args));
			},
			shouldNormalize: function shouldNormalize$1() {
				for (var _len14 = arguments.length, args = new Array(_len14), _key14 = 0; _key14 < _len14; _key14++) args[_key14] = arguments[_key14];
				return shouldNormalize.apply(void 0, [editor].concat(args));
			},
			above: function above$1() {
				for (var _len15 = arguments.length, args = new Array(_len15), _key15 = 0; _key15 < _len15; _key15++) args[_key15] = arguments[_key15];
				return above.apply(void 0, [editor].concat(args));
			},
			after: function after$1() {
				for (var _len16 = arguments.length, args = new Array(_len16), _key16 = 0; _key16 < _len16; _key16++) args[_key16] = arguments[_key16];
				return after.apply(void 0, [editor].concat(args));
			},
			before: function before$1() {
				for (var _len17 = arguments.length, args = new Array(_len17), _key17 = 0; _key17 < _len17; _key17++) args[_key17] = arguments[_key17];
				return before.apply(void 0, [editor].concat(args));
			},
			collapse: function collapse$1() {
				for (var _len18 = arguments.length, args = new Array(_len18), _key18 = 0; _key18 < _len18; _key18++) args[_key18] = arguments[_key18];
				return collapse.apply(void 0, [editor].concat(args));
			},
			"delete": function _delete() {
				for (var _len19 = arguments.length, args = new Array(_len19), _key19 = 0; _key19 < _len19; _key19++) args[_key19] = arguments[_key19];
				return deleteText.apply(void 0, [editor].concat(args));
			},
			deselect: function deselect$1() {
				for (var _len20 = arguments.length, args = new Array(_len20), _key20 = 0; _key20 < _len20; _key20++) args[_key20] = arguments[_key20];
				return deselect.apply(void 0, [editor].concat(args));
			},
			edges: function edges() {
				for (var _len21 = arguments.length, args = new Array(_len21), _key21 = 0; _key21 < _len21; _key21++) args[_key21] = arguments[_key21];
				return edges$1.apply(void 0, [editor].concat(args));
			},
			elementReadOnly: function elementReadOnly$1() {
				for (var _len22 = arguments.length, args = new Array(_len22), _key22 = 0; _key22 < _len22; _key22++) args[_key22] = arguments[_key22];
				return elementReadOnly.apply(void 0, [editor].concat(args));
			},
			end: function end$1() {
				for (var _len23 = arguments.length, args = new Array(_len23), _key23 = 0; _key23 < _len23; _key23++) args[_key23] = arguments[_key23];
				return end.apply(void 0, [editor].concat(args));
			},
			first: function first$1() {
				for (var _len24 = arguments.length, args = new Array(_len24), _key24 = 0; _key24 < _len24; _key24++) args[_key24] = arguments[_key24];
				return first.apply(void 0, [editor].concat(args));
			},
			fragment: function fragment$1() {
				for (var _len25 = arguments.length, args = new Array(_len25), _key25 = 0; _key25 < _len25; _key25++) args[_key25] = arguments[_key25];
				return fragment.apply(void 0, [editor].concat(args));
			},
			getMarks: function getMarks() {
				for (var _len26 = arguments.length, args = new Array(_len26), _key26 = 0; _key26 < _len26; _key26++) args[_key26] = arguments[_key26];
				return marks.apply(void 0, [editor].concat(args));
			},
			hasBlocks: function hasBlocks$1() {
				for (var _len27 = arguments.length, args = new Array(_len27), _key27 = 0; _key27 < _len27; _key27++) args[_key27] = arguments[_key27];
				return hasBlocks.apply(void 0, [editor].concat(args));
			},
			hasInlines: function hasInlines$1() {
				for (var _len28 = arguments.length, args = new Array(_len28), _key28 = 0; _key28 < _len28; _key28++) args[_key28] = arguments[_key28];
				return hasInlines.apply(void 0, [editor].concat(args));
			},
			hasPath: function hasPath$1() {
				for (var _len29 = arguments.length, args = new Array(_len29), _key29 = 0; _key29 < _len29; _key29++) args[_key29] = arguments[_key29];
				return hasPath.apply(void 0, [editor].concat(args));
			},
			hasRange: function hasRange$1() {
				for (var _len30 = arguments.length, args = new Array(_len30), _key30 = 0; _key30 < _len30; _key30++) args[_key30] = arguments[_key30];
				return hasRange.apply(void 0, [editor].concat(args));
			},
			hasTexts: function hasTexts$1() {
				for (var _len31 = arguments.length, args = new Array(_len31), _key31 = 0; _key31 < _len31; _key31++) args[_key31] = arguments[_key31];
				return hasTexts.apply(void 0, [editor].concat(args));
			},
			insertNodes: function insertNodes$1() {
				for (var _len32 = arguments.length, args = new Array(_len32), _key32 = 0; _key32 < _len32; _key32++) args[_key32] = arguments[_key32];
				return insertNodes.apply(void 0, [editor].concat(args));
			},
			insertionPoint: function insertionPoint$1() {
				for (var _len33 = arguments.length, args = new Array(_len33), _key33 = 0; _key33 < _len33; _key33++) args[_key33] = arguments[_key33];
				return insertionPoint.apply(void 0, [editor].concat(args));
			},
			isBlock: function isBlock$1() {
				for (var _len34 = arguments.length, args = new Array(_len34), _key34 = 0; _key34 < _len34; _key34++) args[_key34] = arguments[_key34];
				return isBlock.apply(void 0, [editor].concat(args));
			},
			isEdge: function isEdge$1() {
				for (var _len35 = arguments.length, args = new Array(_len35), _key35 = 0; _key35 < _len35; _key35++) args[_key35] = arguments[_key35];
				return isEdge.apply(void 0, [editor].concat(args));
			},
			isEmpty: function isEmpty$1() {
				for (var _len36 = arguments.length, args = new Array(_len36), _key36 = 0; _key36 < _len36; _key36++) args[_key36] = arguments[_key36];
				return isEmpty.apply(void 0, [editor].concat(args));
			},
			isEnd: function isEnd$1() {
				for (var _len37 = arguments.length, args = new Array(_len37), _key37 = 0; _key37 < _len37; _key37++) args[_key37] = arguments[_key37];
				return isEnd.apply(void 0, [editor].concat(args));
			},
			isNormalizing: function isNormalizing$1() {
				for (var _len38 = arguments.length, args = new Array(_len38), _key38 = 0; _key38 < _len38; _key38++) args[_key38] = arguments[_key38];
				return isNormalizing.apply(void 0, [editor].concat(args));
			},
			isStart: function isStart$1() {
				for (var _len39 = arguments.length, args = new Array(_len39), _key39 = 0; _key39 < _len39; _key39++) args[_key39] = arguments[_key39];
				return isStart.apply(void 0, [editor].concat(args));
			},
			last: function last$1() {
				for (var _len40 = arguments.length, args = new Array(_len40), _key40 = 0; _key40 < _len40; _key40++) args[_key40] = arguments[_key40];
				return last.apply(void 0, [editor].concat(args));
			},
			leaf: function leaf$1() {
				for (var _len41 = arguments.length, args = new Array(_len41), _key41 = 0; _key41 < _len41; _key41++) args[_key41] = arguments[_key41];
				return leaf.apply(void 0, [editor].concat(args));
			},
			levels: function levels$1() {
				for (var _len42 = arguments.length, args = new Array(_len42), _key42 = 0; _key42 < _len42; _key42++) args[_key42] = arguments[_key42];
				return levels.apply(void 0, [editor].concat(args));
			},
			liftNodes: function liftNodes$1() {
				for (var _len43 = arguments.length, args = new Array(_len43), _key43 = 0; _key43 < _len43; _key43++) args[_key43] = arguments[_key43];
				return liftNodes.apply(void 0, [editor].concat(args));
			},
			mergeNodes: function mergeNodes$1() {
				for (var _len44 = arguments.length, args = new Array(_len44), _key44 = 0; _key44 < _len44; _key44++) args[_key44] = arguments[_key44];
				return mergeNodes.apply(void 0, [editor].concat(args));
			},
			move: function move$1() {
				for (var _len45 = arguments.length, args = new Array(_len45), _key45 = 0; _key45 < _len45; _key45++) args[_key45] = arguments[_key45];
				return move.apply(void 0, [editor].concat(args));
			},
			moveNodes: function moveNodes$1() {
				for (var _len46 = arguments.length, args = new Array(_len46), _key46 = 0; _key46 < _len46; _key46++) args[_key46] = arguments[_key46];
				return moveNodes.apply(void 0, [editor].concat(args));
			},
			next: function next$1() {
				for (var _len47 = arguments.length, args = new Array(_len47), _key47 = 0; _key47 < _len47; _key47++) args[_key47] = arguments[_key47];
				return next.apply(void 0, [editor].concat(args));
			},
			node: function node$1() {
				for (var _len48 = arguments.length, args = new Array(_len48), _key48 = 0; _key48 < _len48; _key48++) args[_key48] = arguments[_key48];
				return node.apply(void 0, [editor].concat(args));
			},
			nodes: function nodes$1() {
				for (var _len49 = arguments.length, args = new Array(_len49), _key49 = 0; _key49 < _len49; _key49++) args[_key49] = arguments[_key49];
				return nodes.apply(void 0, [editor].concat(args));
			},
			normalize: function normalize$1() {
				for (var _len50 = arguments.length, args = new Array(_len50), _key50 = 0; _key50 < _len50; _key50++) args[_key50] = arguments[_key50];
				return normalize.apply(void 0, [editor].concat(args));
			},
			parent: function parent$1() {
				for (var _len51 = arguments.length, args = new Array(_len51), _key51 = 0; _key51 < _len51; _key51++) args[_key51] = arguments[_key51];
				return parent.apply(void 0, [editor].concat(args));
			},
			path: function path$1() {
				for (var _len52 = arguments.length, args = new Array(_len52), _key52 = 0; _key52 < _len52; _key52++) args[_key52] = arguments[_key52];
				return path.apply(void 0, [editor].concat(args));
			},
			pathRef: function pathRef$1() {
				for (var _len53 = arguments.length, args = new Array(_len53), _key53 = 0; _key53 < _len53; _key53++) args[_key53] = arguments[_key53];
				return pathRef.apply(void 0, [editor].concat(args));
			},
			pathRefs: function pathRefs$1() {
				for (var _len54 = arguments.length, args = new Array(_len54), _key54 = 0; _key54 < _len54; _key54++) args[_key54] = arguments[_key54];
				return pathRefs.apply(void 0, [editor].concat(args));
			},
			point: function point$1() {
				for (var _len55 = arguments.length, args = new Array(_len55), _key55 = 0; _key55 < _len55; _key55++) args[_key55] = arguments[_key55];
				return point.apply(void 0, [editor].concat(args));
			},
			pointRef: function pointRef$1() {
				for (var _len56 = arguments.length, args = new Array(_len56), _key56 = 0; _key56 < _len56; _key56++) args[_key56] = arguments[_key56];
				return pointRef.apply(void 0, [editor].concat(args));
			},
			pointRefs: function pointRefs$1() {
				for (var _len57 = arguments.length, args = new Array(_len57), _key57 = 0; _key57 < _len57; _key57++) args[_key57] = arguments[_key57];
				return pointRefs.apply(void 0, [editor].concat(args));
			},
			positions: function positions$1() {
				for (var _len58 = arguments.length, args = new Array(_len58), _key58 = 0; _key58 < _len58; _key58++) args[_key58] = arguments[_key58];
				return positions.apply(void 0, [editor].concat(args));
			},
			previous: function previous$1() {
				for (var _len59 = arguments.length, args = new Array(_len59), _key59 = 0; _key59 < _len59; _key59++) args[_key59] = arguments[_key59];
				return previous.apply(void 0, [editor].concat(args));
			},
			range: function range$1() {
				for (var _len60 = arguments.length, args = new Array(_len60), _key60 = 0; _key60 < _len60; _key60++) args[_key60] = arguments[_key60];
				return range.apply(void 0, [editor].concat(args));
			},
			rangeRef: function rangeRef$1() {
				for (var _len61 = arguments.length, args = new Array(_len61), _key61 = 0; _key61 < _len61; _key61++) args[_key61] = arguments[_key61];
				return rangeRef.apply(void 0, [editor].concat(args));
			},
			rangeRefs: function rangeRefs$1() {
				for (var _len62 = arguments.length, args = new Array(_len62), _key62 = 0; _key62 < _len62; _key62++) args[_key62] = arguments[_key62];
				return rangeRefs.apply(void 0, [editor].concat(args));
			},
			removeNodes: function removeNodes$1() {
				for (var _len63 = arguments.length, args = new Array(_len63), _key63 = 0; _key63 < _len63; _key63++) args[_key63] = arguments[_key63];
				return removeNodes.apply(void 0, [editor].concat(args));
			},
			select: function select$1() {
				for (var _len64 = arguments.length, args = new Array(_len64), _key64 = 0; _key64 < _len64; _key64++) args[_key64] = arguments[_key64];
				return select.apply(void 0, [editor].concat(args));
			},
			setChildren: function setChildren$1() {
				for (var _len65 = arguments.length, args = new Array(_len65), _key65 = 0; _key65 < _len65; _key65++) args[_key65] = arguments[_key65];
				return setChildren.apply(void 0, [editor].concat(args));
			},
			setNodes: function setNodes$1() {
				for (var _len66 = arguments.length, args = new Array(_len66), _key66 = 0; _key66 < _len66; _key66++) args[_key66] = arguments[_key66];
				return setNodes.apply(void 0, [editor].concat(args));
			},
			setNormalizing: function setNormalizing$1() {
				for (var _len67 = arguments.length, args = new Array(_len67), _key67 = 0; _key67 < _len67; _key67++) args[_key67] = arguments[_key67];
				return setNormalizing.apply(void 0, [editor].concat(args));
			},
			setPoint: function setPoint$1() {
				for (var _len68 = arguments.length, args = new Array(_len68), _key68 = 0; _key68 < _len68; _key68++) args[_key68] = arguments[_key68];
				return setPoint.apply(void 0, [editor].concat(args));
			},
			setSelection: function setSelection$1() {
				for (var _len69 = arguments.length, args = new Array(_len69), _key69 = 0; _key69 < _len69; _key69++) args[_key69] = arguments[_key69];
				return setSelection.apply(void 0, [editor].concat(args));
			},
			splitNodes: function splitNodes$1() {
				for (var _len70 = arguments.length, args = new Array(_len70), _key70 = 0; _key70 < _len70; _key70++) args[_key70] = arguments[_key70];
				return splitNodes.apply(void 0, [editor].concat(args));
			},
			start: function start$1() {
				for (var _len71 = arguments.length, args = new Array(_len71), _key71 = 0; _key71 < _len71; _key71++) args[_key71] = arguments[_key71];
				return start.apply(void 0, [editor].concat(args));
			},
			string: function string$1() {
				for (var _len72 = arguments.length, args = new Array(_len72), _key72 = 0; _key72 < _len72; _key72++) args[_key72] = arguments[_key72];
				return string.apply(void 0, [editor].concat(args));
			},
			unhangRange: function unhangRange$1() {
				for (var _len73 = arguments.length, args = new Array(_len73), _key73 = 0; _key73 < _len73; _key73++) args[_key73] = arguments[_key73];
				return unhangRange.apply(void 0, [editor].concat(args));
			},
			unsetNodes: function unsetNodes$1() {
				for (var _len74 = arguments.length, args = new Array(_len74), _key74 = 0; _key74 < _len74; _key74++) args[_key74] = arguments[_key74];
				return unsetNodes.apply(void 0, [editor].concat(args));
			},
			unwrapNodes: function unwrapNodes$1() {
				for (var _len75 = arguments.length, args = new Array(_len75), _key75 = 0; _key75 < _len75; _key75++) args[_key75] = arguments[_key75];
				return unwrapNodes.apply(void 0, [editor].concat(args));
			},
			"void": function _void() {
				for (var _len76 = arguments.length, args = new Array(_len76), _key76 = 0; _key76 < _len76; _key76++) args[_key76] = arguments[_key76];
				return getVoid.apply(void 0, [editor].concat(args));
			},
			word: function word$1() {
				for (var _len77 = arguments.length, args = new Array(_len77), _key77 = 0; _key77 < _len77; _key77++) args[_key77] = arguments[_key77];
				return word.apply(void 0, [editor].concat(args));
			},
			withoutNormalizing: function withoutNormalizing$1() {
				for (var _len78 = arguments.length, args = new Array(_len78), _key78 = 0; _key78 < _len78; _key78++) args[_key78] = arguments[_key78];
				return withoutNormalizing.apply(void 0, [editor].concat(args));
			},
			wrapNodes: function wrapNodes$1() {
				for (var _len79 = arguments.length, args = new Array(_len79), _key79 = 0; _key79 < _len79; _key79++) args[_key79] = arguments[_key79];
				return wrapNodes.apply(void 0, [editor].concat(args));
			},
			shouldMergeNodesRemovePrevNode: function shouldMergeNodesRemovePrevNode$1() {
				for (var _len80 = arguments.length, args = new Array(_len80), _key80 = 0; _key80 < _len80; _key80++) args[_key80] = arguments[_key80];
				return shouldMergeNodesRemovePrevNode.apply(void 0, [editor].concat(args));
			}
		};
		return editor;
	};
	exports.Editor = Editor;
	exports.Element = Element;
	exports.Location = Location;
	exports.Node = Node;
	exports.Operation = Operation;
	exports.Path = Path;
	exports.PathRef = PathRef;
	exports.Point = Point;
	exports.PointRef = PointRef;
	exports.Range = Range;
	exports.RangeRef = RangeRef;
	exports.Scrubber = Scrubber;
	exports.Span = Span;
	exports.Text = Text;
	exports.Transforms = Transforms;
	exports.above = above;
	exports.addMark = addMark;
	exports.after = after;
	exports.apply = apply;
	exports.before = before;
	exports.collapse = collapse;
	exports.createEditor = createEditor;
	exports.deleteBackward = deleteBackward;
	exports.deleteForward = deleteForward;
	exports.deleteFragment = deleteFragment;
	exports.deleteText = deleteText;
	exports.deselect = deselect;
	exports.edges = edges$1;
	exports.elementReadOnly = elementReadOnly;
	exports.end = end;
	exports.first = first;
	exports.fragment = fragment;
	exports.getDirtyPaths = getDirtyPaths;
	exports.getFragment = getFragment;
	exports.getSplitProperties = getSplitProperties;
	exports.getVoid = getVoid;
	exports.hasBlocks = hasBlocks;
	exports.hasInlines = hasInlines;
	exports.hasPath = hasPath;
	exports.hasRange = hasRange;
	exports.hasTexts = hasTexts;
	exports.insertBreak = insertBreak;
	exports.insertFragment = insertFragment;
	exports.insertNode = insertNode;
	exports.insertNodes = insertNodes;
	exports.insertSoftBreak = insertSoftBreak;
	exports.insertText = insertText;
	exports.insertionPoint = insertionPoint;
	exports.isBlock = isBlock;
	exports.isEdge = isEdge;
	exports.isEditor = isEditor;
	exports.isEmpty = isEmpty;
	exports.isEnd = isEnd;
	exports.isNormalizing = isNormalizing;
	exports.isObject = isObject;
	exports.isStart = isStart;
	exports.last = last;
	exports.leaf = leaf;
	exports.levels = levels;
	exports.liftNodes = liftNodes;
	exports.marks = marks;
	exports.mergeNodes = mergeNodes;
	exports.move = move;
	exports.moveNodes = moveNodes;
	exports.next = next;
	exports.node = node;
	exports.nodes = nodes;
	exports.normalize = normalize;
	exports.normalizeNode = normalizeNode;
	exports.parent = parent;
	exports.path = path;
	exports.pathRef = pathRef;
	exports.pathRefs = pathRefs;
	exports.point = point;
	exports.pointRef = pointRef;
	exports.pointRefs = pointRefs;
	exports.positions = positions;
	exports.previous = previous;
	exports.range = range;
	exports.rangeRef = rangeRef;
	exports.rangeRefs = rangeRefs;
	exports.removeMark = removeMark;
	exports.removeNodes = removeNodes;
	exports.select = select;
	exports.setChildren = setChildren;
	exports.setNodes = setNodes;
	exports.setNormalizing = setNormalizing;
	exports.setPoint = setPoint;
	exports.setSelection = setSelection;
	exports.shouldMergeNodesRemovePrevNode = shouldMergeNodesRemovePrevNode;
	exports.shouldNormalize = shouldNormalize;
	exports.splitNodes = splitNodes;
	exports.start = start;
	exports.string = string;
	exports.unhangRange = unhangRange;
	exports.unsetNodes = unsetNodes;
	exports.unwrapNodes = unwrapNodes;
	exports.withoutNormalizing = withoutNormalizing;
	exports.word = word;
	exports.wrapNodes = wrapNodes;
}));
typeof navigator !== "undefined" && navigator.userAgent.includes("Mac OS X");
const findHtmlParentElement = (el, nodeName) => {
	if (!el || el.nodeName === nodeName) return el;
	return findHtmlParentElement(el.parentElement, nodeName);
};
/**
* RegExps. A URL must match #1 and then at least one of #2/#3. Use two levels
* of REs to avoid REDOS.
*/
const protocolAndDomainRE = /^(?:\w+:)?\/\/(\S+)$/;
const emailLintRE = /mailto:([^?\\]+)/;
const localhostDomainRE = /^localhost[\d:?]*(?:[^\d:?]\S*)?$/;
const nonLocalhostDomainRE = /^[^\s.]+\.\S{2,}$/;
/** Loosely validate a URL `string`. */
const isUrl = (string) => {
	if (typeof string !== "string") return false;
	const generalMatch = protocolAndDomainRE.exec(string);
	const emailLinkMatch = emailLintRE.exec(string);
	const match = generalMatch || emailLinkMatch;
	if (!match) return false;
	const everythingAfterProtocol = match[1];
	if (!everythingAfterProtocol) return false;
	try {
		new URL(string);
	} catch {
		return false;
	}
	return localhostDomainRE.test(everythingAfterProtocol) || nonLocalhostDomainRE.test(everythingAfterProtocol);
};
const sanitizeUrl = (url, { allowedSchemes, permitInvalid = false }) => {
	if (!url) return null;
	if (url.startsWith("/") || url.startsWith("#")) return url;
	let parsedUrl = null;
	try {
		parsedUrl = new URL(url);
	} catch {
		return permitInvalid ? url : null;
	}
	if (allowedSchemes && !allowedSchemes.includes(parsedUrl.protocol.slice(0, -1))) return null;
	return parsedUrl.href;
};
/** @returns Whether the provided parameter is undefined. */
const isUndefined$1 = (obj) => obj === void 0;
const isNull = (obj) => obj === null;
/** @returns Whether the provided parameter is undefined or null. */
const isUndefinedOrNull = (obj) => isUndefined$1(obj) || isNull(obj);
/** @returns Whether the provided parameter is defined. */
const isDefined = (arg) => !isUndefinedOrNull(arg);
function bindFirst(fn, firstArg) {
	return (...args) => fn(firstArg, ...args);
}
var require_lib = /* @__PURE__ */ __commonJSMin(((exports) => {
	Object.defineProperty(exports, "__esModule", { value: true });
	/**
	* Constants.
	*/
	var IS_MAC = typeof window != "undefined" && /Mac|iPod|iPhone|iPad/.test(window.navigator.platform);
	var MODIFIERS = {
		alt: "altKey",
		control: "ctrlKey",
		meta: "metaKey",
		shift: "shiftKey"
	};
	var ALIASES = {
		add: "+",
		break: "pause",
		cmd: "meta",
		command: "meta",
		ctl: "control",
		ctrl: "control",
		del: "delete",
		down: "arrowdown",
		esc: "escape",
		ins: "insert",
		left: "arrowleft",
		mod: IS_MAC ? "meta" : "control",
		opt: "alt",
		option: "alt",
		return: "enter",
		right: "arrowright",
		space: " ",
		spacebar: " ",
		up: "arrowup",
		win: "meta",
		windows: "meta"
	};
	var CODES = {
		backspace: 8,
		tab: 9,
		enter: 13,
		shift: 16,
		control: 17,
		alt: 18,
		pause: 19,
		capslock: 20,
		escape: 27,
		" ": 32,
		pageup: 33,
		pagedown: 34,
		end: 35,
		home: 36,
		arrowleft: 37,
		arrowup: 38,
		arrowright: 39,
		arrowdown: 40,
		insert: 45,
		delete: 46,
		meta: 91,
		numlock: 144,
		scrolllock: 145,
		";": 186,
		"=": 187,
		",": 188,
		"-": 189,
		".": 190,
		"/": 191,
		"`": 192,
		"[": 219,
		"\\": 220,
		"]": 221,
		"'": 222
	};
	for (var f = 1; f < 20; f++) CODES["f" + f] = 111 + f;
	/**
	* Is hotkey?
	*/
	function isHotkey(hotkey, options, event) {
		if (options && !("byKey" in options)) {
			event = options;
			options = null;
		}
		if (!Array.isArray(hotkey)) hotkey = [hotkey];
		var array = hotkey.map(function(string) {
			return parseHotkey(string, options);
		});
		var check = function check(e) {
			return array.some(function(object) {
				return compareHotkey(object, e);
			});
		};
		return event == null ? check : check(event);
	}
	function isCodeHotkey(hotkey, event) {
		return isHotkey(hotkey, event);
	}
	function isKeyHotkey(hotkey, event) {
		return isHotkey(hotkey, { byKey: true }, event);
	}
	/**
	* Parse.
	*/
	function parseHotkey(hotkey, options) {
		var byKey = options && options.byKey;
		var ret = {};
		hotkey = hotkey.replace("++", "+add");
		var values = hotkey.split("+");
		var length = values.length;
		for (var k in MODIFIERS) ret[MODIFIERS[k]] = false;
		var _iteratorNormalCompletion = true;
		var _didIteratorError = false;
		var _iteratorError = void 0;
		try {
			for (var _iterator = values[Symbol.iterator](), _step; !(_iteratorNormalCompletion = (_step = _iterator.next()).done); _iteratorNormalCompletion = true) {
				var value = _step.value;
				var optional = value.endsWith("?") && value.length > 1;
				if (optional) value = value.slice(0, -1);
				var name = toKeyName(value);
				var modifier = MODIFIERS[name];
				if (value.length > 1 && !modifier && !ALIASES[value] && !CODES[name]) throw new TypeError("Unknown modifier: \"" + value + "\"");
				if (length === 1 || !modifier) {
					if (byKey) ret.key = name;
					else ret.which = toKeyCode(value);
				}
				if (modifier) ret[modifier] = optional ? null : true;
			}
		} catch (err) {
			_didIteratorError = true;
			_iteratorError = err;
		} finally {
			try {
				if (!_iteratorNormalCompletion && _iterator.return) _iterator.return();
			} finally {
				if (_didIteratorError) throw _iteratorError;
			}
		}
		return ret;
	}
	/**
	* Compare.
	*/
	function compareHotkey(object, event) {
		for (var key in object) {
			var expected = object[key];
			var actual = void 0;
			if (expected == null) continue;
			if (key === "key" && event.key != null) actual = event.key.toLowerCase();
			else if (key === "which") actual = expected === 91 && event.which === 93 ? 91 : event.which;
			else actual = event[key];
			if (actual == null && expected === false) continue;
			if (actual !== expected) return false;
		}
		return true;
	}
	/**
	* Utils.
	*/
	function toKeyCode(name) {
		name = toKeyName(name);
		return CODES[name] || name.toUpperCase().charCodeAt(0);
	}
	function toKeyName(name) {
		name = name.toLowerCase();
		name = ALIASES[name] || name;
		return name;
	}
	/**
	* Export.
	*/
	exports.default = isHotkey;
	exports.isHotkey = isHotkey;
	exports.isCodeHotkey = isCodeHotkey;
	exports.isKeyHotkey = isKeyHotkey;
	exports.parseHotkey = parseHotkey;
	exports.compareHotkey = compareHotkey;
	exports.toKeyCode = toKeyCode;
	exports.toKeyName = toKeyName;
}));
var require_dist$1 = /* @__PURE__ */ __commonJSMin(((exports) => {
	var slate = require_dist$2();
	var isHotkey = require_lib();
	function unwrapExports(x) {
		return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
	}
	function createCommonjsModule(fn, module) {
		return module = { exports: {} }, fn(module, module.exports), module.exports;
	}
	var arrayLikeToArray = createCommonjsModule(function(module) {
		function _arrayLikeToArray(r, a) {
			(null == a || a > r.length) && (a = r.length);
			for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
			return n;
		}
		module.exports = _arrayLikeToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(arrayLikeToArray);
	var arrayWithoutHoles = createCommonjsModule(function(module) {
		function _arrayWithoutHoles(r) {
			if (Array.isArray(r)) return arrayLikeToArray(r);
		}
		module.exports = _arrayWithoutHoles, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(arrayWithoutHoles);
	var iterableToArray = createCommonjsModule(function(module) {
		function _iterableToArray(r) {
			if ("undefined" != typeof Symbol && null != r[Symbol.iterator] || null != r["@@iterator"]) return Array.from(r);
		}
		module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(iterableToArray);
	var unsupportedIterableToArray = createCommonjsModule(function(module) {
		function _unsupportedIterableToArray(r, a) {
			if (r) {
				if ("string" == typeof r) return arrayLikeToArray(r, a);
				var t = {}.toString.call(r).slice(8, -1);
				return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? arrayLikeToArray(r, a) : void 0;
			}
		}
		module.exports = _unsupportedIterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(unsupportedIterableToArray);
	var nonIterableSpread = createCommonjsModule(function(module) {
		function _nonIterableSpread() {
			throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		module.exports = _nonIterableSpread, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(nonIterableSpread);
	var _toConsumableArray = unwrapExports(createCommonjsModule(function(module) {
		function _toConsumableArray(r) {
			return arrayWithoutHoles(r) || iterableToArray(r) || unsupportedIterableToArray(r) || nonIterableSpread();
		}
		module.exports = _toConsumableArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var arrayWithHoles = createCommonjsModule(function(module) {
		function _arrayWithHoles(r) {
			if (Array.isArray(r)) return r;
		}
		module.exports = _arrayWithHoles, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(arrayWithHoles);
	var iterableToArrayLimit = createCommonjsModule(function(module) {
		function _iterableToArrayLimit(r, l) {
			var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
			if (null != t) {
				var e, n, i, u, a = [], f = true, o = false;
				try {
					if (i = (t = t.call(r)).next, 0 === l) {
						if (Object(t) !== t) return;
						f = !1;
					} else for (; !(f = (e = i.call(t)).done) && (a.push(e.value), a.length !== l); f = !0);
				} catch (r) {
					o = true, n = r;
				} finally {
					try {
						if (!f && null != t["return"] && (u = t["return"](), Object(u) !== u)) return;
					} finally {
						if (o) throw n;
					}
				}
				return a;
			}
		}
		module.exports = _iterableToArrayLimit, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(iterableToArrayLimit);
	var nonIterableRest = createCommonjsModule(function(module) {
		function _nonIterableRest() {
			throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		module.exports = _nonIterableRest, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(nonIterableRest);
	var _slicedToArray = unwrapExports(createCommonjsModule(function(module) {
		function _slicedToArray(r, e) {
			return arrayWithHoles(r) || iterableToArrayLimit(r, e) || unsupportedIterableToArray(r, e) || nonIterableRest();
		}
		module.exports = _slicedToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var _typeof_1 = createCommonjsModule(function(module) {
		function _typeof(o) {
			"@babel/helpers - typeof";
			return module.exports = _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
				return typeof o;
			} : function(o) {
				return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
			}, module.exports.__esModule = true, module.exports["default"] = module.exports, _typeof(o);
		}
		module.exports = _typeof, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(_typeof_1);
	var toPrimitive_1 = createCommonjsModule(function(module) {
		var _typeof = _typeof_1["default"];
		function toPrimitive(t, r) {
			if ("object" != _typeof(t) || !t) return t;
			var e = t[Symbol.toPrimitive];
			if (void 0 !== e) {
				var i = e.call(t, r || "default");
				if ("object" != _typeof(i)) return i;
				throw new TypeError("@@toPrimitive must return a primitive value.");
			}
			return ("string" === r ? String : Number)(t);
		}
		module.exports = toPrimitive, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(toPrimitive_1);
	var toPropertyKey_1 = createCommonjsModule(function(module) {
		var _typeof = _typeof_1["default"];
		function toPropertyKey(t) {
			var i = toPrimitive_1(t, "string");
			return "symbol" == _typeof(i) ? i : i + "";
		}
		module.exports = toPropertyKey, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(toPropertyKey_1);
	var _defineProperty = unwrapExports(createCommonjsModule(function(module) {
		function _defineProperty(e, r, t) {
			return (r = toPropertyKey_1(r)) in e ? Object.defineProperty(e, r, {
				value: t,
				enumerable: true,
				configurable: true,
				writable: true
			}) : e[r] = t, e;
		}
		module.exports = _defineProperty, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	/**
	* Types.
	*/
	var DOMNode = globalThis.Node;
	globalThis.Element;
	var DOMText = globalThis.Text;
	globalThis.Range;
	globalThis.Selection;
	globalThis.StaticRange;
	/**
	* Returns the host window of a DOM node
	*/
	var getDefaultView = function getDefaultView(value) {
		return value && value.ownerDocument && value.ownerDocument.defaultView || null;
	};
	/**
	* Check if a DOM node is a comment node.
	*/
	var isDOMComment = function isDOMComment(value) {
		return isDOMNode(value) && value.nodeType === 8;
	};
	/**
	* Check if a DOM node is an element node.
	*/
	var isDOMElement = function isDOMElement(value) {
		return isDOMNode(value) && value.nodeType === 1;
	};
	/**
	* Check if a value is a DOM node.
	*/
	var isDOMNode = function isDOMNode(value) {
		var window = getDefaultView(value);
		return !!window && value instanceof window.Node;
	};
	/**
	* Check if a value is a DOM selection.
	*/
	var isDOMSelection = function isDOMSelection(value) {
		var window = value && value.anchorNode && getDefaultView(value.anchorNode);
		return !!window && value instanceof window.Selection;
	};
	/**
	* Normalize a DOM point so that it always refers to a text node.
	*/
	var normalizeDOMPoint = function normalizeDOMPoint(domPoint) {
		var _domPoint = _slicedToArray(domPoint, 2), node = _domPoint[0], offset = _domPoint[1];
		if (isDOMElement(node) && node.childNodes.length) {
			var isLast = offset === node.childNodes.length;
			var index = isLast ? offset - 1 : offset;
			var _getEditableChildAndI2 = _slicedToArray(getEditableChildAndIndex(node, index, isLast ? "backward" : "forward"), 2);
			node = _getEditableChildAndI2[0];
			index = _getEditableChildAndI2[1];
			isLast = index < offset;
			while (isDOMElement(node) && node.childNodes.length) {
				var i = isLast ? node.childNodes.length - 1 : 0;
				node = getEditableChild(node, i, isLast ? "backward" : "forward");
			}
			offset = isLast && node.textContent != null ? node.textContent.length : 0;
		}
		return [node, offset];
	};
	/**
	* Determines whether the active element is nested within a shadowRoot
	*/
	var hasShadowRoot = function hasShadowRoot(node) {
		var parent = node && node.parentNode;
		while (parent) {
			if (parent.toString() === "[object ShadowRoot]") return true;
			parent = parent.parentNode;
		}
		return false;
	};
	/**
	* Get the nearest editable child and index at `index` in a `parent`, preferring
	* `direction`.
	*/
	var getEditableChildAndIndex = function getEditableChildAndIndex(parent, index, direction) {
		if (typeof index !== "number") throw new Error("Expected index to be a number");
		var childNodes = parent.childNodes;
		var child = childNodes[index];
		var i = index;
		var triedForward = false;
		var triedBackward = false;
		while (isDOMComment(child) || isDOMElement(child) && child.childNodes.length === 0 || isDOMElement(child) && child.getAttribute("contenteditable") === "false") {
			if (triedForward && triedBackward) break;
			if (i >= childNodes.length) {
				triedForward = true;
				i = index - 1;
				direction = "backward";
				continue;
			}
			if (i < 0) {
				triedBackward = true;
				i = index + 1;
				direction = "forward";
				continue;
			}
			child = childNodes[i];
			index = i;
			i += direction === "forward" ? 1 : -1;
		}
		return [child, index];
	};
	/**
	* Get the nearest editable child at `index` in a `parent`, preferring
	* `direction`.
	*/
	var getEditableChild = function getEditableChild(parent, index, direction) {
		return _slicedToArray(getEditableChildAndIndex(parent, index, direction), 1)[0];
	};
	/**
	* Get the dom selection from Shadow Root if possible, otherwise from the document
	*/
	var getSelection = function getSelection(root) {
		if (root.getSelection != null) return root.getSelection();
		return document.getSelection();
	};
	/**
	* @returns `true` if `otherNode` is before `node` in the document; otherwise, `false`.
	*/
	var isBefore = function isBefore(node, otherNode) {
		return Boolean(node.compareDocumentPosition(otherNode) & DOMNode.DOCUMENT_POSITION_PRECEDING);
	};
	/**
	* @returns `true` if `otherNode` is after `node` in the document; otherwise, `false`.
	*/
	var isAfter = function isAfter(node, otherNode) {
		return Boolean(node.compareDocumentPosition(otherNode) & DOMNode.DOCUMENT_POSITION_FOLLOWING);
	};
	/**
	* Shadow DOM-aware version of Element.closest()
	* Traverses up the DOM tree, crossing shadow DOM boundaries
	*/
	var closestShadowAware = function closestShadowAware(element, selector) {
		if (!element) return null;
		var current = element;
		while (current) {
			if (current.matches && current.matches(selector)) return current;
			if (current.parentElement) current = current.parentElement;
			else if (current.parentNode && "host" in current.parentNode) current = current.parentNode.host;
			else return null;
		}
		return null;
	};
	/**
	* Shadow DOM-aware version of Node.contains()
	* Checks if a node contains another node, crossing shadow DOM boundaries
	*/
	var containsShadowAware = function containsShadowAware(parent, child) {
		if (!parent || !child) return false;
		if (parent.contains(child)) return true;
		var current = child;
		while (current) {
			if (current === parent) return true;
			if (current.parentNode) {
				if ("host" in current.parentNode) current = current.parentNode.host;
				else current = current.parentNode;
			} else return false;
		}
		return false;
	};
	var _navigator$userAgent$;
	var _navigator$userAgent$2;
	typeof navigator !== "undefined" && typeof window !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent) && window.MSStream;
	var IS_APPLE = typeof navigator !== "undefined" && /Mac OS X/.test(navigator.userAgent);
	var IS_ANDROID = typeof navigator !== "undefined" && /Android/.test(navigator.userAgent);
	var IS_FIREFOX = typeof navigator !== "undefined" && /^(?!.*Seamonkey)(?=.*Firefox).*/i.test(navigator.userAgent);
	typeof navigator !== "undefined" && /AppleWebKit(?!.*Chrome)/i.test(navigator.userAgent);
	var IS_EDGE_LEGACY = typeof navigator !== "undefined" && /Edge?\/(?:[0-6][0-9]|[0-7][0-8])(?:\.)/i.test(navigator.userAgent);
	var IS_CHROME = typeof navigator !== "undefined" && /Chrome/i.test(navigator.userAgent);
	var IS_CHROME_LEGACY = typeof navigator !== "undefined" && /Chrome?\/(?:[0-7][0-5]|[0-6][0-9])(?:\.)/i.test(navigator.userAgent);
	var IS_ANDROID_CHROME_LEGACY = IS_ANDROID && typeof navigator !== "undefined" && /Chrome?\/(?:[0-5]?\d)(?:\.)/i.test(navigator.userAgent);
	typeof navigator !== "undefined" && /^(?!.*Seamonkey)(?=.*Firefox\/(?:[0-7][0-9]|[0-8][0-6])(?:\.)).*/i.test(navigator.userAgent);
	typeof navigator !== "undefined" && /.*UCBrowser/.test(navigator.userAgent);
	typeof navigator !== "undefined" && /.*Wechat/.test(navigator.userAgent) && /.*MacWechat/.test(navigator.userAgent);
	typeof window !== "undefined" && typeof window.document !== "undefined" && window.document.createElement;
	typeof navigator !== "undefined" && /Safari/.test(navigator.userAgent) && /Version\/(\d+)/.test(navigator.userAgent) && (_navigator$userAgent$ = navigator.userAgent.match(/Version\/(\d+)/)) !== null && _navigator$userAgent$ !== void 0 && _navigator$userAgent$[1] && parseInt((_navigator$userAgent$2 = navigator.userAgent.match(/Version\/(\d+)/)) === null || _navigator$userAgent$2 === void 0 ? void 0 : _navigator$userAgent$2[1], 10);
	!IS_CHROME_LEGACY && !IS_ANDROID_CHROME_LEGACY && !IS_EDGE_LEGACY && typeof globalThis !== "undefined" && globalThis.InputEvent && globalThis.InputEvent.prototype.getTargetRanges;
	var _createClass = unwrapExports(createCommonjsModule(function(module) {
		function _defineProperties(e, r) {
			for (var t = 0; t < r.length; t++) {
				var o = r[t];
				o.enumerable = o.enumerable || false, o.configurable = true, "value" in o && (o.writable = true), Object.defineProperty(e, toPropertyKey_1(o.key), o);
			}
		}
		function _createClass(e, r, t) {
			return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: false }), e;
		}
		module.exports = _createClass, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var _classCallCheck = unwrapExports(createCommonjsModule(function(module) {
		function _classCallCheck(a, n) {
			if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function");
		}
		module.exports = _classCallCheck, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	/**
	* An auto-incrementing identifier for keys.
	*/
	var n = 0;
	/**
	* A class that keeps track of a key string. We use a full class here because we
	* want to be able to use them as keys in `WeakMap` objects.
	*/
	var Key = /*#__PURE__*/ _createClass(function Key() {
		_classCallCheck(this, Key);
		_defineProperty(this, "id", void 0);
		this.id = "".concat(n++);
	});
	/**
	* Two weak maps that allow us rebuild a path given a node. They are populated
	* at render time such that after a render occurs we can always backtrack.
	*/
	var IS_NODE_MAP_DIRTY = /* @__PURE__ */ new WeakMap();
	var NODE_TO_INDEX = /* @__PURE__ */ new WeakMap();
	var NODE_TO_PARENT = /* @__PURE__ */ new WeakMap();
	/**
	* Weak maps that allow us to go between Slate nodes and DOM nodes. These
	* are used to resolve DOM event-related logic into Slate actions.
	*/
	var EDITOR_TO_WINDOW = /* @__PURE__ */ new WeakMap();
	var EDITOR_TO_ELEMENT = /* @__PURE__ */ new WeakMap();
	var ELEMENT_TO_NODE = /* @__PURE__ */ new WeakMap();
	var NODE_TO_KEY = /* @__PURE__ */ new WeakMap();
	var EDITOR_TO_KEY_TO_ELEMENT = /* @__PURE__ */ new WeakMap();
	/**
	* Weak maps for storing editor-related state.
	*/
	var IS_READ_ONLY = /* @__PURE__ */ new WeakMap();
	var IS_FOCUSED = /* @__PURE__ */ new WeakMap();
	var IS_COMPOSING = /* @__PURE__ */ new WeakMap();
	/**
	* Weak maps for saving pending state on composition stage.
	*/
	var EDITOR_TO_SCHEDULE_FLUSH = /* @__PURE__ */ new WeakMap();
	/**
	* Android input handling specific weak-maps
	*/
	var EDITOR_TO_PENDING_DIFFS = /* @__PURE__ */ new WeakMap();
	var EDITOR_TO_PENDING_ACTION = /* @__PURE__ */ new WeakMap();
	function ownKeys$3(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$3(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$3(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$3(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	var DOMEditor = {
		androidPendingDiffs: function androidPendingDiffs(editor) {
			return EDITOR_TO_PENDING_DIFFS.get(editor);
		},
		androidScheduleFlush: function androidScheduleFlush(editor) {
			var _EDITOR_TO_SCHEDULE_F;
			(_EDITOR_TO_SCHEDULE_F = EDITOR_TO_SCHEDULE_FLUSH.get(editor)) === null || _EDITOR_TO_SCHEDULE_F === void 0 || _EDITOR_TO_SCHEDULE_F();
		},
		blur: function blur(editor) {
			var el = DOMEditor.toDOMNode(editor, editor);
			var root = DOMEditor.findDocumentOrShadowRoot(editor);
			IS_FOCUSED.set(editor, false);
			if (root.activeElement === el) el.blur();
		},
		deselect: function deselect(editor) {
			var selection = editor.selection;
			var domSelection = getSelection(DOMEditor.findDocumentOrShadowRoot(editor));
			if (domSelection && domSelection.rangeCount > 0) domSelection.removeAllRanges();
			if (selection) slate.Transforms.deselect(editor);
		},
		findDocumentOrShadowRoot: function findDocumentOrShadowRoot(editor) {
			var el = DOMEditor.toDOMNode(editor, editor);
			var root = el.getRootNode();
			if (root instanceof Document || root instanceof ShadowRoot) return root;
			return el.ownerDocument;
		},
		findEventRange: function findEventRange(editor, event) {
			var _options$suppressThro = (arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}).suppressThrow, suppressThrow = _options$suppressThro === void 0 ? false : _options$suppressThro;
			if ("nativeEvent" in event) event = event.nativeEvent;
			var _event = event, x = _event.clientX, y = _event.clientY, target = _event.target;
			if (x == null || y == null) {
				if (suppressThrow) return null;
				throw new Error("Cannot resolve a Slate range from a DOM event: ".concat(event));
			}
			var node;
			try {
				node = DOMEditor.toSlateNode(editor, event.target);
			} catch (e) {
				if (suppressThrow) return null;
				throw e;
			}
			var path;
			try {
				path = DOMEditor.findPath(editor, node);
			} catch (e) {
				if (suppressThrow) return null;
				throw e;
			}
			if (slate.Node.isElement(node) && slate.Editor.isVoid(editor, node)) {
				var rect = target.getBoundingClientRect();
				var isPrev = editor.isInline(node) ? x - rect.left < rect.left + rect.width - x : y - rect.top < rect.top + rect.height - y;
				var edge = slate.Editor.point(editor, path, { edge: isPrev ? "start" : "end" });
				var point = isPrev ? slate.Editor.before(editor, edge) : slate.Editor.after(editor, edge);
				if (point) return slate.Editor.range(editor, point);
			}
			var domRange;
			var document = DOMEditor.getWindow(editor).document;
			var root = DOMEditor.findDocumentOrShadowRoot(editor);
			var shadowRoot = root === document ? null : root;
			var rangeFromCaretPosition = function rangeFromCaretPosition(position) {
				if (!position) return null;
				var range = document.createRange();
				range.setStart(position.offsetNode, position.offset);
				range.setEnd(position.offsetNode, position.offset);
				return range;
			};
			if (shadowRoot && document.caretPositionFromPoint) domRange = rangeFromCaretPosition(document.caretPositionFromPoint(x, y, { shadowRoots: [shadowRoot] }));
			else if (document.caretRangeFromPoint) domRange = document.caretRangeFromPoint(x, y);
			else domRange = rangeFromCaretPosition(document.caretPositionFromPoint(x, y));
			if (!domRange) {
				if (suppressThrow) return null;
				throw new Error("Cannot resolve a Slate range from a DOM event: ".concat(event));
			}
			return DOMEditor.toSlateRange(editor, domRange, {
				exactMatch: false,
				suppressThrow
			});
		},
		findKey: function findKey(editor, node) {
			var key = NODE_TO_KEY.get(node);
			if (!key) {
				key = new Key();
				NODE_TO_KEY.set(node, key);
			}
			return key;
		},
		findPath: function findPath(editor, node) {
			var path = [];
			var child = node;
			while (true) {
				var parent = NODE_TO_PARENT.get(child);
				if (parent == null) {
					if (child === editor) return path;
					else break;
				}
				var i = NODE_TO_INDEX.get(child);
				if (i == null || parent.children[i] !== child) break;
				path.unshift(i);
				child = parent;
			}
			var found = slate.Node.findPath(editor, node);
			if (found) return found;
			throw new Error("Unable to find the path for Slate node: ".concat(slate.Scrubber.stringify(node)));
		},
		focus: function focus(editor) {
			var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : { retries: 5 };
			if (IS_FOCUSED.get(editor)) return;
			if (!DOMEditor.isMounted(editor)) return;
			if (options.retries <= 0) throw new Error("Could not set focus, editor seems stuck with pending operations");
			if (editor.operations.length > 0) {
				setTimeout(function() {
					DOMEditor.focus(editor, { retries: options.retries - 1 });
				}, 10);
				return;
			}
			var el = DOMEditor.toDOMNode(editor, editor);
			var root = DOMEditor.findDocumentOrShadowRoot(editor);
			if (root.activeElement !== el) {
				var domRange = editor.selection && root instanceof Document ? DOMEditor.toDOMRange(editor, editor.selection) : null;
				if (!editor.selection) slate.Transforms.select(editor, slate.Editor.start(editor, []));
				IS_FOCUSED.set(editor, true);
				el.focus({ preventScroll: true });
				if (domRange) {
					var domSelection = getSelection(root);
					domSelection === null || domSelection === void 0 || domSelection.removeAllRanges();
					domSelection === null || domSelection === void 0 || domSelection.addRange(domRange);
				}
			}
		},
		getWindow: function getWindow(editor) {
			var window = EDITOR_TO_WINDOW.get(editor);
			if (!window) throw new Error("Unable to find a host window element for this editor");
			return window;
		},
		hasDOMNode: function hasDOMNode(editor, target) {
			var _options$editable = (arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {}).editable, editable = _options$editable === void 0 ? false : _options$editable;
			if (!DOMEditor.isMounted(editor)) return false;
			var editorEl = DOMEditor.toDOMNode(editor, editor);
			var targetEl;
			try {
				targetEl = isDOMElement(target) ? target : target.parentElement;
			} catch (err) {
				if (err instanceof Error && !err.message.includes("Permission denied to access property \"nodeType\"")) throw err;
			}
			if (!targetEl || closestShadowAware(targetEl, "[data-slate-editor]") !== editorEl) return false;
			var editableElement = closestShadowAware(targetEl, "[contenteditable=\"true\" i], [contenteditable=\"\"], [contenteditable=\"plaintext-only\" i]");
			var nonEditableAncestor = editableElement && editableElement !== editorEl ? closestShadowAware(editableElement, "[contenteditable=\"false\" i]") : null;
			if (nonEditableAncestor && nonEditableAncestor !== editorEl && closestShadowAware(nonEditableAncestor, "[data-slate-editor]") === editorEl) {
				var _closestShadowAware;
				var slateText = (_closestShadowAware = closestShadowAware(targetEl, "[data-slate-node=\"text\"]")) !== null && _closestShadowAware !== void 0 ? _closestShadowAware : editableElement === null || editableElement === void 0 ? void 0 : editableElement.querySelector("[data-slate-node=\"text\"]");
				if (!slateText || !(editableElement !== null && editableElement !== void 0 && editableElement.contains(slateText)) || closestShadowAware(slateText, "[data-slate-editor]") !== editorEl) return false;
			}
			return !editable || targetEl.isContentEditable ? true : typeof targetEl.isContentEditable === "boolean" && closestShadowAware(targetEl, "[contenteditable=\"false\"]") === editorEl || !!targetEl.getAttribute("data-slate-zero-width");
		},
		hasEditableTarget: function hasEditableTarget(editor, target) {
			return isDOMNode(target) && DOMEditor.hasDOMNode(editor, target, { editable: true });
		},
		hasRange: function hasRange(editor, range) {
			if (typeof editor.hasRange === "function") return editor.hasRange(range);
			var anchor = range.anchor, focus = range.focus;
			return slate.Editor.hasPath(editor, anchor.path) && slate.Editor.hasPath(editor, focus.path);
		},
		hasSelectableTarget: function hasSelectableTarget(editor, target) {
			return DOMEditor.hasEditableTarget(editor, target) || DOMEditor.isTargetInsideNonReadonlyVoid(editor, target);
		},
		hasTarget: function hasTarget(editor, target) {
			return isDOMNode(target) && DOMEditor.hasDOMNode(editor, target);
		},
		insertData: function insertData(editor, data) {
			editor.insertData(data);
		},
		insertFragmentData: function insertFragmentData(editor, data) {
			return editor.insertFragmentData(data);
		},
		insertTextData: function insertTextData(editor, data) {
			return editor.insertTextData(data);
		},
		isComposing: function isComposing(editor) {
			return !!IS_COMPOSING.get(editor);
		},
		getWord: function getWord(editor) {
			var _composing$view, _options$at;
			var options = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
			if (typeof slate.Editor.word !== "function") throw new Error("DOMEditor.getWord needs slate 0.136.0 or later");
			var composing = DOMEditor.isComposing(editor) ? getComposingView(editor) : void 0;
			var view = (_composing$view = composing === null || composing === void 0 ? void 0 : composing.view) !== null && _composing$view !== void 0 ? _composing$view : editor;
			var range = slate.Editor.word(view, _objectSpread$3(_objectSpread$3({}, options), {}, { at: (_options$at = options.at) !== null && _options$at !== void 0 ? _options$at : composing === null || composing === void 0 ? void 0 : composing.point }));
			return range && {
				range,
				text: slate.Editor.string(view, range)
			};
		},
		isFocused: function isFocused(editor) {
			return !!IS_FOCUSED.get(editor);
		},
		isMounted: function isMounted(editor) {
			return !!EDITOR_TO_ELEMENT.get(editor);
		},
		isReadOnly: function isReadOnly(editor) {
			return !!IS_READ_ONLY.get(editor);
		},
		isTargetInsideNonReadonlyVoid: function isTargetInsideNonReadonlyVoid(editor, target) {
			if (IS_READ_ONLY.get(editor)) return false;
			if (!DOMEditor.hasTarget(editor, target)) return false;
			var slateNode = DOMEditor.toSlateNode(editor, target);
			return slate.Node.isElement(slateNode) && slate.Editor.isVoid(editor, slateNode);
		},
		setFragmentData: function setFragmentData(editor, data, originEvent) {
			return editor.setFragmentData(data, originEvent);
		},
		toDOMNode: function toDOMNode(editor, node) {
			var _EDITOR_TO_KEY_TO_ELE;
			var domNode = node === editor ? EDITOR_TO_ELEMENT.get(editor) : (_EDITOR_TO_KEY_TO_ELE = EDITOR_TO_KEY_TO_ELEMENT.get(editor)) === null || _EDITOR_TO_KEY_TO_ELE === void 0 ? void 0 : _EDITOR_TO_KEY_TO_ELE.get(DOMEditor.findKey(editor, node));
			if (!domNode) throw new Error("Cannot resolve a DOM node from Slate node: ".concat(slate.Scrubber.stringify(node)));
			return domNode;
		},
		resolveDOMPoint: function resolveDOMPoint(editor, point) {
			var _EDITOR_TO_KEY_TO_ELE2;
			if (!slate.Node.has(editor, point.path)) return null;
			var el = (_EDITOR_TO_KEY_TO_ELE2 = EDITOR_TO_KEY_TO_ELEMENT.get(editor)) === null || _EDITOR_TO_KEY_TO_ELE2 === void 0 ? void 0 : _EDITOR_TO_KEY_TO_ELE2.get(DOMEditor.findKey(editor, slate.Node.get(editor, point.path)));
			var domPoint = el ? findDOMPointInElement(editor, el, point) : null;
			if (!domPoint && isDOMSettled(editor)) editor.onDOMError(new Error(unresolvedPointMessage(point)));
			return domPoint;
		},
		resolveDOMRange: function resolveDOMRange(editor, range) {
			var domAnchor = DOMEditor.resolveDOMPoint(editor, range.anchor);
			var domFocus = slate.Range.isCollapsed(range) ? domAnchor : DOMEditor.resolveDOMPoint(editor, range.focus);
			return domAnchor && domFocus ? createDOMRange(editor, domAnchor, domFocus, slate.Range.isBackward(range)) : null;
		},
		resolveEventRange: function resolveEventRange(editor, event) {
			return DOMEditor.findEventRange(editor, event, { suppressThrow: true });
		},
		toDOMPoint: function toDOMPoint(editor, point) {
			var node = _slicedToArray(slate.Editor.node(editor, point.path), 1)[0];
			var domPoint = findDOMPointInElement(editor, DOMEditor.toDOMNode(editor, node), point);
			if (!domPoint) throw new Error(unresolvedPointMessage(point));
			return domPoint;
		},
		toDOMRange: function toDOMRange(editor, range) {
			var anchor = range.anchor, focus = range.focus;
			var domAnchor = DOMEditor.toDOMPoint(editor, anchor);
			return createDOMRange(editor, domAnchor, slate.Range.isCollapsed(range) ? domAnchor : DOMEditor.toDOMPoint(editor, focus), slate.Range.isBackward(range));
		},
		toSlateNode: function toSlateNode(editor, domNode) {
			var domEl = isDOMElement(domNode) ? domNode : domNode.parentElement;
			if (domEl && !domEl.hasAttribute("data-slate-node")) domEl = domEl.closest("[data-slate-node]");
			var node = domEl ? ELEMENT_TO_NODE.get(domEl) : null;
			if (!node) throw new Error("Cannot resolve a Slate node from DOM node: ".concat(domEl));
			return node;
		},
		toSlatePoint: function toSlatePoint(editor, domPoint, options) {
			var exactMatch = options.exactMatch, suppressThrow = options.suppressThrow;
			var _ref2 = _slicedToArray(exactMatch ? domPoint : normalizeDOMPoint(domPoint), 2), nearestNode = _ref2[0], nearestOffset = _ref2[1];
			var parentNode = nearestNode.parentNode;
			var searchDirection = options.searchDirection;
			var textNode = null;
			var offset = 0;
			if (parentNode) {
				var _domNode$textContent, _domNode$textContent2;
				var editorEl = DOMEditor.toDOMNode(editor, editor);
				var potentialVoidNode = parentNode.closest("[data-slate-void=\"true\"]");
				var voidNode = potentialVoidNode && containsShadowAware(editorEl, potentialVoidNode) ? potentialVoidNode : null;
				var potentialNonEditableNode = parentNode.closest("[contenteditable=\"false\"]");
				var nonEditableNode = potentialNonEditableNode && containsShadowAware(editorEl, potentialNonEditableNode) ? potentialNonEditableNode : null;
				var leafNode = parentNode.closest("[data-slate-leaf]");
				var domNode = null;
				if (leafNode) {
					textNode = leafNode.closest("[data-slate-node=\"text\"]");
					if (textNode) {
						var range = DOMEditor.getWindow(editor).document.createRange();
						range.setStart(textNode, 0);
						range.setEnd(nearestNode, parentNode.hasAttribute("data-slate-trailing") && nearestNode === parentNode.lastChild && nearestNode.textContent === "\n" ? 0 : nearestOffset);
						var contents = range.cloneContents();
						[].concat(_toConsumableArray(Array.prototype.slice.call(contents.querySelectorAll("[data-slate-zero-width]"))), _toConsumableArray(Array.prototype.slice.call(contents.querySelectorAll("[contenteditable=false]")))).forEach(function(el) {
							if (IS_ANDROID && !exactMatch && el.hasAttribute("data-slate-zero-width") && el.textContent.length > 0 && el.textContext !== "﻿") {
								if (el.textContent.startsWith("﻿")) el.textContent = el.textContent.slice(1);
								return;
							}
							el.parentNode.removeChild(el);
						});
						offset = contents.textContent.length;
						domNode = textNode;
					}
				} else if (voidNode) {
					var leafNodes = voidNode.querySelectorAll("[data-slate-leaf]");
					for (var index = 0; index < leafNodes.length; index++) {
						var current = leafNodes[index];
						if (DOMEditor.hasDOMNode(editor, current)) {
							leafNode = current;
							break;
						}
					}
					if (!leafNode) offset = 1;
					else {
						textNode = leafNode.closest("[data-slate-node=\"text\"]");
						domNode = leafNode;
						offset = domNode.textContent.length;
						domNode.querySelectorAll("[data-slate-zero-width]").forEach(function(el) {
							offset -= el.textContent.length;
						});
					}
				} else if (nonEditableNode) {
					var getLeafNodes = function getLeafNodes(node) {
						return node ? node.querySelectorAll("[data-slate-leaf]:not(:scope [data-slate-editor] [data-slate-leaf])") : [];
					};
					var elementNode = nonEditableNode.closest("[data-slate-node=\"element\"]");
					if (searchDirection === "backward" || !searchDirection) {
						var _leafNodes$findLast;
						leafNode = (_leafNodes$findLast = [].concat(_toConsumableArray(getLeafNodes(elementNode === null || elementNode === void 0 ? void 0 : elementNode.previousElementSibling)), _toConsumableArray(getLeafNodes(elementNode))).findLast(function(leaf) {
							return isBefore(nonEditableNode, leaf);
						})) !== null && _leafNodes$findLast !== void 0 ? _leafNodes$findLast : null;
						if (leafNode) searchDirection = "backward";
					}
					if (searchDirection === "forward" || !searchDirection) {
						var _leafNodes2$find;
						leafNode = (_leafNodes2$find = [].concat(_toConsumableArray(getLeafNodes(elementNode)), _toConsumableArray(getLeafNodes(elementNode === null || elementNode === void 0 ? void 0 : elementNode.nextElementSibling))).find(function(leaf) {
							return isAfter(nonEditableNode, leaf);
						})) !== null && _leafNodes2$find !== void 0 ? _leafNodes2$find : null;
						if (leafNode) searchDirection = "forward";
					}
					if (leafNode) {
						textNode = leafNode.closest("[data-slate-node=\"text\"]");
						domNode = leafNode;
						if (searchDirection === "forward") offset = 0;
						else {
							offset = domNode.textContent.length;
							domNode.querySelectorAll("[data-slate-zero-width]").forEach(function(el) {
								offset -= el.textContent.length;
							});
						}
					}
				}
				if (domNode && offset === domNode.textContent.length && IS_ANDROID && domNode.getAttribute("data-slate-zero-width") === "z" && (_domNode$textContent = domNode.textContent) !== null && _domNode$textContent !== void 0 && _domNode$textContent.startsWith("﻿") && (parentNode.hasAttribute("data-slate-zero-width") || IS_FIREFOX && (_domNode$textContent2 = domNode.textContent) !== null && _domNode$textContent2 !== void 0 && _domNode$textContent2.endsWith("\n\n"))) offset--;
			}
			if (IS_ANDROID && !textNode && !exactMatch) {
				var node = parentNode.hasAttribute("data-slate-node") ? parentNode : parentNode.closest("[data-slate-node]");
				if (node && DOMEditor.hasDOMNode(editor, node, { editable: true })) {
					var _slateNode = DOMEditor.toSlateNode(editor, node);
					var nodePath;
					try {
						nodePath = DOMEditor.findPath(editor, _slateNode);
					} catch (e) {
						if (suppressThrow) return null;
						throw e;
					}
					var _Editor$start = slate.Editor.start(editor, nodePath), _path = _Editor$start.path, _offset = _Editor$start.offset;
					if (!node.querySelector("[data-slate-leaf]")) _offset = nearestOffset;
					return {
						path: _path,
						offset: _offset
					};
				}
			}
			if (!textNode) {
				if (suppressThrow) return null;
				throw new Error("Cannot resolve a Slate point from DOM point: ".concat(domPoint));
			}
			var slateNode;
			try {
				slateNode = DOMEditor.toSlateNode(editor, textNode);
			} catch (e) {
				if (suppressThrow) return null;
				throw e;
			}
			var path;
			try {
				path = DOMEditor.findPath(editor, slateNode);
			} catch (e) {
				if (suppressThrow) return null;
				throw e;
			}
			return {
				path,
				offset
			};
		},
		toSlateRange: function toSlateRange(editor, domRange, options) {
			var _focusNode$parentElem, _focusNode$textConten;
			var exactMatch = options.exactMatch, suppressThrow = options.suppressThrow;
			var el = isDOMSelection(domRange) ? domRange.anchorNode : domRange.startContainer;
			var anchorNode;
			var anchorOffset;
			var focusNode;
			var focusOffset;
			var isCollapsed;
			if (el) {
				if (isDOMSelection(domRange)) {
					if (IS_FIREFOX && domRange.rangeCount > 1) {
						focusNode = domRange.focusNode;
						var firstRange = domRange.getRangeAt(0);
						var lastRange = domRange.getRangeAt(domRange.rangeCount - 1);
						if (focusNode instanceof HTMLTableRowElement && firstRange.startContainer instanceof HTMLTableRowElement && lastRange.startContainer instanceof HTMLTableRowElement) {
							var _getLastChildren = function getLastChildren(element) {
								if (element.childElementCount > 0) return _getLastChildren(element.children[0]);
								else return element;
							};
							var firstNodeRow = firstRange.startContainer;
							var lastNodeRow = lastRange.startContainer;
							var firstNode = _getLastChildren(firstNodeRow.children[firstRange.startOffset]);
							var lastNode = _getLastChildren(lastNodeRow.children[lastRange.startOffset]);
							focusOffset = 0;
							if (lastNode.childNodes.length > 0) anchorNode = lastNode.childNodes[0];
							else anchorNode = lastNode;
							if (firstNode.childNodes.length > 0) focusNode = firstNode.childNodes[0];
							else focusNode = firstNode;
							if (lastNode instanceof HTMLElement) anchorOffset = lastNode.innerHTML.length;
							else anchorOffset = 0;
						} else if (firstRange.startContainer === focusNode) {
							anchorNode = lastRange.endContainer;
							anchorOffset = lastRange.endOffset;
							focusOffset = firstRange.startOffset;
						} else {
							anchorNode = firstRange.startContainer;
							anchorOffset = firstRange.endOffset;
							focusOffset = lastRange.startOffset;
						}
					} else {
						anchorNode = domRange.anchorNode;
						anchorOffset = domRange.anchorOffset;
						focusNode = domRange.focusNode;
						focusOffset = domRange.focusOffset;
					}
					if (IS_CHROME && hasShadowRoot(anchorNode) || IS_FIREFOX) isCollapsed = domRange.anchorNode === domRange.focusNode && domRange.anchorOffset === domRange.focusOffset;
					else isCollapsed = domRange.isCollapsed;
				} else {
					anchorNode = domRange.startContainer;
					anchorOffset = domRange.startOffset;
					focusNode = domRange.endContainer;
					focusOffset = domRange.endOffset;
					isCollapsed = domRange.collapsed;
				}
			}
			if (anchorNode == null || focusNode == null || anchorOffset == null || focusOffset == null) throw new Error("Cannot resolve a Slate range from DOM range: ".concat(domRange));
			if (IS_FIREFOX && !((_focusNode$parentElem = focusNode.parentElement) !== null && _focusNode$parentElem !== void 0 && _focusNode$parentElem.hasAttribute("data-slate-trailing")) && (_focusNode$textConten = focusNode.textContent) !== null && _focusNode$textConten !== void 0 && _focusNode$textConten.endsWith("\n\n") && focusOffset === focusNode.textContent.length) focusOffset--;
			var anchor = DOMEditor.toSlatePoint(editor, [anchorNode, anchorOffset], {
				exactMatch,
				suppressThrow
			});
			if (!anchor) return null;
			var focusBeforeAnchor = isBefore(anchorNode, focusNode) || anchorNode === focusNode && focusOffset < anchorOffset;
			var focus = isCollapsed ? anchor : DOMEditor.toSlatePoint(editor, [focusNode, focusOffset], {
				exactMatch,
				suppressThrow,
				searchDirection: focusBeforeAnchor ? "forward" : "backward"
			});
			if (!focus) return null;
			var range = {
				anchor,
				focus
			};
			if (slate.Range.isExpanded(range) && slate.Range.isForward(range) && isDOMElement(focusNode) && !focusNode.closest("[data-slate-void=\"true\"]") && slate.Editor["void"](editor, {
				at: range.focus,
				mode: "highest"
			})) range = slate.Editor.unhangRange(editor, range, { voids: true });
			return range;
		}
	};
	var _replaceText = function replaceText(nodes, path, text) {
		return nodes.map(function(node, index) {
			if (index !== path[0]) return node;
			if (path.length === 1) return _objectSpread$3(_objectSpread$3({}, node), {}, { text });
			return _objectSpread$3(_objectSpread$3({}, node), {}, { children: _replaceText(node.children, path.slice(1), text) });
		});
	};
	var getComposingView = function getComposingView(editor) {
		var _textElement$textCont;
		var domSelection = DOMEditor.getWindow(editor).getSelection();
		if (!(domSelection !== null && domSelection !== void 0 && domSelection.focusNode)) return;
		var point = DOMEditor.toSlatePoint(editor, [domSelection.focusNode, domSelection.focusOffset], {
			exactMatch: false,
			suppressThrow: true
		});
		if (!point) return;
		var text = ((_textElement$textCont = DOMEditor.toDOMNode(editor, slate.Node.get(editor, point.path)).textContent) !== null && _textElement$textCont !== void 0 ? _textElement$textCont : "").replace(/\uFEFF/g, "");
		var view = slate.createEditor();
		view.isInline = editor.isInline;
		view.isVoid = editor.isVoid;
		view.children = _replaceText(editor.children, point.path, text);
		return {
			view,
			point
		};
	};
	var isDOMSettled = function isDOMSettled(editor) {
		var _EDITOR_TO_ELEMENT$ge, _EDITOR_TO_PENDING_DI;
		return !!((_EDITOR_TO_ELEMENT$ge = EDITOR_TO_ELEMENT.get(editor)) !== null && _EDITOR_TO_ELEMENT$ge !== void 0 && _EDITOR_TO_ELEMENT$ge.isConnected) && !IS_NODE_MAP_DIRTY.get(editor) && !((_EDITOR_TO_PENDING_DI = EDITOR_TO_PENDING_DIFFS.get(editor)) !== null && _EDITOR_TO_PENDING_DI !== void 0 && _EDITOR_TO_PENDING_DI.length) && !EDITOR_TO_PENDING_ACTION.get(editor);
	};
	var unresolvedPointMessage = function unresolvedPointMessage(point) {
		return "Cannot resolve a DOM point from Slate point: ".concat(slate.Scrubber.stringify(point));
	};
	var findDOMPointInElement = function findDOMPointInElement(editor, el, point) {
		var domPoint = null;
		if (slate.Editor["void"](editor, { at: point })) point = {
			path: point.path,
			offset: 0
		};
		var texts = Array.from(el.querySelectorAll("[data-slate-string], [data-slate-zero-width]"));
		var start = 0;
		for (var i = 0; i < texts.length; i++) {
			var text = texts[i];
			var domNode = text.childNodes[0];
			if (domNode == null || domNode.textContent == null) continue;
			var length = domNode.textContent.length;
			var attr = text.getAttribute("data-slate-length");
			var end = start + (attr == null ? length : parseInt(attr, 10));
			var nextText = texts[i + 1];
			if (point.offset === end && nextText !== null && nextText !== void 0 && nextText.hasAttribute("data-slate-mark-placeholder")) {
				var _nextText$textContent;
				var domText = nextText.childNodes[0];
				domPoint = [domText instanceof DOMText ? domText : nextText, (_nextText$textContent = nextText.textContent) !== null && _nextText$textContent !== void 0 && _nextText$textContent.startsWith("﻿") ? 1 : 0];
				break;
			}
			if (point.offset <= end) {
				var offset = Math.min(length, Math.max(0, point.offset - start));
				domPoint = offset === length && text.hasAttribute("data-slate-trailing") ? [text.lastChild, 0] : [domNode, offset];
				break;
			}
			start = end;
		}
		return domPoint;
	};
	var createDOMRange = function createDOMRange(editor, domAnchor, domFocus, isBackward) {
		var domRange = DOMEditor.getWindow(editor).document.createRange();
		var _ref4 = _slicedToArray(isBackward ? domFocus : domAnchor, 2), startNode = _ref4[0], startOffset = _ref4[1];
		var _ref6 = _slicedToArray(isBackward ? domAnchor : domFocus, 2), endNode = _ref6[0], endOffset = _ref6[1];
		var isStartAtZeroWidth = !!(isDOMElement(startNode) ? startNode : startNode.parentElement).getAttribute("data-slate-zero-width");
		var isEndAtZeroWidth = !!(isDOMElement(endNode) ? endNode : endNode.parentElement).getAttribute("data-slate-zero-width");
		domRange.setStart(startNode, isStartAtZeroWidth ? 1 : startOffset);
		domRange.setEnd(endNode, isEndAtZeroWidth ? 1 : endOffset);
		return domRange;
	};
	var objectWithoutPropertiesLoose = createCommonjsModule(function(module) {
		function _objectWithoutPropertiesLoose(r, e) {
			if (null == r) return {};
			var t = {};
			for (var n in r) if ({}.hasOwnProperty.call(r, n)) {
				if (-1 !== e.indexOf(n)) continue;
				t[n] = r[n];
			}
			return t;
		}
		module.exports = _objectWithoutPropertiesLoose, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(objectWithoutPropertiesLoose);
	unwrapExports(createCommonjsModule(function(module) {
		function _objectWithoutProperties(e, t) {
			if (null == e) return {};
			var o, r, i = objectWithoutPropertiesLoose(e, t);
			if (Object.getOwnPropertySymbols) {
				var n = Object.getOwnPropertySymbols(e);
				for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]);
			}
			return i;
		}
		module.exports = _objectWithoutProperties, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	/**
	* Hotkey mappings for each platform.
	*/
	var HOTKEYS = {
		bold: "mod+b",
		compose: [
			"down",
			"left",
			"right",
			"up",
			"backspace",
			"enter"
		],
		moveBackward: "left",
		moveForward: "right",
		moveWordBackward: "ctrl+left",
		moveWordForward: "ctrl+right",
		deleteBackward: "shift?+backspace",
		deleteForward: "shift?+delete",
		extendBackward: "shift+left",
		extendForward: "shift+right",
		italic: "mod+i",
		insertSoftBreak: "shift+enter",
		splitBlock: "enter",
		undo: "mod+z"
	};
	var APPLE_HOTKEYS = {
		moveLineBackward: "opt+up",
		moveLineForward: "opt+down",
		moveWordBackward: "opt+left",
		moveWordForward: "opt+right",
		deleteBackward: ["ctrl+backspace", "ctrl+h"],
		deleteForward: ["ctrl+delete", "ctrl+d"],
		deleteLineBackward: "cmd+shift?+backspace",
		deleteLineForward: ["cmd+shift?+delete", "ctrl+k"],
		deleteWordBackward: "opt+shift?+backspace",
		deleteWordForward: "opt+shift?+delete",
		extendLineBackward: "opt+shift+up",
		extendLineForward: "opt+shift+down",
		redo: "cmd+shift+z",
		transposeCharacter: "ctrl+t"
	};
	var WINDOWS_HOTKEYS = {
		deleteWordBackward: "ctrl+shift?+backspace",
		deleteWordForward: "ctrl+shift?+delete",
		redo: ["ctrl+y", "ctrl+shift+z"]
	};
	/**
	* Create a platform-aware hotkey checker.
	*/
	var create = function create(key) {
		var generic = HOTKEYS[key];
		var apple = APPLE_HOTKEYS[key];
		var windows = WINDOWS_HOTKEYS[key];
		var isGeneric = generic && isHotkey.isHotkey(generic);
		var isApple = apple && isHotkey.isHotkey(apple);
		var isWindows = windows && isHotkey.isHotkey(windows);
		return function(event) {
			if (isGeneric && isGeneric(event)) return true;
			if (IS_APPLE && isApple && isApple(event)) return true;
			if (!IS_APPLE && isWindows && isWindows(event)) return true;
			return false;
		};
	};
	create("bold"), create("compose"), create("moveBackward"), create("moveForward"), create("deleteBackward"), create("deleteForward"), create("deleteLineBackward"), create("deleteLineForward"), create("deleteWordBackward"), create("deleteWordForward"), create("extendBackward"), create("extendForward"), create("extendLineBackward"), create("extendLineForward"), create("italic"), create("moveLineBackward"), create("moveLineForward"), create("moveWordBackward"), create("moveWordForward"), create("redo"), create("insertSoftBreak"), create("splitBlock"), create("transposeCharacter"), create("undo");
	exports.DOMEditor = DOMEditor;
	exports.IS_FIREFOX = IS_FIREFOX;
}));
var require__freeGlobal = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = typeof global == "object" && global && global.Object === Object && global;
}));
var require__root = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var freeGlobal = require__freeGlobal();
	/** Detect free variable `self`. */
	var freeSelf = typeof self == "object" && self && self.Object === Object && self;
	module.exports = freeGlobal || freeSelf || Function("return this")();
}));
var require__Symbol = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__root().Symbol;
}));
var require__getRawTag = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Symbol = require__Symbol();
	/** Used for built-in method references. */
	var objectProto = Object.prototype;
	/** Used to check objects for own properties. */
	var hasOwnProperty = objectProto.hasOwnProperty;
	/**
	* Used to resolve the
	* [`toStringTag`](http://ecma-international.org/ecma-262/7.0/#sec-object.prototype.tostring)
	* of values.
	*/
	var nativeObjectToString = objectProto.toString;
	/** Built-in value references. */
	var symToStringTag = Symbol ? Symbol.toStringTag : void 0;
	/**
	* A specialized version of `baseGetTag` which ignores `Symbol.toStringTag` values.
	*
	* @private
	* @param {*} value The value to query.
	* @returns {string} Returns the raw `toStringTag`.
	*/
	function getRawTag(value) {
		var isOwn = hasOwnProperty.call(value, symToStringTag), tag = value[symToStringTag];
		try {
			value[symToStringTag] = void 0;
			var unmasked = true;
		} catch (e) {}
		var result = nativeObjectToString.call(value);
		if (unmasked) {
			if (isOwn) value[symToStringTag] = tag;
			else delete value[symToStringTag];
		}
		return result;
	}
	module.exports = getRawTag;
}));
var require__objectToString = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Used to resolve the
	* [`toStringTag`](http://ecma-international.org/ecma-262/7.0/#sec-object.prototype.tostring)
	* of values.
	*/
	var nativeObjectToString = Object.prototype.toString;
	/**
	* Converts `value` to a string using `Object.prototype.toString`.
	*
	* @private
	* @param {*} value The value to convert.
	* @returns {string} Returns the converted string.
	*/
	function objectToString(value) {
		return nativeObjectToString.call(value);
	}
	module.exports = objectToString;
}));
var require__baseGetTag = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Symbol = require__Symbol();
	var getRawTag = require__getRawTag();
	var objectToString = require__objectToString();
	/** `Object#toString` result references. */
	var nullTag = "[object Null]";
	var undefinedTag = "[object Undefined]";
	/** Built-in value references. */
	var symToStringTag = Symbol ? Symbol.toStringTag : void 0;
	/**
	* The base implementation of `getTag` without fallbacks for buggy environments.
	*
	* @private
	* @param {*} value The value to query.
	* @returns {string} Returns the `toStringTag`.
	*/
	function baseGetTag(value) {
		if (value == null) return value === void 0 ? undefinedTag : nullTag;
		return symToStringTag && symToStringTag in Object(value) ? getRawTag(value) : objectToString(value);
	}
	module.exports = baseGetTag;
}));
var require__overArg = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Creates a unary function that invokes `func` with its argument transformed.
	*
	* @private
	* @param {Function} func The function to wrap.
	* @param {Function} transform The argument transform.
	* @returns {Function} Returns the new function.
	*/
	function overArg(func, transform) {
		return function(arg) {
			return func(transform(arg));
		};
	}
	module.exports = overArg;
}));
var require__getPrototype = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__overArg()(Object.getPrototypeOf, Object);
}));
var require_isObjectLike = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Checks if `value` is object-like. A value is object-like if it's not `null`
	* and has a `typeof` result of "object".
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is object-like, else `false`.
	* @example
	*
	* _.isObjectLike({});
	* // => true
	*
	* _.isObjectLike([1, 2, 3]);
	* // => true
	*
	* _.isObjectLike(_.noop);
	* // => false
	*
	* _.isObjectLike(null);
	* // => false
	*/
	function isObjectLike(value) {
		return value != null && typeof value == "object";
	}
	module.exports = isObjectLike;
}));
var require_isPlainObject = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGetTag = require__baseGetTag();
	var getPrototype = require__getPrototype();
	var isObjectLike = require_isObjectLike();
	/** `Object#toString` result references. */
	var objectTag = "[object Object]";
	/** Used for built-in method references. */
	var funcProto = Function.prototype;
	var objectProto = Object.prototype;
	/** Used to resolve the decompiled source of functions. */
	var funcToString = funcProto.toString;
	/** Used to check objects for own properties. */
	var hasOwnProperty = objectProto.hasOwnProperty;
	/** Used to infer the `Object` constructor. */
	var objectCtorString = funcToString.call(Object);
	/**
	* Checks if `value` is a plain object, that is, an object created by the
	* `Object` constructor or one with a `[[Prototype]]` of `null`.
	*
	* @static
	* @memberOf _
	* @since 0.8.0
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a plain object, else `false`.
	* @example
	*
	* function Foo() {
	*   this.a = 1;
	* }
	*
	* _.isPlainObject(new Foo);
	* // => false
	*
	* _.isPlainObject([1, 2, 3]);
	* // => false
	*
	* _.isPlainObject({ 'x': 0, 'y': 0 });
	* // => true
	*
	* _.isPlainObject(Object.create(null));
	* // => true
	*/
	function isPlainObject(value) {
		if (!isObjectLike(value) || baseGetTag(value) != objectTag) return false;
		var proto = getPrototype(value);
		if (proto === null) return true;
		var Ctor = hasOwnProperty.call(proto, "constructor") && proto.constructor;
		return typeof Ctor == "function" && Ctor instanceof Ctor && funcToString.call(Ctor) == objectCtorString;
	}
	module.exports = isPlainObject;
}));
var require_isArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = Array.isArray;
}));
var require_castArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isArray = require_isArray();
	/**
	* Casts `value` as an array if it's not one.
	*
	* @static
	* @memberOf _
	* @since 4.4.0
	* @category Lang
	* @param {*} value The value to inspect.
	* @returns {Array} Returns the cast array.
	* @example
	*
	* _.castArray(1);
	* // => [1]
	*
	* _.castArray({ 'a': 1 });
	* // => [{ 'a': 1 }]
	*
	* _.castArray('abc');
	* // => ['abc']
	*
	* _.castArray(null);
	* // => [null]
	*
	* _.castArray(undefined);
	* // => [undefined]
	*
	* _.castArray();
	* // => []
	*
	* var array = [1, 2, 3];
	* console.log(_.castArray(array) === array);
	* // => true
	*/
	function castArray() {
		if (!arguments.length) return [];
		var value = arguments[0];
		return isArray(value) ? value : [value];
	}
	module.exports = castArray;
}));
var require__arrayMap = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* A specialized version of `_.map` for arrays without support for iteratee
	* shorthands.
	*
	* @private
	* @param {Array} [array] The array to iterate over.
	* @param {Function} iteratee The function invoked per iteration.
	* @returns {Array} Returns the new mapped array.
	*/
	function arrayMap(array, iteratee) {
		var index = -1, length = array == null ? 0 : array.length, result = Array(length);
		while (++index < length) result[index] = iteratee(array[index], index, array);
		return result;
	}
	module.exports = arrayMap;
}));
var require__listCacheClear = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Removes all key-value entries from the list cache.
	*
	* @private
	* @name clear
	* @memberOf ListCache
	*/
	function listCacheClear() {
		this.__data__ = [];
		this.size = 0;
	}
	module.exports = listCacheClear;
}));
var require_eq = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Performs a
	* [`SameValueZero`](http://ecma-international.org/ecma-262/7.0/#sec-samevaluezero)
	* comparison between two values to determine if they are equivalent.
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Lang
	* @param {*} value The value to compare.
	* @param {*} other The other value to compare.
	* @returns {boolean} Returns `true` if the values are equivalent, else `false`.
	* @example
	*
	* var object = { 'a': 1 };
	* var other = { 'a': 1 };
	*
	* _.eq(object, object);
	* // => true
	*
	* _.eq(object, other);
	* // => false
	*
	* _.eq('a', 'a');
	* // => true
	*
	* _.eq('a', Object('a'));
	* // => false
	*
	* _.eq(NaN, NaN);
	* // => true
	*/
	function eq(value, other) {
		return value === other || value !== value && other !== other;
	}
	module.exports = eq;
}));
var require__assocIndexOf = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var eq = require_eq();
	/**
	* Gets the index at which the `key` is found in `array` of key-value pairs.
	*
	* @private
	* @param {Array} array The array to inspect.
	* @param {*} key The key to search for.
	* @returns {number} Returns the index of the matched value, else `-1`.
	*/
	function assocIndexOf(array, key) {
		var length = array.length;
		while (length--) if (eq(array[length][0], key)) return length;
		return -1;
	}
	module.exports = assocIndexOf;
}));
var require__listCacheDelete = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var assocIndexOf = require__assocIndexOf();
	/** Built-in value references. */
	var splice = Array.prototype.splice;
	/**
	* Removes `key` and its value from the list cache.
	*
	* @private
	* @name delete
	* @memberOf ListCache
	* @param {string} key The key of the value to remove.
	* @returns {boolean} Returns `true` if the entry was removed, else `false`.
	*/
	function listCacheDelete(key) {
		var data = this.__data__, index = assocIndexOf(data, key);
		if (index < 0) return false;
		if (index == data.length - 1) data.pop();
		else splice.call(data, index, 1);
		--this.size;
		return true;
	}
	module.exports = listCacheDelete;
}));
var require__listCacheGet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var assocIndexOf = require__assocIndexOf();
	/**
	* Gets the list cache value for `key`.
	*
	* @private
	* @name get
	* @memberOf ListCache
	* @param {string} key The key of the value to get.
	* @returns {*} Returns the entry value.
	*/
	function listCacheGet(key) {
		var data = this.__data__, index = assocIndexOf(data, key);
		return index < 0 ? void 0 : data[index][1];
	}
	module.exports = listCacheGet;
}));
var require__listCacheHas = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var assocIndexOf = require__assocIndexOf();
	/**
	* Checks if a list cache value for `key` exists.
	*
	* @private
	* @name has
	* @memberOf ListCache
	* @param {string} key The key of the entry to check.
	* @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
	*/
	function listCacheHas(key) {
		return assocIndexOf(this.__data__, key) > -1;
	}
	module.exports = listCacheHas;
}));
var require__listCacheSet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var assocIndexOf = require__assocIndexOf();
	/**
	* Sets the list cache `key` to `value`.
	*
	* @private
	* @name set
	* @memberOf ListCache
	* @param {string} key The key of the value to set.
	* @param {*} value The value to set.
	* @returns {Object} Returns the list cache instance.
	*/
	function listCacheSet(key, value) {
		var data = this.__data__, index = assocIndexOf(data, key);
		if (index < 0) {
			++this.size;
			data.push([key, value]);
		} else data[index][1] = value;
		return this;
	}
	module.exports = listCacheSet;
}));
var require__ListCache = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var listCacheClear = require__listCacheClear();
	var listCacheDelete = require__listCacheDelete();
	var listCacheGet = require__listCacheGet();
	var listCacheHas = require__listCacheHas();
	var listCacheSet = require__listCacheSet();
	/**
	* Creates an list cache object.
	*
	* @private
	* @constructor
	* @param {Array} [entries] The key-value pairs to cache.
	*/
	function ListCache(entries) {
		var index = -1, length = entries == null ? 0 : entries.length;
		this.clear();
		while (++index < length) {
			var entry = entries[index];
			this.set(entry[0], entry[1]);
		}
	}
	ListCache.prototype.clear = listCacheClear;
	ListCache.prototype["delete"] = listCacheDelete;
	ListCache.prototype.get = listCacheGet;
	ListCache.prototype.has = listCacheHas;
	ListCache.prototype.set = listCacheSet;
	module.exports = ListCache;
}));
var require__stackClear = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var ListCache = require__ListCache();
	/**
	* Removes all key-value entries from the stack.
	*
	* @private
	* @name clear
	* @memberOf Stack
	*/
	function stackClear() {
		this.__data__ = new ListCache();
		this.size = 0;
	}
	module.exports = stackClear;
}));
var require__stackDelete = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Removes `key` and its value from the stack.
	*
	* @private
	* @name delete
	* @memberOf Stack
	* @param {string} key The key of the value to remove.
	* @returns {boolean} Returns `true` if the entry was removed, else `false`.
	*/
	function stackDelete(key) {
		var data = this.__data__, result = data["delete"](key);
		this.size = data.size;
		return result;
	}
	module.exports = stackDelete;
}));
var require__stackGet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Gets the stack value for `key`.
	*
	* @private
	* @name get
	* @memberOf Stack
	* @param {string} key The key of the value to get.
	* @returns {*} Returns the entry value.
	*/
	function stackGet(key) {
		return this.__data__.get(key);
	}
	module.exports = stackGet;
}));
var require__stackHas = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Checks if a stack value for `key` exists.
	*
	* @private
	* @name has
	* @memberOf Stack
	* @param {string} key The key of the entry to check.
	* @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
	*/
	function stackHas(key) {
		return this.__data__.has(key);
	}
	module.exports = stackHas;
}));
var require_isObject = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Checks if `value` is the
	* [language type](http://www.ecma-international.org/ecma-262/7.0/#sec-ecmascript-language-types)
	* of `Object`. (e.g. arrays, functions, objects, regexes, `new Number(0)`, and `new String('')`)
	*
	* @static
	* @memberOf _
	* @since 0.1.0
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is an object, else `false`.
	* @example
	*
	* _.isObject({});
	* // => true
	*
	* _.isObject([1, 2, 3]);
	* // => true
	*
	* _.isObject(_.noop);
	* // => true
	*
	* _.isObject(null);
	* // => false
	*/
	function isObject(value) {
		var type = typeof value;
		return value != null && (type == "object" || type == "function");
	}
	module.exports = isObject;
}));
var require_isFunction = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGetTag = require__baseGetTag();
	var isObject = require_isObject();
	/** `Object#toString` result references. */
	var asyncTag = "[object AsyncFunction]";
	var funcTag = "[object Function]";
	var genTag = "[object GeneratorFunction]";
	var proxyTag = "[object Proxy]";
	/**
	* Checks if `value` is classified as a `Function` object.
	*
	* @static
	* @memberOf _
	* @since 0.1.0
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a function, else `false`.
	* @example
	*
	* _.isFunction(_);
	* // => true
	*
	* _.isFunction(/abc/);
	* // => false
	*/
	function isFunction(value) {
		if (!isObject(value)) return false;
		var tag = baseGetTag(value);
		return tag == funcTag || tag == genTag || tag == asyncTag || tag == proxyTag;
	}
	module.exports = isFunction;
}));
var require__coreJsData = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__root()["__core-js_shared__"];
}));
var require__isMasked = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var coreJsData = require__coreJsData();
	/** Used to detect methods masquerading as native. */
	var maskSrcKey = function() {
		var uid = /[^.]+$/.exec(coreJsData && coreJsData.keys && coreJsData.keys.IE_PROTO || "");
		return uid ? "Symbol(src)_1." + uid : "";
	}();
	/**
	* Checks if `func` has its source masked.
	*
	* @private
	* @param {Function} func The function to check.
	* @returns {boolean} Returns `true` if `func` is masked, else `false`.
	*/
	function isMasked(func) {
		return !!maskSrcKey && maskSrcKey in func;
	}
	module.exports = isMasked;
}));
var require__toSource = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used to resolve the decompiled source of functions. */
	var funcToString = Function.prototype.toString;
	/**
	* Converts `func` to its source code.
	*
	* @private
	* @param {Function} func The function to convert.
	* @returns {string} Returns the source code.
	*/
	function toSource(func) {
		if (func != null) {
			try {
				return funcToString.call(func);
			} catch (e) {}
			try {
				return func + "";
			} catch (e) {}
		}
		return "";
	}
	module.exports = toSource;
}));
var require__baseIsNative = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isFunction = require_isFunction();
	var isMasked = require__isMasked();
	var isObject = require_isObject();
	var toSource = require__toSource();
	/**
	* Used to match `RegExp`
	* [syntax characters](http://ecma-international.org/ecma-262/7.0/#sec-patterns).
	*/
	var reRegExpChar = /[\\^$.*+?()[\]{}|]/g;
	/** Used to detect host constructors (Safari). */
	var reIsHostCtor = /^\[object .+?Constructor\]$/;
	/** Used for built-in method references. */
	var funcProto = Function.prototype;
	var objectProto = Object.prototype;
	/** Used to resolve the decompiled source of functions. */
	var funcToString = funcProto.toString;
	/** Used to check objects for own properties. */
	var hasOwnProperty = objectProto.hasOwnProperty;
	/** Used to detect if a method is native. */
	var reIsNative = RegExp("^" + funcToString.call(hasOwnProperty).replace(reRegExpChar, "\\$&").replace(/hasOwnProperty|(function).*?(?=\\\()| for .+?(?=\\\])/g, "$1.*?") + "$");
	/**
	* The base implementation of `_.isNative` without bad shim checks.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a native function,
	*  else `false`.
	*/
	function baseIsNative(value) {
		if (!isObject(value) || isMasked(value)) return false;
		return (isFunction(value) ? reIsNative : reIsHostCtor).test(toSource(value));
	}
	module.exports = baseIsNative;
}));
var require__getValue = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Gets the value at `key` of `object`.
	*
	* @private
	* @param {Object} [object] The object to query.
	* @param {string} key The key of the property to get.
	* @returns {*} Returns the property value.
	*/
	function getValue(object, key) {
		return object == null ? void 0 : object[key];
	}
	module.exports = getValue;
}));
var require__getNative = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsNative = require__baseIsNative();
	var getValue = require__getValue();
	/**
	* Gets the native function at `key` of `object`.
	*
	* @private
	* @param {Object} object The object to query.
	* @param {string} key The key of the method to get.
	* @returns {*} Returns the function if it's native, else `undefined`.
	*/
	function getNative(object, key) {
		var value = getValue(object, key);
		return baseIsNative(value) ? value : void 0;
	}
	module.exports = getNative;
}));
var require__Map = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__getNative()(require__root(), "Map");
}));
var require__nativeCreate = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__getNative()(Object, "create");
}));
var require__hashClear = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var nativeCreate = require__nativeCreate();
	/**
	* Removes all key-value entries from the hash.
	*
	* @private
	* @name clear
	* @memberOf Hash
	*/
	function hashClear() {
		this.__data__ = nativeCreate ? nativeCreate(null) : {};
		this.size = 0;
	}
	module.exports = hashClear;
}));
var require__hashDelete = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Removes `key` and its value from the hash.
	*
	* @private
	* @name delete
	* @memberOf Hash
	* @param {Object} hash The hash to modify.
	* @param {string} key The key of the value to remove.
	* @returns {boolean} Returns `true` if the entry was removed, else `false`.
	*/
	function hashDelete(key) {
		var result = this.has(key) && delete this.__data__[key];
		this.size -= result ? 1 : 0;
		return result;
	}
	module.exports = hashDelete;
}));
var require__hashGet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var nativeCreate = require__nativeCreate();
	/** Used to stand-in for `undefined` hash values. */
	var HASH_UNDEFINED = "__lodash_hash_undefined__";
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* Gets the hash value for `key`.
	*
	* @private
	* @name get
	* @memberOf Hash
	* @param {string} key The key of the value to get.
	* @returns {*} Returns the entry value.
	*/
	function hashGet(key) {
		var data = this.__data__;
		if (nativeCreate) {
			var result = data[key];
			return result === HASH_UNDEFINED ? void 0 : result;
		}
		return hasOwnProperty.call(data, key) ? data[key] : void 0;
	}
	module.exports = hashGet;
}));
var require__hashHas = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var nativeCreate = require__nativeCreate();
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* Checks if a hash value for `key` exists.
	*
	* @private
	* @name has
	* @memberOf Hash
	* @param {string} key The key of the entry to check.
	* @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
	*/
	function hashHas(key) {
		var data = this.__data__;
		return nativeCreate ? data[key] !== void 0 : hasOwnProperty.call(data, key);
	}
	module.exports = hashHas;
}));
var require__hashSet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var nativeCreate = require__nativeCreate();
	/** Used to stand-in for `undefined` hash values. */
	var HASH_UNDEFINED = "__lodash_hash_undefined__";
	/**
	* Sets the hash `key` to `value`.
	*
	* @private
	* @name set
	* @memberOf Hash
	* @param {string} key The key of the value to set.
	* @param {*} value The value to set.
	* @returns {Object} Returns the hash instance.
	*/
	function hashSet(key, value) {
		var data = this.__data__;
		this.size += this.has(key) ? 0 : 1;
		data[key] = nativeCreate && value === void 0 ? HASH_UNDEFINED : value;
		return this;
	}
	module.exports = hashSet;
}));
var require__Hash = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var hashClear = require__hashClear();
	var hashDelete = require__hashDelete();
	var hashGet = require__hashGet();
	var hashHas = require__hashHas();
	var hashSet = require__hashSet();
	/**
	* Creates a hash object.
	*
	* @private
	* @constructor
	* @param {Array} [entries] The key-value pairs to cache.
	*/
	function Hash(entries) {
		var index = -1, length = entries == null ? 0 : entries.length;
		this.clear();
		while (++index < length) {
			var entry = entries[index];
			this.set(entry[0], entry[1]);
		}
	}
	Hash.prototype.clear = hashClear;
	Hash.prototype["delete"] = hashDelete;
	Hash.prototype.get = hashGet;
	Hash.prototype.has = hashHas;
	Hash.prototype.set = hashSet;
	module.exports = Hash;
}));
var require__mapCacheClear = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Hash = require__Hash();
	var ListCache = require__ListCache();
	var Map = require__Map();
	/**
	* Removes all key-value entries from the map.
	*
	* @private
	* @name clear
	* @memberOf MapCache
	*/
	function mapCacheClear() {
		this.size = 0;
		this.__data__ = {
			"hash": new Hash(),
			"map": new (Map || ListCache)(),
			"string": new Hash()
		};
	}
	module.exports = mapCacheClear;
}));
var require__isKeyable = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Checks if `value` is suitable for use as unique object key.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is suitable, else `false`.
	*/
	function isKeyable(value) {
		var type = typeof value;
		return type == "string" || type == "number" || type == "symbol" || type == "boolean" ? value !== "__proto__" : value === null;
	}
	module.exports = isKeyable;
}));
var require__getMapData = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isKeyable = require__isKeyable();
	/**
	* Gets the data for `map`.
	*
	* @private
	* @param {Object} map The map to query.
	* @param {string} key The reference key.
	* @returns {*} Returns the map data.
	*/
	function getMapData(map, key) {
		var data = map.__data__;
		return isKeyable(key) ? data[typeof key == "string" ? "string" : "hash"] : data.map;
	}
	module.exports = getMapData;
}));
var require__mapCacheDelete = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var getMapData = require__getMapData();
	/**
	* Removes `key` and its value from the map.
	*
	* @private
	* @name delete
	* @memberOf MapCache
	* @param {string} key The key of the value to remove.
	* @returns {boolean} Returns `true` if the entry was removed, else `false`.
	*/
	function mapCacheDelete(key) {
		var result = getMapData(this, key)["delete"](key);
		this.size -= result ? 1 : 0;
		return result;
	}
	module.exports = mapCacheDelete;
}));
var require__mapCacheGet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var getMapData = require__getMapData();
	/**
	* Gets the map value for `key`.
	*
	* @private
	* @name get
	* @memberOf MapCache
	* @param {string} key The key of the value to get.
	* @returns {*} Returns the entry value.
	*/
	function mapCacheGet(key) {
		return getMapData(this, key).get(key);
	}
	module.exports = mapCacheGet;
}));
var require__mapCacheHas = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var getMapData = require__getMapData();
	/**
	* Checks if a map value for `key` exists.
	*
	* @private
	* @name has
	* @memberOf MapCache
	* @param {string} key The key of the entry to check.
	* @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
	*/
	function mapCacheHas(key) {
		return getMapData(this, key).has(key);
	}
	module.exports = mapCacheHas;
}));
var require__mapCacheSet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var getMapData = require__getMapData();
	/**
	* Sets the map `key` to `value`.
	*
	* @private
	* @name set
	* @memberOf MapCache
	* @param {string} key The key of the value to set.
	* @param {*} value The value to set.
	* @returns {Object} Returns the map cache instance.
	*/
	function mapCacheSet(key, value) {
		var data = getMapData(this, key), size = data.size;
		data.set(key, value);
		this.size += data.size == size ? 0 : 1;
		return this;
	}
	module.exports = mapCacheSet;
}));
var require__MapCache = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var mapCacheClear = require__mapCacheClear();
	var mapCacheDelete = require__mapCacheDelete();
	var mapCacheGet = require__mapCacheGet();
	var mapCacheHas = require__mapCacheHas();
	var mapCacheSet = require__mapCacheSet();
	/**
	* Creates a map cache object to store key-value pairs.
	*
	* @private
	* @constructor
	* @param {Array} [entries] The key-value pairs to cache.
	*/
	function MapCache(entries) {
		var index = -1, length = entries == null ? 0 : entries.length;
		this.clear();
		while (++index < length) {
			var entry = entries[index];
			this.set(entry[0], entry[1]);
		}
	}
	MapCache.prototype.clear = mapCacheClear;
	MapCache.prototype["delete"] = mapCacheDelete;
	MapCache.prototype.get = mapCacheGet;
	MapCache.prototype.has = mapCacheHas;
	MapCache.prototype.set = mapCacheSet;
	module.exports = MapCache;
}));
var require__stackSet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var ListCache = require__ListCache();
	var Map = require__Map();
	var MapCache = require__MapCache();
	/** Used as the size to enable large array optimizations. */
	var LARGE_ARRAY_SIZE = 200;
	/**
	* Sets the stack `key` to `value`.
	*
	* @private
	* @name set
	* @memberOf Stack
	* @param {string} key The key of the value to set.
	* @param {*} value The value to set.
	* @returns {Object} Returns the stack cache instance.
	*/
	function stackSet(key, value) {
		var data = this.__data__;
		if (data instanceof ListCache) {
			var pairs = data.__data__;
			if (!Map || pairs.length < LARGE_ARRAY_SIZE - 1) {
				pairs.push([key, value]);
				this.size = ++data.size;
				return this;
			}
			data = this.__data__ = new MapCache(pairs);
		}
		data.set(key, value);
		this.size = data.size;
		return this;
	}
	module.exports = stackSet;
}));
var require__Stack = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var ListCache = require__ListCache();
	var stackClear = require__stackClear();
	var stackDelete = require__stackDelete();
	var stackGet = require__stackGet();
	var stackHas = require__stackHas();
	var stackSet = require__stackSet();
	/**
	* Creates a stack cache object to store key-value pairs.
	*
	* @private
	* @constructor
	* @param {Array} [entries] The key-value pairs to cache.
	*/
	function Stack(entries) {
		var data = this.__data__ = new ListCache(entries);
		this.size = data.size;
	}
	Stack.prototype.clear = stackClear;
	Stack.prototype["delete"] = stackDelete;
	Stack.prototype.get = stackGet;
	Stack.prototype.has = stackHas;
	Stack.prototype.set = stackSet;
	module.exports = Stack;
}));
var require__setCacheAdd = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used to stand-in for `undefined` hash values. */
	var HASH_UNDEFINED = "__lodash_hash_undefined__";
	/**
	* Adds `value` to the array cache.
	*
	* @private
	* @name add
	* @memberOf SetCache
	* @alias push
	* @param {*} value The value to cache.
	* @returns {Object} Returns the cache instance.
	*/
	function setCacheAdd(value) {
		this.__data__.set(value, HASH_UNDEFINED);
		return this;
	}
	module.exports = setCacheAdd;
}));
var require__setCacheHas = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Checks if `value` is in the array cache.
	*
	* @private
	* @name has
	* @memberOf SetCache
	* @param {*} value The value to search for.
	* @returns {boolean} Returns `true` if `value` is found, else `false`.
	*/
	function setCacheHas(value) {
		return this.__data__.has(value);
	}
	module.exports = setCacheHas;
}));
var require__SetCache = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var MapCache = require__MapCache();
	var setCacheAdd = require__setCacheAdd();
	var setCacheHas = require__setCacheHas();
	/**
	*
	* Creates an array cache object to store unique values.
	*
	* @private
	* @constructor
	* @param {Array} [values] The values to cache.
	*/
	function SetCache(values) {
		var index = -1, length = values == null ? 0 : values.length;
		this.__data__ = new MapCache();
		while (++index < length) this.add(values[index]);
	}
	SetCache.prototype.add = SetCache.prototype.push = setCacheAdd;
	SetCache.prototype.has = setCacheHas;
	module.exports = SetCache;
}));
var require__arraySome = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* A specialized version of `_.some` for arrays without support for iteratee
	* shorthands.
	*
	* @private
	* @param {Array} [array] The array to iterate over.
	* @param {Function} predicate The function invoked per iteration.
	* @returns {boolean} Returns `true` if any element passes the predicate check,
	*  else `false`.
	*/
	function arraySome(array, predicate) {
		var index = -1, length = array == null ? 0 : array.length;
		while (++index < length) if (predicate(array[index], index, array)) return true;
		return false;
	}
	module.exports = arraySome;
}));
var require__cacheHas = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Checks if a `cache` value for `key` exists.
	*
	* @private
	* @param {Object} cache The cache to query.
	* @param {string} key The key of the entry to check.
	* @returns {boolean} Returns `true` if an entry for `key` exists, else `false`.
	*/
	function cacheHas(cache, key) {
		return cache.has(key);
	}
	module.exports = cacheHas;
}));
var require__equalArrays = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var SetCache = require__SetCache();
	var arraySome = require__arraySome();
	var cacheHas = require__cacheHas();
	/** Used to compose bitmasks for value comparisons. */
	var COMPARE_PARTIAL_FLAG = 1;
	var COMPARE_UNORDERED_FLAG = 2;
	/**
	* A specialized version of `baseIsEqualDeep` for arrays with support for
	* partial deep comparisons.
	*
	* @private
	* @param {Array} array The array to compare.
	* @param {Array} other The other array to compare.
	* @param {number} bitmask The bitmask flags. See `baseIsEqual` for more details.
	* @param {Function} customizer The function to customize comparisons.
	* @param {Function} equalFunc The function to determine equivalents of values.
	* @param {Object} stack Tracks traversed `array` and `other` objects.
	* @returns {boolean} Returns `true` if the arrays are equivalent, else `false`.
	*/
	function equalArrays(array, other, bitmask, customizer, equalFunc, stack) {
		var isPartial = bitmask & COMPARE_PARTIAL_FLAG, arrLength = array.length, othLength = other.length;
		if (arrLength != othLength && !(isPartial && othLength > arrLength)) return false;
		var arrStacked = stack.get(array);
		var othStacked = stack.get(other);
		if (arrStacked && othStacked) return arrStacked == other && othStacked == array;
		var index = -1, result = true, seen = bitmask & COMPARE_UNORDERED_FLAG ? new SetCache() : void 0;
		stack.set(array, other);
		stack.set(other, array);
		while (++index < arrLength) {
			var arrValue = array[index], othValue = other[index];
			if (customizer) var compared = isPartial ? customizer(othValue, arrValue, index, other, array, stack) : customizer(arrValue, othValue, index, array, other, stack);
			if (compared !== void 0) {
				if (compared) continue;
				result = false;
				break;
			}
			if (seen) {
				if (!arraySome(other, function(othValue, othIndex) {
					if (!cacheHas(seen, othIndex) && (arrValue === othValue || equalFunc(arrValue, othValue, bitmask, customizer, stack))) return seen.push(othIndex);
				})) {
					result = false;
					break;
				}
			} else if (!(arrValue === othValue || equalFunc(arrValue, othValue, bitmask, customizer, stack))) {
				result = false;
				break;
			}
		}
		stack["delete"](array);
		stack["delete"](other);
		return result;
	}
	module.exports = equalArrays;
}));
var require__Uint8Array = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__root().Uint8Array;
}));
var require__mapToArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Converts `map` to its key-value pairs.
	*
	* @private
	* @param {Object} map The map to convert.
	* @returns {Array} Returns the key-value pairs.
	*/
	function mapToArray(map) {
		var index = -1, result = Array(map.size);
		map.forEach(function(value, key) {
			result[++index] = [key, value];
		});
		return result;
	}
	module.exports = mapToArray;
}));
var require__setToArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Converts `set` to an array of its values.
	*
	* @private
	* @param {Object} set The set to convert.
	* @returns {Array} Returns the values.
	*/
	function setToArray(set) {
		var index = -1, result = Array(set.size);
		set.forEach(function(value) {
			result[++index] = value;
		});
		return result;
	}
	module.exports = setToArray;
}));
var require__equalByTag = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Symbol = require__Symbol();
	var Uint8Array = require__Uint8Array();
	var eq = require_eq();
	var equalArrays = require__equalArrays();
	var mapToArray = require__mapToArray();
	var setToArray = require__setToArray();
	/** Used to compose bitmasks for value comparisons. */
	var COMPARE_PARTIAL_FLAG = 1;
	var COMPARE_UNORDERED_FLAG = 2;
	/** `Object#toString` result references. */
	var boolTag = "[object Boolean]";
	var dateTag = "[object Date]";
	var errorTag = "[object Error]";
	var mapTag = "[object Map]";
	var numberTag = "[object Number]";
	var regexpTag = "[object RegExp]";
	var setTag = "[object Set]";
	var stringTag = "[object String]";
	var symbolTag = "[object Symbol]";
	var arrayBufferTag = "[object ArrayBuffer]";
	var dataViewTag = "[object DataView]";
	/** Used to convert symbols to primitives and strings. */
	var symbolProto = Symbol ? Symbol.prototype : void 0;
	var symbolValueOf = symbolProto ? symbolProto.valueOf : void 0;
	/**
	* A specialized version of `baseIsEqualDeep` for comparing objects of
	* the same `toStringTag`.
	*
	* **Note:** This function only supports comparing values with tags of
	* `Boolean`, `Date`, `Error`, `Number`, `RegExp`, or `String`.
	*
	* @private
	* @param {Object} object The object to compare.
	* @param {Object} other The other object to compare.
	* @param {string} tag The `toStringTag` of the objects to compare.
	* @param {number} bitmask The bitmask flags. See `baseIsEqual` for more details.
	* @param {Function} customizer The function to customize comparisons.
	* @param {Function} equalFunc The function to determine equivalents of values.
	* @param {Object} stack Tracks traversed `object` and `other` objects.
	* @returns {boolean} Returns `true` if the objects are equivalent, else `false`.
	*/
	function equalByTag(object, other, tag, bitmask, customizer, equalFunc, stack) {
		switch (tag) {
			case dataViewTag:
				if (object.byteLength != other.byteLength || object.byteOffset != other.byteOffset) return false;
				object = object.buffer;
				other = other.buffer;
			case arrayBufferTag:
				if (object.byteLength != other.byteLength || !equalFunc(new Uint8Array(object), new Uint8Array(other))) return false;
				return true;
			case boolTag:
			case dateTag:
			case numberTag: return eq(+object, +other);
			case errorTag: return object.name == other.name && object.message == other.message;
			case regexpTag:
			case stringTag: return object == other + "";
			case mapTag: var convert = mapToArray;
			case setTag:
				var isPartial = bitmask & COMPARE_PARTIAL_FLAG;
				convert || (convert = setToArray);
				if (object.size != other.size && !isPartial) return false;
				var stacked = stack.get(object);
				if (stacked) return stacked == other;
				bitmask |= COMPARE_UNORDERED_FLAG;
				stack.set(object, other);
				var result = equalArrays(convert(object), convert(other), bitmask, customizer, equalFunc, stack);
				stack["delete"](object);
				return result;
			case symbolTag: if (symbolValueOf) return symbolValueOf.call(object) == symbolValueOf.call(other);
		}
		return false;
	}
	module.exports = equalByTag;
}));
var require__arrayPush = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Appends the elements of `values` to `array`.
	*
	* @private
	* @param {Array} array The array to modify.
	* @param {Array} values The values to append.
	* @returns {Array} Returns `array`.
	*/
	function arrayPush(array, values) {
		var index = -1, length = values.length, offset = array.length;
		while (++index < length) array[offset + index] = values[index];
		return array;
	}
	module.exports = arrayPush;
}));
var require__baseGetAllKeys = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayPush = require__arrayPush();
	var isArray = require_isArray();
	/**
	* The base implementation of `getAllKeys` and `getAllKeysIn` which uses
	* `keysFunc` and `symbolsFunc` to get the enumerable property names and
	* symbols of `object`.
	*
	* @private
	* @param {Object} object The object to query.
	* @param {Function} keysFunc The function to get the keys of `object`.
	* @param {Function} symbolsFunc The function to get the symbols of `object`.
	* @returns {Array} Returns the array of property names and symbols.
	*/
	function baseGetAllKeys(object, keysFunc, symbolsFunc) {
		var result = keysFunc(object);
		return isArray(object) ? result : arrayPush(result, symbolsFunc(object));
	}
	module.exports = baseGetAllKeys;
}));
var require__arrayFilter = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* A specialized version of `_.filter` for arrays without support for
	* iteratee shorthands.
	*
	* @private
	* @param {Array} [array] The array to iterate over.
	* @param {Function} predicate The function invoked per iteration.
	* @returns {Array} Returns the new filtered array.
	*/
	function arrayFilter(array, predicate) {
		var index = -1, length = array == null ? 0 : array.length, resIndex = 0, result = [];
		while (++index < length) {
			var value = array[index];
			if (predicate(value, index, array)) result[resIndex++] = value;
		}
		return result;
	}
	module.exports = arrayFilter;
}));
var require_stubArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* This method returns a new empty array.
	*
	* @static
	* @memberOf _
	* @since 4.13.0
	* @category Util
	* @returns {Array} Returns the new empty array.
	* @example
	*
	* var arrays = _.times(2, _.stubArray);
	*
	* console.log(arrays);
	* // => [[], []]
	*
	* console.log(arrays[0] === arrays[1]);
	* // => false
	*/
	function stubArray() {
		return [];
	}
	module.exports = stubArray;
}));
var require__getSymbols = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayFilter = require__arrayFilter();
	var stubArray = require_stubArray();
	/** Built-in value references. */
	var propertyIsEnumerable = Object.prototype.propertyIsEnumerable;
	var nativeGetSymbols = Object.getOwnPropertySymbols;
	module.exports = !nativeGetSymbols ? stubArray : function(object) {
		if (object == null) return [];
		object = Object(object);
		return arrayFilter(nativeGetSymbols(object), function(symbol) {
			return propertyIsEnumerable.call(object, symbol);
		});
	};
}));
var require__baseTimes = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* The base implementation of `_.times` without support for iteratee shorthands
	* or max array length checks.
	*
	* @private
	* @param {number} n The number of times to invoke `iteratee`.
	* @param {Function} iteratee The function invoked per iteration.
	* @returns {Array} Returns the array of results.
	*/
	function baseTimes(n, iteratee) {
		var index = -1, result = Array(n);
		while (++index < n) result[index] = iteratee(index);
		return result;
	}
	module.exports = baseTimes;
}));
var require__baseIsArguments = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGetTag = require__baseGetTag();
	var isObjectLike = require_isObjectLike();
	/** `Object#toString` result references. */
	var argsTag = "[object Arguments]";
	/**
	* The base implementation of `_.isArguments`.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is an `arguments` object,
	*/
	function baseIsArguments(value) {
		return isObjectLike(value) && baseGetTag(value) == argsTag;
	}
	module.exports = baseIsArguments;
}));
var require_isArguments = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsArguments = require__baseIsArguments();
	var isObjectLike = require_isObjectLike();
	/** Used for built-in method references. */
	var objectProto = Object.prototype;
	/** Used to check objects for own properties. */
	var hasOwnProperty = objectProto.hasOwnProperty;
	/** Built-in value references. */
	var propertyIsEnumerable = objectProto.propertyIsEnumerable;
	module.exports = baseIsArguments(function() {
		return arguments;
	}()) ? baseIsArguments : function(value) {
		return isObjectLike(value) && hasOwnProperty.call(value, "callee") && !propertyIsEnumerable.call(value, "callee");
	};
}));
var require_stubFalse = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* This method returns `false`.
	*
	* @static
	* @memberOf _
	* @since 4.13.0
	* @category Util
	* @returns {boolean} Returns `false`.
	* @example
	*
	* _.times(2, _.stubFalse);
	* // => [false, false]
	*/
	function stubFalse() {
		return false;
	}
	module.exports = stubFalse;
}));
var require_isBuffer = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var root = require__root();
	var stubFalse = require_stubFalse();
	/** Detect free variable `exports`. */
	var freeExports = typeof exports == "object" && exports && !exports.nodeType && exports;
	/** Detect free variable `module`. */
	var freeModule = freeExports && typeof module == "object" && module && !module.nodeType && module;
	/** Built-in value references. */
	var Buffer = freeModule && freeModule.exports === freeExports ? root.Buffer : void 0;
	module.exports = (Buffer ? Buffer.isBuffer : void 0) || stubFalse;
}));
var require__isIndex = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used as references for various `Number` constants. */
	var MAX_SAFE_INTEGER = 9007199254740991;
	/** Used to detect unsigned integer values. */
	var reIsUint = /^(?:0|[1-9]\d*)$/;
	/**
	* Checks if `value` is a valid array-like index.
	*
	* @private
	* @param {*} value The value to check.
	* @param {number} [length=MAX_SAFE_INTEGER] The upper bounds of a valid index.
	* @returns {boolean} Returns `true` if `value` is a valid index, else `false`.
	*/
	function isIndex(value, length) {
		var type = typeof value;
		length = length == null ? MAX_SAFE_INTEGER : length;
		return !!length && (type == "number" || type != "symbol" && reIsUint.test(value)) && value > -1 && value % 1 == 0 && value < length;
	}
	module.exports = isIndex;
}));
var require_isLength = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used as references for various `Number` constants. */
	var MAX_SAFE_INTEGER = 9007199254740991;
	/**
	* Checks if `value` is a valid array-like length.
	*
	* **Note:** This method is loosely based on
	* [`ToLength`](http://ecma-international.org/ecma-262/7.0/#sec-tolength).
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a valid length, else `false`.
	* @example
	*
	* _.isLength(3);
	* // => true
	*
	* _.isLength(Number.MIN_VALUE);
	* // => false
	*
	* _.isLength(Infinity);
	* // => false
	*
	* _.isLength('3');
	* // => false
	*/
	function isLength(value) {
		return typeof value == "number" && value > -1 && value % 1 == 0 && value <= MAX_SAFE_INTEGER;
	}
	module.exports = isLength;
}));
var require__baseIsTypedArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGetTag = require__baseGetTag();
	var isLength = require_isLength();
	var isObjectLike = require_isObjectLike();
	/** `Object#toString` result references. */
	var argsTag = "[object Arguments]";
	var arrayTag = "[object Array]";
	var boolTag = "[object Boolean]";
	var dateTag = "[object Date]";
	var errorTag = "[object Error]";
	var funcTag = "[object Function]";
	var mapTag = "[object Map]";
	var numberTag = "[object Number]";
	var objectTag = "[object Object]";
	var regexpTag = "[object RegExp]";
	var setTag = "[object Set]";
	var stringTag = "[object String]";
	var weakMapTag = "[object WeakMap]";
	var arrayBufferTag = "[object ArrayBuffer]";
	var dataViewTag = "[object DataView]";
	var float32Tag = "[object Float32Array]";
	var float64Tag = "[object Float64Array]";
	var int8Tag = "[object Int8Array]";
	var int16Tag = "[object Int16Array]";
	var int32Tag = "[object Int32Array]";
	var uint8Tag = "[object Uint8Array]";
	var uint8ClampedTag = "[object Uint8ClampedArray]";
	var uint16Tag = "[object Uint16Array]";
	var uint32Tag = "[object Uint32Array]";
	/** Used to identify `toStringTag` values of typed arrays. */
	var typedArrayTags = {};
	typedArrayTags[float32Tag] = typedArrayTags[float64Tag] = typedArrayTags[int8Tag] = typedArrayTags[int16Tag] = typedArrayTags[int32Tag] = typedArrayTags[uint8Tag] = typedArrayTags[uint8ClampedTag] = typedArrayTags[uint16Tag] = typedArrayTags[uint32Tag] = true;
	typedArrayTags[argsTag] = typedArrayTags[arrayTag] = typedArrayTags[arrayBufferTag] = typedArrayTags[boolTag] = typedArrayTags[dataViewTag] = typedArrayTags[dateTag] = typedArrayTags[errorTag] = typedArrayTags[funcTag] = typedArrayTags[mapTag] = typedArrayTags[numberTag] = typedArrayTags[objectTag] = typedArrayTags[regexpTag] = typedArrayTags[setTag] = typedArrayTags[stringTag] = typedArrayTags[weakMapTag] = false;
	/**
	* The base implementation of `_.isTypedArray` without Node.js optimizations.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a typed array, else `false`.
	*/
	function baseIsTypedArray(value) {
		return isObjectLike(value) && isLength(value.length) && !!typedArrayTags[baseGetTag(value)];
	}
	module.exports = baseIsTypedArray;
}));
var require__baseUnary = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* The base implementation of `_.unary` without support for storing metadata.
	*
	* @private
	* @param {Function} func The function to cap arguments for.
	* @returns {Function} Returns the new capped function.
	*/
	function baseUnary(func) {
		return function(value) {
			return func(value);
		};
	}
	module.exports = baseUnary;
}));
var require__nodeUtil = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var freeGlobal = require__freeGlobal();
	/** Detect free variable `exports`. */
	var freeExports = typeof exports == "object" && exports && !exports.nodeType && exports;
	/** Detect free variable `module`. */
	var freeModule = freeExports && typeof module == "object" && module && !module.nodeType && module;
	/** Detect free variable `process` from Node.js. */
	var freeProcess = freeModule && freeModule.exports === freeExports && freeGlobal.process;
	module.exports = function() {
		try {
			var types = freeModule && freeModule.require && freeModule.require("util").types;
			if (types) return types;
			return freeProcess && freeProcess.binding && freeProcess.binding("util");
		} catch (e) {}
	}();
}));
var require_isTypedArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsTypedArray = require__baseIsTypedArray();
	var baseUnary = require__baseUnary();
	var nodeUtil = require__nodeUtil();
	var nodeIsTypedArray = nodeUtil && nodeUtil.isTypedArray;
	module.exports = nodeIsTypedArray ? baseUnary(nodeIsTypedArray) : baseIsTypedArray;
}));
var require__arrayLikeKeys = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseTimes = require__baseTimes();
	var isArguments = require_isArguments();
	var isArray = require_isArray();
	var isBuffer = require_isBuffer();
	var isIndex = require__isIndex();
	var isTypedArray = require_isTypedArray();
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* Creates an array of the enumerable property names of the array-like `value`.
	*
	* @private
	* @param {*} value The value to query.
	* @param {boolean} inherited Specify returning inherited property names.
	* @returns {Array} Returns the array of property names.
	*/
	function arrayLikeKeys(value, inherited) {
		var isArr = isArray(value), isArg = !isArr && isArguments(value), isBuff = !isArr && !isArg && isBuffer(value), isType = !isArr && !isArg && !isBuff && isTypedArray(value), skipIndexes = isArr || isArg || isBuff || isType, result = skipIndexes ? baseTimes(value.length, String) : [], length = result.length;
		for (var key in value) if ((inherited || hasOwnProperty.call(value, key)) && !(skipIndexes && (key == "length" || isBuff && (key == "offset" || key == "parent") || isType && (key == "buffer" || key == "byteLength" || key == "byteOffset") || isIndex(key, length)))) result.push(key);
		return result;
	}
	module.exports = arrayLikeKeys;
}));
var require__isPrototype = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used for built-in method references. */
	var objectProto = Object.prototype;
	/**
	* Checks if `value` is likely a prototype object.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a prototype, else `false`.
	*/
	function isPrototype(value) {
		var Ctor = value && value.constructor;
		return value === (typeof Ctor == "function" && Ctor.prototype || objectProto);
	}
	module.exports = isPrototype;
}));
var require__nativeKeys = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__overArg()(Object.keys, Object);
}));
var require__baseKeys = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isPrototype = require__isPrototype();
	var nativeKeys = require__nativeKeys();
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* The base implementation of `_.keys` which doesn't treat sparse arrays as dense.
	*
	* @private
	* @param {Object} object The object to query.
	* @returns {Array} Returns the array of property names.
	*/
	function baseKeys(object) {
		if (!isPrototype(object)) return nativeKeys(object);
		var result = [];
		for (var key in Object(object)) if (hasOwnProperty.call(object, key) && key != "constructor") result.push(key);
		return result;
	}
	module.exports = baseKeys;
}));
var require_isArrayLike = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isFunction = require_isFunction();
	var isLength = require_isLength();
	/**
	* Checks if `value` is array-like. A value is considered array-like if it's
	* not a function and has a `value.length` that's an integer greater than or
	* equal to `0` and less than or equal to `Number.MAX_SAFE_INTEGER`.
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is array-like, else `false`.
	* @example
	*
	* _.isArrayLike([1, 2, 3]);
	* // => true
	*
	* _.isArrayLike(document.body.children);
	* // => true
	*
	* _.isArrayLike('abc');
	* // => true
	*
	* _.isArrayLike(_.noop);
	* // => false
	*/
	function isArrayLike(value) {
		return value != null && isLength(value.length) && !isFunction(value);
	}
	module.exports = isArrayLike;
}));
var require_keys = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayLikeKeys = require__arrayLikeKeys();
	var baseKeys = require__baseKeys();
	var isArrayLike = require_isArrayLike();
	/**
	* Creates an array of the own enumerable property names of `object`.
	*
	* **Note:** Non-object values are coerced to objects. See the
	* [ES spec](http://ecma-international.org/ecma-262/7.0/#sec-object.keys)
	* for more details.
	*
	* @static
	* @since 0.1.0
	* @memberOf _
	* @category Object
	* @param {Object} object The object to query.
	* @returns {Array} Returns the array of property names.
	* @example
	*
	* function Foo() {
	*   this.a = 1;
	*   this.b = 2;
	* }
	*
	* Foo.prototype.c = 3;
	*
	* _.keys(new Foo);
	* // => ['a', 'b'] (iteration order is not guaranteed)
	*
	* _.keys('hi');
	* // => ['0', '1']
	*/
	function keys(object) {
		return isArrayLike(object) ? arrayLikeKeys(object) : baseKeys(object);
	}
	module.exports = keys;
}));
var require__getAllKeys = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGetAllKeys = require__baseGetAllKeys();
	var getSymbols = require__getSymbols();
	var keys = require_keys();
	/**
	* Creates an array of own enumerable property names and symbols of `object`.
	*
	* @private
	* @param {Object} object The object to query.
	* @returns {Array} Returns the array of property names and symbols.
	*/
	function getAllKeys(object) {
		return baseGetAllKeys(object, keys, getSymbols);
	}
	module.exports = getAllKeys;
}));
var require__equalObjects = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var getAllKeys = require__getAllKeys();
	/** Used to compose bitmasks for value comparisons. */
	var COMPARE_PARTIAL_FLAG = 1;
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* A specialized version of `baseIsEqualDeep` for objects with support for
	* partial deep comparisons.
	*
	* @private
	* @param {Object} object The object to compare.
	* @param {Object} other The other object to compare.
	* @param {number} bitmask The bitmask flags. See `baseIsEqual` for more details.
	* @param {Function} customizer The function to customize comparisons.
	* @param {Function} equalFunc The function to determine equivalents of values.
	* @param {Object} stack Tracks traversed `object` and `other` objects.
	* @returns {boolean} Returns `true` if the objects are equivalent, else `false`.
	*/
	function equalObjects(object, other, bitmask, customizer, equalFunc, stack) {
		var isPartial = bitmask & COMPARE_PARTIAL_FLAG, objProps = getAllKeys(object), objLength = objProps.length;
		if (objLength != getAllKeys(other).length && !isPartial) return false;
		var index = objLength;
		while (index--) {
			var key = objProps[index];
			if (!(isPartial ? key in other : hasOwnProperty.call(other, key))) return false;
		}
		var objStacked = stack.get(object);
		var othStacked = stack.get(other);
		if (objStacked && othStacked) return objStacked == other && othStacked == object;
		var result = true;
		stack.set(object, other);
		stack.set(other, object);
		var skipCtor = isPartial;
		while (++index < objLength) {
			key = objProps[index];
			var objValue = object[key], othValue = other[key];
			if (customizer) var compared = isPartial ? customizer(othValue, objValue, key, other, object, stack) : customizer(objValue, othValue, key, object, other, stack);
			if (!(compared === void 0 ? objValue === othValue || equalFunc(objValue, othValue, bitmask, customizer, stack) : compared)) {
				result = false;
				break;
			}
			skipCtor || (skipCtor = key == "constructor");
		}
		if (result && !skipCtor) {
			var objCtor = object.constructor, othCtor = other.constructor;
			if (objCtor != othCtor && "constructor" in object && "constructor" in other && !(typeof objCtor == "function" && objCtor instanceof objCtor && typeof othCtor == "function" && othCtor instanceof othCtor)) result = false;
		}
		stack["delete"](object);
		stack["delete"](other);
		return result;
	}
	module.exports = equalObjects;
}));
var require__DataView = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__getNative()(require__root(), "DataView");
}));
var require__Promise = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__getNative()(require__root(), "Promise");
}));
var require__Set = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__getNative()(require__root(), "Set");
}));
var require__WeakMap = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__getNative()(require__root(), "WeakMap");
}));
var require__getTag = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var DataView = require__DataView();
	var Map = require__Map();
	var Promise = require__Promise();
	var Set = require__Set();
	var WeakMap = require__WeakMap();
	var baseGetTag = require__baseGetTag();
	var toSource = require__toSource();
	/** `Object#toString` result references. */
	var mapTag = "[object Map]";
	var objectTag = "[object Object]";
	var promiseTag = "[object Promise]";
	var setTag = "[object Set]";
	var weakMapTag = "[object WeakMap]";
	var dataViewTag = "[object DataView]";
	/** Used to detect maps, sets, and weakmaps. */
	var dataViewCtorString = toSource(DataView);
	var mapCtorString = toSource(Map);
	var promiseCtorString = toSource(Promise);
	var setCtorString = toSource(Set);
	var weakMapCtorString = toSource(WeakMap);
	/**
	* Gets the `toStringTag` of `value`.
	*
	* @private
	* @param {*} value The value to query.
	* @returns {string} Returns the `toStringTag`.
	*/
	var getTag = baseGetTag;
	if (DataView && getTag(new DataView(/* @__PURE__ */ new ArrayBuffer(1))) != dataViewTag || Map && getTag(new Map()) != mapTag || Promise && getTag(Promise.resolve()) != promiseTag || Set && getTag(new Set()) != setTag || WeakMap && getTag(new WeakMap()) != weakMapTag) getTag = function(value) {
		var result = baseGetTag(value), Ctor = result == objectTag ? value.constructor : void 0, ctorString = Ctor ? toSource(Ctor) : "";
		if (ctorString) switch (ctorString) {
			case dataViewCtorString: return dataViewTag;
			case mapCtorString: return mapTag;
			case promiseCtorString: return promiseTag;
			case setCtorString: return setTag;
			case weakMapCtorString: return weakMapTag;
		}
		return result;
	};
	module.exports = getTag;
}));
var require__baseIsEqualDeep = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Stack = require__Stack();
	var equalArrays = require__equalArrays();
	var equalByTag = require__equalByTag();
	var equalObjects = require__equalObjects();
	var getTag = require__getTag();
	var isArray = require_isArray();
	var isBuffer = require_isBuffer();
	var isTypedArray = require_isTypedArray();
	/** Used to compose bitmasks for value comparisons. */
	var COMPARE_PARTIAL_FLAG = 1;
	/** `Object#toString` result references. */
	var argsTag = "[object Arguments]";
	var arrayTag = "[object Array]";
	var objectTag = "[object Object]";
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* A specialized version of `baseIsEqual` for arrays and objects which performs
	* deep comparisons and tracks traversed objects enabling objects with circular
	* references to be compared.
	*
	* @private
	* @param {Object} object The object to compare.
	* @param {Object} other The other object to compare.
	* @param {number} bitmask The bitmask flags. See `baseIsEqual` for more details.
	* @param {Function} customizer The function to customize comparisons.
	* @param {Function} equalFunc The function to determine equivalents of values.
	* @param {Object} [stack] Tracks traversed `object` and `other` objects.
	* @returns {boolean} Returns `true` if the objects are equivalent, else `false`.
	*/
	function baseIsEqualDeep(object, other, bitmask, customizer, equalFunc, stack) {
		var objIsArr = isArray(object), othIsArr = isArray(other), objTag = objIsArr ? arrayTag : getTag(object), othTag = othIsArr ? arrayTag : getTag(other);
		objTag = objTag == argsTag ? objectTag : objTag;
		othTag = othTag == argsTag ? objectTag : othTag;
		var objIsObj = objTag == objectTag, othIsObj = othTag == objectTag, isSameTag = objTag == othTag;
		if (isSameTag && isBuffer(object)) {
			if (!isBuffer(other)) return false;
			objIsArr = true;
			objIsObj = false;
		}
		if (isSameTag && !objIsObj) {
			stack || (stack = new Stack());
			return objIsArr || isTypedArray(object) ? equalArrays(object, other, bitmask, customizer, equalFunc, stack) : equalByTag(object, other, objTag, bitmask, customizer, equalFunc, stack);
		}
		if (!(bitmask & COMPARE_PARTIAL_FLAG)) {
			var objIsWrapped = objIsObj && hasOwnProperty.call(object, "__wrapped__"), othIsWrapped = othIsObj && hasOwnProperty.call(other, "__wrapped__");
			if (objIsWrapped || othIsWrapped) {
				var objUnwrapped = objIsWrapped ? object.value() : object, othUnwrapped = othIsWrapped ? other.value() : other;
				stack || (stack = new Stack());
				return equalFunc(objUnwrapped, othUnwrapped, bitmask, customizer, stack);
			}
		}
		if (!isSameTag) return false;
		stack || (stack = new Stack());
		return equalObjects(object, other, bitmask, customizer, equalFunc, stack);
	}
	module.exports = baseIsEqualDeep;
}));
var require__baseIsEqual = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsEqualDeep = require__baseIsEqualDeep();
	var isObjectLike = require_isObjectLike();
	/**
	* The base implementation of `_.isEqual` which supports partial comparisons
	* and tracks traversed objects.
	*
	* @private
	* @param {*} value The value to compare.
	* @param {*} other The other value to compare.
	* @param {boolean} bitmask The bitmask flags.
	*  1 - Unordered comparison
	*  2 - Partial comparison
	* @param {Function} [customizer] The function to customize comparisons.
	* @param {Object} [stack] Tracks traversed `value` and `other` objects.
	* @returns {boolean} Returns `true` if the values are equivalent, else `false`.
	*/
	function baseIsEqual(value, other, bitmask, customizer, stack) {
		if (value === other) return true;
		if (value == null || other == null || !isObjectLike(value) && !isObjectLike(other)) return value !== value && other !== other;
		return baseIsEqualDeep(value, other, bitmask, customizer, baseIsEqual, stack);
	}
	module.exports = baseIsEqual;
}));
var require__baseIsMatch = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Stack = require__Stack();
	var baseIsEqual = require__baseIsEqual();
	/** Used to compose bitmasks for value comparisons. */
	var COMPARE_PARTIAL_FLAG = 1;
	var COMPARE_UNORDERED_FLAG = 2;
	/**
	* The base implementation of `_.isMatch` without support for iteratee shorthands.
	*
	* @private
	* @param {Object} object The object to inspect.
	* @param {Object} source The object of property values to match.
	* @param {Array} matchData The property names, values, and compare flags to match.
	* @param {Function} [customizer] The function to customize comparisons.
	* @returns {boolean} Returns `true` if `object` is a match, else `false`.
	*/
	function baseIsMatch(object, source, matchData, customizer) {
		var index = matchData.length, length = index, noCustomizer = !customizer;
		if (object == null) return !length;
		object = Object(object);
		while (index--) {
			var data = matchData[index];
			if (noCustomizer && data[2] ? data[1] !== object[data[0]] : !(data[0] in object)) return false;
		}
		while (++index < length) {
			data = matchData[index];
			var key = data[0], objValue = object[key], srcValue = data[1];
			if (noCustomizer && data[2]) {
				if (objValue === void 0 && !(key in object)) return false;
			} else {
				var stack = new Stack();
				if (customizer) var result = customizer(objValue, srcValue, key, object, source, stack);
				if (!(result === void 0 ? baseIsEqual(srcValue, objValue, COMPARE_PARTIAL_FLAG | COMPARE_UNORDERED_FLAG, customizer, stack) : result)) return false;
			}
		}
		return true;
	}
	module.exports = baseIsMatch;
}));
var require__isStrictComparable = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isObject = require_isObject();
	/**
	* Checks if `value` is suitable for strict equality comparisons, i.e. `===`.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` if suitable for strict
	*  equality comparisons, else `false`.
	*/
	function isStrictComparable(value) {
		return value === value && !isObject(value);
	}
	module.exports = isStrictComparable;
}));
var require__getMatchData = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isStrictComparable = require__isStrictComparable();
	var keys = require_keys();
	/**
	* Gets the property names, values, and compare flags of `object`.
	*
	* @private
	* @param {Object} object The object to query.
	* @returns {Array} Returns the match data of `object`.
	*/
	function getMatchData(object) {
		var result = keys(object), length = result.length;
		while (length--) {
			var key = result[length], value = object[key];
			result[length] = [
				key,
				value,
				isStrictComparable(value)
			];
		}
		return result;
	}
	module.exports = getMatchData;
}));
var require__matchesStrictComparable = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* A specialized version of `matchesProperty` for source values suitable
	* for strict equality comparisons, i.e. `===`.
	*
	* @private
	* @param {string} key The key of the property to get.
	* @param {*} srcValue The value to match.
	* @returns {Function} Returns the new spec function.
	*/
	function matchesStrictComparable(key, srcValue) {
		return function(object) {
			if (object == null) return false;
			return object[key] === srcValue && (srcValue !== void 0 || key in Object(object));
		};
	}
	module.exports = matchesStrictComparable;
}));
var require__baseMatches = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsMatch = require__baseIsMatch();
	var getMatchData = require__getMatchData();
	var matchesStrictComparable = require__matchesStrictComparable();
	/**
	* The base implementation of `_.matches` which doesn't clone `source`.
	*
	* @private
	* @param {Object} source The object of property values to match.
	* @returns {Function} Returns the new spec function.
	*/
	function baseMatches(source) {
		var matchData = getMatchData(source);
		if (matchData.length == 1 && matchData[0][2]) return matchesStrictComparable(matchData[0][0], matchData[0][1]);
		return function(object) {
			return object === source || baseIsMatch(object, source, matchData);
		};
	}
	module.exports = baseMatches;
}));
var require_isSymbol = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGetTag = require__baseGetTag();
	var isObjectLike = require_isObjectLike();
	/** `Object#toString` result references. */
	var symbolTag = "[object Symbol]";
	/**
	* Checks if `value` is classified as a `Symbol` primitive or object.
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a symbol, else `false`.
	* @example
	*
	* _.isSymbol(Symbol.iterator);
	* // => true
	*
	* _.isSymbol('abc');
	* // => false
	*/
	function isSymbol(value) {
		return typeof value == "symbol" || isObjectLike(value) && baseGetTag(value) == symbolTag;
	}
	module.exports = isSymbol;
}));
var require__isKey = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isArray = require_isArray();
	var isSymbol = require_isSymbol();
	/** Used to match property names within property paths. */
	var reIsDeepProp = /\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/;
	var reIsPlainProp = /^\w*$/;
	/**
	* Checks if `value` is a property name and not a property path.
	*
	* @private
	* @param {*} value The value to check.
	* @param {Object} [object] The object to query keys on.
	* @returns {boolean} Returns `true` if `value` is a property name, else `false`.
	*/
	function isKey(value, object) {
		if (isArray(value)) return false;
		var type = typeof value;
		if (type == "number" || type == "symbol" || type == "boolean" || value == null || isSymbol(value)) return true;
		return reIsPlainProp.test(value) || !reIsDeepProp.test(value) || object != null && value in Object(object);
	}
	module.exports = isKey;
}));
var require_memoize = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var MapCache = require__MapCache();
	/** Error message constants. */
	var FUNC_ERROR_TEXT = "Expected a function";
	/**
	* Creates a function that memoizes the result of `func`. If `resolver` is
	* provided, it determines the cache key for storing the result based on the
	* arguments provided to the memoized function. By default, the first argument
	* provided to the memoized function is used as the map cache key. The `func`
	* is invoked with the `this` binding of the memoized function.
	*
	* **Note:** The cache is exposed as the `cache` property on the memoized
	* function. Its creation may be customized by replacing the `_.memoize.Cache`
	* constructor with one whose instances implement the
	* [`Map`](http://ecma-international.org/ecma-262/7.0/#sec-properties-of-the-map-prototype-object)
	* method interface of `clear`, `delete`, `get`, `has`, and `set`.
	*
	* @static
	* @memberOf _
	* @since 0.1.0
	* @category Function
	* @param {Function} func The function to have its output memoized.
	* @param {Function} [resolver] The function to resolve the cache key.
	* @returns {Function} Returns the new memoized function.
	* @example
	*
	* var object = { 'a': 1, 'b': 2 };
	* var other = { 'c': 3, 'd': 4 };
	*
	* var values = _.memoize(_.values);
	* values(object);
	* // => [1, 2]
	*
	* values(other);
	* // => [3, 4]
	*
	* object.a = 2;
	* values(object);
	* // => [1, 2]
	*
	* // Modify the result cache.
	* values.cache.set(object, ['a', 'b']);
	* values(object);
	* // => ['a', 'b']
	*
	* // Replace `_.memoize.Cache`.
	* _.memoize.Cache = WeakMap;
	*/
	function memoize(func, resolver) {
		if (typeof func != "function" || resolver != null && typeof resolver != "function") throw new TypeError(FUNC_ERROR_TEXT);
		var memoized = function() {
			var args = arguments, key = resolver ? resolver.apply(this, args) : args[0], cache = memoized.cache;
			if (cache.has(key)) return cache.get(key);
			var result = func.apply(this, args);
			memoized.cache = cache.set(key, result) || cache;
			return result;
		};
		memoized.cache = new (memoize.Cache || MapCache)();
		return memoized;
	}
	memoize.Cache = MapCache;
	module.exports = memoize;
}));
var require__memoizeCapped = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var memoize = require_memoize();
	/** Used as the maximum memoize cache size. */
	var MAX_MEMOIZE_SIZE = 500;
	/**
	* A specialized version of `_.memoize` which clears the memoized function's
	* cache when it exceeds `MAX_MEMOIZE_SIZE`.
	*
	* @private
	* @param {Function} func The function to have its output memoized.
	* @returns {Function} Returns the new memoized function.
	*/
	function memoizeCapped(func) {
		var result = memoize(func, function(key) {
			if (cache.size === MAX_MEMOIZE_SIZE) cache.clear();
			return key;
		});
		var cache = result.cache;
		return result;
	}
	module.exports = memoizeCapped;
}));
var require__stringToPath = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var memoizeCapped = require__memoizeCapped();
	/** Used to match property names within property paths. */
	var rePropName = /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;
	/** Used to match backslashes in property paths. */
	var reEscapeChar = /\\(\\)?/g;
	module.exports = memoizeCapped(function(string) {
		var result = [];
		if (string.charCodeAt(0) === 46) result.push("");
		string.replace(rePropName, function(match, number, quote, subString) {
			result.push(quote ? subString.replace(reEscapeChar, "$1") : number || match);
		});
		return result;
	});
}));
var require__baseToString = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Symbol = require__Symbol();
	var arrayMap = require__arrayMap();
	var isArray = require_isArray();
	var isSymbol = require_isSymbol();
	/** Used as references for various `Number` constants. */
	var INFINITY = 1 / 0;
	/** Used to convert symbols to primitives and strings. */
	var symbolProto = Symbol ? Symbol.prototype : void 0;
	var symbolToString = symbolProto ? symbolProto.toString : void 0;
	/**
	* The base implementation of `_.toString` which doesn't convert nullish
	* values to empty strings.
	*
	* @private
	* @param {*} value The value to process.
	* @returns {string} Returns the string.
	*/
	function baseToString(value) {
		if (typeof value == "string") return value;
		if (isArray(value)) return arrayMap(value, baseToString) + "";
		if (isSymbol(value)) return symbolToString ? symbolToString.call(value) : "";
		var result = value + "";
		return result == "0" && 1 / value == -INFINITY ? "-0" : result;
	}
	module.exports = baseToString;
}));
var require_toString = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseToString = require__baseToString();
	/**
	* Converts `value` to a string. An empty string is returned for `null`
	* and `undefined` values. The sign of `-0` is preserved.
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Lang
	* @param {*} value The value to convert.
	* @returns {string} Returns the converted string.
	* @example
	*
	* _.toString(null);
	* // => ''
	*
	* _.toString(-0);
	* // => '-0'
	*
	* _.toString([1, 2, 3]);
	* // => '1,2,3'
	*/
	function toString(value) {
		return value == null ? "" : baseToString(value);
	}
	module.exports = toString;
}));
var require__castPath = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isArray = require_isArray();
	var isKey = require__isKey();
	var stringToPath = require__stringToPath();
	var toString = require_toString();
	/**
	* Casts `value` to a path array if it's not one.
	*
	* @private
	* @param {*} value The value to inspect.
	* @param {Object} [object] The object to query keys on.
	* @returns {Array} Returns the cast property path array.
	*/
	function castPath(value, object) {
		if (isArray(value)) return value;
		return isKey(value, object) ? [value] : stringToPath(toString(value));
	}
	module.exports = castPath;
}));
var require__toKey = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isSymbol = require_isSymbol();
	/** Used as references for various `Number` constants. */
	var INFINITY = 1 / 0;
	/**
	* Converts `value` to a string key if it's not a string or symbol.
	*
	* @private
	* @param {*} value The value to inspect.
	* @returns {string|symbol} Returns the key.
	*/
	function toKey(value) {
		if (typeof value == "string" || isSymbol(value)) return value;
		var result = value + "";
		return result == "0" && 1 / value == -INFINITY ? "-0" : result;
	}
	module.exports = toKey;
}));
var require__baseGet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var castPath = require__castPath();
	var toKey = require__toKey();
	/**
	* The base implementation of `_.get` without support for default values.
	*
	* @private
	* @param {Object} object The object to query.
	* @param {Array|string} path The path of the property to get.
	* @returns {*} Returns the resolved value.
	*/
	function baseGet(object, path) {
		path = castPath(path, object);
		var index = 0, length = path.length;
		while (object != null && index < length) object = object[toKey(path[index++])];
		return index && index == length ? object : void 0;
	}
	module.exports = baseGet;
}));
var require_get = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGet = require__baseGet();
	/**
	* Gets the value at `path` of `object`. If the resolved value is
	* `undefined`, the `defaultValue` is returned in its place.
	*
	* @static
	* @memberOf _
	* @since 3.7.0
	* @category Object
	* @param {Object} object The object to query.
	* @param {Array|string} path The path of the property to get.
	* @param {*} [defaultValue] The value returned for `undefined` resolved values.
	* @returns {*} Returns the resolved value.
	* @example
	*
	* var object = { 'a': [{ 'b': { 'c': 3 } }] };
	*
	* _.get(object, 'a[0].b.c');
	* // => 3
	*
	* _.get(object, ['a', '0', 'b', 'c']);
	* // => 3
	*
	* _.get(object, 'a.b.c', 'default');
	* // => 'default'
	*/
	function get(object, path, defaultValue) {
		var result = object == null ? void 0 : baseGet(object, path);
		return result === void 0 ? defaultValue : result;
	}
	module.exports = get;
}));
var require__baseHasIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* The base implementation of `_.hasIn` without support for deep paths.
	*
	* @private
	* @param {Object} [object] The object to query.
	* @param {Array|string} key The key to check.
	* @returns {boolean} Returns `true` if `key` exists, else `false`.
	*/
	function baseHasIn(object, key) {
		return object != null && key in Object(object);
	}
	module.exports = baseHasIn;
}));
var require__hasPath = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var castPath = require__castPath();
	var isArguments = require_isArguments();
	var isArray = require_isArray();
	var isIndex = require__isIndex();
	var isLength = require_isLength();
	var toKey = require__toKey();
	/**
	* Checks if `path` exists on `object`.
	*
	* @private
	* @param {Object} object The object to query.
	* @param {Array|string} path The path to check.
	* @param {Function} hasFunc The function to check properties.
	* @returns {boolean} Returns `true` if `path` exists, else `false`.
	*/
	function hasPath(object, path, hasFunc) {
		path = castPath(path, object);
		var index = -1, length = path.length, result = false;
		while (++index < length) {
			var key = toKey(path[index]);
			if (!(result = object != null && hasFunc(object, key))) break;
			object = object[key];
		}
		if (result || ++index != length) return result;
		length = object == null ? 0 : object.length;
		return !!length && isLength(length) && isIndex(key, length) && (isArray(object) || isArguments(object));
	}
	module.exports = hasPath;
}));
var require_hasIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseHasIn = require__baseHasIn();
	var hasPath = require__hasPath();
	/**
	* Checks if `path` is a direct or inherited property of `object`.
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Object
	* @param {Object} object The object to query.
	* @param {Array|string} path The path to check.
	* @returns {boolean} Returns `true` if `path` exists, else `false`.
	* @example
	*
	* var object = _.create({ 'a': _.create({ 'b': 2 }) });
	*
	* _.hasIn(object, 'a');
	* // => true
	*
	* _.hasIn(object, 'a.b');
	* // => true
	*
	* _.hasIn(object, ['a', 'b']);
	* // => true
	*
	* _.hasIn(object, 'b');
	* // => false
	*/
	function hasIn(object, path) {
		return object != null && hasPath(object, path, baseHasIn);
	}
	module.exports = hasIn;
}));
var require__baseMatchesProperty = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsEqual = require__baseIsEqual();
	var get = require_get();
	var hasIn = require_hasIn();
	var isKey = require__isKey();
	var isStrictComparable = require__isStrictComparable();
	var matchesStrictComparable = require__matchesStrictComparable();
	var toKey = require__toKey();
	/** Used to compose bitmasks for value comparisons. */
	var COMPARE_PARTIAL_FLAG = 1;
	var COMPARE_UNORDERED_FLAG = 2;
	/**
	* The base implementation of `_.matchesProperty` which doesn't clone `srcValue`.
	*
	* @private
	* @param {string} path The path of the property to get.
	* @param {*} srcValue The value to match.
	* @returns {Function} Returns the new spec function.
	*/
	function baseMatchesProperty(path, srcValue) {
		if (isKey(path) && isStrictComparable(srcValue)) return matchesStrictComparable(toKey(path), srcValue);
		return function(object) {
			var objValue = get(object, path);
			return objValue === void 0 && objValue === srcValue ? hasIn(object, path) : baseIsEqual(srcValue, objValue, COMPARE_PARTIAL_FLAG | COMPARE_UNORDERED_FLAG);
		};
	}
	module.exports = baseMatchesProperty;
}));
var require_identity = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* This method returns the first argument it receives.
	*
	* @static
	* @since 0.1.0
	* @memberOf _
	* @category Util
	* @param {*} value Any value.
	* @returns {*} Returns `value`.
	* @example
	*
	* var object = { 'a': 1 };
	*
	* console.log(_.identity(object) === object);
	* // => true
	*/
	function identity(value) {
		return value;
	}
	module.exports = identity;
}));
var require__baseProperty = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* The base implementation of `_.property` without support for deep paths.
	*
	* @private
	* @param {string} key The key of the property to get.
	* @returns {Function} Returns the new accessor function.
	*/
	function baseProperty(key) {
		return function(object) {
			return object == null ? void 0 : object[key];
		};
	}
	module.exports = baseProperty;
}));
var require__basePropertyDeep = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGet = require__baseGet();
	/**
	* A specialized version of `baseProperty` which supports deep paths.
	*
	* @private
	* @param {Array|string} path The path of the property to get.
	* @returns {Function} Returns the new accessor function.
	*/
	function basePropertyDeep(path) {
		return function(object) {
			return baseGet(object, path);
		};
	}
	module.exports = basePropertyDeep;
}));
var require_property = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseProperty = require__baseProperty();
	var basePropertyDeep = require__basePropertyDeep();
	var isKey = require__isKey();
	var toKey = require__toKey();
	/**
	* Creates a function that returns the value at `path` of a given object.
	*
	* @static
	* @memberOf _
	* @since 2.4.0
	* @category Util
	* @param {Array|string} path The path of the property to get.
	* @returns {Function} Returns the new accessor function.
	* @example
	*
	* var objects = [
	*   { 'a': { 'b': 2 } },
	*   { 'a': { 'b': 1 } }
	* ];
	*
	* _.map(objects, _.property('a.b'));
	* // => [2, 1]
	*
	* _.map(_.sortBy(objects, _.property(['a', 'b'])), 'a.b');
	* // => [1, 2]
	*/
	function property(path) {
		return isKey(path) ? baseProperty(toKey(path)) : basePropertyDeep(path);
	}
	module.exports = property;
}));
var require__baseIteratee = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseMatches = require__baseMatches();
	var baseMatchesProperty = require__baseMatchesProperty();
	var identity = require_identity();
	var isArray = require_isArray();
	var property = require_property();
	/**
	* The base implementation of `_.iteratee`.
	*
	* @private
	* @param {*} [value=_.identity] The value to convert to an iteratee.
	* @returns {Function} Returns the iteratee.
	*/
	function baseIteratee(value) {
		if (typeof value == "function") return value;
		if (value == null) return identity;
		if (typeof value == "object") return isArray(value) ? baseMatchesProperty(value[0], value[1]) : baseMatches(value);
		return property(value);
	}
	module.exports = baseIteratee;
}));
var require__createBaseFor = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Creates a base function for methods like `_.forIn` and `_.forOwn`.
	*
	* @private
	* @param {boolean} [fromRight] Specify iterating from right to left.
	* @returns {Function} Returns the new base function.
	*/
	function createBaseFor(fromRight) {
		return function(object, iteratee, keysFunc) {
			var index = -1, iterable = Object(object), props = keysFunc(object), length = props.length;
			while (length--) {
				var key = props[fromRight ? length : ++index];
				if (iteratee(iterable[key], key, iterable) === false) break;
			}
			return object;
		};
	}
	module.exports = createBaseFor;
}));
var require__baseFor = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__createBaseFor()();
}));
var require__baseForOwn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseFor = require__baseFor();
	var keys = require_keys();
	/**
	* The base implementation of `_.forOwn` without support for iteratee shorthands.
	*
	* @private
	* @param {Object} object The object to iterate over.
	* @param {Function} iteratee The function invoked per iteration.
	* @returns {Object} Returns `object`.
	*/
	function baseForOwn(object, iteratee) {
		return object && baseFor(object, iteratee, keys);
	}
	module.exports = baseForOwn;
}));
var require__createBaseEach = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isArrayLike = require_isArrayLike();
	/**
	* Creates a `baseEach` or `baseEachRight` function.
	*
	* @private
	* @param {Function} eachFunc The function to iterate over a collection.
	* @param {boolean} [fromRight] Specify iterating from right to left.
	* @returns {Function} Returns the new base function.
	*/
	function createBaseEach(eachFunc, fromRight) {
		return function(collection, iteratee) {
			if (collection == null) return collection;
			if (!isArrayLike(collection)) return eachFunc(collection, iteratee);
			var length = collection.length, index = fromRight ? length : -1, iterable = Object(collection);
			while (fromRight ? index-- : ++index < length) if (iteratee(iterable[index], index, iterable) === false) break;
			return collection;
		};
	}
	module.exports = createBaseEach;
}));
var require__baseEach = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseForOwn = require__baseForOwn();
	module.exports = require__createBaseEach()(baseForOwn);
}));
var require__baseMap = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseEach = require__baseEach();
	var isArrayLike = require_isArrayLike();
	/**
	* The base implementation of `_.map` without support for iteratee shorthands.
	*
	* @private
	* @param {Array|Object} collection The collection to iterate over.
	* @param {Function} iteratee The function invoked per iteration.
	* @returns {Array} Returns the new mapped array.
	*/
	function baseMap(collection, iteratee) {
		var index = -1, result = isArrayLike(collection) ? Array(collection.length) : [];
		baseEach(collection, function(value, key, collection) {
			result[++index] = iteratee(value, key, collection);
		});
		return result;
	}
	module.exports = baseMap;
}));
var require_map = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayMap = require__arrayMap();
	var baseIteratee = require__baseIteratee();
	var baseMap = require__baseMap();
	var isArray = require_isArray();
	/**
	* Creates an array of values by running each element in `collection` thru
	* `iteratee`. The iteratee is invoked with three arguments:
	* (value, index|key, collection).
	*
	* Many lodash methods are guarded to work as iteratees for methods like
	* `_.every`, `_.filter`, `_.map`, `_.mapValues`, `_.reject`, and `_.some`.
	*
	* The guarded methods are:
	* `ary`, `chunk`, `curry`, `curryRight`, `drop`, `dropRight`, `every`,
	* `fill`, `invert`, `parseInt`, `random`, `range`, `rangeRight`, `repeat`,
	* `sampleSize`, `slice`, `some`, `sortBy`, `split`, `take`, `takeRight`,
	* `template`, `trim`, `trimEnd`, `trimStart`, and `words`
	*
	* @static
	* @memberOf _
	* @since 0.1.0
	* @category Collection
	* @param {Array|Object} collection The collection to iterate over.
	* @param {Function} [iteratee=_.identity] The function invoked per iteration.
	* @returns {Array} Returns the new mapped array.
	* @example
	*
	* function square(n) {
	*   return n * n;
	* }
	*
	* _.map([4, 8], square);
	* // => [16, 64]
	*
	* _.map({ 'a': 4, 'b': 8 }, square);
	* // => [16, 64] (iteration order is not guaranteed)
	*
	* var users = [
	*   { 'user': 'barney' },
	*   { 'user': 'fred' }
	* ];
	*
	* // The `_.property` iteratee shorthand.
	* _.map(users, 'user');
	* // => ['barney', 'fred']
	*/
	function map(collection, iteratee) {
		return (isArray(collection) ? arrayMap : baseMap)(collection, baseIteratee(iteratee, 3));
	}
	module.exports = map;
}));
var import_dist$1 = require_dist$2();
var import_dist$2 = require_dist$1();
var import_isPlainObject = /* @__PURE__ */ __toESM(require_isPlainObject(), 1);
var import_castArray = /* @__PURE__ */ __toESM(require_castArray(), 1);
var import_map = /* @__PURE__ */ __toESM(require_map(), 1);
const t = (t) => "object" == typeof t && null != t && 1 === t.nodeType;
const e$1 = (t, e) => (!e || "hidden" !== t) && "visible" !== t && "clip" !== t;
const n = (t, n) => {
	if (t.clientHeight < t.scrollHeight || t.clientWidth < t.scrollWidth) {
		const o = getComputedStyle(t, null);
		return e$1(o.overflowY, n) || e$1(o.overflowX, n) || ((t) => {
			const e = ((t) => {
				if (!t.ownerDocument || !t.ownerDocument.defaultView) return null;
				try {
					return t.ownerDocument.defaultView.frameElement;
				} catch (t) {
					return null;
				}
			})(t);
			return !!e && (e.clientHeight < t.scrollHeight || e.clientWidth < t.scrollWidth);
		})(t);
	}
	return !1;
};
const o$1 = (t, e, n, o, l, r, i, s) => r < t && i > e || r > t && i < e ? 0 : r <= t && s <= n || i >= e && s >= n ? r - t - o : i > e && s < n || r < t && s > n ? i - e + l : 0;
const l = (t) => {
	const e = t.parentElement;
	return null == e ? t.getRootNode().host || null : e;
};
const r = (e, r) => {
	var i, s, d, h;
	if ("undefined" == typeof document) return [];
	const { scrollMode: c, block: f, inline: u, boundary: a, skipOverflowHiddenElements: g } = r, p = "function" == typeof a ? a : (t) => t !== a;
	if (!t(e)) throw new TypeError("Invalid target");
	const m = document.scrollingElement || document.documentElement, w = [];
	let W = e;
	for (; t(W) && p(W);) {
		if (W = l(W), W === m) {
			w.push(W);
			break;
		}
		null != W && W === document.body && n(W) && !n(document.documentElement) || null != W && n(W, g) && w.push(W);
	}
	const b = null != (s = null == (i = window.visualViewport) ? void 0 : i.width) ? s : innerWidth, H = null != (h = null == (d = window.visualViewport) ? void 0 : d.height) ? h : innerHeight, { scrollX: y, scrollY: M } = window, { height: v, width: E, top: x, right: C, bottom: I, left: R } = e.getBoundingClientRect(), { top: T, right: B, bottom: F, left: V } = ((t) => {
		const e = window.getComputedStyle(t);
		return {
			top: parseFloat(e.scrollMarginTop) || 0,
			right: parseFloat(e.scrollMarginRight) || 0,
			bottom: parseFloat(e.scrollMarginBottom) || 0,
			left: parseFloat(e.scrollMarginLeft) || 0
		};
	})(e);
	let k = "start" === f || "nearest" === f ? x - T : "end" === f ? I + F : x + v / 2 - T + F, D = "center" === u ? R + E / 2 - V + B : "end" === u ? C + B : R - V;
	const L = [];
	for (let t = 0; t < w.length; t++) {
		const e = w[t], { height: l, width: r, top: i, right: s, bottom: d, left: h } = e.getBoundingClientRect();
		if ("if-needed" === c && x >= 0 && R >= 0 && I <= H && C <= b && (e === m && !n(e) || x >= i && I <= d && R >= h && C <= s)) return L;
		const a = getComputedStyle(e), g = parseInt(a.borderLeftWidth, 10), p = parseInt(a.borderTopWidth, 10), W = parseInt(a.borderRightWidth, 10), T = parseInt(a.borderBottomWidth, 10);
		let B = 0, F = 0;
		const V = "offsetWidth" in e ? e.offsetWidth - e.clientWidth - g - W : 0, S = "offsetHeight" in e ? e.offsetHeight - e.clientHeight - p - T : 0, X = "offsetWidth" in e ? 0 === e.offsetWidth ? 0 : r / e.offsetWidth : 0, Y = "offsetHeight" in e ? 0 === e.offsetHeight ? 0 : l / e.offsetHeight : 0;
		if (m === e) B = "start" === f ? k : "end" === f ? k - H : "nearest" === f ? o$1(M, M + H, H, p, T, M + k, M + k + v, v) : k - H / 2, F = "start" === u ? D : "center" === u ? D - b / 2 : "end" === u ? D - b : o$1(y, y + b, b, g, W, y + D, y + D + E, E), B = Math.max(0, B + M), F = Math.max(0, F + y);
		else {
			B = "start" === f ? k - i - p : "end" === f ? k - d + T + S : "nearest" === f ? o$1(i, d, l, p, T + S, k, k + v, v) : k - (i + l / 2) + S / 2, F = "start" === u ? D - h - g : "center" === u ? D - (h + r / 2) + V / 2 : "end" === u ? D - s + W + V : o$1(h, s, r, g, W + V, D, D + E, E);
			const { scrollLeft: t, scrollTop: n } = e;
			B = 0 === Y ? 0 : Math.max(0, Math.min(n + B / Y, e.scrollHeight - l / Y + S)), F = 0 === X ? 0 : Math.max(0, Math.min(t + F / X, e.scrollWidth - r / X + V)), k += n - B, D += t - F;
		}
		L.push({
			el: e,
			top: B,
			left: F
		});
	}
	return L;
};
const o = (t) => !1 === t ? {
	block: "end",
	inline: "nearest"
} : ((t) => t === Object(t) && 0 !== Object.keys(t).length)(t) ? t : {
	block: "start",
	inline: "nearest"
};
function e(e, r$1) {
	if (!e.isConnected || !((t) => {
		let o = t;
		for (; o && o.parentNode;) {
			if (o.parentNode === document) return !0;
			o = o.parentNode instanceof ShadowRoot ? o.parentNode.host : o.parentNode;
		}
		return !1;
	})(e)) return;
	const n = ((t) => {
		const o = window.getComputedStyle(t);
		return {
			top: parseFloat(o.scrollMarginTop) || 0,
			right: parseFloat(o.scrollMarginRight) || 0,
			bottom: parseFloat(o.scrollMarginBottom) || 0,
			left: parseFloat(o.scrollMarginLeft) || 0
		};
	})(e);
	if (((t) => "object" == typeof t && "function" == typeof t.behavior)(r$1)) return r$1.behavior(r(e, r$1));
	const l = "boolean" == typeof r$1 || null == r$1 ? void 0 : r$1.behavior;
	for (const { el: a, top: i, left: s } of r(e, o(r$1))) {
		const t = i - n.top + n.bottom, o = s - n.left + n.right;
		a.scroll({
			top: t,
			left: o,
			behavior: l
		});
	}
}
/*!
* is-plain-object <https://github.com/jonschlinkert/is-plain-object>
*
* Copyright (c) 2014-2017, Jon Schlinkert.
* Released under the MIT License.
*/
function isObject(o) {
	return Object.prototype.toString.call(o) === "[object Object]";
}
function isPlainObject$3(o) {
	var ctor, prot;
	if (isObject(o) === false) return false;
	ctor = o.constructor;
	if (ctor === void 0) return true;
	prot = ctor.prototype;
	if (isObject(prot) === false) return false;
	if (prot.hasOwnProperty("isPrototypeOf") === false) return false;
	return true;
}
/** Element retrieval and check methods. */
const ElementApi = { ...import_dist$1.Element };
/** Path retrieval, check and transform methods. */
const PathApi = {
	...import_dist$1.Path,
	child: (path$2, index) => path$2.concat([index]),
	firstChild: (path$2) => PathApi.child(path$2, 0),
	lastIndex: (path$2) => path$2.at(-1) ?? -1,
	next: (path$2) => {
		try {
			return import_dist$1.Path.next(path$2);
		} catch {
			return path$2;
		}
	},
	parent: (path$2) => {
		try {
			return import_dist$1.Path.parent(path$2);
		} catch {
			return path$2;
		}
	},
	previous: (path$2) => {
		if (path$2.length === 0) return;
		const last$2 = path$2.at(-1);
		if (last$2 <= 0) return;
		return path$2.slice(0, -1).concat(last$2 - 1);
	}
};
const NodeExtension = {
	*children(root, path$2, options = {}) {
		const { from, reverse = false, to } = options;
		const ancestor = NodeApi.ancestor(root, path$2);
		if (!ancestor) return;
		const { children } = ancestor;
		let index = reverse ? children.length - 1 : 0;
		const endIndex = to ?? (reverse ? 0 : children.length);
		if (from !== void 0) index = from;
		while (reverse ? index >= endIndex : index < endIndex) {
			yield [NodeApi.child(ancestor, index), path$2.concat(index)];
			index = reverse ? index - 1 : index + 1;
		}
	},
	firstChild(root, path$2) {
		return NodeApi.children(root, path$2).next().value;
	},
	firstText(root, options) {
		return NodeApi.texts(root, options).next().value;
	},
	isEditor: (value) => (0, import_dist$1.isEditor)(value),
	isLastChild(root, path$2) {
		if (path$2.length === 0) return false;
		const parent$2 = NodeApi.parent(root, path$2);
		if (!parent$2) return false;
		return path$2.at(-1) === parent$2.children.length - 1;
	},
	lastChild(root, path$2) {
		return NodeApi.children(root, path$2, { reverse: true }).next().value;
	}
};
/** Text retrieval and check methods. */
const TextApi = import_dist$1.Text;
const NodeApi = {
	...import_dist$1.Node,
	isAncestor: ElementApi.isAncestor,
	ancestor: (...args) => {
		try {
			return import_dist$1.Node.ancestor(...args);
		} catch {}
	},
	common: (...args) => {
		try {
			return import_dist$1.Node.common(...args);
		} catch {}
	},
	descendant: (...args) => {
		try {
			return import_dist$1.Node.descendant(...args);
		} catch {}
	},
	first: (...args) => {
		try {
			return import_dist$1.Node.first(...args);
		} catch {}
	},
	fragment: (...args) => {
		try {
			const fragment$1 = import_dist$1.Node.fragment;
			return fragment$1(...args);
		} catch {
			return [];
		}
	},
	get: (...args) => {
		try {
			return import_dist$1.Node.get(...args);
		} catch {}
	},
	hasSingleChild: (node$2) => {
		if (TextApi.isText(node$2)) return true;
		return node$2.children.length === 1 && NodeApi.hasSingleChild(node$2.children[0]);
	},
	isDescendant: (node$2) => ElementApi.isElement(node$2) || TextApi.isText(node$2),
	last: (...args) => {
		try {
			return import_dist$1.Node.last(...args);
		} catch {}
	},
	leaf: (...args) => {
		try {
			return import_dist$1.Node.leaf(...args);
		} catch {}
	},
	parent: (...args) => {
		try {
			return import_dist$1.Node.parent(...args);
		} catch {}
	},
	...NodeExtension
};
/** Location check methods. */
const LocationApi = {
	...import_dist$1.Location,
	isAt: (value) => LocationApi.isLocation(value) || NodeApi.isNode(value)
};
const SpanApi = import_dist$1.Span;
/** Operation manipulation and check methods. */
const OperationApi = import_dist$1.Operation;
const RangeApi = {
	...import_dist$1.Range,
	contains: (range$2, target) => {
		const [targetStart, targetEnd] = RangeApi.edges(target);
		return RangeApi.includes(range$2, targetStart) && RangeApi.includes(range$2, targetEnd);
	},
	isCollapsed: (range$2) => !!range$2 && import_dist$1.Range.isCollapsed(range$2),
	isExpanded: (range$2) => !!range$2 && import_dist$1.Range.isExpanded(range$2)
};
/** Point retrieval, check and transform methods. */
const PointApi = {
	...import_dist$1.Point,
	get: (at, { focus: focus$1 } = {}) => {
		let point$1;
		if (RangeApi.isRange(at)) point$1 = focus$1 ? at.focus : at.anchor;
		if (PointApi.isPoint(at)) point$1 = at;
		if (PathApi.isPath(at)) point$1 = {
			offset: 0,
			path: at
		};
		return point$1;
	}
};
const blur = (editor) => import_dist$2.DOMEditor.blur(editor);
const deselectDOM = (editor) => import_dist$2.DOMEditor.deselect(editor);
const findDocumentOrShadowRoot = (editor) => {
	try {
		return import_dist$2.DOMEditor.findDocumentOrShadowRoot(editor);
	} catch {}
};
const findEventRange = (editor, event) => {
	try {
		return import_dist$2.DOMEditor.findEventRange(editor, event);
	} catch {}
};
const findKey = (editor, node$2) => {
	try {
		return import_dist$2.DOMEditor.findKey(editor, node$2);
	} catch {}
};
const findPath = (editor, node$2, options) => {
	const findNodePath = () => {
		return editor.api.node({
			...options,
			at: [],
			match: (n) => n === node$2
		})?.[1];
	};
	if (options) return findNodePath();
	try {
		return import_dist$2.DOMEditor.findPath(editor, node$2);
	} catch {
		return findNodePath();
	}
};
const focus = (editor, { at, edge, retries = 5 } = {}) => {
	const reselect = (at$1) => {
		editor.tf.withoutNormalizing(() => {
			editor.tf.deselect();
			editor.tf.select(at$1);
		});
	};
	if (edge) {
		const target = edge === "startEditor" || edge === "endEditor" ? [] : at ?? editor.selection;
		if (target) reselect(edge === "start" ? editor.api.start(target) : editor.api.end(target));
	} else if (at) reselect(at);
	try {
		import_dist$2.DOMEditor.focus(editor, { retries });
	} catch (error) {
		console.error(error);
	}
};
const getWindow = (editor) => {
	try {
		return import_dist$2.DOMEditor.getWindow(editor);
	} catch {}
};
const hasDOMNode = (editor, target, options) => {
	try {
		return import_dist$2.DOMEditor.hasDOMNode(editor, target, options);
	} catch {}
	return false;
};
const hasEditableTarget = (editor, target) => {
	try {
		return import_dist$2.DOMEditor.hasEditableTarget(editor, target);
	} catch {}
	return false;
};
const hasRange$1 = (editor, range$2) => {
	try {
		return (0, import_dist$1.hasRange)(editor, range$2);
	} catch {}
	return false;
};
const hasSelectableTarget = (editor, target) => {
	try {
		return import_dist$2.DOMEditor.hasSelectableTarget(editor, target);
	} catch {}
	return false;
};
const hasTarget = (editor, target) => {
	try {
		return import_dist$2.DOMEditor.hasTarget(editor, target);
	} catch {}
	return false;
};
const isComposing = (editor) => import_dist$2.DOMEditor.isComposing(editor);
const isFocused = (editor) => import_dist$2.DOMEditor.isFocused(editor);
const isReadOnly = (editor) => import_dist$2.DOMEditor.isReadOnly(editor);
const isTargetInsideNonReadonlyVoid = (editor, target) => {
	try {
		return import_dist$2.DOMEditor.isTargetInsideNonReadonlyVoid(editor, target);
	} catch {}
	return false;
};
const toDOMNode = (editor, node$2) => {
	try {
		return import_dist$2.DOMEditor.toDOMNode(editor, node$2);
	} catch {}
};
const toDOMPoint = (editor, point$1) => {
	try {
		return import_dist$2.DOMEditor.toDOMPoint(editor, point$1);
	} catch {}
};
const toDOMRange = (editor, range$2) => {
	try {
		return import_dist$2.DOMEditor.toDOMRange(editor, range$2);
	} catch {}
};
const toSlateNode = (editor, domNode) => {
	try {
		return import_dist$2.DOMEditor.toSlateNode(editor, domNode);
	} catch {}
};
const toSlatePoint = (editor, domPoint, options) => {
	try {
		return import_dist$2.DOMEditor.toSlatePoint(editor, domPoint, options);
	} catch {}
};
const toSlateRange = (editor, domRange, options) => {
	try {
		return import_dist$2.DOMEditor.toSlateRange(editor, domRange, options);
	} catch {}
};
const getAt = (editor, at) => {
	if (at && (0, import_isPlainObject.default)(at) && NodeApi.isNode(at)) return editor.api.findPath(at);
	return at ?? void 0;
};
function castArray$2(value) {
	return Array.isArray(value) ? value : [value];
}
/**
* Match the object with a predicate object or function. If predicate is:
*
* - Object: every predicate key/value should be in obj.
* - Function: it should return true.
*/
const match = (obj, path$2, predicate) => {
	if (!predicate) return true;
	if (typeof predicate === "object") return Object.entries(predicate).every(([key, value]) => {
		return castArray$2(value).includes(obj[key]);
	});
	return predicate(obj, path$2);
};
const getMatch = (editor, { id, block: block$1, empty, match: matchObjOrFn, text } = {}) => {
	let hasMatch = false;
	let matchFn = () => true;
	if (text !== void 0) {
		hasMatch = true;
		matchFn = combineMatch(matchFn, (n) => TextApi.isText(n) === text);
	}
	if (empty !== void 0) {
		hasMatch = true;
		matchFn = combineMatch(matchFn, (n) => TextApi.isText(n) ? n.text.length > 0 === !empty : editor.api.isEmpty(n) === empty);
	}
	if (block$1 !== void 0) {
		hasMatch = true;
		matchFn = combineMatch(matchFn, (n) => editor.api.isBlock(n) === block$1);
	}
	if (id !== void 0) {
		hasMatch = true;
		matchFn = combineMatch(matchFn, (n) => id === true && !!n.id || n.id === id);
	}
	if (typeof matchObjOrFn === "object") {
		hasMatch = true;
		matchFn = combineMatch(matchFn, (n, p) => match(n, p, matchObjOrFn));
	} else if (typeof matchObjOrFn === "function") {
		hasMatch = true;
		matchFn = combineMatch(matchFn, matchObjOrFn);
	}
	return hasMatch ? matchFn : void 0;
};
/**
* Extended query options for slate queries:
*
* - `match` can be an object predicate where one of the values should include the
*   node value. Example: { type: ['1', '2'] } will match the nodes having one
*   of these 2 types.
*/
const getQueryOptions = (editor, { id, empty, match: match$1, text, ...options } = {}) => {
	const { at, block: block$1 } = options;
	return {
		...options,
		at: getAt(editor, at),
		match: getMatch(editor, {
			id,
			block: block$1,
			empty,
			match: match$1,
			text
		})
	};
};
const combineMatch = (match1, match2) => (node$2, path$2) => match1(node$2, path$2) && (!match2 || match2(node$2, path$2));
/** Combine two match predicates into one. */
const combineMatchOptions = (editor, match1, options) => (node$2, path$2) => {
	const match2 = getMatch(editor, options);
	return (!match1 || match1(node$2, path$2)) && (!match2 || match2(node$2, path$2));
};
/** Used by liftNodes, moveNodes, removeNodes, setNodes, unwrapNodes */
const combineTransformMatchOptions = (editor, match1, options) => {
	return (node$2, path$2) => {
		const getDefaultMatch = () => {
			if (!options?.match) {
				if (options?.at && PathApi.isPath(options.at)) {
					const [node$3] = editor.api.node(options.at) ?? [];
					return (n) => n === node$3;
				}
				return (n) => ElementApi.isElement(n) && editor.api.isBlock(n);
			}
			return getMatch(editor, options);
		};
		const defaultMatch = getDefaultMatch();
		return (!match1 || match1(node$2, path$2)) && (!defaultMatch || defaultMatch(node$2, path$2));
	};
};
const above$1 = (editor, options) => {
	try {
		return (0, import_dist$1.above)(editor, getQueryOptions(editor, options));
	} catch {
		return;
	}
};
const addMark$1 = (editor, key, value) => (0, import_dist$1.addMark)(editor, key, value);
const createPathRef = (editor, at, options) => (0, import_dist$1.pathRef)(editor, at, options);
const createPointRef = (editor, point$1, options) => (0, import_dist$1.pointRef)(editor, point$1, options);
const createRangeRef = (editor, range$2, options) => (0, import_dist$1.rangeRef)(editor, range$2, options);
const deleteBackward$1 = (editor, unit = "character") => {
	(0, import_dist$1.deleteBackward)(editor, unit);
};
const deleteForward$1 = (editor, unit = "character") => {
	(0, import_dist$1.deleteForward)(editor, unit);
};
const deleteFragment$1 = (editor, options) => (0, import_dist$1.deleteFragment)(editor, options);
const LEGACY_TRANSFORMS = /* @__PURE__ */ new Set([
	"addMark",
	"apply",
	"blur",
	"collapse",
	"delete",
	"deleteBackward",
	"deleteForward",
	"deleteFragment",
	"deselect",
	"deselectDOM",
	"focus",
	"insertBreak",
	"insertData",
	"insertFragment",
	"insertFragmentData",
	"insertNode",
	"insertNodes",
	"insertSoftBreak",
	"insertText",
	"insertTextData",
	"liftNodes",
	"mergeNodes",
	"move",
	"moveNodes",
	"normalize",
	"normalizeNode",
	"redo",
	"removeMark",
	"removeNodes",
	"select",
	"setFragmentData",
	"setNodes",
	"setChildren",
	"setNodesBatch",
	"setPoint",
	"setSelection",
	"setSplittingOnce",
	"splitNodes",
	"undo",
	"unsetNodes",
	"unwrapNodes",
	"withMerging",
	"withNewBatch",
	"withoutMerging",
	"withoutNormalizing",
	"withoutSaving",
	"wrapNodes",
	"writeHistory"
]);
const LEGACY_API = /* @__PURE__ */ new Set([
	"above",
	"after",
	"before",
	"edges",
	"elementReadOnly",
	"end",
	"findDocumentOrShadowRoot",
	"findEventRange",
	"findKey",
	"findPath",
	"first",
	"fragment",
	"getDirtyPaths",
	"getFragment",
	"getMarks",
	"getWindow",
	"hasBlocks",
	"hasDOMNode",
	"hasEditableTarget",
	"hasInlines",
	"hasPath",
	"hasRange",
	"hasSelectableTarget",
	"hasTarget",
	"hasTexts",
	"highestBlock",
	"isBlock",
	"isComposing",
	"isEdge",
	"isElementReadOnly",
	"isEmpty",
	"isEnd",
	"isFocused",
	"isInline",
	"isMerging",
	"isNormalizing",
	"isReadOnly",
	"isSaving",
	"isSelectable",
	"isSplittingOnce",
	"isStart",
	"isTargetInsideNonReadonlyVoid",
	"isVoid",
	"last",
	"leaf",
	"levels",
	"markableVoid",
	"next",
	"node",
	"nodes",
	"normalize",
	"onChange",
	"operations",
	"parent",
	"path",
	"pathRef",
	"pathRefs",
	"point",
	"pointRef",
	"pointRefs",
	"positions",
	"previous",
	"range",
	"rangeRef",
	"rangeRefs",
	"selection",
	"setNormalizing",
	"shouldMergeNodes",
	"shouldNormalize",
	"start",
	"string",
	"toDOMNode",
	"toDOMPoint",
	"toDOMRange",
	"toSlateNode",
	"toSlatePoint",
	"toSlateRange",
	"unhangRange",
	"void"
]);
const assignLegacyTransforms = (editor, transforms) => {
	if (!transforms) return;
	const e = editor;
	const legacyTransforms = Object.entries(transforms).reduce((acc, [key, value]) => {
		if (LEGACY_TRANSFORMS.has(key)) acc[key] = value;
		return acc;
	}, {});
	Object.assign(e, legacyTransforms);
};
const assignLegacyApi = (editor, api) => {
	if (!api) return;
	const e = editor;
	const legacyApi = Object.entries(api).reduce((acc, [key, value]) => {
		if (LEGACY_API.has(key)) acc[key] = value;
		return acc;
	}, {});
	Object.assign(e, legacyApi);
	if (api.marks) e.getMarks = api.marks;
};
/**
* Assigns editor's legacy methods to editor.api and editor.tf.
*
* NOTE: can't use yet because of recursion issues
*/
const syncLegacyMethods = (editor) => {
	const e = editor;
	LEGACY_API.forEach((key) => {
		if (e[key]) if (key === "getMarks") e.api.marks = e.getMarks;
		else e.api[key] = e[key];
	});
	LEGACY_TRANSFORMS.forEach((key) => {
		if (e[key]) e.tf[key] = e[key];
	});
};
const getEndPoint = (editor, at, options = {}) => {
	try {
		if (options.previous) {
			const prevEntry = editor.api.previous({ at: getAt(editor, at) });
			if (!prevEntry) return;
			return (0, import_dist$1.end)(editor, prevEntry[1]);
		}
		return (0, import_dist$1.end)(editor, getAt(editor, at));
	} catch {}
};
const getLeafNode = (editor, at, options) => {
	try {
		return (0, import_dist$1.leaf)(editor, getAt(editor, at), options);
	} catch {}
};
const getPointAfter = (editor, at, options) => {
	try {
		return (0, import_dist$1.after)(editor, getAt(editor, at), options);
	} catch {}
};
const getPointBefore = (editor, at, options) => {
	if (!options || !options.match && !options.matchString) {
		try {
			return (0, import_dist$1.before)(editor, getAt(editor, at), options);
		} catch {}
		return;
	}
	const unitOffset = !options.unit || options.unit === "offset";
	const matchStrings = options.matchString ? (0, import_castArray.default)(options.matchString) : [""];
	const matchByRegex = options.matchByRegex ?? false;
	let point$1;
	matchStrings.some((matchString) => {
		let beforeAt = at;
		let previousBeforePoint = editor.api.point(at, { edge: "end" });
		const stackLength = matchString.length + 1;
		const stack = Array.from({ length: stackLength });
		let count = 0;
		while (true) {
			const beforePoint = (0, import_dist$1.before)(editor, getAt(editor, beforeAt), options);
			if (!beforePoint) {
				if (options.matchBlockStart) point$1 = previousBeforePoint;
				return false;
			}
			if (editor.api.isAt({
				at: {
					anchor: beforePoint,
					focus: previousBeforePoint
				},
				blocks: true
			})) {
				if (options.matchBlockStart) point$1 = previousBeforePoint;
				return false;
			}
			const beforeString = editor.api.string({
				anchor: beforePoint,
				focus: previousBeforePoint
			});
			let beforeStringToMatch = beforeString;
			if (unitOffset && stackLength) {
				stack.unshift({
					point: beforePoint,
					text: beforeString
				});
				stack.pop();
				beforeStringToMatch = (0, import_map.default)(stack.slice(0, -1), "text").join("");
			}
			if ((matchByRegex ? !!matchString.match(beforeStringToMatch) : beforeStringToMatch === matchString) || options.match?.({
				at,
				beforePoint,
				beforeString: beforeStringToMatch
			})) {
				if (options.afterMatch) {
					if (stackLength && unitOffset) {
						point$1 = stack.at(-1)?.point;
						return !!point$1;
					}
					point$1 = previousBeforePoint;
					return true;
				}
				point$1 = beforePoint;
				return true;
			}
			previousBeforePoint = beforePoint;
			beforeAt = beforePoint;
			count += 1;
			if (!options.skipInvalid && (!matchString || count >= matchString.length)) return false;
		}
		return false;
	});
	return point$1;
};
const getStartPoint = (editor, at, options = {}) => {
	try {
		if (options.next) {
			const nextEntry = editor.api.next({ at: getAt(editor, at) });
			if (!nextEntry) return;
			return (0, import_dist$1.start)(editor, nextEntry[1]);
		}
		return (0, import_dist$1.start)(editor, getAt(editor, at));
	} catch {}
};
const getVoidNode = (editor, options) => (0, import_dist$1.getVoid)(editor, {
	...options,
	at: getAt(editor, options?.at)
});
const isBlock$1 = (editor, value) => ElementApi.isElement(value) && (0, import_dist$1.isBlock)(editor, value);
function* nodes(editor, options = {}) {
	const _options = getQueryOptions(editor, options);
	const { ignoreNonSelectable = false, mode = "all", reverse = false, universal = false, voids = false } = _options;
	const at = getAt(editor, _options.at) ?? editor.selection;
	let match$1 = getMatch(editor, _options);
	if (!match$1) match$1 = () => true;
	if (!at) return;
	let from;
	let to;
	if (SpanApi.isSpan(at)) {
		from = at[0];
		to = at[1];
	} else {
		const first$1 = editor.api.path(at, { edge: "start" });
		const last$2 = editor.api.path(at, { edge: "end" });
		from = reverse ? last$2 : first$1;
		to = reverse ? first$1 : last$2;
		if (!first$1 || !last$2) return;
	}
	const nodeEntries = NodeApi.nodes(editor, {
		from,
		reverse,
		to,
		pass: ([node$2]) => {
			if (!ElementApi.isElement(node$2)) return false;
			if (!voids && (editor.api.isVoid(node$2) || editor.api.isElementReadOnly(node$2))) return true;
			if (ignoreNonSelectable && !editor.api.isSelectable(node$2)) return true;
			return false;
		}
	});
	const matches = [];
	let hit;
	for (const [node$2, path$2] of nodeEntries) {
		if (ignoreNonSelectable && ElementApi.isElement(node$2) && !editor.api.isSelectable(node$2)) continue;
		const isLower = hit && PathApi.compare(path$2, hit[1]) === 0;
		if (mode === "highest" && isLower) continue;
		if (!match$1(node$2, path$2)) {
			if (universal && !isLower && TextApi.isText(node$2)) return;
			continue;
		}
		if (mode === "lowest" && isLower) {
			hit = [node$2, path$2];
			continue;
		}
		const emit = mode === "lowest" ? hit : [node$2, path$2];
		if (emit) if (universal) matches.push(emit);
		else yield emit;
		hit = [node$2, path$2];
	}
	if (mode === "lowest" && hit) if (universal) matches.push(hit);
	else yield hit;
	if (universal) yield* matches;
}
const withoutNormalizing$1 = (editor, fn) => {
	let normalized = false;
	(0, import_dist$1.withoutNormalizing)(editor, () => {
		normalized = !!fn();
	});
	return normalized;
};
const select$1 = (editor, target, options = {}) => {
	const { edge, focus: focus$1, next: next$1, previous: previous$1 } = options;
	if (focus$1) editor.tf.focus();
	if (next$1 || previous$1) {
		const at$1 = getAt(editor, target) ?? editor.selection;
		if (!at$1) return;
		const path$2 = editor.api.path(at$1);
		if (!path$2) return;
		const point$1 = previous$1 ? editor.api.end(path$2, { previous: true }) : editor.api.start(path$2, { next: true });
		if (!point$1) return;
		(0, import_dist$1.select)(editor, point$1);
		return;
	}
	if (edge) {
		const at$1 = getAt(editor, target) ?? editor.selection;
		if (!at$1) return;
		const path$2 = PathApi.isPath(at$1) ? at$1 : editor.api.node({
			at: at$1,
			block: true
		})?.[1];
		if (!path$2) return;
		const point$1 = edge === "end" ? editor.api.end(path$2) : editor.api.start(path$2);
		if (!point$1) return;
		(0, import_dist$1.select)(editor, point$1);
		return;
	}
	const at = getAt(editor, target);
	if (!at) return;
	(0, import_dist$1.select)(editor, at);
};
function castArray$1$1(value) {
	return Array.isArray(value) ? value : [value];
}
/** Query the node entry. */
const queryNode = (entry, { allow, exclude, filter, level, maxLevel } = {}) => {
	if (!entry) return false;
	const [node$2, path$2] = entry;
	if (level) {
		if (!castArray$1$1(level).includes(path$2.length)) return false;
	}
	if (maxLevel && path$2.length > maxLevel) return false;
	if (filter && !filter(entry)) return false;
	if (allow) {
		const allows = castArray$1$1(allow);
		if (allows.length > 0 && !allows.includes(node$2.type)) return false;
	}
	if (exclude) {
		const excludes = castArray$1$1(exclude);
		if (excludes.length > 0 && excludes.includes(node$2.type)) return false;
	}
	return true;
};
const node$1 = (editor, atOrOptions, nodeOptions) => {
	try {
		if (LocationApi.isAt(atOrOptions)) return (0, import_dist$1.node)(editor, getAt(editor, atOrOptions), nodeOptions);
		const options = atOrOptions;
		return editor.api.nodes(options).next().value;
	} catch {
		return;
	}
};
const path$1 = (editor, at, options) => {
	try {
		return (0, import_dist$1.path)(editor, getAt(editor, at), options);
	} catch {}
};
const getEdgePoints = (editor, at) => {
	try {
		return (0, import_dist$1.edges)(editor, getAt(editor, at));
	} catch {}
};
const getEditorString = (editor, at = editor.selection, options) => {
	if (!at) return "";
	try {
		return (0, import_dist$1.string)(editor, getAt(editor, at), options);
	} catch {
		return "";
	}
};
const getFirstNode = (editor, at) => {
	try {
		return (0, import_dist$1.first)(editor, getAt(editor, at));
	} catch {}
};
const unwrapContainerNodes = (nodes$1, types) => {
	const unwrap = (nodes$2, acc = []) => {
		nodes$2.forEach((node$2) => {
			if (types?.includes(node$2.type)) unwrap(node$2.children, acc);
			else acc.push(node$2);
		});
		return acc;
	};
	return unwrap(nodes$1);
};
const getFragment$1 = (editor, at, options) => {
	if (at === null) return [];
	try {
		const result = at === void 0 ? (0, import_dist$1.getFragment)(editor) : (0, import_dist$1.fragment)(editor, getAt(editor, at));
		if (result.length > 0 && options?.unwrap && options.unwrap.length > 0) return unwrapContainerNodes(result, options.unwrap);
		return result;
	} catch {
		return [];
	}
};
const getLevels = (editor, options) => (0, import_dist$1.levels)(editor, getQueryOptions(editor, options));
const getMarks = (editor) => (0, import_dist$1.marks)(editor);
const getPathRefs = (editor) => (0, import_dist$1.pathRefs)(editor);
const getPoint = (editor, at, options) => {
	try {
		return (0, import_dist$1.point)(editor, getAt(editor, at), options);
	} catch {}
};
const getPointRefs = (editor) => (0, import_dist$1.pointRefs)(editor);
const getPositions = (editor, options) => (0, import_dist$1.positions)(editor, {
	...options,
	at: getAt(editor, options?.at)
});
const getRangeRefs = (editor) => (0, import_dist$1.rangeRefs)(editor);
const hasBlocks$1 = (editor, element) => (0, import_dist$1.hasBlocks)(editor, element);
const hasInlines$1 = (editor, element) => (0, import_dist$1.hasInlines)(editor, element);
const hasTexts$1 = (editor, element) => (0, import_dist$1.hasTexts)(editor, element);
const insertBreak$1 = (editor) => (0, import_dist$1.insertBreak)(editor);
const insertNode = (editor, node$2, options) => editor.tf.insertNodes(node$2, options);
const isEdgePoint = (editor, point$1, at) => (0, import_dist$1.isEdge)(editor, point$1, at);
const isEditorNormalizing = (editor) => (0, import_dist$1.isNormalizing)(editor);
const isElementReadOnly = (editor, options) => (0, import_dist$1.elementReadOnly)(editor, options);
const isEmpty$1 = (editor, target = [], options) => {
	let _target = target;
	if (_target === null) return true;
	if (PathApi.isPath(_target) && _target.length === 0 || NodeApi.isEditor(_target)) return editor.children.length === 1 && (0, import_dist$1.isEmpty)(editor, editor.children[0]);
	if (options?.after) {
		const blockAbove = editor.api.block({
			above: true,
			at: _target
		});
		if (!blockAbove) return false;
		const point$1 = editor.api.point(_target);
		const selectionParentEntry = editor.api.parent(_target);
		if (!selectionParentEntry) return false;
		const [, selectionParentPath] = selectionParentEntry;
		if (!editor.api.isEnd(point$1, selectionParentPath)) return false;
		const siblingNodes = Array.from(NodeApi.children(editor, blockAbove[1], { from: PathApi.lastIndex(point$1.path) + 1 })).map(([node$2]) => node$2);
		if (siblingNodes.length > 0) {
			for (const siblingNode of siblingNodes) if (TextApi.isText(siblingNode) && siblingNode.text) return false;
		} else return editor.api.isEnd(point$1, blockAbove[1]);
		return true;
	}
	if (PathApi.isPath(_target)) return (0, import_dist$1.isEmpty)(editor, editor.api.node(_target)?.[0]);
	if (options?.block) {
		const block$1 = editor.api.block({ at: _target });
		if (!block$1) return false;
		_target = block$1[0];
	}
	if (!NodeApi.isNode(_target)) {
		const nodes$1 = editor.api.nodes({
			at: _target,
			...options
		});
		for (const node$2 of nodes$1) if (!(0, import_dist$1.isEmpty)(editor, node$2[0])) return false;
		return true;
	}
	return (0, import_dist$1.isEmpty)(editor, _target);
};
const isEndPoint = (editor, point$1, at) => !!point$1 && (0, import_dist$1.isEnd)(editor, point$1, at);
const isStartPoint = (editor, point$1, at) => !!point$1 && (0, import_dist$1.isStart)(editor, point$1, at);
const getNodeAtLevel = (editor, [node$2, path$2], level) => {
	const levelPath = path$2.slice(0, level + 1);
	const entry = editor.api.node(levelPath);
	if (!entry) return [node$2, path$2];
	return entry;
};
const last$1 = (editor, at, options = {}) => {
	try {
		const { level } = options;
		const lastNodeEntry = (0, import_dist$1.last)(editor, getAt(editor, at));
		if (lastNodeEntry && typeof level === "number") {
			if (editor.children.length === 0) return;
			return getNodeAtLevel(editor, lastNodeEntry, level);
		}
		return lastNodeEntry;
	} catch {}
};
const next = (editor, options = {}) => {
	const { from = "after", mode = from === "child" ? "all" : "lowest", voids = false } = options;
	let match$1 = getMatch(editor, options);
	const at = getAt(editor, options.at) ?? editor.selection;
	if (!at) return;
	let start$1;
	if (from === "child" && PathApi.isPath(at)) {
		const path$2 = PathApi.firstChild(at);
		if (editor.api.node(path$2)) {
			start$1 = path$2;
			match$1 = combineMatch((_n, p) => !PathApi.isAncestor(p, at) && !PathApi.equals(p, at), match$1);
		}
	}
	if (!start$1) {
		const pointAfterLocation = editor.api.after(at, { voids });
		if (!pointAfterLocation) return;
		start$1 = pointAfterLocation.path;
	}
	const [, to] = editor.api.last([]);
	const span = [start$1, to];
	if (PathApi.isPath(at) && at.length === 0) return;
	if (match$1 == null) if (PathApi.isPath(at)) {
		const [parent$2] = editor.api.parent(at);
		match$1 = (n) => parent$2.children.includes(n);
	} else match$1 = () => true;
	const [next$1] = editor.api.nodes({
		at: span,
		match: match$1,
		mode,
		voids
	});
	return next$1;
};
const normalizeEditor = (editor, options) => (0, import_dist$1.normalize)(editor, options);
const normalizeNode$1 = (editor, entry, options) => {
	const value = editor.meta.isNormalizing;
	editor.meta.isNormalizing = true;
	(0, import_dist$1.normalizeNode)(editor, entry, options);
	editor.meta.isNormalizing = value;
};
const parent$1 = (editor, at, options) => {
	try {
		return (0, import_dist$1.parent)(editor, getAt(editor, at), options);
	} catch {}
};
const previousBase = (editor, options) => {
	const { from = "after", mode = "lowest", voids = false } = options;
	let match$1 = getMatch(editor, options);
	const at = getAt(editor, options.at) ?? editor.selection;
	if (!at) return;
	let start$1;
	if (from === "parent" && PathApi.isPath(at) && at.length > 1) {
		start$1 = at;
		match$1 = combineMatch((_n, p) => {
			return !PathApi.isAfter(p, at) && !PathApi.equals(p, at);
		}, match$1);
	}
	if (!start$1) {
		const pointBeforeLocation = editor.api.before(at, { voids });
		if (!pointBeforeLocation) return;
		start$1 = pointBeforeLocation.path;
	}
	const [, to] = editor.api.first([]);
	const span = [start$1, to];
	if (PathApi.isPath(at) && at.length === 0) return;
	if (match$1 == null) if (PathApi.isPath(at)) {
		const [parent$2] = editor.api.parent(at);
		match$1 = (n) => parent$2.children.includes(n);
	} else match$1 = () => true;
	const [previous$1] = editor.api.nodes({
		at: span,
		match: match$1,
		mode,
		reverse: true,
		voids
	});
	return previous$1;
};
const previous = (editor, options) => {
	const getPrevious = (o) => {
		try {
			return previousBase(editor, o);
		} catch {}
	};
	if (options?.sibling) {
		const path$2 = getQueryOptions(editor, options).at;
		if (!path$2) return;
		const previousPath = PathApi.previous(path$2);
		if (!previousPath) return;
		return editor.api.node(previousPath);
	}
	if (!(options?.id && options?.block)) return getPrevious(options);
	const block$1 = editor.api.node({
		id: options.id,
		at: []
	});
	if (!block$1) return;
	return getPrevious({
		at: block$1[1],
		block: true
	});
};
const range$1 = (editor, at, to, options) => {
	let from = getAt(editor, at);
	if (RangeApi.isRange(from) && !to) return from;
	if (from === "start") {
		const path$2 = editor.api.block({ at: to })?.[1];
		if (!path$2) return;
		const anchor = editor.api.start(path$2);
		if (!anchor) return;
		const focus$1 = PointApi.get(to);
		if (!focus$1) return;
		return {
			anchor,
			focus: focus$1
		};
	}
	if (to && from === "before") from = editor.api.before(to, options?.before) ?? getAt(editor, to);
	return (0, import_dist$1.range)(editor, from, getAt(editor, to));
};
const removeEditorMark = (editor, key) => (0, import_dist$1.removeMark)(editor, key);
const shouldMergeNodes = (editor, prevNodeEntry, _) => {
	const [prevNode, prevPath] = prevNodeEntry;
	if (ElementApi.isElement(prevNode) && editor.api.isEmpty(prevNode) || TextApi.isText(prevNode) && prevNode.text === "" && prevPath.at(-1) !== 0) {
		editor.tf.removeNodes({ at: prevPath });
		return false;
	}
	return true;
};
const unhangRange$1 = (editor, range$2, options = {}) => {
	const { character, unhang = true, voids } = options;
	if (!RangeApi.isRange(range$2)) return range$2;
	if (character) {
		let [start$1, end$1] = RangeApi.edges(range$2);
		if (!PathApi.equals(start$1.path, end$1.path)) if (end$1.offset === 0) {
			const pointAfter = editor.api.after(start$1);
			if (pointAfter) end$1 = pointAfter;
		} else {
			const pointBefore = editor.api.before(end$1);
			if (pointBefore) start$1 = pointBefore;
		}
		return {
			anchor: start$1,
			focus: end$1
		};
	}
	if (unhang) return (0, import_dist$1.unhangRange)(editor, range$2, { voids });
	return range$2;
};
const edgeBlocks = (editor, { at: _at, ...options } = {}) => {
	const at = _at ?? editor.selection;
	if (!at) return null;
	const [start$1, end$1] = editor.api.edges(at ?? editor.selection);
	const startBlock = editor.api.block({
		at: start$1,
		...options
	});
	if (!startBlock) return null;
	const endBlock = editor.api.block({
		at: end$1,
		...options
	});
	if (!endBlock) return null;
	return [startBlock, endBlock];
};
const block = (editor, { above: above$2, highest, ...options } = {}) => {
	if (highest) {
		const target = options.at ?? editor.selection;
		if (!target) return;
		const index = editor.api.path(target)?.[0];
		if (index === void 0) return;
		return editor.api.node([index]);
	}
	if (above$2) return editor.api.above({
		...options,
		block: true
	});
	return editor.api.node({
		...options,
		block: true,
		mode: "lowest"
	});
};
const blocks = (editor, options) => [...editor.api.nodes({
	...options,
	block: true
})];
/**
* Iterate through all of the nodes in the editor and return the first match. If
* no match is found, return undefined.
*/
const descendant = (editor, options) => {
	try {
		const { at = editor.selection, match: _match, reverse = false, voids = false } = options;
		if (!at) return;
		let from;
		let to;
		if (SpanApi.isSpan(at)) [from, to] = at;
		else if (RangeApi.isRange(at)) {
			const first$1 = editor.api.path(at, { edge: "start" });
			const last$2 = editor.api.path(at, { edge: "end" });
			from = reverse ? last$2 : first$1;
			to = reverse ? first$1 : last$2;
		}
		let root = [editor, []];
		if (PathApi.isPath(at)) root = editor.api.node(at);
		const nodeEntries = NodeApi.descendants(root[0], {
			from,
			reverse,
			to,
			pass: ([n]) => voids ? false : editor.api.isVoid(n)
		});
		for (const [node$2, path$2] of nodeEntries) if (match(node$2, path$2, _match)) return [node$2, PathApi.isPath(at) ? at.concat(path$2) : path$2];
	} catch {
		return;
	}
};
const mark = (editor, key) => {
	return editor.api.marks()?.[key];
};
const hasMark = (editor, key) => !!editor.api.mark(key);
const isSelected = (editor, target, options = {}) => {
	const { contains = false } = options;
	if (!editor.selection) return false;
	const range$2 = RangeApi.isRange(target) ? target : editor.api.range(target);
	if (!range$2) return false;
	if (contains) return RangeApi.contains(editor.selection, range$2);
	return !!RangeApi.intersection(editor.selection, range$2);
};
const WHITESPACE_OR_END_REGEX = /^(?:\s|$)/;
/**
* Check if a location (point/range) is at a specific position.
*
* For ranges:
*
* - If text=true, check if range is in single text node
* - If block=true, check if range is in single block
* - If blocks=true, check if range is across multiple blocks
* - If start=true, check if range starts at block start
* - If end=true, check if range ends at block end
*
* For points:
*
* - If word=true, check relative to word boundaries
* - If start=true, check if at start
* - If end=true, check if at end
*/
const isAt = (editor, { at = editor.selection, block: block$1, blocks: blocks$1, end: end$1, start: start$1, text, word, ...options } = {}) => {
	if (!at) return false;
	if (PointApi.isPoint(at)) {
		if (word && end$1) {
			const after$1 = editor.api.after(at);
			if (!after$1) return true;
			const afterRange = editor.api.range(at, after$1);
			const afterText = editor.api.string(afterRange);
			return WHITESPACE_OR_END_REGEX.test(afterText);
		}
		if (start$1 || end$1) {
			const blockEntry = editor.api.block({
				at,
				...options
			});
			if (!blockEntry) return false;
			if (start$1) return editor.api.isStart(at, blockEntry[1]);
			if (end$1) return editor.api.isEnd(at, blockEntry[1]);
		}
		return false;
	}
	if (RangeApi.isRange(at)) {
		const [startPoint, endPoint] = RangeApi.edges(at);
		if (text) return PathApi.equals(startPoint.path, endPoint.path);
		const startBlock = editor.api.block({
			at: startPoint,
			...options
		});
		const endBlock = editor.api.block({
			at: endPoint,
			...options
		});
		if (blocks$1) {
			if (!startBlock && !endBlock) return false;
			if (!startBlock || !endBlock) return true;
			return !PathApi.equals(startBlock[1], endBlock[1]);
		}
		if (!startBlock || !endBlock) return false;
		if (block$1) return PathApi.equals(startBlock[1], endBlock[1]);
		if (start$1) return editor.api.isStart(startPoint, startBlock[1]) || RangeApi.isExpanded(at) && editor.api.isStart(endPoint, startBlock[1]);
		if (end$1) return editor.api.isEnd(endPoint, endBlock[1]);
	}
	return false;
};
const isEditorEnd = (editor) => {
	if (editor.selection) {
		const point$1 = editor.selection.focus;
		const endPoint = editor.api.end([]);
		return endPoint.offset === 0 && editor.api.isEnd(point$1, point$1) && PathApi.equals(PathApi.next(PathApi.parent(point$1.path)), endPoint.path);
	}
	return false;
};
/** Check if a node at a location is a Text node */
const isText = (editor, at) => {
	const node$2 = editor.api.node(at)?.[0];
	return TextApi.isText(node$2);
};
const nodesRange = (editor, nodes$1) => {
	if (nodes$1.length === 0) return;
	const firstBlockPath = nodes$1[0][1];
	const lastBlockPath = nodes$1.at(-1)[1];
	return editor.api.range(firstBlockPath, lastBlockPath);
};
function prop({ key, defaultValue, getProp, mode = "block", nodes: nodes$1 }) {
	if (nodes$1.length === 0) return defaultValue;
	const getNodeValue = getProp ?? ((node$2) => node$2[key]);
	let value;
	for (const node$2 of nodes$1) {
		if (mode === "block" || mode === "all") {
			const nodeValue = getNodeValue(node$2);
			if (nodeValue !== void 0) {
				if (value === void 0) value = nodeValue;
				else if (value !== nodeValue) return;
				if (mode === "block") continue;
			} else if (mode === "block") return defaultValue;
		}
		if (mode === "text" || mode === "all") {
			const textEntries = Array.from(NodeApi.texts(node$2));
			for (const [text] of textEntries) {
				const textValue = getNodeValue(text);
				if (textValue !== void 0) {
					if (value === void 0) value = textValue;
					else if (value !== textValue) return;
				} else if (mode === "text") return defaultValue;
			}
		}
	}
	return value;
}
const defaultOptions = { scrollMode: "if-needed" };
function scrollIntoView(editor, target, options = defaultOptions) {
	requestAnimationFrame(() => {
		let domRange;
		if (PointApi.isPoint(target)) {
			const { offset = 0, path: path$2 } = target;
			domRange = editor.api.toDOMRange({
				anchor: {
					offset,
					path: path$2
				},
				focus: {
					offset,
					path: path$2
				}
			});
		} else domRange = target;
		if (!domRange) return;
		const leafEl = domRange.startContainer.parentElement;
		leafEl.getBoundingClientRect = domRange.getBoundingClientRect.bind(domRange);
		e(leafEl, options);
		setTimeout(() => {
			leafEl.getBoundingClientRect = void 0;
		}, 0);
	});
}
/**
* Iterate through all of the nodes in the editor and break early for the first
* truthy match. Otherwise returns false.
*/
const some = (editor, options) => !!editor.api.node(options);
const collapseSelection = (editor, options) => {
	(0, import_dist$1.collapse)(editor, options);
};
const THAI_SCRIPT_REGEX = /[\u0E00-\u0E7F]+/;
const deleteText = (editor, options = {}) => {
	let at = getAt(editor, options?.at) ?? editor.selection;
	editor.tf.withoutNormalizing(() => {
		const { distance = 1, reverse = false, unit = "character", voids = false } = options;
		let { hanging = false } = options;
		if (!at) return;
		let isCollapsed = false;
		if (RangeApi.isRange(at) && RangeApi.isCollapsed(at)) {
			isCollapsed = true;
			at = at.anchor;
		}
		if (PointApi.isPoint(at)) {
			const furthestVoid = editor.api.void({
				at,
				mode: "highest"
			});
			if (!voids && furthestVoid) {
				const [, voidPath] = furthestVoid;
				at = voidPath;
			} else {
				const opts = {
					distance,
					unit
				};
				const target = reverse ? editor.api.before(at, opts) || editor.api.start([]) : editor.api.after(at, opts) || editor.api.end([]);
				at = {
					anchor: at,
					focus: target
				};
				hanging = true;
			}
		}
		if (PathApi.isPath(at)) {
			editor.tf.removeNodes({
				at,
				voids
			});
			return;
		}
		if (RangeApi.isCollapsed(at)) return;
		if (!hanging) {
			const [, end$2] = RangeApi.edges(at);
			const endOfDoc = editor.api.end([]);
			if (!PointApi.equals(end$2, endOfDoc)) at = editor.api.unhangRange(at, { voids });
		}
		let [start$1, end$1] = RangeApi.edges(at);
		const startBlock = editor.api.above({
			at: start$1,
			voids,
			match: (n) => ElementApi.isElement(n) && editor.api.isBlock(n)
		});
		const endBlock = editor.api.above({
			at: end$1,
			voids,
			match: (n) => ElementApi.isElement(n) && editor.api.isBlock(n)
		});
		const isAcrossBlocks = startBlock && endBlock && !PathApi.equals(startBlock[1], endBlock[1]);
		const isSingleText = PathApi.equals(start$1.path, end$1.path);
		const startNonEditable = voids ? null : editor.api.void({
			at: start$1,
			mode: "highest"
		}) ?? editor.api.elementReadOnly({
			at: start$1,
			mode: "highest"
		});
		const endNonEditable = voids ? null : editor.api.void({
			at: end$1,
			mode: "highest"
		}) ?? editor.api.elementReadOnly({
			at: end$1,
			mode: "highest"
		});
		if (startNonEditable) {
			const before$1 = editor.api.before(start$1);
			if (before$1 && startBlock && PathApi.isAncestor(startBlock[1], before$1.path)) start$1 = before$1;
		}
		if (endNonEditable) {
			const after$1 = editor.api.after(end$1);
			if (after$1 && endBlock && PathApi.isAncestor(endBlock[1], after$1.path)) end$1 = after$1;
		}
		const matches = [];
		let lastPath;
		for (const entry of editor.api.nodes({
			at,
			voids
		})) {
			const [node$2, path$2] = entry;
			if (lastPath && PathApi.compare(path$2, lastPath) === 0) continue;
			if (!voids && ElementApi.isElement(node$2) && editor.api.isElementReadOnly(node$2) || !PathApi.isCommon(path$2, start$1.path) && !PathApi.isCommon(path$2, end$1.path)) {
				matches.push(entry);
				lastPath = path$2;
			}
		}
		const pathRefs$1 = Array.from(matches, ([, p]) => editor.api.pathRef(p));
		const startRef = editor.api.pointRef(start$1);
		const endRef = editor.api.pointRef(end$1);
		let removedText = "";
		if (!isSingleText && !startNonEditable) {
			const point$2 = startRef.current;
			const [node$2] = editor.api.leaf(point$2);
			const { path: path$2 } = point$2;
			const { offset } = start$1;
			const text = node$2.text.slice(offset);
			if (text.length > 0) {
				editor.tf.apply({
					offset,
					path: path$2,
					text,
					type: "remove_text"
				});
				removedText = text;
			}
		}
		const paths = pathRefs$1.reverse().map((r) => r.unref()).filter((r) => r !== null);
		for (const p of paths) editor.tf.removeNodes({
			at: p,
			voids
		});
		if (!endNonEditable) {
			const point$2 = endRef.current;
			const [node$2] = editor.api.leaf(point$2);
			const { path: path$2 } = point$2;
			const offset = isSingleText ? start$1.offset : 0;
			const text = node$2.text.slice(offset, end$1.offset);
			if (text.length > 0) {
				editor.tf.apply({
					offset,
					path: path$2,
					text,
					type: "remove_text"
				});
				removedText = text;
			}
		}
		if (!isSingleText && isAcrossBlocks && endRef.current && startRef.current) editor.tf.mergeNodes({
			at: endRef.current,
			hanging: true,
			reverse: !reverse,
			voids
		});
		if (isCollapsed && reverse && unit === "character" && removedText.length > 1 && THAI_SCRIPT_REGEX.exec(removedText)) editor.tf.insertText(removedText.slice(0, removedText.length - distance));
		const startUnref = startRef.unref();
		const endUnref = endRef.unref();
		const point$1 = reverse ? startUnref || endUnref : endUnref || startUnref;
		if (options?.at == null && point$1) editor.tf.select(point$1);
	});
};
const deselect$1 = (editor) => {
	(0, import_dist$1.deselect)(editor);
};
const insertFragment$1 = (editor, fragment$1, options) => {
	(0, import_dist$1.insertFragment)(editor, fragment$1, {
		...options,
		at: getAt(editor, options?.at)
	});
};
const insertNodes$1 = (editor, nodes$1, { nextBlock, removeEmpty, ...options } = {}) => {
	options = getQueryOptions(editor, options);
	editor.tf.withoutNormalizing(() => {
		if (removeEmpty) {
			const blockEntry = editor.api.above({ at: options.at });
			if (blockEntry) {
				const queryNodeOptions = removeEmpty === true ? { allow: ["p"] } : removeEmpty;
				const { filter } = queryNodeOptions;
				queryNodeOptions.filter = ([node$2, path$2]) => {
					if (NodeApi.string(node$2)) return false;
					if (node$2.children.some((n) => editor.api.isInline(n))) return false;
					return !filter || filter([node$2, path$2]);
				};
				if (queryNode(blockEntry, queryNodeOptions)) {
					editor.tf.removeNodes({ at: blockEntry[1] });
					nextBlock = false;
				}
			}
		}
		if (nextBlock) {
			const { at = editor.selection } = options;
			if (at) {
				const endPoint = editor.api.end(at);
				const blockEntry = editor.api.above({
					at: endPoint,
					block: true
				});
				if (blockEntry) options.at = PathApi.next(blockEntry[1]);
			}
		}
		(0, import_dist$1.insertNodes)(editor, nodes$1, options);
	});
};
/**
* Insert a soft break at the current selection. If the selection is currently
* expanded, delete it first.
*/
const insertSoftBreak = (editor) => {
	editor.tf.withoutNormalizing(() => {
		if (editor.api.isExpanded()) editor.tf.delete();
		editor.tf.insertText("\n");
	});
};
const insertText = (editor, text, { marks: marks$1 = true, ...options } = {}) => {
	const at = getAt(editor, options.at);
	if (at) {
		import_dist$1.Transforms.insertText(editor, text, {
			...options,
			at
		});
		return;
	}
	if (editor.selection) if (marks$1 && editor.marks) {
		const node$2 = {
			text,
			...editor.marks
		};
		editor.tf.insertNodes(node$2, { voids: options.voids });
		editor.marks = null;
	} else import_dist$1.Transforms.insertText(editor, text, options);
};
const liftNodes$1 = (editor, options) => (0, import_dist$1.liftNodes)(editor, getQueryOptions(editor, options));
const hasSingleChildNest = (editor, node$2) => {
	if (ElementApi.isElement(node$2)) {
		const element = node$2;
		if (editor.api.isVoid(node$2)) return true;
		if (element.children.length === 1) return hasSingleChildNest(editor, element.children[0]);
		return false;
	}
	if (NodeApi.isEditor(node$2)) return false;
	return true;
};
const mergeNodes = (editor, options = {}) => {
	const _options = getQueryOptions(editor, options);
	editor.tf.withoutNormalizing(() => {
		let { at = editor.selection, match: match$1 } = _options;
		const { hanging = false, mode = "lowest", voids = false } = _options;
		if (!at) return;
		if (match$1 == null) if (PathApi.isPath(at)) {
			const [parent$2] = editor.api.parent(at);
			match$1 = (n) => parent$2.children.includes(n);
		} else match$1 = (n) => ElementApi.isElement(n) && editor.api.isBlock(n);
		if (!hanging && RangeApi.isRange(at)) at = editor.api.unhangRange(at);
		if (RangeApi.isRange(at)) if (RangeApi.isCollapsed(at)) at = at.anchor;
		else {
			const [, end$1] = RangeApi.edges(at);
			const pointRef$1 = editor.api.pointRef(end$1);
			editor.tf.delete({ at });
			at = pointRef$1.unref();
			if (_options.at == null) editor.tf.select(at);
		}
		const _nodes = editor.api.nodes({
			at,
			match: match$1,
			mode,
			voids
		});
		const [current] = Array.from(_nodes);
		const prev = editor.api.previous({
			at,
			match: match$1,
			mode,
			voids
		});
		if (!current || !prev) return;
		const [node$2, path$2] = current;
		const [prevNode, prevPath] = prev;
		if (path$2.length === 0 || prevPath.length === 0) return;
		const newPath = PathApi.next(prevPath);
		const commonPath = PathApi.common(path$2, prevPath);
		const isPreviousSibling = PathApi.isSibling(path$2, prevPath);
		const _levels = editor.api.levels({ at: path$2 });
		const levels$1 = new Set(Array.from(_levels, ([n]) => n).slice(commonPath.length).slice(0, -1));
		const emptyAncestor = editor.api.above({
			at: path$2,
			mode: "highest",
			match: (n) => levels$1.has(n) && hasSingleChildNest(editor, n)
		});
		const emptyRef = emptyAncestor && editor.api.pathRef(emptyAncestor[1]);
		let properties;
		let position;
		if (TextApi.isText(node$2) && TextApi.isText(prevNode)) {
			const { text, ...rest } = node$2;
			position = prevNode.text.length;
			properties = rest;
		} else if (ElementApi.isElement(node$2) && ElementApi.isElement(prevNode)) {
			const { children, ...rest } = node$2;
			position = prevNode.children.length;
			properties = rest;
		} else throw new TypeError(`Cannot merge the node at path [${path$2}] with the previous sibling because it is not the same kind: ${JSON.stringify(node$2)} ${JSON.stringify(prevNode)}`);
		if (!editor.api.shouldMergeNodes(prev, current, { reverse: _options.reverse })) return;
		if (!isPreviousSibling) editor.tf.moveNodes({
			at: path$2,
			to: newPath,
			voids
		});
		if (emptyRef) editor.tf.removeNodes({
			at: emptyRef.current,
			event: { type: "mergeNodes" },
			voids
		});
		if (emptyRef) emptyRef.unref();
		editor.tf.apply({
			path: newPath,
			position,
			properties,
			type: "merge_node"
		});
	});
};
const moveNodes$1 = (editor, { children, fromIndex = 0, ...opt }) => {
	const options = getQueryOptions(editor, opt);
	let moved = false;
	if (children) {
		if (!options.at) return moved;
		const entry = editor.api.node(options.at);
		if (!entry) return moved;
		const [node$2, path$2] = entry;
		if (!editor.api.isBlock(node$2)) return moved;
		for (let i = node$2.children.length - 1; i >= fromIndex; i--) {
			const childPath = [...path$2, i];
			const childNode = NodeApi.get(editor, childPath);
			if (!options.match || childNode && options.match(childNode, childPath)) {
				(0, import_dist$1.moveNodes)(editor, {
					...options,
					at: childPath
				});
				moved = true;
			}
		}
		return moved;
	}
	return (0, import_dist$1.moveNodes)(editor, options);
};
const moveSelection = (editor, options) => {
	(0, import_dist$1.move)(editor, options);
};
const removeNodes$1 = (editor, { children, previousEmptyBlock, ...opt } = {}) => {
	const options = getQueryOptions(editor, opt);
	editor.tf.withoutNormalizing(() => {
		if (previousEmptyBlock) {
			const entry = editor.api.block({ at: options.at });
			if (!entry) return;
			const prevEntry = editor.api.previous({
				at: entry[1],
				sibling: true
			});
			if (!prevEntry) return;
			const [prevNode, prevPath] = prevEntry;
			if (editor.api.isEmpty(prevNode)) editor.tf.removeNodes({ at: prevPath });
			return;
		}
		if (children && options.at) {
			for (const [, childPath] of NodeApi.children(editor, options.at, { reverse: true })) editor.tf.removeNodes({
				...options,
				at: childPath
			});
			return;
		}
		return (0, import_dist$1.removeNodes)(editor, getQueryOptions(editor, options));
	});
};
const setNodes$1 = (editor, props, { marks: marks$1, ...options } = {}) => {
	if (marks$1) {
		let at = getAt(editor, options.at) ?? editor.selection;
		if (!at) return;
		if (PathApi.isPath(at)) at = editor.api.range(at);
		if (!RangeApi.isRange(at)) return;
		const match$1 = (node$2, path$2) => {
			if (!TextApi.isText(node$2)) return false;
			const parentEntry = editor.api.parent(path$2);
			if (!parentEntry) return false;
			const [parentNode] = parentEntry;
			return !editor.api.isVoid(parentNode) || editor.api.markableVoid(parentNode);
		};
		const isExpandedRange = RangeApi.isExpanded(at);
		let markAcceptingVoidSelected = false;
		if (!isExpandedRange) {
			const selectedEntry = editor.api.node(at);
			if (!selectedEntry) return;
			const [selectedNode, selectedPath] = selectedEntry;
			if (selectedNode && match$1(selectedNode, selectedPath)) {
				const parentEntry = editor.api.parent(selectedPath);
				if (!parentEntry) return;
				const [parentNode] = parentEntry;
				markAcceptingVoidSelected = parentNode && editor.api.markableVoid(parentNode);
			}
		}
		if (isExpandedRange || markAcceptingVoidSelected) return (0, import_dist$1.setNodes)(editor, props, getQueryOptions(editor, {
			...options,
			at,
			match: match$1,
			split: true,
			voids: true
		}));
	}
	return (0, import_dist$1.setNodes)(editor, props, getQueryOptions(editor, options));
};
const buildSetNodeBatchOperations = (editor, updates) => {
	const ops = [];
	for (const { at, props } of updates) {
		if (at.length === 0) throw new Error("Cannot set properties on the root node.");
		const node$2 = NodeApi.get(editor, at);
		if (!node$2 || !NodeApi.isDescendant(node$2)) throw new Error(`Cannot build batched set_node operations because path [${at.join(",")}] does not exist.`);
		const properties = {};
		const newProperties = {};
		let hasChanges = false;
		for (const key in props) {
			if (!Object.hasOwn(props, key)) continue;
			if (key === "children" || key === "text") continue;
			const value = props[key];
			const currentValue = node$2[key];
			if (value === currentValue) continue;
			hasChanges = true;
			if (Object.hasOwn(node$2, key)) properties[key] = currentValue;
			if (value != null) newProperties[key] = value;
		}
		if (!hasChanges) continue;
		ops.push({
			type: "set_node",
			path: at,
			properties,
			newProperties
		});
	}
	return ops;
};
const applySetNodeBatchOperations = (editor, ops) => {
	if (ops.length === 0) return;
	const opKeys = /* @__PURE__ */ new Set();
	for (const op of ops) {
		if (op.path.length === 0) throw new Error("Cannot set properties on the root node.");
		const opKey = op.path.join(",");
		if (opKeys.has(opKey)) throw new Error(`setNodesBatch does not support duplicate update paths. Duplicate path: [${op.path.join(",")}]`);
		opKeys.add(opKey);
	}
	editor.tf.withoutNormalizing(() => {
		for (const op of ops) editor.apply(op);
	});
};
const setNodesBatch = (editor, updates) => {
	applySetNodeBatchOperations(editor, buildSetNodeBatchOperations(editor, updates));
};
const setPoint$1 = (editor, props, options) => {
	(0, import_dist$1.setPoint)(editor, props, options);
};
const setSelection$1 = (editor, props) => {
	(0, import_dist$1.setSelection)(editor, props);
};
const splitNodes$1 = (editor, options) => (0, import_dist$1.splitNodes)(editor, getQueryOptions(editor, options));
const unsetNodes$1 = (editor, props, options) => (0, import_dist$1.unsetNodes)(editor, props, getQueryOptions(editor, options));
const unwrapNodes$1 = (editor, options) => {
	(0, import_dist$1.unwrapNodes)(editor, getQueryOptions(editor, options));
};
const wrapNodes$1 = (editor, element, { children, ...opt } = {}) => {
	const options = getQueryOptions(editor, opt);
	if (options.at) options.at = editor.api.unhangRange(options.at, options);
	if (children) {
		const path$2 = editor.api.path(options.at);
		if (!path$2) return;
		const node$2 = NodeApi.get(editor, path$2);
		if (!node$2?.children) return;
		editor.tf.withoutNormalizing(() => {
			const firstChildPath = PathApi.firstChild(path$2);
			(0, import_dist$1.wrapNodes)(editor, element, {
				...options,
				at: firstChildPath
			});
			if (node$2.children.length > 1) editor.tf.moveNodes({
				at: path$2,
				children: true,
				fromIndex: 1,
				to: PathApi.child(firstChildPath, 1)
			});
		});
		return;
	}
	(0, import_dist$1.wrapNodes)(editor, element, options);
};
const addMarks = (editor, marks$1, { remove } = {}) => {
	if (!editor.selection) return;
	editor.tf.withoutNormalizing(() => {
		editor.tf.removeMarks([...(0, import_castArray.default)(remove), ...Object.keys(marks$1)]);
		Object.entries(marks$1).forEach(([key, value]) => {
			editor.tf.addMark(key, value);
		});
	});
};
const duplicateNodes = (editor, { block: block$1, nodes: nodes$1, ...options } = {}) => {
	const at = getAt(editor, options.at) ?? editor.selection;
	if (!nodes$1 && !block$1) return;
	const entries = nodes$1 ?? (at ? editor.api.blocks({ at }) : []);
	if (entries.length === 0) return;
	const lastEntry = entries.at(-1);
	const insertPath = PathApi.next(lastEntry[1]);
	const nodesToInsert = entries.map(([node$2]) => node$2);
	editor.tf.insertNodes(nodesToInsert, {
		at: insertPath,
		...options
	});
};
const removeMarks = (editor, keys, { at, shouldChange = true, ...options } = {}) => {
	const selection = at ?? editor.selection;
	if (!selection) return;
	const match$1 = (node$2, path$2) => {
		if (!TextApi.isText(node$2)) return false;
		const [parentNode] = editor.api.parent(path$2);
		return !editor.api.isVoid(parentNode) || editor.api.markableVoid(parentNode);
	};
	const expandedSelection = RangeApi.isExpanded(selection);
	let markAcceptingVoidSelected = false;
	if (!expandedSelection) {
		const [selectedNode, selectedPath] = editor.api.node(selection);
		if (selectedNode && match$1(selectedNode, selectedPath)) {
			const [parentNode] = editor.api.parent(selectedPath);
			markAcceptingVoidSelected = parentNode && editor.api.markableVoid(parentNode);
		}
	}
	if (keys && (expandedSelection || markAcceptingVoidSelected)) {
		const props = (0, import_castArray.default)(keys);
		editor.tf.unsetNodes(props, {
			at: selection,
			match: match$1,
			split: true,
			voids: true,
			...options
		});
	} else if (!at) {
		const marks$1 = { ...editor.api.marks() };
		if (keys) {
			(0, import_castArray.default)(keys).forEach((k) => {
				delete marks$1[k];
			});
			editor.marks = marks$1;
		} else editor.marks = {};
		if (shouldChange) editor.api.onChange();
	}
};
const replaceNodes = (editor, nodes$1, { at, children, removeNodes: removeOptions, ...options }) => {
	editor.tf.withoutNormalizing(() => {
		if (children) {
			if (!at) return;
			at = getAt(editor, at);
			const path$2 = editor.api.path(at);
			if (!path$2) return;
			editor.tf.removeNodes({
				...removeOptions,
				at: path$2,
				children: true
			});
			editor.tf.insertNodes(nodes$1, {
				...options,
				at: path$2.concat([0])
			});
		} else {
			editor.tf.removeNodes({
				...removeOptions,
				at
			});
			editor.tf.insertNodes(nodes$1, {
				...options,
				at
			});
		}
	});
};
const reset = (editor, options = {}) => {
	editor.tf.replaceNodes(editor.api.create.value(), {
		at: [],
		children: true,
		...options
	});
	if (!options.children) {
		editor.operations = [];
		editor.marks = null;
		if (editor.history?.undos) {
			editor.history.undos = [];
			editor.history.redos = [];
		}
	}
};
const toggleBlock = (editor, type, { defaultType: defaultTypeProp, someOptions, wrap, ...options } = {}) => {
	const at = options.at ?? editor.selection;
	if (!at) return;
	const isActive = editor.api.some({
		at,
		...someOptions,
		match: { type }
	});
	if (wrap) {
		if (isActive) editor.tf.unwrapNodes({
			at,
			match: { type }
		});
		else editor.tf.wrapNodes({
			children: [],
			type
		}, { at });
		return;
	}
	const defaultType = defaultTypeProp ?? editor.api.create.block().type ?? "p";
	if (isActive && type === defaultType) return;
	editor.tf.setNodes({ type: isActive ? defaultType : type }, {
		at,
		...options
	});
};
/** Add or remove mark in the selection. */
const toggleMark = (editor, key, { remove } = {}) => {
	if (!editor.selection) return;
	editor.tf.withoutNormalizing(() => {
		if (editor.api.hasMark(key)) {
			editor.tf.removeMark(key);
			return;
		}
		editor.tf.removeMarks([...(0, import_castArray.default)(remove), key]);
		editor.tf.addMark(key, true);
	});
};
/** Weakmaps for attaching state to the editor. */
const SAVING = /* @__PURE__ */ new WeakMap();
const MERGING = /* @__PURE__ */ new WeakMap();
const SPLITTING_ONCE = /* @__PURE__ */ new WeakMap();
/** `HistoryApi` contains helpers for history-enabled editors. */
const HistoryApi = {
	isHistory(value) {
		return isPlainObject$3(value) && Array.isArray(value.redos) && Array.isArray(value.undos) && (value.redos.length === 0 || OperationApi.isOperationList(value.redos[0].operations)) && (value.undos.length === 0 || OperationApi.isOperationList(value.undos[0].operations));
	},
	isMerging(editor) {
		return MERGING.get(editor);
	},
	isSaving(editor) {
		return SAVING.get(editor);
	},
	isSplittingOnce(editor) {
		return SPLITTING_ONCE.get(editor);
	},
	redo(editor) {
		editor.redo();
	},
	setSplittingOnce(editor, value) {
		SPLITTING_ONCE.set(editor, value);
	},
	undo(editor) {
		editor.undo();
	},
	withMerging(editor, fn) {
		const prev = editor.api.isMerging();
		MERGING.set(editor, true);
		try {
			fn();
		} finally {
			MERGING.set(editor, prev);
		}
	},
	withNewBatch(editor, fn) {
		const prevMerging = editor.api.isMerging();
		const prevSplitting = editor.api.isSplittingOnce();
		MERGING.set(editor, true);
		SPLITTING_ONCE.set(editor, true);
		try {
			fn();
		} finally {
			MERGING.set(editor, prevMerging);
			if (!prevSplitting) SPLITTING_ONCE.delete(editor);
		}
	},
	withoutMerging(editor, fn) {
		const prev = editor.api.isMerging();
		MERGING.set(editor, false);
		try {
			fn();
		} finally {
			MERGING.set(editor, prev);
		}
	},
	withoutSaving(editor, fn) {
		const prev = editor.api.isSaving();
		SAVING.set(editor, false);
		try {
			fn();
		} finally {
			SAVING.set(editor, prev);
		}
	}
};
const noop = (name, returnValue) => () => {
	console.warn(`[OVERRIDE_MISSING] The method editor.${name}() has not been implemented or overridden. This may cause unexpected behavior. Please ensure that all required editor methods are properly defined.`);
	return returnValue;
};
const createEditor = ({ children, selection } = {}) => {
	const editor = (0, import_dist$1.createEditor)();
	if (children) editor.children = children;
	if (selection) editor.selection = selection;
	Object.assign(editor, {
		apply: bindFirst(import_dist$1.apply, editor),
		isElementReadOnly: editor.isElementReadOnly,
		isInline: editor.isInline,
		isSelectable: editor.isSelectable,
		isVoid: editor.isVoid,
		markableVoid: editor.markableVoid,
		onChange: editor.onChange
	});
	Object.assign(editor, {
		addMark: bindFirst(addMark$1, editor),
		deleteBackward: bindFirst(deleteBackward$1, editor),
		deleteForward: bindFirst(deleteForward$1, editor),
		deleteFragment: bindFirst(deleteFragment$1, editor),
		getDirtyPaths: bindFirst(import_dist$1.getDirtyPaths, editor),
		getFragment: bindFirst(getFragment$1, editor),
		insertBreak: bindFirst(insertBreak$1, editor),
		insertFragment: bindFirst(insertFragment$1, editor),
		insertNode: bindFirst(insertNode, editor),
		insertSoftBreak: bindFirst(insertSoftBreak, editor),
		insertText: bindFirst(insertText, editor),
		normalizeNode: bindFirst(normalizeNode$1, editor),
		removeMark: bindFirst(removeEditorMark, editor),
		shouldNormalize: bindFirst(import_dist$1.shouldNormalize, editor)
	});
	Object.assign(editor, {
		above: bindFirst(above$1, editor),
		after: bindFirst(getPointAfter, editor),
		before: bindFirst(getPointBefore, editor),
		collapse: bindFirst(collapseSelection, editor),
		delete: bindFirst(deleteText, editor),
		deselect: bindFirst(deselect$1, editor),
		deselectDOM: bindFirst(deselectDOM, editor),
		edges: bindFirst(getEdgePoints, editor),
		elementReadOnly: bindFirst(isElementReadOnly, editor),
		end: bindFirst(getEndPoint, editor),
		first: bindFirst(getFirstNode, editor),
		fragment: bindFirst(getFragment$1, editor),
		getMarks: bindFirst(getMarks, editor),
		hasBlocks: bindFirst(hasBlocks$1, editor),
		hasInlines: bindFirst(hasInlines$1, editor),
		hasPath: bindFirst(import_dist$1.hasPath, editor),
		hasRange: bindFirst(hasRange$1, editor),
		hasTexts: bindFirst(hasTexts$1, editor),
		insertNodes: bindFirst(insertNodes$1, editor),
		isBlock: bindFirst(isBlock$1, editor),
		isEdge: bindFirst(isEdgePoint, editor),
		isEmpty: bindFirst(isEmpty$1, editor),
		isEnd: bindFirst(isEndPoint, editor),
		isNormalizing: bindFirst(isEditorNormalizing, editor),
		isStart: bindFirst(isStartPoint, editor),
		last: bindFirst(last$1, editor),
		leaf: bindFirst(getLeafNode, editor),
		levels: bindFirst(getLevels, editor),
		liftNodes: bindFirst(liftNodes$1, editor),
		mergeNodes: bindFirst(mergeNodes, editor),
		move: bindFirst(moveSelection, editor),
		moveNodes: bindFirst(moveNodes$1, editor),
		next: bindFirst(next, editor),
		node: bindFirst(node$1, editor),
		nodes: bindFirst(nodes, editor),
		normalize: bindFirst(normalizeEditor, editor),
		parent: bindFirst(parent$1, editor),
		path: bindFirst(path$1, editor),
		pathRef: bindFirst(createPathRef, editor),
		pathRefs: bindFirst(getPathRefs, editor),
		point: bindFirst(getPoint, editor),
		pointRef: bindFirst(createPointRef, editor),
		pointRefs: bindFirst(getPointRefs, editor),
		positions: bindFirst(getPositions, editor),
		previous: bindFirst(previous, editor),
		range: bindFirst(range$1, editor),
		rangeRef: bindFirst(createRangeRef, editor),
		rangeRefs: bindFirst(getRangeRefs, editor),
		removeNodes: bindFirst(removeNodes$1, editor),
		select: bindFirst(select$1, editor),
		setNodes: bindFirst(setNodes$1, editor),
		setNodesBatch: bindFirst(setNodesBatch, editor),
		setNormalizing: bindFirst(import_dist$1.setNormalizing, editor),
		setPoint: bindFirst(setPoint$1, editor),
		setSelection: bindFirst(setSelection$1, editor),
		shouldMergeNodes: bindFirst(shouldMergeNodes, editor),
		splitNodes: bindFirst(splitNodes$1, editor),
		start: bindFirst(getStartPoint, editor),
		string: bindFirst(getEditorString, editor),
		unhangRange: bindFirst(unhangRange$1, editor),
		unsetNodes: bindFirst(unsetNodes$1, editor),
		unwrapNodes: bindFirst(unwrapNodes$1, editor),
		void: bindFirst(getVoidNode, editor),
		withoutNormalizing: bindFirst(withoutNormalizing$1, editor),
		wrapNodes: bindFirst(wrapNodes$1, editor)
	});
	Object.assign(editor, {
		history: {
			redos: [],
			undos: []
		},
		meta: { isNormalizing: false },
		redo: noop("redo"),
		undo: noop("undo"),
		writeHistory: noop("writeHistory")
	});
	Object.assign(editor, {
		insertData: noop("insertData"),
		insertFragmentData: noop("insertFragmentData", false),
		insertTextData: noop("insertTextData", false),
		setFragmentData: noop("setFragmentData")
	});
	const api = {
		block: bindFirst(block, editor),
		blocks: bindFirst(blocks, editor),
		create: {
			block: (props) => ({
				children: [{ text: "" }],
				type: "p",
				...props
			}),
			value: () => [api.create.block()]
		},
		descendant: bindFirst(descendant, editor),
		edgeBlocks: bindFirst(edgeBlocks, editor),
		findDocumentOrShadowRoot: bindFirst(findDocumentOrShadowRoot, editor),
		findEventRange: bindFirst(findEventRange, editor),
		findKey: bindFirst(findKey, editor),
		findPath: bindFirst(findPath, editor),
		getWindow: bindFirst(getWindow, editor),
		hasDOMNode: bindFirst(hasDOMNode, editor),
		hasEditableTarget: bindFirst(hasEditableTarget, editor),
		hasMark: bindFirst(hasMark, editor),
		hasRange: bindFirst(hasRange$1, editor),
		hasSelectableTarget: bindFirst(hasSelectableTarget, editor),
		hasTarget: bindFirst(hasTarget, editor),
		isAt: bindFirst(isAt, editor),
		isComposing: bindFirst(isComposing, editor),
		isEditorEnd: bindFirst(isEditorEnd, editor),
		isFocused: bindFirst(isFocused, editor),
		isMerging: bindFirst(HistoryApi.isMerging, editor),
		isReadOnly: bindFirst(isReadOnly, editor),
		isSaving: bindFirst(HistoryApi.isSaving, editor),
		isSelected: bindFirst(isSelected, editor),
		isSplittingOnce: bindFirst(HistoryApi.isSplittingOnce, editor),
		isTargetInsideNonReadonlyVoid: bindFirst(isTargetInsideNonReadonlyVoid, editor),
		isText: bindFirst(isText, editor),
		mark: bindFirst(mark, editor),
		nodesRange: bindFirst(nodesRange, editor),
		prop,
		scrollIntoView: bindFirst(scrollIntoView, editor),
		some: bindFirst(some, editor),
		toDOMNode: bindFirst(toDOMNode, editor),
		toDOMPoint: bindFirst(toDOMPoint, editor),
		toDOMRange: bindFirst(toDOMRange, editor),
		toSlateNode: bindFirst(toSlateNode, editor),
		toSlatePoint: bindFirst(toSlatePoint, editor),
		toSlateRange: bindFirst(toSlateRange, editor),
		isCollapsed: () => RangeApi.isCollapsed(editor.selection),
		isExpanded: () => RangeApi.isExpanded(editor.selection),
		shouldNormalizeNode: () => true
	};
	const transforms = {
		addMarks: bindFirst(addMarks, editor),
		blur: bindFirst(blur, editor),
		deselectDOM: bindFirst(deselectDOM, editor),
		duplicateNodes: bindFirst(duplicateNodes, editor),
		focus: bindFirst(focus, editor),
		removeMarks: bindFirst(removeMarks, editor),
		replaceNodes: bindFirst(replaceNodes, editor),
		reset: bindFirst(reset, editor),
		setSplittingOnce: bindFirst(HistoryApi.setSplittingOnce, editor),
		toggleBlock: bindFirst(toggleBlock, editor),
		toggleMark: bindFirst(toggleMark, editor),
		withMerging: bindFirst(HistoryApi.withMerging, editor),
		withNewBatch: bindFirst(HistoryApi.withNewBatch, editor),
		withoutMerging: bindFirst(HistoryApi.withoutMerging, editor),
		withoutSaving: bindFirst(HistoryApi.withoutSaving, editor),
		escape: () => false,
		moveLine: () => false,
		selectAll: () => false,
		tab: () => false
	};
	editor.api = api;
	editor.tf = transforms;
	editor.transforms = transforms;
	syncLegacyMethods(editor);
	return editor;
};
const isChildOf = (path$2, parent$2) => path$2.length === parent$2.length + 1 && PathApi.isParent(parent$2, path$2);
const mapPath = (path$2, by) => PathApi.transform(path$2, by);
const mapSlot = (path$2, by) => {
	if ((by.type === "remove_node" || by.type === "merge_node") && PathApi.equals(by.path, path$2)) return path$2;
	if (by.type === "move_node" && PathApi.equals(by.path, path$2)) return PathApi.transform(path$2, {
		node: { text: "" },
		path: by.newPath,
		type: "insert_node"
	});
	return mapPath(path$2, by);
};
const mapOffset = ({ offset, path: path$2 }, by, side) => {
	if (by.type === "set_selection" || by.type === "set_node") return {
		offset,
		path: path$2
	};
	if ((by.type === "insert_node" || by.type === "remove_node" || by.type === "split_node" || by.type === "merge_node") && isChildOf(by.path, path$2)) {
		const index = by.path.at(-1);
		if (by.type === "insert_node" || by.type === "split_node") {
			const at = by.type === "split_node" ? index + 1 : index;
			if (at < offset || at === offset && side === "after") offset++;
		} else if (by.type === "remove_node") {
			if (index < offset) offset--;
		} else if (index < offset) offset--;
		else if (index === offset) return null;
		const mapped = mapPath(path$2, by);
		return mapped && {
			offset,
			path: mapped
		};
	}
	if (by.type === "move_node") {
		const to = PathApi.transform(by.path, by);
		if (isChildOf(by.path, path$2) || to !== null && isChildOf(to, path$2)) return null;
	}
	const point$1 = PointApi.transform({
		offset,
		path: path$2
	}, by, { affinity: side === "after" ? "forward" : "backward" });
	return point$1 && {
		offset: point$1.offset,
		path: point$1.path
	};
};
const transformRemoveText = (op, by) => {
	const end$1 = op.offset + op.text.length;
	if (by.type !== "set_selection" && PathApi.equals(by.path, op.path)) {
		if (by.type === "insert_text" && by.offset > op.offset && by.offset < end$1) {
			const split = by.offset - op.offset;
			return [{
				...op,
				text: op.text.slice(0, split)
			}, {
				...op,
				offset: op.offset + by.text.length,
				text: op.text.slice(split)
			}];
		}
		if (by.type === "remove_text") {
			const removedStart = by.offset;
			const removedEnd = by.offset + by.text.length;
			let text = "";
			for (let i = op.offset; i < end$1; i++) if (i < removedStart || i >= removedEnd) text += op.text[i - op.offset];
			if (!text) return [];
			const offset = op.offset - Math.max(0, Math.min(op.offset, removedEnd) - removedStart);
			return [{
				...op,
				offset,
				text
			}];
		}
		if (by.type === "split_node" && by.position > op.offset && by.position < end$1) {
			const split = by.position - op.offset;
			return [{
				...op,
				text: op.text.slice(0, split)
			}, {
				...op,
				offset: 0,
				path: PathApi.next(op.path),
				text: op.text.slice(split)
			}];
		}
	}
	const start$1 = mapOffset({
		offset: op.offset,
		path: op.path
	}, by, "after");
	return start$1 ? [{
		...op,
		offset: start$1.offset,
		path: start$1.path
	}] : [];
};
const transform = (op, by, side) => {
	switch (op.type) {
		case "insert_node": {
			if (by.type === "insert_node" && PathApi.equals(by.path, op.path) && side === "before") return [op];
			const path$2 = mapSlot(op.path, by);
			return path$2 ? [{
				...op,
				path: path$2
			}] : [];
		}
		case "insert_text": {
			const at = mapOffset({
				offset: op.offset,
				path: op.path
			}, by, side);
			return at ? [{
				...op,
				offset: at.offset,
				path: at.path
			}] : [];
		}
		case "merge_node": {
			const path$2 = mapPath(op.path, by);
			const previousPath = PathApi.previous(op.path);
			if (!path$2 || !previousPath) return null;
			const previous$1 = mapOffset({
				offset: op.position,
				path: previousPath
			}, by, "after");
			const target = PathApi.previous(path$2);
			if (!previous$1 || !target || !PathApi.equals(previous$1.path, target)) return null;
			return [{
				...op,
				path: path$2,
				position: previous$1.offset
			}];
		}
		case "move_node": {
			const path$2 = mapPath(op.path, by);
			if (!path$2) return [];
			const newPath = mapSlot(op.newPath, by);
			return newPath ? [{
				...op,
				newPath,
				path: path$2
			}] : null;
		}
		case "remove_node":
		case "set_node": {
			const path$2 = mapPath(op.path, by);
			return path$2 ? [{
				...op,
				path: path$2
			}] : [];
		}
		case "remove_text": return transformRemoveText(op, by);
		case "set_selection": return [op];
		case "split_node": {
			if (!mapPath(op.path, by)) return [];
			const at = mapOffset({
				offset: op.position,
				path: op.path
			}, by, "before");
			return at ? [{
				...op,
				path: at.path,
				position: at.offset
			}] : null;
		}
	}
};
const unchanged = (op, next$1) => {
	const a = op;
	const b = next$1;
	return a.text === b.text && a.offset === b.offset && a.position === b.position && (a.path === b.path || PathApi.equals(a.path, b.path)) && (a.newPath === b.newPath || PathApi.equals(a.newPath, b.newPath));
};
const transformOperation = (op, by, side) => {
	const result = transform(op, by, side);
	if (result?.length === 1 && unchanged(op, result[0])) return [op];
	return result;
};
const opposite = (side) => side === "after" ? "before" : "after";
const transformOperations = (ops, by, side) => {
	if (ops.length === 0 || by.length === 0) return [ops, by];
	if (ops.length > 1) {
		const first$1 = transformOperations([ops[0]], by, side);
		if (!first$1) return null;
		const rest = transformOperations(ops.slice(1), first$1[1], side);
		if (!rest) return null;
		return [first$1[0].concat(rest[0]), rest[1]];
	}
	if (by.length > 1) {
		const first$1 = transformOperations(ops, [by[0]], side);
		if (!first$1) return null;
		const rest = transformOperations(first$1[0], by.slice(1), side);
		if (!rest) return null;
		return [rest[0], first$1[1].concat(rest[1])];
	}
	const op = transformOperation(ops[0], by[0], side);
	const other = transformOperation(by[0], ops[0], opposite(side));
	return op && other ? [op, other] : null;
};
const transformRange = (range$2, ops) => {
	let current = range$2 ?? null;
	for (const op of ops) {
		if (!current) return null;
		current = RangeApi.transform(current, op, { affinity: "inward" });
	}
	return current;
};
const same = (a, b) => a.length === b.length && a.every((op, index) => op === b[index]);
const rebaseRedos = (redos, op) => {
	let unsaved = [op];
	for (let i = redos.length - 1; i >= 0 && unsaved.length > 0; i--) {
		const batch = redos[i];
		const result = transformOperations(batch.operations, unsaved, "after");
		if (!result || result[0].length === 0) {
			redos.splice(0, i + 1);
			return;
		}
		batch.selectionBefore = transformRange(batch.selectionBefore, unsaved);
		if (!same(result[0], batch.operations)) batch.operations = result[0];
		unsaved = result[1];
		if (batch.selectionAfter !== void 0) batch.selectionAfter = transformRange(batch.selectionAfter, unsaved);
	}
};
const rebaseUndos = (undos, op) => {
	let unsaved = [op];
	for (let i = undos.length - 1; i >= 0 && unsaved.length > 0; i--) {
		const batch = undos[i];
		const inverse = batch.operations.map(OperationApi.inverse).reverse();
		const result = transformOperations(inverse, unsaved, "after");
		if (!result) {
			unsaved = batch.operations.concat(unsaved);
			undos.splice(i, 1);
			continue;
		}
		unsaved = result[1];
		if (result[0].length === 0) {
			undos.splice(i, 1);
			continue;
		}
		if (!same(result[0], inverse)) batch.operations = result[0].map(OperationApi.inverse).reverse();
		batch.selectionBefore = transformRange(batch.selectionBefore, unsaved);
	}
};
const rebaseHistory = (history, op) => {
	rebaseRedos(history.redos, op);
	rebaseUndos(history.undos, op);
};
const cloneRange = (range$2) => range$2 ? {
	anchor: { ...range$2.anchor },
	focus: { ...range$2.focus }
} : null;
/**
* The `withHistory` plugin keeps track of the operation history of a Slate
* editor as operations are applied to it, using undo and redo stacks.
*/
const withHistory = (editor) => {
	const e = editor;
	const { apply: apply$1, setChildren } = e;
	const normalizing = e;
	const { normalize: normalize$1 } = normalizing;
	let isSettled = true;
	let isReplaying = false;
	e.history = {
		redos: [],
		undos: []
	};
	e.redo = () => {
		const { history } = e;
		const { redos } = history;
		if (redos.length > 0) {
			const batch = redos.at(-1);
			isReplaying = true;
			try {
				e.tf.withoutSaving(() => {
					e.tf.withoutNormalizing(() => {
						for (const op of batch.operations) e.apply(op);
					});
				});
			} finally {
				isReplaying = false;
			}
			const selectionAfter = batch.selectionAfter ?? batch.selectionBefore;
			if (selectionAfter) e.tf.select(selectionAfter);
			history.redos.pop();
			e.writeHistory("undos", batch);
		}
	};
	e.undo = () => {
		const { history } = e;
		const { undos } = history;
		if (undos.length > 0) {
			const batch = undos.at(-1);
			const selectionAfter = cloneRange(e.selection);
			isReplaying = true;
			try {
				e.tf.withoutSaving(() => {
					e.tf.withoutNormalizing(() => {
						const inverseOps = batch.operations.map(OperationApi.inverse).reverse();
						for (const op of inverseOps) e.apply(op);
						if (batch.selectionBefore) e.tf.select(batch.selectionBefore);
					});
				});
			} finally {
				isReplaying = false;
			}
			e.writeHistory("redos", {
				...batch,
				selectionAfter
			});
			history.undos.pop();
		}
	};
	e.apply = (op) => {
		const { history, operations } = e;
		const { undos } = history;
		const lastBatch = undos.at(-1);
		const lastOp = lastBatch?.operations.at(-1);
		let save = e.api.isSaving();
		let merge = e.api.isMerging();
		if (save == null) save = shouldSave(op, lastOp);
		if (save) {
			if (merge == null) if (lastBatch == null) merge = false;
			else if (lastOp && operations.includes(lastOp)) merge = true;
			else merge = shouldMerge(op, lastOp);
			if (!merge && !isSettled && lastBatch && lastOp && operations.includes(lastOp)) merge = true;
			if (e.api.isSplittingOnce()) {
				merge = false;
				e.tf.setSplittingOnce(void 0);
			}
			if (lastBatch && merge) lastBatch.operations.push(op);
			else {
				const batch = {
					operations: [op],
					selectionBefore: e.selection
				};
				e.writeHistory("undos", batch);
			}
			while (undos.length > 100) undos.shift();
			history.redos = [];
		} else if (!isReplaying && op.type !== "set_selection") rebaseHistory(history, op);
		isSettled = false;
		apply$1(op);
	};
	normalizing.normalize = (options) => {
		normalize$1(options);
		if (e.api.isNormalizing()) isSettled = true;
	};
	e.setNodesBatch = (updates) => {
		applySetNodeBatchOperations(e, buildSetNodeBatchOperations(e, updates));
	};
	if (setChildren) e.setChildren = (children) => {
		const previous$1 = e.history.undos.at(-1);
		const count = previous$1?.operations.length;
		e.tf.withNewBatch(() => setChildren(children));
		const current = e.history.undos.at(-1);
		if (current !== previous$1 || current?.operations.length !== count) e.tf.setSplittingOnce(true);
	};
	e.writeHistory = (stack, batch) => {
		e.history[stack].push(batch);
	};
	syncLegacyMethods(e);
	return e;
};
/** Check whether to merge an operation into the previous operation. */
const shouldMerge = (op, prev) => {
	if (prev && op.type === "insert_text" && prev.type === "insert_text" && op.offset === prev.offset + prev.text.length && PathApi.equals(op.path, prev.path)) return true;
	if (prev && op.type === "remove_text" && prev.type === "remove_text" && op.offset + op.text.length === prev.offset && PathApi.equals(op.path, prev.path)) return true;
	return false;
};
/** Check whether an operation needs to be saved to the history. */
const shouldSave = (op, _) => {
	if (op.type === "set_selection") return false;
	return true;
};
const POOL_SIZE_MULTIPLIER = 128;
let pool;
let poolOffset;
function fillPool(bytes) {
	if (bytes < 0) throw new RangeError("Wrong ID size");
	try {
		if (!pool || pool.length < bytes) {
			pool = Buffer.allocUnsafe(bytes * POOL_SIZE_MULTIPLIER);
			webcrypto.getRandomValues(pool);
			poolOffset = 0;
		} else if (poolOffset + bytes > pool.length) {
			webcrypto.getRandomValues(pool);
			poolOffset = 0;
		}
	} catch (e) {
		pool = void 0;
		throw e;
	}
	poolOffset += bytes;
}
function nanoid(size = 21) {
	fillPool(size |= 0);
	let id = "";
	for (let i = poolOffset - size; i < poolOffset; i++) id += "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict"[pool[i] & 63];
	return id;
}
var require__defineProperty = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var getNative = require__getNative();
	module.exports = function() {
		try {
			var func = getNative(Object, "defineProperty");
			func({}, "", {});
			return func;
		} catch (e) {}
	}();
}));
var require__baseAssignValue = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var defineProperty = require__defineProperty();
	/**
	* The base implementation of `assignValue` and `assignMergeValue` without
	* value checks.
	*
	* @private
	* @param {Object} object The object to modify.
	* @param {string} key The key of the property to assign.
	* @param {*} value The value to assign.
	*/
	function baseAssignValue(object, key, value) {
		if (key == "__proto__" && defineProperty) defineProperty(object, key, {
			"configurable": true,
			"enumerable": true,
			"value": value,
			"writable": true
		});
		else object[key] = value;
	}
	module.exports = baseAssignValue;
}));
var require__assignMergeValue = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseAssignValue = require__baseAssignValue();
	var eq = require_eq();
	/**
	* This function is like `assignValue` except that it doesn't assign
	* `undefined` values.
	*
	* @private
	* @param {Object} object The object to modify.
	* @param {string} key The key of the property to assign.
	* @param {*} value The value to assign.
	*/
	function assignMergeValue(object, key, value) {
		if (value !== void 0 && !eq(object[key], value) || value === void 0 && !(key in object)) baseAssignValue(object, key, value);
	}
	module.exports = assignMergeValue;
}));
var require__cloneBuffer = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var root = require__root();
	/** Detect free variable `exports`. */
	var freeExports = typeof exports == "object" && exports && !exports.nodeType && exports;
	/** Detect free variable `module`. */
	var freeModule = freeExports && typeof module == "object" && module && !module.nodeType && module;
	/** Built-in value references. */
	var Buffer = freeModule && freeModule.exports === freeExports ? root.Buffer : void 0;
	var allocUnsafe = Buffer ? Buffer.allocUnsafe : void 0;
	/**
	* Creates a clone of  `buffer`.
	*
	* @private
	* @param {Buffer} buffer The buffer to clone.
	* @param {boolean} [isDeep] Specify a deep clone.
	* @returns {Buffer} Returns the cloned buffer.
	*/
	function cloneBuffer(buffer, isDeep) {
		if (isDeep) return buffer.slice();
		var length = buffer.length, result = allocUnsafe ? allocUnsafe(length) : new buffer.constructor(length);
		buffer.copy(result);
		return result;
	}
	module.exports = cloneBuffer;
}));
var require__cloneArrayBuffer = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Uint8Array = require__Uint8Array();
	/**
	* Creates a clone of `arrayBuffer`.
	*
	* @private
	* @param {ArrayBuffer} arrayBuffer The array buffer to clone.
	* @returns {ArrayBuffer} Returns the cloned array buffer.
	*/
	function cloneArrayBuffer(arrayBuffer) {
		var result = new arrayBuffer.constructor(arrayBuffer.byteLength);
		new Uint8Array(result).set(new Uint8Array(arrayBuffer));
		return result;
	}
	module.exports = cloneArrayBuffer;
}));
var require__cloneTypedArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var cloneArrayBuffer = require__cloneArrayBuffer();
	/**
	* Creates a clone of `typedArray`.
	*
	* @private
	* @param {Object} typedArray The typed array to clone.
	* @param {boolean} [isDeep] Specify a deep clone.
	* @returns {Object} Returns the cloned typed array.
	*/
	function cloneTypedArray(typedArray, isDeep) {
		var buffer = isDeep ? cloneArrayBuffer(typedArray.buffer) : typedArray.buffer;
		return new typedArray.constructor(buffer, typedArray.byteOffset, typedArray.length);
	}
	module.exports = cloneTypedArray;
}));
var require__copyArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Copies the values of `source` to `array`.
	*
	* @private
	* @param {Array} source The array to copy values from.
	* @param {Array} [array=[]] The array to copy values to.
	* @returns {Array} Returns `array`.
	*/
	function copyArray(source, array) {
		var index = -1, length = source.length;
		array || (array = Array(length));
		while (++index < length) array[index] = source[index];
		return array;
	}
	module.exports = copyArray;
}));
var require__baseCreate = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isObject = require_isObject();
	/** Built-in value references. */
	var objectCreate = Object.create;
	module.exports = function() {
		function object() {}
		return function(proto) {
			if (!isObject(proto)) return {};
			if (objectCreate) return objectCreate(proto);
			object.prototype = proto;
			var result = new object();
			object.prototype = void 0;
			return result;
		};
	}();
}));
var require__initCloneObject = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseCreate = require__baseCreate();
	var getPrototype = require__getPrototype();
	var isPrototype = require__isPrototype();
	/**
	* Initializes an object clone.
	*
	* @private
	* @param {Object} object The object to clone.
	* @returns {Object} Returns the initialized clone.
	*/
	function initCloneObject(object) {
		return typeof object.constructor == "function" && !isPrototype(object) ? baseCreate(getPrototype(object)) : {};
	}
	module.exports = initCloneObject;
}));
var require_isArrayLikeObject = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isArrayLike = require_isArrayLike();
	var isObjectLike = require_isObjectLike();
	/**
	* This method is like `_.isArrayLike` except that it also checks if `value`
	* is an object.
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is an array-like object,
	*  else `false`.
	* @example
	*
	* _.isArrayLikeObject([1, 2, 3]);
	* // => true
	*
	* _.isArrayLikeObject(document.body.children);
	* // => true
	*
	* _.isArrayLikeObject('abc');
	* // => false
	*
	* _.isArrayLikeObject(_.noop);
	* // => false
	*/
	function isArrayLikeObject(value) {
		return isObjectLike(value) && isArrayLike(value);
	}
	module.exports = isArrayLikeObject;
}));
var require__safeGet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Gets the value at `key`, unless `key` is "__proto__" or "constructor".
	*
	* @private
	* @param {Object} object The object to query.
	* @param {string} key The key of the property to get.
	* @returns {*} Returns the property value.
	*/
	function safeGet(object, key) {
		if (key === "constructor" && typeof object[key] === "function") return;
		if (key == "__proto__") return;
		return object[key];
	}
	module.exports = safeGet;
}));
var require__assignValue = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseAssignValue = require__baseAssignValue();
	var eq = require_eq();
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* Assigns `value` to `key` of `object` if the existing value is not equivalent
	* using [`SameValueZero`](http://ecma-international.org/ecma-262/7.0/#sec-samevaluezero)
	* for equality comparisons.
	*
	* @private
	* @param {Object} object The object to modify.
	* @param {string} key The key of the property to assign.
	* @param {*} value The value to assign.
	*/
	function assignValue(object, key, value) {
		var objValue = object[key];
		if (!(hasOwnProperty.call(object, key) && eq(objValue, value)) || value === void 0 && !(key in object)) baseAssignValue(object, key, value);
	}
	module.exports = assignValue;
}));
var require__copyObject = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var assignValue = require__assignValue();
	var baseAssignValue = require__baseAssignValue();
	/**
	* Copies properties of `source` to `object`.
	*
	* @private
	* @param {Object} source The object to copy properties from.
	* @param {Array} props The property identifiers to copy.
	* @param {Object} [object={}] The object to copy properties to.
	* @param {Function} [customizer] The function to customize copied values.
	* @returns {Object} Returns `object`.
	*/
	function copyObject(source, props, object, customizer) {
		var isNew = !object;
		object || (object = {});
		var index = -1, length = props.length;
		while (++index < length) {
			var key = props[index];
			var newValue = customizer ? customizer(object[key], source[key], key, object, source) : void 0;
			if (newValue === void 0) newValue = source[key];
			if (isNew) baseAssignValue(object, key, newValue);
			else assignValue(object, key, newValue);
		}
		return object;
	}
	module.exports = copyObject;
}));
var require__nativeKeysIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* This function is like
	* [`Object.keys`](http://ecma-international.org/ecma-262/7.0/#sec-object.keys)
	* except that it includes inherited enumerable properties.
	*
	* @private
	* @param {Object} object The object to query.
	* @returns {Array} Returns the array of property names.
	*/
	function nativeKeysIn(object) {
		var result = [];
		if (object != null) for (var key in Object(object)) result.push(key);
		return result;
	}
	module.exports = nativeKeysIn;
}));
var require__baseKeysIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var isObject = require_isObject();
	var isPrototype = require__isPrototype();
	var nativeKeysIn = require__nativeKeysIn();
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* The base implementation of `_.keysIn` which doesn't treat sparse arrays as dense.
	*
	* @private
	* @param {Object} object The object to query.
	* @returns {Array} Returns the array of property names.
	*/
	function baseKeysIn(object) {
		if (!isObject(object)) return nativeKeysIn(object);
		var isProto = isPrototype(object), result = [];
		for (var key in object) if (!(key == "constructor" && (isProto || !hasOwnProperty.call(object, key)))) result.push(key);
		return result;
	}
	module.exports = baseKeysIn;
}));
var require_keysIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayLikeKeys = require__arrayLikeKeys();
	var baseKeysIn = require__baseKeysIn();
	var isArrayLike = require_isArrayLike();
	/**
	* Creates an array of the own and inherited enumerable property names of `object`.
	*
	* **Note:** Non-object values are coerced to objects.
	*
	* @static
	* @memberOf _
	* @since 3.0.0
	* @category Object
	* @param {Object} object The object to query.
	* @returns {Array} Returns the array of property names.
	* @example
	*
	* function Foo() {
	*   this.a = 1;
	*   this.b = 2;
	* }
	*
	* Foo.prototype.c = 3;
	*
	* _.keysIn(new Foo);
	* // => ['a', 'b', 'c'] (iteration order is not guaranteed)
	*/
	function keysIn(object) {
		return isArrayLike(object) ? arrayLikeKeys(object, true) : baseKeysIn(object);
	}
	module.exports = keysIn;
}));
var require_toPlainObject = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var copyObject = require__copyObject();
	var keysIn = require_keysIn();
	/**
	* Converts `value` to a plain object flattening inherited enumerable string
	* keyed properties of `value` to own properties of the plain object.
	*
	* @static
	* @memberOf _
	* @since 3.0.0
	* @category Lang
	* @param {*} value The value to convert.
	* @returns {Object} Returns the converted plain object.
	* @example
	*
	* function Foo() {
	*   this.b = 2;
	* }
	*
	* Foo.prototype.c = 3;
	*
	* _.assign({ 'a': 1 }, new Foo);
	* // => { 'a': 1, 'b': 2 }
	*
	* _.assign({ 'a': 1 }, _.toPlainObject(new Foo));
	* // => { 'a': 1, 'b': 2, 'c': 3 }
	*/
	function toPlainObject(value) {
		return copyObject(value, keysIn(value));
	}
	module.exports = toPlainObject;
}));
var require__baseMergeDeep = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var assignMergeValue = require__assignMergeValue();
	var cloneBuffer = require__cloneBuffer();
	var cloneTypedArray = require__cloneTypedArray();
	var copyArray = require__copyArray();
	var initCloneObject = require__initCloneObject();
	var isArguments = require_isArguments();
	var isArray = require_isArray();
	var isArrayLikeObject = require_isArrayLikeObject();
	var isBuffer = require_isBuffer();
	var isFunction = require_isFunction();
	var isObject = require_isObject();
	var isPlainObject = require_isPlainObject();
	var isTypedArray = require_isTypedArray();
	var safeGet = require__safeGet();
	var toPlainObject = require_toPlainObject();
	/**
	* A specialized version of `baseMerge` for arrays and objects which performs
	* deep merges and tracks traversed objects enabling objects with circular
	* references to be merged.
	*
	* @private
	* @param {Object} object The destination object.
	* @param {Object} source The source object.
	* @param {string} key The key of the value to merge.
	* @param {number} srcIndex The index of `source`.
	* @param {Function} mergeFunc The function to merge values.
	* @param {Function} [customizer] The function to customize assigned values.
	* @param {Object} [stack] Tracks traversed source values and their merged
	*  counterparts.
	*/
	function baseMergeDeep(object, source, key, srcIndex, mergeFunc, customizer, stack) {
		var objValue = safeGet(object, key), srcValue = safeGet(source, key), stacked = stack.get(srcValue);
		if (stacked) {
			assignMergeValue(object, key, stacked);
			return;
		}
		var newValue = customizer ? customizer(objValue, srcValue, key + "", object, source, stack) : void 0;
		var isCommon = newValue === void 0;
		if (isCommon) {
			var isArr = isArray(srcValue), isBuff = !isArr && isBuffer(srcValue), isTyped = !isArr && !isBuff && isTypedArray(srcValue);
			newValue = srcValue;
			if (isArr || isBuff || isTyped) {
				if (isArray(objValue)) newValue = objValue;
				else if (isArrayLikeObject(objValue)) newValue = copyArray(objValue);
				else if (isBuff) {
					isCommon = false;
					newValue = cloneBuffer(srcValue, true);
				} else if (isTyped) {
					isCommon = false;
					newValue = cloneTypedArray(srcValue, true);
				} else newValue = [];
			} else if (isPlainObject(srcValue) || isArguments(srcValue)) {
				newValue = objValue;
				if (isArguments(objValue)) newValue = toPlainObject(objValue);
				else if (!isObject(objValue) || isFunction(objValue)) newValue = initCloneObject(srcValue);
			} else isCommon = false;
		}
		if (isCommon) {
			stack.set(srcValue, newValue);
			mergeFunc(newValue, srcValue, srcIndex, customizer, stack);
			stack["delete"](srcValue);
		}
		assignMergeValue(object, key, newValue);
	}
	module.exports = baseMergeDeep;
}));
var require__baseMerge = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Stack = require__Stack();
	var assignMergeValue = require__assignMergeValue();
	var baseFor = require__baseFor();
	var baseMergeDeep = require__baseMergeDeep();
	var isObject = require_isObject();
	var keysIn = require_keysIn();
	var safeGet = require__safeGet();
	/**
	* The base implementation of `_.merge` without support for multiple sources.
	*
	* @private
	* @param {Object} object The destination object.
	* @param {Object} source The source object.
	* @param {number} srcIndex The index of `source`.
	* @param {Function} [customizer] The function to customize merged values.
	* @param {Object} [stack] Tracks traversed source values and their merged
	*  counterparts.
	*/
	function baseMerge(object, source, srcIndex, customizer, stack) {
		if (object === source) return;
		baseFor(source, function(srcValue, key) {
			stack || (stack = new Stack());
			if (isObject(srcValue)) baseMergeDeep(object, source, key, srcIndex, baseMerge, customizer, stack);
			else {
				var newValue = customizer ? customizer(safeGet(object, key), srcValue, key + "", object, source, stack) : void 0;
				if (newValue === void 0) newValue = srcValue;
				assignMergeValue(object, key, newValue);
			}
		}, keysIn);
	}
	module.exports = baseMerge;
}));
var require__apply = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* A faster alternative to `Function#apply`, this function invokes `func`
	* with the `this` binding of `thisArg` and the arguments of `args`.
	*
	* @private
	* @param {Function} func The function to invoke.
	* @param {*} thisArg The `this` binding of `func`.
	* @param {Array} args The arguments to invoke `func` with.
	* @returns {*} Returns the result of `func`.
	*/
	function apply(func, thisArg, args) {
		switch (args.length) {
			case 0: return func.call(thisArg);
			case 1: return func.call(thisArg, args[0]);
			case 2: return func.call(thisArg, args[0], args[1]);
			case 3: return func.call(thisArg, args[0], args[1], args[2]);
		}
		return func.apply(thisArg, args);
	}
	module.exports = apply;
}));
var require__overRest = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var apply = require__apply();
	var nativeMax = Math.max;
	/**
	* A specialized version of `baseRest` which transforms the rest array.
	*
	* @private
	* @param {Function} func The function to apply a rest parameter to.
	* @param {number} [start=func.length-1] The start position of the rest parameter.
	* @param {Function} transform The rest array transform.
	* @returns {Function} Returns the new function.
	*/
	function overRest(func, start, transform) {
		start = nativeMax(start === void 0 ? func.length - 1 : start, 0);
		return function() {
			var args = arguments, index = -1, length = nativeMax(args.length - start, 0), array = Array(length);
			while (++index < length) array[index] = args[start + index];
			index = -1;
			var otherArgs = Array(start + 1);
			while (++index < start) otherArgs[index] = args[index];
			otherArgs[start] = transform(array);
			return apply(func, this, otherArgs);
		};
	}
	module.exports = overRest;
}));
var require_constant = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Creates a function that returns `value`.
	*
	* @static
	* @memberOf _
	* @since 2.4.0
	* @category Util
	* @param {*} value The value to return from the new function.
	* @returns {Function} Returns the new constant function.
	* @example
	*
	* var objects = _.times(2, _.constant({ 'a': 1 }));
	*
	* console.log(objects);
	* // => [{ 'a': 1 }, { 'a': 1 }]
	*
	* console.log(objects[0] === objects[1]);
	* // => true
	*/
	function constant(value) {
		return function() {
			return value;
		};
	}
	module.exports = constant;
}));
var require__baseSetToString = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var constant = require_constant();
	var defineProperty = require__defineProperty();
	var identity = require_identity();
	module.exports = !defineProperty ? identity : function(func, string) {
		return defineProperty(func, "toString", {
			"configurable": true,
			"enumerable": false,
			"value": constant(string),
			"writable": true
		});
	};
}));
var require__shortOut = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used to detect hot functions by number of calls within a span of milliseconds. */
	var HOT_COUNT = 800;
	var HOT_SPAN = 16;
	var nativeNow = Date.now;
	/**
	* Creates a function that'll short out and invoke `identity` instead
	* of `func` when it's called `HOT_COUNT` or more times in `HOT_SPAN`
	* milliseconds.
	*
	* @private
	* @param {Function} func The function to restrict.
	* @returns {Function} Returns the new shortable function.
	*/
	function shortOut(func) {
		var count = 0, lastCalled = 0;
		return function() {
			var stamp = nativeNow(), remaining = HOT_SPAN - (stamp - lastCalled);
			lastCalled = stamp;
			if (remaining > 0) {
				if (++count >= HOT_COUNT) return arguments[0];
			} else count = 0;
			return func.apply(void 0, arguments);
		};
	}
	module.exports = shortOut;
}));
var require__setToString = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseSetToString = require__baseSetToString();
	module.exports = require__shortOut()(baseSetToString);
}));
var require__baseRest = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var identity = require_identity();
	var overRest = require__overRest();
	var setToString = require__setToString();
	/**
	* The base implementation of `_.rest` which doesn't validate or coerce arguments.
	*
	* @private
	* @param {Function} func The function to apply a rest parameter to.
	* @param {number} [start=func.length-1] The start position of the rest parameter.
	* @returns {Function} Returns the new function.
	*/
	function baseRest(func, start) {
		return setToString(overRest(func, start, identity), func + "");
	}
	module.exports = baseRest;
}));
var require__isIterateeCall = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var eq = require_eq();
	var isArrayLike = require_isArrayLike();
	var isIndex = require__isIndex();
	var isObject = require_isObject();
	/**
	* Checks if the given arguments are from an iteratee call.
	*
	* @private
	* @param {*} value The potential iteratee value argument.
	* @param {*} index The potential iteratee index or key argument.
	* @param {*} object The potential iteratee object argument.
	* @returns {boolean} Returns `true` if the arguments are from an iteratee call,
	*  else `false`.
	*/
	function isIterateeCall(value, index, object) {
		if (!isObject(object)) return false;
		var type = typeof index;
		if (type == "number" ? isArrayLike(object) && isIndex(index, object.length) : type == "string" && index in object) return eq(object[index], value);
		return false;
	}
	module.exports = isIterateeCall;
}));
var require__createAssigner = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseRest = require__baseRest();
	var isIterateeCall = require__isIterateeCall();
	/**
	* Creates a function like `_.assign`.
	*
	* @private
	* @param {Function} assigner The function to assign values.
	* @returns {Function} Returns the new assigner function.
	*/
	function createAssigner(assigner) {
		return baseRest(function(object, sources) {
			var index = -1, length = sources.length, customizer = length > 1 ? sources[length - 1] : void 0, guard = length > 2 ? sources[2] : void 0;
			customizer = assigner.length > 3 && typeof customizer == "function" ? (length--, customizer) : void 0;
			if (guard && isIterateeCall(sources[0], sources[1], guard)) {
				customizer = length < 3 ? void 0 : customizer;
				length = 1;
			}
			object = Object(object);
			while (++index < length) {
				var source = sources[index];
				if (source) assigner(object, source, index, customizer);
			}
			return object;
		});
	}
	module.exports = createAssigner;
}));
var require_merge = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseMerge = require__baseMerge();
	module.exports = require__createAssigner()(function(object, source, srcIndex) {
		baseMerge(object, source, srcIndex);
	});
}));
var import_merge = /* @__PURE__ */ __toESM(require_merge(), 1);
const shouldDispatchFromDevtools = (api) => !!api.dispatchFromDevtools && typeof api.dispatch === "function";
const trackedConnections = /* @__PURE__ */ new Map();
const getTrackedConnectionState = (name) => {
	const api = trackedConnections.get(name);
	if (!api) return {};
	return Object.fromEntries(Object.entries(api.stores).map(([key, api2]) => [key, api2.getState()]));
};
const extractConnectionInformation = (store, extensionConnector, options) => {
	if (store === void 0) return {
		type: "untracked",
		connection: extensionConnector.connect(options)
	};
	const existingConnection = trackedConnections.get(options.name);
	if (existingConnection) return {
		type: "tracked",
		store,
		...existingConnection
	};
	const newConnection = {
		connection: extensionConnector.connect(options),
		stores: {}
	};
	trackedConnections.set(options.name, newConnection);
	return {
		type: "tracked",
		store,
		...newConnection
	};
};
const removeStoreFromTrackedConnections = (name, store, api) => {
	if (store === void 0) return;
	const connectionInfo = trackedConnections.get(name);
	if ((connectionInfo == null ? void 0 : connectionInfo.stores[store]) !== api) return;
	delete connectionInfo.stores[store];
	if (Object.keys(connectionInfo.stores).length === 0) trackedConnections.delete(name);
};
const v8StackLineRe = /^at (?:new |async )?(.+?) \(/;
const geckoStackLineRe = /^([^@]+)@/;
function findCallerName(stack) {
	var _a, _b, _c;
	if (!stack) return void 0;
	const traceLines = stack.split("\n");
	const apiSetStateLineIndex = traceLines.findIndex((traceLine) => traceLine.includes("api.setState"));
	if (apiSetStateLineIndex < 0) return void 0;
	const callerLine = ((_a = traceLines[apiSetStateLineIndex + 1]) == null ? void 0 : _a.trim()) || "";
	return ((_b = v8StackLineRe.exec(callerLine)) == null ? void 0 : _b[1]) || ((_c = geckoStackLineRe.exec(callerLine)) == null ? void 0 : _c[1]);
}
const devtoolsImpl = (fn, devtoolsOptions = {}) => (set, get, api) => {
	const { enabled, anonymousActionType, store, actionCreators, ...options } = devtoolsOptions;
	let extensionConnector;
	try {
		extensionConnector = (enabled != null ? enabled : (import.meta.env ? import.meta.env.MODE : void 0) !== "production") && window.__REDUX_DEVTOOLS_EXTENSION__;
	} catch (e) {}
	if (!extensionConnector) return fn(set, get, api);
	let connection = void 0;
	let isRecording = true;
	api.setState = ((state, replace, nameOrAction) => {
		const r = set(state, replace);
		if (!isRecording) return r;
		const action = nameOrAction === void 0 ? { type: anonymousActionType || findCallerName((/* @__PURE__ */ new Error()).stack) || "anonymous" } : typeof nameOrAction === "string" ? { type: nameOrAction } : nameOrAction;
		if (store === void 0) {
			connection?.send(action, get());
			return r;
		}
		connection?.send({
			...action,
			type: `${store}/${action.type}`
		}, {
			...getTrackedConnectionState(options.name),
			[store]: api.getState()
		});
		return r;
	});
	let unsubscribeFromStore;
	api.devtools = { cleanup: () => {
		unsubscribeFromStore?.();
		unsubscribeFromStore = void 0;
		removeStoreFromTrackedConnections(options.name, store, api);
		if ((store === void 0 || !trackedConnections.has(options.name)) && connection && typeof connection.unsubscribe === "function") connection.unsubscribe();
	} };
	const setStateFromDevtools = (...a) => {
		const originalIsRecording = isRecording;
		isRecording = false;
		set(...a);
		isRecording = originalIsRecording;
	};
	const initialState = fn(api.setState, get, api);
	const actionCreatorObjects = actionCreators && getActionCreatorObjects(initialState, actionCreators);
	const connectionInformation = extractConnectionInformation(store, extensionConnector, {
		...options,
		actionCreators: actionCreatorObjects
	});
	connection = connectionInformation.connection;
	const findActionCreator = (name) => {
		const actionCreator = actionCreatorObjects == null ? void 0 : actionCreatorObjects.find((candidate) => candidate.name === name);
		if (!actionCreator && actionCreators && store === void 0) console.error(`[zustand devtools middleware] Action type "${name}" not found in actionCreators`);
		return actionCreator;
	};
	if (connectionInformation.type === "untracked") connection?.init(initialState);
	else {
		connectionInformation.stores[connectionInformation.store] = api;
		connection?.init(Object.fromEntries(Object.entries(connectionInformation.stores).map(([key, store2]) => [key, key === connectionInformation.store ? initialState : store2.getState()])));
	}
	if (shouldDispatchFromDevtools(api)) {
		let didWarnAboutReservedActionType = false;
		const originalDispatch = api.dispatch;
		api.dispatch = (...args) => {
			if ((import.meta.env ? import.meta.env.MODE : void 0) !== "production" && args[0].type === "__setState" && !didWarnAboutReservedActionType) {
				console.warn("[zustand devtools middleware] \"__setState\" action type is reserved to set state from the devtools. Avoid using it.");
				didWarnAboutReservedActionType = true;
			}
			originalDispatch(...args);
		};
	}
	unsubscribeFromStore = connection.subscribe((message) => {
		var _a;
		const reviver = typeof options.serialize === "object" ? options.serialize.reviver : void 0;
		switch (message.type) {
			case "ACTION": {
				if (typeof message.payload !== "string") {
					if (shouldDispatchFromDevtools(api)) {
						console.error("[zustand devtools middleware] The action dropdown is not supported with the redux middleware. Dispatch a custom action in JSON format instead, e.g. { \"type\": \"increment\" }");
						return;
					}
					if (!actionCreators) {
						console.error("[zustand devtools middleware] Unsupported action format");
						return;
					}
					const actionCreator2 = findActionCreator(message.payload.name);
					if (!actionCreator2) return;
					const args2 = parseDropdownArgs(message.payload, reviver);
					if (!args2) return;
					return actionCreator2.func(...args2);
				}
				let action;
				try {
					action = JSON.parse(message.payload, reviver);
				} catch (e) {
					let errorMessage = `[zustand devtools middleware] Malformed JSON. When dispatching custom actions, please format the payload as a JSON string.
              Examples:`;
					if (shouldDispatchFromDevtools(api)) errorMessage += `
              - { "type": "increment", "amount": 1 }
              - { "type": "reset" }
              `;
					else errorMessage += `
              - { "type": "increment" }
              - { "type": "increment", "args": [1] }
              If you have args with default values or want to be \`undefined\`, prefer using the object syntax so you can omit them.
              - { "type": "increment", "args": { "amount": 1 } }
              `;
					console.error(errorMessage.replace(/\n\s+/g, "\n"));
					return;
				}
				if (action.type === "__setState") {
					if (store === void 0) {
						if (!("state" in action)) {
							console.warn(`
                  [zustand devtools middleware] Calling __setState without a state property.
                  This may not be what you intended, you should explicitly set the state you want to set.
                  Example: { "type": "__setState", "state": { "foo": "bar" } }
                  `.replace(/\n\s+/g, "\n"));
							return;
						}
						setStateFromDevtools(action.state);
						return;
					}
					if (Object.keys(action.state).length !== 1) console.error(`
                [zustand devtools middleware] Unsupported __setState action format.
                When using 'store' option in devtools(), the 'state' should have only one key, which is a value of 'store' that was passed in devtools(),
                and value of this only key should be a state object. Example: { "type": "__setState", "state": { "abc123Store": { "foo": "bar" } } }
                `.replace(/\n\s+/g, "\n"));
					const stateFromDevtools = action.state[store];
					if (stateFromDevtools === void 0 || stateFromDevtools === null) return;
					if (JSON.stringify(api.getState()) !== JSON.stringify(stateFromDevtools)) setStateFromDevtools(stateFromDevtools);
					return;
				}
				if (shouldDispatchFromDevtools(api)) {
					api.dispatch(action);
					return;
				}
				const actionCreator = findActionCreator(action.type);
				if (!actionCreator) return;
				const args = action.args;
				return actionCreator.func(...Array.isArray(args) ? args : actionCreator.args.map((name) => args == null ? void 0 : args[name]));
			}
			case "DISPATCH":
				switch (message.payload.type) {
					case "RESET":
						setStateFromDevtools(initialState);
						if (store === void 0) return connection == null ? void 0 : connection.init(api.getState());
						return connection == null ? void 0 : connection.init(getTrackedConnectionState(options.name));
					case "COMMIT":
						if (store === void 0) {
							connection?.init(api.getState());
							return;
						}
						return connection == null ? void 0 : connection.init(getTrackedConnectionState(options.name));
					case "ROLLBACK": return parseJsonThen(message.state, reviver, (state) => {
						if (store === void 0) {
							setStateFromDevtools(state);
							connection?.init(api.getState());
							return;
						}
						setStateFromDevtools(state[store]);
						connection?.init(getTrackedConnectionState(options.name));
					});
					case "JUMP_TO_STATE":
					case "JUMP_TO_ACTION": return parseJsonThen(message.state, reviver, (state) => {
						if (store === void 0) {
							setStateFromDevtools(state);
							return;
						}
						if (JSON.stringify(api.getState()) !== JSON.stringify(state[store])) setStateFromDevtools(state[store]);
					});
					case "IMPORT_STATE": {
						const { nextLiftedState } = message.payload;
						const lastComputedState = (_a = nextLiftedState.computedStates.slice(-1)[0]) == null ? void 0 : _a.state;
						if (!lastComputedState) return;
						if (store === void 0) setStateFromDevtools(lastComputedState);
						else setStateFromDevtools(lastComputedState[store]);
						connection?.send(null, nextLiftedState);
						return;
					}
					case "PAUSE_RECORDING": return isRecording = !isRecording;
				}
				return;
		}
	});
	return initialState;
};
const devtools = devtoolsImpl;
const parseJsonThen = (stringified, reviver, fn) => {
	let parsed;
	try {
		parsed = JSON.parse(stringified, reviver);
	} catch (e) {
		console.error("[zustand devtools middleware] Could not parse the received json", e);
	}
	if (parsed !== void 0) fn(parsed);
};
function maskToRegex(mask) {
	const escaped = mask.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*\*|\*/g, (wildcard) => wildcard === "**" ? ".*" : "[^.]*");
	return new RegExp(`^${escaped}$`);
}
const isPlainObject$1 = (value) => typeof value === "object" && value !== null && Object.getPrototypeOf(value) === Object.prototype;
const getStateFunctions = (state, walked = /* @__PURE__ */ new Map()) => {
	var _a;
	if (!isPlainObject$1(state)) return [];
	const known = walked.get(state);
	if (known) return known;
	walked.set(state, []);
	const functions = [];
	for (const key of Object.keys(state)) {
		const value = (_a = Object.getOwnPropertyDescriptor(state, key)) == null ? void 0 : _a.value;
		if (typeof value === "function") functions.push([key, value]);
		else for (const [path, func] of getStateFunctions(value, walked)) functions.push([`${key}.${path}`, func]);
	}
	walked.set(state, functions);
	return functions;
};
const sourceTokenRe = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|\/\/.*|[\s\S]/g;
const getParamNames = (func) => {
	var _a, _b;
	const tokens = ((_a = func.toString().match(sourceTokenRe)) != null ? _a : []).filter((token) => !/^\/[/*]/.test(token));
	const arrowParam = (_b = /^(?:async\s+)?([^\s(=]+)\s*=>/.exec(tokens.join(""))) == null ? void 0 : _b[1];
	if (arrowParam) return [arrowParam];
	const params = [""];
	let depth = 0;
	let inDefaultValue = false;
	for (const token of tokens.slice(tokens.indexOf("(") + 1)) {
		if (depth === 0) {
			if (token === ")") break;
			if (token === ",") {
				params.push("");
				inDefaultValue = false;
				continue;
			}
			if (token === "=") inDefaultValue = true;
		}
		if ("([{".includes(token)) depth++;
		if (")]}".includes(token)) depth--;
		if (!inDefaultValue) params[params.length - 1] += token;
	}
	return params.map((param) => param.trim()).filter((param) => param && !param.startsWith("..."));
};
const createActionCreatorObject = (name, func) => ({
	name,
	func,
	args: getParamNames(func)
});
function getActionCreatorObjects(state, actionCreators) {
	const actions = /* @__PURE__ */ new Map();
	const matchers = Object.entries(actionCreators).map(([key, picked]) => ({
		matcher: maskToRegex(key),
		picked,
		key
	})).sort((a, b) => {
		const aIsDoubleWildcard = a.key.includes("**");
		const bIsDoubleWildcard = b.key.includes("**");
		if (aIsDoubleWildcard !== bIsDoubleWildcard) return aIsDoubleWildcard ? -1 : 1;
		const aIsSingleWildcard = a.key.includes("*") && !aIsDoubleWildcard;
		if (aIsSingleWildcard !== (b.key.includes("*") && !bIsDoubleWildcard)) return aIsSingleWildcard ? -1 : 1;
		return a.key.length - b.key.length;
	});
	for (const [name, func] of getStateFunctions(state)) for (const { matcher, picked } of matchers) if (matcher.test(name)) {
		if (picked === false) {
			actions.delete(name);
			continue;
		}
		actions.set(name, createActionCreatorObject(name, func));
	}
	for (const [name, picked] of Object.entries(actionCreators)) if (typeof picked === "function") actions.set(name, createActionCreatorObject(name, picked));
	return Array.from(actions.values());
}
const parseDropdownArgs = ({ args, rest }, reviver) => {
	var _a;
	const parse = (arg) => arg ? JSON.parse(arg, reviver) : void 0;
	try {
		const restArgs = (_a = parse(rest)) != null ? _a : [];
		if (!Array.isArray(restArgs)) throw new Error("...rest is not an array");
		return [...args.map(parse), ...restArgs];
	} catch (e) {
		console.error("[zustand devtools middleware] Could not parse the arguments from the action dropdown. Each one must be JSON, e.g. 5, \"foo\" or { \"by\": 5 }, and ...rest a JSON array.", e);
		return;
	}
};
const subscribeWithSelectorImpl = (fn) => (set, get, api) => {
	const origSubscribe = api.subscribe;
	api.subscribe = ((selector, optListener, options) => {
		let listener = selector;
		if (optListener) {
			const equalityFn = (options == null ? void 0 : options.equalityFn) || Object.is;
			let currentSlice = selector(api.getState());
			listener = (state) => {
				const nextSlice = selector(state);
				if (!equalityFn(currentSlice, nextSlice)) {
					const previousSlice = currentSlice;
					optListener(currentSlice = nextSlice, previousSlice);
				}
			};
			if (options == null ? void 0 : options.fireImmediately) optListener(currentSlice, currentSlice);
		}
		return origSubscribe(listener);
	});
	return fn(set, get, api);
};
const subscribeWithSelector = subscribeWithSelectorImpl;
function createJSONStorage(getStorage, options) {
	let storage;
	try {
		storage = getStorage();
	} catch (e) {
		return;
	}
	return {
		getItem: (name) => {
			var _a;
			const parse = (str2) => {
				if (str2 === null) return null;
				return JSON.parse(str2, options == null ? void 0 : options.reviver);
			};
			const str = (_a = storage.getItem(name)) != null ? _a : null;
			if (isPromiseLike(str)) return str.then(parse);
			return parse(str);
		},
		setItem: (name, newValue) => storage.setItem(name, JSON.stringify(newValue, options == null ? void 0 : options.replacer)),
		removeItem: (name) => storage.removeItem(name)
	};
}
const isPromiseLike = (value) => typeof (value == null ? void 0 : value.then) === "function";
const toSyncThenable = (value) => ({ then(onFulfilled) {
	return onFulfilled ? toThenable(onFulfilled)(value) : this;
} });
const toThenable = (fn) => (input) => {
	try {
		const result = fn(input);
		return isPromiseLike(result) ? result : toSyncThenable(result);
	} catch (error) {
		return { then(_onFulfilled, onRejected) {
			return onRejected ? toThenable(onRejected)(error) : this;
		} };
	}
};
const persistImpl = (config, baseOptions) => (set, get, api) => {
	let options = {
		storage: createJSONStorage(() => window.localStorage),
		partialize: (state) => state,
		version: 0,
		merge: (persistedState, currentState) => ({
			...currentState,
			...persistedState
		}),
		...baseOptions
	};
	let hasHydrated = false;
	let hydrationVersion = 0;
	const hydrationListeners = /* @__PURE__ */ new Set();
	const finishHydrationListeners = /* @__PURE__ */ new Set();
	let storage = options.storage;
	if (!storage) return config((...args) => {
		console.warn(`[zustand persist middleware] Unable to update item '${options.name}', the given storage is currently unavailable.`);
		set(...args);
	}, get, api);
	const setItem = () => {
		const state = options.partialize({ ...get() });
		return storage.setItem(options.name, {
			state,
			version: options.version
		});
	};
	const savedSetState = api.setState;
	api.setState = (...args) => {
		savedSetState(...args);
		return setItem();
	};
	const configResult = config((...args) => {
		set(...args);
		return setItem();
	}, get, api);
	api.getInitialState = () => configResult;
	let stateFromStorage;
	const hydrate = () => {
		var _a, _b;
		if (!storage) return;
		const currentVersion = ++hydrationVersion;
		hasHydrated = false;
		hydrationListeners.forEach((cb) => {
			var _a2;
			return cb((_a2 = get()) != null ? _a2 : configResult);
		});
		const postRehydrationCallback = ((_b = options.onRehydrateStorage) == null ? void 0 : _b.call(options, (_a = get()) != null ? _a : configResult)) || void 0;
		return toThenable(storage.getItem.bind(storage))(options.name).then((deserializedStorageValue) => {
			if (deserializedStorageValue) {
				if (typeof deserializedStorageValue.version === "number" && deserializedStorageValue.version !== options.version) {
					if (options.migrate) {
						const migration = options.migrate(deserializedStorageValue.state, deserializedStorageValue.version);
						if (isPromiseLike(migration)) return migration.then((result) => [true, result]);
						return [true, migration];
					}
					console.error(`State loaded from storage couldn't be migrated since no migrate function was provided`);
				} else return [false, deserializedStorageValue.state];
			}
			return [false, void 0];
		}).then((migrationResult) => {
			var _a2;
			if (currentVersion !== hydrationVersion) return;
			const [migrated, migratedState] = migrationResult;
			stateFromStorage = options.merge(migratedState, (_a2 = get()) != null ? _a2 : configResult);
			set(stateFromStorage, true);
			if (migrated) return setItem();
		}).then(() => {
			if (currentVersion !== hydrationVersion) return;
			postRehydrationCallback?.(get(), void 0);
			stateFromStorage = get();
			hasHydrated = true;
			finishHydrationListeners.forEach((cb) => cb(stateFromStorage));
		}).then(() => void 0, (e) => {
			if (currentVersion !== hydrationVersion) return;
			postRehydrationCallback?.(void 0, e);
		});
	};
	api.persist = {
		setOptions: (newOptions) => {
			options = {
				...options,
				...newOptions
			};
			if (newOptions.storage) storage = newOptions.storage;
		},
		clearStorage: () => {
			++hydrationVersion;
			storage?.removeItem(options.name);
		},
		getOptions: () => options,
		rehydrate: () => {
			try {
				return Promise.resolve(hydrate());
			} catch (error) {
				return Promise.reject(error);
			}
		},
		hasHydrated: () => hasHydrated,
		onHydrate: (cb) => {
			hydrationListeners.add(cb);
			return () => {
				hydrationListeners.delete(cb);
			};
		},
		onFinishHydration: (cb) => {
			finishHydrationListeners.add(cb);
			return () => {
				finishHydrationListeners.delete(cb);
			};
		}
	};
	if (!options.skipHydration) hydrate();
	return stateFromStorage || configResult;
};
const persist = persistImpl;
var NOTHING = Symbol.for("immer-nothing");
var DRAFTABLE = Symbol.for("immer-draftable");
var DRAFT_STATE = Symbol.for("immer-state");
var errors = process.env.NODE_ENV !== "production" ? [
	function(plugin) {
		return `The plugin for '${plugin}' has not been loaded into Immer. To enable the plugin, import and call \`enable${plugin}()\` when initializing your application.`;
	},
	function(thing) {
		return `produce can only be called on things that are draftable: plain objects, arrays, Map, Set or classes that are marked with '[immerable]: true'. Got '${thing}'`;
	},
	"This object has been frozen and should not be mutated",
	function(data) {
		return "Cannot use a proxy that has been revoked. Did you pass an object from inside an immer function to an async process? " + data;
	},
	"An immer producer returned a new value *and* modified its draft. Either return a new value *or* modify the draft.",
	"Immer forbids circular references",
	"The first or second argument to `produce` must be a function",
	"The third argument to `produce` must be a function or undefined",
	"First argument to `createDraft` must be a plain object, an array, or an immerable object",
	"First argument to `finishDraft` must be a draft returned by `createDraft`",
	function(thing) {
		return `'current' expects a draft, got: ${thing}`;
	},
	"Object.defineProperty() cannot be used on an Immer draft",
	"Object.setPrototypeOf() cannot be used on an Immer draft",
	"Immer only supports deleting array indices",
	"Immer only supports setting array indices and the 'length' property",
	function(thing) {
		return `'original' expects a draft, got: ${thing}`;
	}
] : [];
function die(error, ...args) {
	if (process.env.NODE_ENV !== "production") {
		const e = errors[error];
		const msg = typeof e === "function" ? e.apply(null, args) : e;
		throw new Error(`[Immer] ${msg}`);
	}
	throw new Error(`[Immer] minified error nr: ${error}. Full error at: https://bit.ly/3cXEKWf`);
}
var getPrototypeOf = Object.getPrototypeOf;
function isDraft$1(value) {
	return !!value && !!value[DRAFT_STATE];
}
function isDraftable$1(value) {
	if (!value) return false;
	return isPlainObject(value) || Array.isArray(value) || !!value[DRAFTABLE] || !!value.constructor?.[DRAFTABLE] || isMap(value) || isSet(value);
}
var objectCtorString = Object.prototype.constructor.toString();
var cachedCtorStrings = /* @__PURE__ */ new WeakMap();
function isPlainObject(value) {
	if (!value || typeof value !== "object") return false;
	const proto = Object.getPrototypeOf(value);
	if (proto === null || proto === Object.prototype) return true;
	const Ctor = Object.hasOwnProperty.call(proto, "constructor") && proto.constructor;
	if (Ctor === Object) return true;
	if (typeof Ctor !== "function") return false;
	let ctorString = cachedCtorStrings.get(Ctor);
	if (ctorString === void 0) {
		ctorString = Function.toString.call(Ctor);
		cachedCtorStrings.set(Ctor, ctorString);
	}
	return ctorString === objectCtorString;
}
function each(obj, iter, strict = true) {
	if (getArchtype(obj) === 0) (strict ? Reflect.ownKeys(obj) : Object.keys(obj)).forEach((key) => {
		iter(key, obj[key], obj);
	});
	else obj.forEach((entry, index) => iter(index, entry, obj));
}
function getArchtype(thing) {
	const state = thing[DRAFT_STATE];
	return state ? state.type_ : Array.isArray(thing) ? 1 : isMap(thing) ? 2 : isSet(thing) ? 3 : 0;
}
function has$1(thing, prop) {
	return getArchtype(thing) === 2 ? thing.has(prop) : Object.prototype.hasOwnProperty.call(thing, prop);
}
function set$1(thing, propOrOldValue, value) {
	const t = getArchtype(thing);
	if (t === 2) thing.set(propOrOldValue, value);
	else if (t === 3) thing.add(value);
	else thing[propOrOldValue] = value;
}
function is(x, y) {
	if (x === y) return x !== 0 || 1 / x === 1 / y;
	else return x !== x && y !== y;
}
function isMap(target) {
	return target instanceof Map;
}
function isSet(target) {
	return target instanceof Set;
}
function latest$1(state) {
	return state.copy_ || state.base_;
}
function shallowCopy$1(base, strict) {
	if (isMap(base)) return new Map(base);
	if (isSet(base)) return new Set(base);
	if (Array.isArray(base)) return Array.prototype.slice.call(base);
	const isPlain = isPlainObject(base);
	if (strict === true || strict === "class_only" && !isPlain) {
		const descriptors = Object.getOwnPropertyDescriptors(base);
		delete descriptors[DRAFT_STATE];
		let keys = Reflect.ownKeys(descriptors);
		for (let i = 0; i < keys.length; i++) {
			const key = keys[i];
			const desc = descriptors[key];
			if (desc.writable === false) {
				desc.writable = true;
				desc.configurable = true;
			}
			if (desc.get || desc.set) descriptors[key] = {
				configurable: true,
				writable: true,
				enumerable: desc.enumerable,
				value: base[key]
			};
		}
		return Object.create(getPrototypeOf(base), descriptors);
	} else {
		const proto = getPrototypeOf(base);
		if (proto !== null && isPlain) return { ...base };
		const obj = Object.create(proto);
		return Object.assign(obj, base);
	}
}
function freeze(obj, deep = false) {
	if (isFrozen(obj) || isDraft$1(obj) || !isDraftable$1(obj)) return obj;
	if (getArchtype(obj) > 1) Object.defineProperties(obj, {
		set: dontMutateMethodOverride,
		add: dontMutateMethodOverride,
		clear: dontMutateMethodOverride,
		delete: dontMutateMethodOverride
	});
	Object.freeze(obj);
	if (deep) Object.values(obj).forEach((value) => freeze(value, true));
	return obj;
}
function dontMutateFrozenCollections() {
	die(2);
}
var dontMutateMethodOverride = { value: dontMutateFrozenCollections };
function isFrozen(obj) {
	if (obj === null || typeof obj !== "object") return true;
	return Object.isFrozen(obj);
}
var plugins = {};
function getPlugin(pluginKey) {
	const plugin = plugins[pluginKey];
	if (!plugin) die(0, pluginKey);
	return plugin;
}
var currentScope;
function getCurrentScope() {
	return currentScope;
}
function createScope(parent_, immer_) {
	return {
		drafts_: [],
		parent_,
		immer_,
		canAutoFreeze_: true,
		unfinalizedDrafts_: 0
	};
}
function usePatchesInScope(scope, patchListener) {
	if (patchListener) {
		getPlugin("Patches");
		scope.patches_ = [];
		scope.inversePatches_ = [];
		scope.patchListener_ = patchListener;
	}
}
function revokeScope(scope) {
	leaveScope(scope);
	scope.drafts_.forEach(revokeDraft);
	scope.drafts_ = null;
}
function leaveScope(scope) {
	if (scope === currentScope) currentScope = scope.parent_;
}
function enterScope(immer2) {
	return currentScope = createScope(currentScope, immer2);
}
function revokeDraft(draft) {
	const state = draft[DRAFT_STATE];
	if (state.type_ === 0 || state.type_ === 1) state.revoke_();
	else state.revoked_ = true;
}
function processResult(result, scope) {
	scope.unfinalizedDrafts_ = scope.drafts_.length;
	const baseDraft = scope.drafts_[0];
	if (result !== void 0 && result !== baseDraft) {
		if (baseDraft[DRAFT_STATE].modified_) {
			revokeScope(scope);
			die(4);
		}
		if (isDraftable$1(result)) {
			result = finalize(scope, result);
			if (!scope.parent_) maybeFreeze(scope, result);
		}
		if (scope.patches_) getPlugin("Patches").generateReplacementPatches_(baseDraft[DRAFT_STATE].base_, result, scope.patches_, scope.inversePatches_);
	} else result = finalize(scope, baseDraft, []);
	revokeScope(scope);
	if (scope.patches_) scope.patchListener_(scope.patches_, scope.inversePatches_);
	return result !== NOTHING ? result : void 0;
}
function finalize(rootScope, value, path) {
	if (isFrozen(value)) return value;
	const useStrictIteration = rootScope.immer_.shouldUseStrictIteration();
	const state = value[DRAFT_STATE];
	if (!state) {
		each(value, (key, childValue) => finalizeProperty(rootScope, state, value, key, childValue, path), useStrictIteration);
		return value;
	}
	if (state.scope_ !== rootScope) return value;
	if (!state.modified_) {
		maybeFreeze(rootScope, state.base_, true);
		return state.base_;
	}
	if (!state.finalized_) {
		state.finalized_ = true;
		state.scope_.unfinalizedDrafts_--;
		const result = state.copy_;
		let resultEach = result;
		let isSet2 = false;
		if (state.type_ === 3) {
			resultEach = new Set(result);
			result.clear();
			isSet2 = true;
		}
		each(resultEach, (key, childValue) => finalizeProperty(rootScope, state, result, key, childValue, path, isSet2), useStrictIteration);
		maybeFreeze(rootScope, result, false);
		if (path && rootScope.patches_) getPlugin("Patches").generatePatches_(state, path, rootScope.patches_, rootScope.inversePatches_);
	}
	return state.copy_;
}
function finalizeProperty(rootScope, parentState, targetObject, prop, childValue, rootPath, targetIsSet) {
	if (childValue == null) return;
	if (typeof childValue !== "object" && !targetIsSet) return;
	const childIsFrozen = isFrozen(childValue);
	if (childIsFrozen && !targetIsSet) return;
	if (process.env.NODE_ENV !== "production" && childValue === targetObject) die(5);
	if (isDraft$1(childValue)) {
		const res = finalize(rootScope, childValue, rootPath && parentState && parentState.type_ !== 3 && !has$1(parentState.assigned_, prop) ? rootPath.concat(prop) : void 0);
		set$1(targetObject, prop, res);
		if (isDraft$1(res)) rootScope.canAutoFreeze_ = false;
		else return;
	} else if (targetIsSet) targetObject.add(childValue);
	if (isDraftable$1(childValue) && !childIsFrozen) {
		if (!rootScope.immer_.autoFreeze_ && rootScope.unfinalizedDrafts_ < 1) return;
		if (parentState && parentState.base_ && parentState.base_[prop] === childValue && childIsFrozen) return;
		finalize(rootScope, childValue);
		if ((!parentState || !parentState.scope_.parent_) && typeof prop !== "symbol" && (isMap(targetObject) ? targetObject.has(prop) : Object.prototype.propertyIsEnumerable.call(targetObject, prop))) maybeFreeze(rootScope, childValue);
	}
}
function maybeFreeze(scope, value, deep = false) {
	if (!scope.parent_ && scope.immer_.autoFreeze_ && scope.canAutoFreeze_) freeze(value, deep);
}
function createProxyProxy(base, parent) {
	const isArray = Array.isArray(base);
	const state = {
		type_: isArray ? 1 : 0,
		scope_: parent ? parent.scope_ : getCurrentScope(),
		modified_: false,
		finalized_: false,
		assigned_: {},
		parent_: parent,
		base_: base,
		draft_: null,
		copy_: null,
		revoke_: null,
		isManual_: false
	};
	let target = state;
	let traps = objectTraps;
	if (isArray) {
		target = [state];
		traps = arrayTraps;
	}
	const { revoke, proxy } = Proxy.revocable(target, traps);
	state.draft_ = proxy;
	state.revoke_ = revoke;
	return proxy;
}
var objectTraps = {
	get(state, prop) {
		if (prop === DRAFT_STATE) return state;
		const source = latest$1(state);
		if (!has$1(source, prop)) return readPropFromProto(state, source, prop);
		const value = source[prop];
		if (state.finalized_ || !isDraftable$1(value)) return value;
		if (value === peek$1(state.base_, prop)) {
			prepareCopy(state);
			return state.copy_[prop] = createProxy(value, state);
		}
		return value;
	},
	has(state, prop) {
		return prop in latest$1(state);
	},
	ownKeys(state) {
		return Reflect.ownKeys(latest$1(state));
	},
	set(state, prop, value) {
		const desc = getDescriptorFromProto(latest$1(state), prop);
		if (desc?.set) {
			desc.set.call(state.draft_, value);
			return true;
		}
		if (!state.modified_) {
			const current2 = peek$1(latest$1(state), prop);
			const currentState = current2?.[DRAFT_STATE];
			if (currentState && currentState.base_ === value) {
				state.copy_[prop] = value;
				state.assigned_[prop] = false;
				return true;
			}
			if (is(value, current2) && (value !== void 0 || has$1(state.base_, prop))) return true;
			prepareCopy(state);
			markChanged$1(state);
		}
		if (state.copy_[prop] === value && (value !== void 0 || prop in state.copy_) || Number.isNaN(value) && Number.isNaN(state.copy_[prop])) return true;
		state.copy_[prop] = value;
		state.assigned_[prop] = true;
		return true;
	},
	deleteProperty(state, prop) {
		if (peek$1(state.base_, prop) !== void 0 || prop in state.base_) {
			state.assigned_[prop] = false;
			prepareCopy(state);
			markChanged$1(state);
		} else delete state.assigned_[prop];
		if (state.copy_) delete state.copy_[prop];
		return true;
	},
	getOwnPropertyDescriptor(state, prop) {
		const owner = latest$1(state);
		const desc = Reflect.getOwnPropertyDescriptor(owner, prop);
		if (!desc) return desc;
		return {
			writable: true,
			configurable: state.type_ !== 1 || prop !== "length",
			enumerable: desc.enumerable,
			value: owner[prop]
		};
	},
	defineProperty() {
		die(11);
	},
	getPrototypeOf(state) {
		return getPrototypeOf(state.base_);
	},
	setPrototypeOf() {
		die(12);
	}
};
var arrayTraps = {};
each(objectTraps, (key, fn) => {
	arrayTraps[key] = function() {
		arguments[0] = arguments[0][0];
		return fn.apply(this, arguments);
	};
});
arrayTraps.deleteProperty = function(state, prop) {
	if (process.env.NODE_ENV !== "production" && isNaN(parseInt(prop))) die(13);
	return arrayTraps.set.call(this, state, prop, void 0);
};
arrayTraps.set = function(state, prop, value) {
	if (process.env.NODE_ENV !== "production" && prop !== "length" && isNaN(parseInt(prop))) die(14);
	return objectTraps.set.call(this, state[0], prop, value, state[0]);
};
function peek$1(draft, prop) {
	const state = draft[DRAFT_STATE];
	return (state ? latest$1(state) : draft)[prop];
}
function readPropFromProto(state, source, prop) {
	const desc = getDescriptorFromProto(source, prop);
	return desc ? `value` in desc ? desc.value : desc.get?.call(state.draft_) : void 0;
}
function getDescriptorFromProto(source, prop) {
	if (!(prop in source)) return void 0;
	let proto = getPrototypeOf(source);
	while (proto) {
		const desc = Object.getOwnPropertyDescriptor(proto, prop);
		if (desc) return desc;
		proto = getPrototypeOf(proto);
	}
}
function markChanged$1(state) {
	if (!state.modified_) {
		state.modified_ = true;
		if (state.parent_) markChanged$1(state.parent_);
	}
}
function prepareCopy(state) {
	if (!state.copy_) state.copy_ = shallowCopy$1(state.base_, state.scope_.immer_.useStrictShallowCopy_);
}
var Immer2 = class {
	constructor(config) {
		this.autoFreeze_ = true;
		this.useStrictShallowCopy_ = false;
		this.useStrictIteration_ = true;
		/**
		* The `produce` function takes a value and a "recipe function" (whose
		* return value often depends on the base state). The recipe function is
		* free to mutate its first argument however it wants. All mutations are
		* only ever applied to a __copy__ of the base state.
		*
		* Pass only a function to create a "curried producer" which relieves you
		* from passing the recipe function every time.
		*
		* Only plain objects and arrays are made mutable. All other objects are
		* considered uncopyable.
		*
		* Note: This function is __bound__ to its `Immer` instance.
		*
		* @param {any} base - the initial state
		* @param {Function} recipe - function that receives a proxy of the base state as first argument and which can be freely modified
		* @param {Function} patchListener - optional function that will be called with all the patches produced here
		* @returns {any} a new state, or the initial state if nothing was modified
		*/
		this.produce = (base, recipe, patchListener) => {
			if (typeof base === "function" && typeof recipe !== "function") {
				const defaultBase = recipe;
				recipe = base;
				const self = this;
				return function curriedProduce(base2 = defaultBase, ...args) {
					return self.produce(base2, (draft) => recipe.call(this, draft, ...args));
				};
			}
			if (typeof recipe !== "function") die(6);
			if (patchListener !== void 0 && typeof patchListener !== "function") die(7);
			let result;
			if (isDraftable$1(base)) {
				const scope = enterScope(this);
				const proxy = createProxy(base, void 0);
				let hasError = true;
				try {
					result = recipe(proxy);
					hasError = false;
				} finally {
					if (hasError) revokeScope(scope);
					else leaveScope(scope);
				}
				usePatchesInScope(scope, patchListener);
				return processResult(result, scope);
			} else if (!base || typeof base !== "object") {
				result = recipe(base);
				if (result === void 0) result = base;
				if (result === NOTHING) result = void 0;
				if (this.autoFreeze_) freeze(result, true);
				if (patchListener) {
					const p = [];
					const ip = [];
					getPlugin("Patches").generateReplacementPatches_(base, result, p, ip);
					patchListener(p, ip);
				}
				return result;
			} else die(1, base);
		};
		this.produceWithPatches = (base, recipe) => {
			if (typeof base === "function") return (state, ...args) => this.produceWithPatches(state, (draft) => base(draft, ...args));
			let patches, inversePatches;
			return [
				this.produce(base, recipe, (p, ip) => {
					patches = p;
					inversePatches = ip;
				}),
				patches,
				inversePatches
			];
		};
		if (typeof config?.autoFreeze === "boolean") this.setAutoFreeze(config.autoFreeze);
		if (typeof config?.useStrictShallowCopy === "boolean") this.setUseStrictShallowCopy(config.useStrictShallowCopy);
		if (typeof config?.useStrictIteration === "boolean") this.setUseStrictIteration(config.useStrictIteration);
	}
	createDraft(base) {
		if (!isDraftable$1(base)) die(8);
		if (isDraft$1(base)) base = current$1(base);
		const scope = enterScope(this);
		const proxy = createProxy(base, void 0);
		proxy[DRAFT_STATE].isManual_ = true;
		leaveScope(scope);
		return proxy;
	}
	finishDraft(draft, patchListener) {
		const state = draft && draft[DRAFT_STATE];
		if (!state || !state.isManual_) die(9);
		const { scope_: scope } = state;
		usePatchesInScope(scope, patchListener);
		return processResult(void 0, scope);
	}
	/**
	* Pass true to automatically freeze all copies created by Immer.
	*
	* By default, auto-freezing is enabled.
	*/
	setAutoFreeze(value) {
		this.autoFreeze_ = value;
	}
	/**
	* Pass true to enable strict shallow copy.
	*
	* By default, immer does not copy the object descriptors such as getter, setter and non-enumrable properties.
	*/
	setUseStrictShallowCopy(value) {
		this.useStrictShallowCopy_ = value;
	}
	/**
	* Pass false to use faster iteration that skips non-enumerable properties
	* but still handles symbols for compatibility.
	*
	* By default, strict iteration is enabled (includes all own properties).
	*/
	setUseStrictIteration(value) {
		this.useStrictIteration_ = value;
	}
	shouldUseStrictIteration() {
		return this.useStrictIteration_;
	}
	applyPatches(base, patches) {
		let i;
		for (i = patches.length - 1; i >= 0; i--) {
			const patch = patches[i];
			if (patch.path.length === 0 && patch.op === "replace") {
				base = patch.value;
				break;
			}
		}
		if (i > -1) patches = patches.slice(i + 1);
		const applyPatchesImpl = getPlugin("Patches").applyPatches_;
		if (isDraft$1(base)) return applyPatchesImpl(base, patches);
		return this.produce(base, (draft) => applyPatchesImpl(draft, patches));
	}
};
function createProxy(value, parent) {
	const draft = isMap(value) ? getPlugin("MapSet").proxyMap_(value, parent) : isSet(value) ? getPlugin("MapSet").proxySet_(value, parent) : createProxyProxy(value, parent);
	(parent ? parent.scope_ : getCurrentScope()).drafts_.push(draft);
	return draft;
}
function current$1(value) {
	if (!isDraft$1(value)) die(10, value);
	return currentImpl(value);
}
function currentImpl(value) {
	if (!isDraftable$1(value) || isFrozen(value)) return value;
	const state = value[DRAFT_STATE];
	let copy;
	let strict = true;
	if (state) {
		if (!state.modified_) return state.base_;
		state.finalized_ = true;
		copy = shallowCopy$1(value, state.scope_.immer_.useStrictShallowCopy_);
		strict = state.scope_.immer_.shouldUseStrictIteration();
	} else copy = shallowCopy$1(value, true);
	each(copy, (key, childValue) => {
		set$1(copy, key, currentImpl(childValue));
	}, strict);
	if (state) state.finalized_ = false;
	return copy;
}
var produce = new Immer2().produce;
const Operation = {
	Remove: "remove",
	Replace: "replace",
	Add: "add"
};
const PROXY_DRAFT = Symbol.for("__MUTATIVE_PROXY_DRAFT__");
const RAW_RETURN_SYMBOL = Symbol("__MUTATIVE_RAW_RETURN_SYMBOL__");
const iteratorSymbol = Symbol.iterator;
const dataTypes = {
	mutable: "mutable",
	immutable: "immutable"
};
const internal = {};
function has(target, key) {
	return target instanceof Map ? target.has(key) : Object.prototype.hasOwnProperty.call(target, key);
}
function getDescriptor(target, key) {
	if (key in target) {
		let prototype = Reflect.getPrototypeOf(target);
		while (prototype) {
			const descriptor = Reflect.getOwnPropertyDescriptor(prototype, key);
			if (descriptor) return descriptor;
			prototype = Reflect.getPrototypeOf(prototype);
		}
	}
}
function isBaseSetInstance(obj) {
	return Object.getPrototypeOf(obj) === Set.prototype;
}
function isBaseMapInstance(obj) {
	return Object.getPrototypeOf(obj) === Map.prototype;
}
function latest(proxyDraft) {
	var _a;
	return (_a = proxyDraft.copy) !== null && _a !== void 0 ? _a : proxyDraft.original;
}
/**
* Check if the value is a draft
*/
function isDraft(target) {
	return !!getProxyDraft(target);
}
function getProxyDraft(value) {
	if (typeof value !== "object") return null;
	return value === null || value === void 0 ? void 0 : value[PROXY_DRAFT];
}
function getValue(value) {
	var _a;
	const proxyDraft = getProxyDraft(value);
	return proxyDraft ? (_a = proxyDraft.copy) !== null && _a !== void 0 ? _a : proxyDraft.original : value;
}
/**
* Check if a value is draftable
*/
function isDraftable(value, options) {
	if (!value || typeof value !== "object") return false;
	let markResult;
	return Object.getPrototypeOf(value) === Object.prototype || Array.isArray(value) || value instanceof Map || value instanceof Set || !!(options === null || options === void 0 ? void 0 : options.mark) && ((markResult = options.mark(value, dataTypes)) === dataTypes.immutable || typeof markResult === "function");
}
function getPath(target, path = []) {
	if (Object.hasOwnProperty.call(target, "key")) {
		const parentCopy = target.parent.copy;
		const proxyDraft = getProxyDraft(get(parentCopy, target.key));
		if (proxyDraft !== null && (proxyDraft === null || proxyDraft === void 0 ? void 0 : proxyDraft.original) !== target.original) return null;
		const isSet = target.parent.type === 3;
		const key = isSet ? Array.from(target.parent.setMap.keys()).indexOf(target.key) : target.key;
		if (!(isSet && parentCopy.size > key || has(parentCopy, key))) return null;
		path.push(key);
	}
	if (target.parent) return getPath(target.parent, path);
	path.reverse();
	try {
		resolvePath(target.copy, path);
	} catch (e) {
		return null;
	}
	return path;
}
function getType(target) {
	if (Array.isArray(target)) return 1;
	if (target instanceof Map) return 2;
	if (target instanceof Set) return 3;
	return 0;
}
function get(target, key) {
	return getType(target) === 2 ? target.get(key) : target[key];
}
function set(target, key, value) {
	if (getType(target) === 2) target.set(key, value);
	else target[key] = value;
}
function peek(target, key) {
	const state = getProxyDraft(target);
	return (state ? latest(state) : target)[key];
}
function isEqual$1(x, y) {
	if (x === y) return x !== 0 || 1 / x === 1 / y;
	else return x !== x && y !== y;
}
function revokeProxy(proxyDraft) {
	if (!proxyDraft) return;
	while (proxyDraft.finalities.revoke.length > 0) proxyDraft.finalities.revoke.pop()();
}
function escapePath(path, pathAsArray) {
	return pathAsArray ? path : [""].concat(path).map((_item) => {
		const item = `${_item}`;
		if (item.indexOf("/") === -1 && item.indexOf("~") === -1) return item;
		return item.replace(/~/g, "~0").replace(/\//g, "~1");
	}).join("/");
}
function resolvePath(base, path) {
	for (let index = 0; index < path.length - 1; index += 1) {
		const key = path[index];
		base = get(getType(base) === 3 ? Array.from(base) : base, key);
		if (typeof base !== "object") throw new Error(`Cannot resolve patch at '${path.join("/")}'.`);
	}
	return base;
}
function strictCopy(target) {
	const copy = Object.create(Object.getPrototypeOf(target));
	Reflect.ownKeys(target).forEach((key) => {
		let desc = Reflect.getOwnPropertyDescriptor(target, key);
		if (desc.enumerable && desc.configurable && desc.writable) {
			copy[key] = target[key];
			return;
		}
		if (!desc.writable) {
			desc.writable = true;
			desc.configurable = true;
		}
		if (desc.get || desc.set) desc = {
			configurable: true,
			writable: true,
			enumerable: desc.enumerable,
			value: target[key]
		};
		Reflect.defineProperty(copy, key, desc);
	});
	return copy;
}
const propIsEnum = Object.prototype.propertyIsEnumerable;
function shallowCopy(original, options) {
	let markResult;
	if (Array.isArray(original)) return Array.prototype.concat.call(original);
	else if (original instanceof Set) {
		if (!isBaseSetInstance(original)) {
			const SubClass = Object.getPrototypeOf(original).constructor;
			return new SubClass(original.values());
		}
		return Set.prototype.difference ? Set.prototype.difference.call(original, /* @__PURE__ */ new Set()) : new Set(original.values());
	} else if (original instanceof Map) {
		if (!isBaseMapInstance(original)) {
			const SubClass = Object.getPrototypeOf(original).constructor;
			return new SubClass(original);
		}
		return new Map(original);
	} else if ((options === null || options === void 0 ? void 0 : options.mark) && (markResult = options.mark(original, dataTypes), markResult !== void 0) && markResult !== dataTypes.mutable) {
		if (markResult === dataTypes.immutable) return strictCopy(original);
		else if (typeof markResult === "function") {
			if (options.enablePatches || options.enableAutoFreeze) throw new Error(`You can't use mark and patches or auto freeze together.`);
			return markResult();
		}
		throw new Error(`Unsupported mark result: ${markResult}`);
	} else if (typeof original === "object" && Object.getPrototypeOf(original) === Object.prototype) {
		const copy = {};
		Object.keys(original).forEach((key) => {
			copy[key] = original[key];
		});
		Object.getOwnPropertySymbols(original).forEach((key) => {
			if (propIsEnum.call(original, key)) copy[key] = original[key];
		});
		return copy;
	} else throw new Error(`Please check mark() to ensure that it is a stable marker draftable function.`);
}
function ensureShallowCopy(target) {
	if (target.copy) return;
	target.copy = shallowCopy(target.original, target.options);
}
function deepClone(target) {
	if (!isDraftable(target)) return getValue(target);
	if (Array.isArray(target)) return target.map(deepClone);
	if (target instanceof Map) {
		const iterable = Array.from(target.entries()).map(([k, v]) => [k, deepClone(v)]);
		if (!isBaseMapInstance(target)) {
			const SubClass = Object.getPrototypeOf(target).constructor;
			return new SubClass(iterable);
		}
		return new Map(iterable);
	}
	if (target instanceof Set) {
		const iterable = Array.from(target).map(deepClone);
		if (!isBaseSetInstance(target)) {
			const SubClass = Object.getPrototypeOf(target).constructor;
			return new SubClass(iterable);
		}
		return new Set(iterable);
	}
	const copy = Object.create(Object.getPrototypeOf(target));
	for (const key in target) copy[key] = deepClone(target[key]);
	return copy;
}
function cloneIfNeeded(target) {
	return isDraft(target) ? deepClone(target) : target;
}
function markChanged(proxyDraft) {
	var _a;
	proxyDraft.assignedMap = (_a = proxyDraft.assignedMap) !== null && _a !== void 0 ? _a : /* @__PURE__ */ new Map();
	if (!proxyDraft.operated) {
		proxyDraft.operated = true;
		if (proxyDraft.parent) markChanged(proxyDraft.parent);
	}
}
function throwFrozenError() {
	throw new Error("Cannot modify frozen object");
}
function deepFreeze(target, subKey, updatedValues, stack, keys) {
	{
		updatedValues = updatedValues !== null && updatedValues !== void 0 ? updatedValues : /* @__PURE__ */ new WeakMap();
		stack = stack !== null && stack !== void 0 ? stack : [];
		keys = keys !== null && keys !== void 0 ? keys : [];
		const value = updatedValues.has(target) ? updatedValues.get(target) : target;
		if (stack.length > 0) {
			const index = stack.indexOf(value);
			if (value && typeof value === "object" && index !== -1) {
				if (stack[0] === value) throw new Error(`Forbids circular reference`);
				throw new Error(`Forbids circular reference: ~/${keys.slice(0, index).map((key, index) => {
					if (typeof key === "symbol") return `[${key.toString()}]`;
					const parent = stack[index];
					if (typeof key === "object" && (parent instanceof Map || parent instanceof Set)) return Array.from(parent.keys()).indexOf(key);
					return key;
				}).join("/")}`);
			}
			stack.push(value);
			keys.push(subKey);
		} else stack.push(value);
	}
	if (Object.isFrozen(target) || isDraft(target)) {
		stack.pop();
		keys.pop();
		return;
	}
	switch (getType(target)) {
		case 2:
			for (const [key, value] of target) {
				deepFreeze(key, key, updatedValues, stack, keys);
				deepFreeze(value, key, updatedValues, stack, keys);
			}
			target.set = target.clear = target.delete = throwFrozenError;
			break;
		case 3:
			for (const value of target) deepFreeze(value, value, updatedValues, stack, keys);
			target.add = target.clear = target.delete = throwFrozenError;
			break;
		case 1:
			Object.freeze(target);
			let index = 0;
			for (const value of target) {
				deepFreeze(value, index, updatedValues, stack, keys);
				index += 1;
			}
			break;
		default:
			Object.freeze(target);
			Object.keys(target).forEach((name) => {
				const value = target[name];
				deepFreeze(value, name, updatedValues, stack, keys);
			});
	}
	stack.pop();
	keys.pop();
}
function forEach(target, iter) {
	const type = getType(target);
	if (type === 0) Reflect.ownKeys(target).forEach((key) => {
		iter(key, target[key], target);
	});
	else if (type === 1) {
		let index = 0;
		for (const entry of target) {
			iter(index, entry, target);
			index += 1;
		}
	} else target.forEach((entry, index) => iter(index, entry, target));
}
function handleValue(target, handledSet, options) {
	if (isDraft(target) || !isDraftable(target, options) || handledSet.has(target) || Object.isFrozen(target)) return;
	const isSet = target instanceof Set;
	const setMap = isSet ? /* @__PURE__ */ new Map() : void 0;
	handledSet.add(target);
	forEach(target, (key, value) => {
		var _a;
		if (isDraft(value)) {
			const proxyDraft = getProxyDraft(value);
			ensureShallowCopy(proxyDraft);
			const updatedValue = ((_a = proxyDraft.assignedMap) === null || _a === void 0 ? void 0 : _a.size) || proxyDraft.operated ? proxyDraft.copy : proxyDraft.original;
			set(isSet ? setMap : target, key, updatedValue);
		} else handleValue(value, handledSet, options);
	});
	if (setMap) {
		const set = target;
		const values = Array.from(set);
		set.clear();
		values.forEach((value) => {
			set.add(setMap.has(value) ? setMap.get(value) : value);
		});
	}
}
function finalizeAssigned(proxyDraft, key) {
	const copy = proxyDraft.type === 3 ? proxyDraft.setMap : proxyDraft.copy;
	if (proxyDraft.finalities.revoke.length > 1 && proxyDraft.assignedMap.get(key) && copy) handleValue(get(copy, key), proxyDraft.finalities.handledSet, proxyDraft.options);
}
function finalizeSetValue(target) {
	if (target.type === 3 && target.copy) {
		target.copy.clear();
		target.setMap.forEach((value) => {
			target.copy.add(getValue(value));
		});
	}
}
function finalizePatches(target, generatePatches, patches, inversePatches) {
	if (target.operated && target.assignedMap && target.assignedMap.size > 0 && !target.finalized) {
		if (patches && inversePatches) {
			const basePath = getPath(target);
			if (basePath) generatePatches(target, basePath, patches, inversePatches);
		}
		target.finalized = true;
	}
}
function markFinalization(target, key, value, generatePatches) {
	const proxyDraft = getProxyDraft(value);
	if (proxyDraft) {
		if (!proxyDraft.callbacks) proxyDraft.callbacks = [];
		proxyDraft.callbacks.push((patches, inversePatches) => {
			var _a;
			const copy = target.type === 3 ? target.setMap : target.copy;
			if (isEqual$1(get(copy, key), value)) {
				let updatedValue = proxyDraft.original;
				if (proxyDraft.copy) updatedValue = proxyDraft.copy;
				finalizeSetValue(target);
				finalizePatches(target, generatePatches, patches, inversePatches);
				if (target.options.enableAutoFreeze) {
					target.options.updatedValues = (_a = target.options.updatedValues) !== null && _a !== void 0 ? _a : /* @__PURE__ */ new WeakMap();
					target.options.updatedValues.set(updatedValue, proxyDraft.original);
				}
				set(copy, key, updatedValue);
			}
		});
		if (target.options.enableAutoFreeze) {
			if (proxyDraft.finalities !== target.finalities) target.options.enableAutoFreeze = false;
		}
	}
	if (isDraftable(value, target.options)) target.finalities.draft.push(() => {
		if (isEqual$1(get(target.type === 3 ? target.setMap : target.copy, key), value)) finalizeAssigned(target, key);
	});
}
function generateArrayPatches(proxyState, basePath, patches, inversePatches, pathAsArray) {
	let { original, assignedMap, options } = proxyState;
	let copy = proxyState.copy;
	if (copy.length < original.length) {
		[original, copy] = [copy, original];
		[patches, inversePatches] = [inversePatches, patches];
	}
	for (let index = 0; index < original.length; index += 1) if (assignedMap.get(index.toString()) && copy[index] !== original[index]) {
		const path = escapePath(basePath.concat([index]), pathAsArray);
		patches.push({
			op: Operation.Replace,
			path,
			value: cloneIfNeeded(copy[index])
		});
		inversePatches.push({
			op: Operation.Replace,
			path,
			value: cloneIfNeeded(original[index])
		});
	}
	for (let index = original.length; index < copy.length; index += 1) {
		const path = escapePath(basePath.concat([index]), pathAsArray);
		patches.push({
			op: Operation.Add,
			path,
			value: cloneIfNeeded(copy[index])
		});
	}
	if (original.length < copy.length) {
		const { arrayLengthAssignment = true } = options.enablePatches;
		if (arrayLengthAssignment) {
			const path = escapePath(basePath.concat(["length"]), pathAsArray);
			inversePatches.push({
				op: Operation.Replace,
				path,
				value: original.length
			});
		} else for (let index = copy.length; original.length < index; index -= 1) {
			const path = escapePath(basePath.concat([index - 1]), pathAsArray);
			inversePatches.push({
				op: Operation.Remove,
				path
			});
		}
	}
}
function generatePatchesFromAssigned({ original, copy, assignedMap }, basePath, patches, inversePatches, pathAsArray) {
	assignedMap.forEach((assignedValue, key) => {
		const originalValue = get(original, key);
		const value = cloneIfNeeded(get(copy, key));
		const op = !assignedValue ? Operation.Remove : has(original, key) ? Operation.Replace : Operation.Add;
		if (isEqual$1(originalValue, value) && op === Operation.Replace) return;
		const path = escapePath(basePath.concat(key), pathAsArray);
		patches.push(op === Operation.Remove ? {
			op,
			path
		} : {
			op,
			path,
			value
		});
		inversePatches.push(op === Operation.Add ? {
			op: Operation.Remove,
			path
		} : op === Operation.Remove ? {
			op: Operation.Add,
			path,
			value: originalValue
		} : {
			op: Operation.Replace,
			path,
			value: originalValue
		});
	});
}
function generateSetPatches({ original, copy }, basePath, patches, inversePatches, pathAsArray) {
	let index = 0;
	original.forEach((value) => {
		if (!copy.has(value)) {
			const path = escapePath(basePath.concat([index]), pathAsArray);
			patches.push({
				op: Operation.Remove,
				path,
				value
			});
			inversePatches.unshift({
				op: Operation.Add,
				path,
				value
			});
		}
		index += 1;
	});
	index = 0;
	copy.forEach((value) => {
		if (!original.has(value)) {
			const path = escapePath(basePath.concat([index]), pathAsArray);
			patches.push({
				op: Operation.Add,
				path,
				value
			});
			inversePatches.unshift({
				op: Operation.Remove,
				path,
				value
			});
		}
		index += 1;
	});
}
function generatePatches(proxyState, basePath, patches, inversePatches) {
	const { pathAsArray = true } = proxyState.options.enablePatches;
	switch (proxyState.type) {
		case 0:
		case 2: return generatePatchesFromAssigned(proxyState, basePath, patches, inversePatches, pathAsArray);
		case 1: return generateArrayPatches(proxyState, basePath, patches, inversePatches, pathAsArray);
		case 3: return generateSetPatches(proxyState, basePath, patches, inversePatches, pathAsArray);
	}
}
const checkReadable = (value, options, ignoreCheckDraftable = false) => {
	if (typeof value === "object" && value !== null && (!isDraftable(value, options) || ignoreCheckDraftable) && true) throw new Error(`Strict mode: Mutable data cannot be accessed directly, please use 'unsafe(callback)' wrap.`);
};
const mapHandler = {
	get size() {
		return latest(getProxyDraft(this)).size;
	},
	has(key) {
		return latest(getProxyDraft(this)).has(key);
	},
	set(key, value) {
		const target = getProxyDraft(this);
		const source = latest(target);
		if (!source.has(key) || !isEqual$1(source.get(key), value)) {
			ensureShallowCopy(target);
			markChanged(target);
			target.assignedMap.set(key, true);
			target.copy.set(key, value);
			markFinalization(target, key, value, generatePatches);
		}
		return this;
	},
	delete(key) {
		if (!this.has(key)) return false;
		const target = getProxyDraft(this);
		ensureShallowCopy(target);
		markChanged(target);
		if (target.original.has(key)) target.assignedMap.set(key, false);
		else target.assignedMap.delete(key);
		target.copy.delete(key);
		return true;
	},
	clear() {
		const target = getProxyDraft(this);
		if (!this.size) return;
		ensureShallowCopy(target);
		markChanged(target);
		target.assignedMap = /* @__PURE__ */ new Map();
		for (const [key] of target.original) target.assignedMap.set(key, false);
		target.copy.clear();
	},
	forEach(callback, thisArg) {
		latest(getProxyDraft(this)).forEach((_value, _key) => {
			callback.call(thisArg, this.get(_key), _key, this);
		});
	},
	get(key) {
		var _a, _b;
		const target = getProxyDraft(this);
		const value = latest(target).get(key);
		const mutable = ((_b = (_a = target.options).mark) === null || _b === void 0 ? void 0 : _b.call(_a, value, dataTypes)) === dataTypes.mutable;
		if (target.options.strict) checkReadable(value, target.options, mutable);
		if (mutable) return value;
		if (target.finalized || !isDraftable(value, target.options)) return value;
		if (value !== target.original.get(key)) return value;
		const draft = internal.createDraft({
			original: value,
			parentDraft: target,
			key,
			finalities: target.finalities,
			options: target.options
		});
		ensureShallowCopy(target);
		target.copy.set(key, draft);
		return draft;
	},
	keys() {
		return latest(getProxyDraft(this)).keys();
	},
	values() {
		const iterator = this.keys();
		return {
			[iteratorSymbol]: () => this.values(),
			next: () => {
				const result = iterator.next();
				if (result.done) return result;
				return {
					done: false,
					value: this.get(result.value)
				};
			}
		};
	},
	entries() {
		const iterator = this.keys();
		return {
			[iteratorSymbol]: () => this.entries(),
			next: () => {
				const result = iterator.next();
				if (result.done) return result;
				const value = this.get(result.value);
				return {
					done: false,
					value: [result.value, value]
				};
			}
		};
	},
	[iteratorSymbol]() {
		return this.entries();
	}
};
const mapHandlerKeys = Reflect.ownKeys(mapHandler);
const getNextIterator = (target, iterator, { isValuesIterator }) => () => {
	var _a, _b;
	const result = iterator.next();
	if (result.done) return result;
	const key = result.value;
	let value = target.setMap.get(key);
	const currentDraft = getProxyDraft(value);
	const mutable = ((_b = (_a = target.options).mark) === null || _b === void 0 ? void 0 : _b.call(_a, value, dataTypes)) === dataTypes.mutable;
	if (target.options.strict) checkReadable(key, target.options, mutable);
	if (!mutable && !currentDraft && isDraftable(key, target.options) && !target.finalized && target.original.has(key)) {
		const proxy = internal.createDraft({
			original: key,
			parentDraft: target,
			key,
			finalities: target.finalities,
			options: target.options
		});
		target.setMap.set(key, proxy);
		value = proxy;
	} else if (currentDraft) value = currentDraft.proxy;
	return {
		done: false,
		value: isValuesIterator ? value : [value, value]
	};
};
const setHandler = {
	get size() {
		return getProxyDraft(this).setMap.size;
	},
	has(value) {
		const target = getProxyDraft(this);
		if (target.setMap.has(value)) return true;
		ensureShallowCopy(target);
		const valueProxyDraft = getProxyDraft(value);
		if (valueProxyDraft && target.setMap.has(valueProxyDraft.original)) return true;
		return false;
	},
	add(value) {
		const target = getProxyDraft(this);
		if (!this.has(value)) {
			ensureShallowCopy(target);
			markChanged(target);
			target.assignedMap.set(value, true);
			target.setMap.set(value, value);
			markFinalization(target, value, value, generatePatches);
		}
		return this;
	},
	delete(value) {
		if (!this.has(value)) return false;
		const target = getProxyDraft(this);
		ensureShallowCopy(target);
		markChanged(target);
		const valueProxyDraft = getProxyDraft(value);
		if (valueProxyDraft && target.setMap.has(valueProxyDraft.original)) {
			target.assignedMap.set(valueProxyDraft.original, false);
			return target.setMap.delete(valueProxyDraft.original);
		}
		if (!valueProxyDraft && target.setMap.has(value)) target.assignedMap.set(value, false);
		else target.assignedMap.delete(value);
		return target.setMap.delete(value);
	},
	clear() {
		if (!this.size) return;
		const target = getProxyDraft(this);
		ensureShallowCopy(target);
		markChanged(target);
		for (const value of target.original) target.assignedMap.set(value, false);
		target.setMap.clear();
	},
	values() {
		const target = getProxyDraft(this);
		ensureShallowCopy(target);
		const iterator = target.setMap.keys();
		return {
			[Symbol.iterator]: () => this.values(),
			next: getNextIterator(target, iterator, { isValuesIterator: true })
		};
	},
	entries() {
		const target = getProxyDraft(this);
		ensureShallowCopy(target);
		const iterator = target.setMap.keys();
		return {
			[Symbol.iterator]: () => this.entries(),
			next: getNextIterator(target, iterator, { isValuesIterator: false })
		};
	},
	keys() {
		return this.values();
	},
	[iteratorSymbol]() {
		return this.values();
	},
	forEach(callback, thisArg) {
		const iterator = this.values();
		let result = iterator.next();
		while (!result.done) {
			callback.call(thisArg, result.value, result.value, this);
			result = iterator.next();
		}
	}
};
if (Set.prototype.difference) Object.assign(setHandler, {
	intersection(other) {
		return Set.prototype.intersection.call(new Set(this.values()), other);
	},
	union(other) {
		return Set.prototype.union.call(new Set(this.values()), other);
	},
	difference(other) {
		return Set.prototype.difference.call(new Set(this.values()), other);
	},
	symmetricDifference(other) {
		return Set.prototype.symmetricDifference.call(new Set(this.values()), other);
	},
	isSubsetOf(other) {
		return Set.prototype.isSubsetOf.call(new Set(this.values()), other);
	},
	isSupersetOf(other) {
		return Set.prototype.isSupersetOf.call(new Set(this.values()), other);
	},
	isDisjointFrom(other) {
		return Set.prototype.isDisjointFrom.call(new Set(this.values()), other);
	}
});
const setHandlerKeys = Reflect.ownKeys(setHandler);
const draftsCache = /* @__PURE__ */ new WeakSet();
const proxyHandler = {
	get(target, key, receiver) {
		var _a, _b;
		const copy = (_a = target.copy) === null || _a === void 0 ? void 0 : _a[key];
		if (copy && draftsCache.has(copy)) return copy;
		if (key === PROXY_DRAFT) return target;
		let markResult;
		if (target.options.mark) {
			const value = key === "size" && (target.original instanceof Map || target.original instanceof Set) ? Reflect.get(target.original, key) : Reflect.get(target.original, key, receiver);
			markResult = target.options.mark(value, dataTypes);
			if (markResult === dataTypes.mutable) {
				if (target.options.strict) checkReadable(value, target.options, true);
				return value;
			}
		}
		const source = latest(target);
		if (source instanceof Map && mapHandlerKeys.includes(key)) {
			if (key === "size") return Object.getOwnPropertyDescriptor(mapHandler, "size").get.call(target.proxy);
			const handle = mapHandler[key];
			if (handle) return handle.bind(target.proxy);
		}
		if (source instanceof Set && setHandlerKeys.includes(key)) {
			if (key === "size") return Object.getOwnPropertyDescriptor(setHandler, "size").get.call(target.proxy);
			const handle = setHandler[key];
			if (handle) return handle.bind(target.proxy);
		}
		if (!has(source, key)) {
			const desc = getDescriptor(source, key);
			return desc ? `value` in desc ? desc.value : (_b = desc.get) === null || _b === void 0 ? void 0 : _b.call(target.proxy) : void 0;
		}
		const value = source[key];
		if (target.options.strict) checkReadable(value, target.options);
		if (target.finalized || !isDraftable(value, target.options)) return value;
		if (value === peek(target.original, key)) {
			ensureShallowCopy(target);
			target.copy[key] = createDraft({
				original: target.original[key],
				parentDraft: target,
				key: target.type === 1 ? Number(key) : key,
				finalities: target.finalities,
				options: target.options
			});
			if (typeof markResult === "function") {
				const subProxyDraft = getProxyDraft(target.copy[key]);
				ensureShallowCopy(subProxyDraft);
				markChanged(subProxyDraft);
				return subProxyDraft.copy;
			}
			return target.copy[key];
		}
		return value;
	},
	set(target, key, value) {
		var _a;
		if (target.type === 3 || target.type === 2) throw new Error(`Map/Set draft does not support any property assignment.`);
		let _key;
		if (target.type === 1 && key !== "length" && !(Number.isInteger(_key = Number(key)) && _key >= 0 && (key === 0 || _key === 0 || String(_key) === String(key)))) throw new Error(`Only supports setting array indices and the 'length' property.`);
		const desc = getDescriptor(latest(target), key);
		if (desc === null || desc === void 0 ? void 0 : desc.set) {
			desc.set.call(target.proxy, value);
			return true;
		}
		const current = peek(latest(target), key);
		const currentProxyDraft = getProxyDraft(current);
		if (currentProxyDraft && isEqual$1(currentProxyDraft.original, value)) {
			target.copy[key] = value;
			target.assignedMap = (_a = target.assignedMap) !== null && _a !== void 0 ? _a : /* @__PURE__ */ new Map();
			target.assignedMap.set(key, false);
			return true;
		}
		if (isEqual$1(value, current) && (value !== void 0 || has(target.original, key))) return true;
		ensureShallowCopy(target);
		markChanged(target);
		if (has(target.original, key) && isEqual$1(value, target.original[key])) target.assignedMap.delete(key);
		else target.assignedMap.set(key, true);
		target.copy[key] = value;
		markFinalization(target, key, value, generatePatches);
		return true;
	},
	has(target, key) {
		return key in latest(target);
	},
	ownKeys(target) {
		return Reflect.ownKeys(latest(target));
	},
	getOwnPropertyDescriptor(target, key) {
		const source = latest(target);
		const descriptor = Reflect.getOwnPropertyDescriptor(source, key);
		if (!descriptor) return descriptor;
		return {
			writable: true,
			configurable: target.type !== 1 || key !== "length",
			enumerable: descriptor.enumerable,
			value: source[key]
		};
	},
	getPrototypeOf(target) {
		return Reflect.getPrototypeOf(target.original);
	},
	setPrototypeOf() {
		throw new Error(`Cannot call 'setPrototypeOf()' on drafts`);
	},
	defineProperty() {
		throw new Error(`Cannot call 'defineProperty()' on drafts`);
	},
	deleteProperty(target, key) {
		var _a;
		if (target.type === 1) return proxyHandler.set.call(this, target, key, void 0, target.proxy);
		if (peek(target.original, key) !== void 0 || key in target.original) {
			ensureShallowCopy(target);
			markChanged(target);
			target.assignedMap.set(key, false);
		} else {
			target.assignedMap = (_a = target.assignedMap) !== null && _a !== void 0 ? _a : /* @__PURE__ */ new Map();
			target.assignedMap.delete(key);
		}
		if (target.copy) delete target.copy[key];
		return true;
	}
};
function createDraft(createDraftOptions) {
	const { original, parentDraft, key, finalities, options } = createDraftOptions;
	const type = getType(original);
	const proxyDraft = {
		type,
		finalized: false,
		parent: parentDraft,
		original,
		copy: null,
		proxy: null,
		finalities,
		options,
		setMap: type === 3 ? new Map(original.entries()) : void 0
	};
	if (key || "key" in createDraftOptions) proxyDraft.key = key;
	const { proxy, revoke } = Proxy.revocable(type === 1 ? Object.assign([], proxyDraft) : proxyDraft, proxyHandler);
	finalities.revoke.push(revoke);
	draftsCache.add(proxy);
	proxyDraft.proxy = proxy;
	if (parentDraft) {
		const target = parentDraft;
		target.finalities.draft.push((patches, inversePatches) => {
			var _a, _b;
			const oldProxyDraft = getProxyDraft(proxy);
			let copy = target.type === 3 ? target.setMap : target.copy;
			const draft = get(copy, key);
			const proxyDraft = getProxyDraft(draft);
			if (proxyDraft) {
				let updatedValue = proxyDraft.original;
				if (proxyDraft.operated) updatedValue = getValue(draft);
				finalizeSetValue(proxyDraft);
				finalizePatches(proxyDraft, generatePatches, patches, inversePatches);
				if (target.options.enableAutoFreeze) {
					target.options.updatedValues = (_a = target.options.updatedValues) !== null && _a !== void 0 ? _a : /* @__PURE__ */ new WeakMap();
					target.options.updatedValues.set(updatedValue, proxyDraft.original);
				}
				set(copy, key, updatedValue);
			}
			(_b = oldProxyDraft.callbacks) === null || _b === void 0 || _b.forEach((callback) => {
				callback(patches, inversePatches);
			});
		});
	} else {
		const target = getProxyDraft(proxy);
		target.finalities.draft.push((patches, inversePatches) => {
			finalizeSetValue(target);
			finalizePatches(target, generatePatches, patches, inversePatches);
		});
	}
	return proxy;
}
internal.createDraft = createDraft;
function finalizeDraft(result, returnedValue, patches, inversePatches, enableAutoFreeze) {
	var _a;
	const proxyDraft = getProxyDraft(result);
	const original = (_a = proxyDraft === null || proxyDraft === void 0 ? void 0 : proxyDraft.original) !== null && _a !== void 0 ? _a : result;
	const hasReturnedValue = !!returnedValue.length;
	if (proxyDraft === null || proxyDraft === void 0 ? void 0 : proxyDraft.operated) while (proxyDraft.finalities.draft.length > 0) proxyDraft.finalities.draft.pop()(patches, inversePatches);
	const state = hasReturnedValue ? returnedValue[0] : proxyDraft ? proxyDraft.operated ? proxyDraft.copy : proxyDraft.original : result;
	if (proxyDraft) revokeProxy(proxyDraft);
	if (enableAutoFreeze) deepFreeze(state, state, proxyDraft === null || proxyDraft === void 0 ? void 0 : proxyDraft.options.updatedValues);
	return [
		state,
		patches && hasReturnedValue ? [{
			op: Operation.Replace,
			path: [],
			value: returnedValue[0]
		}] : patches,
		inversePatches && hasReturnedValue ? [{
			op: Operation.Replace,
			path: [],
			value: original
		}] : inversePatches
	];
}
function draftify(baseState, options) {
	var _a;
	const finalities = {
		draft: [],
		revoke: [],
		handledSet: /* @__PURE__ */ new WeakSet()
	};
	let patches;
	let inversePatches;
	if (options.enablePatches) {
		patches = [];
		inversePatches = [];
	}
	const draft = ((_a = options.mark) === null || _a === void 0 ? void 0 : _a.call(options, baseState, dataTypes)) === dataTypes.mutable || !isDraftable(baseState, options) ? baseState : createDraft({
		original: baseState,
		parentDraft: null,
		finalities,
		options
	});
	return [draft, (returnedValue = []) => {
		const [finalizedState, finalizedPatches, finalizedInversePatches] = finalizeDraft(draft, returnedValue, patches, inversePatches, options.enableAutoFreeze);
		return options.enablePatches ? [
			finalizedState,
			finalizedPatches,
			finalizedInversePatches
		] : finalizedState;
	}];
}
function handleReturnValue(options) {
	const { rootDraft, value, useRawReturn = false, isRoot = true } = options;
	forEach(value, (key, item, source) => {
		const proxyDraft = getProxyDraft(item);
		if (proxyDraft && rootDraft && proxyDraft.finalities === rootDraft.finalities) {
			options.isContainDraft = true;
			const currentValue = proxyDraft.original;
			if (source instanceof Set) {
				const arr = Array.from(source);
				source.clear();
				arr.forEach((_item) => source.add(key === _item ? currentValue : _item));
			} else set(source, key, currentValue);
		} else if (typeof item === "object" && item !== null) {
			options.value = item;
			options.isRoot = false;
			handleReturnValue(options);
		}
	});
	if (isRoot) {
		if (!options.isContainDraft) console.warn(`The return value does not contain any draft, please use 'rawReturn()' to wrap the return value to improve performance.`);
		if (useRawReturn) console.warn(`The return value contains drafts, please don't use 'rawReturn()' to wrap the return value.`);
	}
}
function getCurrent(target) {
	var _a;
	const proxyDraft = getProxyDraft(target);
	if (!isDraftable(target, proxyDraft === null || proxyDraft === void 0 ? void 0 : proxyDraft.options)) return target;
	const type = getType(target);
	if (proxyDraft && !proxyDraft.operated) return proxyDraft.original;
	let currentValue;
	function ensureShallowCopy() {
		currentValue = type === 2 ? !isBaseMapInstance(target) ? new (Object.getPrototypeOf(target)).constructor(target) : new Map(target) : type === 3 ? Array.from(proxyDraft.setMap.values()) : shallowCopy(target, proxyDraft === null || proxyDraft === void 0 ? void 0 : proxyDraft.options);
	}
	if (proxyDraft) {
		proxyDraft.finalized = true;
		try {
			ensureShallowCopy();
		} finally {
			proxyDraft.finalized = false;
		}
	} else currentValue = target;
	forEach(currentValue, (key, value) => {
		if (proxyDraft && isEqual$1(get(proxyDraft.original, key), value)) return;
		const newValue = getCurrent(value);
		if (newValue !== value) {
			if (currentValue === target) ensureShallowCopy();
			set(currentValue, key, newValue);
		}
	});
	if (type === 3) {
		const value = (_a = proxyDraft === null || proxyDraft === void 0 ? void 0 : proxyDraft.original) !== null && _a !== void 0 ? _a : currentValue;
		return !isBaseSetInstance(value) ? new (Object.getPrototypeOf(value)).constructor(currentValue) : new Set(currentValue);
	}
	return currentValue;
}
function current(target) {
	if (!isDraft(target)) throw new Error(`current() is only used for Draft, parameter: ${target}`);
	return getCurrent(target);
}
/**
* `makeCreator(options)` to make a creator function.
*
* ## Example
*
* ```ts
* import { makeCreator } from '../index';
*
* const baseState = { foo: { bar: 'str' }, arr: [] };
* const create = makeCreator({ enableAutoFreeze: true });
* const state = create(
*   baseState,
*   (draft) => {
*     draft.foo.bar = 'str2';
*   },
* );
*
* expect(state).toEqual({ foo: { bar: 'str2' }, arr: [] });
* expect(state).not.toBe(baseState);
* expect(state.foo).not.toBe(baseState.foo);
* expect(state.arr).toBe(baseState.arr);
* expect(Object.isFrozen(state)).toBeTruthy();
* ```
*/
const makeCreator = (arg) => {
	if (arg !== void 0 && Object.prototype.toString.call(arg) !== "[object Object]") throw new Error(`Invalid options: ${String(arg)}, 'options' should be an object.`);
	return function create(arg0, arg1, arg2) {
		var _a, _b, _c;
		if (typeof arg0 === "function" && typeof arg1 !== "function") return function(base, ...args) {
			return create(base, (draft) => arg0.call(this, draft, ...args), arg1);
		};
		const base = arg0;
		const mutate = arg1;
		let options = arg2;
		if (typeof arg1 !== "function") options = arg1;
		if (options !== void 0 && Object.prototype.toString.call(options) !== "[object Object]") throw new Error(`Invalid options: ${options}, 'options' should be an object.`);
		options = Object.assign(Object.assign({}, arg), options);
		const state = isDraft(base) ? current(base) : base;
		const mark = Array.isArray(options.mark) ? ((value, types) => {
			for (const mark of options.mark) {
				if (typeof mark !== "function") throw new Error(`Invalid mark: ${mark}, 'mark' should be a function.`);
				const result = mark(value, types);
				if (result) return result;
			}
		}) : options.mark;
		const enablePatches = (_a = options.enablePatches) !== null && _a !== void 0 ? _a : false;
		const strict = (_b = options.strict) !== null && _b !== void 0 ? _b : false;
		const _options = {
			enableAutoFreeze: (_c = options.enableAutoFreeze) !== null && _c !== void 0 ? _c : false,
			mark,
			strict,
			enablePatches
		};
		if (!isDraftable(state, _options) && typeof state === "object" && state !== null) throw new Error(`Invalid base state: create() only supports plain objects, arrays, Set, Map or using mark() to mark the state as immutable.`);
		const [draft, finalize] = draftify(state, _options);
		if (typeof arg1 !== "function") {
			if (!isDraftable(state, _options)) throw new Error(`Invalid base state: create() only supports plain objects, arrays, Set, Map or using mark() to mark the state as immutable.`);
			return [draft, finalize];
		}
		let result;
		try {
			result = mutate(draft);
		} catch (error) {
			revokeProxy(getProxyDraft(draft));
			throw error;
		}
		const returnValue = (value) => {
			const proxyDraft = getProxyDraft(draft);
			if (!isDraft(value)) {
				if (value !== void 0 && !isEqual$1(value, draft) && (proxyDraft === null || proxyDraft === void 0 ? void 0 : proxyDraft.operated)) throw new Error(`Either the value is returned as a new non-draft value, or only the draft is modified without returning any value.`);
				const rawReturnValue = value === null || value === void 0 ? void 0 : value[RAW_RETURN_SYMBOL];
				if (rawReturnValue) {
					const _value = rawReturnValue[0];
					if (_options.strict && typeof value === "object" && value !== null) handleReturnValue({
						rootDraft: proxyDraft,
						value,
						useRawReturn: true
					});
					return finalize([_value]);
				}
				if (value !== void 0) {
					if (typeof value === "object" && value !== null) handleReturnValue({
						rootDraft: proxyDraft,
						value
					});
					return finalize([value]);
				}
			}
			if (value === draft || value === void 0) return finalize([]);
			const returnedProxyDraft = getProxyDraft(value);
			if (_options === returnedProxyDraft.options) {
				if (returnedProxyDraft.operated) throw new Error(`Cannot return a modified child draft.`);
				return finalize([current(value)]);
			}
			return finalize([value]);
		};
		if (result instanceof Promise) return result.then(returnValue, (error) => {
			revokeProxy(getProxyDraft(draft));
			throw error;
		});
		return returnValue(result);
	};
};
/**
* `create(baseState, callback, options)` to create the next state
*
* ## Example
*
* ```ts
* import { create } from '../index';
*
* const baseState = { foo: { bar: 'str' }, arr: [] };
* const state = create(
*   baseState,
*   (draft) => {
*     draft.foo.bar = 'str2';
*   },
* );
*
* expect(state).toEqual({ foo: { bar: 'str2' }, arr: [] });
* expect(state).not.toBe(baseState);
* expect(state.foo).not.toBe(baseState.foo);
* expect(state.arr).toBe(baseState.arr);
* ```
*/
const create = makeCreator();
Object.prototype.constructor.toString();
var immerImpl = (initializer) => (set, get, store) => {
	store.setState = (updater, replace, ...a) => {
		return set(typeof updater === "function" ? produce(updater) : updater, typeof replace === "boolean" ? replace : true, ...a);
	};
	return initializer(store.setState, get, store);
};
var immerMiddleware = immerImpl;
var mutativeImpl = (initializer, options) => (set, get, store) => {
	store.setState = (updater, replace, ...a) => {
		return set(typeof updater === "function" ? create(updater, options ? {
			...options,
			enablePatches: false
		} : options) : updater, typeof replace === "boolean" ? replace : true, ...a);
	};
	return initializer(store.setState, get, store);
};
var mutativeMiddleware = mutativeImpl;
var getOptions = (option, fallbackEnabled = false) => {
	const isBooleanValue = typeof option === "boolean";
	const { enabled, ...config } = isBooleanValue ? {} : option || {};
	return {
		enabled: (isBooleanValue ? option : enabled) ?? fallbackEnabled,
		...config
	};
};
var extendActions = (builder, api) => {
	const newActions = builder(api);
	const actions = {
		...api.actions,
		...newActions
	};
	return {
		...api,
		actions,
		set: (key, ...args) => {
			if (key in actions) {
				const action = actions[key];
				return action?.(...args);
			}
			return api.set(key, args[0]);
		}
	};
};
var identity = (arg) => arg;
var extendSelectors = (builder, api, options) => {
	const baseGet = api.get.bind(api);
	const baseSubscribe = api.subscribe.bind(api);
	const newSelectors = builder(api);
	const selectors = {
		...api.selectors,
		...newSelectors
	};
	const extendedApi = {
		...api,
		selectors,
		get: (key, ...args) => {
			if (key in selectors) {
				const selector = selectors[key];
				return selector?.(...args);
			}
			return baseGet(key);
		},
		subscribe: (key, ...args) => {
			if (key in selectors) {
				const params = [...args];
				let optionsArg;
				let selectorArg = identity;
				if (typeof params.at(-1) !== "function") optionsArg = params.pop();
				const listener = params.pop();
				if (typeof params.at(-1) === "function") selectorArg = params.pop();
				const selectorArgs = params;
				return baseSubscribe("state", () => selectorArg(selectors[key](...selectorArgs)), listener, optionsArg);
			}
			return baseSubscribe(key, ...args);
		}
	};
	if (options?.selectWithStore) {
		const selectWithStore = options.selectWithStore;
		extendedApi.useValue = (key, ...args) => {
			if (key in selectors) {
				const selector = selectors[key];
				const maybeEqualityFn = args.at(-1);
				const equalityFn = typeof maybeEqualityFn === "function" ? maybeEqualityFn : void 0;
				const selectorArgs = equalityFn ? args.slice(0, -1) : args;
				return selectWithStore(() => selector?.(...selectorArgs), equalityFn);
			}
			return api.useValue?.(key, ...args);
		};
	}
	return extendedApi;
};
var buildStateCreator = (initializer, options) => {
	const { name, devtools: devtoolsOptions, immer: immerOptions, mutative: mutativeOptions, persist: persistOptions, isMutativeState } = options;
	const middlewares = [];
	const devtoolsConfig = getOptions(devtoolsOptions);
	if (devtoolsConfig.enabled) middlewares.push((config) => devtools(config, {
		...devtoolsConfig,
		name: devtoolsConfig?.name ?? name
	}));
	const persistConfig = getOptions(persistOptions);
	if (persistConfig.enabled) middlewares.push((config) => persist(config, {
		...persistConfig,
		name: persistConfig.name ?? name
	}));
	const immerConfig = getOptions(immerOptions);
	if (immerConfig.enabled) middlewares.push((config) => immerMiddleware(config, immerConfig));
	const mutativeConfig = getOptions(mutativeOptions);
	if (mutativeConfig.enabled) middlewares.push((config) => mutativeMiddleware(config, mutativeConfig));
	const stateCreator = middlewares.reverse().reduce((creator, middleware) => middleware(creator), typeof initializer === "function" ? initializer : () => initializer);
	const isMutative = isMutativeState || immerConfig.enabled || mutativeConfig.enabled;
	return {
		stateCreator: subscribeWithSelector(stateCreator),
		isMutative,
		name
	};
};
var createBaseApi = (store, { name, isMutative }) => {
	const get = (key) => {
		if (key === "state") return store.getState();
		return store.getState()[key];
	};
	const set = (key, value) => {
		if (key === "state") return store.setState(value);
		const typedKey = key;
		const prevValue = store.getState()[typedKey];
		if (typeof value === "function" && prevValue !== void 0 && prevValue !== null && typeof prevValue !== "function") value = value(prevValue);
		if (prevValue === value) return;
		const actionKey = key.replace(/^\S/, (s) => s.toUpperCase());
		const debugLog = name ? `@@${name}/set${actionKey}` : void 0;
		store.setState(isMutative ? (draft) => {
			draft[typedKey] = value;
		} : { [typedKey]: value }, void 0, debugLog);
	};
	const subscribe = (key, selectorOrListener, listener, options) => {
		if (key === "state") {
			if (!listener) return store.subscribe(selectorOrListener);
			return store.subscribe(selectorOrListener, listener, options);
		}
		let wrappedSelector;
		let wrappedListener;
		let subscribeOptions;
		if (listener) {
			wrappedSelector = (state) => selectorOrListener(state[key]);
			wrappedListener = listener;
			subscribeOptions = options;
		} else {
			wrappedSelector = (state) => state[key];
			wrappedListener = selectorOrListener;
			subscribeOptions = options;
		}
		return store.subscribe(wrappedSelector, wrappedListener, subscribeOptions);
	};
	return {
		get,
		set,
		subscribe,
		store,
		name,
		actions: {},
		selectors: {}
	};
};
var storeFactory = (api, overrides) => {
	const extendSelectorsImpl = overrides?.extendSelectors ?? extendSelectors;
	const extendActionsImpl = overrides?.extendActions ?? extendActions;
	return {
		...api,
		actions: api.actions || {},
		extendSelectors: (builder) => storeFactory(extendSelectorsImpl(builder, api), overrides),
		extendActions: (builder) => storeFactory(extendActionsImpl(builder, api), overrides)
	};
};
const createStoreImpl = (createState) => {
	let state;
	const listeners = /* @__PURE__ */ new Set();
	const setState = (partial, replace) => {
		const nextState = typeof partial === "function" ? partial(state) : partial;
		if (!Object.is(nextState, state)) {
			const previousState = state;
			state = (replace != null ? replace : typeof nextState !== "object" || nextState === null) ? nextState : Object.assign({}, state, nextState);
			listeners.forEach((listener) => listener(state, previousState));
		}
	};
	const getState = () => state;
	const getInitialState = () => initialState;
	const subscribe = (listener) => {
		listeners.add(listener);
		return () => listeners.delete(listener);
	};
	const api = {
		setState,
		getState,
		getInitialState,
		subscribe
	};
	const initialState = state = createState(setState, getState, api);
	return api;
};
const createStore = ((createState) => createState ? createStoreImpl(createState) : createStoreImpl);
var createVanillaStore = (initializer, options) => {
	const builder = buildStateCreator(initializer, options);
	return storeFactory(createBaseApi(createStore(builder.stateCreator), {
		name: builder.name,
		isMutative: builder.isMutative
	}));
};
var require_mergeWith = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseMerge = require__baseMerge();
	module.exports = require__createAssigner()(function(object, source, srcIndex, customizer) {
		baseMerge(object, source, srcIndex, customizer);
	});
}));
var require__arrayReduce = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* A specialized version of `_.reduce` for arrays without support for
	* iteratee shorthands.
	*
	* @private
	* @param {Array} [array] The array to iterate over.
	* @param {Function} iteratee The function invoked per iteration.
	* @param {*} [accumulator] The initial value.
	* @param {boolean} [initAccum] Specify using the first element of `array` as
	*  the initial value.
	* @returns {*} Returns the accumulated value.
	*/
	function arrayReduce(array, iteratee, accumulator, initAccum) {
		var index = -1, length = array == null ? 0 : array.length;
		if (initAccum && length) accumulator = array[++index];
		while (++index < length) accumulator = iteratee(accumulator, array[index], index, array);
		return accumulator;
	}
	module.exports = arrayReduce;
}));
var require__basePropertyOf = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* The base implementation of `_.propertyOf` without support for deep paths.
	*
	* @private
	* @param {Object} object The object to query.
	* @returns {Function} Returns the new accessor function.
	*/
	function basePropertyOf(object) {
		return function(key) {
			return object == null ? void 0 : object[key];
		};
	}
	module.exports = basePropertyOf;
}));
var require__deburrLetter = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__basePropertyOf()({
		"À": "A",
		"Á": "A",
		"Â": "A",
		"Ã": "A",
		"Ä": "A",
		"Å": "A",
		"à": "a",
		"á": "a",
		"â": "a",
		"ã": "a",
		"ä": "a",
		"å": "a",
		"Ç": "C",
		"ç": "c",
		"Ð": "D",
		"ð": "d",
		"È": "E",
		"É": "E",
		"Ê": "E",
		"Ë": "E",
		"è": "e",
		"é": "e",
		"ê": "e",
		"ë": "e",
		"Ì": "I",
		"Í": "I",
		"Î": "I",
		"Ï": "I",
		"ì": "i",
		"í": "i",
		"î": "i",
		"ï": "i",
		"Ñ": "N",
		"ñ": "n",
		"Ò": "O",
		"Ó": "O",
		"Ô": "O",
		"Õ": "O",
		"Ö": "O",
		"Ø": "O",
		"ò": "o",
		"ó": "o",
		"ô": "o",
		"õ": "o",
		"ö": "o",
		"ø": "o",
		"Ù": "U",
		"Ú": "U",
		"Û": "U",
		"Ü": "U",
		"ù": "u",
		"ú": "u",
		"û": "u",
		"ü": "u",
		"Ý": "Y",
		"ý": "y",
		"ÿ": "y",
		"Æ": "Ae",
		"æ": "ae",
		"Þ": "Th",
		"þ": "th",
		"ß": "ss",
		"Ā": "A",
		"Ă": "A",
		"Ą": "A",
		"ā": "a",
		"ă": "a",
		"ą": "a",
		"Ć": "C",
		"Ĉ": "C",
		"Ċ": "C",
		"Č": "C",
		"ć": "c",
		"ĉ": "c",
		"ċ": "c",
		"č": "c",
		"Ď": "D",
		"Đ": "D",
		"ď": "d",
		"đ": "d",
		"Ē": "E",
		"Ĕ": "E",
		"Ė": "E",
		"Ę": "E",
		"Ě": "E",
		"ē": "e",
		"ĕ": "e",
		"ė": "e",
		"ę": "e",
		"ě": "e",
		"Ĝ": "G",
		"Ğ": "G",
		"Ġ": "G",
		"Ģ": "G",
		"ĝ": "g",
		"ğ": "g",
		"ġ": "g",
		"ģ": "g",
		"Ĥ": "H",
		"Ħ": "H",
		"ĥ": "h",
		"ħ": "h",
		"Ĩ": "I",
		"Ī": "I",
		"Ĭ": "I",
		"Į": "I",
		"İ": "I",
		"ĩ": "i",
		"ī": "i",
		"ĭ": "i",
		"į": "i",
		"ı": "i",
		"Ĵ": "J",
		"ĵ": "j",
		"Ķ": "K",
		"ķ": "k",
		"ĸ": "k",
		"Ĺ": "L",
		"Ļ": "L",
		"Ľ": "L",
		"Ŀ": "L",
		"Ł": "L",
		"ĺ": "l",
		"ļ": "l",
		"ľ": "l",
		"ŀ": "l",
		"ł": "l",
		"Ń": "N",
		"Ņ": "N",
		"Ň": "N",
		"Ŋ": "N",
		"ń": "n",
		"ņ": "n",
		"ň": "n",
		"ŋ": "n",
		"Ō": "O",
		"Ŏ": "O",
		"Ő": "O",
		"ō": "o",
		"ŏ": "o",
		"ő": "o",
		"Ŕ": "R",
		"Ŗ": "R",
		"Ř": "R",
		"ŕ": "r",
		"ŗ": "r",
		"ř": "r",
		"Ś": "S",
		"Ŝ": "S",
		"Ş": "S",
		"Š": "S",
		"ś": "s",
		"ŝ": "s",
		"ş": "s",
		"š": "s",
		"Ţ": "T",
		"Ť": "T",
		"Ŧ": "T",
		"ţ": "t",
		"ť": "t",
		"ŧ": "t",
		"Ũ": "U",
		"Ū": "U",
		"Ŭ": "U",
		"Ů": "U",
		"Ű": "U",
		"Ų": "U",
		"ũ": "u",
		"ū": "u",
		"ŭ": "u",
		"ů": "u",
		"ű": "u",
		"ų": "u",
		"Ŵ": "W",
		"ŵ": "w",
		"Ŷ": "Y",
		"ŷ": "y",
		"Ÿ": "Y",
		"Ź": "Z",
		"Ż": "Z",
		"Ž": "Z",
		"ź": "z",
		"ż": "z",
		"ž": "z",
		"Ĳ": "IJ",
		"ĳ": "ij",
		"Œ": "Oe",
		"œ": "oe",
		"ŉ": "'n",
		"ſ": "s"
	});
}));
var require_deburr = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var deburrLetter = require__deburrLetter();
	var toString = require_toString();
	/** Used to match Latin Unicode letters (excluding mathematical operators). */
	var reLatin = /[\xc0-\xd6\xd8-\xf6\xf8-\xff\u0100-\u017f]/g;
	/**
	* Used to match [combining diacritical marks](https://en.wikipedia.org/wiki/Combining_Diacritical_Marks) and
	* [combining diacritical marks for symbols](https://en.wikipedia.org/wiki/Combining_Diacritical_Marks_for_Symbols).
	*/
	var reComboMark = RegExp("[\\u0300-\\u036f\\ufe20-\\ufe2f\\u20d0-\\u20ff]", "g");
	/**
	* Deburrs `string` by converting
	* [Latin-1 Supplement](https://en.wikipedia.org/wiki/Latin-1_Supplement_(Unicode_block)#Character_table)
	* and [Latin Extended-A](https://en.wikipedia.org/wiki/Latin_Extended-A)
	* letters to basic Latin letters and removing
	* [combining diacritical marks](https://en.wikipedia.org/wiki/Combining_Diacritical_Marks).
	*
	* @static
	* @memberOf _
	* @since 3.0.0
	* @category String
	* @param {string} [string=''] The string to deburr.
	* @returns {string} Returns the deburred string.
	* @example
	*
	* _.deburr('déjà vu');
	* // => 'deja vu'
	*/
	function deburr(string) {
		string = toString(string);
		return string && string.replace(reLatin, deburrLetter).replace(reComboMark, "");
	}
	module.exports = deburr;
}));
var require__asciiWords = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used to match words composed of alphanumeric characters. */
	var reAsciiWord = /[^\x00-\x2f\x3a-\x40\x5b-\x60\x7b-\x7f]+/g;
	/**
	* Splits an ASCII `string` into an array of its words.
	*
	* @private
	* @param {string} The string to inspect.
	* @returns {Array} Returns the words of `string`.
	*/
	function asciiWords(string) {
		return string.match(reAsciiWord) || [];
	}
	module.exports = asciiWords;
}));
var require__hasUnicodeWord = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used to detect strings that need a more robust regexp to match words. */
	var reHasUnicodeWord = /[a-z][A-Z]|[A-Z]{2}[a-z]|[0-9][a-zA-Z]|[a-zA-Z][0-9]|[^a-zA-Z0-9 ]/;
	/**
	* Checks if `string` contains a word composed of Unicode symbols.
	*
	* @private
	* @param {string} string The string to inspect.
	* @returns {boolean} Returns `true` if a word is found, else `false`.
	*/
	function hasUnicodeWord(string) {
		return reHasUnicodeWord.test(string);
	}
	module.exports = hasUnicodeWord;
}));
var require__unicodeWords = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used to compose unicode character classes. */
	var rsAstralRange = "\\ud800-\\udfff";
	var rsComboRange = "\\u0300-\\u036f\\ufe20-\\ufe2f\\u20d0-\\u20ff";
	var rsDingbatRange = "\\u2700-\\u27bf";
	var rsLowerRange = "a-z\\xdf-\\xf6\\xf8-\\xff";
	var rsMathOpRange = "\\xac\\xb1\\xd7\\xf7";
	var rsNonCharRange = "\\x00-\\x2f\\x3a-\\x40\\x5b-\\x60\\x7b-\\xbf";
	var rsPunctuationRange = "\\u2000-\\u206f";
	var rsSpaceRange = " \\t\\x0b\\f\\xa0\\ufeff\\n\\r\\u2028\\u2029\\u1680\\u180e\\u2000\\u2001\\u2002\\u2003\\u2004\\u2005\\u2006\\u2007\\u2008\\u2009\\u200a\\u202f\\u205f\\u3000";
	var rsUpperRange = "A-Z\\xc0-\\xd6\\xd8-\\xde";
	var rsVarRange = "\\ufe0e\\ufe0f";
	var rsBreakRange = rsMathOpRange + rsNonCharRange + rsPunctuationRange + rsSpaceRange;
	/** Used to compose unicode capture groups. */
	var rsApos = "['’]";
	var rsBreak = "[" + rsBreakRange + "]";
	var rsCombo = "[" + rsComboRange + "]";
	var rsDigits = "\\d+";
	var rsDingbat = "[" + rsDingbatRange + "]";
	var rsLower = "[" + rsLowerRange + "]";
	var rsMisc = "[^" + rsAstralRange + rsBreakRange + rsDigits + rsDingbatRange + rsLowerRange + rsUpperRange + "]";
	var rsModifier = "(?:" + rsCombo + "|\\ud83c[\\udffb-\\udfff])";
	var rsNonAstral = "[^" + rsAstralRange + "]";
	var rsRegional = "(?:\\ud83c[\\udde6-\\uddff]){2}";
	var rsSurrPair = "[\\ud800-\\udbff][\\udc00-\\udfff]";
	var rsUpper = "[" + rsUpperRange + "]";
	var rsZWJ = "\\u200d";
	/** Used to compose unicode regexes. */
	var rsMiscLower = "(?:" + rsLower + "|" + rsMisc + ")";
	var rsMiscUpper = "(?:" + rsUpper + "|" + rsMisc + ")";
	var rsOptContrLower = "(?:" + rsApos + "(?:d|ll|m|re|s|t|ve))?";
	var rsOptContrUpper = "(?:" + rsApos + "(?:D|LL|M|RE|S|T|VE))?";
	var reOptMod = rsModifier + "?";
	var rsOptVar = "[" + rsVarRange + "]?";
	var rsOptJoin = "(?:" + rsZWJ + "(?:" + [
		rsNonAstral,
		rsRegional,
		rsSurrPair
	].join("|") + ")" + rsOptVar + reOptMod + ")*";
	var rsOrdLower = "\\d*(?:1st|2nd|3rd|(?![123])\\dth)(?=\\b|[A-Z_])";
	var rsOrdUpper = "\\d*(?:1ST|2ND|3RD|(?![123])\\dTH)(?=\\b|[a-z_])";
	var rsSeq = rsOptVar + reOptMod + rsOptJoin;
	var rsEmoji = "(?:" + [
		rsDingbat,
		rsRegional,
		rsSurrPair
	].join("|") + ")" + rsSeq;
	/** Used to match complex or compound words. */
	var reUnicodeWord = RegExp([
		rsUpper + "?" + rsLower + "+" + rsOptContrLower + "(?=" + [
			rsBreak,
			rsUpper,
			"$"
		].join("|") + ")",
		rsMiscUpper + "+" + rsOptContrUpper + "(?=" + [
			rsBreak,
			rsUpper + rsMiscLower,
			"$"
		].join("|") + ")",
		rsUpper + "?" + rsMiscLower + "+" + rsOptContrLower,
		rsUpper + "+" + rsOptContrUpper,
		rsOrdUpper,
		rsOrdLower,
		rsDigits,
		rsEmoji
	].join("|"), "g");
	/**
	* Splits a Unicode `string` into an array of its words.
	*
	* @private
	* @param {string} The string to inspect.
	* @returns {Array} Returns the words of `string`.
	*/
	function unicodeWords(string) {
		return string.match(reUnicodeWord) || [];
	}
	module.exports = unicodeWords;
}));
var require_words = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var asciiWords = require__asciiWords();
	var hasUnicodeWord = require__hasUnicodeWord();
	var toString = require_toString();
	var unicodeWords = require__unicodeWords();
	/**
	* Splits `string` into an array of its words.
	*
	* @static
	* @memberOf _
	* @since 3.0.0
	* @category String
	* @param {string} [string=''] The string to inspect.
	* @param {RegExp|string} [pattern] The pattern to match words.
	* @param- {Object} [guard] Enables use as an iteratee for methods like `_.map`.
	* @returns {Array} Returns the words of `string`.
	* @example
	*
	* _.words('fred, barney, & pebbles');
	* // => ['fred', 'barney', 'pebbles']
	*
	* _.words('fred, barney, & pebbles', /[^, ]+/g);
	* // => ['fred', 'barney', '&', 'pebbles']
	*/
	function words(string, pattern, guard) {
		string = toString(string);
		pattern = guard ? void 0 : pattern;
		if (pattern === void 0) return hasUnicodeWord(string) ? unicodeWords(string) : asciiWords(string);
		return string.match(pattern) || [];
	}
	module.exports = words;
}));
var require__createCompounder = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayReduce = require__arrayReduce();
	var deburr = require_deburr();
	var words = require_words();
	/** Used to match apostrophes. */
	var reApos = RegExp("['’]", "g");
	/**
	* Creates a function like `_.camelCase`.
	*
	* @private
	* @param {Function} callback The function to combine each word.
	* @returns {Function} Returns the new compounder function.
	*/
	function createCompounder(callback) {
		return function(string) {
			return arrayReduce(words(deburr(string).replace(reApos, "")), callback, "");
		};
	}
	module.exports = createCompounder;
}));
var require_kebabCase = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	module.exports = require__createCompounder()(function(result, word, index) {
		return result + (index ? "-" : "") + word.toLowerCase();
	});
}));
var require__baseSet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var assignValue = require__assignValue();
	var castPath = require__castPath();
	var isIndex = require__isIndex();
	var isObject = require_isObject();
	var toKey = require__toKey();
	/**
	* The base implementation of `_.set`.
	*
	* @private
	* @param {Object} object The object to modify.
	* @param {Array|string} path The path of the property to set.
	* @param {*} value The value to set.
	* @param {Function} [customizer] The function to customize path creation.
	* @returns {Object} Returns `object`.
	*/
	function baseSet(object, path, value, customizer) {
		if (!isObject(object)) return object;
		path = castPath(path, object);
		var index = -1, length = path.length, lastIndex = length - 1, nested = object;
		while (nested != null && ++index < length) {
			var key = toKey(path[index]), newValue = value;
			if (key === "__proto__" || key === "constructor" || key === "prototype") return object;
			if (index != lastIndex) {
				var objValue = nested[key];
				newValue = customizer ? customizer(objValue, key, nested) : void 0;
				if (newValue === void 0) newValue = isObject(objValue) ? objValue : isIndex(path[index + 1]) ? [] : {};
			}
			assignValue(nested, key, newValue);
			nested = nested[key];
		}
		return object;
	}
	module.exports = baseSet;
}));
var require__basePickBy = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGet = require__baseGet();
	var baseSet = require__baseSet();
	var castPath = require__castPath();
	/**
	* The base implementation of  `_.pickBy` without support for iteratee shorthands.
	*
	* @private
	* @param {Object} object The source object.
	* @param {string[]} paths The property paths to pick.
	* @param {Function} predicate The function invoked per property.
	* @returns {Object} Returns the new object.
	*/
	function basePickBy(object, paths, predicate) {
		var index = -1, length = paths.length, result = {};
		while (++index < length) {
			var path = paths[index], value = baseGet(object, path);
			if (predicate(value, path)) baseSet(result, castPath(path, object), value);
		}
		return result;
	}
	module.exports = basePickBy;
}));
var require__basePick = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var basePickBy = require__basePickBy();
	var hasIn = require_hasIn();
	/**
	* The base implementation of `_.pick` without support for individual
	* property identifiers.
	*
	* @private
	* @param {Object} object The source object.
	* @param {string[]} paths The property paths to pick.
	* @returns {Object} Returns the new object.
	*/
	function basePick(object, paths) {
		return basePickBy(object, paths, function(value, path) {
			return hasIn(object, path);
		});
	}
	module.exports = basePick;
}));
var require__isFlattenable = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Symbol = require__Symbol();
	var isArguments = require_isArguments();
	var isArray = require_isArray();
	/** Built-in value references. */
	var spreadableSymbol = Symbol ? Symbol.isConcatSpreadable : void 0;
	/**
	* Checks if `value` is a flattenable `arguments` object or array.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is flattenable, else `false`.
	*/
	function isFlattenable(value) {
		return isArray(value) || isArguments(value) || !!(spreadableSymbol && value && value[spreadableSymbol]);
	}
	module.exports = isFlattenable;
}));
var require__baseFlatten = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayPush = require__arrayPush();
	var isFlattenable = require__isFlattenable();
	/**
	* The base implementation of `_.flatten` with support for restricting flattening.
	*
	* @private
	* @param {Array} array The array to flatten.
	* @param {number} depth The maximum recursion depth.
	* @param {boolean} [predicate=isFlattenable] The function invoked per iteration.
	* @param {boolean} [isStrict] Restrict to values that pass `predicate` checks.
	* @param {Array} [result=[]] The initial result value.
	* @returns {Array} Returns the new flattened array.
	*/
	function baseFlatten(array, depth, predicate, isStrict, result) {
		var index = -1, length = array.length;
		predicate || (predicate = isFlattenable);
		result || (result = []);
		while (++index < length) {
			var value = array[index];
			if (depth > 0 && predicate(value)) {
				if (depth > 1) baseFlatten(value, depth - 1, predicate, isStrict, result);
				else arrayPush(result, value);
			} else if (!isStrict) result[result.length] = value;
		}
		return result;
	}
	module.exports = baseFlatten;
}));
var require_flatten = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseFlatten = require__baseFlatten();
	/**
	* Flattens `array` a single level deep.
	*
	* @static
	* @memberOf _
	* @since 0.1.0
	* @category Array
	* @param {Array} array The array to flatten.
	* @returns {Array} Returns the new flattened array.
	* @example
	*
	* _.flatten([1, [2, [3, [4]], 5]]);
	* // => [1, 2, [3, [4]], 5]
	*/
	function flatten(array) {
		return (array == null ? 0 : array.length) ? baseFlatten(array, 1) : [];
	}
	module.exports = flatten;
}));
var require__flatRest = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var flatten = require_flatten();
	var overRest = require__overRest();
	var setToString = require__setToString();
	/**
	* A specialized version of `baseRest` which flattens the rest array.
	*
	* @private
	* @param {Function} func The function to apply a rest parameter to.
	* @returns {Function} Returns the new function.
	*/
	function flatRest(func) {
		return setToString(overRest(func, void 0, flatten), func + "");
	}
	module.exports = flatRest;
}));
var require_pick = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var basePick = require__basePick();
	module.exports = require__flatRest()(function(object, paths) {
		return object == null ? {} : basePick(object, paths);
	});
}));
var require_isEqual = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsEqual = require__baseIsEqual();
	/**
	* Performs a deep comparison between two values to determine if they are
	* equivalent.
	*
	* **Note:** This method supports comparing arrays, array buffers, booleans,
	* date objects, error objects, maps, numbers, `Object` objects, regexes,
	* sets, strings, symbols, and typed arrays. `Object` objects are compared
	* by their own, not inherited, enumerable properties. Functions and DOM
	* nodes are compared by strict equality, i.e. `===`.
	*
	* @static
	* @memberOf _
	* @since 0.1.0
	* @category Lang
	* @param {*} value The value to compare.
	* @param {*} other The other value to compare.
	* @returns {boolean} Returns `true` if the values are equivalent, else `false`.
	* @example
	*
	* var object = { 'a': 1 };
	* var other = { 'a': 1 };
	*
	* _.isEqual(object, other);
	* // => true
	*
	* object === other;
	* // => false
	*/
	function isEqual(value, other) {
		return baseIsEqual(value, other);
	}
	module.exports = isEqual;
}));
var require_isUndefined = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* Checks if `value` is `undefined`.
	*
	* @static
	* @since 0.1.0
	* @memberOf _
	* @category Lang
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is `undefined`, else `false`.
	* @example
	*
	* _.isUndefined(void 0);
	* // => true
	*
	* _.isUndefined(null);
	* // => false
	*/
	function isUndefined(value) {
		return value === void 0;
	}
	module.exports = isUndefined;
}));
var require_negate = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Error message constants. */
	var FUNC_ERROR_TEXT = "Expected a function";
	/**
	* Creates a function that negates the result of the predicate `func`. The
	* `func` predicate is invoked with the `this` binding and arguments of the
	* created function.
	*
	* @static
	* @memberOf _
	* @since 3.0.0
	* @category Function
	* @param {Function} predicate The predicate to negate.
	* @returns {Function} Returns the new negated function.
	* @example
	*
	* function isEven(n) {
	*   return n % 2 == 0;
	* }
	*
	* _.filter([1, 2, 3, 4, 5, 6], _.negate(isEven));
	* // => [1, 3, 5]
	*/
	function negate(predicate) {
		if (typeof predicate != "function") throw new TypeError(FUNC_ERROR_TEXT);
		return function() {
			var args = arguments;
			switch (args.length) {
				case 0: return !predicate.call(this);
				case 1: return !predicate.call(this, args[0]);
				case 2: return !predicate.call(this, args[0], args[1]);
				case 3: return !predicate.call(this, args[0], args[1], args[2]);
			}
			return !predicate.apply(this, args);
		};
	}
	module.exports = negate;
}));
var require__getSymbolsIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayPush = require__arrayPush();
	var getPrototype = require__getPrototype();
	var getSymbols = require__getSymbols();
	var stubArray = require_stubArray();
	module.exports = !Object.getOwnPropertySymbols ? stubArray : function(object) {
		var result = [];
		while (object) {
			arrayPush(result, getSymbols(object));
			object = getPrototype(object);
		}
		return result;
	};
}));
var require__getAllKeysIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseGetAllKeys = require__baseGetAllKeys();
	var getSymbolsIn = require__getSymbolsIn();
	var keysIn = require_keysIn();
	/**
	* Creates an array of own and inherited enumerable property names and
	* symbols of `object`.
	*
	* @private
	* @param {Object} object The object to query.
	* @returns {Array} Returns the array of property names and symbols.
	*/
	function getAllKeysIn(object) {
		return baseGetAllKeys(object, keysIn, getSymbolsIn);
	}
	module.exports = getAllKeysIn;
}));
var require_pickBy = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var arrayMap = require__arrayMap();
	var baseIteratee = require__baseIteratee();
	var basePickBy = require__basePickBy();
	var getAllKeysIn = require__getAllKeysIn();
	/**
	* Creates an object composed of the `object` properties `predicate` returns
	* truthy for. The predicate is invoked with two arguments: (value, key).
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Object
	* @param {Object} object The source object.
	* @param {Function} [predicate=_.identity] The function invoked per property.
	* @returns {Object} Returns the new object.
	* @example
	*
	* var object = { 'a': 1, 'b': '2', 'c': 3 };
	*
	* _.pickBy(object, _.isNumber);
	* // => { 'a': 1, 'c': 3 }
	*/
	function pickBy(object, predicate) {
		if (object == null) return {};
		var props = arrayMap(getAllKeysIn(object), function(prop) {
			return [prop];
		});
		predicate = baseIteratee(predicate);
		return basePickBy(object, props, function(value, path) {
			return predicate(value, path[0]);
		});
	}
	module.exports = pickBy;
}));
var require_omitBy = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIteratee = require__baseIteratee();
	var negate = require_negate();
	var pickBy = require_pickBy();
	/**
	* The opposite of `_.pickBy`; this method creates an object composed of
	* the own and inherited enumerable string keyed properties of `object` that
	* `predicate` doesn't return truthy for. The predicate is invoked with two
	* arguments: (value, key).
	*
	* @static
	* @memberOf _
	* @since 4.0.0
	* @category Object
	* @param {Object} object The source object.
	* @param {Function} [predicate=_.identity] The function invoked per property.
	* @returns {Object} Returns the new object.
	* @example
	*
	* var object = { 'a': 1, 'b': '2', 'c': 3 };
	*
	* _.omitBy(object, _.isNumber);
	* // => { 'b': '2' }
	*/
	function omitBy(object, predicate) {
		return pickBy(object, negate(baseIteratee(predicate)));
	}
	module.exports = omitBy;
}));
var require_dist = /* @__PURE__ */ __commonJSMin(((exports) => {
	var slate = require_dist$2();
	function unwrapExports(x) {
		return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, "default") ? x["default"] : x;
	}
	function createCommonjsModule(fn, module) {
		return module = { exports: {} }, fn(module, module.exports), module.exports;
	}
	var _typeof_1 = createCommonjsModule(function(module) {
		function _typeof(o) {
			"@babel/helpers - typeof";
			return module.exports = _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
				return typeof o;
			} : function(o) {
				return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
			}, module.exports.__esModule = true, module.exports["default"] = module.exports, _typeof(o);
		}
		module.exports = _typeof, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	var _typeof = unwrapExports(_typeof_1);
	var objectWithoutPropertiesLoose = createCommonjsModule(function(module) {
		function _objectWithoutPropertiesLoose(r, e) {
			if (null == r) return {};
			var t = {};
			for (var n in r) if ({}.hasOwnProperty.call(r, n)) {
				if (-1 !== e.indexOf(n)) continue;
				t[n] = r[n];
			}
			return t;
		}
		module.exports = _objectWithoutPropertiesLoose, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(objectWithoutPropertiesLoose);
	var _objectWithoutProperties = unwrapExports(createCommonjsModule(function(module) {
		function _objectWithoutProperties(e, t) {
			if (null == e) return {};
			var o, r, i = objectWithoutPropertiesLoose(e, t);
			if (Object.getOwnPropertySymbols) {
				var n = Object.getOwnPropertySymbols(e);
				for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]);
			}
			return i;
		}
		module.exports = _objectWithoutProperties, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var toPrimitive_1 = createCommonjsModule(function(module) {
		var _typeof = _typeof_1["default"];
		function toPrimitive(t, r) {
			if ("object" != _typeof(t) || !t) return t;
			var e = t[Symbol.toPrimitive];
			if (void 0 !== e) {
				var i = e.call(t, r || "default");
				if ("object" != _typeof(i)) return i;
				throw new TypeError("@@toPrimitive must return a primitive value.");
			}
			return ("string" === r ? String : Number)(t);
		}
		module.exports = toPrimitive, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(toPrimitive_1);
	var toPropertyKey_1 = createCommonjsModule(function(module) {
		var _typeof = _typeof_1["default"];
		function toPropertyKey(t) {
			var i = toPrimitive_1(t, "string");
			return "symbol" == _typeof(i) ? i : i + "";
		}
		module.exports = toPropertyKey, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(toPropertyKey_1);
	var _defineProperty = unwrapExports(createCommonjsModule(function(module) {
		function _defineProperty(e, r, t) {
			return (r = toPropertyKey_1(r)) in e ? Object.defineProperty(e, r, {
				value: t,
				enumerable: true,
				configurable: true,
				writable: true
			}) : e[r] = t, e;
		}
		module.exports = _defineProperty, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var arrayWithHoles = createCommonjsModule(function(module) {
		function _arrayWithHoles(r) {
			if (Array.isArray(r)) return r;
		}
		module.exports = _arrayWithHoles, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(arrayWithHoles);
	var iterableToArrayLimit = createCommonjsModule(function(module) {
		function _iterableToArrayLimit(r, l) {
			var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
			if (null != t) {
				var e, n, i, u, a = [], f = true, o = false;
				try {
					if (i = (t = t.call(r)).next, 0 === l) {
						if (Object(t) !== t) return;
						f = !1;
					} else for (; !(f = (e = i.call(t)).done) && (a.push(e.value), a.length !== l); f = !0);
				} catch (r) {
					o = true, n = r;
				} finally {
					try {
						if (!f && null != t["return"] && (u = t["return"](), Object(u) !== u)) return;
					} finally {
						if (o) throw n;
					}
				}
				return a;
			}
		}
		module.exports = _iterableToArrayLimit, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(iterableToArrayLimit);
	var arrayLikeToArray = createCommonjsModule(function(module) {
		function _arrayLikeToArray(r, a) {
			(null == a || a > r.length) && (a = r.length);
			for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
			return n;
		}
		module.exports = _arrayLikeToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(arrayLikeToArray);
	var unsupportedIterableToArray = createCommonjsModule(function(module) {
		function _unsupportedIterableToArray(r, a) {
			if (r) {
				if ("string" == typeof r) return arrayLikeToArray(r, a);
				var t = {}.toString.call(r).slice(8, -1);
				return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? arrayLikeToArray(r, a) : void 0;
			}
		}
		module.exports = _unsupportedIterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(unsupportedIterableToArray);
	var nonIterableRest = createCommonjsModule(function(module) {
		function _nonIterableRest() {
			throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		module.exports = _nonIterableRest, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(nonIterableRest);
	var _slicedToArray = unwrapExports(createCommonjsModule(function(module) {
		function _slicedToArray(r, e) {
			return arrayWithHoles(r) || iterableToArrayLimit(r, e) || unsupportedIterableToArray(r, e) || nonIterableRest();
		}
		module.exports = _slicedToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var assertThisInitialized = createCommonjsModule(function(module) {
		function _assertThisInitialized(e) {
			if (void 0 === e) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
			return e;
		}
		module.exports = _assertThisInitialized, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(assertThisInitialized);
	var _possibleConstructorReturn = unwrapExports(createCommonjsModule(function(module) {
		var _typeof = _typeof_1["default"];
		function _possibleConstructorReturn(t, e) {
			if (e && ("object" == _typeof(e) || "function" == typeof e)) return e;
			if (void 0 !== e) throw new TypeError("Derived constructors may only return object or undefined");
			return assertThisInitialized(t);
		}
		module.exports = _possibleConstructorReturn, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var _getPrototypeOf = unwrapExports(createCommonjsModule(function(module) {
		function _getPrototypeOf(t) {
			return module.exports = _getPrototypeOf = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t) {
				return t.__proto__ || Object.getPrototypeOf(t);
			}, module.exports.__esModule = true, module.exports["default"] = module.exports, _getPrototypeOf(t);
		}
		module.exports = _getPrototypeOf, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var setPrototypeOf = createCommonjsModule(function(module) {
		function _setPrototypeOf(t, e) {
			return module.exports = _setPrototypeOf = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t, e) {
				return t.__proto__ = e, t;
			}, module.exports.__esModule = true, module.exports["default"] = module.exports, _setPrototypeOf(t, e);
		}
		module.exports = _setPrototypeOf, module.exports.__esModule = true, module.exports["default"] = module.exports;
	});
	unwrapExports(setPrototypeOf);
	var _inherits = unwrapExports(createCommonjsModule(function(module) {
		function _inherits(t, e) {
			if ("function" != typeof e && null !== e) throw new TypeError("Super expression must either be null or a function");
			t.prototype = Object.create(e && e.prototype, { constructor: {
				value: t,
				writable: true,
				configurable: true
			} }), Object.defineProperty(t, "prototype", { writable: false }), e && setPrototypeOf(t, e);
		}
		module.exports = _inherits, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var _createClass = unwrapExports(createCommonjsModule(function(module) {
		function _defineProperties(e, r) {
			for (var t = 0; t < r.length; t++) {
				var o = r[t];
				o.enumerable = o.enumerable || false, o.configurable = true, "value" in o && (o.writable = true), Object.defineProperty(e, toPropertyKey_1(o.key), o);
			}
		}
		function _createClass(e, r, t) {
			return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: false }), e;
		}
		module.exports = _createClass, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	var _classCallCheck = unwrapExports(createCommonjsModule(function(module) {
		function _classCallCheck(a, n) {
			if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function");
		}
		module.exports = _classCallCheck, module.exports.__esModule = true, module.exports["default"] = module.exports;
	}));
	function ownKeys$2(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$2(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$2(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$2(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	function _callSuper(t, o, e) {
		return o = _getPrototypeOf(o), _possibleConstructorReturn(t, _isNativeReflectConstruct() ? Reflect.construct(o, e || [], _getPrototypeOf(t).constructor) : o.apply(t, e));
	}
	function _isNativeReflectConstruct() {
		try {
			var t = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {}));
		} catch (t) {}
		return (_isNativeReflectConstruct = function _isNativeReflectConstruct() {
			return !!t;
		})();
	}
	/**
	* A weak map to hold anchor tokens.
	*/
	var ANCHORS = /* @__PURE__ */ new WeakMap();
	/**
	* A weak map to hold focus tokens.
	*/
	var FOCI = /* @__PURE__ */ new WeakMap();
	/**
	* A weak map to hold point tokens.
	*/
	var POINTS = /* @__PURE__ */ new WeakMap();
	/**
	* All tokens inherit from a single constructor for `instanceof` checking.
	*/
	var Token = /*#__PURE__*/ _createClass(function Token() {
		var props = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
		_classCallCheck(this, Token);
		_defineProperty(this, "offset", void 0);
		_defineProperty(this, "path", void 0);
		_defineProperty(this, "ref", void 0);
		var offset = props.offset, path = props.path, ref = props.ref;
		this.offset = offset;
		this.path = path;
		if (ref) {
			if (path != null) throw new Error("The ref prop of a token cannot be used with the path prop.");
			this.ref = ref;
		}
	});
	/**
	* Anchor tokens represent the selection's anchor point.
	*/
	var AnchorToken = /*#__PURE__*/ function(_Token2) {
		function AnchorToken() {
			_classCallCheck(this, AnchorToken);
			return _callSuper(this, AnchorToken, arguments);
		}
		_inherits(AnchorToken, _Token2);
		return _createClass(AnchorToken);
	}(Token);
	/**
	* Focus tokens represent the selection's focus point.
	*/
	var FocusToken = /*#__PURE__*/ function(_Token3) {
		function FocusToken() {
			_classCallCheck(this, FocusToken);
			return _callSuper(this, FocusToken, arguments);
		}
		_inherits(FocusToken, _Token3);
		return _createClass(FocusToken);
	}(Token);
	/**
	* Point tokens represent arbitrary points.
	*/
	var PointToken = /*#__PURE__*/ function(_Token4) {
		function PointToken() {
			_classCallCheck(this, PointToken);
			return _callSuper(this, PointToken, arguments);
		}
		_inherits(PointToken, _Token4);
		return _createClass(PointToken);
	}(Token);
	/**
	* Add an anchor token to the end of a text node.
	*/
	function addAnchorToken(text, token) {
		var offset = text.text.length;
		var anchors = ANCHORS.get(text);
		if (!anchors) {
			anchors = /* @__PURE__ */ new Set();
			ANCHORS.set(text, anchors);
		}
		anchors.add([offset, token]);
	}
	/**
	* Get the associated anchor tokens for a text node.
	*/
	function getAnchors(text) {
		var anchors = ANCHORS.get(text);
		if (!anchors) return [];
		return Array.from(anchors.values(), function(_ref) {
			var _ref2 = _slicedToArray(_ref, 2), offset = _ref2[0], token = _ref2[1];
			return new AnchorToken(_objectSpread$2(_objectSpread$2({}, token), {}, { offset }));
		});
	}
	/**
	* Add a focus token to the end of a text node.
	*/
	function addFocusToken(text, token) {
		var offset = text.text.length;
		var foci = FOCI.get(text);
		if (!foci) {
			foci = /* @__PURE__ */ new Set();
			FOCI.set(text, foci);
		}
		foci.add([offset, token]);
	}
	/**
	* Get the associated focus tokens for a text node.
	*/
	function getFoci(text) {
		var foci = FOCI.get(text);
		if (!foci) return [];
		return Array.from(foci.values(), function(_ref3) {
			var _ref4 = _slicedToArray(_ref3, 2), offset = _ref4[0], token = _ref4[1];
			return new FocusToken(_objectSpread$2(_objectSpread$2({}, token), {}, { offset }));
		});
	}
	/**
	* Add a point token to the end of a text node.
	*/
	function addPointToken(text, token) {
		var offset = text.text.length;
		var points = POINTS.get(text);
		if (!points) {
			points = /* @__PURE__ */ new Set();
			POINTS.set(text, points);
		}
		points.add([offset, token]);
	}
	/**
	* Get the associated point tokens for a text node.
	*/
	function getPoints(text) {
		var points = POINTS.get(text);
		if (!points) return [];
		return Array.from(points.values(), function(_ref5) {
			var _ref6 = _slicedToArray(_ref5, 2), offset = _ref6[0], token = _ref6[1];
			return new PointToken(_objectSpread$2(_objectSpread$2({}, token), {}, { offset }));
		});
	}
	function ownKeys$1(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread$1(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys$1(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys$1(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	function _createForOfIteratorHelper(r, e) {
		var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
		if (!t) {
			if (Array.isArray(r) || (t = _unsupportedIterableToArray(r)) || e) {
				t && (r = t);
				var _n = 0, F = function F() {};
				return {
					s: F,
					n: function n() {
						return _n >= r.length ? { done: true } : {
							done: false,
							value: r[_n++]
						};
					},
					e: function e(r) {
						throw r;
					},
					f: F
				};
			}
			throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
		}
		var o, a = true, u = false;
		return {
			s: function s() {
				t = t.call(r);
			},
			n: function n() {
				var r = t.next();
				return a = r.done, r;
			},
			e: function e(r) {
				u = true, o = r;
			},
			f: function f() {
				try {
					a || null == t["return"] || t["return"]();
				} finally {
					if (u) throw o;
				}
			}
		};
	}
	function _unsupportedIterableToArray(r, a) {
		if (r) {
			if ("string" == typeof r) return _arrayLikeToArray(r, a);
			var t = {}.toString.call(r).slice(8, -1);
			return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0;
		}
	}
	function _arrayLikeToArray(r, a) {
		(null == a || a > r.length) && (a = r.length);
		for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e];
		return n;
	}
	/**
	* Resolve the descedants of a node by normalizing the children that can be
	* passed into a hyperscript creator function.
	*/
	var STRINGS = /* @__PURE__ */ new WeakSet();
	function resolveDescendants(children) {
		var nodes = [];
		function addChild(child) {
			if (child == null || typeof child === "boolean") return;
			var prev = nodes[nodes.length - 1];
			if (typeof child === "string" || typeof child === "number") {
				var text = { text: child.toString() };
				STRINGS.add(text);
				child = text;
			}
			if (slate.Text.isText(child)) {
				var c = child;
				if (slate.Text.isText(prev) && STRINGS.has(prev) && STRINGS.has(c) && slate.Text.equals(prev, c, { loose: true })) prev.text += c.text;
				else nodes.push(c);
			} else if (slate.Element.isElement(child)) nodes.push(child);
			else if (child instanceof Token) {
				var n = nodes[nodes.length - 1];
				if (!slate.Text.isText(n)) {
					addChild("");
					n = nodes[nodes.length - 1];
				}
				if (child instanceof AnchorToken) addAnchorToken(n, child);
				else if (child instanceof FocusToken) addFocusToken(n, child);
				else if (child instanceof PointToken) addPointToken(n, child);
			} else throw new Error("Unexpected hyperscript child object: ".concat(child));
		}
		var _iterator = _createForOfIteratorHelper(children.flat(1e400)), _step;
		try {
			for (_iterator.s(); !(_step = _iterator.n()).done;) {
				var child = _step.value;
				addChild(child);
			}
		} catch (err) {
			_iterator.e(err);
		} finally {
			_iterator.f();
		}
		return nodes;
	}
	/**
	* Create an anchor token.
	*/
	function createAnchor(tagName, attributes, children) {
		return new AnchorToken(attributes);
	}
	/**
	* Create an anchor and a focus token.
	*/
	function createCursor(tagName, attributes, children) {
		return [new AnchorToken(attributes), new FocusToken(attributes)];
	}
	/**
	* Create an `Element` object.
	*/
	function createElement(tagName, attributes, children) {
		return _objectSpread$1(_objectSpread$1({}, attributes), {}, { children: resolveDescendants(children) });
	}
	/**
	* Create a focus token.
	*/
	function createFocus(tagName, attributes, children) {
		return new FocusToken(attributes);
	}
	/**
	* Create a fragment.
	*/
	function createFragment(tagName, attributes, children) {
		return resolveDescendants(children);
	}
	/**
	* Create a point token.
	*/
	function createPoint(tagName, attributes, children) {
		return new PointToken(attributes);
	}
	/**
	* Create a `Selection` object.
	*/
	function createSelection(tagName, attributes, children) {
		var anchor = children.find(function(c) {
			return c instanceof AnchorToken;
		});
		var focus = children.find(function(c) {
			return c instanceof FocusToken;
		});
		if (!anchor || anchor.offset == null || anchor.path == null) throw new Error("The <selection> hyperscript tag must have an <anchor> tag as a child with `path` and `offset` attributes defined.");
		if (!focus || focus.offset == null || focus.path == null) throw new Error("The <selection> hyperscript tag must have a <focus> tag as a child with `path` and `offset` attributes defined.");
		return _objectSpread$1({
			anchor: {
				offset: anchor.offset,
				path: anchor.path
			},
			focus: {
				offset: focus.offset,
				path: focus.path
			}
		}, attributes);
	}
	/**
	* Create a `Text` object.
	*/
	function createText(tagName, attributes, children) {
		var nodes = resolveDescendants(children);
		if (nodes.length > 1) throw new Error("The <text> hyperscript tag must only contain a single node's worth of children.");
		var node = _slicedToArray(nodes, 1)[0];
		if (node == null) node = { text: "" };
		if (!slate.Text.isText(node)) throw new Error("\n    The <text> hyperscript tag can only contain text content as children.");
		STRINGS["delete"](node);
		Object.assign(node, attributes);
		return node;
	}
	/**
	* Create a top-level `Editor` object.
	*/
	var createEditor = function createEditor(makeEditor) {
		return function(tagName, attributes, children) {
			var otherChildren = [];
			var selectionChild;
			var _iterator2 = _createForOfIteratorHelper(children), _step2;
			try {
				for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
					var child = _step2.value;
					if (slate.Range.isRange(child)) selectionChild = child;
					else otherChildren.push(child);
				}
			} catch (err) {
				_iterator2.e(err);
			} finally {
				_iterator2.f();
			}
			var descendants = resolveDescendants(otherChildren);
			var selection = {};
			var editor = makeEditor();
			Object.assign(editor, attributes);
			editor.children = descendants;
			var _iterator3 = _createForOfIteratorHelper(slate.Node.texts(editor)), _step3;
			try {
				for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
					var _step3$value = _slicedToArray(_step3.value, 2), node = _step3$value[0], path = _step3$value[1];
					var _iterator4 = _createForOfIteratorHelper(getAnchors(node)), _step4;
					try {
						for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) {
							var _step4$value = _step4.value, _step4$value$ref = _step4$value.ref, ref = _step4$value$ref === void 0 ? selection : _step4$value$ref, offset = _step4$value.offset;
							if (offset != null) ref.anchor = {
								path,
								offset
							};
						}
					} catch (err) {
						_iterator4.e(err);
					} finally {
						_iterator4.f();
					}
					var _iterator5 = _createForOfIteratorHelper(getFoci(node)), _step5;
					try {
						for (_iterator5.s(); !(_step5 = _iterator5.n()).done;) {
							var _step5$value = _step5.value, _step5$value$ref = _step5$value.ref, _ref = _step5$value$ref === void 0 ? selection : _step5$value$ref, _offset = _step5$value.offset;
							if (_offset != null) _ref.focus = {
								path,
								offset: _offset
							};
						}
					} catch (err) {
						_iterator5.e(err);
					} finally {
						_iterator5.f();
					}
					var _iterator6 = _createForOfIteratorHelper(getPoints(node)), _step6;
					try {
						for (_iterator6.s(); !(_step6 = _iterator6.n()).done;) {
							var _step6$value = _step6.value, _ref2 = _step6$value.ref, _offset2 = _step6$value.offset;
							if (_ref2) {
								_ref2.offset = _offset2;
								_ref2.path = path;
							}
						}
					} catch (err) {
						_iterator6.e(err);
					} finally {
						_iterator6.f();
					}
				}
			} catch (err) {
				_iterator3.e(err);
			} finally {
				_iterator3.f();
			}
			if (selection.anchor && !selection.focus) throw new Error("Slate hyperscript ranges must have both `<anchor />` and `<focus />` defined if one is defined, but you only defined `<anchor />`. For collapsed selections, use `<cursor />` instead.");
			if (!selection.anchor && selection.focus) throw new Error("Slate hyperscript ranges must have both `<anchor />` and `<focus />` defined if one is defined, but you only defined `<focus />`. For collapsed selections, use `<cursor />` instead.");
			if (selectionChild != null) editor.selection = selectionChild;
			else if (slate.Range.isRange(selection)) editor.selection = selection;
			return editor;
		};
	};
	var _excluded = ["__self", "__source"];
	function ownKeys(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys(Object(t), true).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}
	/**
	* The default creators for Slate objects.
	*/
	var DEFAULT_CREATORS = {
		anchor: createAnchor,
		cursor: createCursor,
		editor: createEditor(slate.createEditor),
		element: createElement,
		focus: createFocus,
		fragment: createFragment,
		point: createPoint,
		selection: createSelection,
		text: createText
	};
	/**
	* Create a Slate hyperscript function with `options`.
	*/
	var createHyperscript = function createHyperscript() {
		var options = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
		var _options$elements = options.elements;
		var elementCreators = normalizeElements(_options$elements === void 0 ? {} : _options$elements);
		return createFactory(_objectSpread(_objectSpread(_objectSpread({}, DEFAULT_CREATORS), elementCreators), options.creators));
	};
	/**
	* Create a Slate hyperscript function with `options`.
	*/
	var createFactory = function createFactory(creators) {
		return function jsx(tagName, attributes) {
			for (var _len = arguments.length, children = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) children[_key - 2] = arguments[_key];
			if (slate.isObject(attributes)) {
				var _attributes = attributes;
				_attributes.__self;
				_attributes.__source;
				attributes = _objectWithoutProperties(_attributes, _excluded);
			}
			if (typeof tagName === "function") return tagName(_objectSpread({ children }, attributes));
			var creator = creators[tagName];
			if (!creator) throw new Error("No hyperscript creator found for tag: <".concat(tagName, ">"));
			if (attributes == null) attributes = {};
			if (!slate.isObject(attributes)) {
				children = [attributes].concat(children);
				attributes = {};
			}
			children = children.filter(function(child) {
				return Boolean(child);
			}).flat();
			return creator(tagName, attributes, children);
		};
	};
	/**
	* Normalize a dictionary of element shorthands into creator functions.
	*/
	var normalizeElements = function normalizeElements(elements) {
		var creators = {};
		var _loop = function _loop() {
			var props = elements[tagName];
			if (_typeof(props) !== "object") throw new Error("Properties specified for a hyperscript shorthand should be an object, but for the custom element <".concat(tagName, ">  tag you passed: ").concat(props));
			creators[tagName] = function(tagName, attributes, children) {
				return createElement("element", _objectSpread(_objectSpread({}, props), attributes), children);
			};
		};
		for (var tagName in elements) _loop();
		return creators;
	};
	exports.jsx = createHyperscript();
}));
var require__arrayEach = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/**
	* A specialized version of `_.forEach` for arrays without support for
	* iteratee shorthands.
	*
	* @private
	* @param {Array} [array] The array to iterate over.
	* @param {Function} iteratee The function invoked per iteration.
	* @returns {Array} Returns `array`.
	*/
	function arrayEach(array, iteratee) {
		var index = -1, length = array == null ? 0 : array.length;
		while (++index < length) if (iteratee(array[index], index, array) === false) break;
		return array;
	}
	module.exports = arrayEach;
}));
var require__baseAssign = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var copyObject = require__copyObject();
	var keys = require_keys();
	/**
	* The base implementation of `_.assign` without support for multiple sources
	* or `customizer` functions.
	*
	* @private
	* @param {Object} object The destination object.
	* @param {Object} source The source object.
	* @returns {Object} Returns `object`.
	*/
	function baseAssign(object, source) {
		return object && copyObject(source, keys(source), object);
	}
	module.exports = baseAssign;
}));
var require__baseAssignIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var copyObject = require__copyObject();
	var keysIn = require_keysIn();
	/**
	* The base implementation of `_.assignIn` without support for multiple sources
	* or `customizer` functions.
	*
	* @private
	* @param {Object} object The destination object.
	* @param {Object} source The source object.
	* @returns {Object} Returns `object`.
	*/
	function baseAssignIn(object, source) {
		return object && copyObject(source, keysIn(source), object);
	}
	module.exports = baseAssignIn;
}));
var require__copySymbols = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var copyObject = require__copyObject();
	var getSymbols = require__getSymbols();
	/**
	* Copies own symbols of `source` to `object`.
	*
	* @private
	* @param {Object} source The object to copy symbols from.
	* @param {Object} [object={}] The object to copy symbols to.
	* @returns {Object} Returns `object`.
	*/
	function copySymbols(source, object) {
		return copyObject(source, getSymbols(source), object);
	}
	module.exports = copySymbols;
}));
var require__copySymbolsIn = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var copyObject = require__copyObject();
	var getSymbolsIn = require__getSymbolsIn();
	/**
	* Copies own and inherited symbols of `source` to `object`.
	*
	* @private
	* @param {Object} source The object to copy symbols from.
	* @param {Object} [object={}] The object to copy symbols to.
	* @returns {Object} Returns `object`.
	*/
	function copySymbolsIn(source, object) {
		return copyObject(source, getSymbolsIn(source), object);
	}
	module.exports = copySymbolsIn;
}));
var require__initCloneArray = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used to check objects for own properties. */
	var hasOwnProperty = Object.prototype.hasOwnProperty;
	/**
	* Initializes an array clone.
	*
	* @private
	* @param {Array} array The array to clone.
	* @returns {Array} Returns the initialized clone.
	*/
	function initCloneArray(array) {
		var length = array.length, result = new array.constructor(length);
		if (length && typeof array[0] == "string" && hasOwnProperty.call(array, "index")) {
			result.index = array.index;
			result.input = array.input;
		}
		return result;
	}
	module.exports = initCloneArray;
}));
var require__cloneDataView = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var cloneArrayBuffer = require__cloneArrayBuffer();
	/**
	* Creates a clone of `dataView`.
	*
	* @private
	* @param {Object} dataView The data view to clone.
	* @param {boolean} [isDeep] Specify a deep clone.
	* @returns {Object} Returns the cloned data view.
	*/
	function cloneDataView(dataView, isDeep) {
		var buffer = isDeep ? cloneArrayBuffer(dataView.buffer) : dataView.buffer;
		return new dataView.constructor(buffer, dataView.byteOffset, dataView.byteLength);
	}
	module.exports = cloneDataView;
}));
var require__cloneRegExp = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	/** Used to match `RegExp` flags from their coerced string values. */
	var reFlags = /\w*$/;
	/**
	* Creates a clone of `regexp`.
	*
	* @private
	* @param {Object} regexp The regexp to clone.
	* @returns {Object} Returns the cloned regexp.
	*/
	function cloneRegExp(regexp) {
		var result = new regexp.constructor(regexp.source, reFlags.exec(regexp));
		result.lastIndex = regexp.lastIndex;
		return result;
	}
	module.exports = cloneRegExp;
}));
var require__cloneSymbol = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Symbol = require__Symbol();
	/** Used to convert symbols to primitives and strings. */
	var symbolProto = Symbol ? Symbol.prototype : void 0;
	var symbolValueOf = symbolProto ? symbolProto.valueOf : void 0;
	/**
	* Creates a clone of the `symbol` object.
	*
	* @private
	* @param {Object} symbol The symbol object to clone.
	* @returns {Object} Returns the cloned symbol object.
	*/
	function cloneSymbol(symbol) {
		return symbolValueOf ? Object(symbolValueOf.call(symbol)) : {};
	}
	module.exports = cloneSymbol;
}));
var require__initCloneByTag = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var cloneArrayBuffer = require__cloneArrayBuffer();
	var cloneDataView = require__cloneDataView();
	var cloneRegExp = require__cloneRegExp();
	var cloneSymbol = require__cloneSymbol();
	var cloneTypedArray = require__cloneTypedArray();
	/** `Object#toString` result references. */
	var boolTag = "[object Boolean]";
	var dateTag = "[object Date]";
	var mapTag = "[object Map]";
	var numberTag = "[object Number]";
	var regexpTag = "[object RegExp]";
	var setTag = "[object Set]";
	var stringTag = "[object String]";
	var symbolTag = "[object Symbol]";
	var arrayBufferTag = "[object ArrayBuffer]";
	var dataViewTag = "[object DataView]";
	var float32Tag = "[object Float32Array]";
	var float64Tag = "[object Float64Array]";
	var int8Tag = "[object Int8Array]";
	var int16Tag = "[object Int16Array]";
	var int32Tag = "[object Int32Array]";
	var uint8Tag = "[object Uint8Array]";
	var uint8ClampedTag = "[object Uint8ClampedArray]";
	var uint16Tag = "[object Uint16Array]";
	var uint32Tag = "[object Uint32Array]";
	/**
	* Initializes an object clone based on its `toStringTag`.
	*
	* **Note:** This function only supports cloning values with tags of
	* `Boolean`, `Date`, `Error`, `Map`, `Number`, `RegExp`, `Set`, or `String`.
	*
	* @private
	* @param {Object} object The object to clone.
	* @param {string} tag The `toStringTag` of the object to clone.
	* @param {boolean} [isDeep] Specify a deep clone.
	* @returns {Object} Returns the initialized clone.
	*/
	function initCloneByTag(object, tag, isDeep) {
		var Ctor = object.constructor;
		switch (tag) {
			case arrayBufferTag: return cloneArrayBuffer(object);
			case boolTag:
			case dateTag: return new Ctor(+object);
			case dataViewTag: return cloneDataView(object, isDeep);
			case float32Tag:
			case float64Tag:
			case int8Tag:
			case int16Tag:
			case int32Tag:
			case uint8Tag:
			case uint8ClampedTag:
			case uint16Tag:
			case uint32Tag: return cloneTypedArray(object, isDeep);
			case mapTag: return new Ctor();
			case numberTag:
			case stringTag: return new Ctor(object);
			case regexpTag: return cloneRegExp(object);
			case setTag: return new Ctor();
			case symbolTag: return cloneSymbol(object);
		}
	}
	module.exports = initCloneByTag;
}));
var require__baseIsMap = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var getTag = require__getTag();
	var isObjectLike = require_isObjectLike();
	/** `Object#toString` result references. */
	var mapTag = "[object Map]";
	/**
	* The base implementation of `_.isMap` without Node.js optimizations.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a map, else `false`.
	*/
	function baseIsMap(value) {
		return isObjectLike(value) && getTag(value) == mapTag;
	}
	module.exports = baseIsMap;
}));
var require_isMap = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsMap = require__baseIsMap();
	var baseUnary = require__baseUnary();
	var nodeUtil = require__nodeUtil();
	var nodeIsMap = nodeUtil && nodeUtil.isMap;
	module.exports = nodeIsMap ? baseUnary(nodeIsMap) : baseIsMap;
}));
var require__baseIsSet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var getTag = require__getTag();
	var isObjectLike = require_isObjectLike();
	/** `Object#toString` result references. */
	var setTag = "[object Set]";
	/**
	* The base implementation of `_.isSet` without Node.js optimizations.
	*
	* @private
	* @param {*} value The value to check.
	* @returns {boolean} Returns `true` if `value` is a set, else `false`.
	*/
	function baseIsSet(value) {
		return isObjectLike(value) && getTag(value) == setTag;
	}
	module.exports = baseIsSet;
}));
var require_isSet = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseIsSet = require__baseIsSet();
	var baseUnary = require__baseUnary();
	var nodeUtil = require__nodeUtil();
	var nodeIsSet = nodeUtil && nodeUtil.isSet;
	module.exports = nodeIsSet ? baseUnary(nodeIsSet) : baseIsSet;
}));
var require__baseClone = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var Stack = require__Stack();
	var arrayEach = require__arrayEach();
	var assignValue = require__assignValue();
	var baseAssign = require__baseAssign();
	var baseAssignIn = require__baseAssignIn();
	var cloneBuffer = require__cloneBuffer();
	var copyArray = require__copyArray();
	var copySymbols = require__copySymbols();
	var copySymbolsIn = require__copySymbolsIn();
	var getAllKeys = require__getAllKeys();
	var getAllKeysIn = require__getAllKeysIn();
	var getTag = require__getTag();
	var initCloneArray = require__initCloneArray();
	var initCloneByTag = require__initCloneByTag();
	var initCloneObject = require__initCloneObject();
	var isArray = require_isArray();
	var isBuffer = require_isBuffer();
	var isMap = require_isMap();
	var isObject = require_isObject();
	var isSet = require_isSet();
	var keys = require_keys();
	var keysIn = require_keysIn();
	/** Used to compose bitmasks for cloning. */
	var CLONE_DEEP_FLAG = 1;
	var CLONE_FLAT_FLAG = 2;
	var CLONE_SYMBOLS_FLAG = 4;
	/** `Object#toString` result references. */
	var argsTag = "[object Arguments]";
	var arrayTag = "[object Array]";
	var boolTag = "[object Boolean]";
	var dateTag = "[object Date]";
	var errorTag = "[object Error]";
	var funcTag = "[object Function]";
	var genTag = "[object GeneratorFunction]";
	var mapTag = "[object Map]";
	var numberTag = "[object Number]";
	var objectTag = "[object Object]";
	var regexpTag = "[object RegExp]";
	var setTag = "[object Set]";
	var stringTag = "[object String]";
	var symbolTag = "[object Symbol]";
	var weakMapTag = "[object WeakMap]";
	var arrayBufferTag = "[object ArrayBuffer]";
	var dataViewTag = "[object DataView]";
	var float32Tag = "[object Float32Array]";
	var float64Tag = "[object Float64Array]";
	var int8Tag = "[object Int8Array]";
	var int16Tag = "[object Int16Array]";
	var int32Tag = "[object Int32Array]";
	var uint8Tag = "[object Uint8Array]";
	var uint8ClampedTag = "[object Uint8ClampedArray]";
	var uint16Tag = "[object Uint16Array]";
	var uint32Tag = "[object Uint32Array]";
	/** Used to identify `toStringTag` values supported by `_.clone`. */
	var cloneableTags = {};
	cloneableTags[argsTag] = cloneableTags[arrayTag] = cloneableTags[arrayBufferTag] = cloneableTags[dataViewTag] = cloneableTags[boolTag] = cloneableTags[dateTag] = cloneableTags[float32Tag] = cloneableTags[float64Tag] = cloneableTags[int8Tag] = cloneableTags[int16Tag] = cloneableTags[int32Tag] = cloneableTags[mapTag] = cloneableTags[numberTag] = cloneableTags[objectTag] = cloneableTags[regexpTag] = cloneableTags[setTag] = cloneableTags[stringTag] = cloneableTags[symbolTag] = cloneableTags[uint8Tag] = cloneableTags[uint8ClampedTag] = cloneableTags[uint16Tag] = cloneableTags[uint32Tag] = true;
	cloneableTags[errorTag] = cloneableTags[funcTag] = cloneableTags[weakMapTag] = false;
	/**
	* The base implementation of `_.clone` and `_.cloneDeep` which tracks
	* traversed objects.
	*
	* @private
	* @param {*} value The value to clone.
	* @param {boolean} bitmask The bitmask flags.
	*  1 - Deep clone
	*  2 - Flatten inherited properties
	*  4 - Clone symbols
	* @param {Function} [customizer] The function to customize cloning.
	* @param {string} [key] The key of `value`.
	* @param {Object} [object] The parent object of `value`.
	* @param {Object} [stack] Tracks traversed objects and their clone counterparts.
	* @returns {*} Returns the cloned value.
	*/
	function baseClone(value, bitmask, customizer, key, object, stack) {
		var result, isDeep = bitmask & CLONE_DEEP_FLAG, isFlat = bitmask & CLONE_FLAT_FLAG, isFull = bitmask & CLONE_SYMBOLS_FLAG;
		if (customizer) result = object ? customizer(value, key, object, stack) : customizer(value);
		if (result !== void 0) return result;
		if (!isObject(value)) return value;
		var isArr = isArray(value);
		if (isArr) {
			result = initCloneArray(value);
			if (!isDeep) return copyArray(value, result);
		} else {
			var tag = getTag(value), isFunc = tag == funcTag || tag == genTag;
			if (isBuffer(value)) return cloneBuffer(value, isDeep);
			if (tag == objectTag || tag == argsTag || isFunc && !object) {
				result = isFlat || isFunc ? {} : initCloneObject(value);
				if (!isDeep) return isFlat ? copySymbolsIn(value, baseAssignIn(result, value)) : copySymbols(value, baseAssign(result, value));
			} else {
				if (!cloneableTags[tag]) return object ? value : {};
				result = initCloneByTag(value, tag, isDeep);
			}
		}
		stack || (stack = new Stack());
		var stacked = stack.get(value);
		if (stacked) return stacked;
		stack.set(value, result);
		if (isSet(value)) value.forEach(function(subValue) {
			result.add(baseClone(subValue, bitmask, customizer, subValue, value, stack));
		});
		else if (isMap(value)) value.forEach(function(subValue, key) {
			result.set(key, baseClone(subValue, bitmask, customizer, key, value, stack));
		});
		var props = isArr ? void 0 : (isFull ? isFlat ? getAllKeysIn : getAllKeys : isFlat ? keysIn : keys)(value);
		arrayEach(props || value, function(subValue, key) {
			if (props) {
				key = subValue;
				subValue = value[key];
			}
			assignValue(result, key, baseClone(subValue, bitmask, customizer, key, value, stack));
		});
		return result;
	}
	module.exports = baseClone;
}));
var require_cloneDeep = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseClone = require__baseClone();
	/** Used to compose bitmasks for cloning. */
	var CLONE_DEEP_FLAG = 1;
	var CLONE_SYMBOLS_FLAG = 4;
	/**
	* This method is like `_.clone` except that it recursively clones `value`.
	*
	* @static
	* @memberOf _
	* @since 1.0.0
	* @category Lang
	* @param {*} value The value to recursively clone.
	* @returns {*} Returns the deep cloned value.
	* @see _.clone
	* @example
	*
	* var objects = [{ 'a': 1 }, { 'b': 2 }];
	*
	* var deep = _.cloneDeep(objects);
	* console.log(deep[0] === objects[0]);
	* // => false
	*/
	function cloneDeep(value) {
		return baseClone(value, CLONE_DEEP_FLAG | CLONE_SYMBOLS_FLAG);
	}
	module.exports = cloneDeep;
}));
var import_mergeWith = /* @__PURE__ */ __toESM(require_mergeWith(), 1);
require_kebabCase();
require_pick();
var import_isEqual = /* @__PURE__ */ __toESM(require_isEqual(), 1);
var import_isUndefined = /* @__PURE__ */ __toESM(require_isUndefined(), 1);
var import_omitBy = /* @__PURE__ */ __toESM(require_omitBy(), 1);
var import_dist = require_dist();
var import_cloneDeep = /* @__PURE__ */ __toESM(require_cloneDeep(), 1);
function isFunction(value) {
	return typeof value === "function";
}
function mergePlugins(basePlugin, ...sourcePlugins) {
	return (0, import_mergeWith.default)({}, basePlugin, ...sourcePlugins, (objValue, srcValue, key) => {
		if (Array.isArray(srcValue)) return srcValue;
		if (key === "options") return {
			...objValue,
			...srcValue
		};
	});
}
/**
* Creates a new Plate plugin with the given configuration.
*
* @remarks
*   - The plugin's key is required and specified by the K generic.
*   - The `__extensions` array stores functions to be applied when `resolvePlugin`
*       is called with an editor.
*   - The `extend` method adds new extensions to be applied later.
*   - The `extendPlugin` method extends an existing plugin (including nested
*       plugins) or adds a new one if not found.
*
* @example
*   const myPlugin = createSlatePlugin<
*     'myPlugin',
*     MyOptions,
*     MyApi,
*     MyTransforms
*   >({
*     key: 'myPlugin',
*     options: { someOption: true },
*     transforms: { someTransform: () => {} },
*   });
*
*   const extendedPlugin = myPlugin.extend({
*     options: { anotherOption: false },
*   });
*
*   const pluginWithNestedExtension = extendedPlugin.extendPlugin(
*     nestedPlugin,
*     { options: { nestedOption: true } }
*   );
*
* @template K - The literal type of the plugin key.
* @template O - The type of the plugin options.
* @template A - The type of the plugin utilities.
* @template T - The type of the plugin transforms.
* @template S - The type of the plugin storage.
* @param {Partial<SlatePlugin<K, O, A, T, S>>} config - The configuration
*   object for the plugin.
* @returns {SlatePlugin<K, O, A, T, S>} A new Plate plugin instance with the
*   following properties and methods:
*
*   - All properties from the input config, merged with default values.
*   - `configure`: A method to create a new plugin instance with updated options.
*   - `extend`: A method to create a new plugin instance with additional
*       configuration.
*   - `extendPlugin`: A method to extend an existing plugin (including nested
*       plugins) or add a new one if not found.
*/
function createSlatePlugin(config = {}) {
	let baseConfig;
	let initialExtension;
	if (isFunction(config)) {
		baseConfig = { key: "" };
		initialExtension = (editor) => config(editor);
	} else baseConfig = config;
	const key = baseConfig.key ?? "";
	const plugin = mergePlugins({
		key,
		__apiExtensions: [],
		__configuration: null,
		__extensions: initialExtension ? [initialExtension] : [],
		__selectorExtensions: [],
		api: {},
		dependencies: [],
		editor: {},
		handlers: {},
		inject: {},
		node: { type: key },
		options: {},
		override: {},
		parser: {},
		parsers: {},
		plugins: [],
		priority: 100,
		render: {},
		rules: {},
		shortcuts: {},
		inputRules: [],
		transforms: {}
	}, config);
	if (plugin.node.isLeaf && !isDefined(plugin.node.isDecoration)) plugin.node.isDecoration = true;
	plugin.configure = (config$1) => {
		const newPlugin = { ...plugin };
		newPlugin.__configuration = (ctx) => isFunction(config$1) ? config$1(ctx) : config$1;
		return createSlatePlugin(newPlugin);
	};
	plugin.configurePlugin = (p, config$1) => {
		const newPlugin = { ...plugin };
		const configureNestedPlugin = (plugins) => {
			let found = false;
			const updatedPlugins = plugins.map((nestedPlugin) => {
				if (nestedPlugin.key === p.key) {
					found = true;
					return createSlatePlugin({
						...nestedPlugin,
						__configuration: (ctx) => isFunction(config$1) ? config$1(ctx) : config$1
					});
				}
				if (nestedPlugin.plugins && nestedPlugin.plugins.length > 0) {
					const result = configureNestedPlugin(nestedPlugin.plugins);
					if (result.found) {
						found = true;
						return {
							...nestedPlugin,
							plugins: result.plugins
						};
					}
				}
				return nestedPlugin;
			});
			return {
				found,
				plugins: updatedPlugins
			};
		};
		newPlugin.plugins = configureNestedPlugin(newPlugin.plugins).plugins;
		return createSlatePlugin(newPlugin);
	};
	plugin.extendEditorApi = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isPluginSpecific: false
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.extendSelectors = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__selectorExtensions = [...newPlugin.__selectorExtensions, extension];
		return createSlatePlugin(newPlugin);
	};
	plugin.extendApi = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isPluginSpecific: true
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.extendEditorTransforms = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isPluginSpecific: false,
			isTransform: true
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.extendTransforms = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isPluginSpecific: true,
			isTransform: true
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.overrideEditor = (extension) => {
		const newPlugin = { ...plugin };
		newPlugin.__apiExtensions = [...newPlugin.__apiExtensions, {
			extension,
			isOverride: true,
			isPluginSpecific: false,
			isTransform: true
		}];
		return createSlatePlugin(newPlugin);
	};
	plugin.extend = (extendConfig) => {
		let newPlugin = { ...plugin };
		if (isFunction(extendConfig)) newPlugin.__extensions = [...newPlugin.__extensions, extendConfig];
		else newPlugin = mergePlugins(newPlugin, extendConfig);
		return createSlatePlugin(newPlugin);
	};
	plugin.clone = () => mergePlugins(plugin);
	plugin.extendPlugin = (p, extendConfig) => {
		const newPlugin = { ...plugin };
		const extendNestedPlugin = (plugins) => {
			let found = false;
			const updatedPlugins = plugins.map((nestedPlugin) => {
				if (nestedPlugin.key === p.key) {
					found = true;
					return createSlatePlugin({
						...nestedPlugin,
						__extensions: [...nestedPlugin.__extensions, (ctx) => isFunction(extendConfig) ? extendConfig(ctx) : extendConfig]
					});
				}
				if (nestedPlugin.plugins && nestedPlugin.plugins.length > 0) {
					const result$1 = extendNestedPlugin(nestedPlugin.plugins);
					if (result$1.found) {
						found = true;
						return {
							...nestedPlugin,
							plugins: result$1.plugins
						};
					}
				}
				return nestedPlugin;
			});
			return {
				found,
				plugins: updatedPlugins
			};
		};
		const result = extendNestedPlugin(newPlugin.plugins);
		newPlugin.plugins = result.plugins;
		if (!result.found) newPlugin.plugins.push(createSlatePlugin({
			key: p.key,
			__extensions: [(ctx) => isFunction(extendConfig) ? extendConfig(ctx) : extendConfig]
		}));
		return createSlatePlugin(newPlugin);
	};
	plugin.withComponent = (component) => plugin.extend({
		node: { component },
		render: { node: component }
	});
	return plugin;
}
/**
* Explicitly typed version of `createSlatePlugin`.
*
* @remarks
*   While `createSlatePlugin` uses type inference, this function requires an
*   explicit type parameter. Use this when you need precise control over the
*   plugin's type structure or when type inference doesn't provide the desired
*   result.
*/
function createTSlatePlugin(config = {}) {
	return createSlatePlugin(config);
}
function getEditorPlugin(editor, p) {
	const plugin = editor.getPlugin(p);
	return {
		api: editor.api,
		editor,
		plugin,
		setOption: ((keyOrOptions, value) => editor.setOption(plugin, keyOrOptions, value)),
		setOptions: ((options) => editor.setOptions(plugin, options)),
		tf: editor.transforms,
		type: plugin.node.type,
		getOption: (key, ...args) => editor.getOption(plugin, key, ...args),
		getOptions: () => editor.getOptions(plugin)
	};
}
const normalizeConfiguredInputRules = (config) => {
	if (config === void 0) return [];
	if (Array.isArray(config)) return [...config];
	throw new Error("inputRules config must be an array of explicit rule instances.");
};
/**
* Resolves and finalizes a plugin configuration for use in a Plate editor.
*
* This function processes a given plugin configuration, applying any extensions
* and resolving nested plugins. It prepares the plugin for integration into the
* Plate editor system by:
*
* 1. Cloning the plugin to avoid mutating the original
* 2. Applying all stored extensions to the plugin
* 3. Clearing the extensions array after application
*
* @example
*   const plugin = createSlatePlugin({ key: 'myPlugin', ...otherOptions }).extend(...);
*   const resolvedPlugin = resolvePlugin(editor, plugin);
*/
const resolvePlugin = (editor, _plugin) => {
	let plugin = mergePlugins({}, _plugin);
	plugin.__resolved = true;
	if (plugin.__configuration) {
		const { inputRules: configInputRules, ...configResult } = plugin.__configuration(getEditorPlugin(editor, plugin));
		if (configInputRules !== void 0) {
			const normalizedInputRules = normalizeConfiguredInputRules(configInputRules);
			plugin.__configuredInputRules = [...normalizeConfiguredInputRules(plugin.__configuredInputRules), ...normalizedInputRules];
		}
		plugin = mergePlugins(plugin, configResult);
		plugin.__configuration = void 0;
	}
	if (plugin.__extensions && plugin.__extensions.length > 0) {
		for (const extension of plugin.__extensions) plugin = mergePlugins(plugin, extension(getEditorPlugin(editor, plugin)));
		plugin.__extensions = [];
	}
	const targetPluginToInject = plugin.inject?.targetPluginToInject;
	const targetPlugins = plugin.inject?.targetPlugins;
	if (targetPluginToInject && targetPlugins && targetPlugins.length > 0) {
		plugin.inject = plugin.inject || {};
		plugin.inject.plugins = (0, import_merge.default)({}, plugin.inject.plugins, Object.fromEntries(targetPlugins.map((targetPlugin) => {
			return [targetPlugin, targetPluginToInject({
				...getEditorPlugin(editor, plugin),
				targetPlugin
			})];
		})));
	}
	if (plugin.node?.component) plugin.render.node = plugin.node.component;
	if (plugin.render?.node) plugin.node.component = plugin.render.node;
	validatePlugin(editor, plugin);
	return plugin;
};
const validatePlugin = (editor, plugin) => {
	if (!plugin.__extensions) editor.api.debug.error(`Invalid plugin '${plugin.key}', you should use createSlatePlugin.`, "USE_CREATE_PLUGIN");
	if (plugin.node.isElement && plugin.node.isLeaf) editor.api.debug.error(`Plugin ${plugin.key} cannot be both an element and a leaf.`, "PLUGIN_NODE_TYPE");
};
/** Get editor plugin by key or plugin object. */
function getSlatePlugin(editor, p) {
	let plugin = p;
	const editorPlugin = editor.plugins[p.key];
	if (!editorPlugin) {
		if (!plugin.node) plugin = createSlatePlugin(plugin);
		return plugin.__resolved ? plugin : resolvePlugin(editor, plugin);
	}
	return editorPlugin;
}
/** Get editor plugin type by key or plugin object. */
function getPluginType(editor, key) {
	const p = editor.plugins[key];
	if (!p) return key ?? "";
	return p.node.type ?? p.key ?? "";
}
/** Get editor plugin types by key. */
const getPluginTypes = (editor, keys) => keys.map((key) => editor.getType(key));
const getPluginKey = (editor, type) => editor.meta.pluginCache.node.types[type];
const getPluginKeys = (editor, types) => types.map((type) => {
	return getPluginKey(editor, type) ?? type;
}).filter(Boolean);
const getPluginByType = (editor, type) => {
	const key = getPluginKey(editor, type);
	if (!key) return null;
	return editor.getPlugin({ key });
};
function defineInputRule(rule) {
	return rule;
}
const noWhiteSpaceRegex = /\S+/;
const isPreviousCharacterEmpty = (editor, at) => {
	const range = editor.api.range("before", at);
	if (!range) return true;
	const text = editor.api.string(range);
	return text ? !noWhiteSpaceRegex.exec(text) : true;
};
const getMarkMatch = (editor, { end = "", start }) => {
	const { selection } = editor;
	if (!selection) return;
	let beforeEndMatchPoint = selection.anchor;
	if (end) {
		beforeEndMatchPoint = editor.api.before(selection, { matchString: end });
		if (!beforeEndMatchPoint) return;
	}
	const afterStartMatchPoint = editor.api.before(beforeEndMatchPoint, {
		afterMatch: true,
		matchString: start,
		skipInvalid: true
	});
	if (!afterStartMatchPoint) return;
	const beforeStartMatchPoint = editor.api.before(beforeEndMatchPoint, {
		matchString: start,
		skipInvalid: true
	});
	if (!beforeStartMatchPoint) return;
	if (!isPreviousCharacterEmpty(editor, beforeStartMatchPoint)) return;
	return {
		afterStartMatchPoint,
		beforeEndMatchPoint,
		beforeStartMatchPoint
	};
};
const createMarkInputRule = (config) => defineInputRule({
	enabled: config.enabled,
	priority: config.priority,
	target: "insertText",
	trigger: config.trigger,
	resolve: ({ editor, text }) => {
		if (text !== config.trigger || !editor.selection || !editor.api.isCollapsed()) return;
		const match = getMarkMatch(editor, {
			end: config.end,
			start: config.start
		});
		if (!match) return;
		const range = {
			anchor: match.afterStartMatchPoint,
			focus: match.beforeEndMatchPoint
		};
		const matchText = editor.api.string(range);
		if (config.trim !== "allow" && matchText.trim() !== matchText) return;
		return {
			...match,
			end: config.end
		};
	},
	apply: ({ editor, pluginKey }, match) => {
		const marks = config.marks ? [...config.marks] : [config.mark ?? pluginKey];
		if (match.beforeEndMatchPoint !== editor.selection?.anchor) editor.tf.delete({ at: {
			anchor: match.beforeEndMatchPoint,
			focus: editor.selection.anchor
		} });
		editor.tf.select({
			anchor: match.afterStartMatchPoint,
			focus: match.beforeEndMatchPoint
		});
		marks.forEach((mark) => {
			editor.tf.addMark(editor.getType(mark), true);
		});
		editor.tf.collapse({ edge: "end" });
		editor.tf.removeMarks(marks.map((mark) => editor.getType(mark)), { shouldChange: false });
		editor.tf.delete({ at: {
			anchor: match.beforeStartMatchPoint,
			focus: match.afterStartMatchPoint
		} });
		return true;
	}
});
const matchBlockStart = (context, config) => {
	if (!context.isCollapsed) return;
	const pattern = typeof config.match === "function" ? config.match(context) : config.match;
	if (!pattern) return;
	const range = context.getBlockStartRange();
	const blockText = context.getBlockStartText();
	if (!range || blockText === void 0) return;
	const baseMatch = {
		range,
		text: blockText
	};
	if (typeof pattern === "string") {
		if (blockText !== pattern) return;
		if (config.resolveMatch) {
			const resolved = config.resolveMatch({
				match: pattern,
				range,
				text: blockText
			});
			if (resolved === void 0) return;
			return {
				...baseMatch,
				...resolved
			};
		}
		return baseMatch;
	}
	const regexMatch = blockText.match(pattern);
	if (!regexMatch) return;
	if (config.resolveMatch) {
		const resolved = config.resolveMatch({
			match: regexMatch,
			range,
			text: blockText
		});
		if (resolved === void 0) return;
		return {
			...baseMatch,
			...resolved
		};
	}
	return baseMatch;
};
const createBlockStartInputRule = (config) => defineInputRule({
	enabled: config.enabled,
	priority: config.priority,
	target: "insertText",
	trigger: config.trigger,
	resolve: (context) => matchBlockStart(context, config),
	apply: (context, match) => {
		if (config.apply) return config.apply(context, match);
		const { editor, pluginKey } = context;
		const defaultMatch = match;
		if (config.removeMatchedText !== false) editor.tf.delete({ at: defaultMatch.range });
		const node = editor.getType(config.node ?? pluginKey);
		if (config.mode === "wrap") {
			editor.tf.toggleBlock(node, { wrap: true });
			return true;
		}
		if (config.mode === "toggle") {
			editor.tf.toggleBlock(node);
			return true;
		}
		editor.tf.setNodes({ type: node }, { match: (entryNode) => editor.api.isBlock(entryNode) });
		return true;
	}
});
const matchBlockFence = (context, config) => {
	const { editor } = context;
	const { selection } = editor;
	if (!context.isCollapsed || !selection) return;
	const blockEntry = context.getBlockEntry();
	if (!blockEntry) return;
	const [blockNode, path] = blockEntry;
	const endPoint = editor.api.end(path);
	if (config.block && blockNode.type !== editor.getType(config.block)) return;
	if (!endPoint || !editor.api.isEnd(selection.focus, path)) return;
	const range = context.getBlockStartRange();
	const blockText = context.getBlockStartText();
	if (!range || blockText === void 0 || blockText !== config.fence) return;
	return config.resolveMatch ? config.resolveMatch({
		fence: config.fence,
		path,
		range,
		text: blockText
	}) : {
		path,
		range,
		text: blockText
	};
};
function createBlockFenceInputRule(config) {
	if (config.on === "break") return defineInputRule({
		priority: config.priority,
		target: "insertBreak",
		enabled: config.enabled,
		resolve: (context) => matchBlockFence(context, {
			block: config.block,
			fence: config.fence,
			resolveMatch: config.resolveMatch
		}),
		apply: config.apply
	});
	const trigger = config.fence.at(-1);
	if (!trigger) throw new Error("createBlockFenceInputRule requires a non-empty fence.");
	return defineInputRule({
		priority: config.priority,
		target: "insertText",
		enabled: config.enabled,
		trigger,
		resolve: (context) => {
			if (context.text !== trigger) return;
			return matchBlockFence(context, {
				block: config.block,
				fence: config.fence.slice(0, -trigger.length),
				resolveMatch: config.resolveMatch
			});
		},
		apply: config.apply
	});
}
const getTextSubstitutionMatchRange = ({ match, trigger }) => {
	const triggers = trigger ? Array.isArray(trigger) ? [...trigger] : [trigger] : [match.slice(-1)];
	return {
		end: trigger ? match : match.slice(0, -1),
		start: match,
		triggers
	};
};
const getTextSubstitutionMatchPoints = (editor, { end, start }) => {
	const { selection } = editor;
	if (!selection) return;
	let beforeEndMatchPoint = selection.anchor;
	if (end) {
		beforeEndMatchPoint = editor.api.before(selection, { matchString: end });
		if (!beforeEndMatchPoint) return;
	}
	let afterStartMatchPoint;
	let beforeStartMatchPoint;
	if (start) {
		afterStartMatchPoint = editor.api.before(beforeEndMatchPoint, {
			afterMatch: true,
			matchString: start,
			skipInvalid: true
		});
		if (!afterStartMatchPoint) return;
		beforeStartMatchPoint = editor.api.before(beforeEndMatchPoint, {
			matchString: start,
			skipInvalid: true
		});
		if (!beforeStartMatchPoint) return;
		if (!isPreviousCharacterEmpty(editor, beforeStartMatchPoint)) return;
	}
	return {
		afterStartMatchPoint,
		beforeEndMatchPoint,
		beforeStartMatchPoint
	};
};
const compilePatternsByTrigger = (patterns) => {
	const byTrigger = /* @__PURE__ */ new Map();
	for (const pattern of patterns) {
		const matches = Array.isArray(pattern.match) ? pattern.match : [pattern.match];
		const isPaired = Array.isArray(pattern.format);
		for (const match of matches) {
			const { end, start, triggers } = getTextSubstitutionMatchRange({
				match,
				trigger: pattern.trigger
			});
			const compiled = {
				end: isPaired ? "" : end,
				pattern,
				start: isPaired ? start : ""
			};
			for (const trigger of triggers) {
				let list = byTrigger.get(trigger);
				if (!list) {
					list = [];
					byTrigger.set(trigger, list);
				}
				list.push(compiled);
			}
		}
	}
	return byTrigger;
};
const resolveTextSubstitution = ({ candidates, editor }) => {
	for (const { end, pattern, start } of candidates) {
		const points = getTextSubstitutionMatchPoints(editor, {
			end,
			start
		});
		if (!points) continue;
		return {
			end,
			pattern,
			points
		};
	}
};
const applyTextSubstitution = (editor, match) => {
	const selection = editor.selection;
	if (!selection || !match) return false;
	if (match.end) editor.tf.delete({ at: {
		anchor: match.points.beforeEndMatchPoint,
		focus: selection.anchor
	} });
	const formatEnd = Array.isArray(match.pattern.format) ? match.pattern.format[1] : match.pattern.format;
	editor.tf.insertText(formatEnd);
	if (match.points.beforeStartMatchPoint && match.points.afterStartMatchPoint) {
		const formatStart = Array.isArray(match.pattern.format) ? match.pattern.format[0] : match.pattern.format;
		editor.tf.delete({ at: {
			anchor: match.points.beforeStartMatchPoint,
			focus: match.points.afterStartMatchPoint
		} });
		editor.tf.insertText(formatStart, { at: match.points.beforeStartMatchPoint });
	}
	return true;
};
const createTextSubstitutionInputRule = ({ enabled, patterns, priority }) => {
	const patternsByTrigger = compilePatternsByTrigger(patterns);
	return defineInputRule({
		enabled,
		priority,
		target: "insertText",
		trigger: Array.from(patternsByTrigger.keys()),
		resolve: ({ editor, text }) => {
			if (!editor.selection || !editor.api.isCollapsed()) return;
			const candidates = patternsByTrigger.get(text);
			if (!candidates) return;
			return resolveTextSubstitution({
				candidates,
				editor
			});
		},
		apply: ({ editor }, match) => applyTextSubstitution(editor, match)
	});
};
const createInputRuleBuilder = () => ({
	blockFence: (config) => createBlockFenceInputRule(config),
	blockStart: (config) => createBlockStartInputRule(config),
	insertBreak: (rule) => defineInputRule(rule),
	insertData: (rule) => defineInputRule(rule),
	insertText: (rule) => defineInputRule(rule),
	mark: (config) => createMarkInputRule(config)
});
const resolvePlugins = (editor, plugins = [], createStore = createVanillaStore) => {
	editor.plugins = {};
	editor.meta.pluginList = [];
	editor.meta.inputRules = {
		insertBreak: [],
		insertData: [],
		insertText: {
			all: [],
			byTrigger: {}
		},
		plugins: {}
	};
	editor.meta.shortcuts = {};
	editor.meta.components = {};
	editor.meta.pluginCache = {
		decorate: [],
		handlers: {
			onChange: [],
			onNodeChange: [],
			onTextChange: []
		},
		inject: { nodeProps: [] },
		node: {
			isContainer: [],
			isLeaf: [],
			isMetadataProp: [],
			isText: [],
			leafProps: [],
			textProps: [],
			types: {}
		},
		transformInitialValue: [],
		render: {
			aboveEditable: [],
			aboveNodes: [],
			aboveSlate: [],
			afterContainer: [],
			afterEditable: [],
			beforeContainer: [],
			beforeEditable: [],
			belowNodes: [],
			belowRootNodes: []
		},
		rules: { match: [] },
		useHooks: []
	};
	const resolvedPlugins = resolveAndSortPlugins(editor, plugins);
	applyPluginsToEditor(editor, resolvedPlugins);
	resolvePluginOverrides(editor);
	resolvePluginStores(editor, createStore);
	editor.meta.pluginList.forEach((plugin) => {
		if (plugin.extendEditor) {
			editor = plugin.extendEditor(getEditorPlugin(editor, plugin));
			syncLegacyMethods(editor);
		}
		resolvePluginMethods(editor, plugin);
		if (plugin.node?.isContainer) editor.meta.pluginCache.node.isContainer.push(plugin.key);
		if (plugin.node?.isMetadataProp) editor.meta.pluginCache.node.isMetadataProp.push(plugin.key);
		editor.meta.pluginCache.node.types[plugin.node.type] = plugin.key;
		if (plugin.inject?.nodeProps) editor.meta.pluginCache.inject.nodeProps.push(plugin.key);
		if (plugin.render?.node) editor.meta.components[plugin.key] = plugin.render.node;
		if (plugin.node?.isLeaf && (plugin.node?.isDecoration === true || plugin.render.leaf)) editor.meta.pluginCache.node.isLeaf.push(plugin.key);
		if (plugin.node.isLeaf && plugin.node.isDecoration === false) editor.meta.pluginCache.node.isText.push(plugin.key);
		if (plugin.node?.leafProps) editor.meta.pluginCache.node.leafProps.push(plugin.key);
		if (plugin.node.textProps) editor.meta.pluginCache.node.textProps.push(plugin.key);
		if (plugin.render.aboveEditable) editor.meta.pluginCache.render.aboveEditable.push(plugin.key);
		if (plugin.render.aboveSlate) editor.meta.pluginCache.render.aboveSlate.push(plugin.key);
		if (plugin.render.afterEditable) editor.meta.pluginCache.render.afterEditable.push(plugin.key);
		if (plugin.render.beforeEditable) editor.meta.pluginCache.render.beforeEditable.push(plugin.key);
		if (plugin.rules?.match) editor.meta.pluginCache.rules.match.push(plugin.key);
		if (plugin.render.afterContainer) editor.meta.pluginCache.render.afterContainer.push(plugin.key);
		if (plugin.render.beforeContainer) editor.meta.pluginCache.render.beforeContainer.push(plugin.key);
		if (plugin.render.belowRootNodes) editor.meta.pluginCache.render.belowRootNodes.push(plugin.key);
		if (plugin.transformInitialValue || plugin.normalizeInitialValue) editor.meta.pluginCache.transformInitialValue.push(plugin.key);
		if (plugin.decorate) editor.meta.pluginCache.decorate.push(plugin.key);
		if (plugin.render.aboveNodes) editor.meta.pluginCache.render.aboveNodes.push(plugin.key);
		if (plugin.render.belowNodes) editor.meta.pluginCache.render.belowNodes.push(plugin.key);
		if (plugin.useHooks) editor.meta.pluginCache.useHooks.push(plugin.key);
		if (plugin.handlers?.onChange) editor.meta.pluginCache.handlers.onChange.push(plugin.key);
		if (plugin.handlers?.onNodeChange) editor.meta.pluginCache.handlers.onNodeChange.push(plugin.key);
		if (plugin.handlers?.onTextChange) editor.meta.pluginCache.handlers.onTextChange.push(plugin.key);
	});
	resolvePluginShortcuts(editor);
	resolvePluginInputRules(editor);
	validateRemovedRuntimePlugins(editor);
	return editor;
};
const resolvePluginStores = (editor, createStore) => {
	editor.meta.pluginList.forEach((plugin) => {
		let store = createStore(plugin.options, {
			mutative: true,
			name: plugin.key
		});
		if (plugin.__selectorExtensions && plugin.__selectorExtensions.length > 0) plugin.__selectorExtensions.forEach((extension) => {
			const extendedOptions = extension(getEditorPlugin(editor, plugin));
			store = store.extendSelectors(() => extendedOptions);
		});
		plugin.optionsStore = store;
	});
};
const resolvePluginMethods = (editor, plugin) => {
	Object.entries(plugin.api).forEach(([apiKey, apiFunction]) => {
		editor.api[apiKey] = apiFunction;
	});
	if (plugin.__apiExtensions && plugin.__apiExtensions.length > 0) {
		plugin.__apiExtensions.forEach(({ extension, isOverride, isPluginSpecific, isTransform }) => {
			const newExtensions = extension(getEditorPlugin(editor, plugin));
			if (isOverride) {
				if (newExtensions.api) {
					(0, import_merge.default)(editor.api, newExtensions.api);
					(0, import_merge.default)(plugin.api, newExtensions.api);
					assignLegacyApi(editor, editor.api);
				}
				if (newExtensions.transforms) {
					(0, import_merge.default)(editor.transforms, newExtensions.transforms);
					(0, import_merge.default)(plugin.transforms, newExtensions.transforms);
					assignLegacyTransforms(editor, newExtensions.transforms);
				}
			} else if (isTransform) if (isPluginSpecific) {
				if (!editor.transforms[plugin.key]) editor.transforms[plugin.key] = {};
				if (!plugin.transforms[plugin.key]) plugin.transforms[plugin.key] = {};
				(0, import_merge.default)(editor.transforms[plugin.key], newExtensions);
				(0, import_merge.default)(plugin.transforms[plugin.key], newExtensions);
			} else {
				(0, import_merge.default)(editor.transforms, newExtensions);
				(0, import_merge.default)(plugin.transforms, newExtensions);
				assignLegacyTransforms(editor, newExtensions);
			}
			else if (isPluginSpecific) {
				if (!editor.api[plugin.key]) editor.api[plugin.key] = {};
				if (!plugin.api[plugin.key]) plugin.api[plugin.key] = {};
				(0, import_merge.default)(editor.api[plugin.key], newExtensions);
				(0, import_merge.default)(plugin.api[plugin.key], newExtensions);
			} else {
				(0, import_merge.default)(editor.api, newExtensions);
				(0, import_merge.default)(plugin.api, newExtensions);
				assignLegacyApi(editor, editor.api);
			}
		});
		plugin.__apiExtensions = void 0;
	}
};
const resolvePluginShortcuts = (editor) => {
	editor.meta.shortcuts = {};
	editor.meta.pluginList.forEach((plugin) => {
		Object.entries(plugin.shortcuts).forEach(([originalKey, hotkey]) => {
			const namespacedKey = `${plugin.key}.${originalKey}`;
			if (hotkey === null) delete editor.meta.shortcuts[namespacedKey];
			else if (hotkey && typeof hotkey === "object") {
				const resolvedHotkey = { ...hotkey };
				if (!resolvedHotkey.handler) {
					const pluginSpecificTransforms = plugin.transforms?.[plugin.key];
					const pluginSpecificApi = plugin.api?.[plugin.key];
					if (pluginSpecificTransforms?.[originalKey]) resolvedHotkey.handler = () => pluginSpecificTransforms[originalKey]();
					else if (pluginSpecificApi?.[originalKey]) resolvedHotkey.handler = () => pluginSpecificApi[originalKey]();
				}
				resolvedHotkey.priority = resolvedHotkey.priority ?? plugin.priority;
				editor.meta.shortcuts[namespacedKey] = resolvedHotkey;
			}
		});
	});
};
const resolvePluginInputRules = (editor) => {
	const resolvedMeta = {
		insertBreak: [],
		insertData: [],
		insertText: {
			all: [],
			byTrigger: {}
		},
		plugins: {}
	};
	editor.meta.pluginList.forEach((plugin, pluginIndex) => {
		const pluginKey = plugin.key;
		const inputRulesDefinition = plugin.inputRules;
		const definitionRules = typeof inputRulesDefinition === "function" ? inputRulesDefinition({ rule: createInputRuleBuilder() }) : inputRulesDefinition ?? [];
		const configuredRules = plugin.__configuredInputRules ?? [];
		const ruleDefinitions = [...definitionRules, ...configuredRules];
		resolvedMeta.plugins[pluginKey] = { rules: [] };
		ruleDefinitions.forEach((definition, ruleIndex) => {
			if (!definition) return;
			const mergedRule = mergePlugins({}, definition);
			const resolvedRule = {
				...mergedRule,
				id: `${pluginKey}.${ruleIndex}`,
				pluginIndex,
				pluginKey,
				priority: mergedRule.priority ?? plugin.priority,
				ruleIndex
			};
			resolvedMeta.plugins[pluginKey].rules.push(resolvedRule);
			if (resolvedRule.target === "insertText") {
				const triggers = Array.isArray(resolvedRule.trigger) ? [...resolvedRule.trigger] : [resolvedRule.trigger];
				resolvedMeta.insertText.all.push(resolvedRule);
				triggers.forEach((trigger) => {
					if (!resolvedMeta.insertText.byTrigger[trigger]) resolvedMeta.insertText.byTrigger[trigger] = [];
					resolvedMeta.insertText.byTrigger[trigger].push(resolvedRule);
				});
			} else if (resolvedRule.target === "insertBreak") resolvedMeta.insertBreak.push(resolvedRule);
			else if (resolvedRule.target === "insertData") resolvedMeta.insertData.push(resolvedRule);
		});
	});
	const sortRules = (a, b) => {
		if (b.priority !== a.priority) return b.priority - a.priority;
		if (a.pluginIndex !== b.pluginIndex) return a.pluginIndex - b.pluginIndex;
		return a.ruleIndex - b.ruleIndex;
	};
	resolvedMeta.insertBreak.sort(sortRules);
	resolvedMeta.insertData.sort(sortRules);
	resolvedMeta.insertText.all.sort(sortRules);
	Object.values(resolvedMeta.insertText.byTrigger).forEach((rules) => {
		rules.sort(sortRules);
	});
	editor.meta.inputRules = resolvedMeta;
};
const validateRemovedRuntimePlugins = (editor) => {
	const hasAutoformatPlugin = !!editor.plugins.autoformat;
	const hasResolvedInputRules = editor.meta.inputRules.insertBreak.length > 0 || editor.meta.inputRules.insertData.length > 0 || editor.meta.inputRules.insertText.all.length > 0;
	if (hasAutoformatPlugin && hasResolvedInputRules) throw new Error([
		"AutoformatPlugin cannot be used with plugin-owned input rules.",
		"Remove AutoformatPlugin from your editor plugins.",
		"Enable inputRules on the feature plugins you use instead."
	].join(" "));
};
const flattenAndResolvePlugins = (editor, plugins) => {
	const pluginMap = /* @__PURE__ */ new Map();
	const processPlugin = (plugin) => {
		const resolvedPlugin = resolvePlugin(editor, plugin);
		if (resolvedPlugin.key) {
			const existingPlugin = pluginMap.get(resolvedPlugin.key);
			if (existingPlugin) pluginMap.set(resolvedPlugin.key, mergePlugins(existingPlugin, resolvedPlugin));
			else pluginMap.set(resolvedPlugin.key, resolvedPlugin);
		}
		if (resolvedPlugin.plugins && resolvedPlugin.plugins.length > 0) resolvedPlugin.plugins.forEach(processPlugin);
	};
	plugins.forEach(processPlugin);
	return pluginMap;
};
const resolveAndSortPlugins = (editor, plugins) => {
	const pluginMap = flattenAndResolvePlugins(editor, plugins);
	const enabledPlugins = Array.from(pluginMap.values()).filter((plugin) => plugin.enabled !== false);
	enabledPlugins.sort((a, b) => b.priority - a.priority);
	const orderedPlugins = [];
	const visited = /* @__PURE__ */ new Set();
	const visit = (plugin) => {
		if (visited.has(plugin.key)) return;
		visited.add(plugin.key);
		plugin.dependencies?.forEach((depKey) => {
			const depPlugin = pluginMap.get(depKey);
			if (depPlugin) visit(depPlugin);
			else editor.api.debug.warn(`Plugin "${plugin.key}" depends on missing plugin "${depKey}"`, "PLUGIN_DEPENDENCY_MISSING");
		});
		orderedPlugins.push(plugin);
	};
	enabledPlugins.forEach(visit);
	return orderedPlugins;
};
const applyPluginsToEditor = (editor, plugins) => {
	editor.meta.pluginList = plugins;
	editor.plugins = Object.fromEntries(plugins.map((plugin) => [plugin.key, plugin]));
};
const resolvePluginOverrides = (editor) => {
	const applyOverrides = (plugins) => {
		let overriddenPlugins = [...plugins];
		const enabledOverrides = {};
		const componentOverrides = {};
		const pluginOverrides = {};
		for (const plugin of plugins) {
			if (plugin.override.enabled) Object.assign(enabledOverrides, plugin.override.enabled);
			if (plugin.override.components) Object.entries(plugin.override.components).forEach(([key, component]) => {
				if (!componentOverrides[key] || plugin.priority > componentOverrides[key].priority) componentOverrides[key] = {
					component,
					priority: plugin.priority
				};
			});
			if (plugin.override.plugins) Object.entries(plugin.override.plugins).forEach(([key, value]) => {
				pluginOverrides[key] = mergePlugins(pluginOverrides[key], value);
				if (value.enabled !== void 0) enabledOverrides[key] = value.enabled;
			});
		}
		overriddenPlugins = overriddenPlugins.map((p) => {
			let updatedPlugin = { ...p };
			if (pluginOverrides[p.key]) updatedPlugin = mergePlugins(updatedPlugin, pluginOverrides[p.key]);
			if (componentOverrides[p.key] && (!p.render.node && !p.node.component || componentOverrides[p.key].priority > p.priority)) {
				updatedPlugin.render.node = componentOverrides[p.key].component;
				updatedPlugin.node.component = componentOverrides[p.key].component;
			}
			const enabled = enabledOverrides[p.key] ?? updatedPlugin.enabled;
			if (isDefined(enabled)) updatedPlugin.enabled = enabled;
			return updatedPlugin;
		});
		return overriddenPlugins.filter((p) => p.enabled !== false).map((plugin) => ({
			...plugin,
			plugins: applyOverrides(plugin.plugins || [])
		}));
	};
	editor.meta.pluginList = applyOverrides(editor.meta.pluginList);
	editor.plugins = Object.fromEntries(editor.meta.pluginList.map((plugin) => [plugin.key, plugin]));
};
/**
* Enables support for deserializing inserted content from Slate Ast format to
* Slate format while apply a small bug fix.
*/
const AstPlugin = createSlatePlugin({
	key: "ast",
	parser: {
		format: "application/x-slate-fragment",
		deserialize: ({ data }) => {
			const decoded = decodeURIComponent(window.atob(data));
			let parsed;
			try {
				parsed = JSON.parse(decoded);
			} catch {}
			return parsed;
		}
	}
});
const withPlateHistory = ({ editor }) => withHistory(editor);
/** @see {@link withHistory} */
const HistoryPlugin = createSlatePlugin({
	key: "history",
	extendEditor: withPlateHistory
});
const BaseParagraphPlugin = createSlatePlugin({
	key: "p",
	node: { isElement: true },
	parsers: { html: { deserializer: {
		rules: [{ validNodeName: "P" }],
		query: ({ element }) => element.style.fontFamily !== "Consolas"
	} } },
	rules: { merge: { removeEmpty: true } }
});
const withBreakRules = (ctx) => {
	const { editor, tf: { insertBreak } } = ctx;
	const checkMatchRulesOverride = (rule, blockNode, blockPath) => {
		const matchRulesKeys = editor.meta.pluginCache.rules.match;
		for (const key of matchRulesKeys) {
			const overridePlugin = editor.getPlugin({ key });
			if (overridePlugin.rules?.break && overridePlugin.rules?.match?.({
				...ctx,
				node: blockNode,
				path: blockPath,
				rule
			})) return overridePlugin;
		}
		return null;
	};
	const executeBreakAction = (action, blockPath, type) => {
		if (action === "reset") {
			editor.tf.resetBlock({ at: blockPath });
			return true;
		}
		if (action === "exit") {
			editor.tf.insertExitBreak();
			return true;
		}
		if (action === "deleteExit") {
			editor.tf.deleteBackward("character");
			editor.tf.insertExitBreak();
			return true;
		}
		if (action === "lineBreak") {
			editor.tf.insertSoftBreak();
			return true;
		}
		if (action === "lift" && type) return !!editor.tf.liftBlock({
			at: blockPath,
			match: { type }
		});
		return false;
	};
	return { transforms: { insertBreak() {
		if (editor.selection) {
			const block = editor.api.block();
			if (block) {
				const [blockNode, blockPath] = block;
				const breakRules = getPluginByType(editor, blockNode.type)?.rules.break;
				if (editor.api.isCollapsed() && editor.api.isEmpty(editor.selection, { block: true })) {
					const overridePlugin = checkMatchRulesOverride("break.empty", blockNode, blockPath);
					const emptyAction = (overridePlugin?.rules.break ?? breakRules)?.empty;
					const actionType = overridePlugin?.node.type;
					if (executeBreakAction(emptyAction, blockPath, actionType)) return;
				}
				if (editor.api.isCollapsed() && !editor.api.isEmpty(editor.selection, { block: true }) && editor.api.isAt({ end: true })) {
					const range = editor.api.range("before", editor.selection);
					if (range) {
						if (editor.api.string(range) === "\n") {
							const overridePlugin = checkMatchRulesOverride("break.emptyLineEnd", blockNode, blockPath);
							const emptyLineEndAction = (overridePlugin?.rules.break ?? breakRules)?.emptyLineEnd;
							const actionType = overridePlugin?.node.type;
							if (executeBreakAction(emptyLineEndAction, blockPath, actionType)) return;
						}
					}
				}
				const overrideDefaultPlugin = checkMatchRulesOverride("break.default", blockNode, blockPath);
				const defaultAction = (overrideDefaultPlugin?.rules.break ?? breakRules)?.default;
				const defaultActionType = overrideDefaultPlugin?.node.type;
				if (executeBreakAction(defaultAction, blockPath, defaultActionType)) return;
				if ((checkMatchRulesOverride("break.splitReset", blockNode, blockPath)?.rules.break?.splitReset ?? breakRules?.splitReset) && !editor.api.isAt({ blocks: true })) {
					const isAtStart = editor.api.isAt({ start: true });
					insertBreak();
					editor.tf.resetBlock({ at: isAtStart ? blockPath : PathApi.next(blockPath) });
					return;
				}
			}
		}
		insertBreak();
	} } };
};
const withDeleteRules = (ctx) => {
	const { editor, tf: { deleteBackward, deleteForward, deleteFragment } } = ctx;
	const resetMarks = () => {
		if (editor.api.isAt({ start: true })) editor.tf.removeMarks();
	};
	const checkMatchRulesOverride = (rule, blockNode, blockPath) => {
		const matchRulesKeys = editor.meta.pluginCache.rules.match;
		for (const key of matchRulesKeys) {
			const overridePlugin = editor.getPlugin({ key });
			if (overridePlugin.rules?.delete && overridePlugin.rules?.match?.({
				...ctx,
				node: blockNode,
				path: blockPath,
				rule
			})) return overridePlugin;
		}
		return null;
	};
	const executeDeleteAction = (action, blockPath, type) => {
		if (action === "reset") {
			editor.tf.resetBlock({ at: blockPath });
			return true;
		}
		if (action === "lift" && type) return !!editor.tf.liftBlock({
			at: blockPath,
			match: { type }
		});
		return false;
	};
	return { transforms: {
		deleteBackward(unit) {
			if (editor.selection && editor.api.isCollapsed()) {
				const block = editor.api.block();
				if (block) {
					const [blockNode, blockPath] = block;
					const deleteRules = getPluginByType(editor, blockNode.type)?.rules.delete;
					if (editor.api.isAt({ start: true })) {
						const overridePlugin = checkMatchRulesOverride("delete.start", blockNode, blockPath);
						const startAction = (overridePlugin?.rules.delete ?? deleteRules)?.start;
						const actionType = overridePlugin?.node.type;
						if (executeDeleteAction(startAction, blockPath, actionType)) return;
					}
					if (editor.api.isEmpty(editor.selection, { block: true })) {
						const overridePlugin = checkMatchRulesOverride("delete.empty", blockNode, blockPath);
						const emptyAction = (overridePlugin?.rules.delete ?? deleteRules)?.empty;
						const actionType = overridePlugin?.node.type;
						if (executeDeleteAction(emptyAction, blockPath, actionType)) return;
					}
				}
				if (PointApi.equals(editor.selection.anchor, editor.api.start([]))) {
					editor.tf.resetBlock({ at: [0] });
					return;
				}
			}
			deleteBackward(unit);
			resetMarks();
		},
		deleteForward(unit) {
			deleteForward(unit);
			resetMarks();
		},
		deleteFragment(options) {
			if (editor.selection && RangeApi.equals(editor.selection, editor.api.range([]))) {
				editor.tf.reset({
					children: true,
					select: true
				});
				return;
			}
			deleteFragment(options);
			resetMarks();
		}
	} };
};
const withMergeRules = (ctx) => {
	const { editor, tf: { removeNodes } } = ctx;
	const checkMatchRulesOverride = (rule, blockNode, blockPath) => {
		const matchRulesKeys = editor.meta.pluginCache.rules.match;
		for (const key of matchRulesKeys) {
			const overridePlugin = editor.getPlugin({ key });
			if (overridePlugin.rules.merge && overridePlugin.rules?.match?.({
				...ctx,
				node: blockNode,
				path: blockPath,
				rule
			})) return overridePlugin.rules.merge;
		}
		return null;
	};
	return {
		api: { shouldMergeNodes(prevNodeEntry, nextNodeEntry, { reverse } = {}) {
			const [prevNode, prevPath] = prevNodeEntry;
			const [, nextPath] = nextNodeEntry;
			const [curNode, curPath] = reverse ? prevNodeEntry : nextNodeEntry;
			const [targetNode, targetPath] = reverse ? nextNodeEntry : prevNodeEntry;
			if (TextApi.isText(prevNode) && prevNode.text === "" && prevPath.at(-1) !== 0) {
				editor.tf.removeNodes({ at: prevPath });
				return false;
			}
			const shouldRemove = (node, path) => {
				const plugin = getPluginByType(editor, node.type);
				if (!plugin) return true;
				if (!plugin.rules.merge?.removeEmpty) return false;
				if (checkMatchRulesOverride("merge.removeEmpty", node, path)?.removeEmpty === false) return false;
				return true;
			};
			if (ElementApi.isElement(targetNode) && editor.api.isVoid(targetNode)) {
				if (shouldRemove(targetNode, targetPath)) editor.tf.removeNodes({ at: prevPath });
				else if (ElementApi.isElement(curNode) && editor.api.isEmpty(curNode)) editor.tf.removeNodes({ at: curPath });
				return false;
			}
			if (ElementApi.isElement(prevNode) && editor.api.isEmpty(prevNode) && PathApi.isSibling(prevPath, nextPath) && shouldRemove(prevNode, prevPath)) {
				editor.tf.removeNodes({ at: prevPath });
				return false;
			}
			return true;
		} },
		transforms: { removeNodes(options = {}) {
			if (options.event?.type === "mergeNodes" && options.at) {
				const nodeEntry = editor.api.node(options.at);
				if (nodeEntry) {
					const [node, path] = nodeEntry;
					if (ElementApi.isElement(node)) {
						const plugin = getPluginByType(editor, node.type);
						if (plugin) {
							const mergeRules = plugin.rules.merge;
							if (checkMatchRulesOverride("merge.removeEmpty", node, path)?.removeEmpty === false || mergeRules?.removeEmpty === false) return;
						}
					}
				}
			}
			removeNodes(options);
		} }
	};
};
const withNormalizeRules = (ctx) => {
	const { editor, tf: { normalizeNode } } = ctx;
	const checkMatchRulesOverride = (rule, node, path) => {
		const matchRulesKeys = editor.meta.pluginCache.rules.match;
		for (const key of matchRulesKeys) {
			const overridePlugin = editor.getPlugin({ key });
			if (overridePlugin.rules?.normalize && overridePlugin.rules?.match?.({
				...ctx,
				node,
				path,
				rule
			})) return overridePlugin.rules.normalize;
		}
		return null;
	};
	return { transforms: { normalizeNode([node, path]) {
		if (ElementApi.isElement(node) && node.type) {
			const normalizeRules = getPluginByType(editor, node.type)?.rules.normalize;
			if ((checkMatchRulesOverride("normalize.removeEmpty", node, path) || normalizeRules)?.removeEmpty && editor.api.isEmpty(node)) {
				editor.tf.removeNodes({ at: path });
				return;
			}
		}
		normalizeNode([node, path]);
	} } };
};
/**
* Merge and register all the inline types and void types from the plugins and
* options, using `editor.api.isInline`, `editor.api.markableVoid` and
* `editor.api.isVoid`
*/
const withOverrides = ({ api: { isInline, isSelectable, isVoid, markableVoid }, editor }) => {
	return { api: {
		create: { block: (node) => ({
			children: [{ text: "" }],
			type: editor.getType(BaseParagraphPlugin.key),
			...node
		}) },
		isInline(element) {
			return getPluginByType(editor, element.type)?.node.isInline ? true : isInline(element);
		},
		isSelectable(element) {
			return getPluginByType(editor, element.type)?.node.isSelectable === false ? false : isSelectable(element);
		},
		isVoid(element) {
			return getPluginByType(editor, element.type)?.node.isVoid ? true : isVoid(element);
		},
		markableVoid(element) {
			return getPluginByType(editor, element.type)?.node.isMarkableVoid ? true : markableVoid(element);
		}
	} };
};
/** Override the editor api and transforms based on the plugins. */
const OverridePlugin = createSlatePlugin({ key: "override" }).overrideEditor(withOverrides).overrideEditor(withBreakRules).overrideEditor(withDeleteRules).overrideEditor(withMergeRules).overrideEditor(withNormalizeRules);
/** Pipe preInsert then insertFragment. */
const pipeInsertFragment = (editor, injectedPlugins, { fragment, ...options }) => {
	editor.tf.withoutNormalizing(() => {
		injectedPlugins.some((p) => p.parser?.preInsert?.({
			...getEditorPlugin(editor, p),
			fragment,
			...options
		}) === true);
		editor.tf.insertFragment(fragment);
	});
};
/** Pipe editor.tf.insertData.transformData */
const pipeTransformData = (editor, plugins, { data, ...options }) => {
	plugins.forEach((p) => {
		const transformData = p.parser?.transformData;
		if (!transformData) return;
		data = transformData({
			...getEditorPlugin(editor, p),
			data,
			...options
		});
	});
	return data;
};
/** Pipe editor.tf.insertData.transformFragment */
const pipeTransformFragment = (editor, plugins, { fragment, ...options }) => {
	plugins.forEach((p) => {
		const transformFragment = p.parser?.transformFragment;
		if (!transformFragment) return;
		fragment = transformFragment({
			fragment,
			...options,
			...getEditorPlugin(editor, p)
		});
	});
	return fragment;
};
/** Recursively apply an operation to children nodes with a query. */
const applyDeepToNodes = ({ apply, node, path = [], query, source }) => {
	if (queryNode([node, path], query)) if (typeof source === "function") apply(node, source());
	else apply(node, source);
	if (!NodeApi.isAncestor(node)) return;
	node.children.forEach((child, index) => {
		applyDeepToNodes({
			apply,
			node: child,
			path: path.concat([index]),
			query,
			source
		});
	});
};
const isSlateVoid = (element) => element.dataset.slateVoid === "true";
const isSlateElement = (element) => element.dataset.slateNode === "element";
const isSlateText = (element) => element.dataset.slateNode === "text";
const isSlateString = (element) => element.dataset.slateString === "true";
const isSlateLeaf = (element) => element.dataset.slateLeaf === "true";
const isSlateNode = (element) => isSlateLeaf(element) || isSlateElement(element) || isSlateVoid(element) || isSlateString(element) || isSlateText(element);
const isSlatePluginNode = (element, pluginKey) => element.classList.contains(`slate-${pluginKey}`);
const getInjectMatch = (editor, plugin) => {
	return (node, path) => {
		const { inject: { excludeBelowPlugins, excludePlugins, isBlock: _isBlock, isElement: _isElement, isLeaf, maxLevel, targetPlugins } } = plugin;
		const element = ElementApi.isElement(node) ? node : void 0;
		if (_isElement && !element) return false;
		if (_isBlock && (!element || !editor.api.isBlock(element))) return false;
		if (isLeaf && element) return false;
		if (element?.type) {
			if (excludePlugins?.includes(getPluginKey(editor, element.type))) return false;
			if (targetPlugins && !targetPlugins.includes(getPluginKey(editor, element.type))) return false;
		}
		if (excludeBelowPlugins || maxLevel) {
			if (!path) return false;
			if (maxLevel && path.length > maxLevel) return false;
			if (excludeBelowPlugins) {
				const excludeTypes = getPluginKeys(editor, excludeBelowPlugins);
				if (editor.api.above({
					at: path,
					match: (n) => ElementApi.isElement(n) && excludeTypes.includes(n.type)
				})) return false;
			}
		}
		return true;
	};
};
/**
* Get all plugins having a defined `inject.plugins[plugin.key]`. It includes
* `plugin` itself.
*/
const getInjectedPlugins = (editor, plugin) => {
	const injectedPlugins = [];
	[...editor.meta.pluginList].reverse().forEach((p) => {
		const injectedPlugin = p.inject.plugins?.[plugin.key];
		if (injectedPlugin) injectedPlugins.push(injectedPlugin);
	});
	return [plugin, ...injectedPlugins];
};
/** Recursively merge a source object to children nodes with a query. */
const mergeDeepToNodes = (options) => {
	applyDeepToNodes({
		...options,
		apply: import_merge.default
	});
};
/**
* When the cursor is at a mark edge, this function returns the inward node and
* the outward node (if any). If the cursor is at the start of the text, then
* the node before the text is returned. If the cursor is at the end of the
* text, then the node after the text is returned. Otherwise, null is returned.
*/
const getEdgeNodes = (editor) => {
	if (!editor.api.isCollapsed()) return null;
	const cursor = editor.selection.anchor;
	const textRange = editor.api.range(cursor.path);
	if (!textRange) return null;
	const edge = editor.api.isStart(cursor, textRange) ? "start" : editor.api.isEnd(cursor, textRange) ? "end" : null;
	if (!edge) return null;
	const parent = NodeApi.parent(editor, cursor.path) ?? null;
	/** Inline elements */
	const isAffinityInlineElement = (() => {
		if (!parent || !ElementApi.isElement(parent)) return false;
		const parentAffinity = getPluginByType(editor, parent.type)?.rules.selection?.affinity;
		return parentAffinity === "hard" || parentAffinity === "directional";
	})();
	const nodeEntry = isAffinityInlineElement ? [parent, PathApi.parent(cursor.path)] : [NodeApi.get(editor, cursor.path), cursor.path];
	if (edge === "start" && cursor.path.at(-1) === 0 && !isAffinityInlineElement) return [null, nodeEntry];
	const siblingPath = edge === "end" ? import_dist$1.Path.next(nodeEntry[1]) : import_dist$1.Path.previous(nodeEntry[1]);
	const siblingNode = NodeApi.get(editor, siblingPath);
	const siblingEntry = siblingNode ? [siblingNode, siblingPath] : null;
	return edge === "end" ? [nodeEntry, siblingEntry] : [siblingEntry, nodeEntry];
};
const getMarkBoundaryAffinity = (editor, markBoundary) => {
	const { marks, selection } = editor;
	if (!selection) return;
	const marksMatchLeaf = (leaf) => marks && (0, import_isEqual.default)(NodeApi.extractProps(leaf), marks) && Object.keys(marks).length > 1;
	const [backwardLeafEntry, forwardLeafEntry] = markBoundary;
	if (!backwardLeafEntry || !forwardLeafEntry) {
		const leafEntry = backwardLeafEntry || forwardLeafEntry;
		if (!marks || marksMatchLeaf(leafEntry[0])) return leafEntry === backwardLeafEntry ? "backward" : "forward";
		return;
	}
	const marksDirection = marks && (() => {
		if (backwardLeafEntry && marksMatchLeaf(backwardLeafEntry[0])) return "backward";
		if (forwardLeafEntry && marksMatchLeaf(forwardLeafEntry[0])) return "forward";
		return null;
	})();
	const selectionDirection = selection.anchor.offset === 0 ? "forward" : "backward";
	if (selectionDirection === "backward" && marksDirection === "forward") return "forward";
	if (import_dist$2.IS_FIREFOX && selectionDirection === "forward" && marksDirection !== "backward") return "forward";
	return "backward";
};
const isNodeAffinity = (editor, node, affinity) => {
	const marks = Object.keys(NodeApi.extractProps(node));
	return (ElementApi.isElement(node) ? [node.type] : marks).some((type) => getPluginByType(editor, type)?.rules.selection?.affinity === affinity);
};
const isNodesAffinity = (editor, edgeNodes, affinity) => {
	const [backwardLeafEntry, forwardLeafEntry] = edgeNodes;
	return backwardLeafEntry && isNodeAffinity(editor, backwardLeafEntry[0], affinity) || forwardLeafEntry && isNodeAffinity(editor, forwardLeafEntry[0], affinity);
};
const setAffinitySelection = (editor, edgeNodes, affinity) => {
	const setMarks = (marks) => {
		editor.marks = marks;
		editor.api.onChange();
	};
	const select = (point) => {
		editor.tf.setSelection({
			anchor: point,
			focus: point
		});
	};
	const [before, after] = edgeNodes;
	if (affinity === "backward") {
		if (before === null) {
			setMarks({});
			return;
		}
		const beforeEnd = editor.api.end(before[1]);
		if (beforeEnd) select(beforeEnd);
		if (ElementApi.isElement(before[0])) return;
		setMarks(null);
		return;
	}
	if (before === null) {
		setMarks(null);
		return;
	}
	if (after === null) {
		setMarks({});
		return;
	}
	select(editor.api.end(before[1]));
	if (ElementApi.isElement(after[0])) return;
	setMarks(NodeApi.extractProps(after[0]));
};
const AffinityPlugin = createTSlatePlugin({ key: "affinity" }).overrideEditor(({ editor, tf: { deleteBackward, insertText, move } }) => ({ transforms: {
	deleteBackward: (unit) => {
		const apply = () => {
			if (unit === "character" && editor.api.isCollapsed()) {
				const [start] = getEdgeNodes(editor) ?? [null];
				const startText = start && (TextApi.isText(start[0]) ? start[0].text : NodeApi.string(start[0]));
				deleteBackward(unit);
				const edgeNodes = getEdgeNodes(editor);
				if (edgeNodes && isNodesAffinity(editor, edgeNodes, "directional") && !hasElement(edgeNodes)) setAffinitySelection(editor, edgeNodes, startText && startText.length > 1 ? "backward" : "forward");
				return true;
			}
		};
		if (apply()) return;
		deleteBackward(unit);
	},
	insertText(text, options) {
		/** This will be computed only for text nodes with marks. */
		const applyOutwardAffinity = () => {
			if (!editor.selection || editor.api.isExpanded()) return;
			const textPath = editor.selection.focus.path;
			const textNode = NodeApi.get(editor, textPath);
			if (!textNode) return;
			const outwardMarks = Object.keys(NodeApi.extractProps(textNode)).filter((type) => getPluginByType(editor, type)?.rules.selection?.affinity === "outward");
			if (!outwardMarks.length || !editor.api.isEnd(editor.selection.focus, textPath)) return;
			const nextPoint = editor.api.start(textPath, { next: true });
			const marksToRemove = [];
			let nextTextNode = null;
			if (nextPoint) {
				const nextTextPath = nextPoint.path;
				nextTextNode = NodeApi.get(editor, nextTextPath) || null;
			}
			for (const markKey of outwardMarks) {
				if (!textNode[markKey]) continue;
				if (!nextTextNode?.[markKey]) marksToRemove.push(markKey);
			}
			if (marksToRemove.length > 0) editor.tf.removeMarks(marksToRemove);
		};
		applyOutwardAffinity();
		return insertText(text, options);
	},
	move: (options) => {
		const apply = () => {
			const { distance = 1, reverse = false, unit = "character" } = options || {};
			if (unit === "character" && distance === 1 && editor.api.isCollapsed()) {
				const preEdgeNodes = getEdgeNodes(editor);
				if (preEdgeNodes && isNodesAffinity(editor, preEdgeNodes, "hard")) {
					if (preEdgeNodes && preEdgeNodes[reverse ? 0 : 1] === null && getMarkBoundaryAffinity(editor, preEdgeNodes) === (reverse ? "forward" : "backward")) {
						setAffinitySelection(editor, preEdgeNodes, reverse ? "backward" : "forward");
						return true;
					}
					move({
						...options,
						unit: "offset"
					});
					return true;
				}
				move(options);
				const postEdgeNodes = getEdgeNodes(editor);
				/**
				* If the move places the cursor at a mark boundary, then the affinity
				* should be set to the direction the cursor came from.
				*/
				if (postEdgeNodes && isNodesAffinity(editor, postEdgeNodes, "directional") && !hasElement(postEdgeNodes)) setAffinitySelection(editor, postEdgeNodes, reverse ? "forward" : "backward");
				return true;
			}
		};
		if (apply()) return;
		move(options);
	}
} }));
const hasElement = (edgeNodes) => {
	const [before, after] = edgeNodes;
	return before && ElementApi.isElement(before[0]) || after && ElementApi.isElement(after[0]);
};
const withChunking = ({ editor, getOptions }) => {
	const { chunkSize, query } = getOptions();
	editor.getChunkSize = (ancestor) => query(ancestor) ? chunkSize : null;
	return {};
};
const ChunkingPlugin = createTSlatePlugin({
	key: "chunking",
	options: {
		chunkSize: 1e3,
		contentVisibilityAuto: true,
		query: NodeApi.isEditor
	}
}).overrideEditor(withChunking);
var PlateError = class extends Error {
	type;
	constructor(message, type = "DEFAULT") {
		super(`[${type}] ${message}`);
		this.name = "PlateError";
		this.type = type;
	}
};
const DebugPlugin = createTSlatePlugin({
	key: "debug",
	options: {
		isProduction: process.env.NODE_ENV === "production",
		logger: {
			error: (message, type, details) => console.error(`${type ? `[${type}] ` : ""}${message}`, details),
			info: (message, type, details) => console.info(`${type ? `[${type}] ` : ""}${message}`, details),
			log: (message, type, details) => console.log(`${type ? `[${type}] ` : ""}${message}`, details),
			warn: (message, type, details) => console.warn(`${type ? `[${type}] ` : ""}${message}`, details)
		},
		logLevel: process.env.NODE_ENV === "production" ? "error" : "log",
		throwErrors: true
	}
}).extendEditorApi(({ getOptions }) => {
	const logLevels = [
		"error",
		"warn",
		"info",
		"log"
	];
	const log = (level, message, type, details) => {
		if (process.env.NODE_ENV === "production") return;
		const options = getOptions();
		if (options.isProduction && level === "log") return;
		if (logLevels.indexOf(level) <= logLevels.indexOf(options.logLevel)) {
			if (level === "error" && options.throwErrors) throw new PlateError(message, type);
			options.logger[level]?.(message, type, details);
		}
	};
	return { debug: {
		error: (message, type, details) => log("error", message, type, details),
		info: (message, type, details) => log("info", message, type, details),
		log: (message, type, details) => log("log", message, type, details),
		warn: (message, type, details) => log("warn", message, type, details)
	} };
});
const withScrolling = (editor, fn, options) => {
	const prevOptions = editor.getOptions(DOMPlugin);
	const prevAutoScroll = AUTO_SCROLL.get(editor) ?? false;
	if (options) {
		const scrollOptions = typeof options.scrollOptions === "object" && options.scrollOptions ? {
			...typeof prevOptions.scrollOptions === "object" ? prevOptions.scrollOptions : {},
			...(0, import_omitBy.default)(options.scrollOptions, import_isUndefined.default)
		} : options.scrollOptions ?? prevOptions.scrollOptions;
		const ops = {
			...prevOptions,
			scrollOperations: {
				...prevOptions.scrollOperations,
				...(0, import_omitBy.default)(options.operations ?? {}, import_isUndefined.default)
			},
			scrollOptions,
			...(0, import_omitBy.default)({ scrollMode: options.mode }, import_isUndefined.default)
		};
		editor.setOptions(DOMPlugin, ops);
	}
	AUTO_SCROLL.set(editor, true);
	try {
		fn();
	} finally {
		AUTO_SCROLL.set(editor, prevAutoScroll);
		editor.setOptions(DOMPlugin, prevOptions);
	}
};
const AUTO_SCROLL = /* @__PURE__ */ new WeakMap();
/**
* Placeholder plugin for DOM interaction, that could be replaced with
* ReactPlugin.
*/
const DOMPlugin = createTSlatePlugin({
	key: "dom",
	options: {
		scrollMode: "last",
		scrollOperations: {
			insert_node: true,
			insert_text: true
		},
		scrollOptions: { scrollMode: "if-needed" }
	}
}).extendEditorApi(({ editor }) => ({ isScrolling: () => AUTO_SCROLL.get(editor) ?? false })).extendEditorTransforms(({ editor }) => ({ withScrolling: bindFirst(withScrolling, editor) })).overrideEditor(({ api, editor, getOption, tf: { apply } }) => ({ transforms: { apply(operation) {
	if (api.isScrolling()) {
		apply(operation);
		const scrollOperations = getOption("scrollOperations");
		if (!scrollOperations[operation.type]) return;
		const matched = editor.operations.filter((op) => !!scrollOperations[op.type]);
		if (matched.length === 0) return;
		const targetOp = getOption("scrollMode") === "first" ? matched[0] : matched.at(-1);
		if (!targetOp) return;
		const { offset, path } = targetOp.path ? targetOp : {};
		if (!path) return;
		const scrollOptions = getOption("scrollOptions");
		const scrollTarget = {
			offset: offset ?? 0,
			path
		};
		api.scrollIntoView(scrollTarget, scrollOptions);
		return;
	}
	return apply(operation);
} } })).overrideEditor(({ editor, tf: { apply } }) => ({ transforms: { apply(operation) {
	if (operation.type === "set_selection") {
		const { properties } = operation;
		editor.dom.prevSelection = properties;
		apply(operation);
		editor.dom.currentKeyboardEvent = null;
		return;
	}
	apply(operation);
} } }));
const isHtmlElement = (node) => node.nodeType === Node.ELEMENT_NODE;
const isHtmlText = (node) => node.nodeType === Node.TEXT_NODE;
/**
* # Methodology
*
* ## Step 1. Get the list of all standard tag names
*
* Go to https://developer.mozilla.org/en-US/docs/Web/HTML/Element and run the
* following in the console to generate a JSON array of tag names:
*
* ```js
* JSON.stringify(
*   Array.from(document.querySelectorAll('article table td:first-child'))
*     .map((td) => {
*       const body = document.createElement('body');
*       body.innerHTML = td.textContent;
*       return body.firstChild?.tagName;
*     })
*     .filter((tagName) => tagName)
* );
* ```
*
* Output (as of 2023-11-06):
*
* ```json
* '["BASE","LINK","META","STYLE","TITLE","ADDRESS","ARTICLE","ASIDE","FOOTER","HEADER","H1","HGROUP","MAIN","NAV","SECTION","SEARCH","BLOCKQUOTE","DD","DIV","DL","DT","FIGCAPTION","FIGURE","HR","LI","MENU","OL","P","PRE","UL","A","ABBR","B","BDI","BDO","BR","CITE","CODE","DATA","DFN","EM","I","KBD","MARK","Q","RP","RT","RUBY","S","SAMP","SMALL","SPAN","STRONG","SUB","SUP","TIME","U","VAR","WBR","AREA","AUDIO","IMG","MAP","TRACK","VIDEO","EMBED","IFRAME","OBJECT","PICTURE","PORTAL","SOURCE","svg","math","CANVAS","NOSCRIPT","SCRIPT","DEL","INS","TABLE","BUTTON","DATALIST","FIELDSET","FORM","INPUT","LABEL","LEGEND","METER","OPTGROUP","OPTION","OUTPUT","PROGRESS","SELECT","TEXTAREA","DETAILS","DIALOG","SUMMARY","SLOT","TEMPLATE","ACRONYM","BIG","CENTER","CONTENT","DIR","FONT","IMG","MARQUEE","MENUITEM","NOBR","NOEMBED","NOFRAMES","PARAM","PLAINTEXT","RB","RTC","SHADOW","STRIKE","TT","XMP"]'
* ```
*
* ## Step 2. For each tag name, determine the default browser style
*
* Open an empty HTML file in the browser and run the following in the console:
*
* ```js
* const tagNames = JSON.parse(<JSON string from step 1>);
*
* JSON.stringify(
*   tagNames.filter((tagName) => {
*     const element = document.createElement(tagName);
*     document.body.appendChild(element);
*     const display = window.getComputedStyle(element).display;
*     element.remove();
*     return display.startsWith('inline');
*   })
* );
* ```
*
* Place the result in the array below (accurate as of 2023-11-06).
*/
const inlineTagNames = /* @__PURE__ */ new Set([
	"A",
	"ABBR",
	"ACRONYM",
	"B",
	"BDI",
	"BDO",
	"BIG",
	"BR",
	"BUTTON",
	"CANVAS",
	"CITE",
	"CODE",
	"CONTENT",
	"DATA",
	"DEL",
	"DFN",
	"EM",
	"EMBED",
	"FONT",
	"I",
	"IFRAME",
	"IMG",
	"IMG",
	"INPUT",
	"INS",
	"KBD",
	"LABEL",
	"MAP",
	"MARK",
	"MARQUEE",
	"math",
	"MENUITEM",
	"METER",
	"NOBR",
	"OBJECT",
	"OUTPUT",
	"PICTURE",
	"PORTAL",
	"PROGRESS",
	"Q",
	"S",
	"SAMP",
	"SELECT",
	"SHADOW",
	"SMALL",
	"SOURCE",
	"SPAN",
	"STRIKE",
	"STRONG",
	"SUB",
	"SUP",
	"svg",
	"TEXTAREA",
	"TIME",
	"TRACK",
	"TT",
	"U",
	"VAR",
	"VIDEO",
	"WBR"
]);
const isHtmlInlineElement = (node) => {
	if (!isHtmlElement(node)) return false;
	const element = node;
	const tagNameIsInline = inlineTagNames.has(element.tagName);
	/**
	* Valid display values include 'inline flow'. We only care about the first
	* part.
	*/
	const displayProperty = element.style.display.split(" ")[0];
	if (displayProperty === "") return tagNameIsInline;
	if (displayProperty.startsWith("inline")) return true;
	if (displayProperty === "inherit" && element.parentElement) return isHtmlInlineElement(element.parentElement);
	/**
	* Handle all special values manually, so that any unhandled values can be
	* assumed to be block.
	*
	* Note: Ideally, content inside `display: none` elements should not be
	* parsed. However, if such elements are parsed, it's best for their inline or
	* block status to be left unchanged.
	*/
	if ([
		"contents",
		"initial",
		"none",
		"revert",
		"revert-layer",
		"unset"
	].includes(displayProperty)) return tagNameIsInline;
	return false;
};
const isHtmlBlockElement = (node) => {
	if (!isHtmlElement(node)) return false;
	return !isHtmlInlineElement(node);
};
const LEADING_WHITESPACE_REGEX = /^\s+/;
const TRAILING_NEWLINE_REGEX = /\n$/;
const collapseString = (text, { shouldCollapseWhiteSpace = true, trimEnd = "collapse", trimStart = "collapse", whiteSpaceIncludesNewlines = true } = {}) => {
	let result = text;
	if (trimStart === "all") result = result.replace(LEADING_WHITESPACE_REGEX, "");
	if (trimEnd === "single-newline") result = result.replace(TRAILING_NEWLINE_REGEX, "");
	if (shouldCollapseWhiteSpace) if (whiteSpaceIncludesNewlines) result = result.replaceAll(/\s+/g, " ");
	else {
		result = result.replaceAll(/[^\S\n\r]+/g, " ");
		/**
		* Trim horizontal whitespace from the start and end of lines (behavior of
		* pre-line).
		*/
		result = result.replaceAll(/^[^\S\n\r]+/gm, "");
		result = result.replaceAll(/[^\S\n\r]+$/gm, "");
	}
	return result;
};
const isLastNonEmptyTextOfInlineFormattingContext = (initialText) => {
	let currentNode = initialText;
	while (true) {
		if (currentNode.nextSibling) currentNode = currentNode.nextSibling;
		else {
			currentNode = currentNode.parentElement;
			if (currentNode && isHtmlBlockElement(currentNode)) return true;
			currentNode = currentNode?.nextSibling || null;
		}
		if (!currentNode) return true;
		if (isHtmlBlockElement(currentNode)) return true;
		if ((currentNode.textContent || "").length > 0) return false;
	}
};
const upsertInlineFormattingContext = (state) => {
	if (state.inlineFormattingContext) state.inlineFormattingContext.atStart = false;
	else state.inlineFormattingContext = {
		atStart: true,
		lastHasTrailingWhiteSpace: false
	};
};
const endInlineFormattingContext = (state) => {
	state.inlineFormattingContext = null;
};
const collapseWhiteSpaceText = (text, state) => {
	const textContent = text.textContent || "";
	const isWhiteSpaceOnly = textContent.trim() === "";
	/**
	* Do not start an inline formatting context with a text node containing only
	* white space.
	*/
	if (state.inlineFormattingContext || !isWhiteSpaceOnly) upsertInlineFormattingContext(state);
	const { whiteSpaceRule } = state;
	/**
	* Note: Due to the way HTML strings are parsed in htmlStringToDOMNode, up to
	* one newline is already trimmed from the start of text nodes inside <pre>
	* elements. If we do so again here, we may remove too many newlines. This
	* only applies to actual <pre> elements, not elements with the white-space
	* CSS property.
	*/
	const trimStart = (() => {
		if (whiteSpaceRule !== "normal") return "collapse";
		if (!state.inlineFormattingContext || state.inlineFormattingContext.atStart || state.inlineFormattingContext.lastHasTrailingWhiteSpace) return "all";
		return "collapse";
	})();
	const trimEnd = (() => {
		if (whiteSpaceRule === "normal") return "collapse";
		if (isLastNonEmptyTextOfInlineFormattingContext(text)) return "single-newline";
		return "collapse";
	})();
	const shouldCollapseWhiteSpace = {
		normal: true,
		pre: false,
		"pre-line": true
	}[whiteSpaceRule];
	const collapsedTextContent = collapseString(textContent || "", {
		shouldCollapseWhiteSpace,
		trimEnd,
		trimStart,
		whiteSpaceIncludesNewlines: whiteSpaceRule !== "pre-line"
	});
	if (state.inlineFormattingContext && shouldCollapseWhiteSpace) state.inlineFormattingContext.lastHasTrailingWhiteSpace = collapsedTextContent.endsWith(" ");
	text.textContent = collapsedTextContent;
};
const collapseWhiteSpaceNode = (node, state) => {
	if (isHtmlElement(node)) {
		collapseWhiteSpaceElement(node, state);
		return;
	}
	if (isHtmlText(node)) {
		collapseWhiteSpaceText(node, state);
		return;
	}
	collapseWhiteSpaceChildren(node, state);
};
const collapseWhiteSpaceChildren = (node, state) => {
	const childNodes = Array.from(node.childNodes);
	for (const childNode of childNodes) collapseWhiteSpaceNode(childNode, state);
};
const inferWhiteSpaceRule = (element) => {
	const whiteSpaceProperty = element.style.whiteSpace;
	switch (whiteSpaceProperty) {
		case "break-spaces":
		case "pre":
		case "pre-wrap": return "pre";
		case "normal":
		case "nowrap": return "normal";
		case "pre-line": return "pre-line";
	}
	if (element.tagName === "PRE") return "pre";
	if (whiteSpaceProperty === "initial") return "normal";
	return null;
};
/**
* Note: We do not want to start an inline formatting context until we encounter
* a text node.
*/
const collapseWhiteSpaceElement = (element, state) => {
	const isInlineElement = isHtmlInlineElement(element);
	const previousWhiteSpaceRule = state.whiteSpaceRule;
	const inferredWhiteSpaceRule = inferWhiteSpaceRule(element);
	if (inferredWhiteSpaceRule) state.whiteSpaceRule = inferredWhiteSpaceRule;
	if (!isInlineElement) endInlineFormattingContext(state);
	collapseWhiteSpaceChildren(element, state);
	if (!isInlineElement) endInlineFormattingContext(state);
	state.whiteSpaceRule = previousWhiteSpaceRule;
};
const collapseWhiteSpace = (element) => {
	const clonedElement = element.cloneNode(true);
	collapseWhiteSpaceElement(clonedElement, {
		inlineFormattingContext: null,
		whiteSpaceRule: "normal"
	});
	return clonedElement;
};
const deserializeHtmlNodeChildren = (editor, node, isSlateParent = false) => Array.from(node.childNodes).flatMap((child) => {
	if (child.nodeType === 1 && !isSlateNode(child) && isSlateParent) return deserializeHtmlNodeChildren(editor, child, isSlateParent);
	return deserializeHtmlNode(editor)(child);
});
/** Deserialize HTML body element to Fragment. */
const htmlBodyToFragment = (editor, element) => {
	if (element.nodeName === "BODY") return (0, import_dist.jsx)("fragment", {}, deserializeHtmlNodeChildren(editor, element));
};
/** Deserialize HTML to break line. */
const htmlBrToNewLine = (node) => {
	if (node.nodeName === "BR") return "\n";
};
const getDefaultNodeProps = ({ element, type }) => {
	if (!isSlatePluginNode(element, type) && !isSlateLeaf(element)) return;
	const dataAttributes = {};
	Object.entries(element.dataset).forEach(([key, value]) => {
		if (key.startsWith("slate") && value && ![
			"slateInline",
			"slateLeaf",
			"slateNode",
			"slateVoid"
		].includes(key)) {
			const attributeKey = key.slice(5).charAt(0).toLowerCase() + key.slice(6);
			if (value === void 0) return;
			let parsedValue = value;
			if (value === "true") parsedValue = true;
			else if (value === "false") parsedValue = false;
			else if (!Number.isNaN(Number(value))) parsedValue = Number(value);
			dataAttributes[attributeKey] = parsedValue;
		}
	});
	if (Object.keys(dataAttributes).length > 0) return dataAttributes;
};
const getDataNodeProps = ({ editor, element, plugin }) => {
	const toNodeProps = plugin.parsers.html?.deserializer?.toNodeProps;
	const defaultNodeProps = plugin.parsers.html?.deserializer?.disableDefaultNodeProps ?? false ? {} : getDefaultNodeProps({
		...getEditorPlugin(editor, plugin),
		element
	});
	if (!toNodeProps) return defaultNodeProps;
	const customNodeProps = toNodeProps({
		...getEditorPlugin(editor, plugin),
		element
	}) ?? {};
	return {
		...defaultNodeProps,
		...customNodeProps
	};
};
/**
* Get a deserializer and add default rules for deserializing plate static
* elements
*/
const getDeserializedWithStaticRules = (plugin) => {
	let deserializer = plugin.parsers?.html?.deserializer;
	const rules = deserializer?.rules ?? [];
	const staticRules = rules.some((rule) => rule.validClassName?.includes(`slate-${plugin.key}`)) ? rules : [{
		validClassName: `slate-${plugin.key}`,
		validNodeName: "*"
	}, ...rules];
	if (!deserializer) deserializer = { rules: staticRules };
	deserializer.rules = staticRules;
	return deserializer;
};
/** Get a deserializer by type, node names, class names and styles. */
const pluginDeserializeHtml = (editor, plugin, { deserializeLeaf, element: el }) => {
	const { node: { isElement: isElementRoot, isLeaf: isLeafRoot } } = plugin;
	const deserializer = getDeserializedWithStaticRules(plugin);
	if (!deserializer) return;
	const { attributeNames, isElement: isElementRule, isLeaf: isLeafRule, query, rules } = deserializer;
	let { parse } = deserializer;
	const isElement = isElementRule || isElementRoot;
	const isLeaf = isLeafRule || isLeafRoot;
	if (!deserializeLeaf && !isElement) return;
	if (deserializeLeaf && !isLeaf) return;
	if (rules) {
		if (!rules.some(({ validAttribute, validClassName, validNodeName = "*", validStyle }) => {
			if (validNodeName) {
				const validNodeNames = (0, import_castArray.default)(validNodeName);
				if (validNodeNames.length > 0 && !validNodeNames.includes(el.nodeName) && validNodeName !== "*") return false;
			}
			if (validClassName && !el.classList.contains(validClassName)) return false;
			if (validStyle) for (const [key, value] of Object.entries(validStyle)) {
				if (!(0, import_castArray.default)(value).includes(el.style[key]) && value !== "*") return false;
				if (value === "*" && !el.style[key]) return false;
				const defaultNodeValue = plugin.inject.nodeProps?.defaultNodeValue;
				if (defaultNodeValue && defaultNodeValue === el.style[key]) return false;
			}
			if (validAttribute) if (typeof validAttribute === "string") {
				if (!el.getAttributeNames().includes(validAttribute)) return false;
			} else for (const [attributeName, attributeValue] of Object.entries(validAttribute)) {
				const attributeValues = (0, import_castArray.default)(attributeValue);
				const elAttribute = el.getAttribute(attributeName);
				if (!isDefined(elAttribute) || !attributeValues.includes(elAttribute)) return false;
			}
			return true;
		})) return;
	}
	if (query && !query({
		...getEditorPlugin(editor, plugin),
		element: el
	})) return;
	if (!parse) if (isElement) parse = ({ type }) => ({ type });
	else if (isLeaf) parse = ({ type }) => ({ [type]: true });
	else return;
	const parsedNode = (() => {
		if (isSlateNode(el)) return {};
		return parse({
			...getEditorPlugin(editor, plugin),
			element: el,
			node: {}
		}) ?? {};
	})();
	const dataNodeProps = getDataNodeProps({
		editor,
		element: el,
		plugin
	});
	let node = {
		...parsedNode,
		...dataNodeProps
	};
	if (Object.keys(node).length === 0) return;
	getInjectedPlugins(editor, plugin).forEach((injectedPlugin) => {
		const res = injectedPlugin.parsers?.html?.deserializer?.parse?.({
			...getEditorPlugin(editor, plugin),
			element: el,
			node
		});
		if (res && !isSlateNode(el)) node = {
			...node,
			...res
		};
	});
	if (attributeNames) {
		const elementAttributes = {};
		const elementAttributeNames = el.getAttributeNames();
		for (const elementAttributeName of elementAttributeNames) if (attributeNames.includes(elementAttributeName)) elementAttributes[elementAttributeName] = el.getAttribute(elementAttributeName);
		if (Object.keys(elementAttributes).length > 0) node.attributes = elementAttributes;
	}
	return {
		...deserializer,
		node
	};
};
const pipeDeserializeHtmlElement = (editor, element) => {
	let result;
	[...editor.meta.pluginList].reverse().some((plugin) => {
		result = pluginDeserializeHtml(editor, plugin, { element });
		return !!result;
	});
	return result;
};
/** Deserialize HTML to Element. */
const htmlElementToElement = (editor, element, isSlate = false) => {
	const deserialized = pipeDeserializeHtmlElement(editor, element);
	if (deserialized) {
		const { node, withoutChildren } = deserialized;
		let descendants = node.children ?? deserializeHtmlNodeChildren(editor, element, isSlate);
		if (descendants.length === 0 || withoutChildren || isSlateVoid(element)) descendants = [{ text: "" }];
		return (0, import_dist.jsx)("element", node, descendants);
	}
};
const pipeDeserializeHtmlLeaf = (editor, element) => {
	let node = {};
	[...editor.meta.pluginList].reverse().forEach((plugin) => {
		const deserialized = pluginDeserializeHtml(editor, plugin, {
			deserializeLeaf: true,
			element
		});
		if (!deserialized) return;
		node = {
			...node,
			...deserialized.node
		};
	});
	return node;
};
/**
* Deserialize HTML to Descendant[] with marks on Text. Build the leaf from the
* leaf deserializers of each plugin.
*/
const htmlElementToLeaf = (editor, element) => {
	const node = pipeDeserializeHtmlLeaf(editor, element);
	return deserializeHtmlNodeChildren(editor, element).reduce((arr, child) => {
		if (!child) return arr;
		if (ElementApi.isElement(child)) {
			if (Object.keys(node).length > 0) mergeDeepToNodes({
				node: child,
				query: { filter: ([n]) => TextApi.isText(n) },
				source: node
			});
			arr.push(child);
		} else {
			const attributes = { ...node };
			if (TextApi.isText(child) && child.text) Object.keys(attributes).forEach((key) => {
				if (attributes[key] && child[key]) attributes[key] = child[key];
			});
			arr.push((0, import_dist.jsx)("text", attributes, child));
		}
		return arr;
	}, []);
};
/** Deserialize HTML text node to text. */
const htmlTextNodeToString = (node) => {
	if (isHtmlText(node)) {
		if (node.parentElement?.dataset.platePreventDeserialization) return "";
		return node.textContent || "";
	}
};
/** Check if a BR tag should be converted to an empty paragraph. */
const shouldBrBecomeEmptyParagraph = (node) => {
	if (node.nodeName !== "BR") return false;
	if (node.className === "Apple-interchange-newline") return false;
	const parent = node.parentElement;
	if (!parent) return false;
	if (parent.tagName === "P" || parent.tagName === "SPAN") return false;
	const hasAdjacentText = () => {
		let sibling = node.previousSibling;
		while (sibling) {
			if (sibling.nodeType === Node.TEXT_NODE && sibling.textContent?.trim()) return true;
			sibling = sibling.previousSibling;
		}
		sibling = node.nextSibling;
		while (sibling) {
			if (sibling.nodeType === Node.TEXT_NODE && sibling.textContent?.trim()) return true;
			sibling = sibling.nextSibling;
		}
		return false;
	};
	if (hasAdjacentText()) return false;
	return true;
};
/** Deserialize HTML element or child node. */
const deserializeHtmlNode = (editor) => (node) => {
	const textNode = htmlTextNodeToString(node);
	if (textNode) return textNode;
	if (!isHtmlElement(node)) return null;
	if (shouldBrBecomeEmptyParagraph(node)) return {
		children: [{ text: "" }],
		type: editor.getType("p")
	};
	if (node.nodeName === "BR" && node.className === "Apple-interchange-newline") return null;
	const breakLine = htmlBrToNewLine(node);
	if (breakLine) return breakLine;
	const fragment = htmlBodyToFragment(editor, node);
	if (fragment) return fragment;
	const element = htmlElementToElement(editor, node, isSlateNode(node));
	if (element) return element;
	return htmlElementToLeaf(editor, node);
};
/** Deserialize HTML element to fragment. */
const deserializeHtmlElement = (editor, element) => deserializeHtmlNode(editor)(element);
const parseHtmlDocument = (html) => new DOMParser().parseFromString(html, "text/html");
/** Convert HTML string into HTML element. */
const htmlStringToDOMNode = (rawHtml) => parseHtmlDocument(rawHtml).body;
/** Deserialize HTML element to a valid document fragment. */
const deserializeHtml = (editor, { collapseWhiteSpace: shouldCollapseWhiteSpace = true, defaultElementPlugin, element }) => {
	if (typeof element === "string") element = htmlStringToDOMNode(element);
	if (shouldCollapseWhiteSpace) element = collapseWhiteSpace(element);
	return normalizeDescendantsToDocumentFragment(editor, {
		defaultElementPlugin,
		descendants: deserializeHtmlElement(editor, element)
	});
};
/**
* Enables support for deserializing inserted content from HTML format to Slate
* format and serializing Slate content to HTML format.
*/
const HtmlPlugin = createSlatePlugin({ key: "html" }).extendApi(({ editor }) => ({ deserialize: bindFirst(deserializeHtml, editor) })).extend({ parser: {
	format: "text/html",
	deserialize: ({ api, data }) => {
		const document = parseHtmlDocument(data);
		return api.html.deserialize({ element: document.body });
	}
} });
const LengthPlugin = createTSlatePlugin({ key: "length" }).overrideEditor(({ editor, getOptions, tf: { apply } }) => {
	let isTrimming = false;
	let shouldTrimAgain = false;
	const deleteOverflow = (distance) => {
		const point = editor.selection?.focus;
		if (!point) return;
		const target = editor.api.before(point, {
			distance,
			unit: "character"
		}) ?? editor.api.start([]);
		if (!target) return;
		if (PathApi.equals(target.path, point.path)) {
			editor.tf.delete({ at: {
				anchor: target,
				focus: point
			} });
			return;
		}
		if (point.offset > 0) {
			editor.tf.delete({ at: {
				anchor: {
					offset: 0,
					path: point.path
				},
				focus: point
			} });
			return;
		}
		const block = editor.api.block({ at: point });
		if (block && block[1].length === 1 && editor.api.isEmpty(block[0])) {
			editor.tf.removeNodes({ at: block[1] });
			return;
		}
		const previous = editor.api.previous({
			at: point,
			match: TextApi.isText
		});
		if (previous) editor.tf.select(editor.api.end(previous[1]));
	};
	return { transforms: { apply(operation) {
		editor.tf.withoutNormalizing(() => {
			apply(operation);
			const options = getOptions();
			if (!options.maxLength) return;
			if (isTrimming) {
				shouldTrimAgain = true;
				return;
			}
			isTrimming = true;
			try {
				do {
					shouldTrimAgain = false;
					const overflowLength = editor.api.string([]).length - options.maxLength;
					if (overflowLength <= 0) return;
					deleteOverflow(overflowLength);
				} while (shouldTrimAgain);
			} finally {
				isTrimming = false;
				shouldTrimAgain = false;
			}
		});
	} } };
});
const NavigationFeedbackPluginKey = { key: "navigationFeedback" };
const NAVIGATION_FEEDBACK_TIMEOUT = /* @__PURE__ */ new WeakMap();
const NAVIGATION_FEEDBACK_PULSE = /* @__PURE__ */ new WeakMap();
const NAVIGATION_FEEDBACK_ATTRIBUTES = [
	"data-nav-cycle",
	"data-nav-highlight",
	"data-nav-pulse",
	"data-nav-target"
];
const clearNavigationPathRef = (target) => {
	target?.pathRef.unref();
};
const resolveNavigationFeedbackTarget = (target) => {
	const path = target?.pathRef.current;
	if (!target || !path) return null;
	const { pathRef: _pathRef, ...rest } = target;
	return {
		...rest,
		path
	};
};
const getNavigationElement = (editor, target) => {
	const node = NodeApi.get(editor, target.path);
	if (!node) return;
	try {
		return editor.api.toDOMNode(node);
	} catch {
		return;
	}
};
const clearNavigationElement = (editor, target) => {
	if (!target) return;
	const element = getNavigationElement(editor, target);
	if (!element) return;
	for (const attribute of NAVIGATION_FEEDBACK_ATTRIBUTES) element.removeAttribute(attribute);
	element.style.removeProperty("--plate-nav-feedback-duration");
};
const setNavigationElement = (editor, target) => {
	const element = getNavigationElement(editor, target);
	if (!element) return;
	element.setAttribute("data-nav-cycle", String(target.cycle));
	element.setAttribute("data-nav-highlight", target.variant);
	element.setAttribute("data-nav-pulse", String(target.pulse));
	element.setAttribute("data-nav-target", "true");
	element.style.setProperty("--plate-nav-feedback-duration", `${target.duration}ms`);
};
const clearNavigationTimeout = (editor) => {
	const timeoutId = NAVIGATION_FEEDBACK_TIMEOUT.get(editor);
	if (timeoutId) {
		clearTimeout(timeoutId);
		NAVIGATION_FEEDBACK_TIMEOUT.delete(editor);
	}
};
const nextPulse = (editor) => {
	const pulse = (NAVIGATION_FEEDBACK_PULSE.get(editor) ?? 0) + 1;
	NAVIGATION_FEEDBACK_PULSE.set(editor, pulse);
	return pulse;
};
const clearNavigationFeedbackTarget = (editor, pulse) => {
	const storedTarget = editor.getOption(NavigationFeedbackPluginKey, "activeTarget");
	const activeTarget = resolveNavigationFeedbackTarget(storedTarget);
	if (!storedTarget) return false;
	if (pulse !== void 0 && storedTarget.pulse !== pulse) return false;
	clearNavigationTimeout(editor);
	clearNavigationElement(editor, activeTarget);
	clearNavigationPathRef(storedTarget);
	editor.setOption(NavigationFeedbackPluginKey, "activeTarget", null);
	return true;
};
const flashTarget = (editor, { duration, target, variant = "navigated" }) => {
	if (!editor.api.node(target.path)) return false;
	const pulse = nextPulse(editor);
	const timeoutMs = duration ?? editor.getOption(NavigationFeedbackPluginKey, "duration") ?? 800;
	const previousTarget = editor.getOption(NavigationFeedbackPluginKey, "activeTarget");
	clearNavigationTimeout(editor);
	clearNavigationElement(editor, resolveNavigationFeedbackTarget(previousTarget));
	clearNavigationPathRef(previousTarget);
	const pathRef = editor.api.pathRef(target.path);
	const activeTarget = {
		cycle: pulse % 2,
		duration: timeoutMs,
		pathRef,
		pulse,
		type: target.type,
		variant
	};
	editor.setOption(NavigationFeedbackPluginKey, "activeTarget", activeTarget);
	setNavigationElement(editor, resolveNavigationFeedbackTarget(activeTarget) ?? {
		cycle: activeTarget.cycle,
		duration: activeTarget.duration,
		path: target.path,
		pulse: activeTarget.pulse,
		type: activeTarget.type,
		variant: activeTarget.variant
	});
	const timeoutId = setTimeout(() => {
		clearNavigationFeedbackTarget(editor, pulse);
	}, timeoutMs);
	NAVIGATION_FEEDBACK_TIMEOUT.set(editor, timeoutId);
	return true;
};
const getScrollTarget = (editor, { scrollTarget, select, target }) => {
	if (scrollTarget) return scrollTarget;
	if (select && "focus" in select && select.focus) return select.focus;
	if (select && "anchor" in select && select.anchor) return select.anchor;
	if (select && "path" in select) return select;
	return editor.api.start(target.path);
};
const navigate = (editor, { flash, focus = true, scroll = true, scrollTarget, select, target }) => {
	if (!editor.api.node(target.path)) return false;
	if (select) if ("focus" in select) editor.tf.select(select);
	else editor.tf.select({
		anchor: select,
		focus: select
	});
	if (focus) editor.tf.focus();
	if (scroll) {
		const point = getScrollTarget(editor, {
			flash,
			focus,
			scroll,
			scrollTarget,
			select,
			target
		});
		if (point) editor.api.scrollIntoView(point);
	}
	if (flash !== false) flashTarget(editor, {
		duration: flash?.duration,
		target,
		variant: flash?.variant
	});
	return true;
};
const NavigationFeedbackPlugin = createTSlatePlugin({
	key: "navigationFeedback",
	options: {
		activeTarget: null,
		duration: 1600
	}
}).extendEditorApi(({ editor }) => {
	const getActiveTarget = () => {
		const storedTarget = editor.getOption(NavigationFeedbackPluginKey, "activeTarget");
		const activeTarget = resolveNavigationFeedbackTarget(storedTarget);
		if (!activeTarget && storedTarget) {
			clearNavigationFeedbackTarget(editor);
			return null;
		}
		return activeTarget;
	};
	return { navigation: {
		activeTarget: getActiveTarget,
		clear: () => clearNavigationFeedbackTarget(editor),
		isTarget: (path) => {
			const activeTarget = getActiveTarget();
			return !!activeTarget && PathApi.equals(activeTarget.path, path);
		}
	} };
}).extendEditorTransforms(({ editor }) => ({ navigation: {
	clear: () => clearNavigationFeedbackTarget(editor),
	flashTarget: (options) => flashTarget(editor, options),
	navigate: (options) => navigate(editor, options)
} }));
const now = () => globalThis.performance?.now() ?? Date.now();
/** Enables support for inserting nodes with an id key. */
const withNodeId = ({ editor, getOptions, tf: { apply, insertNode, insertNodes } }) => {
	const idPropsCreator = () => ({ [getOptions().idKey ?? ""]: getOptions().idCreator() });
	const filterNode = (nodeEntry) => {
		const { filter, filterText } = getOptions();
		return filter(nodeEntry) && (!filterText || nodeEntry[0]?.type !== void 0);
	};
	const collectDuplicateCandidateIds = ({ disableInsertOverrides, idKey, nodeEntry, query }) => {
		const duplicateCandidateIds = /* @__PURE__ */ new Set();
		const collectNodeIds = (entry) => {
			const [entryNode, path] = entry;
			if (queryNode(entry, query)) {
				if (entryNode[idKey] !== void 0) duplicateCandidateIds.add(entryNode[idKey]);
				if (!disableInsertOverrides && isDefined(entryNode._id)) duplicateCandidateIds.add(entryNode._id);
			}
			const children = entryNode.children;
			if (!children) return;
			children.forEach((child, index) => {
				collectNodeIds([child, [...path, index]]);
			});
		};
		collectNodeIds(nodeEntry);
		return duplicateCandidateIds;
	};
	const collectExistingEditorIds = ({ duplicateCandidateIds, idKey }) => {
		if (duplicateCandidateIds.size === 0) return /* @__PURE__ */ new Set();
		const existingIds = /* @__PURE__ */ new Set();
		const start = now();
		let visitedCount = 0;
		for (const [entryNode] of NodeApi.nodes(editor)) {
			visitedCount += 1;
			const id = entryNode?.[idKey];
			if (id === void 0 || !duplicateCandidateIds.has(id)) continue;
			existingIds.add(id);
			if (existingIds.size === duplicateCandidateIds.size) break;
		}
		getOptions().onDuplicateIdScan?.({
			candidateCount: duplicateCandidateIds.size,
			duration: now() - start,
			existingCount: existingIds.size,
			visitedCount
		});
		return existingIds;
	};
	return { transforms: {
		apply(operation) {
			const { allow, disableInsertOverrides, exclude, idCreator, idKey = "", reuseId } = getOptions();
			const query = {
				allow,
				exclude,
				filter: filterNode
			};
			if (operation.type === "insert_node") {
				const node = (0, import_cloneDeep.default)(operation.node);
				const existingIds = collectExistingEditorIds({
					duplicateCandidateIds: collectDuplicateCandidateIds({
						disableInsertOverrides,
						idKey,
						nodeEntry: [node, operation.path],
						query
					}),
					idKey
				});
				const hasIdInEditor = (id) => existingIds.has(id);
				const normalizeInsertedNode = (nodeEntry) => {
					const [entryNode, path] = nodeEntry;
					if (queryNode(nodeEntry, query)) {
						if (entryNode[idKey] !== void 0 && hasIdInEditor(entryNode[idKey])) delete entryNode[idKey];
						if (entryNode[idKey] === void 0) Object.assign(entryNode, idPropsCreator());
						if (!disableInsertOverrides && isDefined(entryNode._id)) {
							const id = entryNode._id;
							delete entryNode._id;
							if (!hasIdInEditor(id)) entryNode[idKey] = id;
						}
					}
					const children = entryNode.children;
					if (!children) return;
					children.forEach((child, index) => {
						normalizeInsertedNode([child, [...path, index]]);
					});
				};
				normalizeInsertedNode([node, operation.path]);
				return apply({
					...operation,
					node
				});
			}
			if (operation.type === "split_node") {
				const node = operation.properties;
				let id = operation.properties[idKey];
				if (queryNode([node, operation.path], query)) {
					/**
					* Create a new id if:
					*
					* - The id in the new node is already being used in the editor or,
					* - The node has no id
					*/
					if (!reuseId || id === void 0 || editor.api.some({
						at: [],
						match: { [idKey]: id }
					})) id = idCreator();
					return apply({
						...operation,
						properties: {
							...operation.properties,
							[idKey]: id
						}
					});
				}
				if (id) delete operation.properties[idKey];
			}
			return apply(operation);
		},
		insertNode(node) {
			const { disableInsertOverrides, idKey = "" } = getOptions();
			if (!disableInsertOverrides && node[idKey]) {
				if (!Object.isExtensible(node)) node = (0, import_cloneDeep.default)(node);
				node._id = node[idKey];
			}
			insertNode(node);
		},
		insertNodes(_nodes, options) {
			const nodes = (0, import_castArray.default)(_nodes).filter((node) => !!node);
			if (nodes.length === 0) return;
			const { disableInsertOverrides, idKey = "" } = getOptions();
			insertNodes(nodes.map((node) => {
				if (!disableInsertOverrides && node[idKey]) {
					if (!Object.isExtensible(node)) node = (0, import_cloneDeep.default)(node);
					node._id = node[idKey];
				}
				return node;
			}), options);
		}
	} };
};
const defaultNodeIdFilter = () => true;
const isDefaultNodeIdFastPath = ({ allow, exclude, filter, filterInline = true, filterText = true }) => allow === void 0 && exclude === void 0 && (filter === void 0 || filter === defaultNodeIdFilter) && filterInline && filterText;
const isBlockCandidate = (node, isBlock) => ElementApi.isElement(node) && (isBlock ? isBlock(node) : node.inline !== true);
const shouldAssignNodeId = (entry, options = {}) => {
	const { allow, exclude, filter = () => true, filterInline = true, filterText = true, isBlock, idKey = "id" } = options;
	const [node, path] = entry;
	return !node[idKey] && queryNode([node, path], {
		allow,
		exclude,
		filter: (nextEntry) => {
			const [entryNode] = nextEntry;
			if (filterText && !ElementApi.isElement(entryNode)) return false;
			if (filterInline && ElementApi.isElement(entryNode) && !(isBlock ? isBlock(entryNode) : entryNode.inline !== true)) return false;
			return filter(nextEntry);
		}
	});
};
const resolveInitialValueIds = (options) => {
	if (options.initialValueIds !== void 0) return options.initialValueIds;
	if (options.normalizeInitialValue === null) return false;
	if (options.normalizeInitialValue === true) return "always";
	return "if-needed";
};
/**
* Normalize node IDs in a value without using editor operations. This is a pure
* function that returns the normalized value and preserves references for
* unchanged branches.
*/
const normalizeNodeIdRuntime = (value, options = {}) => {
	const { idCreator = () => nanoid(10), idKey = "id" } = options;
	if (isDefaultNodeIdFastPath(options)) {
		const normalizeNodeFast = (node) => {
			if (!ElementApi.isElement(node)) return node;
			if (!isBlockCandidate(node, options.isBlock)) return node;
			let nextChildren;
			node.children.forEach((child, index) => {
				const nextChild = normalizeNodeFast(child);
				if (nextChild !== child) {
					if (!nextChildren) nextChildren = [...node.children];
					nextChildren[index] = nextChild;
				}
			});
			if (!node[idKey]) return {
				...node,
				...nextChildren ? { children: nextChildren } : {},
				[idKey]: idCreator()
			};
			if (nextChildren) return {
				...node,
				children: nextChildren
			};
			return node;
		};
		let valueChanged$1 = false;
		const nextValue$1 = value.map((node) => {
			const nextNode = normalizeNodeFast(node);
			if (nextNode !== node) valueChanged$1 = true;
			return nextNode;
		});
		return valueChanged$1 ? nextValue$1 : value;
	}
	const normalizeNode = (node, path) => {
		let nextNode = node;
		let childrenChanged = false;
		if (shouldAssignNodeId([node, path], options)) nextNode = {
			...node,
			[idKey]: idCreator()
		};
		if (ElementApi.isElement(node)) {
			const nextChildren = node.children.map((child, index) => {
				const nextChild = normalizeNode(child, [...path, index]);
				if (nextChild !== child) childrenChanged = true;
				return nextChild;
			});
			if (childrenChanged) nextNode = nextNode === node ? {
				...node,
				children: nextChildren
			} : {
				...nextNode,
				children: nextChildren
			};
		}
		return nextNode;
	};
	let valueChanged = false;
	const nextValue = value.map((node, index) => {
		const nextNode = normalizeNode(node, [index]);
		if (nextNode !== node) valueChanged = true;
		return nextNode;
	});
	return valueChanged ? nextValue : value;
};
const normalizeNodeId = (value, options = {}) => normalizeNodeIdRuntime(value, options);
const normalizeNodeIdWithEditor = (editor, value, options = {}) => normalizeNodeIdRuntime(value, {
	...options,
	isBlock: editor.api.isBlock
});
/** @see {@link withNodeId} */
const NodeIdPlugin = createTSlatePlugin({
	key: "nodeId",
	options: {
		filterInline: true,
		filterText: true,
		idKey: "id",
		filter: defaultNodeIdFilter,
		idCreator: () => nanoid(10)
	}
}).extend(({ getOptions }) => ({ node: { isMetadataProp: ({ key }) => key === (getOptions().idKey ?? "id") } })).extendTransforms(({ editor, getOptions }) => ({ normalize() {
	const options = getOptions();
	const { idCreator, idKey } = options;
	const updates = [];
	if (isDefaultNodeIdFastPath({
		...options,
		isBlock: editor.api.isBlock
	})) {
		const path = [];
		const visitFast = (node) => {
			if (!ElementApi.isElement(node)) return;
			if (!isBlockCandidate(node, editor.api.isBlock)) return;
			if (!node[idKey]) updates.push({
				at: [...path],
				props: { [idKey]: idCreator() }
			});
			node.children.forEach((child, index) => {
				path.push(index);
				visitFast(child);
				path.pop();
			});
		};
		editor.children.forEach((node, index) => {
			path.push(index);
			visitFast(node);
			path.pop();
		});
		if (updates.length === 0) return;
		editor.tf.withoutSaving(() => {
			editor.tf.setNodesBatch(updates);
		});
		return;
	}
	const addNodeId = (entry) => {
		const [node, path] = entry;
		if (shouldAssignNodeId(entry, {
			...options,
			isBlock: editor.api.isBlock
		})) updates.push({
			at: path,
			props: { [idKey]: idCreator() }
		});
		if (ElementApi.isElement(node)) node.children.forEach((child, index) => {
			addNodeId([child, [...path, index]]);
		});
	};
	editor.children.forEach((node, index) => {
		addNodeId([node, [index]]);
	});
	if (updates.length === 0) return;
	editor.tf.withoutSaving(() => {
		editor.tf.setNodesBatch(updates);
	});
} })).extend({ transformInitialValue: ({ editor, getOptions, value }) => {
	const options = getOptions();
	const { idKey = "id" } = options;
	const initialValueIds = resolveInitialValueIds(options);
	if (initialValueIds === false) return value;
	if (initialValueIds === "if-needed") {
		const firstNode = value[0];
		const lastNode = value.at(-1);
		if (firstNode?.[idKey] && lastNode?.[idKey]) return value;
	}
	return normalizeNodeIdWithEditor(editor, value, options);
} }).overrideEditor(withNodeId);
const pipeOnNodeChange = (editor, node, prevNode, operation) => {
	return editor.meta.pluginCache.handlers.onNodeChange.some((key) => {
		const plugin = editor.getPlugin({ key });
		if (!plugin || editor.dom?.readOnly) return false;
		const handler = plugin.handlers?.onNodeChange;
		if (!handler) return false;
		const shouldTreatEventAsHandled = handler({
			editor,
			node,
			operation,
			plugin,
			prevNode
		});
		if (shouldTreatEventAsHandled != null) return shouldTreatEventAsHandled;
		return false;
	});
};
const pipeOnTextChange = (editor, node, text, prevText, operation) => {
	return editor.meta.pluginCache.handlers.onTextChange.some((key) => {
		const plugin = editor.getPlugin({ key });
		if (!plugin || editor.dom?.readOnly) return false;
		const handler = plugin.handlers?.onTextChange;
		if (!handler) return false;
		const shouldTreatEventAsHandled = handler({
			editor,
			node,
			operation,
			plugin,
			prevText,
			text
		});
		if (shouldTreatEventAsHandled != null) return shouldTreatEventAsHandled;
		return false;
	});
};
const DEFAULT = {
	handlers: true,
	inject: true,
	transformInitialValue: false,
	render: true
};
/**
* Check if a plugin feature is disabled in read-only mode based on editOnly
* configuration.
*
* @param plugin The plugin to check
* @param isReadOnly Whether the editor is in read-only mode
* @param feature The feature to check ('render' | 'handlers' | 'inject' |
*   'transformInitialValue')
* @returns True if the feature should be disabled
*/
const isEditOnly = (readOnly, plugin, feature) => {
	if (!readOnly) return false;
	const resolvedFeature = feature === "normalizeInitialValue" ? "transformInitialValue" : feature;
	if (plugin.editOnly === true) return DEFAULT[resolvedFeature];
	if (typeof plugin.editOnly === "object") {
		if (plugin.editOnly[resolvedFeature] !== void 0) return plugin.editOnly[resolvedFeature];
		if (resolvedFeature === "transformInitialValue") return plugin.editOnly.normalizeInitialValue ?? DEFAULT.transformInitialValue;
		return DEFAULT[resolvedFeature];
	}
	return false;
};
/** Transform initial value from editor plugins before the editor is ready. */
const pipeTransformInitialValue = (editor) => {
	const value = editor.meta.isNormalizing;
	editor.meta.isNormalizing = true;
	editor.meta.pluginCache.transformInitialValue.forEach((key) => {
		const p = editor.getPlugin({ key });
		if (isEditOnly(editor.dom.readOnly, p, "transformInitialValue")) return;
		if (!p.transformInitialValue && !p.normalizeInitialValue) return;
		const ctx = {
			...getEditorPlugin(editor, p),
			value: editor.children
		};
		if (p.transformInitialValue) {
			const nextValue$1 = p.transformInitialValue(ctx);
			if (nextValue$1 === void 0) throw new Error(`Plugin "${key}" transformInitialValue must return the next value.`);
			editor.children = nextValue$1;
			return;
		}
		const nextValue = p.normalizeInitialValue?.(ctx);
		if (nextValue !== void 0) editor.children = nextValue;
	});
	editor.meta.isNormalizing = value;
};
const init = (editor, { autoSelect, selection, shouldNormalizeEditor, value, onReady }) => {
	const onValueLoaded = (isAsync = false) => {
		if (!editor.children || editor.children?.length === 0) editor.children = editor.api.create.value();
		if (selection) editor.selection = selection;
		else if (autoSelect) {
			const target = (autoSelect === "start" ? "start" : "end") === "start" ? editor.api.start([]) : editor.api.end([]);
			editor.tf.select(target);
		}
		if (editor.children.length > 0) pipeTransformInitialValue(editor);
		if (shouldNormalizeEditor) editor.tf.normalize({ force: true });
		if (onReady) onReady({
			editor,
			isAsync,
			value: editor.children
		});
	};
	if (value === null) onValueLoaded();
	else if (typeof value === "string") {
		editor.children = editor.api.html.deserialize({ element: value });
		onValueLoaded();
	} else if (typeof value === "function") {
		const result = value(editor);
		if (result && typeof result.then === "function") result.then((resolvedValue) => {
			editor.children = resolvedValue;
			onValueLoaded(true);
		});
		else {
			editor.children = result;
			onValueLoaded();
		}
	} else if (value) {
		editor.children = value;
		onValueLoaded();
	} else onValueLoaded();
};
/**
* Exits the current block structure by creating a new block next to the
* appropriate ancestor.
*
* This function automatically determines the exit point by finding the first
* ancestor that doesn't have strict sibling constraints (`isStrictSiblings:
* false`), allowing standard text blocks to be inserted as siblings.
*
* For example:
*
* - In `column_group > column > codeblock > codeline`, exits after `codeblock`,
*   then after `column_group`
* - In `table > tr > td > p`, exits after `table`
*/
const insertExitBreak = (editor, { match, reverse } = {}) => {
	if (!editor.selection || !editor.api.isCollapsed()) return;
	const block = editor.api.block();
	if (!block) return;
	const ancestorPath = editor.api.above({
		at: block[1],
		match: combineMatchOptions(editor, (n, p) => p.length === 1 || p.length > 1 && !!n.type && !getPluginByType(editor, n.type)?.node.isStrictSiblings, { match })
	})?.[1] ?? block[1];
	const targetPath = reverse ? ancestorPath : PathApi.next(ancestorPath);
	if (!targetPath) return;
	editor.tf.insertNodes(editor.api.create.block(), {
		at: targetPath,
		select: true
	});
	return true;
};
/**
* Lift the current block out of the nearest matching ancestor container.
*
* This unwraps only the current block and splits the ancestor around it when
* needed, so one keypress changes one structural level instead of exploding the
* whole container.
*/
const liftBlock = (editor, { at, match } = {}) => {
	const block = editor.api.block({ at });
	if (!block || !match) return;
	const [, blockPath] = block;
	if (!editor.api.above({
		at: blockPath,
		match: combineMatchOptions(editor, (_node, path) => path.length < blockPath.length, { match })
	})) return;
	editor.tf.unwrapNodes({
		at: blockPath,
		match,
		split: true
	});
	return true;
};
/**
* Reset the current block to a paragraph, removing all properties except the
* configured node id key and type.
*/
const resetBlock = (editor, { at } = {}) => {
	const entry = editor.api.block({ at });
	if (!entry?.[0]) return;
	const [block, path] = entry;
	const idKey = editor.getOptions(NodeIdPlugin).idKey ?? "id";
	editor.tf.withoutNormalizing(() => {
		const { type, ...otherProps } = NodeApi.extractProps(block);
		delete otherProps[idKey];
		Object.keys(otherProps).forEach((key) => {
			editor.tf.unsetNodes(key, { at: path });
		});
		const paragraphType = editor.getType(BaseParagraphPlugin.key);
		if (block.type !== paragraphType) editor.tf.setNodes({ type: paragraphType }, { at: path });
	});
	return true;
};
const setValue = (editor, value) => {
	let children = value;
	if (typeof value === "string") children = editor.api.html.deserialize({ element: value });
	else if (!value || value.length === 0) children = editor.api.create.value();
	editor.tf.replaceNodes(children, {
		at: [],
		children: true
	});
};
const NOOP_ON_NODE_CHANGE = () => {};
const NOOP_ON_TEXT_CHANGE = () => {};
const isElementStateEmpty = (editor, element) => {
	const props = NodeApi.extractProps(element);
	return Object.entries(props).every(([key, value]) => {
		if (key === "type") return true;
		return editor.meta.pluginCache.node.isMetadataProp.some((pluginKey) => {
			const plugin = editor.plugins[pluginKey];
			return plugin.node.isMetadataProp?.({
				...getEditorPlugin(editor, plugin),
				key,
				node: element,
				value
			});
		});
	});
};
/** Opinionated extension of slate default behavior. */
const SlateExtensionPlugin = createTSlatePlugin({
	api: { redecorate: () => {} },
	key: "slateExtension",
	options: {
		onNodeChange: NOOP_ON_NODE_CHANGE,
		onTextChange: NOOP_ON_TEXT_CHANGE
	}
}).extendEditorApi(({ editor }) => ({ isElementStateEmpty: bindFirst(isElementStateEmpty, editor) })).extendEditorTransforms(({ editor, getOption, tf }) => {
	const apply = tf?.apply ?? editor.tf.apply;
	return {
		init: bindFirst(init, editor),
		insertExitBreak: bindFirst(insertExitBreak, editor),
		liftBlock: bindFirst(liftBlock, editor),
		resetBlock: bindFirst(resetBlock, editor),
		setValue: bindFirst(setValue, editor),
		apply(operation) {
			const hasNodeHandlers = editor.meta.pluginCache.handlers.onNodeChange.length > 0 || getOption("onNodeChange") !== NOOP_ON_NODE_CHANGE;
			const hasTextHandlers = editor.meta.pluginCache.handlers.onTextChange.length > 0 || getOption("onTextChange") !== NOOP_ON_TEXT_CHANGE;
			if (!hasNodeHandlers && !hasTextHandlers) {
				apply(operation);
				return;
			}
			let prevNode;
			let node;
			let prevText;
			let text;
			let parentNode;
			if (OperationApi.isNodeOperation(operation) && hasNodeHandlers) switch (operation.type) {
				case "insert_node":
					prevNode = operation.node;
					node = operation.node;
					break;
				case "merge_node":
				case "move_node":
				case "set_node":
				case "split_node":
					prevNode = NodeApi.get(editor, operation.path);
					break;
				case "remove_node":
					prevNode = operation.node;
					node = operation.node;
			}
			else if (OperationApi.isTextOperation(operation) && hasTextHandlers) {
				const parentPath = PathApi.parent(operation.path);
				parentNode = NodeApi.get(editor, parentPath);
				prevText = NodeApi.get(editor, operation.path).text;
			}
			apply(operation);
			if (OperationApi.isNodeOperation(operation) && hasNodeHandlers) {
				switch (operation.type) {
					case "insert_node":
					case "remove_node": break;
					case "merge_node": {
						const prevPath = PathApi.previous(operation.path);
						if (prevPath) node = NodeApi.get(editor, prevPath);
						break;
					}
					case "move_node":
						node = NodeApi.get(editor, operation.newPath);
						break;
					case "set_node":
						node = NodeApi.get(editor, operation.path);
						break;
					case "split_node": node = NodeApi.get(editor, operation.path);
				}
				if (!node) node = prevNode;
				if (!pipeOnNodeChange(editor, node, prevNode, operation)) getOption("onNodeChange")({
					editor,
					node,
					operation,
					prevNode
				});
			}
			if (OperationApi.isTextOperation(operation) && hasTextHandlers) {
				const textNodeAfter = NodeApi.get(editor, operation.path);
				if (textNodeAfter) text = textNodeAfter.text;
				if (!pipeOnTextChange(editor, parentNode, text, prevText, operation)) getOption("onTextChange")({
					editor,
					node: parentNode,
					operation,
					prevText,
					text
				});
			}
		}
	};
});
const isInlineNode = (editor) => (node) => TextApi.isText(node) || ElementApi.isElement(node) && editor.api.isInline(node);
const makeBlockLazy = (type) => () => ({
	children: [],
	type
});
const hasDifferentChildNodes = (descendants, isInline) => descendants.some((descendant, index, arr) => {
	const prevDescendant = arr[index - 1];
	if (index !== 0) return isInline(descendant) !== isInline(prevDescendant);
	return false;
});
/**
* Handles 3rd constraint: "Block nodes can only contain other blocks, or inline
* and text nodes."
*
* At the root, inline and text nodes are always wrapped in the default block,
* since the document root can only contain blocks.
*/
const normalizeDifferentNodeTypes = (descendants, isInline, makeDefaultBlock, forceWrapInline) => {
	const shouldWrapInlines = forceWrapInline || hasDifferentChildNodes(descendants, isInline);
	const { fragment } = descendants.reduce((memo, node) => {
		if (shouldWrapInlines && isInline(node)) {
			let block = memo.precedingBlock;
			if (!block) {
				block = makeDefaultBlock();
				memo.precedingBlock = block;
				memo.fragment.push(block);
			}
			block.children.push(node);
		} else {
			memo.fragment.push(node);
			memo.precedingBlock = null;
		}
		return memo;
	}, {
		fragment: [],
		precedingBlock: null
	});
	return fragment;
};
/**
* Handles 1st constraint: "All Element nodes must contain at least one Text
* descendant."
*/
const normalizeEmptyChildren = (descendants) => {
	if (descendants.length === 0) return [{ text: "" }];
	return descendants;
};
const normalize = (descendants, isInline, makeDefaultBlock, isRoot) => {
	descendants = normalizeEmptyChildren(descendants);
	descendants = normalizeDifferentNodeTypes(descendants, isInline, makeDefaultBlock, isRoot);
	descendants = descendants.map((node) => {
		if (ElementApi.isElement(node)) return {
			...node,
			children: normalize(node.children, isInline, makeDefaultBlock, false)
		};
		return node;
	});
	return descendants;
};
/** Normalize the descendants to a valid document fragment. */
const normalizeDescendantsToDocumentFragment = (editor, { defaultElementPlugin = BaseParagraphPlugin, descendants }) => {
	return normalize(descendants, isInlineNode(editor), makeBlockLazy(editor.getType(defaultElementPlugin.key)), true);
};
/** Is the plugin disabled by another plugin. */
const pipeInsertDataQuery = (editor, plugins, options) => plugins.every((p) => {
	const query = p.parser?.query;
	return !query || query({
		...getEditorPlugin(editor, p),
		...options
	});
});
const ParserPlugin = createSlatePlugin({ key: "parser" }).overrideEditor(({ editor, tf: { insertData } }) => ({ transforms: { insertData(dataTransfer) {
	if ([...editor.meta.pluginList].reverse().some((plugin) => {
		const parser = plugin.parser;
		if (!parser) return false;
		const injectedPlugins = getInjectedPlugins(editor, plugin);
		const { deserialize, format, mimeTypes } = parser;
		if (!format && !mimeTypes) return false;
		const mimeTypeList = mimeTypes || (Array.isArray(format) ? format : format ? [format] : []).map((fmt) => fmt.includes("/") ? fmt : `text/${fmt}`);
		for (const mimeType of mimeTypeList) {
			let data = dataTransfer.getData(mimeType);
			if (mimeType !== "Files" && !data || mimeType === "Files" && dataTransfer.files.length === 0) continue;
			if (!pipeInsertDataQuery(editor, injectedPlugins, {
				data,
				dataTransfer,
				mimeType
			})) continue;
			data = pipeTransformData(editor, injectedPlugins, {
				data,
				dataTransfer,
				mimeType
			});
			let fragment = deserialize?.({
				...getEditorPlugin(editor, plugin),
				data,
				dataTransfer,
				mimeType
			});
			if (!fragment?.length) continue;
			fragment = pipeTransformFragment(editor, injectedPlugins, {
				data,
				dataTransfer,
				fragment,
				mimeType
			});
			if (fragment.length === 0) continue;
			pipeInsertFragment(editor, injectedPlugins, {
				data,
				dataTransfer,
				fragment,
				mimeType
			});
			return true;
		}
		return false;
	})) return;
	insertData(dataTransfer);
} } }));
const createCachedGetter = (compute) => {
	let hasValue = false;
	let value;
	return () => {
		if (!hasValue) {
			value = compute();
			hasValue = true;
		}
		return value;
	};
};
const createSelectionContext = ({ editor }) => {
	const { selection } = editor;
	const isCollapsed = !!selection && editor.api.isCollapsed();
	const getBlockStartRange = createCachedGetter(() => {
		if (!selection) return;
		return editor.api.range("start", selection);
	});
	const getBlockStartText = createCachedGetter(() => {
		const range = getBlockStartRange();
		return range ? editor.api.string(range) : void 0;
	});
	return {
		editor,
		getBlockEntry: createCachedGetter(() => {
			if (!selection) return;
			return editor.api.block({ at: selection });
		}),
		getBlockStartRange,
		getBlockStartText,
		getBlockTextBeforeSelection: createCachedGetter(() => getBlockStartText() ?? ""),
		getCharAfter: createCachedGetter(() => {
			if (!selection || !isCollapsed) return;
			const afterPoint = editor.api.after(selection, {
				distance: 1,
				unit: "character"
			});
			if (!afterPoint) return;
			return editor.api.string({
				anchor: selection.anchor,
				focus: afterPoint
			}) || void 0;
		}),
		getCharBefore: createCachedGetter(() => {
			if (!selection || !isCollapsed) return;
			const beforePoint = editor.api.before(selection, {
				distance: 1,
				unit: "character"
			});
			if (!beforePoint) return;
			return editor.api.string({
				anchor: beforePoint,
				focus: selection.anchor
			}) || void 0;
		}),
		isCollapsed
	};
};
const isTriggerMatch = (trigger, text) => Array.isArray(trigger) ? trigger.includes(text) : trigger === text;
const InputRulesPlugin = createTSlatePlugin({
	editOnly: true,
	key: "inputRules"
}).overrideEditor(({ editor, tf: { insertBreak, insertData, insertText } }) => ({ transforms: {
	insertBreak() {
		const selectionContext = createSelectionContext({ editor });
		let handled = false;
		for (const rule of editor.meta.inputRules.insertBreak) {
			const context = {
				cause: "insertBreak",
				insertBreak,
				pluginKey: rule.pluginKey,
				...selectionContext
			};
			if (rule.enabled?.(context) === false) continue;
			const match = rule.resolve ? rule.resolve(context) : true;
			if (match === void 0) continue;
			if (rule.apply(context, match) !== false) {
				handled = true;
				break;
			}
		}
		if (handled) return;
		insertBreak();
	},
	insertData(data) {
		const text = data.getData("text/plain") || null;
		const selectionContext = createSelectionContext({ editor });
		let handled = false;
		for (const rule of editor.meta.inputRules.insertData) {
			const context = {
				cause: "insertData",
				data,
				insertData,
				pluginKey: rule.pluginKey,
				text,
				...selectionContext
			};
			if (rule.enabled?.(context) === false) continue;
			if (rule.mimeTypes && rule.mimeTypes.length > 0 && !rule.mimeTypes.some((type) => !!context.data.getData(type))) continue;
			const match = rule.resolve ? rule.resolve(context) : true;
			if (match === void 0) continue;
			if (rule.apply(context, match) !== false) {
				handled = true;
				break;
			}
		}
		if (handled) return;
		insertData(data);
	},
	insertText(text, options) {
		const rules = editor.meta.inputRules.insertText.byTrigger[text] ?? [];
		const selectionContext = createSelectionContext({ editor });
		let handled = false;
		for (const rule of rules) {
			const context = {
				cause: "insertText",
				insertText,
				options,
				pluginKey: rule.pluginKey,
				text,
				...selectionContext
			};
			if (!isTriggerMatch(rule.trigger, context.text)) continue;
			if (rule.enabled?.(context) === false) continue;
			const match = rule.resolve ? rule.resolve(context) : true;
			if (match === void 0) continue;
			if (rule.apply(context, match) !== false) {
				handled = true;
				break;
			}
		}
		if (handled) return;
		insertText(text, options);
	}
} }));
const getCorePlugins = ({ affinity, chunking, maxLength, navigationFeedback, nodeId, plugins = [] }) => {
	let resolvedNodeId = nodeId;
	if (process.env.NODE_ENV === "test" && nodeId === void 0) resolvedNodeId = false;
	let corePlugins = [
		DebugPlugin,
		SlateExtensionPlugin,
		DOMPlugin,
		NavigationFeedbackPlugin.configure({
			enabled: navigationFeedback !== false,
			options: typeof navigationFeedback === "boolean" ? void 0 : navigationFeedback
		}),
		HistoryPlugin,
		InputRulesPlugin,
		OverridePlugin,
		ParserPlugin,
		maxLength ? LengthPlugin.configure({ options: { maxLength } }) : LengthPlugin,
		HtmlPlugin,
		AstPlugin,
		NodeIdPlugin.configure({
			enabled: resolvedNodeId !== false,
			options: resolvedNodeId === false ? void 0 : resolvedNodeId
		}),
		AffinityPlugin.configure({ enabled: affinity }),
		BaseParagraphPlugin,
		ChunkingPlugin.configure({
			enabled: chunking !== false,
			options: typeof chunking === "boolean" ? void 0 : chunking
		})
	];
	const customPluginsMap = new Map(plugins.map((plugin) => [plugin.key, plugin]));
	corePlugins = corePlugins.map((corePlugin) => {
		const customPlugin = customPluginsMap.get(corePlugin.key);
		if (customPlugin) {
			const index = plugins.findIndex((p) => p.key === corePlugin.key);
			if (index !== -1) plugins.splice(index, 1);
			return customPlugin;
		}
		return corePlugin;
	});
	return corePlugins;
};
/**
* Applies Plate enhancements to an editor instance (non-React version).
*
* @remarks
*   This function supports server-side usage as it doesn't include React-specific
*   features like component rendering or hooks integration.
* @see {@link createSlateEditor} for a higher-level non-React editor creation function.
* @see {@link createPlateEditor} for a React-specific version of editor creation.
* @see {@link usePlateEditor} for a memoized React version.
* @see {@link withPlate} for the React-specific enhancement function.
*/
const withSlate = (e, { id, affinity = true, autoSelect, chunking = true, maxLength, navigationFeedback, nodeId, optionsStoreFactory, plugins = [], readOnly = false, rootPlugin, selection, shouldNormalizeEditor, skipInitialization, userId, value, onReady, ...pluginConfig } = {}) => {
	const editor = e;
	editor.id = id ?? editor.id ?? nanoid();
	editor.meta.key = editor.meta.key ?? nanoid();
	editor.meta.isFallback = false;
	editor.meta.userId = userId;
	editor.dom = {
		composing: false,
		currentKeyboardEvent: null,
		focused: false,
		prevSelection: null,
		readOnly
	};
	editor.getApi = () => editor.api;
	editor.getTransforms = () => editor.transforms;
	editor.getPlugin = (plugin) => getSlatePlugin(editor, plugin);
	editor.getType = (pluginKey) => getPluginType(editor, pluginKey);
	editor.getInjectProps = (plugin) => {
		const nodeProps = editor.getPlugin(plugin).inject?.nodeProps ?? {};
		nodeProps.nodeKey = nodeProps.nodeKey ?? editor.getType(plugin.key);
		nodeProps.styleKey = nodeProps.styleKey ?? nodeProps.nodeKey;
		return nodeProps;
	};
	editor.getOptionsStore = (plugin) => editor.getPlugin(plugin).optionsStore;
	editor.getOptions = (plugin) => {
		if (!editor.getOptionsStore(plugin)) return editor.getPlugin(plugin).options;
		return editor.getOptionsStore(plugin).get("state");
	};
	editor.getOption = (plugin, key, ...args) => {
		const store = editor.getOptionsStore(plugin);
		if (!store) return editor.getPlugin(plugin).options[key];
		if (!(key in store.get("state")) && !(key in store.selectors)) {
			editor.api.debug.error(`editor.getOption: ${key} option is not defined in plugin ${plugin.key}.`, "OPTION_UNDEFINED");
			return;
		}
		return store.get(key, ...args);
	};
	editor.setOption = (plugin, key, ...args) => {
		const store = editor.getOptionsStore(plugin);
		if (!store) return;
		if (!(key in store.get("state"))) {
			editor.api.debug.error(`editor.setOption: ${key} option is not defined in plugin ${plugin.key}.`, "OPTION_UNDEFINED");
			return;
		}
		store.set(key, ...args);
	};
	editor.setOptions = (plugin, options) => {
		const store = editor.getOptionsStore(plugin);
		if (!store) return;
		if (typeof options === "object") store.set("state", (draft) => {
			Object.assign(draft, options);
		});
		else if (typeof options === "function") store.set("state", options);
	};
	const corePlugins = getCorePlugins({
		affinity,
		chunking,
		maxLength,
		navigationFeedback,
		nodeId,
		plugins
	});
	let rootPluginInstance = createSlatePlugin({
		key: "root",
		priority: 1e4,
		...pluginConfig,
		override: {
			...pluginConfig.override,
			components: {
				...pluginConfig.components,
				...pluginConfig.override?.components
			}
		},
		plugins: [...corePlugins, ...plugins]
	});
	if (rootPlugin) rootPluginInstance = rootPlugin(rootPluginInstance);
	resolvePlugins(editor, [rootPluginInstance], optionsStoreFactory);
	/** Ignore normalizeNode overrides if shouldNormalizeNode returns false */
	const normalizeNode = editor.tf.normalizeNode;
	editor.tf.normalizeNode = (...args) => {
		if (!editor.api.shouldNormalizeNode(args[0])) return;
		return normalizeNode(...args);
	};
	editor.normalizeNode = editor.tf.normalizeNode;
	if (!skipInitialization) editor.tf.init({
		autoSelect,
		selection,
		shouldNormalizeEditor,
		value,
		onReady
	});
	return editor;
};
/**
* Creates a Slate editor (non-React version).
*
* This function creates a fully configured Plate editor instance that can be
* used in non-React environments or server-side contexts. It applies all the
* specified plugins and configurations to create a functional editor.
*
* Examples:
*
* ```ts
* const editor = createSlateEditor({
*   plugins: [ParagraphPlugin, HeadingPlugin],
*   value: [{ type: 'p', children: [{ text: 'Hello world!' }] }],
* });
*
* // Editor with custom configuration
* const editor = createSlateEditor({
*   plugins: [ParagraphPlugin],
*   maxLength: 1000,
*   nodeId: { idCreator: () => uuidv4() },
*   autoSelect: 'end',
* });
*
* // Server-side editor
* const editor = createSlateEditor({
*   plugins: [ParagraphPlugin],
*   value: '<p>HTML content</p>',
*   skipInitialization: true,
* });
* ```
*
* @see {@link createPlateEditor} for a React-specific version of editor creation.
* @see {@link usePlateEditor} for a memoized React version.
* @see {@link withSlate} for the underlying function that applies Slate enhancements to an editor.
*/
const createSlateEditor = ({ editor = createEditor(), ...options } = {}) => withSlate(editor, options);
var require_defaults = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseRest = require__baseRest();
	var eq = require_eq();
	var isIterateeCall = require__isIterateeCall();
	var keysIn = require_keysIn();
	/** Used for built-in method references. */
	var objectProto = Object.prototype;
	/** Used to check objects for own properties. */
	var hasOwnProperty = objectProto.hasOwnProperty;
	module.exports = baseRest(function(object, sources) {
		object = Object(object);
		var index = -1;
		var length = sources.length;
		var guard = length > 2 ? sources[2] : void 0;
		if (guard && isIterateeCall(sources[0], sources[1], guard)) length = 1;
		while (++index < length) {
			var source = sources[index];
			var props = keysIn(source);
			var propsIndex = -1;
			var propsLength = props.length;
			while (++propsIndex < propsLength) {
				var key = props[propsIndex];
				var value = object[key];
				if (value === void 0 || eq(value, objectProto[key]) && !hasOwnProperty.call(object, key)) object[key] = source[key];
			}
		}
		return object;
	});
}));
var require__customDefaultsMerge = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var baseMerge = require__baseMerge();
	var isObject = require_isObject();
	/**
	* Used by `_.defaultsDeep` to customize its `_.merge` use to merge source
	* objects into destination objects that are passed thru.
	*
	* @private
	* @param {*} objValue The destination value.
	* @param {*} srcValue The source value.
	* @param {string} key The key of the property to merge.
	* @param {Object} object The parent object of `objValue`.
	* @param {Object} source The parent object of `srcValue`.
	* @param {Object} [stack] Tracks traversed source values and their merged
	*  counterparts.
	* @returns {*} Returns the value to assign.
	*/
	function customDefaultsMerge(objValue, srcValue, key, object, source, stack) {
		if (isObject(objValue) && isObject(srcValue)) {
			stack.set(srcValue, objValue);
			baseMerge(objValue, srcValue, void 0, customDefaultsMerge, stack);
			stack["delete"](srcValue);
		}
		return objValue;
	}
	module.exports = customDefaultsMerge;
}));
var require_defaultsDeep = /* @__PURE__ */ __commonJSMin(((exports, module) => {
	var apply = require__apply();
	var baseRest = require__baseRest();
	var customDefaultsMerge = require__customDefaultsMerge();
	var mergeWith = require_mergeWith();
	module.exports = baseRest(function(args) {
		args.push(void 0, customDefaultsMerge);
		return apply(mergeWith, void 0, args);
	});
}));
require_defaults();
require_defaultsDeep();
/**
* Depth-first pre-order tree traverse the given HTML node and calls the given
* callback for each node. see:
* https://en.wikipedia.org/wiki/Tree_traversal#Pre-order_(NLR)
*
* @param callback Returns a boolean indicating whether traversal should be
*   continued
*/
const traverseHtmlNode = (node, callback) => {
	if (!callback(node)) return;
	let child = node.firstChild;
	while (child) {
		const currentChild = child;
		const previousChild = child.previousSibling;
		child = child.nextSibling;
		traverseHtmlNode(currentChild, callback);
		if (!currentChild.previousSibling && !currentChild.nextSibling && !currentChild.parentNode && child && previousChild !== child.previousSibling && child.parentNode) child = previousChild ? previousChild.nextSibling : node.firstChild;
		else if (!currentChild.previousSibling && !currentChild.nextSibling && !currentChild.parentNode && child && !child.previousSibling && !child.nextSibling && !child.parentNode) {
			if (previousChild) child = previousChild.nextSibling ? previousChild.nextSibling.nextSibling : null;
			else if (node.firstChild) child = node.firstChild.nextSibling;
		}
	}
};
/**
* Traverse the HTML elements of the given HTML node.
*
* @param rootNode The root HTML node to traverse.
* @param callback The callback to call for each HTML element.
*/
const traverseHtmlElements = (rootNode, callback) => {
	traverseHtmlNode(rootNode, (node) => {
		if (!isHtmlElement(node)) return true;
		return callback(node);
	});
};
/**
* Find the first HTML element that matches the given selector.
*
* @param rootNode
* @param predicate
*/
const findHtmlElement = (rootNode, predicate) => {
	let res = null;
	traverseHtmlElements(rootNode, (node) => {
		if (predicate(node)) {
			res = node;
			return false;
		}
		return true;
	});
	return res;
};
const someHtmlElement = (rootNode, predicate) => !!findHtmlElement(rootNode, predicate);
/** Trim the html and remove zero width spaces, then wrap it with a body element. */
const postCleanHtml = (html) => {
	return `<body>${html.trim().replaceAll(/* @__PURE__ */ new RegExp("​", "g"), "")}</body>`;
};
const getMergedInput = (context, options) => ({
	...options,
	...context
});
const resolveFactoryValue = (value, input) => {
	if (typeof value === "function") return value(input);
	return value;
};
function createRuleFactory(configOrBuilder) {
	return (options = {}) => {
		const factoryOptions = typeof configOrBuilder === "function" ? options : {
			...configOrBuilder,
			...options
		};
		const config = typeof configOrBuilder === "function" ? configOrBuilder(options) : configOrBuilder;
		const priority = typeof options.priority === "number" ? options.priority : typeof config.priority === "number" ? config.priority : void 0;
		const insertTextEnabled = typeof options.enabled === "function" ? options.enabled : void 0;
		const insertBreakEnabled = typeof options.enabled === "function" ? options.enabled : void 0;
		const insertDataEnabled = typeof options.enabled === "function" ? options.enabled : void 0;
		const selectionEnabled = typeof options.enabled === "function" ? options.enabled : void 0;
		const getFactoryInput = (context) => getMergedInput(context, factoryOptions);
		if (config.type === "mark") {
			const markConfig = config;
			return createMarkInputRule({
				enabled: markConfig.enabled ? (context) => markConfig.enabled(getFactoryInput(context)) : insertTextEnabled,
				end: resolveFactoryValue(markConfig.end, getFactoryInput({})),
				mark: resolveFactoryValue(markConfig.mark, getFactoryInput({})),
				marks: resolveFactoryValue(markConfig.marks, getFactoryInput({})),
				priority,
				start: resolveFactoryValue(markConfig.start, getFactoryInput({})),
				trigger: resolveFactoryValue(markConfig.trigger, getFactoryInput({})),
				trim: resolveFactoryValue(markConfig.trim, getFactoryInput({}))
			});
		}
		if (config.type === "blockStart") {
			const blockStartConfig = config;
			return createBlockStartInputRule({
				enabled: blockStartConfig.enabled ? (context) => blockStartConfig.enabled(getFactoryInput(context)) : insertTextEnabled,
				match: (context) => resolveFactoryValue(blockStartConfig.match, getFactoryInput(context)),
				mode: resolveFactoryValue(blockStartConfig.mode, getFactoryInput({})),
				node: resolveFactoryValue(blockStartConfig.node, getFactoryInput({})),
				priority,
				removeMatchedText: resolveFactoryValue(blockStartConfig.removeMatchedText, getFactoryInput({})),
				resolveMatch: blockStartConfig.resolveMatch ? ((args) => blockStartConfig.resolveMatch(args, getFactoryInput({}))) : void 0,
				apply: blockStartConfig.apply ? (context, match) => blockStartConfig.apply(getFactoryInput(context), match) : void 0,
				trigger: resolveFactoryValue(blockStartConfig.trigger, getFactoryInput({}))
			});
		}
		if (config.type === "blockFence") {
			const blockFenceConfig = config;
			return createBlockFenceInputRule({
				apply: (context, match) => blockFenceConfig.apply(getFactoryInput(context), match),
				block: resolveFactoryValue(blockFenceConfig.block, getFactoryInput({})),
				enabled: blockFenceConfig.enabled ? (context) => blockFenceConfig.enabled(getFactoryInput(context)) : selectionEnabled,
				fence: resolveFactoryValue(blockFenceConfig.fence, getFactoryInput({})),
				on: resolveFactoryValue(blockFenceConfig.on ?? options.on, getFactoryInput({})),
				priority,
				resolveMatch: blockFenceConfig.resolveMatch ? ((args) => blockFenceConfig.resolveMatch(args, getFactoryInput({}))) : void 0
			});
		}
		if (config.type === "insertText") {
			const insertTextConfig = config;
			return defineInputRule({
				apply: (context, match) => insertTextConfig.apply(getFactoryInput(context), match),
				enabled: insertTextConfig.enabled ? (context) => insertTextConfig.enabled(getFactoryInput(context)) : insertTextEnabled,
				priority,
				resolve: insertTextConfig.resolve ? (context) => insertTextConfig.resolve(getFactoryInput(context)) : void 0,
				target: "insertText",
				trigger: resolveFactoryValue(insertTextConfig.trigger, getFactoryInput({}))
			});
		}
		if (config.type === "insertBreak") {
			const insertBreakConfig = config;
			return defineInputRule({
				apply: (context, match) => insertBreakConfig.apply(getFactoryInput(context), match),
				enabled: insertBreakConfig.enabled ? (context) => insertBreakConfig.enabled(getFactoryInput(context)) : insertBreakEnabled,
				priority,
				resolve: insertBreakConfig.resolve ? (context) => insertBreakConfig.resolve(getFactoryInput(context)) : void 0,
				target: "insertBreak"
			});
		}
		if (config.type === "insertData") {
			const insertDataConfig = config;
			return defineInputRule({
				apply: (context, match) => insertDataConfig.apply(getFactoryInput(context), match),
				enabled: insertDataConfig.enabled ? (context) => insertDataConfig.enabled(getFactoryInput(context)) : insertDataEnabled,
				mimeTypes: resolveFactoryValue(insertDataConfig.mimeTypes, getFactoryInput({})),
				priority,
				resolve: insertDataConfig.resolve ? (context) => insertDataConfig.resolve(getFactoryInput(context)) : void 0,
				target: "insertData"
			});
		}
		const textSubstitutionConfig = config;
		return createTextSubstitutionInputRule({
			enabled: textSubstitutionConfig.enabled ? (context) => textSubstitutionConfig.enabled(getFactoryInput(context)) : insertTextEnabled,
			patterns: resolveFactoryValue(textSubstitutionConfig.patterns, getFactoryInput({})),
			priority
		});
	};
}
const NODES = {
	a: "a",
	ai: "ai",
	aiChat: "aiChat",
	audio: "audio",
	blockquote: "blockquote",
	bold: "bold",
	callout: "callout",
	code: "code",
	codeBlock: "code_block",
	codeDrawing: "code_drawing",
	codeLine: "code_line",
	codeSyntax: "code_syntax",
	column: "column",
	columnGroup: "column_group",
	comment: "comment",
	date: "date",
	emojiInput: "emoji_input",
	equation: "equation",
	excalidraw: "excalidraw",
	file: "file",
	footnoteDefinition: "footnoteDefinition",
	footnoteInput: "footnoteInput",
	footnoteReference: "footnoteReference",
	h1: "h1",
	h2: "h2",
	h3: "h3",
	h4: "h4",
	h5: "h5",
	h6: "h6",
	highlight: "highlight",
	hr: "hr",
	img: "img",
	inlineEquation: "inline_equation",
	italic: "italic",
	kbd: "kbd",
	li: "li",
	lic: "lic",
	link: "a",
	listTodoClassic: "action_item",
	mediaEmbed: "media_embed",
	mention: "mention",
	mentionInput: "mention_input",
	olClassic: "ol",
	p: "p",
	searchHighlight: "search_highlight",
	slashInput: "slash_input",
	strikethrough: "strikethrough",
	sub: "subscript",
	suggestion: "suggestion",
	sup: "superscript",
	table: "table",
	tag: "tag",
	taskList: "taskList",
	td: "td",
	th: "th",
	toc: "toc",
	toggle: "toggle",
	tr: "tr",
	ulClassic: "ul",
	underline: "underline",
	video: "video"
};
const STYLE_KEYS = {
	backgroundColor: "backgroundColor",
	color: "color",
	fontFamily: "fontFamily",
	fontSize: "fontSize",
	fontWeight: "fontWeight",
	indent: "indent",
	lineHeight: "lineHeight",
	listType: "listStyleType",
	textAlign: "textAlign",
	textIndent: "textIndent"
};
const KEYS = {
	...NODES,
	...STYLE_KEYS,
	autoformat: "autoformat",
	blockMenu: "blockMenu",
	blockPlaceholder: "blockPlaceholder",
	blockSelection: "blockSelection",
	caption: "caption",
	copilot: "copilot",
	csv: "csv",
	cursorOverlay: "cursorOverlay",
	delete: "delete",
	dnd: "dnd",
	docx: "docx",
	emoji: "emoji",
	exitBreak: "exitBreak",
	heading: [
		"h1",
		"h2",
		"h3",
		"h4",
		"h5",
		"h6"
	],
	html: "html",
	juice: "juice",
	list: "list",
	listChecked: "checked",
	listClassic: "listClassic",
	listRestart: "listRestart",
	listRestartPolite: "listRestartPolite",
	listStart: "listStart",
	listTodo: "todo",
	markdown: "markdown",
	nodeId: "nodeId",
	normalizeTypes: "normalizeTypes",
	ol: "decimal",
	placeholder: "placeholder",
	playwright: "playwright",
	removeEmptyNodes: "removeEmptyNodes",
	resetNode: "resetNode",
	singleBlock: "singleBlock",
	singleLine: "singleLine",
	slashCommand: "slash_command",
	softBreak: "softBreak",
	tabbable: "tabbable",
	trailingBlock: "trailingBlock",
	ul: "disc",
	yjs: "yjs"
};
const normalizeBlockquoteChildren = (editor, children = []) => {
	const paragraphType = editor.getType(KEYS.p);
	const elements = [];
	let inlineNodes = [];
	const flushInlineNodes = () => {
		if (inlineNodes.length === 0) return;
		elements.push({
			children: inlineNodes,
			type: paragraphType
		});
		inlineNodes = [];
	};
	children.forEach((child) => {
		if (ElementApi.isElement(child) && !editor.api.isInline(child) && editor.api.isBlock(child)) {
			flushInlineNodes();
			elements.push(child);
			return;
		}
		inlineNodes.push(child);
	});
	flushInlineNodes();
	if (elements.length > 0) return elements;
	return [{
		children: [{ text: "" }],
		type: paragraphType
	}];
};
const isLiftableBlockquoteChild = (editor, node$1, path, blockquoteType) => {
	const paragraphType = editor.getType(KEYS.p);
	if (node$1.type !== paragraphType || node$1[KEYS.listType]) return false;
	return !!editor.api.above({
		at: path,
		match: (entryNode, entryPath) => entryPath.length < path.length && entryNode.type === blockquoteType
	});
};
const shouldLiftOnDeleteStart = (editor, node$1, path, blockquoteType) => {
	if (!isLiftableBlockquoteChild(editor, node$1, path, blockquoteType)) return false;
	if (!(!!editor.selection && editor.api.isEmpty(editor.selection, { block: true }))) return true;
	const parent = editor.api.parent(path);
	if (!parent || parent[0].type !== blockquoteType) return true;
	return !PathApi.hasPrevious(path);
};
/** Enables support for block quotes, useful for quotations and passages. */
const BaseBlockquotePlugin = createSlatePlugin({
	key: KEYS.blockquote,
	node: { isElement: true },
	parsers: { html: { deserializer: { rules: [{ validNodeName: "BLOCKQUOTE" }] } } },
	render: { as: "blockquote" },
	rules: {
		break: { empty: "lift" },
		delete: { start: "lift" },
		match: ({ editor, node: node$1, path, rule }) => {
			if (!["break.empty", "delete.start"].includes(rule)) return false;
			if (!path) return false;
			const blockquoteType = editor.getType(KEYS.blockquote);
			if (rule === "delete.start") return shouldLiftOnDeleteStart(editor, node$1, path, blockquoteType);
			return isLiftableBlockquoteChild(editor, node$1, path, blockquoteType);
		}
	}
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleBlock(type, { wrap: true });
} })).overrideEditor(({ editor, tf: { normalizeNode, tab }, type }) => ({ transforms: {
	normalizeNode([node$1, path]) {
		if (ElementApi.isElement(node$1) && node$1.type === type) {
			const nextChildren = normalizeBlockquoteChildren(editor, node$1.children);
			if (nextChildren.length !== node$1.children.length || nextChildren.some((child, index) => child !== node$1.children[index])) {
				editor.tf.replaceNodes(nextChildren, {
					at: path,
					children: true
				});
				return;
			}
		}
		normalizeNode([node$1, path]);
	},
	tab(options) {
		if (options.reverse) {
			const liftableBlocks = editor.api.blocks({
				mode: "lowest",
				match: (node$1, path) => !node$1.indent && isLiftableBlockquoteChild(editor, node$1, path, type)
			});
			if (liftableBlocks.length > 0) {
				const blocks = [...liftableBlocks].sort((a, b) => b[1].length - a[1].length || b[1].join(".").localeCompare(a[1].join(".")));
				editor.tf.withoutNormalizing(() => {
					for (const [, path] of blocks) editor.tf.liftBlock({
						at: path,
						match: { type }
					});
				});
				return true;
			}
		}
		return tab(options);
	}
} }));
const node = { isElement: true };
const rules = {
	break: { splitReset: true },
	delete: { start: "reset" },
	merge: { removeEmpty: true }
};
const BaseH1Plugin = createTSlatePlugin({
	key: "h1",
	node,
	parsers: { html: { deserializer: { rules: [{ validNodeName: "H1" }] } } },
	render: { as: "h1" },
	rules
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleBlock(type);
} }));
const BaseH2Plugin = createTSlatePlugin({
	key: "h2",
	node,
	parsers: { html: { deserializer: { rules: [{ validNodeName: "H2" }] } } },
	render: { as: "h2" },
	rules
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleBlock(type);
} }));
const BaseH3Plugin = createTSlatePlugin({
	key: "h3",
	node,
	parsers: { html: { deserializer: { rules: [{ validNodeName: "H3" }] } } },
	render: { as: "h3" },
	rules
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleBlock(type);
} }));
const BaseH4Plugin = createTSlatePlugin({
	key: "h4",
	node,
	parsers: { html: { deserializer: { rules: [{ validNodeName: "H4" }] } } },
	render: { as: "h4" },
	rules
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleBlock(type);
} }));
const BaseH5Plugin = createTSlatePlugin({
	key: "h5",
	node,
	parsers: { html: { deserializer: { rules: [{ validNodeName: "H5" }] } } },
	render: { as: "h5" },
	rules
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleBlock(type);
} }));
const BaseH6Plugin = createTSlatePlugin({
	key: "h6",
	node,
	parsers: { html: { deserializer: { rules: [{ validNodeName: "H6" }] } } },
	render: { as: "h6" },
	rules
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleBlock(type);
} }));
createTSlatePlugin({
	key: "heading",
	options: { levels: [
		1,
		2,
		3,
		4,
		5,
		6
	] }
}).extend(({ plugin }) => {
	const { options: { levels } } = plugin;
	const headingPlugins = {
		1: BaseH1Plugin,
		2: BaseH2Plugin,
		3: BaseH3Plugin,
		4: BaseH4Plugin,
		5: BaseH5Plugin,
		6: BaseH6Plugin
	};
	return { plugins: (Array.isArray(levels) ? levels : Array.from({ length: levels || 6 }, (_, i) => i + 1)).map((level) => headingPlugins[level]) };
});
const BaseHorizontalRulePlugin = createSlatePlugin({
	key: KEYS.hr,
	node: {
		isElement: true,
		isVoid: true
	},
	parsers: { html: { deserializer: { rules: [{ validNodeName: "HR" }] } } },
	render: { as: "hr" }
});
/** Enables support for bold formatting */
const BaseBoldPlugin = createSlatePlugin({
	key: KEYS.bold,
	node: { isLeaf: true },
	parsers: { html: { deserializer: {
		rules: [{ validNodeName: ["STRONG", "B"] }, { validStyle: { fontWeight: [
			"600",
			"700",
			"bold"
		] } }],
		query: ({ element }) => !someHtmlElement(element, (node$1) => node$1.style.fontWeight === "normal")
	} } },
	render: { as: "strong" }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type);
} }));
/** Enables support for code formatting */
const BaseCodePlugin = createSlatePlugin({
	key: KEYS.code,
	node: { isLeaf: true },
	parsers: { html: { deserializer: {
		rules: [{ validNodeName: ["CODE"] }, { validStyle: { fontFamily: "Consolas" } }],
		query({ element }) {
			if (findHtmlParentElement(element, "P")?.style.fontFamily === "Consolas") return false;
			return !findHtmlParentElement(element, "PRE");
		}
	} } },
	render: { as: "code" },
	rules: { selection: { affinity: "hard" } }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type);
} }));
/** Enables support for italic formatting. */
const BaseItalicPlugin = createSlatePlugin({
	key: KEYS.italic,
	node: { isLeaf: true },
	parsers: { html: { deserializer: {
		rules: [{ validNodeName: ["EM", "I"] }, { validStyle: { fontStyle: "italic" } }],
		query: ({ element }) => !someHtmlElement(element, (node$1) => node$1.style.fontStyle === "normal")
	} } },
	render: { as: "em" }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type);
} }));
/** Enables support for strikethrough formatting. */
const BaseStrikethroughPlugin = createSlatePlugin({
	key: KEYS.strikethrough,
	node: { isLeaf: true },
	parsers: { html: { deserializer: {
		rules: [{ validNodeName: [
			"S",
			"DEL",
			"STRIKE"
		] }, { validStyle: { textDecoration: "line-through" } }],
		query: ({ element }) => !someHtmlElement(element, (node$1) => node$1.style.textDecoration === "none")
	} } },
	render: { as: "s" },
	rules: { selection: { affinity: "directional" } }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type);
} }));
/** Enables support for subscript formatting. */
const BaseSubscriptPlugin = createSlatePlugin({
	key: KEYS.sub,
	node: { isLeaf: true },
	parsers: { html: { deserializer: { rules: [{ validNodeName: ["SUB"] }, { validStyle: { verticalAlign: "sub" } }] } } },
	render: { as: "sub" },
	rules: { selection: { affinity: "directional" } }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type, { remove: editor.getType(KEYS.sup) });
} }));
/** Enables support for superscript formatting. */
const BaseSuperscriptPlugin = createSlatePlugin({
	key: KEYS.sup,
	node: { isLeaf: true },
	parsers: { html: { deserializer: { rules: [{ validNodeName: ["SUP"] }, { validStyle: { verticalAlign: "super" } }] } } },
	render: { as: "sup" },
	rules: { selection: { affinity: "directional" } }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type, { remove: editor.getType(KEYS.sub) });
} }));
/** Enables support for underline formatting. */
const BaseUnderlinePlugin = createSlatePlugin({
	key: KEYS.underline,
	node: { isLeaf: true },
	parsers: { html: { deserializer: {
		rules: [{ validNodeName: ["U"] }, { validStyle: { textDecoration: ["underline"] } }],
		query: ({ element }) => !someHtmlElement(element, (node$1) => node$1.style.textDecoration === "none")
	} } },
	render: { as: "u" }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type);
} }));
createSlatePlugin({ plugins: [
	BaseBoldPlugin,
	BaseCodePlugin,
	BaseItalicPlugin,
	BaseStrikethroughPlugin,
	BaseSubscriptPlugin,
	BaseSuperscriptPlugin,
	BaseUnderlinePlugin
] });
/**
* Enables support for highlights, useful when reviewing content or highlighting
* it for future reference.
*/
const BaseHighlightPlugin = createSlatePlugin({
	key: KEYS.highlight,
	node: { isLeaf: true },
	parsers: { html: { deserializer: { rules: [{ validNodeName: ["MARK"] }] } } },
	render: { as: "mark" },
	rules: { selection: { affinity: "directional" } }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type);
} }));
createSlatePlugin({
	key: KEYS.kbd,
	node: { isLeaf: true },
	parsers: { html: { deserializer: { rules: [{ validNodeName: ["KBD"] }] } } },
	render: { as: "kbd" },
	rules: { selection: { affinity: "hard" } }
}).extendTransforms(({ editor, type }) => ({ toggle: () => {
	editor.tf.toggleMark(type);
} }));
export { BaseBlockquotePlugin, BaseBoldPlugin, BaseCodePlugin, BaseH1Plugin, BaseH2Plugin, BaseH3Plugin, BaseH4Plugin, BaseH5Plugin, BaseH6Plugin, BaseHighlightPlugin, BaseHorizontalRulePlugin, BaseItalicPlugin, BaseStrikethroughPlugin, BaseUnderlinePlugin, ElementApi, KEYS, NodeApi, OperationApi, PathApi, PointApi, RangeApi, TextApi, assignLegacyApi, assignLegacyTransforms, bindFirst, combineMatchOptions, combineTransformMatchOptions, create, createEditor, createRuleFactory, createSlateEditor, createSlatePlugin, createStore, createTSlatePlugin, devtools, getEditorPlugin, getInjectMatch, getInjectedPlugins, getPluginKey, getPluginType, getPluginTypes, import_dist$2 as import_dist, isDefined, isHtmlBlockElement, isUrl, nanoid, normalizeNodeId, persist, pipeInsertDataQuery, postCleanHtml, produce, queryNode, require_castArray, require_cloneDeep, require_dist, require_dist$2 as require_dist$1, require_isEqual, require_isUndefined, require_kebabCase, require_merge, require_mergeWith, require_omitBy, require_pick, sanitizeUrl, subscribeWithSelector, syncLegacyMethods, traverseHtmlElements, withHistory };
