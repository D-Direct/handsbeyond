import { Fragment, type ReactNode } from "react";
import type textJson from "./text.json";
import { dateLocale, lp, type Lang } from "./config";

/** Every text key, e.g. "home_page.016". */
export type TextKey = keyof typeof textJson;
export type Messages = Record<string, string>;
export type Vars = Record<string, ReactNode>;
/** How each tag in a text is shown, e.g. { Link: (words) => <Link href="/faq/">{words}</Link> }. */
export type Tags = Record<string, (chunks: ReactNode, index: number) => ReactNode>;

export type Translator = {
  (key: TextKey, vars?: Record<string, string | number>): string;
  /** Text with tags (<Link>, <strong> ...) and/or {placeholders} that hold elements. */
  rich: (key: TextKey, tags?: Tags, vars?: Vars) => ReactNode;
  lang: Lang;
  /** This page's language version of a site address: t.href("/faq/"). */
  href: (path: string) => string;
  /** Date (and time) in this language. */
  date: (d: Date | string | number, opts?: Intl.DateTimeFormatOptions) => string;
};

function fill(s: string, vars?: Record<string, string | number>) {
  if (!vars) return s;
  return s.replace(/\{(\w+)\}/g, (m, name: string) => (name in vars ? String(vars[name]) : m));
}

type Node = string | { tag: string; children: Node[] } | { ph: string };

/** Turn "a <b>bold</b> {x}" into a small tree. Tags may be nested. */
function parse(s: string): Node[] {
  const re = /<(\/?)(\w+)\s*(\/?)>|\{(\w+)\}/g;
  const root: Node[] = [];
  const stack: { tag: string; children: Node[] }[] = [];
  const cur = () => (stack.length ? stack[stack.length - 1].children : root);
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) cur().push(s.slice(last, m.index));
    last = re.lastIndex;
    if (m[4]) cur().push({ ph: m[4] });
    else if (m[3]) cur().push({ tag: m[2], children: [] }); // <br/>
    else if (m[1]) stack.pop();
    else {
      const n = { tag: m[2], children: [] as Node[] };
      cur().push(n);
      stack.push(n);
    }
  }
  if (last < s.length) cur().push(s.slice(last));
  return root;
}

function render(nodes: Node[], tags: Tags, vars: Vars, count: Record<string, number>): ReactNode[] {
  return nodes.map((n, i) => {
    if (typeof n === "string") return n;
    if ("ph" in n) return <Fragment key={i}>{n.ph in vars ? vars[n.ph] : `{${n.ph}}`}</Fragment>;
    // Numbered in reading order: the first <span> is 0, the next 1, ...
    const idx = (count[n.tag] = (count[n.tag] ?? -1) + 1);
    const inner = render(n.children, tags, vars, count);
    const fn = tags[n.tag];
    if (fn) return <Fragment key={i}>{fn(inner, idx)}</Fragment>;
    if (n.tag === "br") return <br key={i} />;
    if (n.tag === "strong" || n.tag === "b") return <strong key={i}>{inner}</strong>;
    return <Fragment key={i}>{inner}</Fragment>;
  });
}

export function makeT(lang: Lang, messages: Messages): Translator {
  const get = (key: string) => messages[key] ?? key;
  const t = ((key: TextKey, vars?: Record<string, string | number>) => fill(get(key), vars)) as Translator;
  t.rich = (key, tags = {}, vars = {}) => <>{render(parse(get(key)), tags, vars, {})}</>;
  t.lang = lang;
  t.href = (path) => lp(lang, path);
  t.date = (d, opts) => new Date(d).toLocaleString(dateLocale[lang], { timeZone: "Asia/Colombo", ...opts });
  return t;
}
