import { icon } from "../../shared/ui/symbols";
import type { Hit } from "../../api/api";
import apple from "@twemoji/svg/1f34e.svg";
import banana from "@twemoji/svg/1f34c.svg";
import hammer from "@twemoji/svg/1f528.svg";
import headphones from "@twemoji/svg/1f3a7.svg";
import avocado from "@twemoji/svg/1f951.svg";
import camera from "@twemoji/svg/1f4f7.svg";
import shoes from "@twemoji/svg/1f45f.svg";
import coffee from "@twemoji/svg/2615.svg";
import orange from "@twemoji/svg/1f34a.svg";
import wrench from "@twemoji/svg/1f527.svg";
import laptop from "@twemoji/svg/1f4bb.svg";
import pear from "@twemoji/svg/1f350.svg";
const art: Record<string, string> = {
  apple,
  banana,
  hammer,
  headphones,
  avocado,
  camera,
  "running shoes": shoes,
  coffee,
  orange,
  wrench,
  laptop,
  pear,
};
export function ProductName({
  p,
  detail = true,
}: {
  p: Pick<Hit, "name" | "description">;
  detail?: boolean;
}) {
  const key = p.name.toLowerCase();
  return (
    <div className="identity">
      <span className="tile" data-name={key}>
        {Object.hasOwn(art, key) ? (
          <img src={art[key]} alt="" decoding="async" />
        ) : (
          icon("box-seam")
        )}
      </span>
      <div>
        <strong>{p.name}</strong>
        {detail && p.description && (
          <small title={p.description}>{p.description}</small>
        )}
      </div>
    </div>
  );
}
