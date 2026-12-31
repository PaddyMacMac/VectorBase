export function Coordinates({ initial = [1, 1, 0] }: { initial?: number[] }) {
  return (
    <div className="coordinates">
      {initial.map((n, i) => (
        <label key={i}>
          <span>{"XYZ"[i]}</span>
          <input
            required
            name="xyz"
            className="form-control"
            type="number"
            step="any"
            defaultValue={n}
          />
        </label>
      ))}
    </div>
  );
}
