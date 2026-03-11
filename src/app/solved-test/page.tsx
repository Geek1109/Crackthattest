import { Suspense } from "react";
import SolvedTestPage from "../solved-testContent/page";

export default function Page() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <SolvedTestPage />
    </Suspense>
  );
}
