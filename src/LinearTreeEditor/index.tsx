import { useImperativeHandle, forwardRef, useState } from "react";
import "./index.css";
import { transformTreeToArray, type Tree, type TreeSpec } from "./util";

export interface TreeEditorHandle {
  get: () => Tree;
}

interface LinearTreeEditorProps {
  specs: TreeSpec[];
  initial?: Tree;
}

/**
 * 木構造を数式感覚で操作するエディタコンポーネント
 * - 引数で
 */
export const LinearTreeEditor = forwardRef<
  TreeEditorHandle,
  LinearTreeEditorProps
>(({ specs, initial }, ref) => {
  const [state, setState] = useState<Tree | undefined>(initial);
  useImperativeHandle(
    ref,
    () => {
      return {
        get: () => state!,
      };
    },
    []
  );
  return (
    <div className="editor-root">
      <div className="editor-box">
        {state
          ? transformTreeToArray(state, specs).map(({ text, color, pos }) => (
              <div
                className="node"
                style={{ backgroundColor: `rgb(${color})` }}
              >
                {text}
              </div>
            ))
          : null}
      </div>
      <div className="editor-menu"></div>
    </div>
  );
});
