import { useEffect, useRef } from "react";
import { LinearTreeEditor, type TreeEditorHandle } from "./LinearTreeEditor";

function App() {
  const ref = useRef<TreeEditorHandle>(null);
  useEffect(() => {
    ref.current?.get();
  }, []);
  return (
    <>
      <LinearTreeEditor
        specs={[
          {
            type: "and",
            children: 2,
          },
          {
            type: "or",
            children: 2,
          },
          {
            type: "not",
            children: 1,
          },
          {
            type: "A",
            children: 0,
          },
        ]}
        ref={ref}
      />
    </>
  );
}

export default App;
