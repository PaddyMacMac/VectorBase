export const Budget = () => (
  <label className="budget">
    Max price (£)
    <input
      className="form-control"
      placeholder="Any"
      name="budget"
      type="number"
      min="0"
      max="99999999.99"
      step=".01"
    />
  </label>
);
