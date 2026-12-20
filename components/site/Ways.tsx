"use client";

import { ArrowRight, Check } from "lucide-react";
import { useUi } from "@/components/i18n/UiText";
import WorldLink from "./WorldLink";
import { WorldGlyph } from "./WorldGlyph";
import type { World } from "./site-chrome";

/**
 * "This product in three worlds" on a product page: where you are, and the same
 * kind of product in the other two worlds. `term` is the search word used there.
 */
export default function Ways({
  world,
  price,
  note,
  term,
}: {
  world: World;
  price: string;
  note: string;
  term?: string | null;
}) {
  const ui = useUi();
  const name: Record<World, string> = {
    t: ui("Wholesale", "Toptan"),
    p: ui("Retail", "Perakende"),
    s: ui("Social", "Sosyal"),
  };
  const home: Record<World, string> = {
    t: "/wholesale",
    p: "/retail",
    s: "/social",
  };
  const q = term ? encodeURIComponent(term) : "";
  const find: Record<World, string> = q
    ? {
        t: `/wholesale/products?search=${q}`,
        p: `/retail/products?search=${q}`,
        s: `/social/explore?q=${q}`,
      }
    : home;
  const sub: Record<World, string> = {
    t: ui("Similar series and packs", "Benzer seri ve paketler"),
    p: ui("Similar products, new", "Benzer ürünler, yeni"),
    s: ui("Similar listings, second-hand", "Benzer ilanlar, ikinci el"),
  };
  const order: World[] = [
    world,
    ...(["t", "p", "s"] as World[]).filter((k) => k !== world),
  ];
  return (
    // own design scope, so the box looks the same on any product page
    <div className="gp-site gp-site--scope" data-world={world}>
      <div className="gpd-ways gpw">
        <b className="gpd-ways-h">
          {ui("This product in three worlds", "Bu ürün üç dünyada")}
        </b>
        <div className="gpd-ways-g">
          {order.map((k) => {
            const here = k === world;
            return (
              <WorldLink
                key={k}
                w={k}
                href={here ? home[k] : find[k]}
                className={`gpd-way${here ? " here" : ""}`}
                data-w={k}
              >
                <span className="gpd-way-h">
                  <span className="ico">
                    <WorldGlyph world={k} size={14} />
                  </span>
                  <b>{name[k]}</b>
                </span>
                {here ? <span className="gpd-way-p">{price}</span> : null}
                <span className="gpd-way-s">{here ? note : sub[k]}</span>
                <span className="gpd-way-go">
                  {here ? <Check size={13} strokeWidth={2.8} /> : null}
                  {here
                    ? ui("You are here", "Buradasın")
                    : ui(
                        `Go to ${name[k]}`,
                        `${k === "t" ? "Toptan’a" : k === "p" ? "Perakende’ye" : "Sosyal’e"} git`,
                      )}
                  {here ? null : <ArrowRight size={13} strokeWidth={2.4} />}
                </span>
              </WorldLink>
            );
          })}
        </div>
      </div>
    </div>
  );
}
