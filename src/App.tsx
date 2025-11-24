import { useRef } from "react";
import { InteractiveTreeEditor, type TreeEditorHandle } from "./LinearTreeEditor/InteractiveTreeEditor";
import z from "zod";

function App() {
  const ref = useRef<TreeEditorHandle>(null);

  return (
    <>
      <InteractiveTreeEditor
        specs={[
          {
            type: "operator",
            name: "かつ",
            children: 2,
          },
          {
            type: "operator",
            name: "または",
            children: 2,
          },
          {
            type: "operator",
            name: "ではない",
            children: 1,
          },
          {
            type: "leaf",
            name: "文字列",
            children: 0,
            value: z.string(),
          },
          {
            type: "leaf",
            name: "数値",
            children: 0,
            value: z.number(),
          },
          {
            type: "leaf",
            name: "日付",
            children: 0,
            value: z.date(),
          },
          {
            type: "leaf",
            name: "真偽値",
            children: 0,
            value: z.boolean(),
          },
        ]}
        theme="pastel"
        ref={ref}
      />
      <button
        onClick={() => {
          const tree = ref.current?.get();
          console.log(tree);
        }}
      >
        Get Tree
      </button>
    </>
  );
}

export default App;
