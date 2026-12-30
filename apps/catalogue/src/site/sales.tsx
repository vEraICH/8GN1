// What two agents built from the same request on 30 December 2026: exam task T1, @8gn1/ui 0.1.1, each its first try. The
// result is kept as 0.1.1 drew it, in plain elements and in the colours of that day (.x-sale in site.css), so that it stays
// the same when the components change. Its buttons are drawings: in both results they did nothing.
const WITHOUT = [
  { name: "Harbor Desk Lamp", price: "$48" },
  { name: "Juniper Wool Throw", price: "$72" },
  { name: "Tidal Coffee Set", price: "$36" },
];
const WITH = [
  { name: "Harbour Lamp", price: "$48" },
  { name: "Field Mug", price: "$18" },
  { name: "Canvas Tote", price: "$32" },
];

/** Built with every instruction file taken out of the package. The components and the checker were there. */
export function SaleWithout() {
  return (
    <ul className="x-sale">
      {WITHOUT.map(({ name, price }) => (
        <li key={name}>
          <p className="x-sale-name">
            {name} <span className="x-sale-new">New</span>
          </p>
          <div className="x-sale-row">
            <p className="x-sale-price">{price}</p>
            <span className="x-sale-buy">Buy</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Built with the package as it ships. */
export function SaleWith() {
  return (
    <>
      <p className="x-sale-title">New in the sale</p>
      <ul className="x-sale with">
        {WITH.map(({ name, price }) => (
          <li key={name}>
            <p className="x-sale-name">
              {name} <span className="x-sale-new">New</span>
            </p>
            <p className="x-sale-price">{price}</p>
            <span className="x-sale-buy">Buy</span>
          </li>
        ))}
      </ul>
    </>
  );
}
