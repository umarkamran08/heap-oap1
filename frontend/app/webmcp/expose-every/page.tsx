"use client";
// HARNESS: mounts the doc's two tools under the defaultWebMCPTools provider: OrderSearch (webmcp
// annotations) and DeleteOrder (webmcp: false, "Keep one tool private").
import { OrderSearch } from "../OrderSearch";
import { DeleteOrder } from "../DeleteOrder";

export default function ExposeEveryPage() {
  return (
    <main style={{ padding: 24 }}>
      <p data-testid="expose-every">OrderSearch and DeleteOrder mounted with defaultWebMCPTools</p>
      <OrderSearch />
      <DeleteOrder />
    </main>
  );
}
