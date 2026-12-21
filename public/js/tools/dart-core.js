(function (r, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else r.DartCore = f(); })(typeof self !== 'undefined' ? self : this, function () {
  var RESERVED = {};
  ('abstract as assert async await break case catch class const continue covariant default deferred do dynamic else enum export extends extension external factory false final finally for Function get hide if implements import in interface is late library mixin new null on operator part required rethrow return set show static super switch sync this throw true try typedef var void while with yield').split(' ').forEach(function (w) { RESERVED[w] = 1; });

  function words(s) { return String(s).replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean); }
  function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  function pascal(s) { var r = words(s).map(cap).join('') || 'Item'; return /^[0-9]/.test(r) ? 'N' + r : r; }
  function camel(s) {
    var w = words(s); if (!w.length) return 'field';
    var r = w[0].toLowerCase() + w.slice(1).map(cap).join(''); if (/^[0-9]/.test(r)) r = 'n' + r;
    return RESERVED[r] ? r + 'Value' : r;
  }
  function singular(s) {
    if (/ies$/i.test(s)) return s.replace(/ies$/i, 'y');
    if (/(ses|xes|ches|shes)$/i.test(s)) return s.replace(/es$/i, '');
    return /s$/i.test(s) && !/ss$/i.test(s) ? s.slice(0, -1) : s;
  }
  function kindOf(v) { if (v === null) return 'null'; if (Array.isArray(v)) return 'list'; var t = typeof v; return t === 'number' ? (Number.isInteger(v) ? 'int' : 'double') : t === 'object' ? 'map' : t; }

  function generate(json, rootName) {
    var classes = [], byName = {};
    function typeStr(i) {
      var t = i.kind === 'list' ? 'List<' + typeStr(i.elem) + '>' : i.kind === 'class' ? i.cls : i.kind;
      return t + (i.nullable && i.kind !== 'dynamic' ? '?' : '');
    }
    // samples: ek field ke saare dekhe gaye values (alag-alag objects se)
    function infer(samples, hint) {
      var kinds = {}, nullable = false;
      samples.forEach(function (s) { var k = kindOf(s); if (k === 'null') nullable = true; else kinds[k] = 1; });
      var ks = Object.keys(kinds);
      if (!ks.length) return { kind: 'dynamic', nullable: true };
      if (ks.length === 2 && kinds.int && kinds.double) ks = ['double'];
      if (ks.length > 1) return { kind: 'dynamic', nullable: true };
      var k = ks[0];
      if (k === 'int' || k === 'double' || k === 'string' || k === 'boolean') return { kind: { int: 'int', double: 'double', string: 'String', boolean: 'bool' }[k], nullable: nullable };
      if (k === 'map') return { kind: 'class', cls: build(pascal(hint), samples.filter(function (s) { return kindOf(s) === 'map'; })), nullable: nullable };
      var items = []; samples.forEach(function (s) { if (Array.isArray(s)) items = items.concat(s); });
      return { kind: 'list', elem: items.length ? infer(items, singular(hint)) : { kind: 'dynamic', nullable: true }, nullable: nullable };
    }
    function build(name, objs) {
      var keys = [], seen = {};
      objs.forEach(function (o) { Object.keys(o).forEach(function (k) { if (!seen[k]) { seen[k] = 1; keys.push(k); } }); });
      var fields = keys.map(function (k) {
        var present = objs.filter(function (o) { return Object.prototype.hasOwnProperty.call(o, k); }), info = infer(present.map(function (o) { return o[k]; }), k);
        if (present.length < objs.length) info.nullable = true;
        return { key: k, name: camel(k), info: info };
      });
      var used = {}; fields.forEach(function (f) { while (used[f.name]) f.name += '2'; used[f.name] = 1; });
      var sig = fields.map(function (f) { return f.key + ':' + typeStr(f.info); }).join('|'), n = name, i = 1;
      while (byName[n]) { if (byName[n].sig === sig) return n; n = name + (++i); }
      var c = { name: n, fields: fields, sig: sig }; byName[n] = c; classes.push(c);
      return n;
    }

    function fromExpr(i, acc, v) {
      var q = i.nullable;
      if (i.kind === 'int' || i.kind === 'String' || i.kind === 'bool') return acc + ' as ' + i.kind + (q ? '?' : '');
      if (i.kind === 'double') return q ? '(' + acc + ' as num?)?.toDouble()' : '(' + acc + ' as num).toDouble()';
      if (i.kind === 'dynamic') return acc;
      var core;
      if (i.kind === 'class') core = i.cls + '.fromJson(' + acc + ' as Map<String, dynamic>)';
      else {
        var e = i.elem, simple = !e.nullable && (e.kind === 'int' || e.kind === 'String' || e.kind === 'bool');
        core = simple ? 'List<' + e.kind + '>.from(' + acc + ' as List)'
          : e.kind === 'dynamic' ? 'List<dynamic>.from(' + acc + ' as List)'
          : '(' + acc + ' as List).map((' + v + ') => ' + fromExpr(e, v, v + 'x') + ').toList()';
      }
      return q ? acc + ' == null ? null : ' + core : core;
    }
    function needsMap(i) { return i.kind === 'class' || (i.kind === 'list' && needsMap(i.elem)); }
    function toExpr(i, acc, v) {
      if (i.kind === 'class') return acc + (i.nullable ? '?' : '') + '.toJson()';
      if (i.kind === 'list' && needsMap(i.elem)) return acc + (i.nullable ? '?' : '') + '.map((' + v + ') => ' + toExpr(i.elem, v, v + 'x') + ').toList()';
      return acc;
    }

    var rootObjs;
    if (Array.isArray(json)) { rootObjs = json.filter(function (x) { return kindOf(x) === 'map'; }); if (!rootObjs.length) throw new Error('Array mein koi object nahi mila'); }
    else if (kindOf(json) === 'map') rootObjs = [json];
    else throw new Error('Root JSON object ya objects ka array hona chahiye');
    build(pascal(rootName || 'Root'), rootObjs);
    var root = classes[classes.length - 1];

    return [root].concat(classes.slice(0, -1)).map(emit).join('\n');

    function emit(c) {
      var L = [], req = function (f) { return f.info.nullable ? 'this.' + f.name : 'required this.' + f.name; };
      L.push('class ' + c.name + ' {');
      c.fields.forEach(function (f) { L.push('  final ' + typeStr(f.info) + ' ' + f.name + ';'); });
      if (c.fields.length) {
        L.push(''); L.push('  ' + c.name + '({' + c.fields.map(req).join(', ') + '});'); L.push('');
        L.push('  factory ' + c.name + '.fromJson(Map<String, dynamic> json) => ' + c.name + '(');
        c.fields.forEach(function (f) { L.push('        ' + f.name + ': ' + fromExpr(f.info, "json['" + f.key.replace(/(['\\$])/g, '\\$1') + "']", 'e') + ','); });
        L.push('      );'); L.push('');
        L.push('  Map<String, dynamic> toJson() => {');
        c.fields.forEach(function (f) { L.push("        '" + f.key.replace(/(['\\$])/g, '\\$1') + "': " + toExpr(f.info, f.name, 'e') + ','); });
        L.push('      };');
      } else { L.push(''); L.push('  ' + c.name + '();'); L.push(''); L.push('  factory ' + c.name + '.fromJson(Map<String, dynamic> json) => ' + c.name + '();'); L.push(''); L.push('  Map<String, dynamic> toJson() => {};'); }
      L.push('}'); L.push('');
      return L.join('\n');
    }
  }
  return { generate: generate, pascal: pascal, camel: camel };
});
