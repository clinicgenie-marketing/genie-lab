import Link from "next/link";
import type { V2ModuleImage } from "@/lib/v2/model";

/**
 * The module's thumbnail in the module list. Decorative: the card's heading names the module
 * and "Open Module N" is the link, so the picture has empty alt text and its link is kept out
 * of the keyboard order and the accessibility tree. Width and height reserve its space.
 */
export function ModuleThumb({ image, href, eager = false }: { image: V2ModuleImage; href: string; eager?: boolean }) {
  return (
    <Link className="gl-modcard__media" href={href} prefetch={false} tabIndex={-1} aria-hidden="true">
      <img className="gl-modcard__thumb" src={image.thumb.src} width={image.thumb.width} height={image.thumb.height} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />
    </Link>
  );
}

/** The wider crop of the same photograph on the module's own page, described for people who cannot see it. */
export function ModuleCover({ image }: { image: V2ModuleImage }) {
  return (
    <figure className="gl-modhero__media">
      <img className="gl-modhero__img" src={image.cover.src} width={image.cover.width} height={image.cover.height} alt={image.alt} fetchPriority="high" decoding="async" />
      <figcaption className="ob-p t-label-meta gl-modhero__credit">{image.credit}</figcaption>
    </figure>
  );
}
