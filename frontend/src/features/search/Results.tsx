import { money, type Hit } from "../../api/api";
import { ProductName } from "../catalogue/ProductName";
export function Results({
  hits,
  sample = false,
}: {
  hits: Hit[];
  sample?: boolean;
}) {
  return (
    <div className="results">
      {!hits.length ? (
        <p>No matching products. Try different words or a higher budget.</p>
      ) : (
        <>
          <div className="caption">
            <span>Ranked matches</span>
            <span>
              {sample ? "Local example" : "Cosine distance · lower is closer"}
            </span>
          </div>
          {hits.map((h, i) => (
            <div key={h.id} className="match">
              <span className="rank">{i + 1}</span>
              <ProductName p={h} />
              <b>{money(h.price)}</b>
              {!sample && (
                <div className="meter">
                  <div>
                    <span
                      style={{
                        width:
                          Math.max(0, Math.min(100, h.distance * 50)) + "%",
                      }}
                    />
                  </div>
                  <code>{Math.max(0, h.distance).toFixed(4)}</code>
                </div>
              )}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
