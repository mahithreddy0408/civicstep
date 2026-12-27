import { useEffect } from 'react';
import type { LocaleCode } from '@/types/civic';
import { translateTexts } from '@/services/translateService';

const ATTRS = ['placeholder', 'aria-label', 'title'];
const SKIP = 'script,style,textarea,[data-no-translate]';

type Record_ = { source: string; shown: string };
type Target = { key: string; node: Node; read: () => string; write: (value: string) => void };

/** Translates all visible English text on the page with Sarvam, including text added later. */
export function usePageTranslation(locale: LocaleCode) {
  useEffect(() => {
    if (locale === 'en-IN') return;

    const records = new Map<Node, Map<string, Record_>>();
    const failed = new Set<string>();
    let alive = true;
    let busy = false;
    let again = false;
    let timer = 0;

    function targets(): Target[] {
      const found: Target[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node as Text;
        if (text.parentElement?.closest(SKIP)) continue;
        found.push({
          key: 'text',
          node: text,
          read: () => text.nodeValue ?? '',
          write: (value) => (text.nodeValue = value),
        });
      }
      document.body.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(',')).forEach((el) => {
        if (el.closest('[data-no-translate]')) return;
        ATTRS.filter((a) => el.hasAttribute(a)).forEach((attr) =>
          found.push({
            key: attr,
            node: el,
            read: () => el.getAttribute(attr) ?? '',
            write: (value) => el.setAttribute(attr, value),
          })
        );
      });
      return found;
    }

    async function run() {
      if (!alive) return;
      if (busy) {
        again = true; // new text appeared during a run: scan once more afterwards
        return;
      }
      busy = true;
      const pending: { target: Target; current: string; source: string }[] = [];
      for (const target of targets()) {
        const current = target.read();
        if (records.get(target.node)?.get(target.key)?.shown === current) continue;
        const source = current.trim();
        // Skip numbers, emails and text that is already in an Indian script
        if (!/[A-Za-z]{2}/.test(source) || source.includes('@') || source.length > 500) continue;
        if (!failed.has(source)) pending.push({ target, current, source });
      }

      try {
        // The backend translates one string at a time, so send several small requests in parallel
        const sources = [...new Set(pending.map((p) => p.source))];
        let next = 0;
        const worker = async () => {
          while (alive && next < sources.length) {
            const group = sources.slice(next, (next += 5));
            const translated = await translateTexts(group, locale);
            if (!alive) return;
            for (const { target, current, source } of pending) {
              const index = group.indexOf(source);
              if (index < 0 || target.read() !== current) continue;
              const shown = current.replace(source, () => translated[index]);
              if (!records.has(target.node)) records.set(target.node, new Map());
              records.get(target.node)!.set(target.key, { source: current, shown });
              target.write(shown);
            }
          }
        };
        await Promise.all(Array.from({ length: 5 }, worker));
      } catch (error) {
        console.warn('Page translation failed:', error);
        pending.forEach((p) => failed.add(p.source));
        window.setTimeout(() => {
          failed.clear();
          schedule();
        }, 60_000);
      }
      busy = false;
      if (again) {
        again = false;
        schedule();
      }
    }

    function schedule() {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void run(), 200);
    }

    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS,
    });
    schedule();

    return () => {
      alive = false;
      observer.disconnect();
      window.clearTimeout(timer);
      // Put the English text back
      for (const target of targets()) {
        const record = records.get(target.node)?.get(target.key);
        if (record && record.shown === target.read()) target.write(record.source);
      }
    };
  }, [locale]);
}
