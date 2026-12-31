import { errorMessage } from "../../shared/lib/errors";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, xyz, type Product, demo } from "../../api/api";
import { Coordinates } from "../search/Coordinates";
import { ProductName } from "./ProductName";
export type Action =
  | { type: "Add product" }
  | { type: "Edit price" | "Edit description" | "Delete product"; p: Product };
export function ProductEditor({
  action,
  close,
  ai,
}: {
  action: Action;
  close: (change?: boolean) => void;
  ai: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [manual, setManual] = useState(!ai);
  const p = "p" in action ? action.p : null;
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const description = String(form.get("description") ?? "").trim(),
      price = Number(form.get("price"));
    setWorking(true);
    try {
      switch (action.type) {
        case "Delete product":
          await api.remove(action.p.id);
          break;
        case "Edit price":
          await api.price(action.p.id, price);
          break;
        case "Edit description":
          await api.describe(action.p.id, description);
          break;
        case "Add product": {
          const name = String(form.get("name") ?? "").trim();
          if (!name) throw Error("Enter a product name.");
          await api.create({
            name,
            price,
            description,
            embedding: manual ? xyz(form) : null,
          });
          break;
        }
      }
      close(true);
    } catch (e) {
      setError(errorMessage(e));
      setWorking(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!working) close();
      }}
      aria-labelledby="dialog-heading"
    >
      <form className="vstack gap-3" onSubmit={save}>
        <h2 id="dialog-heading">{action.type}</h2>
        {p ? (
          <ProductName p={p} detail={false} />
        ) : (
          <label>
            Product name
            <input
              name="name"
              required
              maxLength={100}
              className="form-control"
            />
          </label>
        )}
        {(!p || action.type === "Edit price") && (
          <label>
            Price (£)
            <input
              name="price"
              defaultValue={p?.price}
              required
              min="0"
              max="99999999.99"
              step=".01"
              type="number"
              className="form-control"
            />
          </label>
        )}
        {(!p || action.type === "Edit description") && (
          <>
            <label>
              Description
              <textarea
                name="description"
                defaultValue={p?.description}
                maxLength={800}
                rows={3}
                className="form-control"
                placeholder="What is it used for?"
              />
            </label>
            <small>
              {demo
                ? "The offline preview uses sample matching."
                : ai
                  ? "The name and description will go to Gemini for automatic indexing."
                  : "You can enable Gemini later to index this product."}
            </small>
          </>
        )}
        {!p && (
          <>
            <label className="checkbox">
              <input
                type="checkbox"
                checked={manual}
                onChange={() => setManual(!manual)}
              />{" "}
              Include a manual 3D vector for Vector lab
            </label>
            {manual && <Coordinates />}
          </>
        )}
        {action.type === "Delete product" && (
          <p>Delete this product and its embeddings?</p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="d-flex justify-content-end gap-2">
          <button
            className="btn secondary"
            type="button"
            disabled={working}
            onClick={() => close()}
          >
            Cancel
          </button>
          <button
            disabled={working}
            className={
              action.type === "Delete product"
                ? "btn btn-danger"
                : "btn primary"
            }
          >
            {action.type === "Delete product"
              ? "Delete"
              : p
                ? "Save changes"
                : "Add product"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
