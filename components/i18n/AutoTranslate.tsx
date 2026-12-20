'use client';

import { useEffect } from 'react';
import { useLocale } from '@/contexts/LocaleContext';

/**
 * Translates interface text that is written straight into components (rather
 * than through `ui(en, tr)`) when the site language is Turkish.
 *
 * It swaps known English phrases in text nodes and in placeholder / title /
 * aria-label / alt attributes, keeps up with React re-renders through a
 * MutationObserver, and puts the English back when the language switches to
 * English. The dictionary (`lib/i18n/auto-tr`) loads only for Turkish
 * visitors. Mark an element `data-no-translate` to leave it untouched.
 */

const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'] as const;
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA']);

type Translate = (text: string) => string | null;

function skipped(el: Element | null, forAttrs = false) {
  for (let node = el; node; node = node.parentElement) {
    // A textarea's content is the user's, but its placeholder is ours.
    if (SKIP_TAGS.has(node.tagName) && !(forAttrs && node.tagName === 'TEXTAREA')) return true;
    if (node.hasAttribute('data-no-translate') || node.getAttribute('translate') === 'no') return true;
    if ((node as HTMLElement).isContentEditable) return true;
  }
  return false;
}

function startTranslating(translate: Translate) {
  // What we wrote, and the English it replaced, per node / attribute.
  const textApplied = new WeakMap<Text, string>();
  const textOriginal = new WeakMap<Text, string>();
  const attrApplied = new WeakMap<Element, Map<string, string>>();
  const attrOriginal = new WeakMap<Element, Map<string, string>>();
  const touchedText = new Set<Text>();
  const touchedAttr = new Set<Element>();
  let titleOriginal: string | null = null;
  let titleApplied: string | null = null;

  const doText = (node: Text) => {
    const current = node.nodeValue ?? '';
    if (textApplied.get(node) === current) return; // already ours
    if (skipped(node.parentElement)) return;
    const tr = translate(current);
    if (tr && tr !== current) {
      textOriginal.set(node, current);
      textApplied.set(node, tr);
      touchedText.add(node);
      node.nodeValue = tr;
    } else {
      textApplied.delete(node);
      textOriginal.delete(node);
    }
  };

  const doAttrs = (el: Element) => {
    for (const name of ATTRS) {
      const current = el.getAttribute(name);
      if (current == null) continue;
      if (attrApplied.get(el)?.get(name) === current) continue;
      if (skipped(el, true)) return;
      const tr = translate(current);
      if (!tr || tr === current) continue;
      if (!attrApplied.has(el)) attrApplied.set(el, new Map());
      if (!attrOriginal.has(el)) attrOriginal.set(el, new Map());
      attrOriginal.get(el)!.set(name, current);
      attrApplied.get(el)!.set(name, tr);
      touchedAttr.add(el);
      el.setAttribute(name, tr);
    }
  };

  const doTitle = () => {
    const current = document.title;
    if (current === titleApplied) return;
    const tr = translate(current);
    if (tr && tr !== current) {
      titleOriginal = current;
      titleApplied = tr;
      document.title = tr;
    }
  };

  const walk = (root: Node) => {
    if (root.nodeType === Node.TEXT_NODE) {
      doText(root as Text);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    const el = root as Element;
    doAttrs(el);
    if (SKIP_TAGS.has(el.tagName)) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let node: Node | null = walker.nextNode();
    while (node) {
      if (node.nodeType === Node.TEXT_NODE) doText(node as Text);
      else doAttrs(node as Element);
      node = walker.nextNode();
    }
  };

  // React re-renders and new pages: translate only what changed, once per frame.
  const pending = new Set<Node>();
  let frame = 0;
  const flush = () => {
    frame = 0;
    const nodes = [...pending];
    pending.clear();
    for (const node of nodes) if (node.isConnected) walk(node);
    doTitle();
  };
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') m.addedNodes.forEach((n) => pending.add(n));
      else pending.add(m.target);
    }
    if (!frame) frame = requestAnimationFrame(flush);
  });

  // Native confirm / alert boxes aren't part of the page.
  const nativeConfirm = window.confirm;
  const nativeAlert = window.alert;
  const trMessage = (message?: unknown) => (typeof message === 'string' ? translate(message) ?? message : message);
  window.confirm = (message) => nativeConfirm.call(window, trMessage(message) as string);
  window.alert = (message) => nativeAlert.call(window, trMessage(message));

  walk(document.body);
  doTitle();
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS],
  });
  const head = document.querySelector('head');
  if (head) observer.observe(head, { childList: true, subtree: true, characterData: true });

  return () => {
    observer.disconnect();
    window.confirm = nativeConfirm;
    window.alert = nativeAlert;
    if (frame) cancelAnimationFrame(frame);
    // Put the English back wherever our Turkish is still showing.
    for (const node of touchedText) {
      const original = textOriginal.get(node);
      if (original != null && node.nodeValue === textApplied.get(node)) node.nodeValue = original;
    }
    for (const el of touchedAttr) {
      const originals = attrOriginal.get(el);
      const applied = attrApplied.get(el);
      if (!originals || !applied) continue;
      for (const [name, original] of originals) {
        if (el.getAttribute(name) === applied.get(name)) el.setAttribute(name, original);
      }
    }
    if (titleOriginal != null && document.title === titleApplied) document.title = titleOriginal;
  };
}

let dictionary: Promise<typeof import('@/lib/i18n/auto-tr')> | null = null;
const loadDictionary = () => (dictionary ??= import('@/lib/i18n/auto-tr'));

/** Ends the fade set while the language changes (see LocaleContext / root layout). */
const reveal = () => document.documentElement.removeAttribute('data-i18n-pending');

export default function AutoTranslate() {
  const { locale, ready } = useLocale();

  useEffect(() => {
    if (!ready) return;
    if (locale !== 'tr') {
      // English is back on screen: show the page, and fetch the Turkish words in the
      // background so a later switch is instant.
      const frame = requestAnimationFrame(reveal);
      const idle = window.setTimeout(() => void loadDictionary().catch(() => {}), 2500);
      return () => {
        cancelAnimationFrame(frame);
        window.clearTimeout(idle);
      };
    }
    let stop: (() => void) | null = null;
    let cancelled = false;
    loadDictionary()
      .then(({ translateToTurkish }) => {
        if (cancelled) return;
        stop = startTranslating(translateToTurkish);
        requestAnimationFrame(reveal);
      })
      .catch(reveal);
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [locale, ready]);

  return null;
}
