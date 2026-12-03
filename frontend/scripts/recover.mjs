import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "@babel/parser";
import traverse from "@babel/traverse";
import generate from "@babel/generator";
import * as t from "@babel/types";
import { format } from "prettier";

const frontend = path.resolve(fileURLToPath(new URL("..", import.meta.url)));
try {
  await fs.access(path.join(frontend, ".reconstruction-customized"));
  throw new Error("Este frontend contiene correcciones posteriores a la recuperación. La regeneración está bloqueada para conservarlas; crea otra copia si necesitas repetir la extracción original.");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const recovered = path.resolve(frontend, "../recovery/public");
const assetDir = path.join(recovered, "assets");
const assets = (await fs.readdir(assetDir)).sort();
const appBundle = "index-CT0jb0MI.js";
const vendor = (name) => /^(react-vendor|ui-vendor|rolldown-runtime|firebase-(?:auth|core|database|firestore|functions|storage)|index\.esm|index\.es-|html2canvas-|jspdf\.|leaflet-|purify\.|typeof-)/.test(name);
const names = new Map(assets.map((name) => [
  name,
  name === appBundle ? "src/recovered/App.jsx" :
  name === "index-CtHSpzeb.css" ? "src/styles/site.css" :
  name === "AdminLayout-rqeOc0ET.css" ? "src/styles/admin.css" :
  name === "leaflet-vh-t_kPv.css" ? "src/styles/leaflet.css" :
  vendor(name) ? `src/vendor/${name}` :
  `src/recovered/${name === "Galeria-Cl_BERV6.js" ? "HomeGallery" : name.replace(/-[A-Za-z0-9_-]{8}\.js$/, "")}.jsx`,
]));

const rootExports = {
  a: "findContentDetail", c: "subscribeVisitMetrics", d: "functionEndpoint",
  f: "loadRealtimeDatabase", h: "firebaseApp", i: "contentHref", l: "useContent",
  m: "loadFirebaseAuth", n: "TurnstileChallenge", o: "getModuleItems", p: "useLanguage",
  r: "Header", s: "moduleBasePath", t: "Footer", u: "useAuth",
};
const rootNames = {
  E: "React", P: "jsxRuntime", k: "firebaseConfig", A: "firebaseApp", O: "AuthContext",
  Ee: "ContentContext", De: "LanguageContext", j: "loadFirebaseAuth", ie: "loadFirestore",
  Me: "loadRealtimeDatabase", N: "callBackend", z: "functionEndpoint", R: "useLanguage",
  J: "useAuth", ct: "useContent", st: "LanguageProvider", Te: "AuthProvider", $e: "ContentProvider",
  Ut: "ErrorBoundary", nn: "Header", ln: "Footer", en: "CrestImage", sn: "TurnstileChallenge",
  Lt: "contentHref", Bt: "getModuleItems", Vt: "findContentDetail", Ht: "moduleBasePath",
  jt: "countRouteVisit", Nt: "subscribeVisitMetrics", Mt: "normalizeVisitMetrics",
  On: "RouteVisitTracker", kn: "ScrollToTop", jn: "RouteMetadata", Mn: "NotFoundPage",
  Nn: "AppRoutes", Pn: "App", Tn: "PageShell", En: "AccountStatus", Dn: "RequireEditor",
  wn: "LoadingScreen", Se: "loadUserProfile", Ce: "synchronizeRoleClaim", we: "recordAdminProfile",
};
const reactImports = {
  a: "Route", c: "Outlet", d: "preloadModule", f: "loadReactDOM", i: "Navigate",
  l: "useLocation", m: "loadReact", n: "BrowserRouter", o: "NavLink", r: "Link",
  s: "Routes", t: "loadJsxRuntime", u: "useNavigate",
};
const homeNames = { g: "React", y: "jsxRuntime", C: "HeroCarousel", w: "ActivitiesTeaser", T: "EventsSection", A: "LazySection", I: "AnimatedStat", L: "StatItem", R: "Home", v: "heroSrcSet", x: "slowConnection", S: "useSlidePreload" };

function relativeImport(from, to) {
  let result = path.posix.relative(path.posix.dirname(from), to);
  return result.startsWith(".") ? result : `./${result}`;
}
function literalValue(node) {
  if (t.isStringLiteral(node)) return node.value;
  if (t.isTemplateLiteral(node) && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return null;
}
function jsxName(node) {
  if (t.isIdentifier(node)) return t.jsxIdentifier(node.name);
  if (t.isMemberExpression(node) && !node.computed) return t.jsxMemberExpression(jsxName(node.object), jsxName(node.property));
  const value = literalValue(node);
  return value === null ? null : t.jsxIdentifier(value);
}
function childNode(node) {
  if (t.isJSXElement(node) || t.isJSXFragment(node)) return node;
  return t.jsxExpressionContainer(node);
}

const report = { origin: "https://promoweapp.web.app/", modules: [], adjustments: [
  "Imports adaptados a nombres estables de módulos; se conserva el vendor recuperado.",
  "Se reconstruyen JSX y nombres descriptivos donde la semántica lo permite.",
  "Se eliminan listas de precarga antiguas; Vite genera las correspondientes al nuevo build.",
  "CSS exacto recuperado, formateado y vinculado a los módulos que lo necesitan.",
  "Visitas automáticas desactivadas en loopback; conexiones reales conservadas.",
] };
for (const name of assets) {
  const output = names.get(name);
  await fs.mkdir(path.dirname(path.join(frontend, output)), { recursive: true });
  const source = await fs.readFile(path.join(assetDir, name), "utf8");
  if (name.endsWith(".css")) {
    await fs.writeFile(path.join(frontend, output), await format(source, { parser: "css" }));
    report.modules.push({ original: name, recovered: output, type: "stylesheet" });
    continue;
  }
  if (!name.endsWith(".js")) {
    await fs.copyFile(path.join(assetDir, name), path.join(frontend, output));
    continue;
  }
  const ast = parse(source, { sourceType: "module" });
  let jsxRecovered = 0;
  traverse(ast, {
    ImportDeclaration(p) {
      const original = path.posix.basename(p.node.source.value);
      if (names.has(original)) p.node.source.value = relativeImport(output, names.get(original));
      if (!vendor(name)) for (const specifier of p.node.specifiers) {
        if (!t.isImportSpecifier(specifier)) continue;
        const imported = specifier.imported.name;
        let next;
        if (original === appBundle) {
          next = rootExports[imported];
          if (next) specifier.imported = t.identifier(next);
        } else if (original.startsWith("react-vendor")) next = reactImports[imported];
        else if (original.startsWith("ui-vendor")) next = `Icon_${imported.replace(/\$/g, "Dollar")}`;
        if (next && specifier.local.name !== next) p.scope.rename(specifier.local.name, next);
      }
    },
    CallExpression(p) {
      if (t.isImport(p.node.callee)) {
        const name = literalValue(p.node.arguments[0]);
        const base = name && path.posix.basename(name);
        if (names.has(base)) p.node.arguments[0] = t.stringLiteral(relativeImport(output, names.get(base)));
      }
      if (t.isIdentifier(p.node.callee, { name: "__vite__mapDeps" })) p.replaceWith(t.arrayExpression([]));
    },
    ImportExpression(p) {
      const original = literalValue(p.node.source);
      const base = original && path.posix.basename(original);
      if (names.has(base)) p.node.source = t.stringLiteral(relativeImport(output, names.get(base)));
      else if (original === null) p.node.source.leadingComments = [
        { type: "CommentBlock", value: " @vite-ignore " },
        ...(p.node.source.leadingComments || []),
      ];
    },
    VariableDeclarator(p) {
      if (t.isIdentifier(p.node.id, { name: "__vite__mapDeps" })) p.remove();
    },
  });
  if (!vendor(name)) {
    traverse(ast, { Program(p) {
      const map = name === appBundle ? rootNames : name.startsWith("Home-") ? homeNames : {};
      for (const [before, after] of Object.entries(map)) if (p.scope.hasOwnBinding(before)) p.scope.rename(before, after);
      for (const stmt of p.node.body) if (t.isExportNamedDeclaration(stmt)) for (const spec of stmt.specifiers) {
        if (name === appBundle && rootExports[spec.exported.name]) spec.exported = t.identifier(rootExports[spec.exported.name]);
        if (spec.exported.name === "default" && t.isIdentifier(spec.local)) {
          const meaningful = path.basename(output, ".jsx");
          if (spec.local.name !== meaningful) p.scope.rename(spec.local.name, meaningful);
        }
      }
    } });
    const runtimes = new Set();
    traverse(ast, { VariableDeclarator(p) {
      if (t.isIdentifier(p.node.id) && t.isCallExpression(p.node.init) && t.isIdentifier(p.node.init.callee, { name: "loadJsxRuntime" })) runtimes.add(p.node.id.name);
    } });
    // Make lowercase component bindings safe JSX names before replacing calls.
    traverse(ast, { CallExpression(p) {
      let callee = p.node.callee;
      if (t.isSequenceExpression(callee)) callee = callee.expressions.at(-1);
      if (!t.isMemberExpression(callee) || !t.isIdentifier(callee.object) || !runtimes.has(callee.object.name) || !["jsx", "jsxs"].includes(callee.property.name)) return;
      const type = p.node.arguments[0];
      if (t.isIdentifier(type) && /^[a-z]/.test(type.name)) {
        const binding = p.scope.getBinding(type.name);
        if (binding) binding.scope.rename(type.name, `Component_${type.name}`);
      }
    } });
    traverse(ast, { CallExpression: { exit(p) {
      let callee = p.node.callee;
      if (t.isSequenceExpression(callee)) callee = callee.expressions.at(-1);
      if (!t.isMemberExpression(callee) || !t.isIdentifier(callee.object) || !runtimes.has(callee.object.name) || !["jsx", "jsxs"].includes(callee.property.name)) return;
      const [type, props, key] = p.node.arguments;
      const elementName = jsxName(type);
      if (!elementName || !t.isObjectExpression(props) || key && props.properties.some(t.isSpreadElement)) return;
      const attrs = [], children = [];
      if (key) attrs.push(t.jsxAttribute(t.jsxIdentifier("key"), t.jsxExpressionContainer(key)));
      for (const prop of props.properties) {
        if (t.isSpreadElement(prop)) { attrs.push(t.jsxSpreadAttribute(prop.argument)); continue; }
        if (!t.isObjectProperty(prop) || prop.computed) return;
        const attrName = t.isIdentifier(prop.key) ? prop.key.name : literalValue(prop.key);
        if (attrName === null) return;
        if (attrName === "children") {
          if (callee.property.name === "jsxs" && t.isArrayExpression(prop.value) && prop.value.elements.length >= 2 && !prop.value.elements.some((e) => e === null || t.isSpreadElement(e))) children.push(...prop.value.elements.map(childNode));
          else children.push(childNode(prop.value));
        } else attrs.push(t.jsxAttribute(t.jsxIdentifier(attrName), t.jsxExpressionContainer(prop.value)));
      }
      p.replaceWith(t.jsxElement(t.jsxOpeningElement(elementName, attrs, children.length === 0), children.length ? t.jsxClosingElement(t.cloneNode(elementName, true)) : null, children, children.length === 0));
      jsxRecovered++;
    } } });
    if (name === appBundle) {
      traverse(ast, {
        VariableDeclarator(p) {
          if (t.isIdentifier(p.node.id, { name: "firebaseConfig" })) { p.remove(); return; }
          if (t.isIdentifier(p.node.id, { name: "Oe" })) p.node.init = t.callExpression(t.memberExpression(t.memberExpression(t.identifier("firebaseConfig"), t.identifier("databaseURL")), t.identifier("replace")), [t.regExpLiteral("\\/$", ""), t.stringLiteral("")]);
          if (t.isIdentifier(p.node.id, { name: "Ne" })) p.node.init = t.memberExpression(t.identifier("firebaseConfig"), t.identifier("projectId"));
        },
        FunctionDeclaration(p) {
          if (p.node.id.name === "countRouteVisit") p.node.body.body.unshift(t.ifStatement(t.callExpression(t.identifier("isLocalPreview"), []), t.returnStatement()));
        },
        CallExpression(p) {
          const callee = p.node.callee;
          if (t.isMemberExpression(callee) && t.isIdentifier(callee.property, { name: "register" }) && t.isMemberExpression(callee.object) && t.isIdentifier(callee.object.object, { name: "navigator" }) && t.isIdentifier(callee.object.property, { name: "serviceWorker" })) {
            p.replaceWith(t.conditionalExpression(t.callExpression(t.identifier("isLocalPreview"), []), t.callExpression(t.memberExpression(t.identifier("Promise"), t.identifier("resolve")), []), t.cloneNode(p.node, true)));
            p.skip();
          }
        },
      });
      ast.program.body.unshift(t.importDeclaration([t.importSpecifier(t.identifier("firebaseConfig"), t.identifier("firebaseConfig")), t.importSpecifier(t.identifier("isLocalPreview"), t.identifier("isLocalPreview"))], t.stringLiteral("../config/firebase.js")));
    }
    if (name.startsWith("AdminLayout-")) ast.program.body.unshift(t.importDeclaration([], t.stringLiteral("../styles/admin.css")));
    if (/^(MapaGeoreferencial|AdminSectionEditor)-/.test(name)) ast.program.body.unshift(t.importDeclaration([], t.stringLiteral("../styles/leaflet.css")));
    const generated = generate(ast, { comments: true }).code;
    const header = `// Recuperado de ${name}; ver RECOVERY.md.\n`;
    await fs.writeFile(path.join(frontend, output), header + await format(generated, { parser: "babel" }));
  } else {
    // Keep vendor compiled, only adapting references to the recovered graph.
    await fs.writeFile(path.join(frontend, output), generate(ast, { compact: true, comments: true }).code);
  }
  report.modules.push({ original: name, recovered: output, type: vendor(name) ? "vendor" : "application", jsxRecovered });
}

await fs.mkdir(path.join(frontend, "public"), { recursive: true });
for (const name of await fs.readdir(recovered)) {
  if (["assets", "index.html", "_recovery_download.py"].includes(name)) continue;
  await fs.cp(path.join(recovered, name), path.join(frontend, "public", name), { recursive: true });
}
let html = await fs.readFile(path.join(recovered, "index.html"), "utf8");
html = html.replace(/    <script type="module" crossorigin src="\/assets\/[^\"]+"><\/script>/, '    <script type="module" src="/src/main.js"></script>')
  .replace(/^    <link rel="(?:modulepreload|stylesheet)" crossorigin href="\/assets\/[^\"]+">\r?\n/gm, "");
await fs.writeFile(path.join(frontend, "index.html"), html);
await fs.writeFile(path.join(frontend, "recovery-map.json"), JSON.stringify(report, null, 2) + "\n");
console.log(`Recovered ${report.modules.length} files; ${report.modules.reduce((n, e) => n + (e.jsxRecovered || 0), 0)} JSX elements.`);
