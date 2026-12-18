import { SITE } from "./site";

/**
 * Real posts from @afternotes.ccu. `code` is the Instagram shortcode (taken from the exported
 * file names), so each tile opens its own post. To refresh the grid, add a photo to
 * public/media/img and a line here.
 */
export interface IgPost {
  code: string;
  img: string;
  alt: string;
  caption: string;
}

export const IG_POSTS: IgPost[] = [
  { code: "Dgwf1W-liR-", img: "bar-night", alt: "A glowing afternotes sign above a table at night", caption: "a slow coffee, a zero-proof, and a seat at the bar" },
  { code: "Dg4FAaXDi_z", img: "sip-zeroproof", alt: "A zero-proof sour in a coupe glass with a citrus wheel", caption: "all the ritual, none of the morning after" },
  { code: "DeLdF7aFVlj", img: "space-lounge", alt: "Green banquettes and leather chairs in the lounge", caption: "pick your corner" },
  { code: "Dfw-VXrETS-", img: "dish-kunafa", alt: "Kunafa paneer doughnuts seen through a magnifying glass", caption: "three tiny plates, up close" },
  { code: "DhC3DzKlQpN", img: "sip-doomsday", alt: "Green apple Doomsday Coffee glowing in a tall glass", caption: "bring your theories to our Doomsday Coffee" },
  { code: "DgyxO6xjVSv", img: "team-pass", alt: "Two cooks in red afternotes shirts carrying plates", caption: "moments from team & kitchen" },
  { code: "DgKmn_NoAGQ", img: "dish-avocado", alt: "Thin slices of avocado fanned out", caption: "green and gone in seconds" },
  { code: "DcoVKIRpAaq", img: "brand-door", alt: "The green door of afternotes with brass handles", caption: "a new destination, CCU" },
];

export const igPostUrl = (code: string) => `https://www.instagram.com/p/${code}/`;
export const IG_PROFILE = SITE.instagramUrl;
