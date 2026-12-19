import type { ReactNode } from "react";
import styles from "./records.module.css";

export type RecordColumn<Row> = {
  label: string;
  width?: string;
  render: (row: Row) => ReactNode;
};

// Explicit table roles preserve the header relationships when a narrow
// container switches the visual layout from columns to stacked records.
export function RecordTable<Row extends { id: string }>({
  label,
  rows,
  columns,
}: {
  label: string;
  rows: Row[];
  columns: RecordColumn<Row>[];
}) {
  return (
    <div className={styles.records}>
      <table aria-label={label} role="table">
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column) => (
              <th
                scope="col"
                role="columnheader"
                key={column.label}
                style={{ width: column.width }}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row) => (
            <tr key={row.id} role="row">
              {columns.map(({ label: column, render }, index) =>
                index === 0 ? (
                  <th role="rowheader" scope="row" key={column}>
                    {render(row)}
                  </th>
                ) : (
                  <td role="cell" key={column}>
                    <span aria-hidden className={styles.label}>
                      {column}
                    </span>
                    <div>{render(row)}</div>
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
